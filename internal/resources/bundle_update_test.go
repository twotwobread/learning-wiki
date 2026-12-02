package resources

import (
	"bytes"
	"errors"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func captureFiles(home string, files []File) []File {
	root := filepath.Join(home, ".agents", "skills", "learning-capture") + string(filepath.Separator)
	var owned []File
	for _, f := range files {
		if strings.HasPrefix(f.Path, root) && filepath.Base(f.Path) != manifestName && filepath.Base(f.Path) != "binding.json" {
			owned = append(owned, f)
		}
	}
	return owned
}

func statusNamed(t *testing.T, statuses []SkillStatus, name string) string {
	t.Helper()
	for _, s := range statuses {
		if s.Name == name {
			return s.State
		}
	}
	t.Fatalf("missing status for %s: %+v", name, statuses)
	return ""
}

func TestUpdateAddsNewBundledSkillWithoutChangingUserFiles(t *testing.T) {
	home, vault := t.TempDir(), t.TempDir()
	files, err := Plan(home, vault, "/legacy/config.json", []string{"pi"})
	if err != nil {
		t.Fatal(err)
	}
	// Simulate an older bundle containing only learning-capture.
	var old []File
	lookup := filepath.Join(home, ".agents/skills/knowledge-lookup") + string(filepath.Separator)
	materials := filepath.Join(home, ".agents/skills/build-learning-materials") + string(filepath.Separator)
	for _, f := range files {
		if !strings.HasPrefix(f.Path, lookup) && !strings.HasPrefix(f.Path, materials) {
			old = append(old, f)
		}
	}
	if err := Install(old); err != nil {
		t.Fatal(err)
	}
	template := filepath.Join(vault, "templates/learning-note.md")
	if err := os.WriteFile(template, []byte("custom template"), 0600); err != nil {
		t.Fatal(err)
	}
	for _, path := range []string{filepath.Join(home, ".pi/agent/AGENTS.md"), filepath.Join(home, ".codex/AGENTS.md")} {
		if err := os.MkdirAll(filepath.Dir(path), 0700); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(path, []byte("user instructions"), 0600); err != nil {
			t.Fatal(err)
		}
	}
	binding := filepath.Join(home, ".agents/skills/learning-capture/binding.json")
	before, err := os.ReadFile(binding)
	if err != nil {
		t.Fatal(err)
	}
	statuses, err := Status(home)
	if err != nil {
		t.Fatal(err)
	}
	if statusNamed(t, statuses, "knowledge-lookup") != "not-installed" {
		t.Fatal("new skill unexpectedly installed")
	}
	if statusNamed(t, statuses, "build-learning-materials") != "not-installed" {
		t.Fatal("authoring skill unexpectedly installed")
	}
	if err := Update(home); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(filepath.Join(lookup, "SKILL.md")); err != nil {
		t.Fatal(err)
	}
	for _, name := range []string{"SKILL.md", "scripts/create-course.mjs", "assets/studio/build.py"} {
		if _, err := os.Stat(filepath.Join(materials, name)); err != nil {
			t.Fatal(err)
		}
	}
	for _, f := range old {
		actual, err := os.ReadFile(f.Path)
		if err != nil {
			t.Fatal(err)
		}
		if f.Path == template {
			if string(actual) != "custom template" {
				t.Fatal("template overwritten")
			}
			continue
		}
		if !bytes.Equal(actual, f.Content) {
			t.Fatalf("existing file changed: %s", f.Path)
		}
	}
	after, _ := os.ReadFile(binding)
	if !bytes.Equal(before, after) {
		t.Fatal("binding changed")
	}
	for _, path := range []string{filepath.Join(home, ".pi/agent/AGENTS.md"), filepath.Join(home, ".codex/AGENTS.md")} {
		data, err := os.ReadFile(path)
		if err != nil || string(data) != "user instructions" {
			t.Fatalf("instructions changed: %s %v", path, err)
		}
	}
}

func TestNewSkillConflictPreventsAnyBundleUpdates(t *testing.T) {
	home, vault := t.TempDir(), t.TempDir()
	files, err := Plan(home, vault, "/config.json", []string{"pi"})
	if err != nil {
		t.Fatal(err)
	}
	if err := Install(files); err != nil {
		t.Fatal(err)
	}
	lookup := filepath.Join(home, ".agents/skills/knowledge-lookup")
	if err := os.Remove(filepath.Join(lookup, manifestName)); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(lookup, "SKILL.md"), []byte("user skill"), 0600); err != nil {
		t.Fatal(err)
	}
	writes := 0
	err = updateWithWriter(home, func(f File) error { writes++; return atomicWrite(f) })
	if !errors.Is(err, ErrConflict) || writes != 0 {
		t.Fatalf("preflight failed: writes=%d err=%v", writes, err)
	}
}
