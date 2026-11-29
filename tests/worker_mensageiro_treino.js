// 28/11/2026 — Mensageiro treino (pedido do Pablo): acesso próprio, separado do Mensageiro e do Equipe catálogo 1.
// Vê as conversas e simula, mas só ENVIA para o contato do Pablo; o Mensageiro completo desliga o treino.
// Worker REAL com D1 (SQLite do Node), Apps Script e Wafly FALSOS. Nada sai para a rede.
const fs = require('fs'), path = require('path'), os = require('os');
const { DatabaseSync } = require('node:sqlite');
const tmp = path.join(os.tmpdir(), 'tk_ig_treino.mjs');
fs.writeFileSync(tmp, fs.readFileSync(path.join(__dirname, '..', 'instagram-worker', 'worker.js')));
let ok = 0, falhas = [];
const chk = (n, c, d) => { if (c) { ok++; console.log('  ✔ ' + n); } else { falhas.push(n); console.log('  ✘ ' + n + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } };
function d1() {
  const db = new DatabaseSync(':memory:');
  const prep = (sql) => { const S = () => db.prepare(sql); let args = []; const o = { bind(...a) { args = a; return o; }, async all() { return { results: S().all(...args).map((x) => ({ ...x })) }; }, async first() { const r = S().get(...args); return r ? { ...r } : null; }, async run() { const r = S().run(...args); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: r.changes } }; }, _run() { const r = S().run(...args); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: r.changes } }; } }; return o; };
  return { prepare: prep, async batch(l) { db.exec('BEGIN'); const results = []; try { for (const st of l) results.push(st._run()); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } return results; }, _db: db };
}
(async () => {
  const W = await import(require('url').pathToFileURL(tmp).href), w = W.default;
  const cacheMem = new Map();
  globalThis.caches = { default: { async match(r) { const v = cacheMem.get(r.url); return v ? new Response(v) : undefined; }, async put(r, x) { cacheMem.set(r.url, await x.text()); } } };
  const objs = new Map();
  const R2 = { async get(k) { const v = objs.get(k); return v ? { async arrayBuffer() { return v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength); } } : null; }, async put(k, b) { objs.set(k, Buffer.from(b instanceof ReadableStream ? await new Response(b).arrayBuffer() : b)); }, async delete(k) { objs.delete(k); }, async list() { return { objects: [], truncated: false }; } };
  const SESS = {
    'tk2.admin': ['gerir_acessos'],
    'tk2.treino': ['catalogo_admin', 'catalogo_cadastrar', 'painel_simples', 'msg_treino'],
    'tk2.ambos': ['msg_treino', 'msg_acessar', 'msg_responder'],
    'tk2.catalogo1': ['catalogo_admin', 'catalogo_cadastrar', 'painel_simples'],
    // 29/11: Acessos do RH ligados (como em produção) e regra ANTIGA do Worker que abria o Mensageiro ao catálogo 1
    'tk2.cat1rh': ['catalogo_admin', 'catalogo_cadastrar', 'painel_simples'],
    'tk2.atendente': ['msg_acessar', 'msg_responder', 'msg_respostas'],
  };
  let wafly = [];
  globalThis.fetch = async (u, init) => {
    u = String(u);
    if (u.startsWith('https://wafly.com.br')) { wafly.push(JSON.parse(init.body)); return new Response(JSON.stringify({ messageId: 'WAMID' + wafly.length }), { status: 200 }); }
    if (u.startsWith('https://api.fake')) { const b = JSON.parse(init.body || '{}'); if (b.action === 'sessao' && SESS[b.sessao]) { const rh = ['tk2.cat1rh', 'tk2.atendente'].includes(b.sessao); return new Response(JSON.stringify({ ok: true, usuario: Object.assign({ nome: 'Pessoa', permissoes: SESS[b.sessao] }, rh ? { acessosConfiguraveis: true, perfil: b.sessao === 'tk2.cat1rh' ? 'Equipe catálogo 1' : 'Mensageiro', msgModelos: b.sessao === 'tk2.cat1rh' ? { 'Equipe catálogo 1': { configurado: false, permissoes: SESS[b.sessao] } } : { Mensageiro: { configurado: true, permissoes: SESS[b.sessao] } } } : {}) })); } return new Response(JSON.stringify({ ok: false })); }
    throw new Error('fetch inesperado: ' + u);
  };
  const DB = d1();
  const env = { DB, MIDIA: R2, CACHE: new Map(), API_URL: 'https://api.fake/exec', IG_BASE: 'https://ig.fake/v23.0' };
  const O = 'https://tenkitermodas.com.br';
  const B = async (m, p, corpo, sess) => { const r = await w.fetch(new Request('https://ig.test' + p, { method: m, headers: { Origin: O, 'X-TK-Whats': '88900001111', 'X-TK-Sessao': sess, 'Content-Type': 'application/json' }, body: corpo ? JSON.stringify(corpo) : undefined }), env, {}); return { r, j: await r.json().catch(() => null) }; };
  await w.fetch(new Request('https://ig.test/wh/wafly/1/inicial', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }), env, {});
  const cfg = (k, v) => DB.prepare('INSERT OR REPLACE INTO cfg (chave, valor) VALUES (?, ?)').bind(k, v).run();
  await cfg('wafly_1', JSON.stringify({ instance: 'inst001abc', token: 'token123456', clientToken: 'client123456' }));
  await cfg('msg_treino_contatos', JSON.stringify(['(88) 99999-0000']));   // contato do Pablo
  const novaConv = async (canal, contato, nome, grupo) => { const agora = new Date().toISOString(); const r = await DB.prepare("INSERT INTO msg_conversa (canal, contato, nome, grupo, ultima_em, previa, total, criado_em) VALUES (?, ?, ?, ?, ?, '', 1, ?)").bind(canal, contato, nome, grupo ? 1 : 0, agora, agora).run(); return r.meta.last_row_id; };
  const cPablo = await novaConv('whatsapp1', '5588999990000', 'Pablo');
  const cCliente = await novaConv('whatsapp1', '5588977776666', 'Cliente');
  const cGrupo = await novaConv('whatsapp1', '120363000000@g.us', 'Grupo', true);
  const cInsta = await novaConv('instagram', '17841400000001', 'Insta');

  console.log('--- Mensageiro treino: vê e simula ---');
  let a = await B('GET', '/msg/acesso', null, 'tk2.treino');
  chk('treino entra no Mensageiro', a.r.status === 200 && a.j.permitido === true && a.j.direitos.acessar === true, a.j);
  chk('treino pode montar resposta e usar respostas rápidas', a.j.direitos.responder === true && a.j.direitos.respostas === true, a.j.direitos);
  chk('treino não agenda, não mexe em etapa, notas, exportação nem configurações', !a.j.direitos.agenda && !a.j.direitos.etiquetas && !a.j.direitos.notas && !a.j.direitos.exportar && !a.j.direitos.configuracoes, a.j.direitos);
  chk('tela recebe a conversa do Pablo para o link', a.j.treino && a.j.treino.conversa === cPablo, a.j.treino);
  const lista = await B('GET', '/msg/conversas?canal=todos', null, 'tk2.treino');
  chk('treino vê a lista de conversas', lista.r.status === 200 && lista.j.ok, lista.j);

  console.log('--- envio: só para o Pablo ---');
  wafly = [];
  let e = await B('POST', '/msg/enviar', { conversa: cCliente, texto: 'teste', idLocal: 'treino-0001-20261128' }, 'tk2.treino');
  chk('envio para cliente é barrado com explicação', e.r.status === 403 && e.j.treino === true && /modo treino/i.test(e.j.erro) && e.j.conversaTreino === cPablo, e.j);
  chk('nada saiu para o WhatsApp', wafly.length === 0, wafly);
  e = await B('POST', '/msg/enviar', { conversa: cGrupo, texto: 'teste', idLocal: 'treino-0002-20261128' }, 'tk2.treino');
  chk('envio para grupo é barrado', e.r.status === 403 && e.j.treino === true, e.j);
  e = await B('POST', '/msg/enviar', { conversa: cInsta, texto: 'teste', idLocal: 'treino-0003-20261128' }, 'tk2.treino');
  chk('envio para Instagram é barrado', e.r.status === 403 && e.j.treino === true, e.j);
  e = await B('POST', '/msg/iniciar', { canal: 'whatsapp1', destino: '88977776666', texto: 'oi' }, 'tk2.treino');
  chk('iniciar conversa com outro número é barrado', e.r.status === 403 && e.j.treino === true, e.j);
  e = await B('POST', '/msg/enviar', { conversa: cPablo, texto: 'treinando com o Pablo', idLocal: 'treino-0004-20261128' }, 'tk2.treino');
  chk('envio para o Pablo funciona', e.r.status === 200 && e.j.ok, e.j);
  chk('mensagem do treino saiu só para o Pablo', wafly.length === 1 && JSON.stringify(wafly[0]).includes('99990000'), wafly);

  console.log('--- treino não altera atendimento real ---');
  e = await B('POST', '/msg/encerrar', { conversa: cCliente }, 'tk2.treino');
  chk('encerrar atendimento é barrado', e.r.status === 403 && e.j.treino === true, e.j);
  e = await B('POST', '/msg/dono', { conversa: cCliente }, 'tk2.treino');
  chk('assumir atendimento é barrado', e.r.status === 403 && e.j.treino === true, e.j);
  e = await B('POST', '/msg/lida', { conversa: cCliente }, 'tk2.treino');
  chk('marcar como lida responde ok sem esconder da equipe', e.r.status === 200 && e.j.ok && e.j.treino === true, e.j);

  console.log('--- sem sobreposição: Mensageiro completo desliga o treino ---');
  a = await B('GET', '/msg/acesso', null, 'tk2.ambos');
  chk('com Mensageiro e treino juntos vale o Mensageiro', a.j.permitido === true && a.j.treino === null, a.j);
  wafly = [];
  e = await B('POST', '/msg/enviar', { conversa: cCliente, texto: 'atendimento real', idLocal: 'treino-0005-20261128' }, 'tk2.ambos');
  chk('Mensageiro completo envia para cliente', e.r.status === 200 && e.j.ok && wafly.length === 1, e.j);
  a = await B('GET', '/msg/acesso', null, 'tk2.admin');
  chk('Admin total nunca fica em treino', a.j.permitido === true && a.j.treino === null, a.j);
  a = await B('GET', '/msg/acesso', null, 'tk2.catalogo1');
  chk('Equipe catálogo 1 sozinho não tem Mensageiro nem treino', a.j.permitido === false && !a.j.treino, a.j);

  console.log('--- sem lista configurada: só o Admin total Pablo, nunca outro Admin ---');
  await DB.prepare('DELETE FROM cfg WHERE chave=?').bind('msg_treino_contatos').run();
  await DB.prepare("CREATE TABLE IF NOT EXISTS app_admin_alerta (whats TEXT PRIMARY KEY, nome TEXT NOT NULL DEFAULT '', em TEXT NOT NULL)").run();
  await DB.prepare("INSERT INTO app_admin_alerta (whats, nome, em) VALUES ('88977776666', 'Karla', '2026-11-28T10:00:00Z'), ('88999990000', 'Pablo Fontenele', '2026-11-28T09:00:00Z')").run();
  a = await B('GET', '/msg/acesso', null, 'tk2.treino');
  chk('contato de treino é só o Pablo', a.j.treino && a.j.treino.conversa === cPablo && a.j.treino.contatos.length === 1, a.j.treino);
  wafly = [];
  e = await B('POST', '/msg/enviar', { conversa: cCliente, texto: 'para a Karla', idLocal: 'treino-0006-20261128' }, 'tk2.treino');
  chk('outro Admin total não vira contato de treino', e.r.status === 403 && wafly.length === 0, e.j);

  console.log('--- 29/11: sem Mensageiro no RH, regra antiga não abre; recusa de ferramenta não é perda de acesso ---');
  await cfg('msg_acessos_v1', JSON.stringify({ perfis: { equipecatalogo1: { acessar: true, responder: true, notas: true } }, pessoas: {} }));
  a = await B('GET', '/msg/acesso', null, 'tk2.cat1rh');
  chk('Equipe catálogo 1 com regra antiga não entra no Mensageiro', a.r.status === 200 && a.j.permitido === false && a.j.direitos.acessar === false, a.j);
  e = await B('GET', '/msg/conversas?canal=todos', null, 'tk2.cat1rh');
  chk('e não lê conversas', e.r.status === 403, e.j);
  a = await B('GET', '/msg/acesso', null, 'tk2.atendente');
  chk('Mensageiro explícito continua entrando', a.j.permitido === true, a.j);
  e = await B('POST', '/msg/contexto', { conversa: cInsta }, 'tk2.atendente');
  chk('reparo de contexto do app não exige Configurar conexões (sem 403 em ciclo)', e.r.status !== 403, { status: e.r.status, j: e.j });
  e = await B('POST', '/msg/contexto', { conversa: cInsta }, 'tk2.treino');
  chk('treino também pode reparar o contexto ao abrir conversa', e.r.status !== 403, { status: e.r.status, j: e.j });
  e = await B('GET', '/msg/metricas', null, 'tk2.atendente');
  chk('recusa de ferramenta avisa qual é (o app 2.6.6 mostra sem deslogar)', e.r.status === 403 && e.j.ferramenta === 'metricas', e.j);

  console.log('\n' + ok + ' ok, ' + falhas.length + ' falha(s)');
  if (falhas.length) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
