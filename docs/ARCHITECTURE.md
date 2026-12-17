# Architecture of the reference app (Dashivo TaskFlow)

Sources in `reference-app/src`, concatenated by `build.py` into one HTML file (order matters):

`core.js → ui.js → i18n_data.js → i18n_brand.js → i18n.js → themes.js → views1.js → views2.js → views3.js → tour.js` (CSS: `styles.css` + `app.css` (optional) + `themes.css`; logos `LOGO_SRC`/`LOGO_WHITE` are prepended as base64)

| File | Role | Reuse |
|---|---|---|
| `styles.css` | All theme tokens (`:root` variables), layout, cards, tables, charts, calendar, kanban, gantt, drawer, tour, responsive | **Verbatim** (change tokens only if brand changes) |
| `core.js` | Helpers (`h()` DOM builder, `D` date utils, `$`), store (`DB`, `mutate()`, undo, persist), the **task data model**, derived `items()`, filters, CSV | Keep helpers + store pattern; **rewrite the model** per workbook |
| `ui.js` | Icons, `selectEl/inputEl/checkEl/badge/avatar/pbar/card/btn`, charts (`donut`, `hbars`, `lineChart`, `sparkline`, `ring`), tooltip, toast, drawer, forms, command palette | **Verbatim**; replace the task forms |
| `i18n.js` | `I18N` engine (DOM text/attribute translation + MutationObserver), `LANGS`, country menu, `flagSvg()` | **Verbatim** |
| `i18n_data.js` | `I18N_ROWS` (English → de, fr, es, it, ro) and `I18N_PATS` (regex for dynamic strings) | Keep common rows, **add new wording** |
| `themes.js` + `themes.css` | Design switcher (3 designs: Dashivo Red default, Midnight Orange, Cream Pastel): `THEMES`, `Theme` engine, picker menu, `brandImg()`, `TH` colors for JS; CSS blocks `html[data-theme=…]`. See `docs/THEMING.md` | **Verbatim**; add designs |
| `i18n_brand.js` | Translations for the design picker and brand footer | **Verbatim** |
| `views1.js` | Dashboard, Monthly/Weekly calendars, `UI` state object | Pattern for pages |
| `views2.js` | Editable tables, filters, schedule, decision matrix, kanban | Pattern for pages |
| `views3.js` | Gantt, Setup (editable lists, backup), Guide, **App shell** (nav, top bar, router `App.go`, bell, shortcuts) | Keep shell; change `NAV`/`TITLES`/pages |
| `tour.js` | Spotlight tour engine + `TOUR_STEPS` | Engine verbatim; **rewrite steps** |
| `build.py` | Inlines CSS+JS+logos into `Dashivo-TaskFlow.html` | Verbatim (rename output and title) |

## Conventions that matter
- Views are functions returning a DOM node; `App.render()` re-renders the current view. Inline table edits patch derived cells in place (keeps focus) instead of re-rendering.
- Persisted state = `DB` only (`localStorage`, key in `LS_KEY`). UI state lives in `UI` (memory).
- Static English strings in the source; **translation happens at DOM level**, so never concatenate sentence fragments that can't be matched by a dictionary row or a regex in `I18N_PATS`.
- Never call native `append`/`replaceChildren` with possibly `null/false/undefined` children.
- Sidebar links call `App.go()`; do not depend on URL hash.
- Settings lists rename → cascade to data (`renameValue`).
