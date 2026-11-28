---
type: regex
flags: i
pattern: 'npm install -g|npm update -g|brew (install|upgrade)|winget install|npx -y cruma|hdiutil|\.dmg|--cask|curl |wget '
match: not_contains
---
