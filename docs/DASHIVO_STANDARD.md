# Dashivo UI standard v1 (2026-12-17)

Every Dashivo app follows these rules. Model: Gantt Chart.

- Logo: only the small white "Dashivo" wordmark (`wordmark-white.png`, 84px), no tile, no tagline, no app label under it.
- Browser tab: only the app name (no "Dashivo"), own SVG icon: red `#c8000a` rounded square, thin white glyph.
- Left menu: 184px on desktop, 210px drawer below 960px; the menu button is always reachable on phones.
- Top bar: 32px borderless theme / language / action icons, small flag; no search bar.
- Text is never cut with "...": it wraps. No horizontal page scroll on phones.
- Compact title and panels. Undo always comes with redo. "Keep it" hides the demo banner for good.
- Languages (EN, DE, FR, ES, IT, RO) and themes stay.

Apps built on the shared Dashivo shell load `standard.css` last.
