// RH 3.44 (10/12/2026) — mensagens do sistema pelo WhatsApp 1: POST /msg/sistema/enviar (só com o bilhete conferido
// no RH ou com o segredo RH↔Worker), registro msg_sistema sem texto nem código, eco (fromMe) ignorado no Mensageiro,
// GET /msg/sistema só para Admin total. Worker REAL com D1 (SQLite do Node); RH, Apps Script e Wafly FALSOS. Nada sai para a rede.
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');
const tmp = path.join(os.tmpdir(), 'tk_ig_msg_sistema.mjs');
fs.writeFileSync(tmp, fs.readFileSync(process.env.TK_WORKER_SOURCE || path.join(__dirname, '..', 'instagram-worker', 'worker.js')));
let ok = 0; const falhas = [];
const chk = (n, c, d) => { if (c) { ok++; console.log('  ✔ ' + n); } else { falhas.push(n); console.log('  ✘ ' + n + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } };
function d1() {
  const db = new DatabaseSync(':memory:');
  const prep = (sql) => { const S = () => db.prepare(sql); let args = []; const o = { bind(...a) { args = a; return o; }, async all() { return { results: S().all(...args).map((x) => ({ ...x })) }; }, async first() { const r = S().get(...args); return r ? { ...r } : null; }, async run() { const r = S().run(...args); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: r.changes } }; }, _run() { const r = S().run(...args); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: r.changes } }; } }; return o; };
  return { prepare: prep, async batch(l) { db.exec('BEGIN'); const results = []; try { for (const st of l) results.push(st._run()); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } return results; } };
}
(async () => {
  const W = await import(require('url').pathToFileURL(tmp).href), w = W.default;
  const cacheMem = new Map();
  globalThis.caches = { default: { async match(r) { const v = cacheMem.get(r.url); return v ? new Response(v) : undefined; }, async put(r, x) { cacheMem.set(r.url, await x.text()); } } };
  const kv = new Map(), KV = { async get(k) { return kv.has(k) ? kv.get(k) : null; }, async put(k, v) { kv.set(k, String(v)); }, async delete(k) { kv.delete(k); } };
  const SESS = { 'tk3.admin': ['gerir_acessos', 'msg_acessar'], 'tk3.atendente': ['msg_acessar', 'msg_responder'] };
  const bilhetes = new Map();   // o que o "RH" emitiu: ticket -> {tipo, whats, hash}
  let wafly = [], rhChamadas = 0, waflyModo = 'ok';
  globalThis.fetch = async (u, init) => {
    u = String(u);
    if (u.startsWith('https://wafly.com.br')) {
      wafly.push(JSON.parse(init.body));
      if (waflyModo === 'recusa') return new Response('{"error":"bad"}', { status: 400 });
      return new Response(JSON.stringify({ messageId: 'WAMSIS' + wafly.length }), { status: 200 });
    }
    if (u.startsWith('https://rh.fake')) {
      rhChamadas++;
      const b = JSON.parse(init.body || '{}');
      if (b.action === 'sistema_conferir') {
        const x = bilhetes.get(b.ticket); bilhetes.delete(b.ticket);
        return new Response(JSON.stringify({ ok: true, confere: !!x && b.token === 'tenkiter2026' && x.tipo === b.tipo && x.whats === b.whats && x.hash === b.hash }));
      }
      return new Response(JSON.stringify({ ok: false, erro: 'Ação desconhecida.' }));
    }
    if (u.startsWith('https://api.fake')) { const b = JSON.parse(init.body || '{}'); if (b.action === 'sessao' && SESS[b.sessao]) return new Response(JSON.stringify({ ok: true, usuario: { nome: 'Pessoa', permissoes: SESS[b.sessao] } })); return new Response('{"ok":false}'); }
    throw new Error('fetch inesperado: ' + u);
  };
  const DB = d1();
  const r2 = new Map(), MIDIA = { async put(k) { r2.set(k, 1); return {}; }, async get() { return null; }, async head() { return null; }, async delete(k) { r2.delete(k); }, async list() { return { objects: [], truncated: false }; } };   // fila de entrada do webhook (só conta o que foi aceito)
  const env = { DB, MIDIA, CACHE: KV, API_URL: 'https://api.fake/exec', RH_URL: 'https://rh.fake/exec', SESSAO_CACHE: 'off' };
  const O = 'https://tenkitermodas.com.br';
  const sha = (t) => crypto.createHash('sha256').update(t, 'utf8').digest('hex');
  const emitir = (tipo, whats, texto) => { const t = crypto.randomBytes(32).toString('hex'); bilhetes.set(t, { tipo, whats, hash: sha(tipo + '|' + whats + '|' + texto) }); return t; };
  const enviar = async (corpo, cab) => { const r = await w.fetch(new Request('https://ig.test/msg/sistema/enviar', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, cab || {}), body: JSON.stringify(corpo) }), env, {}); return { status: r.status, j: await r.json().catch(() => null) }; };
  const B = async (m, p, sess) => { const r = await w.fetch(new Request('https://ig.test' + p, { method: m, headers: { Origin: O, 'X-TK-Whats': '88900001111', 'X-TK-Sessao': sess } }), env, {}); return { status: r.status, j: await r.json().catch(() => null) }; };
  await w.fetch(new Request('https://ig.test/wh/wafly/1/inicial', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }), env, {});
  const cfg = (k, v) => DB.prepare('INSERT OR REPLACE INTO cfg (chave, valor) VALUES (?, ?)').bind(k, v).run();
  await cfg('wafly_1', JSON.stringify({ instance: 'inst001abc', token: 'token123456', clientToken: 'client123456' }));
  const segredoWh = (await DB.prepare("SELECT valor FROM cfg WHERE chave='msg_wh_segredo'").first()).valor;
  const webhook = async (corpo) => { const r = await w.fetch(new Request('https://ig.test/wh/wafly/1/' + segredoWh, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ type: 'ReceivedCallback', instanceId: 'inst001abc', isGroup: false }, corpo)) }), env, { waitUntil() {} }); return r.json(); };

  const WHATS = '88988882748', CODIGO = '482913';
  const TEXTO = 'TENKiTER Modas: seu código para trocar a senha é ' + CODIGO + '. Ele vale por 10 minutos.\n\nNão passe este código para ninguém.';

  console.log('--- autorização ---');
  let x = await enviar({ tipo: 'senha', whats: WHATS, texto: TEXTO });
  chk('sem bilhete nem segredo: 401', x.status === 401 && x.j.ok === false && wafly.length === 0, x);
  x = await enviar({ tipo: 'senha', whats: WHATS, texto: TEXTO }, { 'X-TK-Sistema': 'f'.repeat(64) });
  chk('bilhete que o RH não emitiu: 401, nada enviado', x.status === 401 && wafly.length === 0, x);
  x = await enviar({ tipo: 'senha', whats: WHATS, texto: TEXTO }, { 'X-TK-Sistema-Segredo': 'segredo-errado-com-mais-de-24-caracteres' });
  chk('segredo errado: 401', x.status === 401 && wafly.length === 0, x);
  let t = emitir('senha', WHATS, TEXTO);
  x = await enviar({ tipo: 'senha', whats: WHATS, texto: TEXTO + ' (alterado)' }, { 'X-TK-Sistema': t });
  chk('texto trocado no caminho (hash não bate): 401', x.status === 401 && wafly.length === 0, x);
  x = await enviar({ tipo: 'outro', whats: WHATS, texto: TEXTO }, { 'X-TK-Sistema': emitir('outro', WHATS, TEXTO) });
  chk('tipo fora da lista: 400 antes de consultar o RH', x.status === 400 && wafly.length === 0, x);
  x = await enviar({ tipo: 'senha', whats: '123', texto: TEXTO }, { 'X-TK-Sistema': 'a'.repeat(64) });
  chk('número inválido: 400', x.status === 400, x);
  x = await w.fetch(new Request('https://ig.test/msg/sistema/enviar', { method: 'GET' }), env, {});
  chk('GET na rota de envio: 405', x.status === 405);

  console.log('--- envio simulado ---');
  t = emitir('senha', WHATS, TEXTO);
  x = await enviar({ tipo: 'senha', whats: WHATS, texto: TEXTO }, { 'X-TK-Sistema': t });
  chk('bilhete do RH: envia pelo WhatsApp 1', x.status === 200 && x.j.ok && wafly.length === 1 && wafly[0].phone === '55' + WHATS && wafly[0].message === TEXTO, { x, wafly });
  x = await enviar({ tipo: 'senha', whats: WHATS, texto: TEXTO }, { 'X-TK-Sistema': t });
  chk('o mesmo bilhete não vale duas vezes (uso único)', x.status === 401 && wafly.length === 1, x);
  const linhas = (await DB.prepare('SELECT * FROM msg_sistema ORDER BY id').all()).results;
  chk('msg_sistema registra tipo, número mascarado e estado', linhas.length === 1 && linhas[0].tipo === 'senha' && linhas[0].whats_mascarado === '(88) 9****-2748' && linhas[0].estado === 'enviado' && linhas[0].ext_id === 'WAMSIS1', linhas);
  chk('msg_sistema nunca guarda o código nem o texto', !JSON.stringify(linhas).includes(CODIGO) && !JSON.stringify(linhas).includes('trocar a senha'));
  env.RH_SISTEMA_SEGREDO = 'segredo-rh-worker-de-teste-0123456789';
  const BV = 'Oi, Ana! Parabéns por começar na TENKiTER Modas!';
  const antesRh = rhChamadas;
  x = await enviar({ tipo: 'boas_vindas', whats: WHATS, texto: BV }, { 'X-TK-Sistema-Segredo': env.RH_SISTEMA_SEGREDO });
  chk('com o segredo RH↔Worker configurado: envia sem consultar o RH', x.status === 200 && x.j.ok && wafly.length === 2 && rhChamadas === antesRh, x);
  delete env.RH_SISTEMA_SEGREDO;
  waflyModo = 'recusa';
  x = await enviar({ tipo: 'boas_vindas', whats: WHATS, texto: BV + ' 2' }, { 'X-TK-Sistema': emitir('boas_vindas', WHATS, BV + ' 2') });
  chk('Wafly recusou: erro legível e registro com estado erro', x.status === 200 && x.j.ok === false && /Wafly recusou/.test(x.j.erro) && (await DB.prepare('SELECT estado FROM msg_sistema WHERE id=?').bind(x.j.id).first()).estado === 'erro', x);
  waflyModo = 'ok';

  console.log('--- eco (fromMe) não cria conversa ---');
  const conversas = async () => (await DB.prepare('SELECT COUNT(*) AS n FROM msg_conversa').first()).n;
  const entradas = async () => r2.size;
  const c0 = await conversas(), e0 = await entradas();
  let wh = await webhook({ messageId: 'WAMSIS1', phone: '55' + WHATS, fromMe: true, text: { message: TEXTO } });
  chk('eco pelo id da Wafly: ignorado', wh.ignorado === 'mensagem do sistema', wh);
  wh = await webhook({ messageId: 'OUTROID-ANTES-DO-REGISTRO', phone: '55' + WHATS, fromMe: true, text: { message: BV } });
  chk('eco que chega com outro id (ou antes de gravar o id): reconhecido pelo texto', wh.ignorado === 'mensagem do sistema', wh);
  chk('nenhuma conversa nem entrada criada pelos ecos', (await conversas()) === c0 && (await entradas()) === e0, { c: await conversas(), e: await entradas() });
  wh = await webhook({ messageId: 'HUMANO1', phone: '55' + WHATS, fromMe: true, text: { message: 'Oi Ana, tudo certo?' } });
  chk('mensagem da equipe para o mesmo número segue normal', wh.ignorado !== 'mensagem do sistema' && wh.ok, wh);
  wh = await webhook({ messageId: 'CLIENTE1', phone: '55' + WHATS, fromMe: false, senderName: 'Ana', text: { message: TEXTO } });
  chk('resposta do cliente (mesmo texto) nunca é ignorada', wh.ignorado !== 'mensagem do sistema' && wh.ok, wh);
  chk('a entrada da equipe e a do cliente foram aceitas na fila do Mensageiro', (await entradas()) === e0 + 2, { e: await entradas(), c: await conversas() });

  console.log('--- GET /msg/sistema (aba Automáticos) ---');
  let g = await B('GET', '/msg/sistema?dias=7', 'tk3.atendente');
  chk('atendente (sem Admin total) recebe 403', g.status === 403 && /Admin total/.test(g.j.erro), g);
  g = await B('GET', '/msg/sistema?dias=7', null);
  chk('sem sessão: 401', g.status === 401, g);
  await DB.prepare("INSERT INTO msg_conversa (canal, contato, nome, grupo, ultima_em, previa, total, criado_em) VALUES ('whatsapp1','5588911112222','Cliente Auto',0,?,'',1,?)").bind(new Date().toISOString(), new Date().toISOString()).run();
  const conv = (await DB.prepare("SELECT id FROM msg_conversa WHERE nome='Cliente Auto'").first()).id;
  try { await DB.prepare("INSERT INTO msg_mensagem (conversa_id, canal, ext_id, direcao, texto, enviada_em, por, automatica) VALUES (?, 'whatsapp1', 'AUTO1', 'saida', 'Olá! Já já respondemos.', ?, 'auto', 1)").bind(conv, new Date().toISOString()).run(); } catch (e) { chk('colunas por/automatica existem', false, String(e)); }
  g = await B('GET', '/msg/sistema?dias=7', 'tk3.admin');
  chk('Admin total vê os envios do sistema', g.status === 200 && g.j.ok && g.j.sistema.length === 3 && g.j.sistema.every((s) => /^\(88\) 9\*\*\*\*-2748$/.test(s.whats)), g.j);
  chk('e as respostas automáticas do período', g.j.automaticas.length === 1 && g.j.automaticas[0].nome === 'Cliente Auto' && /Já já/.test(g.j.automaticas[0].previa), g.j.automaticas);
  chk('a lista nunca traz código', !JSON.stringify(g.j).includes(CODIGO));
  await DB.prepare("UPDATE msg_sistema SET em='2026-01-01T00:00:00.000Z' WHERE id=1").run();
  g = await B('GET', '/msg/sistema?dias=30', 'tk3.admin');
  chk('filtro por período (30 dias) deixa o antigo de fora', g.j.sistema.length === 2 && g.j.dias === 30, g.j.sistema);
  g = await B('GET', '/msg/sistema?dias=1', 'tk3.admin');
  chk('Hoje: desde a meia-noite de Fortaleza', g.j.dias === 1 && g.j.sistema.length === 2 && /T03:00:00\.000Z$/.test(g.j.desde), g.j.desde);
  chk('máscara do número', W.msgSisMascara_('5588988882748') === '(88) 9****-2748' && W.msgSisMascara_('88988882748') === '(88) 9****-2748');

  console.log('\n' + ok + ' ok, ' + falhas.length + ' falha(s)');
  if (falhas.length) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
