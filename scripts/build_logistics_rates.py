from openpyxl import load_workbook
from pathlib import Path
import pycountry, re, json, csv

SOURCE = Path(r"F:\Weixin\xwechat_files\wxid_0paxj4q4kra022_c884\temp\RWTemp\2026-11\41eeb1e0cd66c13e36a8d070192af879\乔池国际物流2026.11.16价格(8).xlsx")
OUT_SQL = Path(r"F:\deomo\sql\logistics_rate_cards_2026-11-16.sql")
OUT_CSV = Path(r"F:\deomo\data\shipping_rate_cards_2026-11-16.csv")
OUT_JS = Path(r"F:\deomo\src\config\shippingCountries.js")
EFFECTIVE = "2026-11-16"
RATE_VERSION = "Qiaochi 2026.11.16"

CURRENT_ORDER = ['US','CA','GB','AU','DE','SE','NO','NZ','FR','IT','ES','NL','CH','JP','KR','FI','DK','IE','PL','BE','SG','MY','TH','VN','IL','BR','MX','ZA']
CURRENT_ZONE = {'AU':'high-risk','DE':'high-risk','SE':'high-risk','NO':'high-risk','NZ':'high-risk','FI':'high-risk','DK':'high-risk','BR':'high-risk','MY':'other','TH':'other','VN':'other','IL':'other','MX':'other','ZA':'other'}

ZHS_ALIASES = {'捷克':'CZ','希腊':'GR','香港':'HK','台湾':'TW','澳门':'MO','中国香港':'HK','中国台湾':'TW','中国澳门':'MO'}

def money(v):
    return float(v or 0)

def days_en(raw):
    if raw is None or str(raw).strip() == '':
        return None
    s = str(raw).strip()
    s = s.replace('天左右', ' days (approx.)').replace('天', ' days')
    s = s.replace('左右', ' approx.')
    s = s.replace(' ', ' ').strip()
    return s

def max_weight(note):
    if note is None:
        return 20.0
    m = re.search(r'限重\s*(\d+(?:\.\d+)?)\s*kg', str(note), re.I)
    if m:
        return float(m.group(1))
    return 20.0

def clean_note(note):
    s = str(note or '').strip()
    if not s:
        return ''
    s = re.sub(r'限重\s*(\d+(?:\.\d+)?)\s*kg', r'Max \1 kg', s, flags=re.I)
    s = s.replace('专线暂停', 'Line paused')
    s = s.replace('部分地区有偏远，参考偏远邮编', 'Remote-area postal codes may carry a surcharge')
    return s

def carrier_en(name):
    name = str(name or '').strip()
    if name == '商派':
        return 'Commercial Line'
    return name

def en_name(code):
    if code == 'TW':
        return 'Taiwan, Province of China'
    if code == 'HK':
        return 'Hong Kong'
    if code == 'MO':
        return 'Macao'
    c = pycountry.countries.get(alpha_2=code)
    if not c:
        return None
    return getattr(c, 'common_name', None) or c.name

def sql_escape(s):
    if s is None:
        return 'NULL'
    return "'" + str(s).replace("'", "''") + "'"

wb = load_workbook(SOURCE, read_only=True, data_only=True, keep_links=False)
try:
    # FedEx zone rates
    ws = wb['上海联邦']
    fedex_zone_rates = {}
    for col in range(2, 24):
        zone = ws.cell(9, col).value
        label = ws.cell(10, col).value
        base = ws.cell(11, col).value
        extra = ws.cell(12, col).value
        if zone is None or base is None or extra is None:
            continue
        fedex_zone_rates[str(zone).strip()] = {
            'label': str(label).replace('\n', ' / ') if label else '',
            'base': money(base), 'extra': money(extra),
            'source_col': ws.cell(9, col).coordinate.split('9')[0],
        }

    # Country -> FedEx zone
    ws = wb['联邦分区']
    country_zone = {}
    zh_to_code = {}
    for r in range(1, ws.max_row + 1):
        for cols in [(1, 2, 3), (5, 6, 7), (9, 10, 11)]:
            zc, cc, nm = [ws.cell(r, c).value for c in cols]
            if zc is None or cc is None or nm is None:
                continue
            code = str(cc).strip()
            if not re.fullmatch(r'[A-Z]{2}', code):
                continue
            zone = str(zc).strip()
            name = str(nm).strip()
            if zone not in fedex_zone_rates:
                continue
            if not en_name(code):
                continue
            country_zone.setdefault(code, zone)
            zh_to_code.setdefault(name, code)
    zh_to_code.update(ZHS_ALIASES)

    # UPS zone rates
    ws = wb['上海UPS']
    ups_zone_rates = {}
    for col in range(2, 11):
        zone = ws.cell(8, col).value
        label = ws.cell(9, col).value
        base = ws.cell(10, col).value
        extra = ws.cell(11, col).value
        if zone is None or base is None or extra is None:
            continue
        ups_zone_rates[str(zone).strip()] = {
            'label': str(label).replace('\n', ' / ') if label else '',
            'base': money(base), 'extra': money(extra),
            'source_col': ws.cell(8, col).coordinate.split('8')[0],
        }

    # Country -> UPS zone
    ws = wb['UPS分区']
    ups_country_zone = {}
    for r in range(1, ws.max_row + 1):
        zc, cc, nm = [ws.cell(r, c).value for c in (1, 2, 3)]
        if zc is None or cc is None or nm is None:
            continue
        code = str(cc).strip().upper()
        if not re.fullmatch(r'[A-Z]{2}', code):
            continue
        zone = str(zc).strip()
        if zone not in ups_zone_rates:
            continue
        if not en_name(code):
            continue
        ups_country_zone.setdefault(code, zone)

    # Dedicated lanes
    ws = wb['专线']
    lanes = []
    for r in range(5, ws.max_row + 1):
        raw_name = ws.cell(r, 1).value
        if not raw_name:
            continue
        base = ws.cell(r, 4).value
        extra = ws.cell(r, 5).value
        if base is None or extra is None:
            continue
        names = [x.strip() for x in re.split('[,，]', str(raw_name)) if x.strip()]
        codes = [zh_to_code[x] for x in names if x in zh_to_code]
        if not codes:
            continue
        note = ws.cell(r, 8).value
        extra_note = ws.cell(r, 9).value
        paused = '暂停' in str(extra_note or '')
        lanes.append({
            'codes': codes,
            'base': money(base),
            'extra': money(extra),
            'carrier': carrier_en(ws.cell(r, 7).value),
            'days': days_en(ws.cell(r, 6).value),
            'max_weight': max_weight(note),
            'notes': '; '.join(x for x in [clean_note(note), clean_note(extra_note)] if x),
            'active': 0 if paused else 1,
            'source_ref': f"专线!A{r}:I{r}",
            'source_row': r,
        })

    cards = []
    for code, zone in country_zone.items():
        z = fedex_zone_rates[zone]
        cards.append({
            'card_key': f'fedex:{code}:{EFFECTIVE}',
            'country_code': code,
            'country_name': en_name(code),
            'carrier': 'FedEx',
            'service_name': 'Shanghai FedEx Freeze-Dried',
            'zone_code': zone,
            'base_weight': 0.5,
            'base_price_rmb': z['base'],
            'extra_weight_unit': 0.5,
            'extra_price_rmb': z['extra'],
            'max_weight_kg': None,
            'estimated_days': '7-10 days',
            'includes_duties': 1 if code == 'US' else 0,
            'notes': 'Includes fuel and peak-season surcharge. Remote-area, oversize, address-correction and customs charges may be billed separately.',
            'source_sheet': '上海联邦',
            'source_row': 11,
            'source_ref': f"上海联邦!{z['source_col']}11:{z['source_col']}12",
            'rate_version': RATE_VERSION,
            'is_active': 1,
            'priority': 10 if code == 'US' else 0,
        })

    for code, zone in ups_country_zone.items():
        z = ups_zone_rates[zone]
        cards.append({
            'card_key': f'ups:{code}:{EFFECTIVE}',
            'country_code': code,
            'country_name': en_name(code),
            'carrier': 'UPS',
            'service_name': 'Shanghai UPS Freeze-Dried',
            'zone_code': zone,
            'base_weight': 0.5,
            'base_price_rmb': z['base'],
            'extra_weight_unit': 0.5,
            'extra_price_rmb': z['extra'],
            'max_weight_kg': None,
            'estimated_days': '7-10 days',
            'includes_duties': 0,
            'notes': 'Includes fuel and peak-season surcharge. Duties, remote-area, oversize, address-correction and customs charges may be billed separately.',
            'source_sheet': '上海UPS',
            'source_row': 10,
            'source_ref': f"上海UPS!{z['source_col']}10:{z['source_col']}11",
            'rate_version': RATE_VERSION,
            'is_active': 1,
            'priority': 0,
        })

    for lane in lanes:
        for code in lane['codes']:
            name = en_name(code)
            if not name:
                continue
            cards.append({
                'card_key': f"dedicated:{code}:{EFFECTIVE}",
                'country_code': code,
                'country_name': name,
                'carrier': 'Freeze-Dried Dedicated Line',
                'service_name': 'Freeze-Dried Dedicated Line',
                'zone_code': None,
                'base_weight': 0.5,
                'base_price_rmb': lane['base'],
                'extra_weight_unit': 0.5,
                'extra_price_rmb': lane['extra'],
                'max_weight_kg': lane['max_weight'],
                'estimated_days': lane['days'],
                'includes_duties': 0,
                'notes': ('Includes fuel. ' + lane['notes']).strip(),
                'source_sheet': '专线',
                'source_row': lane['source_row'],
                'source_ref': lane['source_ref'],
                'rate_version': RATE_VERSION,
                'is_active': lane['active'],
                'priority': 0,
            })

    # De-duplicate: FedEx first, dedicated second; keep one per key.
    dedup = {}
    for card in cards:
        dedup.setdefault(card['card_key'], card)
    cards = list(dedup.values())
    cards.sort(key=lambda c: (c['country_code'], -c['priority'], c['service_name']))

    countries = []
    seen = set()
    for code in CURRENT_ORDER:
        name = en_name(code)
        if not name:
            continue
        countries.append({'code': code, 'name': name, 'zone': CURRENT_ZONE.get(code, 'standard')})
        seen.add(code)
    rest = []
    all_codes = set(country_zone) | set(ups_country_zone)
    for code in all_codes:
        if code in seen:
            continue
        name = en_name(code)
        if name:
            rest.append({'code': code, 'name': name, 'zone': 'standard'})
    rest.sort(key=lambda x: x['name'])
    countries.extend(rest)
    countries.append({'code': 'OTHER', 'name': 'Other / International', 'zone': 'other'})

    print('fedex zones', fedex_zone_rates)
    print('ups zones', ups_zone_rates)
    print('countries', len(countries), 'cards', len(cards), 'active', sum(c['is_active'] for c in cards))
    print('ups countries', len(ups_country_zone), 'ups cards', sum(1 for c in cards if c['carrier'] == 'UPS'))
    print('codes missing rate', sorted(set(x['code'] for x in countries) - {'OTHER'} - {c['country_code'] for c in cards}))
finally:
    wb.close()

# SQL file
cols = ['card_key','country_code','country_name','carrier','service_name','zone_code','base_weight','base_price_rmb','extra_weight_unit','extra_price_rmb','max_weight_kg','estimated_days','includes_duties','notes','source_sheet','source_row','source_ref','rate_version','is_active','priority']
lines = []
lines.append('-- Shipping rate cards imported from Qiaochi International Logistics 2026.11.16 price workbook.')
lines.append('-- Prices are RMB as quoted by FedEx / UPS / dedicated line; the API converts with live USD/CNY and adds USD 5.')
lines.append('CREATE TABLE IF NOT EXISTS shipping_rate_cards (')
lines.append('    id INTEGER PRIMARY KEY AUTOINCREMENT,')
lines.append('    card_key TEXT NOT NULL UNIQUE,')
lines.append('    country_code TEXT NOT NULL,')
lines.append('    country_name TEXT NOT NULL,')
lines.append('    carrier TEXT NOT NULL,')
lines.append('    service_name TEXT NOT NULL,')
lines.append('    zone_code TEXT,')
lines.append('    base_weight REAL NOT NULL DEFAULT 0.5,')
lines.append('    base_price_rmb REAL NOT NULL,')
lines.append('    extra_weight_unit REAL NOT NULL DEFAULT 0.5,')
lines.append('    extra_price_rmb REAL NOT NULL,')
lines.append('    max_weight_kg REAL,')
lines.append('    estimated_days TEXT,')
lines.append('    includes_duties INTEGER NOT NULL DEFAULT 0,')
lines.append('    notes TEXT,')
lines.append('    source_sheet TEXT,')
lines.append('    source_row INTEGER,')
lines.append('    source_ref TEXT,')
lines.append('    rate_version TEXT,')
lines.append('    is_active INTEGER NOT NULL DEFAULT 1,')
lines.append('    priority INTEGER NOT NULL DEFAULT 0,')
lines.append('    created_at DATETIME DEFAULT CURRENT_TIMESTAMP')
lines.append(');')
lines.append('CREATE INDEX IF NOT EXISTS idx_shipping_rate_cards_country ON shipping_rate_cards(country_code, is_active);')
lines.append('')
rows = []
for c in cards:
    vals = []
    for col in cols:
        v = c[col]
        if v is None:
            vals.append('NULL')
        elif isinstance(v, (int, float)):
            vals.append(str(v))
        else:
            vals.append(sql_escape(v))
    rows.append('(' + ', '.join(vals) + ')')
for start in range(0, len(rows), 100):
    batch = rows[start:start + 100]
    lines.append('INSERT OR REPLACE INTO shipping_rate_cards (' + ', '.join(cols) + ') VALUES')
    lines.append(',\n'.join(batch) + ';')
OUT_SQL.parent.mkdir(parents=True, exist_ok=True)
OUT_SQL.write_text('\n'.join(lines) + '\n', encoding='utf-8')

# CSV file
fieldnames = cols + ['base_price_usd_at_6_75','extra_price_usd_at_6_75']
with OUT_CSV.open('w', newline='', encoding='utf-8-sig') as f:
    writer = csv.DictWriter(f, fieldnames=fieldnames)
    writer.writeheader()
    for c in cards:
        row = dict(c)
        row['base_price_usd_at_6_75'] = round(c['base_price_rmb'] / 6.75, 2)
        row['extra_price_usd_at_6_75'] = round(c['extra_price_rmb'] / 6.75, 2)
        writer.writerow(row)

# JS country list
js = ['export const countriesList = [']
for c in countries:
    js.append(f"    {{ code: '{c['code']}', name: {json.dumps(c['name'], ensure_ascii=False)}, zone: '{c['zone']}' }},")
js.append('];')
js.append('')
OUT_JS.write_text('\n'.join(js), encoding='utf-8')
print('wrote', OUT_SQL, OUT_CSV, OUT_JS)
print('first countries', [c['code'] for c in countries[:12]], 'last', countries[-1])
