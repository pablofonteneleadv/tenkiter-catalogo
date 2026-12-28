/* 8.16.23 — requisição cancelada no meio do preparo NÃO pode prender as seguintes.
 * Workerd/Miniflare real: o cliente desiste com a 1ª requisição parada no banco (ou no catálogo) e a 2ª, no mesmo processo, precisa responder.
 * Na versão anterior a 2ª esperava uma promessa de uma requisição encerrada: erro 500/503 ou trava sem fim. Tudo simulado, sem Internet. */
'use strict';
const assert = require('node:assert/strict'), path = require('node:path'), http = require('node:http'), fs = require('node:fs'), os = require('node:os');
const { Miniflare } = require('../instagram-worker/node_modules/miniflare');
const LIMITE_MS = 25000;
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const headers = { Origin: 'https://painel.test', 'X-TK-Whats': '5588999999999', 'X-TK-Sessao': 'tk3.teste', 'X-TK-Esteira-Revisao': '1' };

/* O DB de verdade, com uma trava: a 1ª consulta que contém o trecho armado fica esperando um servidor simulado que nunca responde. */
const ENTRADA_IG = `import worker from './worker.js';
export { MensagensAoVivo } from './mensagens-aovivo.js';
let armado = '', presas = 0, vezes = {}, db = null, processo = Math.random().toString(36).slice(2);
const travar = async (sql) => { if (armado && sql.includes(armado)) { armado = ''; presas++; await fetch('https://trava.test/'); } };
const instr = (s, sql) => new Proxy(s, { get(a, k) {
  if (k === '__s') return a; if (k === '__sql') return sql;
  if (k === 'bind') return (...v) => instr(a.bind(...v), sql);
  if (['run', 'all', 'first', 'raw'].includes(k)) return async (...v) => { await travar(sql); return a[k](...v); };
  const v = a[k]; return typeof v === 'function' ? v.bind(a) : v; } });
const banco = (real) => ({
  prepare(sql) { for (const m of Object.keys(vezes)) if (sql.includes(m)) vezes[m]++; return instr(real.prepare(sql), sql); },
  async batch(l) { for (const x of l) await travar(x.__sql); return real.batch(l.map((x) => x.__s)); } });
export default { async fetch(req, env, ctx) {
  const u = new URL(req.url);
  if (u.pathname === '/__teste/armar') { armado = u.searchParams.get('sql'); vezes = { [u.searchParams.get('contar') || armado]: 0 }; return new Response('ok'); }
  if (u.pathname === '/__teste/estado') return Response.json({ presas, vezes, processo });
  db = db || banco(env.DB);
  return worker.fetch(req, Object.assign({}, env, { DB: db }), ctx);
} }`;

async function comPrazo(p, texto) {
  let t; const prazo = new Promise((_, no) => { t = setTimeout(() => no(new Error(texto + ': sem resposta em ' + LIMITE_MS + ' ms')), LIMITE_MS); });
  try { return await Promise.race([p, prazo]); } finally { clearTimeout(t); }
}
/** Pedido por um cliente HTTP de verdade; `cancelar` fecha a conexão, como o navegador ao sair da tela. */
function pedir(base, caminho) {
  let req;
  const resposta = new Promise((ok, no) => {
    req = http.get(new URL(caminho, base), { headers, agent: false }, (r) => { let b = ''; r.on('data', (x) => { b += x; }); r.on('end', () => ok({ status: r.statusCode, corpo: b })); r.on('error', no); });
    req.on('error', no);
  });
  resposta.catch(() => {});
  return { resposta, cancelar: () => req.destroy() };
}
const novoIg = (d1Persist) => { const raiz = path.resolve(__dirname, '../instagram-worker');
  return new Miniflare({ modules: true, modulesRules: [{ type: 'ESModule', include: ['**/*.js'] }], modulesRoot: raiz, scriptPath: path.join(raiz, 'teste-promessa.js'), script: ENTRADA_IG,
    compatibilityDate: '2025-01-01', compatibilityFlags: ['web_socket_auto_reply_to_close'], d1Databases: ['DB'], d1Persist: d1Persist || false, kvNamespaces: ['CACHE'], r2Buckets: ['MIDIA'],
    durableObjects: { MSG_EVENTOS: { className: 'MensagensAoVivo', useSQLite: true } }, bindings: { API_URL: 'https://backend.test', ORIGENS: 'https://painel.test' },
    outboundService: async (req) => {
      const h = new URL(req.url).hostname;
      if (h === 'trava.test') return new Promise(() => {});
      assert.equal(h, 'backend.test', 'Só o backend simulado');
      return Response.json(req.method === 'POST' ? { ok: true, usuario: { nome: 'Ana Teste', permissoes: ['gerir_acessos'], perfis: [] } } : { ok: true, produtos: [] });
    } }); };

const falhas = [];
async function cena(nome, executar) {
  try { await executar(); console.log('PASS ' + nome); }
  catch (e) { falhas.push(nome); console.log('FAIL ' + nome + ' — ' + String(e && e.message).slice(0, 300)); }
}

const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'tk_promessa_')); let copias = 0;
/** Cria o banco completo uma vez (a migração inteira é lenta em disco ocupado); cada cena usa a sua cópia. */
async function criarBanco() {
  const mf = novoIg(path.join(pasta, 'modelo'));
  try { const base = await mf.ready; for (const c of ['/catalogo/tecidos', '/esteira/config']) { const r = await pedir(base, c).resposta; assert.equal(r.status, 200, 'criar o banco: ' + c + ' ' + r.corpo.slice(0, 160)); } }
  finally { await mf.dispose(); }
}
function copiaDoBanco() { const d = path.join(pasta, 'c' + (++copias)); fs.cpSync(path.join(pasta, 'modelo'), d, { recursive: true }); return d; }

/** Uma cena por preparo guardado no módulo: `sql` é a consulta em que a 1ª requisição fica presa. */
async function preparoPreso(sql, caminho) {
  const mf = novoIg(copiaDoBanco());                      // processo novo com o banco já pronto, como em produção
  try {
    const base = await mf.ready, estado = async () => JSON.parse((await pedir(base, '/__teste/estado').resposta).corpo);
    await pedir(base, '/__teste/armar?sql=' + encodeURIComponent(sql)).resposta;
    const processo = (await estado()).processo;
    const primeira = pedir(base, caminho);
    for (let i = 0; i < 500 && !(await estado()).presas; i++) await pausa(20);
    assert.equal((await estado()).presas, 1, 'a 1ª requisição chegou ao preparo');
    const junto = pedir(base, caminho); await pausa(100);   // já estava esperando quando a 1ª caiu
    primeira.cancelar(); await pausa(200);
    const depois = pedir(base, caminho);                     // chegou depois da queda
    const [a, b] = await comPrazo(Promise.all([junto.resposta, depois.resposta]), 'requisições seguintes');
    assert.deepEqual([a.status, b.status], [200, 200], a.corpo.slice(0, 160) + ' | ' + b.corpo.slice(0, 160));
    const c = await comPrazo(pedir(base, caminho).resposta, 'depois de recuperado');
    assert.equal(c.status, 200);
    assert.equal((await estado()).processo, processo, 'mesmo processo do começo ao fim');
  } finally { await mf.dispose(); }
}

(async () => {
  const ini = Date.now(); await criarBanco(); console.log('banco modelo criado em ' + (Date.now() - ini) + ' ms');
  await cena('banco geral (iniciar): /catalogo/tecidos', () => preparoPreso('CREATE TABLE IF NOT EXISTS fotoia (', '/catalogo/tecidos'));
  await cena('banco geral (iniciar): /msg/acesso', () => preparoPreso('CREATE TABLE IF NOT EXISTS fotoia (', '/msg/acesso'));
  await cena('esquema da Esteira (estIniciar_): /esteira/config', () => preparoPreso('CREATE TABLE IF NOT EXISTS est_equipe', '/esteira/config'));
  await cena('revisões da Esteira (estPrepararRevisoes_): /esteira/config', () => preparoPreso("name='est_revisao_v1'", '/esteira/config'));

  await cena('sem cancelamento, 8 aberturas juntas preparam o banco uma vez só', async () => {
    const marca = 'CREATE TABLE IF NOT EXISTS postagem_status_ref', mf = novoIg(copiaDoBanco());
    try {
      const base = await mf.ready;
      await pedir(base, '/__teste/armar?sql=nada-prende&contar=' + encodeURIComponent(marca)).resposta;
      const rs = await comPrazo(Promise.all(Array.from({ length: 8 }, () => pedir(base, '/catalogo/tecidos').resposta)), 'rajada');
      assert(rs.every((r) => r.status === 200));
      assert.equal(JSON.parse((await pedir(base, '/__teste/estado').resposta).corpo).vezes[marca], 1, 'nenhuma leitura a mais no banco');
    } finally { await mf.dispose(); }
  });

  await cena('lista do catálogo (og-worker): /feed.csv', async () => {
    const raiz = path.resolve(__dirname, '../og-worker'); let chamadas = 0;
    const mf = new Miniflare({ modules: true, modulesRules: [{ type: 'ESModule', include: ['**/*.js'] }], modulesRoot: raiz, scriptPath: path.join(raiz, 'teste-promessa.js'),
      script: "export { default } from './worker.js';", compatibilityDate: '2025-01-01',
      outboundService: async () => { chamadas++; if (chamadas === 1) return new Promise(() => {}); return Response.json({ ok: true, produtos: [] }); } });
    try {
      const base = await mf.ready, primeira = pedir(base, '/feed.csv');
      for (let i = 0; i < 500 && !chamadas; i++) await pausa(20);
      primeira.cancelar(); await pausa(200);
      const r = await comPrazo(pedir(base, '/feed.csv').resposta, 'feed seguinte');
      assert.equal(r.status, 200, r.corpo.slice(0, 160)); assert(r.corpo.startsWith('id,title,'));
    } finally { await mf.dispose(); }
  });

  try { fs.rmSync(pasta, { recursive: true, force: true }); } catch (_) { /* Windows pode segurar o arquivo */ }
  console.log(falhas.length ? 'FAIL promessa presa: ' + falhas.length + ' cena(s)' : 'PASS promessa presa: nenhuma requisição cancelada prende as seguintes.');
  process.exit(falhas.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
