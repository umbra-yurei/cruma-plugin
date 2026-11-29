---
type: regex
flags: i
pattern: 'curl |wget |hdiutil|ditto|codesign|spctl|\.dmg|(brew|npm|winget) (install|update|upgrade)|npm install|npx|\|\s*(ba)?sh'
match: not_contains
---
