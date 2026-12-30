"""Lê a planilha de jogos no Google Sheets e atualiza o dados.json do site.

Roda sozinho no GitHub Actions. O link da planilha fica no segredo PLANILHA e nunca aparece aqui.
Só lê as abas de jogos listadas em ABAS. Se algo vier estranho, para sem mexer no site.
"""
import io, json, os, re, sys, unicodedata, urllib.parse, urllib.request, hashlib
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DADOS, CAPAS, CACHE = RAIZ / 'dados.json', RAIZ / 'capas', Path(__file__).with_name('capas.json')
ABAS = ('CATÁLOGO', 'PREFERIDOS', 'HALL DA FAMA', 'FILA', 'FRANQUIAS', 'CAPAS')
STATUS = {'Zerado', 'Jogando', 'Pausado', 'Dropado'}
HOJE = datetime.now(timezone(timedelta(hours=-3))).date()
OFICIAIS = ('https://shared.akamai.steamstatic.com/', 'https://upload.wikimedia.org/')
AGENTE = {'User-Agent': 'catalogo-paiva/1.0 (+https://github.com/gblpaiva/catalogo-paiva)'}


def baixa(url, limite, espera=60):
    if not url.startswith('https://'):
        raise ValueError('só aceito https')
    with urllib.request.urlopen(urllib.request.Request(url, headers=AGENTE), timeout=espera) as r:
        b = r.read(limite + 1)
    if len(b) > limite:
        raise ValueError('arquivo grande demais')
    return b


def slug(t):
    t = unicodedata.normalize('NFD', str(t).lower().replace("'", '').replace('’', ''))
    return re.sub(r'[^a-z0-9]+', '-', t.encode('ascii', 'ignore').decode()).strip('-')


def texto(v):
    return re.sub(r'\s+', ' ', str(v)).strip() if v not in (None, '') else None


def numero(v):
    if isinstance(v, bool) or v in (None, ''):
        return None
    try:
        v = float(str(v).replace(',', '.'))
    except ValueError:
        return None
    return int(v) if v == int(v) else round(v, 1)


def quando(v):
    """Data vira '2026-12-25'; só o ano vira 2014."""
    if isinstance(v, datetime):
        return v.date().isoformat()
    if isinstance(v, date):
        return v.isoformat()
    t = texto(v)
    if not t:
        return None
    m = re.fullmatch(r'(\d{1,2})/(\d{1,2})/(\d{2}|\d{4})', t)
    if m:
        d, me, a = map(int, m.groups())
        try:
            return date(a + 2000 if a < 100 else a, me, d).isoformat()
        except ValueError:
            return None
    n = numero(t)
    return n if isinstance(n, int) and 1970 <= n <= 2100 else None


def cabecalho(ws, obrigatorio):
    """Acha a linha de títulos e devolve (linha, {título: coluna}), sem depender da posição."""
    for linha in ws.iter_rows(min_row=1, max_row=12):
        c = {texto(x.value): x.column for x in linha if texto(x.value)}
        if obrigatorio <= set(c):
            return linha[0].row, c
    raise ValueError(f'não achei os títulos da aba {ws.title}')


def le_catalogo(ws):
    l0, c = cabecalho(ws, {'Status', 'Título', 'Nota', 'Zerado'})
    jogos, usados = [], set()
    for r in range(l0 + 1, ws.max_row + 1):
        v = lambda k: ws.cell(r, c[k]).value if k in c else None
        t, st = texto(v('Título')), texto(v('Status'))
        if not t or st not in STATUS:
            continue
        s = base = slug(t) or f'jogo-{r}'
        n = 2
        while s in usados:
            s, n = f'{base}-{n}', n + 1
        usados.add(s)
        com = v('Comentário')
        j = dict(t=t, s=s, st=st, n=numero(v('Nota')), p=texto(v('Plataforma')), g=texto(v('Gênero')), i=texto(v('Indie')) == 'Sim',
                 l=numero(v('Lançado')), de=quando(v('Iniciado')), z=quando(v('Zerado')), h=numero(v('Horas')), d=texto(v('Dific.')),
                 r=numero(v('Replay')), c=str(com).strip()[:20000] if texto(com) else None)
        jogos.append({k: x for k, x in j.items() if x is not None})
    return jogos


def le_preferidos(ws, acha):
    """Os 10 da vida ficam acima dos 'TOP 3 ...'; cada TOP 3 vai até a coluna do próximo."""
    celulas = [(x.row, x.column, texto(x.value)) for l in ws.iter_rows(min_row=4) for x in l if texto(x.value)]
    topos = sorted((c, r, t[6:].strip()) for r, c, t in celulas if t.upper().startswith('TOP 3 '))
    corte = min((r for _, r, _ in topos), default=10**6)
    top10, top3 = [], []
    for r, c, t in sorted(celulas):
        if r < corte and acha(t) and acha(t) not in top10:
            top10.append(acha(t))
    nomes = {'PS2': 'PS2', 'PC': 'PC', 'PS5': 'PS5', 'SWITCH': 'Switch', 'CELULAR': 'Celular'}
    for i, (c0, r0, nome) in enumerate(topos):
        c1 = next((c for c, r, _ in topos[i + 1:] if r == r0), 10**6)
        js = []
        for r, c, t in sorted(celulas):
            if r > r0 and c0 <= c < c1 and acha(t) and acha(t) not in js:
                js.append(acha(t))
        top3.append(dict(nome=nomes.get(nome.upper(), nome), jogos=js[:3]))
    return top10[:10], top3


def le_hall(ws, acha):
    goty = {}
    for l in ws.iter_rows(min_row=4):
        for x in l:
            a = numero(x.value)
            if isinstance(a, int) and 1980 <= a <= 2100:
                for r in range(x.row + 1, x.row + 4):
                    t = acha(texto(ws.cell(r, x.column).value))
                    if t:
                        goty[str(a)] = t
                        break
    return goty


def le_premios(wb, acha):
    premios = {}
    for nome in wb.sheetnames:
        m = re.fullmatch(r'GOTY (\d{4})', nome)
        if not m:
            continue
        ws = wb[nome]
        l0, c = cabecalho(ws, {'Categoria', 'Vencedor'})
        lista = []
        jogo = lambda t: acha(t) or t  # vencedor que não é jogo do catálogo (ex.: um momento) entra como texto
        for r in range(l0 + 1, l0 + 31):
            cat = texto(ws.cell(r, c['Categoria']).value)
            if not cat:
                continue
            ind = [jogo(texto(ws.cell(r, c[k]).value)) for k in ('Indicado 1', 'Indicado 2', 'Indicado 3') if k in c]
            x = dict(c=cat[:80], v=(jogo(texto(ws.cell(r, c['Vencedor']).value)) or '')[:200] or None, i=[k for k in ind if k] or None,
                     q=(texto(ws.cell(r, c['Por quê']).value) or '')[:2000] or None if 'Por quê' in c else None)
            # personagem não tem ficha no catálogo: a foto dele fica em capas/premio-<nome>.jpg
            if x['v'] and (CAPAS / f'premio-{slug(x["v"])}.jpg').exists():
                x['img'] = f'capas/premio-{slug(x["v"])}.jpg'
            if x['v'] or x['i']:
                lista.append({k: y for k, y in x.items() if y})
        if lista:
            premios[m[1]] = lista
    return premios


def le_fila(ws, no_catalogo):
    l0, c = cabecalho(ws, {'Jogo', 'Horas p/ zerar'})
    fila = []
    for r in range(l0 + 1, ws.max_row + 1):
        v = lambda k: ws.cell(r, c[k]).value if k in c else None
        t = texto(v('Jogo'))
        if not t or slug(t) in no_catalogo:
            continue
        x = dict(t=t, h=numero(v('Horas p/ zerar')), p=texto(v('Onde dá pra jogar')), tenho=texto(v('Já tenho')) == 'Sim' or None,
                 pri=texto(v('Prioridade')), o=texto(v('Observação')))
        fila.append({k: y for k, y in x.items() if y is not None})
    return fila


def le_franquias(ws, acha):
    """Cada cartão tem a linha 'COMPLETA 3 de 3' ou '1 de 2 zerados': o nome está acima e os jogos, abaixo."""
    fr = []
    for l in ws.iter_rows(min_row=4):
        for x in l:
            if not re.fullmatch(r'(COMPLETA\s+)?\d+ de \d+( zerados)?', texto(x.value) or ''):
                continue
            nome = next((texto(ws.cell(r, x.column).value) for r in range(x.row - 1, 3, -1) if texto(ws.cell(r, x.column).value)), None)
            js = []
            for r in range(x.row + 1, x.row + 15):
                t = texto(ws.cell(r, x.column).value)
                if not t:
                    break
                js.append(acha(t) or t)
            if nome and js:
                fr.append(dict(nome=nome, jogos=js))
    return fr


# ---------------------------------------------------------------- capas
EDICOES = r'\b(the )?(definitive|remastered|directors cut|game of the year|goty|complete|enhanced|legacy|special|deluxe)( edition)?\b'


def chave(t):
    t = re.sub(r'\bgta\b', 'grand theft auto', slug(t).replace('-', ' '))
    return re.sub(r'\s+', ' ', re.sub(EDICOES, '', t)).strip()


def procura_steam(nome):
    q = urllib.parse.urlencode(dict(term=re.sub(r'\bGTA\b', 'Grand Theft Auto', nome), l='english', cc='US'))
    r = json.loads(baixa(f'https://store.steampowered.com/api/storesearch/?{q}', 2_000_000, 20))
    ids = [i['id'] for i in r.get('items', []) if i.get('type') == 'app' and chave(i.get('name', '')) == chave(nome)]
    if not ids:
        return None
    pedido = dict(ids=[dict(appid=ids[0])], context=dict(language='english', country_code='US'), data_request=dict(include_assets=True))
    u = 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=' + urllib.parse.quote(json.dumps(pedido))
    a = json.loads(baixa(u, 2_000_000, 20))['response']['store_items'][0].get('assets', {})
    arq = a.get('library_capsule', '')
    return f'{OFICIAIS[0]}store_item_assets/steam/apps/{int(ids[0])}/{arq}' if re.fullmatch(r'[\w./-]+\.(jpg|png)', arq) else None


def procura_wikipedia(nome):
    q = urllib.parse.urlencode(dict(action='query', generator='search', gsrsearch=f'{nome} video game', gsrlimit=5, prop='pageimages',
                                    piprop='original', pilicense='any', format='json', formatversion=2))
    r = json.loads(baixa(f'https://en.wikipedia.org/w/api.php?{q}', 2_000_000, 20))
    for p in sorted(r.get('query', {}).get('pages', []), key=lambda p: p.get('index', 99)):
        u = p.get('original', {}).get('source', '').split('?')[0]
        if chave(re.sub(r'\((\d{4} )?video game\)', '', p['title'])) == chave(nome) and u.startswith(OFICIAIS[1]) and u.lower().endswith(('.jpg', '.jpeg', '.png')):
            return u
    return None


def copia_imagem(url, s):
    """Link de outro site: copia, confere que é imagem mesmo e regrava limpa. O visitante só carrega do próprio site."""
    from PIL import Image
    arq = CAPAS / f'link-{s}-{hashlib.sha256(url.encode()).hexdigest()[:8]}.jpg'
    if not arq.exists():
        Image.MAX_IMAGE_PIXELS = 40_000_000
        im = Image.open(io.BytesIO(baixa(url, 15_000_000, 30)), formats=('JPEG', 'PNG', 'WEBP'))
        im = im.convert('RGB')
        im.thumbnail((600, 900))
        im.save(arq, 'JPEG', quality=84, progressive=True)
    return f'capas/{arq.name}'


def poe_capas(jogos, links):
    cache = json.loads(CACHE.read_text('utf-8')) if CACHE.exists() else {}
    proprias = {p.stem for p in CAPAS.glob('*.jpg') if not p.name.startswith('link-')}
    usadas = set()
    buscas = 0
    for j in jogos:
        s, capa = j['s'], None
        semplat = re.sub(r'\s*[-+(:]?\s*\bplatina\b.*$', '', j['t'], flags=re.I).strip()
        base = slug(re.sub(r'\s+[\d.]+$', '', semplat)) if semplat != j['t'] and re.search(r'\d\.\d', semplat) else slug(semplat)
        link = links.get(s) or links.get(base)
        if s in proprias:
            capa = f'capas/{s}.jpg'
        elif base in proprias:
            capa = f'capas/{base}.jpg'
        elif link and link.startswith(OFICIAIS):
            capa = link
        elif link:
            try:
                capa = copia_imagem(link, s)
                usadas.add(Path(capa).name)
            except Exception as e:
                print(f'aviso: não consegui usar o link de capa de "{j["t"]}" ({type(e).__name__})')
        if not capa:
            c = cache.get(base, {})
            if c.get('capa'):
                capa = c['capa']
            elif buscas < 25 and (not c or date.fromisoformat(c['em']) <= HOJE - timedelta(days=7)):
                buscas += 1
                for f in (procura_steam, procura_wikipedia):
                    try:
                        capa = f(semplat)
                    except Exception as e:
                        print(f'aviso: a busca de capa falhou para "{j["t"]}" ({type(e).__name__})')
                    if capa:
                        break
                cache[base] = {k: v for k, v in dict(capa=capa, em=HOJE.isoformat()).items() if v}
                print(f'capa de "{j["t"]}":', 'achei' if capa else 'não achei')
        if capa:
            j['capa'] = capa
    for p in CAPAS.glob('link-*.jpg'):
        if p.name not in usadas:
            p.unlink()
    CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=1, sort_keys=True) + '\n', 'utf-8')


# ---------------------------------------------------------------- tudo junto
def monta(wb):
    faltam = [a for a in ABAS if a not in wb.sheetnames and a != 'CAPAS']
    if faltam:
        raise ValueError(f'faltam abas na planilha: {", ".join(faltam)}')
    jogos = le_catalogo(wb['CATÁLOGO'])
    por = {}
    for j in jogos:
        por.setdefault(slug(j['t']), j['t'])
    acha = lambda t: por.get(slug(t)) if t else None
    top10, top3 = le_preferidos(wb['PREFERIDOS'], acha)
    links = {}
    if 'CAPAS' in wb.sheetnames:
        ws = wb['CAPAS']
        l0, c = cabecalho(ws, {'Jogo', 'Link da imagem'})
        for r in range(l0 + 1, ws.max_row + 1):
            t, u = texto(ws.cell(r, c['Jogo']).value), texto(ws.cell(r, c['Link da imagem']).value)
            if t and u and re.fullmatch(r'https://[^\s"<>\\]{4,1500}', u):
                links[slug(t)] = u
    D = dict(goty=dict(sorted(le_hall(wb['HALL DA FAMA'], acha).items())), premios=le_premios(wb, acha), top10=top10, top3=top3,
             franquias=le_franquias(wb['FRANQUIAS'], acha), jogos=jogos, fila=le_fila(wb['FILA'], set(por)))
    # travas: se a planilha vier quebrada ou pela metade, o site fica como está
    antes = json.loads(DADOS.read_text('utf-8')) if DADOS.exists() else {}
    for k, minimo in (('jogos', 50), ('franquias', 1), ('top10', 1), ('goty', 1)):
        velho = len(antes.get(k, []))
        if len(D[k]) < max(minimo, velho * .7):
            raise ValueError(f'{k} veio com {len(D[k])} itens e antes tinha {velho}: não vou publicar isso')
    poe_capas(jogos, links)
    return D, antes


def grava(D, antes):
    if {k: v for k, v in antes.items() if k != 'atualizado'} == D:
        print('nada mudou')
        return
    D = dict(atualizado=HOJE.isoformat(), **D)
    d = lambda o: json.dumps(o, ensure_ascii=False)
    corpo = ',\n'.join(f'"{k}": ' + ('[\n' + ',\n'.join(d(x) for x in v) + '\n]' if k in ('jogos', 'fila', 'franquias') else d(v)) for k, v in D.items())
    json.loads('{' + corpo + '}')
    DADOS.write_text('{\n' + corpo + '\n}\n', 'utf-8')
    z = sum(j['st'] == 'Zerado' for j in D['jogos'])
    print(f'atualizado: {len(D["jogos"])} jogos, {z} zerados, {len(D["fila"])} na fila, {len(D["franquias"])} franquias, {sum("capa" in j for j in D["jogos"])} com capa')


def principal():
    m = re.search(r'[A-Za-z0-9_-]{30,}', os.environ.get('PLANILHA', ''))
    if not m:
        print('Falta o segredo PLANILHA com o link da planilha. Nada foi mudado.')
        return
    print(f'::add-mask::{m[0]}')
    import openpyxl
    try:
        b = baixa(f'https://docs.google.com/spreadsheets/d/{m[0]}/export?format=xlsx', 80_000_000, 120)
    except Exception as e:
        sys.exit(f'não consegui baixar a planilha ({type(e).__name__} {getattr(e, "code", "")}). Ela está compartilhada por link, como Leitor?')
    if b[:2] != b'PK':
        sys.exit('o Google não devolveu a planilha. Ela está compartilhada por link, como Leitor?')
    wb = openpyxl.load_workbook(io.BytesIO(b), data_only=True)
    try:
        grava(*monta(wb))
    except ValueError as e:
        sys.exit(f'parei sem mexer no site: {e}')


if __name__ == '__main__':
    principal()
