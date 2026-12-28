"""Generate the editable site menu from menu-catalogue.txt.
Format: category, group and section note, then name|price or variant:price;...|description.
Source was transcribed from the two supplied Sushi Airways menus; page numbers are retained here for verification.
"""
from pathlib import Path
from html import escape as E
import re, json
ROOT=Path(__file__).resolve().parent.parent
source=(ROOT/'scripts/menu-catalogue.txt').read_text().splitlines()
cats=[]
for line in source:
    if not line.strip():continue
    if line.startswith('@'):
        key,title=line[1:].split('|',1); cat={'id':key,'title':title,'groups':[]};cats.append(cat)
    elif line.startswith('#'):
        title,page,*note=line[1:].split('|');group={'title':title,'sourcePage':page,'note':note[0] if note else '', 'items':[]};cat['groups'].append(group)
    else:
        name,price,*desc=line.split('|');prices=[{'label':p.split(':')[0], 'amount':int(p.split(':')[1])} if ':' in p else {'label':'','amount':int(p)} for p in price.split(';')]
        group['items'].append({'name':name,'description':desc[0] if desc else '', 'prices':prices})
# Attach approved real photography to exact catalogue rows, never to a similarly named dish.
photo_entries=json.loads((ROOT/'scripts/menu-photos.json').read_text())
photo_map={(p['category'],p['group'],p['name']):p for p in photo_entries}
matched=set()
for c in cats:
    for g in c['groups']:
        for item in g['items']:
            key=(c['id'],g['title'],item['name'])
            if key in photo_map:
                info=photo_map[key]
                assert (ROOT/'dist'/info['src']).is_file(), info['src']
                item['photo']={k:v for k,v in info.items() if k not in ('category','group','name')}
                matched.add(key)
assert matched==set(photo_map), f'Unmatched photography: {set(photo_map)-matched}'
# Retain searchable, crawlable HTML and update in one place
short_labels={'starters':'Starters & salads','sushi':'Sushi & sashimi','grill':'Seafood & grill','bowls':'Rice & noodles','omakase':'Omakase','kids':"Kids’ meals",'dessert':'Desserts','drinks':'Non-alcoholic','bar':'Alcoholic bar'}
tabs=[('highlights','Highlights'),('all','Dining menu')]+[(c['id'],short_labels[c['id']]) for c in cats]
tab_markup='\n'.join(f'<button role="tab" aria-selected="{str(i==0).lower()}" aria-controls="menu-panel" id="tab-{k}" data-filter="{k}" tabindex="{0 if i==0 else -1}">{E(n)}</button>' for i,(k,n) in enumerate(tabs))
opts=''.join(f'<option value="{k}">{E(n)}</option>' for k,n in tabs)
highlight_cards=[
    ('sushi','photo-sushi','Sushi & sashimi','Nigiri, sashimi, maki, gunkan and hand rolls.','Salmon nigiri $8'),
    ('bowls','photo-don','Rice bowls & noodles','Donburi, chilled soba and shoyu ramen.','Chicken Teriyaki Don $16'),
    ('starters','photo-finger','Small plates & salads','Japanese appetisers, salads and carpaccio.','Gyoza $8')
]
cards=''.join(f'<article class="menu-card"><div class="food-image {photo}" role="img" aria-label="Illustrative {E(title)}"></div><div class="menu-card-copy"><h3>{E(title)}</h3><p>{E(desc)}</p><p class="sample-price">{E(sample)}</p><button class="text-link" data-category="{key}">View menu</button></div></article>' for key,photo,title,desc,sample in highlight_cards)
sections=[]
for c in cats:
    groups=[]
    for g in c['groups']:
        rows=[]
        for item in g['items']:
            price=''.join(f'<span class="price-option">{("<span class=price-label>"+E(p["label"])+"</span>") if p["label"] else ""}<strong>${p["amount"]}</strong></span>' for p in item['prices'])
            desc=f'<p>{E(item["description"])}</p>' if item['description'] else ''
            photograph=item.get('photo')
            thumb=''
            if photograph:
                caption=photograph.get('caption',item['name'])
                position=photograph.get('position','center')
                thumb=f'<button type="button" class="dish-photo" data-dish-photo="{E(photograph["src"])}" data-photo-caption="{E(caption)}" data-photo-position="{E(position)}" aria-label="View photo of {E(item["name"])}"><img src="{E(photograph["src"])}" alt="{E(photograph["alt"])}" loading="lazy" decoding="async"></button>'
            rows.append(f'<li class="dish-row">{thumb}<div class="dish-info"><h5>{E(item["name"])}</h5>{desc}</div><div class="dish-prices">{price}</div></li>')
        note=f'<p class="group-note">{E(g["note"])}</p>' if g['note'] else ''
        groups.append(f'<section class="dish-group"><h4>{E(g["title"])}</h4>{note}<ul class="dish-list">{"".join(rows)}</ul></section>')
    bar_note='<p class="category-note">Alcohol is served only to guests aged 18 and above. Please enjoy responsibly.</p>' if c['id']=='bar' else ''
    sections.append(f'<section class="catalogue-category" data-menu-category="{c["id"]}"><h3>{E(c["title"])}</h3>{bar_note}<div class="dish-groups">{"".join(groups)}</div></section>')
render=f'''
    <div class="menu-tools">
      <div class="menu-search"><label for="menu-search">Search the dining menu</label><div class="search-field"><input type="search" id="menu-search" placeholder="Try salmon, donburi or gyoza" autocomplete="off"><button type="button" id="clear-search" hidden>Clear</button></div></div>
      <label class="category-select" for="menu-category">Browse category<select id="menu-category">{opts}</select></label>
    </div>
    <div class="menu-tabs" role="tablist" aria-label="Menu categories">{tab_markup}</div>
    <p class="menu-note price-terms">All prices are in SGD and subject to 10% service charge and prevailing government taxes. Images are for illustration only.</p>
    <p id="menu-status" class="menu-status" aria-live="polite"></p>
    <div id="menu-panel" role="tabpanel" aria-labelledby="tab-highlights" tabindex="0">
      <div class="menu-grid" id="menu-highlights">{cards}</div>
      <div class="full-menu-action" id="full-menu-action"><button class="btn outline-dark" data-category="all">View dining menu</button></div>
      <div id="catalogue">{"".join(sections)}</div>
      <div class="menu-empty" id="menu-empty" hidden><h3>No matching dishes</h3><p>Try another dish, ingredient or category.</p><button class="text-link" data-category="all">View dining menu</button></div>
    </div>
'''
p=ROOT/'dist/index.html';html=p.read_text()
if '<!-- MENU-CATALOGUE-START -->' not in html:
    start=html.index('    <div class="menu-tabs"')
    end=html.index('    <aside class="dietary"',start)
    html=html[:start]+'    <!-- MENU-CATALOGUE-START -->\n    <!-- MENU-CATALOGUE-END -->\n'+html[end:]
html=re.sub(r'(<!-- MENU-CATALOGUE-START -->).*?(<!-- MENU-CATALOGUE-END -->)',lambda m:m.group(1)+render+'    '+m.group(2),html,flags=re.S)
html=html.replace('Private website concept · Illustrative imagery · Pricing and booking details pending approval','Private website concept · Illustrative imagery · Booking details pending confirmation')
p.write_text(html)
(ROOT/'dist/menu-data.json').write_text(json.dumps({'currency':'SGD','priceNote':'All prices are subject to 10% service charge and prevailing government taxes.','categories':cats},ensure_ascii=False,indent=2)+'\n')
print(f'Generated {sum(len(g["items"]) for c in cats for g in c["groups"])} menu entries in {len(cats)} categories.')
