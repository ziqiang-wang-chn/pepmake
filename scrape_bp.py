
# -*- coding: utf-8 -*-
import urllib.request, gzip, json, re, sys, time, os
from lxml import html as LH

BASE = "https://blankpeptides.com"
UA = {"User-Agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
      "Accept":"text/html,application/xhtml+xml","Accept-Language":"en-US,en;q=0.9"}

def get(url, tries=3):
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=45) as r:
                data = r.read()
                if r.headers.get("Content-Encoding") == "gzip":
                    data = gzip.decompress(data)
                return data.decode("utf-8", "replace")
        except Exception as e:
            last = e
            time.sleep(1.5*(i+1))
    raise last

# --- discover product urls ---
urls = []
seen = set()
def add(u):
    u = u.split("#")[0].split("?")[0]
    if "/product/" in u and u not in seen:
        seen.add(u); urls.append(u)

# sitemap first
for sm in ["https://blankpeptides.com/wp-sitemap.xml", "https://blankpeptides.com/sitemap_index.xml"]:
    try:
        xml = get(sm)
        for loc in re.findall(r"<loc>(.*?)</loc>", xml):
            if "product" in loc:
                try:
                    sub = get(loc)
                    for loc2 in re.findall(r"<loc>(.*?)</loc>", sub):
                        if "/product/" in loc2: add(loc2)
                except Exception: pass
        break
    except Exception:
        continue

# shop pages
page = 1
while page <= 12:
    u = BASE + "/shop/" if page == 1 else BASE + "/shop/page/%d/" % page
    try:
        doc = LH.fromstring(get(u))
    except Exception:
        break
    links = doc.xpath('//a[contains(@href,"/product/")]/@href')
    before = len(urls)
    for l in links: add(l)
    if len(urls) == before: break
    page += 1

print("discovered", len(urls), file=sys.stderr)

def txt(el):
    t = " ".join(el.text_content().split())
    return t.strip()

products = []
for idx, u in enumerate(urls, 1):
    try:
        raw = get(u)
        doc = LH.fromstring(raw)
        slug = u.rstrip("/").split("/")[-1]
        h1s = doc.xpath('//h1')
        title = txt(h1s[0]) if h1s else slug.replace("-", " ").title()

        specs = []
        for row in doc.xpath('//div[@id="bp-specs"]//div[contains(@class,"bp-specs-row")]'):
            dt = row.xpath('./dt'); dd = row.xpath('./dd')
            if dt and dd:
                k = txt(dt[0]); v = txt(dd[0])
                coa = dd[0].xpath('.//a/@href')
                specs.append({"field": k.rstrip(":"), "value": v, "link": coa[0] if coa else ""})

        faqs = []
        for item in doc.xpath('//section[contains(@class,"bp-pdp-faq")]//div[contains(@class,"accordion-item")]'):
            q = item.xpath('.//h3')
            body = item.xpath('.//div[contains(@class,"accordion-content")]')
            if not q: continue
            parts = []
            if body:
                for p in body[0].xpath('.//p | .//li'):
                    t = txt(p)
                    if t: parts.append(t)
            faqs.append({"q": txt(q[0]), "a": "\n".join(parts)})

        faq_heading = ""
        h2 = doc.xpath('//section[contains(@class,"bp-pdp-faq")]//h2')
        if h2: faq_heading = txt(h2[0])

        products.append({"index": idx, "url": u, "slug": slug, "title": title,
                         "faqHeading": faq_heading, "specs": specs, "faqs": faqs})
        print(idx, slug, len(specs), len(faqs), file=sys.stderr)
        time.sleep(0.3)
    except Exception as e:
        products.append({"index": idx, "url": u, "slug": u.rstrip('/').split('/')[-1],
                         "title": "", "specs": [], "faqs": [], "error": str(e)})
        print("FAIL", u, e, file=sys.stderr)

out = os.path.join(r"F:\deomo", "blankpeptides_data.json")
with open(out, "w", encoding="utf-8") as f:
    json.dump(products, f, ensure_ascii=False, indent=1)
print("saved", out, len(products))
missing = [p["slug"] for p in products if not p["specs"] or not p["faqs"]]
print("incomplete:", missing)
