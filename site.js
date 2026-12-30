/* Paiva zerou
   Todo texto vindo dos dados entra com textContent ou setAttribute (função h), nunca como HTML.
   Por isso uma resenha com código dentro aparece como texto e não executa nada. */
'use strict';
{
const $ = s => document.querySelector(s);
const main = $('#conteudo');

/* ---------- utilitários ---------- */
function h(tag, props, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
    else if (k === 'vars') for (const [n, x] of Object.entries(v)) el.style.setProperty(n, x);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...filhos.flat(3).filter(f => f != null && f !== false));
  return el;
}
const num = v => v.toLocaleString('pt-BR');
const plural = (n, um, varios) => `${num(n)} ${n === 1 ? um : varios}`;
const semAcento = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const anoDe = j => typeof j.z === 'number' ? j.z : j.z ? +j.z.slice(0, 4) : null;
const dataBR = d => typeof d === 'number' ? String(d) : d.split('-').reverse().join('/');
const ordem = j => j.z == null ? (j.st === 'Dropado' && j.de) || '' : typeof j.z === 'number' ? j.z + '-00-00' : j.z;
const dias = j => typeof j.z === 'string' && typeof j.de === 'string' ? Math.round((Date.parse(j.z) - Date.parse(j.de)) / 864e5) + 1 : null;
const ehResenha = j => (j.c || '').length >= 60;

/* ---------- cores ---------- */
const PLAT = { PC: '#3f74f0', PS5: '#15b3cc', PS2: '#8a4df0', Celular: '#17a85c', Switch: '#ee3f33', 'Master System': '#d9620a' };
const CORES = ['var(--ver)', 'var(--lar)', 'var(--ama)', 'var(--vde)', 'var(--cia)', 'var(--azu)', 'var(--rox)', 'var(--ros)'];
const GEN = { 'Ação': 0, 'Corrida': 1, 'Plataforma': 2, 'Aventura': 3, 'Tower defense': 4, 'Tiro': 5, 'RPG': 6, 'Co-op / Party': 7, 'Terror': 6, 'Sandbox': 3, 'Puzzle': 5, 'Metroidvania': 4, 'Sobrevivência': 1, 'Estratégia': 2, 'Luta': 0, 'MOBA': 5, 'MMO': 7 };
const NOTA = { 11: ['#70ad47'], 10: ['#93c47d'], 9: ['#b6d7a8'], 8: ['#d9ead3'], 7: ['#fff2cc'], 6: ['#ffe599'], 5: ['#ffd966'], 4: ['#f4cccc'], 3: ['#ea9999'], 2: ['#e06666'], 1: ['#cc0000', '#fff'], 0: ['#000', '#fff'] };
const NOME = ['Virei hater', 'Tragédia', 'Terrível', 'Ruim', 'Medíocre', 'Tanto faz', 'Decente', 'Bom', 'Muito bom', 'Ótimo', 'Incrível', 'Lendário'];
const DIF = { SSS: 'Sem cabimento', SS: 'Para poucos', 'S+': 'Muito difícil', S: 'Difícil', A: 'Complicado', B: 'Médio', C: 'Fácil', D: 'Relaxante' };
const corGen = g => CORES[GEN[g] ?? [...(g || 'x')].reduce((a, c) => a + c.charCodeAt(0), 0) % 8];

/* ---------- pixel art ---------- */
const SVG = 'http://www.w3.org/2000/svg';
function sprite(linhas, cores, classe = 'sprite') {
  const L = Math.max(...linhas.map(l => l.length)), svg = document.createElementNS(SVG, 'svg'), d = {};
  svg.setAttribute('viewBox', `0 0 ${L} ${linhas.length}`);
  svg.setAttribute('class', classe);
  svg.setAttribute('aria-hidden', 'true');
  linhas.forEach((l, y) => [...l].forEach((c, x) => { if (c !== '.') d[c] = (d[c] || '') + `M${x} ${y}h1v1h-1z`; }));
  for (const c in d) {
    const p = document.createElementNS(SVG, 'path');
    p.setAttribute('d', d[c]);
    p.setAttribute('fill', cores?.[c] || 'currentColor');
    svg.append(p);
  }
  return svg;
}
const ARTE = {
  trofeu: ['..XXXXXX..', 'XXXXXXXXXX', 'X.XXXXXX.X', 'X.XXXXXX.X', '.XXXXXXXX.', '...XXXX...', '....XX....', '....XX....', '..XXXXXX..'],
  coracao: ['.XX...XX.', 'XwwX.XXXX', 'XwXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'],
  cartucho: ['.XXXXXXXXXX.', 'XXXXXXXXXXXX', 'XXwwwwwwwwXX', 'XXwXwwwwXwXX', 'XXwwwwwwwwXX', 'XXwXwwwwXwXX', 'XXwwXXXXwwXX', 'XXwwwwwwwwXX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', '.XX.XX.XX.X.', '.XX.XX.XX.X.'],
  balao: ['..XXXXXXXXXX..', '.XXXXXXXXXXXX.', 'XXXXXXXXXXXXXX', 'XXwwwwwwwwwwXX', 'XXXXXXXXXXXXXX', 'XXwwwwwwwXXXXX', 'XXXXXXXXXXXXXX', 'XXwwwwwwwwwXXX', '.XXXXXXXXXXXX.', '..XXXXXXXXXX..', '...XXX........', '...XX.........', '...X..........'],
  ampulheta: ['XXXXXXXXXX', '.X......X.', '.XwwwwwwX.', '..XwwwwX..', '...XwwX...', '....XX....', '...X.wX...', '..X..w.X..', '.X..www.X.', '.XwwwwwwX.', 'XXXXXXXXXX'],
  nuvem: ['.....XXXX.......', '...XXXXXXXX.....', '..XXXXXXXXXXXX..', 'XXXXXXXXXXXXXXXX'],
  pilha: ['.....XXXX.....', '.....XwwX.....', '.....XXXX.....', '..XXXX..XXXX..', '..XwwX..XwwX..', '..XXXX..XXXX..', 'XXXX.XXXX.XXXX', 'XwwX.XwwX.XwwX', 'XXXX.XXXX.XXXX'],
  boneco: ['..kkkkkkkk..', '..k.kkkk.k..', '...kkkkkk...', '.....kk.....', 's...kkkk...s', 's...hhhh...s', 'p..chhhhc..p', 'p..cssssc..p', 'pp.skssks.pp', '.pp.ssss.pp.', '..pppwwppp..', '...pppppp...', '...pppppp...', '...jjjjjj...', '...jj..jj...', '..kkk..kkk..']
};
const CB = { k: '#14121a', h: '#4a2a1a', s: '#d99a6c', c: '#ff5f52', p: '#6f3fd0', w: '#f7f3ea', j: '#2b4fb5' };

/* jogo sem capa ganha um bichinho próprio: sai do nome, então é sempre o mesmo */
function bicho(nome) {
  let s = [...nome].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  const r = () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) >>> 0, s ^= s >>> 13) >>> 0) / 4294967296;
  const m = Array.from({ length: 11 }, (_, y) => Array.from({ length: 6 }, (_, x) => {
    const centro = x >= 3 && y >= 2 && y <= 8;
    return centro ? r() < .9 : r() < (x === 0 ? .26 : .46);
  }));
  m[4][5] = m[5][5] = m[6][5] = true;
  const viz = (y, x) => [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]].some(([a, b]) => m[a]?.[Math.min(b, 5)]);
  const linhas = m.map((l, y) => l.map((v, x) => v && viz(y, x) ? 'k' : '.'));
  const olho = r() < .5 ? 4 : 3;
  linhas[olho][3] = linhas[olho + 1][3] = 'w'; linhas[olho][4] = 'k'; linhas[olho + 1][4] = r() < .5 ? 'w' : 'k';
  if (r() < .6) linhas[olho + 3][4] = linhas[olho + 3][5] = 'w';
  return sprite(linhas.map(l => l.join('') + l.slice(0, 5).reverse().join('')), { k: '#14121a', w: '#f7f3ea' });
}

/* ---------- peças ---------- */
const nota = n => n == null ? null : h('span', { class: 'nota', vars: { '--nc': (NOTA[n] || NOTA[5])[0], '--nt': (NOTA[n] || [])[1] || '#14121a' }, 'aria-label': `Nota ${n}` }, String(n));
/* só aceita imagem do próprio site, da Steam ou da Wikipédia; qualquer outro endereço é ignorado */
const CAPA_OK = /^(capas\/[a-z0-9-]+\.jpg$|data:image\/jpeg;base64,|https:\/\/shared\.akamai\.steamstatic\.com\/|https:\/\/upload\.wikimedia\.org\/)/;
function capa(j, comNota = true, grande = false) {
  const caixa = h('div', { class: 'capa', vars: { '--c': corGen(j.g) } }, bicho(j.t)), url = typeof j.capa === 'string' && CAPA_OK.test(j.capa) ? j.capa : null;
  if (url) {
    /* o bichinho segura o lugar até a capa chegar; se ela não vier, ele fica */
    const maior = grande && url.endsWith('/library_600x900.jpg') ? url.replace('600x900.jpg', '600x900_2x.jpg') : null;
    const img = h('img', { alt: '', loading: grande ? 'eager' : 'lazy', referrerpolicy: 'no-referrer', on: {
      load: () => { if (img.naturalWidth > img.naturalHeight * 1.04) caixa.classList.add('deitada'); caixa.querySelector('.sprite')?.remove(); },
      error: () => { if (img.src.endsWith('_2x.jpg')) img.src = url; else img.remove(); } } });
    caixa.append(img);
    img.src = maior || url;
  }
  if (comNota && j.n != null) caixa.append(nota(j.n));
  return caixa;
}
const linkJogo = j => '#jogo-' + j.s;
function linhaMeta(j) {
  if (j.st === 'Zerado') return [j.p, anoDe(j)].filter(Boolean).join(', ');
  return [j.st, j.p].filter(Boolean).join(', ');
}
const tarja = () => h('span', { class: 'dropado' }, 'Dropado');
const cartao = (j, extra) => h('a', { class: 'cartao', href: linkJogo(j) }, capa(j), h('h3', null, j.t), h('p', null, j.st === 'Dropado' ? [tarja(), j.p && ' ' + j.p] : linhaMeta(j)), extra && h('p', null, h('span', { class: 'selo' }, extra)));
const linhas = (js, comData = true) => h('ul', { class: 'linhas' }, js.map(j => h('li', null, h('a', { href: linkJogo(j) }, nota(j.n) || h('span'), h('span', null, j.t), comData && h('time', null, dataBR(j.z))))));
const cabeca = (cor, titulo, texto, arte, clara = 'var(--papel)') => h('header', { class: 'cab', vars: { '--cor': cor } }, h('div', { class: 'dentro' }, h('h1', null, titulo), h('p', null, texto), sprite(ARTE[arte], { X: '#14121a', w: clara })));
const faixa = (cls, ...f) => h('section', { class: 'faixa ' + cls }, h('div', { class: 'dentro' }, f));
const titulo = (t, link, txt) => h('div', { class: 'tit' }, h('h2', null, t), link && h('a', { class: 'mais', href: link }, txt));

/* ---------- dados ---------- */
let D, J, porNome, porSlug, Z, ANO;
function preparar(d) {
  D = d; J = d.jogos;
  porNome = new Map(J.map(j => [j.t, j])); porSlug = new Map(J.map(j => [j.s, j]));
  Z = J.filter(j => j.st === 'Zerado');
  ANO = new Date().getFullYear();
}
const doAno = a => Z.filter(j => anoDe(j) === a).sort((a, b) => ordem(a) < ordem(b) ? -1 : 1);
const horasDe = js => js.reduce((s, j) => s + (j.h || 0), 0);
/* ano que ainda não tem vencedor: em janeiro continua sendo o anterior até eu decidir */
const anoEmDisputa = () => { for (let a = ANO - 1; a <= ANO; a++) if (!D.goty[a] && doAno(a).length) return a; return ANO; };
const premioDe = (a, c) => ((D.premios || {})[a] || []).find(p => p.c === c) || {};
const vencedores = a => { const l = ((D.premios || {})[a] || []).filter(p => p.v && p.c !== 'Jogo do ano'); return D.goty[a] ? [{ ...premioDe(a, 'Jogo do ano'), c: 'Jogo do ano', v: D.goty[a] }, ...l] : l; };
const CORP = ['var(--rox)', 'var(--azu)', 'var(--cia)', 'var(--vde)', 'var(--ros)', 'var(--lar)'];
const cartaoPremio = (p, i) => { const j = porNome.get(p.v), cor = p.c === 'Jogo do ano' ? 'var(--ama)' : /^decep/i.test(p.c) ? 'var(--ver)' : CORP[i % 6];
  return h(j ? 'a' : 'div', { class: 'cartao premio', href: j ? linkJogo(j) : null, vars: { '--c': cor } }, h('span', { class: 'cat' }, p.c), j ? capa(j) : p.img ? capa({ t: p.v, capa: p.img }) : h('div', { class: 'capa' }, sprite(ARTE.trofeu)), h('h3', null, p.v), p.q && h('p', null, p.q)); };
const finalistas = a => doAno(a).filter(j => j.n === 11).reverse();

/* ---------- páginas ---------- */
function inicio() {
  const anos = []; for (let a = Math.min(...Z.map(anoDe)); a <= Math.max(ANO, ...Z.map(anoDe)); a++) anos.push(a);
  const ultimos = [...Z].filter(j => typeof j.z === 'string').sort((a, b) => ordem(a) < ordem(b) ? 1 : -1);
  const goty = new Set(Object.values(D.goty));
  const leitor = h('p', { class: 'leitor px', 'aria-live': 'off' });
  const ler = (j, pre) => { leitor.replaceChildren(h('i', { vars: { '--c': PLAT[j.p] || '#fff' } }), `${pre || ''}${j.t}${j.n != null ? `, nota ${j.n}` : ''}`); };
  ler(ultimos[0], 'Último: ');
  let i = 0;
  const topo = anos.reduce((m, a) => doAno(a).length >= doAno(m).length ? a : m, anos[0]);
  const torres = h('div', { class: 'torres' }, anos.map(a => h('div', { class: 'torre' },
    a === topo && h('div', { class: 'boneco' }, sprite(ARTE.boneco, CB)),
    doAno(a).reverse().map((j, k, l) => h('a', { href: linkJogo(j), tabindex: '-1', class: goty.has(j.t) && D.goty[a] === j.t ? 'goty' : null, 'data-s': j.s, 'aria-label': `${j.t}, ${a}`, vars: { '--c': PLAT[j.p] || '#14121a', '--i': (a - anos[0]) + (l.length - k) }, on: { pointerenter: () => ler(j), pointerleave: () => ler(ultimos[0], 'Último: ') } })),
    h('span', { class: 'ano' }, `’${String(a).slice(2)}`))));
  const conta = f => Object.entries(Z.reduce((o, j) => (f(j) && (o[f(j)] = (o[f(j)] || 0) + 1), o), {})).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'));
  const sel = { p: '', g: '' }, resumo = h('p', { class: 'resumo', role: 'status' });
  const grupos = {};
  const pinta = () => {
    const bate = j => (!sel.p || j.p === sel.p) && (!sel.g || j.g === sel.g), ha = sel.p || sel.g, n = Z.filter(bate).length;
    torres.classList.toggle('foco', !!ha);
    torres.querySelectorAll('a').forEach(b => b.classList.toggle('on', !!ha && bate(porSlug.get(b.dataset.s))));
    /* cada fileira conta só o que ainda cabe na escolha da outra */
    for (const [k, outro] of [['p', 'g'], ['g', 'p']]) for (const c of grupos[k]) {
      const t = Z.filter(j => j[k] === c.dataset.v && (!sel[outro] || j[outro] === sel[outro])).length;
      c.querySelector('b').textContent = t; c.disabled = !t && sel[k] !== c.dataset.v; c.setAttribute('aria-pressed', String(sel[k] === c.dataset.v));
    }
    resumo.replaceChildren(...(ha ? [`${plural(n, 'jogo', 'jogos')} ${sel.g ? 'de ' + sel.g : ''}${sel.p ? ' no ' + sel.p : ''}`.replace(/  +/g, ' '),
      h('a', { class: 'mais', href: '#catalogo', on: { click: () => Object.assign(filtro, FILTRO0, { st: 'Zerado', p: sel.p, g: sel.g }) } }, 'Ver no catálogo'),
      h('button', { class: 'mais', type: 'button', on: { click: () => { sel.p = sel.g = ''; pinta(); } } }, 'Limpar')] : ['Escolha uma plataforma, um gênero ou os dois juntos.']));
  };
  const fileira = (k, rot, cor) => h('div', { class: 'fileira', role: 'group', 'aria-label': rot }, h('span', { class: 'rot' }, rot), h('div', { class: 'corre' }, grupos[k] = conta(j => j[k]).map(([v, n]) => h('button', { class: 'chip', type: 'button', 'data-v': v, 'aria-pressed': 'false', vars: { '--c': cor(v) }, on: { click: () => { sel[k] = sel[k] === v ? '' : v; pinta(); } } }, k === 'p' && h('i'), v, h('b', null, String(n))))));
  const filtros = [fileira('p', 'Plataforma', v => PLAT[v] || '#fff'), fileira('g', 'Gênero', corGen), resumo];
  const nuvem = (w, l, t) => h('div', { class: 'nuvem', vars: { '--w': w, left: l, top: t } }, sprite(ARTE.nuvem));

  const porAno = anos.map(a => ({ a, n: doAno(a).length, h: horasDe(doAno(a)) }));
  const maisN = porAno.reduce((m, x) => x.n > m.n ? x : m), maisH = porAno.reduce((m, x) => x.h > m.h ? x : m);
  pinta();
  const horas = horasDe(Z), jogando = J.filter(j => j.st === 'Jogando').sort((a, b) => a.de < b.de ? 1 : -1);
  const ad = anoEmDisputa(), fin = finalistas(ad);
  /* escolhido o jogo do ano, a disputa dá lugar aos premiados até o ano seguinte ter candidato */
  const premiado = !D.goty[ad] && fin.length ? null : [ANO, ANO - 1].find(a => D.goty[a]);
  const mes = new Date().getMonth(), cont = Array(12).fill(0);
  doAno(ANO).forEach(j => { if (typeof j.z === 'string') cont[+j.z.slice(5, 7) - 1]++; });
  const MES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const feitos = cont.filter(Boolean).length;
  const res = [...Z].filter(j => ehResenha(j)).sort((a, b) => (typeof b.z === 'string') - (typeof a.z === 'string') || (ordem(a) < ordem(b) ? 1 : -1))[0];

  return [
    h('section', { class: 'heroi' }, nuvem('200px', '64%', '12%'), nuvem('130px', '50%', '54%'), nuvem('150px', '4%', '70%'), h('div', { class: 'solo' }),
      h('div', { class: 'dentro' }, h('div', { class: 'heroi-txt' }, h('h1', null, 'Paiva zerou ' + num(Z.length) + '\u00a0jogos'),
        h('p', { class: 'lead' }, `Cada bloco é um jogo que eu terminei, de ${anos[0]} até hoje. Os contornados foram meu jogo do ano. Abra qualquer um para ver a ficha.`), leitor), torres)),
    h('div', { class: 'plats' }, h('div', { class: 'dentro' }, filtros)),
    faixa('', h('div', { class: 'painel' },
      [[num(horas), 'horas de jogo', 'var(--lar)'], [maisN.a, `foi o ano em que mais zerei: ${maisN.n} jogos`, 'var(--azu)'], [maisH.a, `foi o ano com mais horas: ${num(maisH.h)}`, 'var(--rox)'], [ultimos.filter(j => j.n === 11).length + Z.filter(j => typeof j.z !== 'string' && j.n === 11).length, 'jogos com nota 11, a máxima', 'var(--vde)']]
        .map(([n, t, c]) => h('div', { vars: { '--c': c } }, h('b', null, String(n)), h('span', null, t)))),
      jogando.length && titulo('Jogando agora', '#catalogo', 'Ver o catálogo'), jogando.length && h('div', { class: jogando.length > 5 ? 'grade g8' : 'grade g5' }, jogando.slice(0, 8).map(j => cartao(j, 'Desde ' + dataBR(j.de))))),
    premiado && h('section', { class: 'faixa cor', vars: { '--cor': 'var(--lar)' } }, h('div', { class: 'dentro' }, titulo(`Meus premiados de ${premiado}`, '#premios', 'Ver os prêmios'), h('div', { class: 'grade g8' }, vencedores(premiado).slice(0, 8).map(cartaoPremio)))),
    !premiado && fin.length && h('section', { class: 'faixa cor', vars: { '--cor': 'var(--lar)' } }, h('div', { class: 'dentro' }, titulo(`Quem leva o jogo do ano de ${ad}?`, '#premios', 'Ver os prêmios'), h('div', { class: 'grade g8' }, fin.slice(0, 8).map(j => cartao(j))))),
    faixa('', h('div', { class: 'dupla' },
      h('div', null, titulo('Últimos zerados'), linhas(ultimos.slice(0, 8))),
      h('div', null, titulo(`Missão ${ANO}: um por mês`),
        h('ul', { class: 'meses' }, cont.map((n, m) => h('li', { vars: { '--c': n ? 'var(--vde)' : m > mes ? 'var(--ama)' : 'var(--ver)' } }, h('b', null, String(n)), MES[m]))),
        h('p', { class: 'nota-pe' }, feitos === 12 ? 'Missão cumprida: teve jogo zerado nos 12 meses.' : `${feitos} de 12 meses cumpridos.`),
        h('div', { class: 'conquista', vars: { '--c': 'var(--vde)' } }, h('div', { class: 'ic' }, sprite(ARTE.trofeu)), h('div', null, h('strong', null, 'Primeiro jogo platinado: Terraria'), h('p', null, '137 de 137 conquistas, em 25/07/2026'))),
        h('div', { class: 'conquista', vars: { '--c': 'var(--cia)' } }, h('div', { class: 'ic' }, sprite(ARTE.coracao, { w: '#2ccbe0' })), h('div', null, h('strong', null, 'Platina no League of Legends'), h('p', null, 'Pela primeira vez, em maio de 2026')))))),
    res && h('section', { class: 'faixa cor', vars: { '--cor': 'var(--rox)' } }, h('div', { class: 'dentro citacao' }, h('div', null, h('blockquote', null, '“' + trecho(res.c, 230) + '”'), h('p', null, `${res.t}, nota ${res.n}`), h('a', { class: 'mais', href: linkJogo(res) }, 'Ler a resenha')), capa(res)))
  ];
}
function trecho(t, max) {
  if (t.length <= max) return t;
  const f = t.slice(0, max), p = Math.max(f.lastIndexOf('. '), f.lastIndexOf('! '), f.lastIndexOf('? '));
  return p > max * .45 ? f.slice(0, p + 1) : f.slice(0, f.lastIndexOf(' ')).replace(/[,;:]$/, '') + '…';
}

/* 'base' = zerados e dropados juntos; só os zerados entram na conta */
const FILTRO0 = { q: '', st: 'base', p: '', g: '', a: '', n: '', o: 'recentes', res: false, indie: false };
const filtro = { ...FILTRO0 };
function catalogo() {
  const grade = h('div', { class: 'grade' }), conta = h('p', { class: 'conta', role: 'status' });
  const ops = (campo, vals, todos) => [h('option', { value: '' }, todos), ...vals.map(v => h('option', { value: v, selected: String(filtro[campo]) === String(v) }, String(v)))];
  const unicos = f => [...new Set(J.map(f).filter(Boolean))];
  const sel = (id, rot, campo, filhos) => h('label', { for: id }, rot, h('select', { id, on: { change: e => { filtro[campo] = e.target.value; desenha(); } } }, filhos));
  const busca = h('input', { id: 'f-busca', type: 'search', placeholder: 'Nome do jogo', autocomplete: 'off', value: filtro.q, on: { input: e => { filtro.q = e.target.value; desenha(); } } });
  const liga = (campo, txt, cor) => h('button', { class: 'chip', type: 'button', vars: { '--c': cor }, 'aria-pressed': String(filtro[campo]), on: { click: e => { filtro[campo] = !filtro[campo]; e.currentTarget.setAttribute('aria-pressed', String(filtro[campo])); desenha(); } } }, txt);
  const ORD = { recentes: ['Mais recentes', (a, b) => ordem(b).localeCompare(ordem(a)) || J.indexOf(b) - J.indexOf(a)], antigos: ['Mais antigos', (a, b) => (ordem(a) || '9').localeCompare(ordem(b) || '9') || J.indexOf(a) - J.indexOf(b)], nota: ['Maior nota', (a, b) => (b.n ?? -1) - (a.n ?? -1) || ordem(b).localeCompare(ordem(a))], horas: ['Mais horas', (a, b) => (b.h || 0) - (a.h || 0)], az: ['A a Z', (a, b) => a.t.localeCompare(b.t, 'pt-BR')] };
  function desenha() {
    const q = semAcento(filtro.q.trim());
    const noStatus = j => !filtro.st || (filtro.st === 'base' ? q || j.st === 'Zerado' || j.st === 'Dropado' : j.st === filtro.st);
    const r = J.filter(j => noStatus(j) && (filtro.n === '' || j.n === +filtro.n) && (!filtro.p || j.p === filtro.p) && (!filtro.g || j.g === filtro.g) && (!filtro.a || anoDe(j) === +filtro.a) && (!filtro.res || ehResenha(j)) && (!filtro.indie || j.i) && (!q || semAcento(j.t).includes(q))).sort(ORD[filtro.o][1]);
    const quantos = st => r.filter(j => j.st === st).length;
    conta.textContent = [['Zerado', 'zerado', 'zerados'], ['Jogando', 'jogando', 'jogando'], ['Pausado', 'pausado', 'pausados'], ['Dropado', 'dropado', 'dropados']].filter(x => quantos(x[0])).map(x => plural(quantos(x[0]), x[1], x[2])).join(' + ') || '0 jogos';
    grade.replaceChildren(...(r.length ? r.map(j => cartao(j, Object.values(D.goty).includes(j.t) && D.goty[anoDe(j)] === j.t ? 'Jogo do ano' : null)) : []));
    vazio.hidden = r.length > 0;
  }
  const vazio = h('div', { class: 'vazio', hidden: true }, 'Nenhum jogo com esses filtros.', h('br'), h('button', { class: 'chip', type: 'button', on: { click: () => { Object.assign(filtro, FILTRO0, { st: '' }); ir(); } } }, 'Limpar filtros'));
  const pag = [cabeca('var(--azu)', 'Catálogo', `${plural(Z.length, 'zerado', 'zerados')}, com nota, horas e dificuldade. Os que estou jogando, pausei ou larguei também estão aqui.`, 'cartucho'),
    faixa('', h('div', { class: 'filtros' }, h('label', { class: 'busca', for: 'f-busca' }, 'Buscar', busca),
      sel('f-status', 'Status', 'st', [['base', 'Zerados e dropados'], ['Zerado', 'Só zerados'], ['Jogando', 'Jogando'], ['Pausado', 'Pausados'], ['Dropado', 'Dropados'], ['', 'Todos']].map(([v, t]) => h('option', { value: v, selected: filtro.st === v }, t))),
      sel('f-nota', 'Nota', 'n', [h('option', { value: '' }, 'Todas'), ...[...new Set(J.map(j => j.n).filter(n => n != null))].sort((a, b) => b - a).map(n => h('option', { value: n, selected: filtro.n === String(n) }, NOME[n] ? `${n}, ${NOME[n]}` : String(n)))]),
      sel('f-plat', 'Plataforma', 'p', ops('p', unicos(j => j.p), 'Todas')),
      sel('f-gen', 'Gênero', 'g', ops('g', unicos(j => j.g).sort((a, b) => a.localeCompare(b, 'pt-BR')), 'Todos')),
      sel('f-ano', 'Ano', 'a', ops('a', [...new Set(Z.map(anoDe))].sort((a, b) => b - a), 'Todos')),
      sel('f-ordem', 'Ordem', 'o', Object.entries(ORD).map(([k, v]) => h('option', { value: k, selected: filtro.o === k }, v[0])))),
      h('div', { class: 'barra' }, liga('res', 'Só com resenha', 'var(--rox)'), liga('indie', 'Só indie', 'var(--vde)'), conta), grade, vazio)];
  desenha();
  return pag;
}

function jogo(s) {
  const j = porSlug.get(s);
  if (!j) return [cabeca('var(--ver)', 'Jogo não encontrado', 'Esse endereço não leva a nenhum jogo do catálogo.', 'cartucho'), faixa('', h('a', { class: 'mais', href: '#catalogo' }, 'Ir para o catálogo'))];
  const venceu = Object.entries(D.goty).find(([a, t]) => t === j.t && +a === anoDe(j));
  const top = D.top10.includes(j.t);
  const dado = (k, v) => v == null || v === '' ? null : h('div', null, h('dt', null, k), h('dd', null, v === 'Dropado' ? tarja() : String(v)));
  const i = J.indexOf(j), ant = J[i - 1], prox = J[i + 1];
  document.title = j.t + ' | Paiva zerou';
  return [h('article', null,
    h('div', { class: 'ficha-topo', vars: { '--cor': corGen(j.g) } }, h('div', { class: 'dentro' }, h('a', { class: 'mais volta', href: '#catalogo' }, 'Voltar ao catálogo'), capa(j, false, true),
      h('div', { class: 'info' }, h('h1', null, j.t), h('p', { class: 'sub' }, [venceu && `Meu jogo do ano de ${venceu[0]}`, top && 'Um dos meus 10 preferidos', !venceu && !top && j.st !== 'Zerado' && j.st].filter(Boolean).join('. ')),
        j.n != null && h('div', { class: 'placar px' }, nota(j.n), h('span', null, NOME[j.n]))))),
    h('div', { class: 'dentro corpo' },
      h('dl', { class: 'dados' }, dado('Status', j.st), dado('Plataforma', j.p), dado('Gênero', j.g), dado('Lançamento', j.l), dado('Indie', j.i ? 'Sim' : null), dado('Comecei', j.de && dataBR(j.de)), dado('Zerei', j.z && dataBR(j.z)), dado('Dias até zerar', dias(j) && num(dias(j))), dado('Horas', j.h && num(j.h)), dado('Dificuldade', j.d && `${j.d}, ${DIF[j.d].toLowerCase()}`), dado('Vezes que rejoguei', j.r)),
      h('div', { class: 'resenha' }, h('h2', null, ehResenha(j) ? 'Resenha' : j.c ? 'Comentário' : 'Resenha'),
        j.c ? h('div', { class: 'texto' }, j.c.split('\n').filter(Boolean).map(p => h('p', null, p))) : h('p', { class: 'texto sem' }, 'Ainda não escrevi sobre este.'))),
    h('nav', { class: 'dentro vizinhos', 'aria-label': 'Outros jogos' }, ant ? h('a', { href: linkJogo(ant) }, h('small', null, 'Anterior'), ant.t) : h('span'), prox ? h('a', { href: linkJogo(prox) }, h('small', null, 'Próximo'), prox.t) : h('span')))];
}

const CATS = ['Melhor indie', 'Melhor história', 'Melhor trilha sonora', 'Mais bonito', 'Melhor personagem', 'Melhor pra jogar com amigos', 'Surpresa do ano', 'Decepção do ano', 'Mais viciante', 'Mais difícil', 'Momento do ano'];
function premios() {
  const ad = anoEmDisputa(), fin = finalistas(ad), ind = premioDe(ad, 'Jogo do ano').i || [];
  const caixaPremio = (a, c) => { const p = premioDe(a, c), j = porNome.get(p.v); return h('li', null, c, h('small', null, j ? h('a', { href: linkJogo(j) }, j.t) : p.v || (p.i ? `No páreo: ${p.i.join(', ')}` : 'A decidir')), p.v && p.q && h('small', null, p.q)); };
  const comPremios = Object.keys(D.premios || {}).map(Number).filter(a => D.goty[a] && vencedores(a).length > 1).sort((a, b) => b - a);
  const anos = Object.keys(D.goty).map(Number).sort((a, b) => b - a);
  return [cabeca('var(--lar)', 'Prêmios', 'Todo ano eu escolho o melhor entre tudo que zerei, não importa quando o jogo saiu.', 'trofeu'),
    faixa('', titulo('Hall da fama'), h('div', { class: 'hall' }, anos.map((a, i) => { const j = porNome.get(D.goty[a]); if (!j) return null; const l = doAno(a), hs = horasDe(l);
      return h('a', { class: 'cartao', href: linkJogo(j), vars: { '--c': CORES[i % 8] } }, h('span', { class: 'ano' }, String(a)), capa(j), h('h3', null, j.t), h('p', null, plural(l.length, 'zerado', 'zerados') + (hs ? `, ${num(hs)} h no ano` : ' no ano'))); }))),
    ...comPremios.map(a => faixa('premiados', titulo(`Premiados de ${a}`), h('div', { class: 'hall' }, vencedores(a).map(cartaoPremio)))),
    !D.goty[ad] && fin.length && h('section', { class: 'faixa cor', vars: { '--cor': 'var(--lar)' } }, h('div', { class: 'dentro' }, titulo(`${ad} ainda está em disputa`),
      h('div', { class: 'grade g8' }, [...fin].sort((a, b) => ind.includes(b.t) - ind.includes(a.t)).map(j => cartao(j, ind.includes(j.t) ? 'Favorito' : null))),
      h('ul', { class: 'categorias' }, h('li', null, 'Jogo do ano', h('small', null, `${fin.length} jogos nota 11 no páreo`)), CATS.map(c => caixaPremio(ad, c)))))];
}

/* os 10 têm o mesmo peso: a ordem é sorteada uma vez por visita, assim ninguém é sempre o primeiro */
let sorteio;
function preferidos() {
  sorteio ??= D.top10.map(n => [Math.random(), n]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const t = sorteio.map(n => porNome.get(n)).filter(Boolean), VAGAS = 3;
  return [cabeca('var(--ros)', 'Preferidos', 'Os 10 jogos da minha vida, todos com o mesmo peso, e os melhores de cada plataforma.', 'coracao'),
    faixa('', titulo('Os 10 da vida'), h('div', { class: 'dez' }, t.map(j => cartao(j))), h('p', { class: 'nota-pe' }, 'Não tem primeiro lugar: a ordem é sorteada a cada visita.')),
    faixa('plataformas', titulo('Por plataforma'), h('div', { class: 'tops' }, D.top3.map(p => { const js = p.jogos.map(n => porNome.get(n)).filter(Boolean).slice(0, VAGAS); return js.length > 0 &&
      h('section', { class: 'top', vars: { '--c': PLAT[p.nome] ? `var(${{ PS2: '--rox', PC: '--azu', PS5: '--cia', Switch: '--ver', Celular: '--vde' }[p.nome] || '--ama'})` : 'var(--ama)', '--n3': js.length } }, h('h3', null, p.nome), h('div', { class: 'top-capas' }, js.map(j => cartao(j)))); })))];
}

function resenhas() {
  const r = J.filter(ehResenha).sort((a, b) => ordem(b).localeCompare(ordem(a)));
  return [cabeca('var(--rox)', 'Resenhas', 'O que eu achei de cada jogo, sem enrolação.', 'balao'),
    faixa('', h('div', { class: 'resenhas' }, r.map(j => h('a', { href: linkJogo(j) }, capa(j, false), h('div', null, h('h2', null, j.t), h('p', null, j.c)), nota(j.n)))))];
}

let plataforma = '';
function proximos() {
  const B = [['Até 6 h', 0, 6, 'var(--vde)'], ['6 a 10 h', 6, 10, 'var(--cia)'], ['10 a 15 h', 10, 15, 'var(--ama)'], ['15 a 30 h', 15, 30, 'var(--lar)'], ['30 h ou sem fim', 30, 1e9, 'var(--ver)']];
  const fila = D.fila.filter(f => !porNome.has(f.t)), caixa = h('div', { class: 'baldes' });
  const desenha = () => caixa.replaceChildren(...B.map(([n, a, b, c]) => {
    const l = fila.filter(f => { const x = f.h ?? 9e8; return x > a && x <= b && (!plataforma || (f.p || '').split(', ').includes(plataforma)); }).sort((x, y) => (x.h ?? 9e8) - (y.h ?? 9e8));
    return h('section', { class: 'balde', vars: { '--c': c } }, h('h2', null, n, h('span', { class: 'pix' }, String(l.length))), h('ul', null, l.map(f => h('li', { class: f.pri === 'Alta' ? 'pri' : null }, f.t, h('b', null, f.h ? num(f.h) + ' h' : '?'), h('small', null, (f.pri === 'Alta' ? 'Prioridade. ' : '') + (f.p || 'Plataforma a definir'))))));
  }));
  const chips = ['', 'PC', 'PS5', 'Switch', 'Xbox', 'Celular'].map(p => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(plataforma === p), on: { click: e => { plataforma = p; chips.forEach(c => c.setAttribute('aria-pressed', String(c === e.currentTarget))); desenha(); } } }, p || 'Todas'));
  desenha();
  return [cabeca('var(--vde)', 'Próximos', `${fila.length} jogos na fila, separados pelo tempo que levam para zerar.`, 'ampulheta'), faixa('', h('div', { class: 'barra', role: 'group', 'aria-label': 'Plataforma' }, chips), caixa)];
}

function franquias() {
  const naFila = new Set(D.fila.map(f => f.t)), st = n => porNome.get(n)?.st || (naFila.has(n) ? 'Na fila' : null), ok = n => st(n) === 'Zerado', vem = n => st(n) && !ok(n) && st(n) !== 'Dropado';
  const fs = D.franquias.map((f, i) => ({ ...f, n: f.jogos.filter(ok).length, vem: f.jogos.filter(vem).length, c: CORES[i % 8] })).sort((a, b) => b.n / b.jogos.length - a.n / a.jogos.length || b.vem / b.jogos.length - a.vem / a.jogos.length);
  const cheia = f => f.n === f.jogos.length, grupos = [['Completas', fs.filter(cheia)], ['Em andamento', fs.filter(f => f.n && !cheia(f))], ['A caminho', fs.filter(f => !f.n)]];
  const cartaoFr = f => h('section', { class: 'fr' + (cheia(f) ? ' ok' : ''), vars: { '--c': f.c } }, h('div', { class: 'fr-topo' }, h('div', null, h('h3', null, f.nome), h('p', null, cheia(f) ? `Completa: ${f.n} de ${f.n}` : `${f.n} de ${f.jogos.length} zerados`)), sprite(ARTE.trofeu)),
    h('div', { class: 'fr-barra', 'aria-hidden': 'true' }, f.jogos.map(n => h('i', { class: ok(n) ? 'ok' : vem(n) ? 'vem' : null }))),
    h('ul', null, f.jogos.map(n => h('li', { class: ok(n) ? 'ok' : vem(n) ? 'vem' : null }, h('i'), porNome.has(n) ? h('a', { href: linkJogo(porNome.get(n)) }, n) : h('span', null, n), !ok(n) && st(n) && h('small', null, st(n) === 'Dropado' ? tarja() : st(n))))));
  return [cabeca('var(--ver)', 'Franquias', `Fechei ${grupos[0][1].length} de ${fs.length}. O troféu acende quando eu zero todos os jogos principais da série.`, 'pilha', '#ff5f52'),
    faixa('', grupos.filter(g => g[1].length).map(([n, l]) => h('section', { class: 'fr-grupo' }, titulo(n), h('div', { class: 'frs' }, l.map(cartaoFr)))))];
}

/* ---------- navegação ---------- */
const PAGS = { inicio, catalogo, premios, preferidos, resenhas, proximos, franquias };
const COR = { catalogo: 'var(--azu)', premios: 'var(--lar)', preferidos: 'var(--ros)', resenhas: 'var(--rox)', proximos: 'var(--vde)', franquias: 'var(--ver)' };
const rolagem = {}; let atual = null;
function ir() {
  const alvo = location.hash.slice(1), s = alvo.startsWith('jogo-') ? alvo.slice(5) : null, nome = s != null ? 'jogo' : PAGS[alvo] ? alvo : 'inicio';
  if (atual) rolagem[atual] = scrollY;
  document.title = nome === 'inicio' || s != null ? 'Paiva zerou' : $(`#menu a[href="#${nome}"]`).textContent + ' | Paiva zerou';
  main.replaceChildren(...[s != null ? jogo(s) : PAGS[nome]()].flat(3).filter(Boolean));
  document.querySelectorAll('#menu a').forEach(a => { const eu = a.hash === '#' + (s != null ? 'catalogo' : nome); eu ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); if (eu) { a.style.setProperty('--cor', COR[a.hash.slice(1)]); const m = $('#menu'); m.scrollLeft = a.offsetLeft - m.offsetLeft - (m.clientWidth - a.offsetWidth) / 2; } });
  const chave = alvo || 'inicio', voltou = atual?.startsWith('jogo-') && chave === 'catalogo';
  if (atual !== null && chave !== atual) { scrollTo(0, voltou ? rolagem.catalogo || 0 : 0); main.focus({ preventScroll: true }); }
  atual = chave;
}

$('#marca-ico').append(sprite(ARTE.trofeu));
const embutido = document.getElementById('dados');
(embutido ? Promise.resolve().then(() => JSON.parse(embutido.textContent)) : fetch('dados.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })).then(d => {
  preparar(d);
  $('#atualizado').textContent = 'Atualizado em ' + dataBR(d.atualizado);
  addEventListener('hashchange', ir);
  ir();
}).catch(e => { console.error(e); main.replaceChildren(faixa('', h('p', { class: 'vazio' }, 'Não consegui carregar os jogos agora. Recarregue a página daqui a pouco.'))); });
}
