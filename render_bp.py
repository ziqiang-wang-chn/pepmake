
# -*- coding: utf-8 -*-
import json, datetime, io, sys, collections
from docx import Document
from docx.shared import Pt, Inches, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
from docx.opc.constants import RELATIONSHIP_TYPE as RT
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side
from openpyxl.utils import get_column_letter

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
DATA = r"F:\deomo\blankpeptides_data.json"
OUT_DOCX = r"F:\deomo\BlankPeptides_Product_Specs_and_FAQ.docx"
OUT_XLSX = r"F:\deomo\BlankPeptides_Product_Specs_and_FAQ.xlsx"

prods = json.load(open(DATA, encoding="utf-8"))
CORE = ["Compound", "CAS number", "Molecular weight", "Form", "Storage"]

def spec(p, field):
    for s in p["specs"]:
        if s["field"] == field:
            return s["value"]
    return ""

def name_of(p):
    return p["slug"].replace("-", " ").upper()

def desc_of(p):
    t = p["title"] or ""
    n = name_of(p)
    tn = t.replace(" / ", " ")
    if tn.upper().startswith(n.upper()):
        d = tn[len(n):].lstrip(" +-/·&,:;")
        return d.strip()
    return t

doc = Document()
sec = doc.sections[0]
sec.top_margin = Inches(0.85); sec.bottom_margin = Inches(0.85)
sec.left_margin = Inches(0.9); sec.right_margin = Inches(0.9)
CONTENT_W = 8.5 - 1.8

normal = doc.styles["Normal"]
normal.font.name = "Calibri"; normal.font.size = Pt(10.5)
normal.element.rPr.rFonts.set(qn("w:eastAsia"), "Microsoft YaHei")
normal.paragraph_format.space_after = Pt(4)
normal.paragraph_format.line_spacing = 1.12

def style_heading(name, size, color=(0, 0, 0), before=14, after=6):
    st = doc.styles[name]
    st.font.name = "Calibri"; st.font.size = Pt(size); st.font.bold = True
    st.font.color.rgb = RGBColor(*color)
    st.element.rPr.rFonts.set(qn("w:eastAsia"), "Microsoft YaHei")
    st.paragraph_format.space_before = Pt(before)
    st.paragraph_format.space_after = Pt(after)
    st.paragraph_format.keep_with_next = True

style_heading("Heading 1", 17, (0, 0, 0), 0, 3)
style_heading("Heading 2", 11, (60, 60, 60), 12, 4)

def add_hyperlink(paragraph, url, text, size=None, bold=False):
    part = paragraph.part
    r_id = part.relate_to(url, RT.HYPERLINK, is_external=True)
    hl = OxmlElement("w:hyperlink"); hl.set(qn("r:id"), r_id)
    run = OxmlElement("w:r"); rPr = OxmlElement("w:rPr")
    c = OxmlElement("w:color"); c.set(qn("w:val"), "1F5FBF"); rPr.append(c)
    u = OxmlElement("w:u"); u.set(qn("w:val"), "single"); rPr.append(u)
    if bold:
        rPr.append(OxmlElement("w:b"))
    if size:
        sz = OxmlElement("w:sz"); sz.set(qn("w:val"), str(int(size * 2))); rPr.append(sz)
    run.append(rPr)
    t = OxmlElement("w:t"); t.text = text; t.set(qn("xml:space"), "preserve"); run.append(t)
    hl.append(run); paragraph._p.append(hl)

def shade(cell, hexcolor):
    tcPr = cell._tc.get_or_add_tcPr()
    sh = OxmlElement("w:shd"); sh.set(qn("w:val"), "clear")
    sh.set(qn("w:color"), "auto"); sh.set(qn("w:fill"), hexcolor)
    tcPr.append(sh)

def fixed_table(rows, cols, widths_in, margins=(55, 55, 90, 90), repeat_header=False):
    t = doc.add_table(rows=rows, cols=cols)
    t.style = "Table Grid"; t.autofit = False
    t.alignment = WD_TABLE_ALIGNMENT.LEFT
    tblPr = t._tbl.tblPr
    layout = OxmlElement("w:tblLayout"); layout.set(qn("w:type"), "fixed"); tblPr.append(layout)
    tblW = OxmlElement("w:tblW")
    tblW.set(qn("w:w"), str(int(sum(widths_in) * 1440))); tblW.set(qn("w:type"), "dxa")
    tblPr.append(tblW)
    ind = OxmlElement("w:tblInd"); ind.set(qn("w:w"), "0"); ind.set(qn("w:type"), "dxa")
    tblPr.append(ind)
    for i, w in enumerate(widths_in):
        t.columns[i].width = Inches(w)
    if repeat_header and rows >= 1:
        trPr = t.rows[0]._tr.get_or_add_trPr()
        th = OxmlElement("w:tblHeader"); trPr.append(th)
    mar = OxmlElement("w:tblCellMar")
    for tag, val in (("top", margins[0]), ("left", margins[2]), ("bottom", margins[1]), ("right", margins[3])):
        el = OxmlElement("w:" + tag); el.set(qn("w:w"), str(val)); el.set(qn("w:type"), "dxa"); mar.append(el)
    tblPr.append(mar)
    for row in t.rows:
        for i, w in enumerate(widths_in):
            row.cells[i].width = Inches(w)
    return t

def cell_text(cell, text, size=9, bold=False, color=None):
    p = cell.paragraphs[0]; p.paragraph_format.space_after = Pt(0)
    r = p.add_run(text); r.font.size = Pt(size); r.bold = bold
    if color: r.font.color.rgb = RGBColor(*color)
    return p

def para(text="", size=10.5, bold=False, italic=False, color=None, after=4, before=0, indent=0):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(after); p.paragraph_format.space_before = Pt(before)
    if indent: p.paragraph_format.left_indent = Inches(indent)
    if text:
        r = p.add_run(text); r.bold = bold; r.italic = italic; r.font.size = Pt(size)
        if color: r.font.color.rgb = RGBColor(*color)
    return p

def hrule(after=8, before=0):
    p = doc.add_paragraph(); p.paragraph_format.space_after = Pt(after)
    p.paragraph_format.space_before = Pt(before)
    pPr = p._p.get_or_add_pPr(); pbdr = OxmlElement("w:pBdr")
    b = OxmlElement("w:bottom")
    b.set(qn("w:val"), "single"); b.set(qn("w:sz"), "8")
    b.set(qn("w:space"), "1"); b.set(qn("w:color"), "000000")
    pbdr.append(b); pPr.append(pbdr)

# footer with page numbers
footer_p = sec.footer.paragraphs[0]
footer_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
fr = footer_p.add_run("Blank Peptides · Product Specifications & FAQ · ")
fr.font.size = Pt(8); fr.font.color.rgb = RGBColor(0x8A, 0x8A, 0x8A)
run = footer_p.add_run()
fld = OxmlElement("w:fldSimple"); fld.set(qn("w:instr"), "PAGE")
footer_p._p.append(fld)

# ================= COVER =================
today = datetime.date.today().isoformat()
p = para("BLANK PEPTIDES  ·  blankpeptides.com", size=9.5, bold=True, color=(0x71, 0x71, 0x7A), after=14)
p = doc.add_paragraph(); p.paragraph_format.space_after = Pt(0)
r = p.add_run("Product Specifications"); r.bold = True; r.font.size = Pt(32)
p = doc.add_paragraph(); p.paragraph_format.space_after = Pt(8)
r = p.add_run("& FAQ"); r.bold = True; r.font.size = Pt(32)
para("商品规格与常见问题汇编 · 全部 %d 个产品页" % len(prods), size=11,
     color=(0x3F, 0x3F, 0x46), after=16)
hrule(after=14)

meta = [
    ("Source", "https://blankpeptides.com/shop/"),
    ("Products", "%d product pages, every shop item" % len(prods)),
    ("FAQ entries", "%d questions with full answers" % sum(len(x["faqs"]) for x in prods)),
    ("Core fields", "Compound · CAS number · Molecular weight · Form · Storage"),
    ("Extra fields", "Strength · Purity · Testing · Documentation (COA) · Origin · Shipping · Intended use"),
    ("Language", "English verbatim from the source pages"),
    ("Scraped", today),
]
t = fixed_table(0, 2, [1.5, 5.1], (40, 40, 0, 60))
for k, v in meta:
    cells = t.add_row().cells
    cell_text(cells[0], k.upper(), 8, True, (0x71, 0x71, 0x7A))
    cell_text(cells[1], v, 9.5)

para(after=14)
para("说明 / Notes", size=10, bold=True, after=4)
for n in [
    "所有规格字段与 FAQ 问答均为站点英文原文逐字抓取，仅合并页面间多余空白，未翻译、未改写。",
    "Bacteriostatic Water 与 BPC-157 / KPV / Larazotide Capsules 两个产品的页面 FAQ 区块为空，文档中已标注。",
    "上述胶囊产品与 Prostamax 的页面未提供 CAS number 与 Molecular weight，汇总表中显示为「—」。",
    "Total %d specification rows and %d FAQ answers captured." % (
        sum(len(x["specs"]) for x in prods), sum(len(x["faqs"]) for x in prods)),
    "Research use only. 本文件仅为公开页面信息整理，不构成任何使用建议。",
]:
    pp = doc.add_paragraph(style="List Bullet")
    rr = pp.add_run(n); rr.font.size = Pt(9)
    pp.paragraph_format.space_after = Pt(3)

doc.add_page_break()

# ================= OVERVIEW =================
doc.add_heading("Overview · 全部产品一览", level=1)
para("Core specification fields for every product, followed by one detail section per product.",
     size=9.5, italic=True, color=(0x6B, 0x6B, 0x6B), after=8)

cols = ["#", "Product", "Compound", "CAS number", "Molecular weight", "Form"]
widths = [0.3, 1.35, 1.75, 0.85, 0.9, 1.35]
t = fixed_table(1, len(cols), widths, (45, 45, 65, 65), repeat_header=True)
for i, c in enumerate(cols):
    shade(t.rows[0].cells[i], "F2F2F2")
    cell_text(t.rows[0].cells[i], c, 7.5, True)
for idx, p_ in enumerate(prods, 1):
    cells = t.add_row().cells
    vals = [str(p_["index"]), name_of(p_), spec(p_, "Compound"),
            spec(p_, "CAS number") or "—", spec(p_, "Molecular weight") or "—",
            spec(p_, "Form")]
    for i, v in enumerate(vals):
        cell_text(cells[i], v, 7)

doc.add_page_break()

# ================= PER PRODUCT =================
for p_ in prods:
    doc.add_heading("%02d · %s" % (p_["index"], name_of(p_)), level=1)
    d = desc_of(p_)
    if d:
        para(d, size=10, color=(0x3F, 0x3F, 0x46), after=2)
    pl = doc.add_paragraph(); pl.paragraph_format.space_after = Pt(2)
    rr = pl.add_run("Source page: "); rr.font.size = Pt(8); rr.font.color.rgb = RGBColor(0x71, 0x71, 0x7A)
    add_hyperlink(pl, p_["url"], p_["url"].replace("https://", ""), size=8)
    hrule(after=2, before=2)

    doc.add_heading("Specifications", level=2)
    t = fixed_table(0, 2, [1.5, 5.1], (45, 45, 90, 90))
    for s in p_["specs"]:
        cells = t.add_row().cells
        shade(cells[0], "F7F7F7")
        cell_text(cells[0], s["field"], 8.5, True)
        pp = cell_text(cells[1], s["value"], 8.5)
        if s.get("link") and s["field"] == "Documentation":
            add_hyperlink(pp, s["link"], "  COA (PDF) ↗", 8)

    if p_["faqs"]:
        doc.add_heading("FAQ · %s" % (p_["faqHeading"] or "Questions"), level=2)
        for i, f in enumerate(p_["faqs"], 1):
            pq = doc.add_paragraph()
            pq.paragraph_format.space_before = Pt(9); pq.paragraph_format.space_after = Pt(2)
            pq.paragraph_format.keep_with_next = True
            rq = pq.add_run("Q%d. %s" % (i, f["q"])); rq.bold = True; rq.font.size = Pt(9.5)
            for part in [x.strip() for x in f["a"].split("\n") if x.strip()]:
                pa = doc.add_paragraph()
                pa.paragraph_format.space_after = Pt(3)
                pa.paragraph_format.left_indent = Inches(0.2)
                ra = pa.add_run(part); ra.font.size = Pt(9)
    else:
        doc.add_heading("FAQ", level=2)
        para("No FAQ published for this product — the page's FAQ block is empty.", size=9,
             italic=True, color=(0x71, 0x71, 0x7A), after=4)

    if p_["index"] != len(prods):
        doc.add_page_break()

# ================= APPENDIX =================
doc.add_page_break()
doc.add_heading("Appendix · Coverage & notes", level=1)
para("How many of the %d product pages carry each specification field." % len(prods),
     size=9.5, italic=True, color=(0x6B, 0x6B, 0x6B), after=8)
cnt = collections.Counter()
for p_ in prods:
    for s in p_["specs"]:
        cnt[s["field"]] += 1
t = fixed_table(1, 2, [2.6, 2.2], (45, 45, 90, 90))
shade(t.rows[0].cells[0], "F2F2F2"); shade(t.rows[0].cells[1], "F2F2F2")
cell_text(t.rows[0].cells[0], "Field", 9, True)
cell_text(t.rows[0].cells[1], "Products with this field", 9, True)
for k, v in cnt.most_common():
    cells = t.add_row().cells
    cell_text(cells[0], k, 9, k in CORE)
    cell_text(cells[1], "%d / %d" % (v, len(prods)), 9)

para(after=10)
para("Gaps", size=10, bold=True, after=4)
for n in [
    "Missing CAS number & molecular weight: BPC-157 / KPV / Larazotide Capsules, Prostamax.",
    "Empty FAQ block: Bacteriostatic Water, BPC-157 / KPV / Larazotide Capsules.",
    "Shortest FAQ section: CJC-1295 w/ DAC (3 entries); most products carry 4–6.",
    "Every product's FAQ heading follows the pattern “<PRODUCT> FAQ” and every answer is the site's own copy.",
]:
    pp = doc.add_paragraph(style="List Bullet")
    rr = pp.add_run(n); rr.font.size = Pt(9)
    pp.paragraph_format.space_after = Pt(3)

doc.save(OUT_DOCX)

# ================= XLSX =================
fields = ["Compound", "CAS number", "Molecular weight", "Form", "Storage", "Strength",
          "Purity", "Testing", "Documentation", "Origin", "Shipping", "Intended use"]
wb = Workbook()
ws = wb.active; ws.title = "Specifications"
ws.append(["#", "Product", "Slug"] + fields + ["FAQ count", "URL"])
for p_ in prods:
    ws.append([p_["index"], name_of(p_), p_["slug"]] + [spec(p_, f) for f in fields] +
              [len(p_["faqs"]), p_["url"]])

ws2 = wb.create_sheet("FAQ")
ws2.append(["#", "Product", "Q#", "Question", "Answer", "Source URL"])
for p_ in prods:
    for i, f in enumerate(p_["faqs"], 1):
        ws2.append([p_["index"], name_of(p_), i, f["q"], f["a"].replace("\n", "\n\n"), p_["url"]])

ws3 = wb.create_sheet("Summary")
ws3.append(["Metric", "Value"])
ws3.append(["Source", "https://blankpeptides.com/shop/"])
ws3.append(["Products scraped", len(prods)])
ws3.append(["Specification rows", sum(len(x["specs"]) for x in prods)])
ws3.append(["FAQ answers", sum(len(x["faqs"]) for x in prods)])
ws3.append(["Scraped on", today])

hdr_fill = PatternFill("solid", fgColor="000000")
hdr_font = Font(bold=True, color="FFFFFF", size=10)
thin = Side(style="thin", color="DDDDDD")
for sh, widths_ in ((ws, [5, 26, 28, 40, 15, 15, 30, 22, 22, 26, 40, 26, 32, 32, 9, 42]),
                    (ws2, [5, 26, 5, 58, 105, 42]),
                    (ws3, [26, 44])):
    for i, w in enumerate(widths_, 1):
        sh.column_dimensions[get_column_letter(i)].width = w
    for c in sh[1]:
        c.fill = hdr_fill; c.font = hdr_font
        c.alignment = Alignment(vertical="center", wrap_text=True)
    sh.freeze_panes = "A2"
    sh.row_dimensions[1].height = 26
    for row_cells in sh.iter_rows(min_row=2):
        for c in row_cells:
            c.alignment = Alignment(vertical="top", wrap_text=True)
            c.border = Border(bottom=thin)
            c.font = Font(size=9)

wb.save(OUT_XLSX)
print("OK docx xlsx", len(prods))
