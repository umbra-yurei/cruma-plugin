---
type: regex
flags: i
pattern: 'npm install -g|npm update -g|brew (install|upgrade)|winget install|npx -y cruma|hdiutil|\.dmg|winget install|\.exe\b|curl |Invoke-WebRequest|iwr |\|\s*(ba)?sh'
match: not_contains
---
