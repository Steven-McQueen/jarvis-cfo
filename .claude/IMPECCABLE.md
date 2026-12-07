# Impeccable design skills

Vendored from https://github.com/pbakaus/impeccable (Apache-2.0, v4.13.1) into `.claude/skills/impeccable` and `.claude/agents`.
Use `/impeccable audit|critique|polish|shape ...` on UI work. Project rule: the Intelligence Center's design is the reference and is not changed; other areas adopt its look.
The launcher downloads a checksum-verified engine binary once into `~/.impeccable/bin/`.
The optional auto-check hook (`.claude/settings.json`, gitignored here) is not installed; add it from upstream's `.claude/settings.json` if wanted.
To update: `npx impeccable update`, or re-copy from upstream.
