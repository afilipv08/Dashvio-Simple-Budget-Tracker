#!/usr/bin/env python3
"""Dump the structure of an .xlsx so it can be re-implemented as a web app.

Usage (needs openpyxl, e.g. in a venv):
    python3 -m venv v && ./v/bin/pip install openpyxl
    ./v/bin/python xlsx_inspect.py "/path/file.xlsx" > dump.txt

Prints per sheet: dimensions, merged ranges, data validations (dropdown lists), conditional
formatting, chart count, and every non-empty cell (formulas shown as text). Big workbooks
produce large dumps: grep for '=====' to list sheets, then read each sheet's header rows.
"""
import sys, warnings
import openpyxl

warnings.filterwarnings("ignore")
path = sys.argv[1]
wb = openpyxl.load_workbook(path)
for ws in wb:
    print("=====", ws.title, ws.dimensions, ws.sheet_state)
    print("merged:", list(ws.merged_cells.ranges)[:30])
    print("DV:", [(str(d.sqref), d.type, d.formula1) for d in ws.data_validations.dataValidation])
    print("CF:", [(str(k.sqref), [(r.type, r.formula) for r in v]) for k, v in ws.conditional_formatting._cf_rules.items()][:20])
    print("charts:", len(ws._charts), "tables:", list(ws.tables.keys()))
    for row in ws.iter_rows():
        for c in row:
            v = c.value
            if v is None:
                continue
            if hasattr(v, "text"):
                v = "ARRAY:" + v.text
            print(c.coordinate, repr(v)[:200])
