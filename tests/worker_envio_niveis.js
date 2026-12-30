// tests/worker_envio_niveis.js
// 30/12/2026 — Níveis de envio com atendimento online PAUSADO ou FECHADO.
// Worker REAL com D1 (SQLite do Node); Apps Script e Wafly FALSOS. Nada sai para a rede.
const fs = require('fs'), path = require('path'), os = require('os');
const { DatabaseSync } = require('node:sqlite');
const tmp = path.join(os.tmpdir(), 'tk_ig_envio_niveis_' + process.pid + '.mjs');
let ok = 0, falhas = [];
const chk = (n, c, d) => { if (c) { ok++; console.log('  ✔ ' + n); } else { falhas.push(n); console.log('  ✘ ' + n + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } };
function d1() {
  const db = new DatabaseSync(':memory:');
  const prep = (sql) => { const S = () => db.prepare(sql); let args = []; const o = { bind(...a) { args = a; return o; }, async all() { return { results: S().all(...args).map((x) => ({ ...x })) }; }, async first() { const r = S().get(...args); return r ? { ...r } : null; }, async run() { const r = S().run(...args); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: r.changes } }; }, _run() { const r = S().run(...args); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: r.changes } }; } }; return o; };
  return { prepare: prep, async batch(l) { db.exec('BEGIN'); const results = []; try { for (const st of l) results.push(st._run()); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } return results; }, _db: db };
}

(async () => {
  // Relógio controlado: Date.now e new Date() andam juntos.
  const DataReal = globalThis.Date;
  let FIX = DataReal.parse('2026-12-08T15:00:00Z'); // terça, 12h em Crateús (aberto)
  globalThis.Date = class extends DataReal { constructor(...a) { super(...(a.length ? a : [FIX])); } static now() { return FIX; } };
  const cacheMem = new Map();
  globalThis.caches = { default: { async match(r) { const v = cacheMem.get(r.url); return v ? new Response(v) : undefined; }, async put(r, x) { cacheMem.set(r.url, await x.text()); }, async delete(r) { cacheMem.delete(r.url || String(r)); } } };
  const objs = new Map();
  const meta = new Map(), r2meta = new Map(), tempDatas = new Map(); let seqR2 = 0;
  const R2 = {
    async get(k){const v=objs.get(k),m=r2meta.get(k)||{};return v?{size:v.length,etag:m.etag,customMetadata:m.customMetadata||{},httpMetadata:(meta.get(k)||{}),body:new Response(v).body,async text(){return v.toString('utf8')},async json(){return JSON.parse(v.toString('utf8'))},async arrayBuffer(){return v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength)}}:null;},
    async head(k){const v=objs.get(k),m=r2meta.get(k)||{};return v?{size:v.length,etag:m.etag,customMetadata:m.customMetadata||{},httpMetadata:meta.get(k)||{}}:null;},
    async put(k,b,o={}){const atual=r2meta.get(k);if(o.onlyIf?.etagDoesNotMatch==='*'&&objs.has(k))return null;if(o.onlyIf?.etagMatches&&o.onlyIf.etagMatches!==atual?.etag)return null;objs.set(k,Buffer.from(b instanceof ReadableStream?await new Response(b).arrayBuffer():b));meta.set(k,o.httpMetadata||{});const m={etag:String(++seqR2),customMetadata:o.customMetadata||{}};r2meta.set(k,m);return m;},
    async delete(keys){for(const k of Array.isArray(keys)?keys:[keys]){objs.delete(k);r2meta.delete(k);}},
    async list(o={}){const keys=[...objs.keys()].filter(k=>k.startsWith(o.prefix||'')).sort(),lim=o.limit||1000;const from=o.cursor?keys.findIndex(k=>k>o.cursor):0;const chosen=keys.slice(Math.max(0,from),Math.max(0,from)+lim);return {objects:chosen.map(k=>({key:k,size:objs.get(k).length,uploaded:tempDatas.get(k)||new DataReal(FIX),customMetadata:r2meta.get(k)?.customMetadata||{}})),truncated:keys.length>Math.max(0,from)+lim,cursor:chosen.at(-1)};}
  };
  const RH = { acessosConfiguraveis: true };
  const SESS = {
    'tk2.admin': { permissoes: ['gerir_acessos'], nome: 'Pablo' },
    'tk2.encarregado': Object.assign({ permissoes: ['msg_acessar', 'msg_responder', 'msg_agenda', 'msg_disjuntor'], nome: 'Gerente', perfil: 'Gerente', msgModelos: { Gerente: { configurado: true, permissoes: ['msg_acessar', 'msg_responder', 'msg_agenda', 'msg_disjuntor'] } } }, RH),
    'tk2.atendente': Object.assign({ permissoes: ['msg_acessar', 'msg_responder', 'msg_agenda'], nome: 'Atendente', perfil: 'Mensageiro', msgModelos: { Mensageiro: { configurado: true, permissoes: ['msg_acessar', 'msg_responder', 'msg_agenda'] } } }, RH),
  };
  const WHATS = { 'tk2.admin': '88999990000', 'tk2.encarregado': '88900002222', 'tk2.atendente': '88900001111' };
  const wafly = [], inesperados = [];
  globalThis.fetch = async (u, init) => {
    u = String(u);
    if (u.startsWith('https://wafly.com.br')) { const b = JSON.parse(init.body); wafly.push(b); return new Response(JSON.stringify({ messageId: 'WAMID' + wafly.length + '-' + Math.random().toString(36).slice(2, 8) }), { status: 200 }); }
    if (u.startsWith('https://api.fake')) { const b = JSON.parse(init.body || '{}'); const s = SESS[b.sessao]; if (s) return new Response(JSON.stringify({ ok: true, usuario: Object.assign({ whatsapp: WHATS[b.sessao] }, s) })); return new Response(JSON.stringify({ ok: false })); }
    inesperados.push(u);
    if (u.startsWith('https://onesignal.com') || u.startsWith('https://api.onesignal.com')) throw new Error('push real proibido no teste');
    throw new Error('fetch inesperado: ' + u);
  };

  // Importa o Worker sem alterar seu código.
  fs.writeFileSync(tmp, fs.readFileSync(process.env.TK_WORKER_SOURCE || path.join(__dirname, '..', 'instagram-worker', 'worker.js')));
  let w;
  try { w = (await import(require('url').pathToFileURL(tmp).href)).default; }
  finally { fs.rmSync(tmp, { force: true }); }

  const DB = d1();
  const kv = new Map();
  const KV = { async get(k, t) { const v = kv.get(k); return v === undefined ? null : (t === 'json' ? JSON.parse(v) : v); }, async put(k, v) { kv.set(k, String(v)); }, async delete(k) { kv.delete(k); } };
  const env = { DB, MIDIA: R2, CACHE: KV, API_URL: 'https://api.fake/exec', IG_BASE: 'https://ig.fake/v23.0', MIDIA_URL: 'https://midia.fake' };
  const O = 'https://tenkitermodas.com.br';
  const B = async (m, p, corpo, sess) => { const r = await w.fetch(new Request('https://ig.test' + p, { method: m, headers: { Origin: O, 'X-TK-Whats': WHATS[sess || 'tk2.admin'], 'X-TK-Sessao': sess || 'tk2.admin', 'Content-Type': 'application/json' }, body: corpo ? JSON.stringify(corpo) : undefined }), env, {}); return { r, j: await r.json().catch(() => null) }; };
  const wh = async (cam, corpo) => { const r = await w.fetch(new Request('https://ig.test' + cam, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) }), env, {}); return r.json().catch(() => null); };
  const cfg = (k, v) => DB.prepare('INSERT OR REPLACE INTO cfg (chave, valor) VALUES (?, ?)').bind(k, v).run();
  const semCfg = (k) => DB.prepare('DELETE FROM cfg WHERE chave=?').bind(k).run();
  await wh('/wh/wafly/1/inicial', {});
  const seg = (await DB.prepare('SELECT valor FROM cfg WHERE chave=?').bind('msg_wh_segredo').first()).valor;
  await cfg('wafly_1', JSON.stringify({ instance: 'inst001abc', token: 'token123456', clientToken: 'client123456' }));
  let nMsg = 0;
  const cliente = async (fone, texto, extra) => { const rr = await wh('/wh/wafly/1/' + seg, Object.assign({ type: 'ReceivedCallback', messageId: 'NE' + (++nMsg), phone: fone, momment: FIX, text: { message: texto }, senderName: 'Cliente ' + fone.slice(-2) }, extra || {})); return rr; };
  const conv = async (fone) => DB.prepare('SELECT * FROM msg_conversa WHERE contato=?').bind(fone).first();
  const digitos = (v) => String(v || '').replace(/[^0-9]/g, '');

  const ADMIN = 'tk2.admin', ENC = 'tk2.encarregado', ATEND = 'tk2.atendente';
  const todos = [ADMIN, ENC, ATEND];
  const nomes = { [ADMIN]: 'Admin total', [ENC]: 'encarregado', [ATEND]: 'atendente comum' };
  const fones = { [ADMIN]: '5588911000100', [ENC]: '5588911000101', [ATEND]: '5588911000102' };
  const conversas = {};

  // Conversas reais criadas pelo webhook, ainda no expediente e sem pausa.
  // Cada perfil mantém sua própria conversa para não misturar atribuições.
  for (const sess of todos) {
    const fone = fones[sess];
    const rr = await cliente(fone, 'Oi, gostaria de ver as novidades.');
    const c = await conv(fone);
    if (c?.id == null) throw new Error('Conversa individual não criada: ' + fone + ' — ' + JSON.stringify(rr));
    conversas[sess] = c;
  }
  const foneGrupo = '120363000000123456-group';
  const rrGrupo = await cliente(foneGrupo, 'Oi, pessoal!', { isGroup: true, chatName: 'Grupo de teste', participantPhone: '5588911000199' });
  const grupo = (await DB.prepare('SELECT * FROM msg_conversa').all()).results.find((c) => digitos(c.contato) === digitos(foneGrupo));
  if (grupo?.id == null) throw new Error('Conversa de grupo não criada — ' + JSON.stringify(rrGrupo));

  const chaves = { pausado: 'msg_envio_pausado', fechado: 'msg_envio_fechado' };
  await semCfg(chaves.pausado);
  await semCfg(chaves.fechado);

  // Cada conferência passa pelo POST real. Sucesso exige a mensagem no Wafly;
  // recusa exige HTTP 423, resposta negativa e nenhuma chamada ao Wafly.
  let seq = 0;
  async function conferir(estado, nivel, sess, permitido, ehGrupo = false) {
    const c = ehGrupo ? grupo : conversas[sess];
    const destino = ehGrupo ? foneGrupo : fones[sess];
    const texto = 'Teste de envio ' + (++seq);
    // Mesmo formato de worker_loja_cheia.js (resp0000001), único por tentativa.
    const idLocal = 'resp' + String(seq).padStart(7, '0');
    const antes = wafly.length;
    const { r, j } = await B('POST', '/msg/enviar', { conversa: c.id, texto, idLocal }, sess);
    const novos = wafly.slice(antes);
    const entregas = novos.filter((x) => digitos(x.phone) === digitos(destino) && String(x.message || '').includes(texto));
    const enviou = r.status === 200 && j?.ok === true && entregas.length === 1;
    const recusou = r.status === 423 && j?.ok === false && novos.length === 0 && (estado === 'pausado' ? j.pausado === true : j.pausado !== true);
    const rotulo = estado.toUpperCase() + ' / ' + (nivel === null ? 'sem registro em cfg' : nivel) + ' / ' + (ehGrupo ? 'grupo' : 'individual') + ' / ' + nomes[sess] + ': ' + (permitido ? 'envia' : 'recusa 423 sem enviar');
    chk(rotulo, permitido ? enviou : recusou, { status: r.status, resposta: j, wafly: novos });
  }

  async function disjuntor(acao) {
    const a = await B('POST', '/msg/disjuntor', { acao }, ENC);
    const b = await B('GET', '/msg/disjuntor', null, ENC);
    const ligado = acao === 'ligar';
    chk('disjuntor real: ' + (ligado ? 'atendimento pausado' : 'atendimento retomado'), a.r.status === 200 && a.j?.ok === true && b.j?.ok === true && b.j.disjuntor?.ligado === ligado, { post: a.j, get: b.j });
  }

  // Expectativas explícitas, independentes da implementação das permissões.
  // null significa ausência física da linha em cfg, não uma string vazia.
  const casos = [
    { nivel: null,                  pausado: [],           fechado: [ADMIN] },
    { nivel: 'todos',               pausado: todos,        fechado: todos },
    { nivel: 'admin',               pausado: [ADMIN],      fechado: [ADMIN] },
    { nivel: 'admin_encarregado',   pausado: [ADMIN, ENC], fechado: [ADMIN, ENC] },
    { nivel: 'ninguem',             pausado: [],           fechado: [] },
    { nivel: 'nivel_invalido',      pausado: [],           fechado: [ADMIN] },
  ];

  async function matriz(estado) {
    const chave = chaves[estado];
    for (const caso of casos) {
      FIX += 61000;
      if (caso.nivel === null) {
        await semCfg(chave);
        const registro = await DB.prepare('SELECT valor FROM cfg WHERE chave=?').bind(chave).first();
        chk(chave + ': padrão testado sem registro em cfg', registro === null, registro);
      } else {
        await cfg(chave, caso.nivel);
      }
      for (const sess of todos) {
        await conferir(estado, caso.nivel, sess, caso[estado].includes(sess));
      }
      // Mesmo atendente que acabou de ser barrado no individual envia no grupo.
      // Confere tanto o padrão quanto o nível mais restritivo.
      if (estado === 'fechado' && (caso.nivel === null || caso.nivel === 'ninguem')) {
        await conferir(estado, caso.nivel, ATEND, true, true);
      }
    }
  }

  // PAUSADO durante o expediente: somente a trava de loja cheia está ativa.
  await disjuntor('ligar');
  await matriz('pausado');
  await disjuntor('retomar');
  await semCfg(chaves.pausado);

  // FECHADO: o estado é o registro do atendimento online (não o relógio) — libera o botão e fecha de verdade.
  await cfg('msg_expediente_ativo', '1');
  {
    const a = await B('POST', '/msg/expediente', { acao: 'fechar' }, ENC);
    const b = await B('GET', '/msg/expediente', null, ENC);
    chk('atendimento online realmente fechado', a.r.status === 200 && a.j?.ok === true && b.j?.expediente?.aberto === false, { a: a.j, b: b.j });
  }
  // FECHADO sem pausa: terça, 19h30 em Crateús, fora das 7h30–18h.
  FIX = DataReal.parse('2026-12-08T22:30:00Z');
  await matriz('fechado');

  chk('nenhuma chamada de rede inesperada', inesperados.length === 0, inesperados);
  DB._db.close();
  console.log('Resultado: ' + ok + ' conferências aprovadas, ' + falhas.length + ' falhas.');
  if (falhas.length) process.exit(1);
})().catch((e) => {
  console.error('  ✘ Erro na execução do teste:', e);
  process.exit(1);
});
