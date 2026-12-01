// Package resources installs embedded templates and portable Agent Skills without overwriting files.
package resources

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/twotwobread/nika-skills/templates"
)

var ErrConflict = errors.New("resource conflicts with an existing file or symlink")
var ErrInvalidAgent = errors.New("supported agents: pi, codex")

type File struct {
	Root    string
	Path    string
	Content []byte
}

func ValidateAgents(agents []string) error {
	for _, a := range agents {
		if a != "pi" && a != "codex" {
			return fmt.Errorf("%w: %s", ErrInvalidAgent, a)
		}
	}
	return nil
}
func Plan(home, root, configPath string, agents []string) ([]File, error) {
	if err := ValidateAgents(agents); err != nil {
		return nil, err
	}
	home = filepath.Clean(home)
	root = filepath.Clean(root)
	template, err := templates.Files.ReadFile("learning-note.md")
	if err != nil {
		return nil, err
	}
	files := []File{{Root: root, Path: filepath.Join(root, "templates", "learning-note.md"), Content: template}}
	if len(agents) == 0 {
		return files, nil
	}
	skill := filepath.Join(home, ".agents", "skills", "learning-capture")
	groups, err := bundled(home)
	if err != nil {
		return nil, err
	}
	for _, group := range groups {
		managed, err := manifestFile(home, group)
		if err != nil {
			return nil, err
		}
		files = append(files, group...)
		files = append(files, managed)
	}
	data, err := json.MarshalIndent(struct {
		ConfigPath string `json:"config_path"`
	}{configPath}, "", "  ")
	if err != nil {
		return nil, err
	}
	files = append(files, File{Root: home, Path: filepath.Join(skill, "binding.json"), Content: append(data, '\n')})
	return files, nil
}

// Check runs without creating any files or directories.
func Check(files []File) error {
	for _, f := range files {
		if !filepath.IsAbs(f.Path) || !filepath.IsAbs(f.Root) {
			return fmt.Errorf("resource path must be absolute: %s", f.Path)
		}
		managedRoot := filepath.Clean(f.Root)
		rel, err := filepath.Rel(managedRoot, f.Path)
		if err != nil || rel == "." || rel == ".." || strings.HasPrefix(rel, ".."+string(filepath.Separator)) {
			return fmt.Errorf("%w: resource path outside managed root: %s", ErrConflict, f.Path)
		}
		for p := filepath.Dir(f.Path); p != managedRoot; p = filepath.Dir(p) {
			info, err := os.Lstat(p)
			if err == nil && !info.IsDir() {
				return fmt.Errorf("%w: %s", ErrConflict, p)
			}
			if err != nil && !errors.Is(err, os.ErrNotExist) {
				return err
			}
		}
		info, err := os.Lstat(f.Path)
		if errors.Is(err, os.ErrNotExist) {
			continue
		}
		if err != nil {
			return err
		}
		if !info.Mode().IsRegular() {
			return fmt.Errorf("%w: %s", ErrConflict, f.Path)
		}
		data, err := os.ReadFile(f.Path)
		if err != nil {
			return err
		}
		if !bytes.Equal(data, f.Content) {
			return fmt.Errorf("%w: %s", ErrConflict, f.Path)
		}
	}
	return nil
}

func Install(files []File) (err error) {
	if err = Check(files); err != nil {
		return err
	}
	var created []string
	defer func() {
		if err != nil {
			for _, p := range created {
				err = errors.Join(err, os.Remove(p))
			}
		}
	}()
	for _, f := range files {
		if err = Check([]File{f}); err != nil {
			return err
		}
		if _, e := os.Lstat(f.Path); e == nil {
			continue
		} else if !errors.Is(e, os.ErrNotExist) {
			return e
		}
		if err = os.MkdirAll(filepath.Dir(f.Path), 0755); err != nil {
			return err
		}
		// Exclusive creation prevents replacing files created after the preflight.
		out, e := os.OpenFile(f.Path, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
		if e != nil {
			return e
		}
		created = append(created, f.Path)
		_, e = out.Write(f.Content)
		err = errors.Join(e, out.Close())
		if err != nil {
			return err
		}
	}
	return nil
}
