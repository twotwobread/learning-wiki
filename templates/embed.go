// Package templates embeds default templates. Installed user templates are never updated.
package templates

import "embed"

//go:embed *.md
var Files embed.FS
