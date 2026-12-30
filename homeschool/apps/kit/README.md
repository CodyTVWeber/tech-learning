# Shared app kit modules

Modules shared by subject apps under `homeschool/apps/*`.

## Buddy picker (`buddy-picker.js` / `buddy-picker.css`)

Pick a journey character (lead mascot or guest creature) and an optional display name.

- Storage: `localStorage['hs.buddy.<appId>']` only — never leave this device
- API: `window.HSBuddy` (`openSheet`, `resolve`, `makeRoster`, `badgeHTML`, `menuButtonHTML`, `greetingCTAHTML`, `maybeOffer`)
- Greeting card hook: call `HSBuddy.greetingCTAHTML()` / `HSBuddy.maybeOffer({ appId, roster, leadId, onSave })` from a session greeting when present
- Mascot images stay still — no CSS animation on character PNGs

Each app lists `../kit/buddy-picker.js` and `../kit/buddy-picker.css` in `assets.json` and loads them before its app script.
