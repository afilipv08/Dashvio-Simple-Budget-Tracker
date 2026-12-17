# Dashivo design system (3 designs; the tokens below describe Design 1 "Midnight Orange" — see THEMING.md for Dashivo Red and Cream)

## Colors (`:root` in styles.css)
| Token | Value | Use |
|---|---|---|
| `--bg` | `#0f0e0f` (warm near-black) | page |
| `--panel` | `#111a22` | cards (navy-charcoal), gradient to `#0e171e` |
| `--panel2` / `--panel3` | `#15202a` / `#1d2a36` | inputs, hovers |
| `--line` | `rgba(255,255,255,.075)` (cards `.10`) | borders |
| `--text` / `--muted` / `--dim` | `#f4f1ec` / `#8d95a3` / `#5d6573` | text |
| `--accent` | `#fc9751` | primary orange |
| `--accent2` | `#e8793a` | gradient end / pressed |
| `--accent3` | `#ffb37a` | light orange |
| chart cycle | `#fc9751, #d9703f, #b3a597, #5b6470, #3ecf8e, #58a6ff, #b07cff, #f5c451` | categorical charts (orange → burnt → taupe → slate first) |
| good / bad | `#3ecf8e` / `#ff5d5d` | deltas, overdue |

## Look & feel
- Headings title case (not all caps), 24px/700 Inter page title with a 44×3px orange underline; card titles Inter 600 16px; small labels uppercase 10.5px letter-spaced.
- Cards radius 16px, 1px light border, subtle navy gradient. Buttons: primary = orange gradient `#ffab6b → #e8793a` with dark text; secondary = bordered panel.
- Active nav item: brown tint `rgba(120,60,24,.55)`, orange text/icon, orange bar on the left edge with glow.
- Charts: smooth line with gradient area, glowing orange; donut with 2.5px gaps; horizontal bars in orange → light orange; tooltip with orange border.
- Sparklines inside KPI tiles (bottom-right). Background: faint warm radial glow top-right.
- Fonts: Montserrat 700–900 (display), Inter 400–800 (UI). Google Fonts with system fallback.
- Responsive: sidebar becomes off-canvas under 960px; KPI grid 5 → 3 → 2 columns.

## Hard rules
- **No emojis** anywhere. Use SVG line icons (`ICONS`, `STATUS_ICONS`). Flags are drawn SVG.
- Priority colors: Very High `#ff5d5d`, High `#fc9751`, Medium `#f5c451`, Low `#58a6ff`, Very Low `#8d95a3`, On Hold `#b07cff`.
- Brand strip in the sidebar: "MANUFACTURA FABRIKA · DIGITAL SOLUTIONS".

## Logo & brand
Brand = **Dashivo** (script wordmark + tagline "DRIVE PROGRESS", round "D" mark). Files: `assets/logo.png` (red wordmark, transparent), `assets/logo-white.png` (white wordmark, transparent), `assets/mark.png` (favicon / banner mark). Use `brandImg()`: red wordmark on a light rounded tile in the dark/cream designs, white wordmark directly on the red menu in Dashivo Red. Never redraw or recolor. Old MF assets: `assets/legacy_mf/` (do not use).
Sidebar strip: logo + spaced app name; footer "DASHIVO · DRIVE PROGRESS · v1.0".

## Designs (theme switcher)
A palette button next to the language button opens "Choose your design". Full details, tokens and the porting procedure are in `docs/THEMING.md`.
1. **Dashivo Red** (default, brand): red menu, white cards, light page, red accent.
2. **Midnight Orange**: dark navy + orange, described above.
3. **Cream Pastel**: warm cream page with grid, black menu, plum accent, pastel KPI tiles, Inter only.
