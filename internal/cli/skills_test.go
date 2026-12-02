package cli

import (
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"testing"

	"github.com/twotwobread/nika-skills/internal/resources"
)

func TestSkillLifecycleAndWikiAlias(t *testing.T) {
	home := t.TempDir()
	t.Setenv("HOME", home)
	t.Setenv("XDG_CONFIG_HOME", filepath.Join(home, "config"))
	run := func(args ...string) (int, []byte) {
		t.Helper()
		var out, diagnostic bytes.Buffer
		code := Run(args, "0.4.0", &out, &diagnostic)
		return code, out.Bytes()
	}
	if code, _ := run("update"); code != 1 {
		t.Fatalf("update before init: %d", code)
	}
	if code, _ := run("status", "extra"); code != 2 {
		t.Fatalf("invalid status args: %d", code)
	}
	root := filepath.Join(t.TempDir(), "vault")
	if code, _ := run("wiki", "init", "--vault", root, "--create"); code != 0 {
		t.Fatalf("wiki init: %d", code)
	}
	if code, _ := run("update"); code != 0 {
		t.Fatalf("update: %d", code)
	}
	code, output := run("status")
	var statuses []resources.SkillStatus
	if err := json.Unmarshal(output, &statuses); err != nil {
		t.Fatal(err)
	}
	if code != 0 || len(statuses) != 3 {
		t.Fatalf("status: %d %s", code, output)
	}
	for _, s := range statuses {
		if s.State != "current" {
			t.Fatalf("skill not current: %+v", s)
		}
	}
	path := filepath.Join(home, ".agents/skills/learning-capture/SKILL.md")
	if err := os.WriteFile(path, []byte("local edit"), 0600); err != nil {
		t.Fatal(err)
	}
	if code, _ := run("update"); code != 1 {
		t.Fatalf("local conflict: %d", code)
	}
}
