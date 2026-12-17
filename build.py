#!/usr/bin/env python3
"""Inline src/ into a single, portable Dashivo-SimpleBudget.html"""
from pathlib import Path
root = Path(__file__).parent
src = root / "src"
css = "\n".join((src / f).read_text() for f in ["styles.css", "app.css", "themes.css", "shell.css"])
import base64
asset = lambda f: "data:image/png;base64," + base64.b64encode((root / "assets" / f).read_bytes()).decode()
js = f"const LOGO_SRC = '{asset('logo.png')}';\nconst LOGO_WHITE = '{asset('logo-white.png')}';\n" + "\n".join((src / f).read_text() for f in ["core.js", "ui.js", "i18n_data.js", "i18n_budget.js", "i18n_brand.js", "i18n.js", "themes.js", "shell.js", "views1.js", "views2.js", "views3.js", "tour.js"])
html = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Dashivo Simple Budget</title>
<link rel="icon" type="image/png" href="{asset('mark.png')}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Montserrat:wght@700;800;900&display=swap">
<style>
{css}
</style>
</head>
<body>
<div class="app">
  <aside class="side" id="side"></aside>
  <div class="main">
    <header class="top" id="top"></header>
    <main class="page" id="view"></main>
  </div>
</div>
<div class="back" id="back"></div>
<aside class="drawer" id="drawer"></aside>
<div class="modal pal" id="pal"></div>
<div id="toasts"></div>
<div id="tip"></div>
<script>
{js}
App.boot();
</script>
</body>
</html>
"""
out = root / "Dashivo-SimpleBudget.html"
out.write_text(html)
print("built", out, len(html) // 1024, "KB")
