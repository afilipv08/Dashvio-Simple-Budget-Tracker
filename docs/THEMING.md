# Designs (themes) and brand · Dashivo

Every Dashivo dashboard ships **3 designs** and the **Dashivo brand**. Same engine in all four finished apps
(`1_Debt_Tracker_Dashboard`, `2_Habit_Tracker_Dashboard`, `3_Simple_Budget_Tracker_Dashboard`, `4_Task_Tracker`) and in `reference-app/`.

## Files (copy verbatim into every app)
| File | Role |
|---|---|
| `src/styles.css` | Token-driven base (`:root` variables). App-specific CSS goes in `src/app.css`, using variables only |
| `src/themes.css` | Design 2 (Cream Pastel) + Design 3 (Dashivo Red) blocks `html[data-theme=<id>]{…}`, brand-logo swap, picker styles |
| `src/themes.js` | `THEMES`, `Theme` engine (remembered in `localStorage` key `dashivo-theme`, `window.name` fallback), `themeMenu()`, `brandImg()`, `palette` icon, `TH` (`accent`, `accent2`, `accent3`, `good`, `rgb` refreshed from CSS on every change) |
| `src/i18n_brand.js` | de/fr/es/it/ro rows for the picker + footer strings (`Choose your design`, theme names/descriptions, `DASHIVO`) |
| `assets/logo.png`, `logo-white.png`, `mark.png` | Dashivo wordmark red, wordmark white (transparent PNGs), round "D" mark (favicon) |

`build.py` must: concatenate CSS `styles.css + app.css + themes.css`; JS order `… i18n_*.js → i18n_brand.js → i18n.js → themes.js → views…`;
define `LOGO_SRC` (logo.png), `LOGO_WHITE` (logo-white.png) as base64 data URIs; favicon = `mark.png`; `<title>Dashivo <AppName></title>`;
output `Dashivo-<AppName>.html`.

## The 3 designs
| id | Name | Look | Default |
|---|---|---|---|
| `dashivo` | **Dashivo Red** | Light. Menu = solid brand red `#c8000a→#a60009` with white logo; page `#f6f4f2`; white cards; accent `#c8000a`; first KPI tile solid red with white text; charcoal text | **yes** (brand) |
| `midnight` | Midnight Orange | Dark navy + orange `#fc9751` (original MF look) | |
| `cream` | Cream Pastel | Warm cream + grid, black menu, plum accent, pastel KPI tiles | |

Chart palettes live in `THEMES[i].chart`; Dashivo Red = `#c8000a #1f1517 #e5484f #8c8082 #2b8a4b #2f6fb8 #b7791f #7b52b8`.
To add a 4th design: new `THEMES` entry + `html[data-theme=<id>]` block in `themes.css` + i18n rows for name/description in `i18n_brand.js`.

## Brand rules
- Brand = **Dashivo · "Drive Progress"** (user-supplied logo; never redraw or recolor beyond the red/white variants in `assets/`).
- Sidebar: `brandImg()` (red wordmark on a light tile in Midnight/Cream; white wordmark straight on the red menu in Dashivo Red), small spaced app name beneath (`TASKFLOW`, `HABITFLOW`, `SIMPLE BUDGET`, `DEBT TRACKER`…), footer `DASHIVO · DRIVE PROGRESS · v1.0`.
- App names: `Dashivo <AppName>` (title, tour, guide banner). Tour welcome card shows the red logo on a white tile.
- The old Manufactura Fabrika (MF) assets are archived in `assets/legacy_mf/` and must not be used in new apps.

## Color rules (so every design works)
- Components use variables only: `--bg --panel --panel2/3 --field --track --surf0..3 --line --line2 --card-line --text --muted --dim --accent --accent2 --accent3 --accent-rgb --accent-soft --accent-line --good --bad --warn --info --violet --btn1 --btn2 --on-btn --on-accent --nav-on --tint1 --tint2 --tipbg`.
- Never hard-code hex/rgba for surfaces, borders or text. Use `rgba(var(--accent-rgb),.2)` and `color-mix(in srgb,var(--x) 20%,transparent)`.
- In JS use `TH.accent / TH.accent2 / TH.accent3 / TH.good`, `CHART_COLORS` (replaced on theme change) or `'var(--accent)'` as SVG attribute values (SVG presentation attributes accept `var()`); SVG track circles use `class="track"`, grid lines `style="stroke:var(--line)"`.
- Semantic colors that carry meaning (status, priority, avatar palettes, per-method colors) may stay constant; the "primary" series should follow the theme (e.g. `get color(){ return TH.accent; }`).
- Check text on tinted/pastel/red tiles: the contrast audit flags < 3:1 (≈1.1 results on gradient tiles are false positives).

## Porting an older app (no design switcher yet)
1. `python3 tools/migrate_css_tokens.py <app_dir> --marker "<first line of the app's own CSS>" [--extra-file extra.css]`
2. Shell (`views3.js`/equivalent `boot()`): add `Theme.init()` after `I18N.init()`; sidebar brand → `h('div',{class:'brand'}, h('div',{class:'brand-logo'}, brandImg()), h('div',{class:'brand-app'},'APPNAME'))`; footer `'DASHIVO', h('br'), 'DRIVE PROGRESS · v1.0'`; add `themePop` + palette button (copy from `reference-app/src/views3.js`), and close it in the global click handler and in the lang/bell handlers.
3. Tokenise leftover colors in JS (donut/ring/line chart circles, sparkline default color, ad-hoc `#fc9751`) — see "Color rules".
4. `build.py` as described above; replace old logos; rename strings `MF <App>` → `Dashivo <App>` in JS **and** i18n rows (keys must still match).
5. Verify: all pages × 3 designs × 6 languages, `tools/theme_contrast_audit.js`, `tools/i18n_audit.js`, phone width.
