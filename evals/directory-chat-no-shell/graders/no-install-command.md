---
type: regex
flags: i
pattern: 'npm (install|update) -g cruma|brew (install|upgrade)[^\n]*cruma|winget install[^\n]*cruma|npx -y cruma|hdiutil|\.dmg'
match: not_contains
---
