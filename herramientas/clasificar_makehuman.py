"""Clasifica las piezas de MakeHuman. Uso: clasificar_makehuman.py medidas.json salida.json"""
import json,re,sys,collections
TEMA=r'hero|monk_robe|viking|scifi|mc-|cyborg|ninja|wizard|mars_suit|medieval|mycenaean|pirate|elf_shoes|corinthian|templar|skull_helmet|warrior|horned|witchy_hallows|santa|xmas|brave_feathers|charity_veil|m1_helmet|m1951|kz45|leather_helmet|pith_helmet|hand_claws|kalistick|sceptre|hammer|wooden_bow|short_bow|sword|dagger|_gun|akm_|l1a1|m1911|p-ivy|tactical|scuba|diver|head_mirror|stethoscope|fire_suit|covid|bag_on_head|doc_ock|quixote|maid_bonnet|the_swan|caesar_|uncle_joshis|erotic|mma_|light_body'
MARCA=r'ayanami|yoko_tsuno|spider-gwen|deathnote|kill_bill|maga_hat|tennis_racket|uniform_(jacket|pants)|culturalibre_sneakers|electric_guitar|zombie_killer'
CULT=r'native_american|qipao|kimono|lusekofta'
R=json.load(open(sys.argv[1])); out=[]
for o in R:
    n=o['nombre']
    if re.search(MARCA,n): e,m='revisar_marca','marca, personaje o emblema'
    elif re.search(TEMA,n): e,m='descartada','disfraz, histórico, arma o fuera de tema'
    elif 'AGPL' in o['lic_arch'] or not o['lic_arch'] or {'CC0','CC-BY'}<= {o['lic_arch'],o['tabla']}: e,m='licencia_en_duda',f"archivo: {o['lic_arch'][:5] or 'sin dato'}; catálogo: {o['tabla']}"
    elif re.search(CULT,n): e,m='apta','cultural: nombre y contexto cuidados'
    else: e,m='apta',''
    out.append(dict(nombre=n,categoria=re.sub(r'\d+$','',o['cat']),autor=o['autor'],licencia=o['tabla'],enlace=o['url'],triangulos=o['tris'],textura=o['tex'],reducir=o['tris']>15000,estado=e,motivo=m))
out.sort(key=lambda o:(o['categoria'],o['estado'],o['nombre'])); json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False,indent=1)
t=collections.defaultdict(collections.Counter)
for o in out: t[o['categoria']][o['estado']]+=1; t['TOTAL'][o['estado']]+=1; t[o['categoria']]['reducir']+=o['reducir'] and o['estado']=='apta'; t['TOTAL']['reducir']+=o['reducir'] and o['estado']=='apta'
for k,v in t.items(): print(k,dict(v))
for e in('descartada','revisar_marca'): print(e,[o['nombre'] for o in out if o['estado']==e])
