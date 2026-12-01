package resources

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"strings"

	"github.com/twotwobread/nika-skills/skills"
)

const manifestName = ".nika-skills.json"

type manifest struct {
	Version int               `json:"version"`
	Files   map[string]string `json:"files"`
}

type SkillStatus struct {
	Name  string `json:"name"`
	State string `json:"state"`
}

func digest(data []byte) string {
	sum := sha256.Sum256(data)
	return hex.EncodeToString(sum[:])
}

// bundled groups the embedded skill sources. Bindings and user templates are
// deliberately absent: only shipped skill files participate in updates.
func bundled(home string) ([][]File, error) {
	entries, err := skills.Files.ReadDir(".")
	if err != nil {
		return nil, err
	}
	var groups [][]File
	for _, entry := range entries {
		if !entry.IsDir() {
			continue
		}
		var files []File
		err := fs.WalkDir(skills.Files, entry.Name(), func(path string, d fs.DirEntry, err error) error {
			if err != nil {
				return err
			}
			if d.IsDir() {
				return nil
			}
			data, err := skills.Files.ReadFile(path)
			if err != nil {
				return err
			}
			files = append(files, File{Root: home, Path: filepath.Join(home, ".agents", "skills", filepath.FromSlash(path)), Content: data})
			return nil
		})
		if err != nil {
			return nil, err
		}
		if len(files) == 0 {
			return nil, fmt.Errorf("empty bundled skill: %s", entry.Name())
		}
		groups = append(groups, files)
	}
	return groups, nil
}

func manifestFile(home string, files []File) (File, error) {
	if len(files) == 0 {
		return File{}, errors.New("empty skill manifest")
	}
	base := filepath.Join(home, ".agents", "skills")
	rel, err := filepath.Rel(base, files[0].Path)
	if err != nil {
		return File{}, err
	}
	name := strings.Split(rel, string(filepath.Separator))[0]
	root := filepath.Join(base, name)
	m := manifest{Version: 1, Files: map[string]string{}}
	for _, f := range files {
		rel, err := filepath.Rel(root, f.Path)
		if err != nil || rel == "." || rel == ".." || strings.HasPrefix(rel, ".."+string(filepath.Separator)) {
			return File{}, ErrConflict
		}
		m.Files[filepath.ToSlash(rel)] = digest(f.Content)
	}
	data, err := json.MarshalIndent(m, "", "  ")
	return File{Root: home, Path: filepath.Join(root, manifestName), Content: append(data, '\n')}, err
}

// readManaged refuses links beneath the managed root before reading contents.
func readManaged(f File) ([]byte, error) {
	if !filepath.IsAbs(f.Root) || !filepath.IsAbs(f.Path) {
		return nil, ErrConflict
	}
	root := filepath.Clean(f.Root)
	rel, err := filepath.Rel(root, f.Path)
	if err != nil || rel == "." || rel == ".." || strings.HasPrefix(rel, ".."+string(filepath.Separator)) {
		return nil, ErrConflict
	}
	for p := filepath.Dir(f.Path); p != root; p = filepath.Dir(p) {
		info, err := os.Lstat(p)
		if err == nil && !info.IsDir() {
			return nil, fmt.Errorf("%w: %s", ErrConflict, p)
		}
		if err != nil && !errors.Is(err, fs.ErrNotExist) {
			return nil, err
		}
	}
	info, err := os.Lstat(f.Path)
	if err != nil {
		return nil, err
	}
	if !info.Mode().IsRegular() {
		return nil, fmt.Errorf("%w: %s", ErrConflict, f.Path)
	}
	return os.ReadFile(f.Path)
}

type replacement struct {
	File
	before  []byte
	existed bool
}

func inspect(home string) ([]SkillStatus, []replacement, error) {
	groups, err := bundled(filepath.Clean(home))
	if err != nil {
		return nil, nil, err
	}
	var statuses []SkillStatus
	var changes []replacement
	for _, files := range groups {
		mf, err := manifestFile(home, files)
		if err != nil {
			return nil, nil, err
		}
		root := filepath.Dir(mf.Path)
		status := SkillStatus{Name: filepath.Base(root), State: "current"}
		old, err := readManaged(mf)
		tracked := err == nil
		if err != nil && !errors.Is(err, fs.ErrNotExist) {
			return nil, nil, err
		}
		var m manifest
		if tracked {
			if json.Unmarshal(old, &m) != nil || m.Version != 1 || len(m.Files) == 0 {
				return nil, nil, fmt.Errorf("%w: invalid manifest %s", ErrConflict, mf.Path)
			}
			expected := map[string]bool{}
			for _, f := range files {
				rel, _ := filepath.Rel(root, f.Path)
				expected[filepath.ToSlash(rel)] = true
			}
			// Removed/renamed files require an explicit migration, never implicit deletion.
			for name, hash := range m.Files {
				decoded, err := hex.DecodeString(hash)
				if !expected[name] || err != nil || len(decoded) != sha256.Size {
					return nil, nil, fmt.Errorf("%w: unsupported manifest entry %s", ErrConflict, name)
				}
			}
		}
		var pending []replacement
		missing := 0
		for _, f := range files {
			current, err := readManaged(f)
			exists := err == nil
			if err != nil && !errors.Is(err, fs.ErrNotExist) {
				return nil, nil, err
			}
			rel, _ := filepath.Rel(root, f.Path)
			previous, owned := m.Files[filepath.ToSlash(rel)]
			if !exists {
				missing++
			}
			if tracked && owned && (!exists || digest(current) != previous) {
				status.State = "modified"
			} else if exists && !bytes.Equal(current, f.Content) {
				if !tracked || !owned {
					status.State = "modified"
				}
			}
			if !exists || !bytes.Equal(current, f.Content) {
				pending = append(pending, replacement{File: f, before: current, existed: exists})
			}
		}
		if !tracked && missing == len(files) {
			status.State = "not-installed"
		}
		if status.State == "current" {
			if len(pending) > 0 {
				status.State = "update-available"
			} else if !tracked {
				status.State = "untracked"
			}
		}
		if status.State != "modified" {
			changes = append(changes, pending...)
			if !bytes.Equal(old, mf.Content) {
				changes = append(changes, replacement{File: mf, before: old, existed: tracked})
			}
		}
		statuses = append(statuses, status)
	}
	return statuses, changes, nil
}

func Status(home string) ([]SkillStatus, error) {
	statuses, _, err := inspect(home)
	return statuses, err
}

// Update preflights every skill before replacing any file. It adopts legacy
// installs only when their bytes exactly match this release. Concurrent writes
// and crash-atomic multi-file transactions are not supported.
func Update(home string) error { return updateWithWriter(home, atomicWrite) }

func updateWithWriter(home string, write func(File) error) (err error) {
	statuses, changes, err := inspect(home)
	if err != nil {
		return err
	}
	hasInstall := false
	for _, s := range statuses {
		if s.State != "not-installed" {
			hasInstall = true
		}
		if s.State == "modified" {
			return fmt.Errorf("%w: %s has local changes or unverified legacy files", ErrConflict, s.Name)
		}
	}
	if !hasInstall {
		return fmt.Errorf("%w: no installed skills; run init first", fs.ErrNotExist)
	}
	// Existing bundle users also receive new skills. Bindings and templates
	// remain outside the update plan; fresh machines still require init.
	// Snapshot checks include parent links and guard against changes since planning.
	for _, c := range changes {
		current, e := readManaged(c.File)
		if c.existed {
			if e != nil {
				return e
			}
			if !bytes.Equal(current, c.before) {
				return ErrConflict
			}
		} else if !errors.Is(e, fs.ErrNotExist) {
			return ErrConflict
		}
	}
	var applied []replacement
	defer func() {
		if err == nil {
			return
		}
		for i := len(applied) - 1; i >= 0; i-- {
			c := applied[i]
			if c.existed {
				c.Content = c.before
				err = errors.Join(err, atomicWrite(c.File))
			} else {
				err = errors.Join(err, os.Remove(c.Path))
			}
		}
	}()
	for _, c := range changes {
		if err = write(c.File); err != nil {
			return err
		}
		applied = append(applied, c)
	}
	return nil
}

func atomicWrite(f File) (err error) {
	// Recheck path structure immediately before creating the same-directory temp.
	if _, err = readManaged(f); err != nil && !errors.Is(err, fs.ErrNotExist) {
		return err
	}
	if err = os.MkdirAll(filepath.Dir(f.Path), 0755); err != nil {
		return err
	}
	tmp, err := os.CreateTemp(filepath.Dir(f.Path), ".nika-skills-update-*")
	if err != nil {
		return err
	}
	defer func() {
		if e := os.Remove(tmp.Name()); !errors.Is(e, fs.ErrNotExist) {
			err = errors.Join(err, e)
		}
	}()
	_, writeErr := tmp.Write(f.Content)
	if err = errors.Join(writeErr, tmp.Close()); err != nil {
		return err
	}
	return os.Rename(tmp.Name(), f.Path)
}
