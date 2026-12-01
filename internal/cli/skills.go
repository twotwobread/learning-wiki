package cli

import (
	"encoding/json"
	"fmt"
	"os"

	"github.com/spf13/cobra"
	"github.com/twotwobread/nika-skills/internal/resources"
)

func noArguments(cmd *cobra.Command, args []string) error {
	if len(args) > 0 {
		return fmt.Errorf("%w: %s accepts no positional arguments", ErrInvalidArguments, cmd.Name())
	}
	return nil
}

func newStatusCommand() *cobra.Command {
	return &cobra.Command{
		Use: "status", Short: "Report bundled skill installation state as JSON", Args: noArguments,
		RunE: func(cmd *cobra.Command, args []string) error {
			home, err := os.UserHomeDir()
			if err != nil {
				return err
			}
			statuses, err := resources.Status(home)
			if err != nil {
				return err
			}
			return json.NewEncoder(cmd.OutOrStdout()).Encode(statuses)
		},
	}
}

func newUpdateCommand() *cobra.Command {
	return &cobra.Command{
		Use: "update", Short: "Update an existing skill bundle including new skills, preserving local edits and bindings", Args: noArguments,
		RunE: func(cmd *cobra.Command, args []string) error {
			home, err := os.UserHomeDir()
			if err != nil {
				return err
			}
			if err := resources.Update(home); err != nil {
				return err
			}
			_, err = fmt.Fprintln(cmd.OutOrStdout(), "Bundled skills are current. Vault bindings and templates were preserved. Reload your agent to discover changes.")
			return err
		},
	}
}
