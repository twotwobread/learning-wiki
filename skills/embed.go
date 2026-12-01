// Package skills embeds the single source of truth for bundled Agent Skills.
package skills

import "embed"

//go:embed all:*/*
var Files embed.FS
