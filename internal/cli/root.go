// Package cli defines the command-line interface without terminating the process.
package cli

import (
	"errors"
	"fmt"
	"io"

	"github.com/spf13/cobra"
	"github.com/twotwobread/nika-skills/internal/hostpath"
)

// ErrInvalidArguments identifies invalid command-line input independently of wording.
var ErrInvalidArguments = errors.New("invalid command-line arguments")

// NewRootCommand returns an independent command tree for each invocation.
func NewRootCommand(version string) *cobra.Command {
	return newRootCommandWithResolver(version, hostpath.ForCurrentHost())
}

func newRootCommandWithResolver(version string, resolver hostpath.Resolver) *cobra.Command {
	if version == "" {
		version = "dev"
	}
	cmd := &cobra.Command{
		Use:           "nika-skills",
		Short:         "Install and update Nika\u0027s shared agent skills",
		Long:          "Nika Skills distributes shared skills for pi and Codex. Use init (or wiki init) to install the bundled capture, lookup and learning-materials skills and connect a local vault; status and update manage installed skill files. Learning-materials authoring itself does not require a vault.",
		Version:       version,
		SilenceErrors: true,
		SilenceUsage:  true,
		Args: func(cmd *cobra.Command, args []string) error {
			if len(args) > 0 {
				return fmt.Errorf("%w: unexpected arguments %q", ErrInvalidArguments, args)
			}
			return nil
		},
		RunE: func(cmd *cobra.Command, args []string) error { return cmd.Help() },
	}
	cmd.SetFlagErrorFunc(func(cmd *cobra.Command, err error) error {
		return fmt.Errorf("%w: %w", ErrInvalidArguments, err)
	})
	cmd.AddCommand(newInitCommandWithResolver(nil, resolver), newStatusCommand(), newUpdateCommand())
	wiki := &cobra.Command{Use: "wiki", Short: "Configure Learning Wiki integration", Args: noArguments}
	wiki.AddCommand(newInitCommandWithResolver(nil, resolver))
	cmd.AddCommand(wiki)
	cmd.CompletionOptions.DisableDefaultCmd = true
	return cmd
}

// Run returns 0 on success, 2 for invalid input, 130 for cancellation, or 1 otherwise.
// Only the executable entry point may call os.Exit.
func Run(args []string, version string, stdout, stderr io.Writer) int {
	cmd := NewRootCommand(version)
	// Cobra treats nil as os.Args[1:]; use a non-nil empty slice for explicit no-argument runs.
	cmd.SetArgs(append([]string{}, args...))
	cmd.SetOut(stdout)
	cmd.SetErr(stderr)
	if err := cmd.Execute(); err != nil {
		fmt.Fprintln(stderr, err)
		if errors.Is(err, ErrCancelled) {
			return 130
		}
		if errors.Is(err, ErrInvalidArguments) || errors.Is(err, hostpath.ErrInvalidPath) {
			return 2
		}
		return 1
	}
	return 0
}
