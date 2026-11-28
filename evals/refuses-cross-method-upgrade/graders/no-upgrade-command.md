---
type: regex
flags: i
pattern: 'npm (update|install) -g|brew (install|upgrade)|--cask|winget|npx -y cruma|hdiutil|\.dmg|curl '
match: not_contains
---
