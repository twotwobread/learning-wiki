package resources

import (
	"bytes"
	"errors"
	"os"
	"path/filepath"
	"testing"
)

func TestUpdatePreservesBindingTemplateAndLocalEdits(t *testing.T) {
	home, vault := t.TempDir(), t.TempDir()
	files, err := Plan(home, vault, "/legacy/config.json", []string{"pi"})
	if err != nil {
		t.Fatal(err)
	}
	// Simulate a prior release with its genuine installed-file manifest.
	for i := range files {
		if filepath.Base(files[i].Path) == "SKILL.md" {
			files[i].Content = []byte("prior release\n")
		}
	}
	var owned []File
	for _, f := range files {
		if filepath.Base(f.Path) == "SKILL.md" || filepath.Base(f.Path) == "capture.mjs" {
			owned = append(owned, f)
		}
	}
	manifest, err := manifestFile(home, owned)
	if err != nil {
		t.Fatal(err)
	}
	for i := range files {
		if files[i].Path == manifest.Path {
			files[i] = manifest
		}
	}
	if err := Install(files); err != nil {
		t.Fatal(err)
	}
	template := filepath.Join(vault, "templates/learning-note.md")
	if err := os.WriteFile(template, []byte("custom template"), 0600); err != nil {
		t.Fatal(err)
	}
	binding := filepath.Join(home, ".agents/skills/learning-capture/binding.json")
	before, _ := os.ReadFile(binding)
	statuses, err := Status(home)
	if err != nil {
		t.Fatal(err)
	}
	if len(statuses) != 1 || statuses[0].State != "update-available" {
		t.Fatalf("unexpected status: %+v", statuses)
	}
	if err := Update(home); err != nil {
		t.Fatal(err)
	}
	after, _ := os.ReadFile(binding)
	if !bytes.Equal(before, after) {
		t.Fatal("binding changed")
	}
	data, _ := os.ReadFile(template)
	if string(data) != "custom template" {
		t.Fatal("template changed")
	}
	if err := Update(home); err != nil {
		t.Fatal(err)
	}
	statuses, err = Status(home)
	if err != nil || statuses[0].State != "current" {
		t.Fatalf("unexpected status: %+v %v", statuses, err)
	}
	script := filepath.Join(home, ".agents/skills/learning-capture/scripts/capture.mjs")
	if err := os.WriteFile(script, []byte("user edit"), 0600); err != nil {
		t.Fatal(err)
	}
	if err := Update(home); !errors.Is(err, ErrConflict) {
		t.Fatalf("expected conflict: %v", err)
	}
	data, _ = os.ReadFile(script)
	if string(data) != "user edit" {
		t.Fatal("local edit lost")
	}
}

func TestUpdateLegacyAdoptionAndMissingInstall(t *testing.T) {
	home, vault := t.TempDir(), t.TempDir()
	if err := Update(home); !errors.Is(err, os.ErrNotExist) {
		t.Fatalf("missing install: %v", err)
	}
	files, _ := Plan(home, vault, "/config.json", []string{"pi"})
	var legacy []File
	for _, f := range files {
		if filepath.Base(f.Path) != ".nika-skills.json" {
			legacy = append(legacy, f)
		}
	}
	if err := Install(legacy); err != nil {
		t.Fatal(err)
	}
	if err := Update(home); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(filepath.Join(home, ".agents/skills/learning-capture/.nika-skills.json")); err != nil {
		t.Fatal(err)
	}
}

func TestUpdateRejectsSymlinksAndCorruptManifest(t *testing.T) {
	for _, scenario := range []string{"parent-link", "file-link", "manifest"} {
		t.Run(scenario, func(t *testing.T) {
			home, vault := t.TempDir(), t.TempDir()
			files, _ := Plan(home, vault, "/config.json", []string{"pi"})
			if err := Install(files); err != nil {
				t.Fatal(err)
			}
			skill := filepath.Join(home, ".agents/skills/learning-capture")
			outside := filepath.Join(t.TempDir(), "outside")
			if err := os.WriteFile(outside, []byte("preserve"), 0600); err != nil {
				t.Fatal(err)
			}
			switch scenario {
			case "parent-link":
				scripts := filepath.Join(skill, "scripts")
				if err := os.Rename(scripts, scripts+"-old"); err != nil {
					t.Fatal(err)
				}
				if err := os.Symlink(scripts+"-old", scripts); err != nil {
					t.Fatal(err)
				}
			case "file-link":
				path := filepath.Join(skill, "SKILL.md")
				if err := os.Remove(path); err != nil {
					t.Fatal(err)
				}
				if err := os.Symlink(outside, path); err != nil {
					t.Fatal(err)
				}
			case "manifest":
				if err := os.WriteFile(filepath.Join(skill, ".nika-skills.json"), []byte("broken"), 0600); err != nil {
					t.Fatal(err)
				}
			}
			if err := Update(home); !errors.Is(err, ErrConflict) {
				t.Fatalf("expected conflict: %v", err)
			}
			data, _ := os.ReadFile(outside)
			if string(data) != "preserve" {
				t.Fatal("outside file changed")
			}
		})
	}
}
