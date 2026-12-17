# Languages guide

## Required languages (country selector)
| Code | Label | Country | Locale | Flag |
|---|---|---|---|---|
| en | English | United States | en-US | US flag (7 bold stripes + blue canton) |
| de | Deutsch | Deutschland | de-DE | black / red / gold |
| fr | Français | France | fr-FR | blue / white / red |
| es | Español | España | es-ES | red / yellow / red (1:2:1) |
| it | Italiano | Italia | it-IT | green / white / red |
| ro | Română | România | ro-RO | blue / yellow / red |

English is **US English** (customize, visualize, color, MM/DD style dates via `en-US`). Flags are inline SVG (`flagSvg(code, width)`), never emoji: 40px in the menu, 30px in the top bar.

## How translation works
1. Source code keeps **English** strings.
2. `I18N_ROWS = [en, de, fr, es, it, ro]` — exact-string dictionary. Trailing spaces matter (keys may include them).
3. `I18N_PATS = [/regex/, [de, fr, es, it, ro]]` for dynamic text (`$1…` are captured groups, translated recursively): counts, "N of M", "Step X of Y", "Due <date>", toasts…
4. `I18N.tr()` also handles: segments joined by ` · `, trailing `:`, `↻ ` prefix, ALL-CAPS strings (derived from the dictionary).
5. `I18N.apply()` walks text nodes + `title/placeholder/aria-label`; a `MutationObserver` translates anything added later (drawers, toasts, tour, popups). Original English is stored on the node (`_en`) so switching languages is lossless.
6. Month/day names and date formats come from `Intl` (`I18N.locale`). Short weekdays: `DAYS2`, `DAYS3`.
7. `confirm()` → use `ask()` (translates the message).
8. User-entered data (task names, people) is never translated; default seed names/phases are in the dictionary.

## Adding new wording for a new workbook
- Add rows for every new UI sentence **and** every default list value / demo data string.
- Avoid building sentences by concatenation; if unavoidable add a regex in `I18N_PATS`.
- Singular/plural: add separate `^1 …$` and `^(\d+) …$` patterns.

## Audit (mandatory)
Run `tools/i18n_audit.js` in the browser console (or via the browser tool) for each of de/fr/es/it/ro. Items that remain are either (a) real gaps → add rows, or (b) cognates identical in that language (Important, Description, Guide, …) → ignore.
Tell the user translations should be proofread by native speakers.

## Brand & design strings
`src/i18n_brand.js` (shared by every app) holds the translations of the design picker (`Choose your design`, theme names/descriptions) and brand footer. Brand names (`Dashivo`, `DASHIVO`, `DRIVE PROGRESS · v1.0`) are never translated. App welcome strings are named `Welcome to Dashivo <AppName>` (keep JS and dictionary keys identical). When adding a design, add its name and description rows here.
