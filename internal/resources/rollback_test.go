package resources

import (
	"bytes"
	"errors"
	"os"
	"path/filepath"
	"testing"
)

func TestUpdateRollsBackOnWriteFailure(t *testing.T) {
	home, vault := t.TempDir(), t.TempDir()
	files, err := Plan(home, vault, "/config.json", []string{"pi"})
	if err != nil {
		t.Fatal(err)
	}
	for i := range files {
		if files[i].Path == filepath.Join(home, ".agents/skills/learning-capture/SKILL.md") || filepath.Base(files[i].Path) == "capture.mjs" {
			files[i].Content = []byte("prior release: " + filepath.Base(files[i].Path))
		}
	}
	mf, err := manifestFile(home, captureFiles(home, files))
	if err != nil {
		t.Fatal(err)
	}
	for i := range files {
		if files[i].Path == mf.Path {
			files[i] = mf
		}
	}
	if err := Install(files); err != nil {
		t.Fatal(err)
	}
	failure := errors.New("injected storage failure")
	// Fail the manifest publication after skill files have already been replaced.
	err = updateWithWriter(home, func(f File) error {
		if filepath.Base(f.Path) == manifestName {
			return failure
		}
		return atomicWrite(f)
	})
	if !errors.Is(err, failure) {
		t.Fatalf("missing failure: %v", err)
	}
	for _, f := range files {
		actual, err := os.ReadFile(f.Path)
		if err != nil || !bytes.Equal(actual, f.Content) {
			t.Fatalf("failed rollback: %s %v", f.Path, err)
		}
	}
	if err := Update(home); err != nil {
		t.Fatalf("retry failed: %v", err)
	}
}
