// 8.17.0 (28/12/2026) — conector fixo do PDV: POST /msg/sistema/erp assinado (HMAC), id único por envio, piloto só para o Pablo.
// Mais a conferência de sessão que não fica presa em uma resposta lenta do Apps Script. Worker REAL com D1 (SQLite do Node);
// Apps Script e Wafly FALSOS. Nada sai para a rede.
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');
const tmp = path.join(os.tmpdir(), 'tk_ig_conector_erp.mjs');
fs.writeFileSync(tmp, fs.readFileSync(process.env.TK_WORKER_SOURCE || path.join(__dirname, '..', 'instagram-worker', 'worker.js')));
let ok = 0; const falhas = [];
const chk = (n, c, d) => { if (c) { ok++; console.log('  ✔ ' + n); } else { falhas.push(n); console.log('  ✘ ' + n + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } };
function d1() {
  const db = new DatabaseSync(':memory:');
  const prep = (sql) => { const S = () => db.prepare(sql); let args = []; const o = {
    bind(...a) { args = a; return o; }, async all() { return { results: S().all(...args).map((x) => ({ ...x })) }; },
    async first() { const r = S().get(...args); return r ? { ...r } : null; },
    _run() { const r = S().run(...args); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: Number(r.changes) } }; }, async run() { return o._run(); } }; return o; };
  return { prepare: prep, async batch(l) { db.exec('BEGIN'); const rs = []; try { for (const st of l) rs.push(st._run()); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } return rs; } };
}
const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const W = await import(require('url').pathToFileURL(tmp).href), w = W.default;
  const cacheMem = new Map();
  globalThis.caches = { default: { async match(r) { const v = cacheMem.get(r.url); return v ? new Response(v) : undefined; }, async put(r, x) { cacheMem.set(r.url, await x.text()); } } };
  const kv = new Map(), KV = { async get(k) { return kv.has(k) ? kv.get(k) : null; }, async put(k, v) { kv.set(k, String(v)); }, async delete(k) { kv.delete(k); } };
  let wafly = [], modo = 'ok', sessoes = 0, api = async () => ({ ok: true, usuario: { nome: 'Pessoa', permissoes: ['msg_acessar'], acessosConfiguraveis: true } });
  globalThis.fetch = async (u, init) => {
    u = String(u);
    if (u.startsWith('https://wafly.com.br')) { wafly.push(JSON.parse(init.body)); if (modo === 'recusa') return new Response('{"error":"x"}', { status: 400 }); if (modo === 'mudo') return new Response('{}', { status: 503 }); return new Response(JSON.stringify({ messageId: 'WAM' + wafly.length })); }
    if (u.startsWith('https://api.fake')) { const n = ++sessoes; return new Response(JSON.stringify(await api(n))); }
    throw new Error('fetch inesperado: ' + u);
  };
  const DB = d1(), MIDIA = { async put() { return {}; }, async get() { return null; }, async head() { return null; }, async delete() {}, async list() { return { objects: [], truncated: false }; } };
  const env = { DB, MIDIA, CACHE: KV, API_URL: 'https://api.fake/exec' };
  await w.fetch(new Request('https://ig.test/wh/wafly/1/inicial', { method: 'POST', body: '{}' }), env, {});
  const cfg = (k, v) => DB.prepare('INSERT OR REPLACE INTO cfg (chave, valor) VALUES (?, ?)').bind(k, v).run();
  await cfg('wafly_1', JSON.stringify({ instance: 'inst001abc', token: 'token123456', clientToken: 'client123456' }));
  const SEG = crypto.randomBytes(32).toString('hex'), DONO = '88911112222', OUTRO = '88933334444', COD = '4829';
  const TXT = 'TENKiTER Modas: seu código é ' + COD + '.';
  const id = () => crypto.randomBytes(16).toString('hex');
  const manda = async (b, o = {}) => {
    const corpo = typeof b === 'string' ? b : JSON.stringify(b), hora = String(o.hora || Date.now());
    const cab = o.semCab ? {} : { 'X-TK-ERP-Hora': hora, 'X-TK-ERP-Assinatura': o.assina || crypto.createHmac('sha256', o.seg || SEG).update(hora + '|' + (o.assinado || corpo)).digest('hex') };
    const r = await w.fetch(new Request('https://ig.test/msg/sistema/erp', { method: o.metodo || 'POST', headers: cab, body: o.metodo === 'GET' ? undefined : corpo }), env, {});
    return { s: r.status, j: await r.json() };
  };
  const M = (o = {}) => ({ id: id(), tipo: 'codigo', whats: DONO, texto: TXT, ...o });

  console.log('--- quem pode ---');
  let x = await manda(M()); chk('sem segredo instalado: recusa', x.s === 401 && !wafly.length, x);
  await cfg('erp_segredo', SEG); await cfg('msg_treino_contatos', JSON.stringify([DONO]));
  for (const [n, o] of [['sem assinatura', { semCab: true }], ['assinatura de outro segredo', { seg: 'x'.repeat(64) }], ['hora vencida', { hora: Date.now() - 301000 }], ['hora no futuro', { hora: Date.now() + 301000 }], ['corpo trocado depois de assinar', { assinado: '{"id":"outro"}' }], ['assinatura malformada', { assina: 'ABC' }]]) {
    x = await manda(M(), o); chk('recusa ' + n, x.s === 401 && !wafly.length, x);
  }
  x = await manda('', { metodo: 'GET' }); chk('só POST', x.s === 405, x);
  x = await manda({ sonda: true }); chk('sonda confere a ligação sem enviar, em piloto', x.s === 200 && x.j.ok && x.j.modo === 'piloto' && !wafly.length, x);

  console.log('--- piloto e envio ---');
  x = await manda(M({ whats: OUTRO })); chk('piloto não manda para cliente', x.s === 403 && x.j.estado === 'piloto' && !wafly.length, x);
  const m1 = M(); x = await manda(m1); chk('manda para o Pablo pelo WhatsApp 1', x.j.ok && x.j.estado === 'enviado' && wafly.length === 1 && wafly[0].phone === '55' + DONO && wafly[0].message === TXT, x);
  x = await manda(m1); chk('mesmo id não manda de novo e devolve o resultado', x.j.ok && x.j.repetido === true && wafly.length === 1, x);
  x = await manda({ ...m1, texto: 'outra' }); chk('mesmo id com outra mensagem é recusado', x.s === 409 && wafly.length === 1, x);
  const m2 = M(); const dois = await Promise.all([manda(m2), manda(m2)]); chk('dois pedidos iguais ao mesmo tempo: um envio', wafly.length === 2, dois);
  const tudo = JSON.stringify([(await DB.prepare('SELECT * FROM msg_erp_envio').all()).results, (await DB.prepare('SELECT * FROM msg_sistema').all()).results]);
  chk('não guarda código, texto nem número inteiro', !tudo.includes(COD) && !tudo.includes(DONO) && !tudo.includes('seu código'), tudo);
  chk('aparece em Automáticos com o tipo do PDV', tudo.includes('pdv_codigo'));
  for (const [n, b] of [['tipo com símbolo', { tipo: 'a b' }], ['id curto', { id: 'x' }], ['texto vazio', { texto: ' ' }], ['texto enorme', { texto: 'a'.repeat(3501) }], ['telefone fixo', { whats: '8836911111' }], ['número curto', { whats: '123' }]]) {
    x = await manda(M(b)); chk('recusa ' + n, x.s === 400 && wafly.length === 2, x);
  }
  x = await manda('nao-json'); chk('corpo que não é JSON: 400 sem derrubar', x.s === 400, x);

  console.log('--- aberto, falhas e freio ---');
  await cfg('erp_modo', 'aberto');
  x = await manda(M({ whats: OUTRO, tipo: 'cupom', texto: 'Seu cupom' })); chk('modo aberto manda para cliente, com tipo novo sem mudar o Worker', x.j.ok && wafly.length === 3, x);
  modo = 'recusa'; x = await manda(M({ whats: '88955556666' })); chk('WhatsApp recusou: erro claro', !x.j.ok && x.j.estado === 'erro' && x.j.erro, x);
  modo = 'mudo'; const m3 = M({ whats: '88955556666' }); x = await manda(m3); chk('sem confirmação: incerto', !x.j.ok && x.j.incerto && x.j.estado === 'sem_confirmacao', x);
  let antes = wafly.length; modo = 'ok'; x = await manda(m3); chk('incerto com o mesmo id não reenvia sozinho', x.j.incerto && x.j.repetido && wafly.length === antes, x);
  for (let i = 0; i < 8; i++) x = await manda(M({ whats: '88977778888' }));
  chk('freio por número: no máximo ' + W.ERP_LIMITE_FONE_ + ' em 10 min', x.s === 429 && wafly.length === antes + W.ERP_LIMITE_FONE_, { x, n: wafly.length - antes });

  // Falhas do banco e pedidos simultâneos (revisão de 28/12)
  const real = DB.prepare; let quebra = null, vezes = 0, atraso = 0;
  DB.prepare = (sql) => { const o = real(sql); if (quebra && quebra.test(sql) && vezes-- > 0) { for (const k of ['run', 'first', 'all']) o[k] = async () => { throw new Error('D1 fora'); }; return o; } if (atraso) { const f = o.first; o.first = async () => { const v = await f(); await dorme(atraso); return v; }; } return o; };
  const caso = async (re, n = 1) => { quebra = re; vezes = n; const m = M({ whats: '889' + String(Math.random()).slice(2, 10) }), a = wafly.length, p = await manda(m); quebra = null; const q = await manda(m); return { p, q, n: wafly.length - a }; };
  x = await caso(/INSERT INTO msg_sistema/); chk('banco falha antes do envio: diz que nada saiu e a mesma chave ainda manda', x.p.s === 503 && x.p.j.estado === 'nao_enviado' && x.q.j.estado === 'enviado' && x.n === 1, x);
  x = await caso(/SELECT valor FROM cfg/); chk('banco falha ao ler o segredo: 503, não recusa', x.p.s === 503 && x.p.j.estado === 'falha' && x.q.j.ok && x.n === 1, x);
  x = await caso(/SELECT valor FROM cfg/, 0); { const m = M({ whats: '88912341234' }); quebra = /INSERT INTO msg_sistema|DELETE FROM msg_erp_envio/; vezes = 2; await manda(m); quebra = null; const a = wafly.length, q = await manda(m); chk('soltar a chave falha uma vez: tenta de novo e a chave volta', q.j.estado === 'enviado' && wafly.length === a + 1, q); quebra = /SELECT estado/; vezes = 1; const r = await manda(m); quebra = null; chk('repetição com banco fora não afirma que nada saiu', r.j.estado === 'falha' && wafly.length === a + 1, r); }
  x = await caso(/UPDATE msg_erp_envio/); chk('gravação do estado falha uma vez: tenta de novo e guarda', x.p.j.estado === 'enviado' && x.q.j.estado === 'enviado' && x.n === 1, x);
  x = await caso(/UPDATE msg_sistema/); chk('registro falha depois do envio: devolve o resultado verdadeiro, sem repetir', x.p.j.estado === 'enviado' && x.n === 1, x);
  x = await caso(/UPDATE msg_erp_envio/, 2); chk('estado que não gravou: resposta certa e nunca manda duas', x.p.j.estado === 'enviado' && x.q.j.estado === 'enviando' && x.n === 1, x);
  await real("UPDATE msg_erp_envio SET em=em-61000 WHERE estado='enviando'").run();
  modo = 'recusa'; const m4 = M({ whats: '88944445555' }); await manda(m4); x = await manda(m4); modo = 'ok'; chk('repetir envio recusado traz a frase do erro', x.j.repetido && x.j.estado === 'erro' && !!x.j.erro, x);
  atraso = 5; antes = wafly.length; await Promise.all(Array.from({ length: 20 }, () => manda(M({ whats: '88922223333' })))); atraso = 0;
  chk('20 pedidos ao mesmo tempo não furam o freio', wafly.length - antes === W.ERP_LIMITE_FONE_, wafly.length - antes); DB.prepare = real;

  console.log('--- sessão: resposta lenta do Apps Script ---');
  sessoes = 0; api = async (n) => { if (n === 1) { await dorme(400); return { quem: 1 }; } return { quem: n }; };
  let r = await W.sessaoPerguntar_('https://api.fake/x', {}, 50); chk('primeira lenta: vale a segunda', r.quem === 2 && sessoes === 2, { r, sessoes });
  sessoes = 0; api = async (n) => ({ quem: n }); r = await W.sessaoPerguntar_('https://api.fake/x', {}, 50); await dorme(90); chk('primeira rápida: não sai segunda', r.quem === 1 && sessoes === 1, { r, sessoes });
  sessoes = 0; api = async (n) => { if (n === 1) { await dorme(90); throw new Error('caiu'); } await dorme(120); return { quem: n }; };
  r = await W.sessaoPerguntar_('https://api.fake/x', {}, 50).catch((e) => ({ erro: 1 })); chk('primeira cai com a segunda no caminho: espera a segunda', r.quem === 2, r);
  sessoes = 0; api = async () => { throw new Error('fora'); }; r = await W.sessaoPerguntar_('https://api.fake/x', {}, 50).catch(() => 'erro'); chk('fora do ar: falha na hora, sem segunda', r === 'erro' && sessoes === 1, { r, sessoes });

  const pend = [], ctx = { waitUntil: (p) => pend.push(p) };
  const acesso = async (sess = 'tk3.a') => { const r = await w.fetch(new Request('https://ig.test/msg/acesso', { headers: { Origin: 'https://tenkitermodas.com.br', 'X-TK-Whats': '88900001111', 'X-TK-Sessao': sess } }), env, ctx); return { s: r.status, j: await r.json() }; };
  const esperar = async () => { while (pend.length) await pend.shift(); };
  const boa = { ok: true, usuario: { nome: 'Pessoa', permissoes: ['msg_acessar'], acessosConfiguraveis: true } };
  api = async () => { await dorme(3100); return boa; };
  let t = Date.now(); x = await acesso(); chk('primeira vez, sem nada guardado: espera a conferência de verdade', x.s === 200 && x.j.permitido === true && Date.now() - t >= 3000, x); await esperar();
  t = Date.now(); x = await acesso(); chk('com conferência recente: responde sem esperar o Apps Script', x.s === 200 && x.j.permitido === true && Date.now() - t < 2950, { x, ms: Date.now() - t }); await esperar();
  api = async () => { throw new Error('fora'); }; x = await acesso(); chk('Apps Script fora: vale a conferência recente', x.s === 200, x); await esperar();
  api = async () => { await dorme(3100); return { ok: false, erro: 'Sessão encerrada' }; };
  x = await acesso(); await esperar(); x = await acesso(); chk('acesso retirado no RH: recusado na consulta seguinte, mesmo com resposta lenta', x.s === 401 || x.s === 403, x); await esperar();
  api = async () => ({ ok: false }); x = await acesso('tk3.nova'); chk('sessão inválida nunca passa', x.s === 401 || x.s === 403, x);
  await DB.prepare('UPDATE sessao_cache SET em=?').bind(Date.now() - 700000).run(); api = async () => { throw new Error('fora'); }; x = await acesso(); chk('conferência com mais de 10 min não vale: 503', x.s === 503, x);

  // RH lento só para o disjuntor não segura a tela de quem não é administrador
  env.RH_URL = 'https://api.fake/rh'; api = async () => boa; await acesso('tk3.rh'); await esperar(); cacheMem.clear();
  const f1 = globalThis.fetch; globalThis.fetch = async (u, i) => { if (String(u).endsWith('/rh')) await dorme(2500); return f1(u, i); };
  t = Date.now(); x = await acesso('tk3.rh'); chk('RH lento no disjuntor: a tela segue em até 1,2 s', x.s === 200 && Date.now() - t < 1900, { ms: Date.now() - t }); await esperar();
  t = Date.now(); x = await acesso('tk3.rh'); chk('a resposta do RH ficou guardada', x.s === 200 && Date.now() - t < 500, { ms: Date.now() - t });

  // Quem abre e fecha o online: nunca perde o botão nem a ação por demora do RH
  const comRh = async (metodo, rota, ses, corpo) => { const r = await w.fetch(new Request('https://ig.test' + rota, { method: metodo, headers: { 'X-TK-Whats': '88911110000', 'X-TK-Sessao': ses, 'Content-Type': 'application/json' }, body: corpo ? JSON.stringify(corpo) : undefined }), env, ctx); return { s: r.status, j: await r.json() }; };
  const f2 = globalThis.fetch; let rhPode = true; globalThis.fetch = async (u, i) => { if (String(u).endsWith('/rh')) { await dorme(1500); return new Response(JSON.stringify({ ok: true, usuario: { nome: 'E', permissoes: ['msg_acessar'].concat(rhPode ? ['msg_disjuntor'] : []) } })); } return f2(u, i); };
  x = await comRh('GET', '/msg/disjuntor', 'tk3.enc'); chk('RH lento sem nada guardado: o botão não some', x.j.disjuntor.podeAlternar === true, x);
  cacheMem.clear(); x = await comRh('POST', '/msg/disjuntor', 'tk3.enc', { acao: 'nada' }); chk('RH lento: pausar não vira 403', x.s === 400, x);
  cacheMem.clear(); x = await comRh('POST', '/msg/expediente', 'tk3.enc', { acao: 'nada' }); chk('RH lento: abrir/fechar não vira recusa de permissão', !/encarregado/.test(x.j.erro || ''), x);
  for (const [k, v] of cacheMem) if (/disjuntor/.test(k)) cacheMem.set(k, v.replace(/\|.*/, '|' + (Date.now() - 600000)));
  rhPode = false; t = Date.now(); x = await comRh('GET', '/msg/disjuntor', 'tk3.enc'); chk('resposta de 10 min atrás abre a tela na hora', x.j.disjuntor.podeAlternar === true && Date.now() - t < 700, { x, ms: Date.now() - t }); await esperar();
  x = await comRh('GET', '/msg/disjuntor', 'tk3.enc'); chk('e a troca feita no RH chega na consulta seguinte', x.j.disjuntor.podeAlternar === false, x);

  console.log('\n' + ok + ' ok, ' + falhas.length + ' falha(s)' + (falhas.length ? ': ' + falhas.join(' | ') : '')); process.exit(falhas.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
