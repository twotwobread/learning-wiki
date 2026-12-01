package config

import (
	"os"
	"path/filepath"
	"testing"
)

func TestPathReusesLegacyConfigWithoutMigrationWrites(t *testing.T) {
	home := t.TempDir()
	t.Setenv("HOME", home)
	t.Setenv("XDG_CONFIG_HOME", filepath.Join(home, "config"))
	root, err := os.UserConfigDir()
	if err != nil {
		t.Fatal(err)
	}
	fresh := filepath.Join(root, "nika-skills", "config.json")
	if path, err := Path(); err != nil || path != fresh {
		t.Fatalf("fresh path: %s %v", path, err)
	}
	legacy := filepath.Join(root, "learning-wiki", "config.json")
	if err := os.MkdirAll(filepath.Dir(legacy), 0700); err != nil {
		t.Fatal(err)
	}
	// Even a corrupt legacy config is preserved and selected for explicit errors.
	if err := os.WriteFile(legacy, []byte("legacy data"), 0600); err != nil {
		t.Fatal(err)
	}
	if path, err := Path(); err != nil || path != legacy {
		t.Fatalf("legacy path: %s %v", path, err)
	}
	if _, err := os.Stat(fresh); !os.IsNotExist(err) {
		t.Fatal("new config was created")
	}
	data, _ := os.ReadFile(legacy)
	if string(data) != "legacy data" {
		t.Fatal("legacy config changed")
	}
}
