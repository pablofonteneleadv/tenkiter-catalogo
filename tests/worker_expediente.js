// 13/12/2026 — "Atendimento online: Aberto / Fechado" (expediente do online). Decisões do Pablo.
// Worker REAL com D1 (SQLite do Node); Apps Script, Wafly e Instagram FALSOS. Nada sai para a rede, nenhuma IA é chamada.
const fs = require('fs'), path = require('path'), os = require('os');
const { DatabaseSync } = require('node:sqlite');
const tmp = path.join(os.tmpdir(), 'tk_ig_expediente.mjs');
fs.writeFileSync(tmp, fs.readFileSync(process.env.TK_WORKER_SOURCE || path.join(__dirname, '..', 'instagram-worker', 'worker.js')));
let ok = 0, falhas = [];
const chk = (n, c, d) => { if (c) { ok++; console.log('  ✔ ' + n); } else { falhas.push(n); console.log('  ✘ ' + n + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 500) : '')); } };
function d1() {
  const db = new DatabaseSync(':memory:');
  const prep = (sql) => { const S = () => db.prepare(sql); let args = []; const o = { bind(...a) { args = a; return o; }, async all() { return { results: S().all(...args).map((x) => ({ ...x })) }; }, async first() { const r = S().get(...args); return r ? { ...r } : null; }, async run() { const r = S().run(...args); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: r.changes } }; }, _run() { const r = S().run(...args); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: r.changes } }; } }; return o; };
  return { prepare: prep, async batch(l) { db.exec('BEGIN'); const results = []; try { for (const st of l) results.push(st._run()); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } return results; }, _db: db };
}
const TEXTO_FECHA = 'Oi! Sentimos muito por não termos conseguido concluir seu atendimento hoje. Nosso atendimento online já encerrou, e amanhã entraremos em contato o mais cedo possível. Se for urgente, responda com a palavra URGENTE que daremos prioridade.';
const TEXTO_ABRE = 'Oi, bom dia! Já estamos abertos e à disposição. Posso continuar o seu atendimento? Você está disponível agora?';
const TEXTO_ABRE_URG = 'Oi, bom dia! Já estamos abertos e vimos que seu atendimento é urgente. Podemos dar continuidade agora? Você está disponível?';
const TEXTO_URG = 'Anotado! Sua mensagem ficou marcada como urgente e será uma das primeiras respondidas amanhã.';
const TEXTO_FORA = 'Oi! Nosso atendimento funciona das 7h30 às 18h. Amanhã lhe responderemos!\n\nEnquanto isso, veja as novidades pelo nosso site: tenkitermodas.com.br';
const ERRO_423 = 'Atendimento online fechado. Ele reabre quando o encarregado abrir.';
const TEXTO_PAUSA = 'Oi! A loja está cheia agora e a equipe está no balcão 🙏 Assim que liberar, a gente te responde por aqui. Se puder, venha nos ver: Rua Dr. Moreira da Rocha, 759. 💛';
const L = (s) => Date.parse(s + '-03:00');   // hora de Crateús

(async () => {
  const DataReal = globalThis.Date; let FIX = L('2026-12-16T10:00:00');   // quarta 10h
  globalThis.Date = class extends DataReal { constructor(...a) { super(...(a.length ? a : [FIX])); } static now() { return FIX; } };
  const W = await import(require('url').pathToFileURL(tmp).href), w = W.default;
  const cacheMem = new Map();
  globalThis.caches = { default: { async match(r) { const v = cacheMem.get(r.url); return v ? new Response(v) : undefined; }, async put(r, x) { cacheMem.set(r.url, await x.text()); }, async delete(r) { cacheMem.delete(r.url || String(r)); } } };
  const objs = new Map();
  const meta = new Map(), r2meta = new Map(); let seqR2 = 0;
  const R2 = {   // mesmo R2 falso de tests/worker_loja_cheia.js (a entrada durável trava por etag)
    async get(k){const v=objs.get(k),m=r2meta.get(k)||{};return v?{size:v.length,etag:m.etag,customMetadata:m.customMetadata||{},httpMetadata:(meta.get(k)||{}),body:new Response(v).body,async text(){return v.toString('utf8')},async json(){return JSON.parse(v.toString('utf8'))},async arrayBuffer(){return v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength)}}:null;},
    async head(k){const v=objs.get(k),m=r2meta.get(k)||{};return v?{size:v.length,etag:m.etag,customMetadata:m.customMetadata||{},httpMetadata:meta.get(k)||{}}:null;},
    async put(k,b,o={}){const atual=r2meta.get(k);if(o.onlyIf?.etagDoesNotMatch==='*'&&objs.has(k))return null;if(o.onlyIf?.etagMatches&&o.onlyIf.etagMatches!==atual?.etag)return null;objs.set(k,Buffer.from(b instanceof ReadableStream?await new Response(b).arrayBuffer():b));meta.set(k,o.httpMetadata||{});const m={etag:String(++seqR2),customMetadata:o.customMetadata||{}};r2meta.set(k,m);return m;},
    async delete(keys){for(const k of Array.isArray(keys)?keys:[keys]){objs.delete(k);r2meta.delete(k);}},
    async list(o={}){const keys=[...objs.keys()].filter(k=>k.startsWith(o.prefix||'')).sort(),lim=o.limit||1000;const from=o.cursor?keys.findIndex(k=>k>o.cursor):0;const chosen=keys.slice(Math.max(0,from),Math.max(0,from)+lim);return {objects:chosen.map(k=>({key:k,size:objs.get(k).length,uploaded:new DataReal(FIX),customMetadata:r2meta.get(k)?.customMetadata||{}})),truncated:keys.length>Math.max(0,from)+lim,cursor:chosen.at(-1)};}
  };
  const RH = { acessosConfiguraveis: true };
  const SESS = {
    'tk2.admin': { permissoes: ['gerir_acessos'], nome: 'Pablo' },
    'tk2.encarregado': Object.assign({ permissoes: ['msg_acessar', 'msg_responder', 'msg_agenda', 'msg_disjuntor'], nome: 'Gerente', perfil: 'Gerente', msgModelos: { Gerente: { configurado: true, permissoes: ['msg_acessar', 'msg_responder', 'msg_agenda', 'msg_disjuntor'] } } }, RH),
    'tk2.encarregado2': Object.assign({ permissoes: ['msg_acessar', 'msg_responder', 'msg_agenda', 'msg_disjuntor'], nome: 'Karla', perfil: 'Gerente', msgModelos: { Gerente: { configurado: true, permissoes: ['msg_acessar', 'msg_responder', 'msg_agenda', 'msg_disjuntor'] } } }, RH),
    'tk2.atendente': Object.assign({ permissoes: ['msg_acessar', 'msg_responder', 'msg_agenda'], nome: 'Atendente', perfil: 'Mensageiro', msgModelos: { Mensageiro: { configurado: true, permissoes: ['msg_acessar', 'msg_responder', 'msg_agenda'] } } }, RH),
  };
  SESS['tk2.rhdisj'] = Object.assign({ permissoes: ['msg_acessar', 'msg_responder'], nome: 'Iara', perfil: 'Mensageiro', msgModelos: { Mensageiro: { configurado: true, permissoes: ['msg_acessar', 'msg_responder'] } } }, RH);   // 13/12: catálogo 4.35 não devolve msg_disjuntor
  const WHATS = { 'tk2.rhdisj': '88900004444', 'tk2.admin': '88999990000', 'tk2.encarregado': '88900002222', 'tk2.encarregado2': '88900003333', 'tk2.atendente': '88900001111' };
  let wafly = []; const rhSis = []; const SEG_RH = 'ab'.repeat(32); let rhFila = [];
  const rhSisResp = (b) => {
    if (b.action === 'sistema_parear') return SESS[b.sessao] && SESS[b.sessao].permissoes.includes('gerir_acessos') ? { ok: true, segredo: SEG_RH } : { ok: false, erro: 'Sem permissão.' };
    const hm = require('crypto').createHmac('sha256', SEG_RH).update('puxar|' + b.ts).digest('hex');
    if (b.assinatura !== hm) return { ok: false, erro: 'assinatura' };
    const itens = rhFila; rhFila = []; return { ok: true, itens };
  };
  globalThis.fetch = async (u, init) => {
    u = String(u);
    if (u.startsWith('https://wafly.com.br')) { const b = JSON.parse(init.body); wafly.push(b); return new Response(JSON.stringify({ messageId: 'WAMID' + wafly.length + '-' + Math.random().toString(36).slice(2, 8) }), { status: 200 }); }
    if (u.startsWith('https://api.fake')) { const b = JSON.parse(init.body || '{}'); const s = SESS[b.sessao]; if (s) return new Response(JSON.stringify({ ok: true, usuario: Object.assign({ whatsapp: WHATS[b.sessao] }, s) })); return new Response(JSON.stringify({ ok: false })); }
    if (u.startsWith('https://rh.fake') && /"action":"sistema_(parear|puxar)"/.test(init.body || '')) { const b = JSON.parse(init.body); rhSis.push(b); return new Response(JSON.stringify(rhSisResp(b))); }
    if (u.startsWith('https://rh.fake')) { const b = JSON.parse(init.body || '{}'); if (b.action === 'esteira_equipe') return new Response(JSON.stringify({ ok: true, fonte: 'acessos', equipe: [] })); /* 14/12: /esteira/turno confere a equipe */ const s = SESS[b.sessao]; if (!s) return new Response(JSON.stringify({ ok: false })); const perms = b.sessao === 'tk2.rhdisj' ? s.permissoes.concat(['msg_disjuntor']) : s.permissoes; return new Response(JSON.stringify({ ok: true, usuario: Object.assign({ whatsapp: WHATS[b.sessao] }, s, { permissoes: perms, acessosConfiguraveis: true }) })); }
    if (u.startsWith('https://onesignal.com') || u.startsWith('https://api.onesignal.com')) throw new Error('push real proibido no teste');
    throw new Error('fetch inesperado: ' + u);
  };
  const DB = d1();
  const kv = new Map();
  const KV = { async get(k, t) { const v = kv.get(k); return v === undefined ? null : (t === 'json' ? JSON.parse(v) : v); }, async put(k, v) { kv.set(k, String(v)); }, async delete(k) { kv.delete(k); } };
  const env = { DB, MIDIA: R2, CACHE: KV, API_URL: 'https://api.fake/exec', IG_BASE: 'https://ig.fake/v23.0', MIDIA_URL: 'https://midia.fake', RH_URL: 'https://rh.fake/exec' };
  const O = 'https://tenkitermodas.com.br';
  const B = async (m, p, corpo, sess) => { const r = await w.fetch(new Request('https://ig.test' + p, { method: m, headers: { Origin: O, 'X-TK-Whats': WHATS[sess || 'tk2.admin'], 'X-TK-Sessao': sess || 'tk2.admin', 'Content-Type': 'application/json' }, body: corpo ? JSON.stringify(corpo) : undefined }), env, {}); return { r, j: await r.json().catch(() => null) }; };
  const wh = async (cam, corpo) => { const r = await w.fetch(new Request('https://ig.test' + cam, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) }), env, {}); return r.json().catch(() => null); };
  const cfg = (k, v) => DB.prepare('INSERT OR REPLACE INTO cfg (chave, valor) VALUES (?, ?)').bind(k, v).run();
  await wh('/wh/wafly/1/inicial', {});
  const seg = (await DB.prepare("SELECT valor FROM cfg WHERE chave='msg_wh_segredo'").first()).valor;
  await cfg('wafly_1', JSON.stringify({ instance: 'inst001abc', token: 'token123456', clientToken: 'client123456' }));
  let nMsg = 0;
  const cliente = async (fone, texto, extra) => wh('/wh/wafly/1/' + seg, Object.assign({ type: 'ReceivedCallback', messageId: 'EX' + (++nMsg), phone: fone, momment: FIX, text: { message: texto }, senderName: 'Cliente ' + fone.slice(-2) }, extra || {}));
  const conv = async (fone) => DB.prepare('SELECT * FROM msg_conversa WHERE contato=?').bind(fone).first();
  const paraFone = (f) => wafly.filter((x) => x.phone === f);
  const desde = () => wafly.length;

  console.log('--- quandoAbreTexto_: "amanhã" minúsculo segue a próxima abertura ---');
  { const q = W.quandoAbreTexto_;
    chk('amanhã: texto de fechamento não muda', q(TEXTO_FECHA, 'amanhã às 7h30') === TEXTO_FECHA);
    chk('sábado à noite: "na segunda entraremos em contato"', q(TEXTO_FECHA, 'segunda às 7h30').includes('e na segunda entraremos em contato') && !/amanhã/i.test(q(TEXTO_FECHA, 'segunda às 7h30')));
    chk('madrugada: "hoje às 7h30 entraremos em contato"', q(TEXTO_FECHA, 'hoje às 7h30').includes('e hoje às 7h30 entraremos em contato'));
    chk('feriado: "no dia 26/12 entraremos em contato"', q(TEXTO_FECHA, 'dia 26/12 às 7h30').includes('e no dia 26/12 entraremos em contato'));
    chk('confirmação do urgente: "respondidas na segunda."', q(TEXTO_URG, 'segunda às 7h30').endsWith('respondidas na segunda.'));
    chk('"Amanhã" maiúsculo continua como antes', q(TEXTO_FORA, 'segunda às 7h30').includes('Na segunda lhe responderemos!'));
    chk('"amanhã cedo" minúsculo vira "na segunda cedo"', q('falamos amanhã cedo', 'segunda às 7h30') === 'falamos na segunda cedo'); }
  console.log('--- palavra "urgente" e cortesia ---');
  { const u = W.temUrgente_;
    chk('"É URGENTE" marca', u('É URGENTE, preciso hoje'));
    chk('"urgênte!" marca', u('urgênte!'));
    chk('"Urgente." marca', u('Urgente.'));
    chk('"não é urgente" também marca (decisão: palavra inteira em qualquer parte)', u('não é urgente'));
    chk('"urgentemente" e "insurgente" não marcam (palavra inteira)', !u('preciso urgentemente') && !u('insurgente'));
    const c = W.ehCortesiaExp_;
    chk('cortesia: "ok", "Obrigada!", "tá bom, beijos", emojis', c('ok', 'texto') && c('Obrigada!', 'texto') && c('tá bom, beijos', 'texto') && c('🙏😘', 'texto'));
    chk('não é cortesia: pergunta, pedido, foto', !c('ok?', 'texto') && !c('Quero o vestido azul', 'texto') && !c('', 'imagem')); }

  console.log('--- conversas de quarta (10h) ---');
  const A = '5588922100001', H = '5588922100002', K = '5588922100003', BC = '5588922100004', D = '5588922100005', E = '5588922100006', F = '5588922100007', G = '5588922100008';
  for (const f of [A, H, K, D, E, F, G]) { const rr = await cliente(f, 'Quero ver o vestido'); if (process.env.TK_DEBUG) console.log(f, JSON.stringify(rr)); }
  await cliente(BC, 'Quero ver o vestido'); await cliente(BC, 'ok obrigada');
  await cliente('120363999-group', 'Oi grupo', { isGroup: true, chatName: 'Grupo X', senderName: 'Ana', participantPhone: '5588922000013' });
  const cD = await conv(D), cE = await conv(E), cF = await conv(F), cG = await conv(G), cGrupo = await DB.prepare("SELECT * FROM msg_conversa WHERE grupo=1").first();
  await DB.prepare('UPDATE msg_conversa SET encerrada_em=? WHERE id=?').bind(new DataReal(FIX).toISOString(), cD.id).run();
  await DB.prepare('UPDATE msg_conversa SET ult_entrada_em=? WHERE id=?').bind(new DataReal(FIX - 26 * 3600000).toISOString(), cF.id).run();
  await DB.prepare("UPDATE msg_conversa SET canal='instagram', ult_entrada_em=? WHERE id=?").bind(new DataReal(FIX - 30 * 3600000).toISOString(), cG.id).run();
  let s = await B('POST', '/msg/enviar', { conversa: cE.id, texto: 'Já te respondo!', idLocal: 'resp0000001' }, 'tk2.atendente');
  chk('aberto (sem registro): a atendente envia normalmente', s.r.status === 200 && s.j.ok, s.j);

  console.log('--- trava: sem liberar, nada muda ---');
  s = await B('GET', '/msg/expediente', null, 'tk2.encarregado');
  chk('sem liberar (msg_expediente_ativo): encarregada não vê o botão', s.j.ok && s.j.expediente.aberto === true && s.j.expediente.podeAlternar === false, s.j);
  s = await B('POST', '/msg/expediente', { acao: 'fechar' }, 'tk2.admin');
  chk('sem liberar: nem o Admin total fecha (403)', s.r.status === 403 && /liberado/.test(s.j.erro), s.j);
  { const tu = await B('GET', '/esteira/turno', null, 'tk2.admin');
    chk('passagem de turno: sem expediente liberado, sem a linha do bom dia', tu.j && tu.j.ok && tu.j.bomDia == null, tu.j); }
  await cfg('msg_expediente_ativo', '1');
  { const tu = await B('GET', '/esteira/turno', null, 'tk2.admin');
    chk('passagem de turno: sem abertura hoje, bomDia = null', tu.j && tu.j.ok && 'bomDia' in tu.j && tu.j.bomDia === null, tu.j); }
  console.log('--- quem pode abrir/fechar ---');
  s = await B('GET', '/msg/expediente', null, 'tk2.atendente');
  chk('sem registro = ABERTO; atendente lê o estado sem poder alternar', s.r.status === 200 && s.j.expediente.aberto === true && s.j.expediente.podeAlternar === false && !('textoFecha' in s.j.expediente), s.j);
  s = await B('POST', '/msg/expediente', { acao: 'fechar' }, 'tk2.atendente');
  chk('funcionária sem msg_disjuntor não fecha (403 no servidor)', s.r.status === 403 && /encarregado/.test(s.j.erro), s.j);
  s = await B('POST', '/msg/expediente', { acao: 'abrir' }, 'tk2.atendente');
  chk('funcionária sem msg_disjuntor não abre (403)', s.r.status === 403);
  s = await B('POST', '/msg/expediente', { acao: 'qualquer' }, 'tk2.encarregado');
  chk('ação inválida recusada em português', s.r.status === 400 && /abrir ou fechar/.test(s.j.erro), s.j);
  s = await B('GET', '/msg/expediente?previa=1', null, 'tk2.encarregado');
  chk('encarregada vê o texto padrão e a prévia (A, H e K: 3 clientes)', s.j.expediente.podeAlternar === true && s.j.expediente.textoFecha === TEXTO_FECHA && s.j.expediente.previaFechar === 3 && s.j.expediente.textoEditavel === true && s.j.expediente.textoFora === TEXTO_FORA && s.j.expediente.podeSalvarPadrao === false, s.j.expediente);
  s = await B('GET', '/msg/expediente', null, 'tk2.admin');
  chk('Admin total pode alternar, edita o texto e fica liberado para enviar', s.j.expediente.podeAlternar && s.j.expediente.textoEditavel && s.j.expediente.liberado);

  console.log('--- fechar (quarta 18h05) ---');
  FIX = L('2026-12-16T18:05:00');
  const antesFechar = desde();
  const [f1, f2] = await Promise.all([B('POST', '/msg/expediente', { acao: 'fechar' }, 'tk2.encarregado'), B('POST', '/msg/expediente', { acao: 'fechar' }, 'tk2.encarregado2')]);
  const vale = [f1, f2].filter((x) => x.j.ok && !x.j.jaFechado), outra = [f1, f2].find((x) => !(x.j.ok && !x.j.jaFechado));
  chk('duas pessoas ao mesmo tempo: só uma fecha', vale.length === 1 && vale[0].j.enfileirados === 3 && vale[0].j.expediente.aberto === false, [f1.j, f2.j]);
  chk('a outra recebe "Já foi fechado por … às 18h05."', outra && /^Já foi fechado por .+ às 18h05\.$/.test(outra.j.aviso || outra.j.erro || ''), outra && outra.j);
  chk('fechar não envia na hora (fila escalonada)', desde() === antesFechar);
  const est = JSON.parse((await DB.prepare("SELECT valor FROM cfg WHERE chave='msg_expediente'").first()).valor);
  chk('cfg msg_expediente = {aberto:false, por, nome, desde, turnoId}', est.aberto === false && est.por && est.nome && est.desde && est.turnoId, est);
  const turno1 = est.turnoId;
  s = await B('POST', '/msg/expediente', { acao: 'fechar' }, 'tk2.admin');
  chk('fechar de novo: "Já foi fechado por …" sem novo turno', s.j.ok && s.j.jaFechado && /^Já foi fechado por /.test(s.j.aviso) && (await DB.prepare('SELECT COUNT(*) n FROM msg_expediente_turno').first()).n === 1, s.j);
  s = await B('GET', '/msg/expediente', null, 'tk2.atendente');
  chk('atendente vê fechado, desde quando e por quem (sem telefone)', s.j.expediente.aberto === false && s.j.expediente.nome && s.j.expediente.desde === est.desde && !('por' in s.j.expediente) && !('fone' in s.j.expediente), s.j.expediente);
  s = await B('GET', '/msg/novidades?desde=' + encodeURIComponent(new DataReal(FIX - 60000).toISOString()), null, 'tk2.atendente');
  chk('/msg/novidades traz o campo expediente', s.j.ok && s.j.expediente && s.j.expediente.aberto === false, s.j && s.j.expediente);
  s = await B('POST', '/msg/disjuntor', { acao: 'ligar' }, 'tk2.encarregado');
  chk('com o online fechado, a loja cheia não liga', s.r.status === 409, s.j);

  console.log('--- fechado: o servidor recusa a equipe em conversa individual ---');
  const cA = await conv(A), cH = await conv(H), cK = await conv(K);
  let antes = desde();
  s = await B('POST', '/msg/enviar', { conversa: cA.id, texto: 'Oi!', idLocal: 'fech000001' }, 'tk2.atendente');
  chk('funcionária em individual: HTTP 423 com a frase', s.r.status === 423 && s.j.erro === ERRO_423 && s.j.fechado === true, { st: s.r.status, j: s.j });
  s = await B('POST', '/msg/enviar', { conversa: cA.id, texto: 'Oi!', idLocal: 'fech000002' }, 'tk2.encarregado');
  chk('encarregada (sem Admin total) também não envia em individual', s.r.status === 423);
  s = await B('POST', '/msg/iniciar', { canal: 'whatsapp1', destino: '88977776666', texto: 'Oi' }, 'tk2.atendente');
  chk('iniciar conversa nova: 423', s.r.status === 423 && s.j.erro === ERRO_423);
  chk('nada da equipe saiu', desde() === antes);
  s = await B('POST', '/msg/enviar', { conversa: cGrupo.id, texto: 'Meninas, fechei o online', idLocal: 'fech000003' }, 'tk2.atendente');
  chk('grupo continua liberado', s.r.status === 200 && s.j.ok, s.j);
  s = await B('POST', '/msg/enviar', { conversa: cH.id, texto: 'Oi, aqui é o Pablo', idLocal: 'fech000004' }, 'tk2.admin');
  chk('Admin total envia normalmente em individual', s.r.status === 200 && s.j.ok, s.j);
  s = await B('POST', '/msg/agendar', { conversa: cA.id, texto: 'Lembrete agendado', quando: new DataReal(FIX + 2 * 60000).toISOString(), idLocal: 'agendaexp01' }, 'tk2.atendente');
  chk('agendar continua liberado (sai só depois de abrir)', s.r.status === 200 && s.j.ok, s.j);
  FIX += 3 * 60000;
  await W.processarAgenda_(env, FIX);
  const ag = await DB.prepare("SELECT status, erro FROM msg_agenda WHERE texto LIKE '%Lembrete agendado%'").first();
  chk('agendada de conversa individual espera a abertura', ag && ag.status === 'pendente' && /abertura do atendimento online/.test(ag.erro), ag);

  console.log('--- fila de fechamento ---');
  antes = desde();
  let r1 = await W.processarExpediente_(env, FIX);
  const avisos = wafly.slice(antes);
  chk('cron envia o aviso: A e K (H já foi respondida pelo Admin)', r1.enviados === 2 && avisos.length === 2 && avisos.every((x) => x.message === TEXTO_FECHA) && avisos.some((x) => x.phone === A) && avisos.some((x) => x.phone === K), { r1, avisos });
  chk('não recebem: cortesia, grupo, encerrada, respondida, de ontem e Instagram antigo', ![BC, D, E, F, G].some((f) => paraFone(f).some((x) => x.message === TEXTO_FECHA)));
  chk('aviso automático não tira a conversa de "aguardando"', (await conv(A)).ult_dir === 'entrada');
  r1 = await W.processarExpediente_(env, FIX + 60000);
  chk('a fila não repete', r1.enviados === 0 && r1.vistos === 0, r1);

  console.log('--- cliente escreve com o online fechado ---');
  FIX = L('2026-12-16T19:00:00');
  const N = '5588933100001', U = '5588933100002';
  antes = desde(); await cliente(N, 'Oi, vocês têm o macacão preto?');
  chk('cliente nova recebe o "fora do expediente" (texto existente)', wafly.length === antes + 1 && wafly[antes].phone === N && wafly[antes].message === TEXTO_FORA, wafly.slice(antes));
  await cliente(N, 'Tem no M?');
  chk('"fora do expediente" só 1 vez por turno', paraFone(N).length === 1);
  chk('marca exp_noite = turno', (await conv(N)).exp_noite === turno1);
  antes = desde(); await cliente(A, 'Ah, tá. Mas tem o azul?');
  chk('quem já recebeu o aviso de fechamento não recebe outro aviso', desde() === antes);
  antes = desde(); await cliente(BC, 'ok');
  chk('cortesia com o online fechado: nada é enviado nem marcado', desde() === antes && !(await conv(BC)).exp_noite);
  antes = desde(); await cliente(U, 'É URGENTE, preciso pra amanhã cedo');
  chk('"urgente": confirmação uma vez (sem o fora do expediente junto)', wafly.length === antes + 1 && wafly[antes].message === TEXTO_URG, wafly.slice(antes));
  await cliente(U, 'urgênte!'); await cliente(U, 'oi?');
  chk('confirmação do urgente só 1 vez por turno e sem fora do expediente depois', paraFone(U).length === 1, paraFone(U));
  const cU = await conv(U);
  chk('marca exp_urgente e exp_noite', cU.exp_urgente === turno1 && cU.exp_noite === turno1, cU);

  console.log('--- alertas pelo WhatsApp (gestão) ---');
  DB._db.exec("CREATE TABLE IF NOT EXISTS app_admin_alerta (whats TEXT PRIMARY KEY, nome TEXT NOT NULL DEFAULT '', em TEXT NOT NULL)");
  DB._db.prepare('INSERT OR REPLACE INTO app_admin_alerta (whats, nome, em) VALUES (?,?,?)').run('88999990000', 'Pablo', new DataReal(FIX).toISOString());
  const gest = (await DB.prepare('SELECT whats FROM msg_expediente_gestor ORDER BY whats').all()).results.map((x) => x.whats);
  chk('quem abre/fecha fica registrado pelo uso do app (sem a atendente)', gest.includes('5588900002222') && gest.includes('5588900003333') && !gest.includes('5588900001111'), gest);
  antes = desde();
  let rA = await W.processarExpediente_(env, L('2026-12-17T08:05:00'));
  chk('quinta 8h05: ainda sem alerta', rA.alerta === '' && desde() === antes, rA);
  FIX = L('2026-12-17T08:11:00');
  rA = await W.processarExpediente_(env, FIX);
  const alertas = wafly.slice(antes);
  const ALERTA_ABRE = 'Atendimento online ainda fechado às 8h10. Abra no app quando a equipe estiver pronta (Mensagens → Abrir atendimento online).';
  chk('quinta 8h11 ainda fechado: alerta para encarregadas e Admin total pelo WhatsApp', rA.alerta === 'abre' && alertas.length === 3 && alertas.every((x) => x.message === ALERTA_ABRE) && ['5588900002222', '5588900003333', '5588999990000'].every((f) => alertas.some((x) => x.phone === f)), alertas);
  rA = await W.processarExpediente_(env, FIX + 5 * 60000);
  chk('alerta das 8h10 só 1 vez por dia', rA.alerta === '' && desde() === antes + 3);
  const sis = (await DB.prepare("SELECT tipo, estado, ext_id FROM msg_sistema WHERE tipo='expediente_alerta'").all()).results;
  chk('alertas registrados em msg_sistema (enviados, com id da Wafly)', sis.length === 3 && sis.every((x) => x.estado === 'enviado' && x.ext_id), sis);
  const totalConv = (await DB.prepare('SELECT COUNT(*) n FROM msg_conversa').first()).n;
  let ecoR = await wh('/wh/wafly/1/' + seg, { type: 'ReceivedCallback', messageId: sis[0].ext_id, phone: '5588900002222', fromMe: true, momment: FIX, text: { message: ALERTA_ABRE } });
  ecoR = await wh('/wh/wafly/1/' + seg, { type: 'ReceivedCallback', messageId: 'OUTRO-ID-ECO', phone: '5588900003333', fromMe: true, momment: FIX, text: { message: ALERTA_ABRE } });
  chk('eco das mensagens de sistema não vira conversa nas Mensagens', (await DB.prepare('SELECT COUNT(*) n FROM msg_conversa').first()).n === totalConv && !(await conv('5588900002222')) && !(await conv('5588900003333')), ecoR);

  console.log('--- ordem da fila (derivada no servidor) ---');
  let lista = await B('GET', '/msg/conversas?canal=todos&filtro=sem_resposta', null, 'tk2.atendente');
  const prio = (f) => { const c = lista.j.conversas.find((x) => x.contato === f); return c ? c.exp_prioridade : undefined; };
  chk('urgente = 3, escreveu à noite = 1, o resto = 0', prio(U) === 3 && prio(N) === 1 && prio(A) === 1 && prio(K) === 0, lista.j.conversas.map((c) => [c.contato, c.exp_prioridade]));
  chk('resposta automática (confirmação do urgente) não limpa a marca', prio(U) === 3);

  console.log('--- abrir (quinta 8h) ---');
  FIX = L('2026-12-17T08:00:00');
  await DB.prepare("INSERT INTO msg_expediente_aviso (dia, conversa_id, turno_id, enviado_em) VALUES ('2026-12-16', ?, ?, ?)").bind(cG.id, turno1, new DataReal(L('2026-12-16T18:10:00')).toISOString()).run();   // Instagram avisado, mas cliente escreveu há mais de 23 h
  { const cf = await conv(F), t0 = new DataReal(FIX).toISOString();   // 14/12: F já tem um 🕒 da equipe — o bom dia não cria outro
    await DB.prepare("INSERT INTO msg_acompanhamento(chave,conversa_id,alvo,entrada_ref,quando,autor,whats,auth_ref,texto_lembrete,criado_em,atualizado_em) VALUES('manual-F',?,?,999999,'2027-01-10T13:00:00.000Z','Gerente','','','Lembrete da equipe',?,?)").bind(cf.id, 'c:' + cf.id, t0, t0).run(); }
  s = await B('POST', '/msg/expediente', { acao: 'abrir' }, 'tk2.encarregado');
  chk('abrir: bom dia para avisadas (A, K, mesmo quem escreveu depois) e esperando antes das 5h (F, N, U)', s.j.ok && s.j.retomadas === 5 && s.j.expediente.aberto === true, s.j);
  s = await B('POST', '/msg/expediente', { acao: 'abrir' }, 'tk2.encarregado2');
  chk('abrir de novo: "Já foi aberto por … às 8h00."', s.j.ok && s.j.jaAberto && /^Já foi aberto por .+ às 8h00\.$/.test(s.j.aviso), s.j);
  antes = desde();
  await W.processarExpediente_(env, FIX); await W.processarExpediente_(env, FIX + 60000);
  const ret = wafly.slice(antes), bd = (f) => ret.filter((x) => x.phone === f);
  chk('bom dia sai 1 vez para A, K, F e N com o texto novo', [A, K, F, N].every((f) => bd(f).length === 1 && bd(f)[0].message === TEXTO_ABRE), ret);
  chk('urgente recebe o bom dia do urgente', bd(U).length === 1 && bd(U)[0].message === TEXTO_ABRE_URG, bd(U));
  chk('não recebem: Instagram > 23 h, cortesia, encerrada, respondidas (H, E) e grupo', ret.length === 5 && [G, BC, D, H, E].every((f) => !bd(f).length) && !ret.some((x) => String(x.phone).includes('group')), ret.map((x) => x.phone));
  chk('registro: exp_bomdia_em gravado só em quem recebeu', !!(await conv(K)).exp_bomdia_em && !(await conv(H)).exp_bomdia_em);
  { // 14/12 (Pablo): o 🕒 entra sozinho depois do bom dia
    const acomp = async (f) => (await DB.prepare("SELECT a.* FROM msg_acompanhamento a JOIN msg_conversa c ON c.id=a.conversa_id WHERE c.contato=? ORDER BY a.id").bind(f).all()).results;
    const doisH = new DataReal(FIX + 2 * 3600000).toISOString();
    const ok5 = [];
    for (const f of [A, K, N, U]) { const l = await acomp(f), ag = l[0] && await DB.prepare("SELECT tipo,status,quando,auth_ref FROM msg_agenda WHERE acompanhamento=?").bind(l[0].id).all(); ok5.push(l.length === 1 && l[0].status === 'ativo' && l[0].autor === 'Automático' && l[0].quando === doisH && l[0].auth_ref === '' && ag.results.length === 1 && ag.results[0].tipo === 'lembrete' && ag.results[0].status === 'pendente' && ag.results[0].quando === doisH); }
    chk('bom dia → 🕒 criado sozinho com lembrete em 2 h (automação, sem sessão de pessoa)', ok5.every(Boolean), ok5);
    const lf = await acomp(F);
    chk('conversa que já tinha 🕒 da equipe: não duplica', lf.length === 1 && lf[0].chave === 'manual-F' && lf[0].status === 'ativo', lf);
    chk('quem não recebeu o bom dia não ganha 🕒', !(await acomp(H)).length && !(await acomp(E)).length); }
  { const l = await B('GET', '/msg/conversas?canal=todos', null, 'tk2.atendente'), ck = l.j.conversas.find((x) => x.contato === K);
    chk('depois do bom dia K sai de "Aguardando equipe" (aguarda_resposta 0) mesmo com não lidas', ck && !Number(ck.aguarda_resposta) && Number(ck.nao_lidas) > 0 && ck.exp_prioridade === 0, ck);
    const sr = await B('GET', '/msg/conversas?canal=todos&filtro=sem_resposta', null, 'tk2.atendente');
    chk('filtro "sem resposta" não traz quem recebeu o bom dia', ![A, K, F, N, U].some((f) => sr.j.conversas.some((x) => x.contato === f)), sr.j.conversas.map((x) => x.contato));
    const ct = await B('GET', '/msg/contagem', null, 'tk2.atendente'), naoLidasIndiv = (await DB.prepare("SELECT COUNT(*) n FROM msg_conversa WHERE grupo=0 AND encerrada_em='' AND nao_lidas>0 AND total>0").first()).n;
    const comBomDia = (await DB.prepare("SELECT COUNT(*) n FROM msg_conversa WHERE grupo=0 AND encerrada_em='' AND nao_lidas>0 AND total>0 AND exp_bomdia_em<>'' AND exp_bomdia_em>=ult_entrada_em").first()).n;
    chk('/msg/contagem (número do app) não conta quem recebeu o bom dia', ct.j.ok && comBomDia >= 4 && ct.j.individuais === naoLidasIndiv - comBomDia, { ind: ct.j.individuais, naoLidasIndiv, comBomDia }); }
  console.log('--- cliente responde ao bom dia ---');
  FIX = L('2026-12-17T08:03:00');
  await cliente(K, 'Sim, estou! Quero o vestido'); await cliente(U, 'Estou sim');
  { const st = async (f) => (await DB.prepare("SELECT a.status, (SELECT status FROM msg_agenda WHERE acompanhamento=a.id) AS ag FROM msg_acompanhamento a JOIN msg_conversa c ON c.id=a.conversa_id WHERE c.contato=? AND a.autor='Automático'").bind(f).first());
    const sk = await st(K), su = await st(U), sa = await st(A);
    chk('cliente respondeu ao bom dia → 🕒 cancelado (K e U); quem não respondeu segue (A)', sk.status === 'cancelada' && sk.ag === 'cancelada' && su.status === 'cancelada' && sa.status === 'ativo', { sk, su, sa }); }
  { const l = await B('GET', '/msg/conversas?canal=todos', null, 'tk2.atendente'), ck = l.j.conversas.find((x) => x.contato === K), cu = l.j.conversas.find((x) => x.contato === U), ca = l.j.conversas.find((x) => x.contato === A);
    chk('K respondeu: volta a "Aguardando equipe" com prioridade 2 (Respondeu ao bom dia)', ck && Number(ck.aguarda_resposta) === 1 && ck.exp_prioridade === 2, ck);
    chk('urgente que respondeu continua 3 (no topo)', cu && Number(cu.aguarda_resposta) === 1 && cu.exp_prioridade === 3, cu);
    chk('A (sem resposta ao bom dia) segue fora de "Aguardando equipe"', ca && !Number(ca.aguarda_resposta), ca); }
  { // 14/12/2026: passagem de turno mostra o bom dia da abertura de hoje (5 saíram; K e U responderam; A, F e N ainda não)
    const tu = await B('GET', '/esteira/turno', null, 'tk2.admin'), bdia = tu.j && tu.j.bomDia;
    chk('passagem de turno (Admin total): bom dia de hoje = 5 enviados, 2 responderam, 3 ainda não', bdia && bdia.enviados === 5 && bdia.responderam === 2 && bdia.semResposta === 3 && /^2026-12-17T11:00/.test(bdia.abriuEm), tu.j);
    chk('passagem de turno: só contagens (sem telefone nem texto de conversa)', !/5588922|Quero|bom dia!/i.test(JSON.stringify(tu.j)), tu.j);
    chk('passagem de turno: encarregada e atendente continuam sem acesso (403 no servidor)', (await B('GET', '/esteira/turno', null, 'tk2.encarregado')).r.status === 403 && (await B('GET', '/esteira/turno', null, 'tk2.atendente')).r.status === 403);
    await cliente(K, 'Pode mandar as fotos');   // segunda mensagem da mesma cliente não conta 2 vezes
    const tu2 = await B('GET', '/esteira/turno', null, 'tk2.admin');
    chk('passagem de turno: cliente que escreveu 2 vezes conta 1', tu2.j.bomDia && tu2.j.bomDia.responderam === 2, tu2.j.bomDia); }
  s = await B('POST', '/msg/enviar', { conversa: (await conv(K)).id, texto: 'Que ótimo! Te mando as fotos', idLocal: 'bomdia00001' }, 'tk2.atendente');
  { const l = await B('GET', '/msg/conversas?canal=todos', null, 'tk2.atendente'), ck = l.j.conversas.find((x) => x.contato === K);
    chk('primeira resposta humana limpa o destaque do bom dia', s.j.ok && ck && ck.exp_prioridade === 0 && !Number(ck.aguarda_resposta), ck); }
  s = await B('POST', '/msg/enviar', { conversa: (await conv(N)).id, texto: 'Bom dia! Temos sim', idLocal: 'abre000001' }, 'tk2.atendente');
  chk('aberto: a atendente envia de novo', s.r.status === 200 && s.j.ok, s.j);
  await W.processarAgenda_(env, FIX + 120000);
  chk('agendada que esperava sai depois de abrir', (await DB.prepare("SELECT status FROM msg_agenda WHERE texto LIKE '%Lembrete agendado%'").first()).status === 'enviada');
  lista = await B('GET', '/msg/conversas?canal=todos', null, 'tk2.atendente');
  chk('depois da primeira resposta humana a etiqueta some (N = 0; U segue 3)', prio(N) === 0 && prio(U) === 3, lista.j.conversas.map((c) => [c.contato, c.exp_prioridade]));
  s = await B('POST', '/msg/enviar', { conversa: (await conv(U)).id, texto: 'Bom dia! Já separo para você', idLocal: 'abre000002' }, 'tk2.atendente');
  lista = await B('GET', '/msg/conversas?canal=todos', null, 'tk2.atendente');
  chk('resposta humana à urgente limpa o URGENTE (U = 0)', s.j.ok && prio(U) === 0, lista.j.conversas.map((c) => [c.contato, c.exp_prioridade]));

  console.log('--- loja cheia encerrada ao fechar, sem "Voltamos" ---');
  FIX = L('2026-12-17T09:50:00');
  const P = ['5588944100001', '5588944100002', '5588944100003', '5588944100004', '5588944100005', '5588944100006'];
  for (const f of P) await cliente(f, 'Bom dia, quero ver a blusa');
  FIX = L('2026-12-17T09:55:00');
  s = await B('POST', '/msg/disjuntor', { acao: 'ligar' }, 'tk2.encarregado');
  chk('loja cheia ligada (com aviso na fila)', s.j.ok && s.j.enfileirados >= 6, s.j);
  FIX = L('2026-12-17T10:00:00');
  antes = desde();
  s = await B('POST', '/msg/expediente', { acao: 'fechar' }, 'tk2.encarregado');
  const turno2 = s.j.expediente && s.j.expediente.turnoId;
  chk('fechar com a loja cheia ligada: encerra a loja cheia', s.j.ok && s.j.lojaCheiaEncerrada === true && !(JSON.parse((await DB.prepare("SELECT valor FROM cfg WHERE chave='msg_disjuntor'").first()).valor).ligado), s.j);
  chk('sem "Voltamos": nada na fila de volta e o aviso da loja cheia cancelado', !(await DB.prepare("SELECT 1 FROM msg_auto_envio WHERE tipo='disjuntor_volta'").first()) && !(await DB.prepare("SELECT 1 FROM msg_auto_envio WHERE tipo='disjuntor' AND res='fila'").first()));
  chk('fechar às 10h enfileira as 6 de hoje (não as de ontem)', s.j.enfileirados === 6, s.j);
  await W.processarDisjuntor_(env, FIX);
  r1 = await W.processarExpediente_(env, FIX);
  const sai = wafly.slice(antes);
  chk('5 por minuto; nenhum aviso da loja cheia sai', r1.enviados === 5 && sai.length === 5 && sai.every((x) => x.message === TEXTO_FECHA) && !sai.some((x) => x.message === TEXTO_PAUSA), sai.map((x) => x.message.slice(0, 20)));

  console.log('--- dentro do horário: fechado manda ---');
  FIX = L('2026-12-17T10:01:00');
  const Q = '5588955100001';
  antes = desde(); await cliente(Q, 'Bom dia, tem promoção?');
  chk('quinta 10h com o online fechado: cliente recebe o fora do expediente', wafly.length === antes + 1 && wafly[antes].message === TEXTO_FORA, wafly.slice(antes));

  console.log('--- abrir cancela o que falta; fechar 2x no dia: 1 aviso por conversa ---');
  FIX = L('2026-12-17T10:30:00');
  s = await B('POST', '/msg/expediente', { acao: 'abrir' }, 'tk2.admin');
  chk('abrir às 10h30: retomada para as 5 avisadas que não escreveram', s.j.ok && s.j.retomadas === 5, s.j);
  chk('o 6º aviso que não saiu foi cancelado', (await DB.prepare("SELECT res FROM msg_auto_envio WHERE tipo='expediente_fecha' AND periodo=? AND res='cancelada'").bind(turno2).all()).results.length === 1);
  FIX = L('2026-12-17T11:00:00');
  s = await B('POST', '/msg/expediente', { acao: 'fechar' }, 'tk2.encarregado');
  chk('fechar de novo no mesmo dia: só quem ainda não recebeu o aviso hoje (a 6ª e Q)', s.j.ok && s.j.enfileirados === 2, s.j);
  antes = desde();
  await W.processarExpediente_(env, FIX); await W.processarExpediente_(env, FIX + 60000);
  const sai2 = wafly.slice(antes);
  chk('ninguém recebe o aviso de fechamento 2 vezes no dia; a "volta" pendente é cancelada com o online fechado', sai2.length === 2 && sai2.every((x) => x.message === TEXTO_FECHA) && sai2.some((x) => x.phone === P[5]) && P.slice(0, 5).every((f) => paraFone(f).filter((x) => x.message === TEXTO_FECHA).length === 1) && P.slice(0, 5).every((f) => !paraFone(f).some((x) => x.message === TEXTO_ABRE)), sai2.map((x) => [x.phone, x.message.slice(0, 15)]));

  console.log('--- alerta das 18h10 ---');
  FIX = L('2026-12-17T12:00:00');
  await B('POST', '/msg/expediente', { acao: 'abrir' }, 'tk2.encarregado');
  antes = desde();
  rA = await W.processarExpediente_(env, L('2026-12-17T18:09:00'));
  chk('18h09: sem alerta', rA.alerta === '');
  rA = await W.processarExpediente_(env, L('2026-12-17T18:11:00'));
  const ALERTA_FECHA = 'Atendimento online ainda aberto às 18h10. Lembre de fechar no app (Mensagens → Fechar atendimento online).';
  const al2 = wafly.slice(antes).filter((x) => x.message === ALERTA_FECHA);
  chk('18h11 ainda aberto: alerta pelo WhatsApp 1 para os 3 gestores', rA.alerta === 'fecha' && al2.length === 3, wafly.slice(antes));
  rA = await W.processarExpediente_(env, L('2026-12-17T19:30:00'));
  chk('alerta das 18h10 só 1 vez por dia', rA.alerta === '' && wafly.slice(antes).filter((x) => x.message === ALERTA_FECHA).length === 3);
  rA = await W.processarExpediente_(env, L('2026-12-20T18:15:00'));
  chk('domingo (sem expediente): sem alerta', rA.alerta === '');
  rA = await W.processarExpediente_(env, L('2026-12-21T18:15:00'));
  chk('segunda seguinte: alerta de novo (1 por dia)', rA.alerta === 'fecha');

  console.log('--- registro (Admin total) ---');
  s = await B('GET', '/msg/expediente/historico', null, 'tk2.encarregado');
  chk('histórico só do Admin total', s.r.status === 403);
  s = await B('GET', '/msg/expediente/historico', null, 'tk2.admin');
  const t1 = s.j.turnos && s.j.turnos.find((x) => x.turno_id === turno1);
  chk('turno da quarta: quem fechou/abriu, avisos, urgentes, noite e retomadas', s.j.ok && t1 && t1.fechou_nome && t1.abriu_nome && t1.avisos_fecha === 2 && t1.urgentes === 1 && t1.noite === 3 && t1.retomadas === 5, t1);
  chk('3 turnos registrados', s.j.turnos.length === 3, s.j.turnos.length);

  console.log('--- 19/12: quem fecha edita as duas mensagens (valem só para este fechamento) ---');
  const ultTurno = () => DB.prepare('SELECT turno_id, texto_fecha, texto_fora FROM msg_expediente_turno ORDER BY fechou_em DESC LIMIT 1').first();
  s = await B('POST', '/msg/expediente', { acao: 'fechar', texto: 'Texto da encarregada', textoFora: 'Fechamos hoje mais cedo. Amanhã respondemos!' }, 'tk2.encarregado');
  let tE = await ultTurno();
  chk('encarregada fecha com os dois textos dela gravados no turno', s.j.ok && tE.texto_fecha === 'Texto da encarregada' && tE.texto_fora === 'Fechamos hoje mais cedo. Amanhã respondemos!', tE);
  chk('o texto da encarregada não vira padrão', s.j.expediente.textoFecha === TEXTO_FECHA && s.j.expediente.textoFora === TEXTO_FORA, s.j.expediente);
  { const Z = '5588933100077'; antes = desde(); await cliente(Z, 'Oi, ainda dá pra comprar hoje?');
    chk('quem escreve depois do fechamento recebe a mensagem 2 escolhida por quem fechou', paraFone(Z).length === 1 && paraFone(Z)[0].message === 'Fechamos hoje mais cedo. Amanhã respondemos!', paraFone(Z)); }
  await B('POST', '/msg/expediente', { acao: 'abrir' }, 'tk2.encarregado');
  FIX += 60000;
  s = await B('POST', '/msg/expediente', { acao: 'fechar', texto: '   ', textoFora: '' }, 'tk2.encarregado');
  tE = await ultTurno();
  chk('texto vazio volta ao padrão (nunca sai mensagem em branco)', s.j.ok && tE.texto_fecha === TEXTO_FECHA && tE.texto_fora === TEXTO_FORA, tE);
  await B('POST', '/msg/expediente', { acao: 'abrir' }, 'tk2.encarregado');
  FIX += 60000;
  s = await B('POST', '/msg/expediente', { acao: 'fechar', texto: 'Encerramos por hoje. amanhã falamos!', salvarPadrao: true }, 'tk2.encarregado');
  chk('encarregada não consegue salvar como padrão', s.j.ok && s.j.expediente.textoFecha === TEXTO_FECHA, s.j.expediente);
  await B('POST', '/msg/expediente', { acao: 'abrir' }, 'tk2.encarregado');
  FIX += 60000;
  s = await B('POST', '/msg/expediente', { acao: 'fechar', texto: 'Encerramos por hoje. amanhã falamos!' }, 'tk2.admin');
  chk('Admin total sem marcar "padrão": vale só para o turno', s.j.ok && (await ultTurno()).texto_fecha === 'Encerramos por hoje. amanhã falamos!' && s.j.expediente.textoFecha === TEXTO_FECHA, s.j.expediente);
  await B('POST', '/msg/expediente', { acao: 'abrir' }, 'tk2.admin');
  FIX += 60000;
  s = await B('POST', '/msg/expediente', { acao: 'fechar', texto: 'Encerramos por hoje. amanhã falamos!', textoFora: 'Já fechamos. Amanhã cedo respondemos!', salvarPadrao: true }, 'tk2.admin');
  chk('Admin total com "padrão": os dois textos ficam para os próximos', s.j.ok && s.j.expediente.textoFecha === 'Encerramos por hoje. amanhã falamos!' && s.j.expediente.textoFora === 'Já fechamos. Amanhã cedo respondemos!' && s.j.expediente.podeSalvarPadrao === true, s.j.expediente);

  console.log('--- 13/12: permissão do RH que o catálogo não conhece ---');
  { const s1 = await B('GET', '/msg/expediente', null, 'tk2.rhdisj');
    chk('msg_disjuntor dada no RH vale no servidor (catálogo 4.35 não a devolve)', s1.j.ok && s1.j.expediente.podeAlternar === true, s1.j);
    const s2 = await B('GET', '/msg/expediente', null, 'tk2.atendente');
    chk('sem a permissão no RH, continua sem poder abrir/fechar', s2.j.ok && s2.j.expediente.podeAlternar === false, s2.j); }
  console.log('--- bom dia pela espera: corte das 5h, 72 h, Instagram 23 h ---');
  { // online fechado desde quinta 12h01 (turno sem avisos enviados). Abertura: sábado 19/12 às 8h.
    const Y = (n) => '55889661000' + String(n).padStart(2, '0');
    const iso = (t) => new DataReal(t).toISOString();
    const mover = async (f, t, canal) => { const c = await conv(f); await DB.prepare("UPDATE msg_mensagem SET enviada_em=? WHERE conversa_id=? AND direcao='entrada'").bind(iso(t), c.id).run(); await DB.prepare('UPDATE msg_conversa SET ult_entrada_em=?, ultima_em=?' + (canal ? ", canal='" + canal + "'" : '') + ' WHERE id=?').bind(iso(t), iso(t), c.id).run(); };
    FIX = L('2026-12-18T20:00:00');
    for (const n of [1, 5, 6, 7, 9, 10]) await cliente(Y(n), n === 9 ? 'obrigada' : 'Quero saber do conjunto');
    await cliente('120363888-group', 'Bom dia grupo', { isGroup: true, chatName: 'Grupo Y', senderName: 'Bia', participantPhone: '5588922000099' });
    await DB.prepare('UPDATE msg_conversa SET encerrada_em=? WHERE id=?').bind(iso(FIX), (await conv(Y(5))).id).run();
    await mover(Y(6), L('2026-12-15T20:00:00'));                 // mais de 72 h antes da abertura
    await mover(Y(7), L('2026-12-18T07:00:00'), 'instagram');    // Instagram com a última da cliente há 25 h
    s = await B('POST', '/msg/enviar', { conversa: (await conv(Y(10))).id, texto: 'Oi, aqui é o Pablo', idLocal: 'bdresp00001' }, 'tk2.admin');
    chk('Admin total responde Y10 com o online fechado', s.j.ok, s.j);
    FIX = L('2026-12-19T04:30:00'); await cliente(Y(2), 'Vocês abrem hoje?');
    FIX = L('2026-12-19T05:10:00'); await cliente(Y(3), 'Tem o tamanho G?');
    s = await B('POST', '/msg/iniciar', { canal: 'whatsapp1', destino: Y(4).slice(2), texto: 'Oi, tudo bem?' }, 'tk2.admin');
    const c4 = await conv(Y(4));
    chk('Y4 só tem mensagem da loja (sem entrada)', s.j && s.j.ok && c4 && !c4.ult_entrada_em, { j: s.j, c4 });
    FIX = L('2026-12-19T08:00:00');
    s = await B('POST', '/msg/expediente', { acao: 'abrir' }, 'tk2.encarregado');
    chk('sábado 8h: abre', s.j.ok && s.j.expediente.aberto === true, s.j);
    antes = desde();
    for (let i = 0; i < 8; i++) await W.processarExpediente_(env, FIX + i * 60000);
    const sai = wafly.slice(antes), q = (n) => sai.filter((x) => x.phone === Y(n));
    chk('ontem 20h → recebe bom dia', q(1).length === 1 && q(1)[0].message === TEXTO_ABRE, q(1));
    chk('hoje 4h30 → recebe bom dia', q(2).length === 1 && q(2)[0].message === TEXTO_ABRE, q(2));
    chk('hoje 5h10 → NÃO recebe (fica pendente normal)', q(3).length === 0);
    chk('sem mensagem da cliente → não', q(4).length === 0);
    chk('encerrada → não', q(5).length === 0);
    chk('mais de 72 h → não', q(6).length === 0);
    chk('Instagram com mais de 23 h → não', q(7).length === 0);
    chk('cortesia pura ("obrigada") → não', q(9).length === 0);
    chk('já respondida pela loja → não', q(10).length === 0);
    chk('grupo → não', !sai.some((x) => String(x.phone).includes('group')));
    const l = await B('GET', '/msg/conversas?canal=todos', null, 'tk2.atendente'), c3 = l.j.conversas.find((x) => x.contato === Y(3)), c1 = l.j.conversas.find((x) => x.contato === Y(1));
    chk('5h10 continua em "Aguardando equipe"; quem recebeu o bom dia sai', c3 && Number(c3.aguarda_resposta) === 1 && c1 && !Number(c1.aguarda_resposta), [c1, c3]);
    s = await B('POST', '/msg/expediente', { acao: 'fechar' }, 'tk2.encarregado'); FIX = L('2026-12-19T08:30:00');
    s = await B('POST', '/msg/expediente', { acao: 'abrir' }, 'tk2.encarregado');
    antes = desde(); for (let i = 0; i < 4; i++) await W.processarExpediente_(env, FIX + i * 60000);
    chk('reabrir no mesmo dia: quem já recebeu o bom dia e não respondeu não recebe outro', !wafly.slice(antes).some((x) => x.phone === Y(1) || x.phone === Y(2)), wafly.slice(antes).map((x) => x.phone));
    // 14/12: 🕒 automático do bom dia — lembrete em 2 h úteis e encerramento por falta de resposta 2 h depois.
    const ac = async (f) => DB.prepare("SELECT a.* FROM msg_acompanhamento a JOIN msg_conversa c ON c.id=a.conversa_id WHERE c.contato=? AND a.autor='Automático'").bind(f).first();
    const a1 = await ac(Y(1)), a2 = await ac(Y(2)), reab = (await DB.prepare("SELECT COUNT(*) n FROM msg_acompanhamento a JOIN msg_conversa c ON c.id=a.conversa_id WHERE c.contato IN (?,?)").bind(Y(1), Y(2)).first()).n;
    chk('sábado: 🕒 de 2 h úteis para Y1 e Y2 (reabrir não cria outro)', a1 && a2 && a1.status === 'ativo' && a2.status === 'ativo' && DataReal.parse(a1.quando) - L('2026-12-19T08:00:00') >= 2 * 3600000 && reab === 2, { a1, a2, reab });
    FIX = L('2026-12-19T08:40:00'); await cliente(Y(2), 'Oi, estou aqui sim');
    chk('Y2 respondeu → 🕒 sai', (await ac(Y(2))).status === 'cancelada');
    FIX = DataReal.parse(a1.quando) + 30000; antes = desde();
    for (let i = 0; i < 4; i++) await W.processarAgenda_(env, FIX + i * 1000);
    const lem = paraFone(Y(1)).slice(-1)[0], depois1 = await ac(Y(1));
    chk('sem resposta em 2 h: sai o lembrete da automação', wafly.slice(antes).some((x) => x.phone === Y(1)) && /passando aqui pra saber se já deu certo/.test(lem.message) && depois1.etapa === 'encerrar' && depois1.status === 'ativo', { lem, depois1 });
    chk('quem respondeu não recebe lembrete', !wafly.slice(antes).some((x) => x.phone === Y(2)));
    FIX = DataReal.parse(depois1.quando) + 30000;
    for (let i = 0; i < 4; i++) await W.processarAgenda_(env, FIX + i * 1000);
    const cY1 = await conv(Y(1)), fim1 = await ac(Y(1));
    chk('sem resposta por mais 2 h: conversa encerrada por falta de resposta', !!cY1.encerrada_em && cY1.encerrada_motivo === 'sem_resposta' && fim1.status === 'concluida' && DataReal.parse(depois1.quando) - DataReal.parse(depois1.lembrete_em) >= 2 * 3600000, { c1: [cY1.encerrada_em, cY1.encerrada_motivo], fim1 });
    chk('Y2 (respondeu) continua aberta', !(await conv(Y(2))).encerrada_em); }
  console.log('--- 19/12: boas-vindas do estágio pelo Mensageiro (tela de Currículos) ---');
  { SESS['tk2.rh'] = { permissoes: ['dados_pessoais'], nome: 'Karla RH' }; WHATS['tk2.rh'] = '88900005555';
    const BV = async (corpo) => { const r = await w.fetch(new Request('https://ig.test/cv/boas-vindas', { method: 'POST', headers: { Origin: O, 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo) }), env, {}); return { r, j: await r.json().catch(() => null) }; };
    const DEST = '88921630000';
    let s1 = await BV({ whatsapp: WHATS['tk2.atendente'], sessao: 'tk2.atendente', destino: DEST, nome: 'Ana Alice' });
    chk('sem dados_pessoais: recusado (403), nada sai', s1.r.status === 403 && !paraFone('55' + DEST).length && !paraFone(DEST).length, s1.j);
    s1 = await BV({ whatsapp: '88900005555', sessao: 'sessao-falsa', destino: DEST, nome: 'Ana Alice' });
    chk('sessão inválida: 401', s1.r.status === 401, s1.j);
    s1 = await BV({ whatsapp: WHATS['tk2.rh'], sessao: 'tk2.rh', destino: '123', nome: 'Ana Alice' });
    chk('número inválido: 400 em português', s1.r.status === 400 && /WhatsApp válido/.test(s1.j.erro), s1.j);
    antes = desde();
    s1 = await BV({ whatsapp: WHATS['tk2.rh'], sessao: 'tk2.rh', destino: DEST, nome: 'Ana Alice Lima', texto: 'texto livre ignorado' });
    const saiu = wafly.slice(antes);
    chk('RH com dados_pessoais: sai 1 mensagem pelo WhatsApp 1 com o texto fixo e o primeiro nome', s1.j.ok && saiu.length === 1 && saiu[0].message === W.textoBoasVindasEstagio_('Ana Alice Lima') && saiu[0].message.startsWith('Oi, Ana! Parabéns') && !saiu[0].message.includes('texto livre'), { j: s1.j, saiu });
    const sis = await DB.prepare("SELECT tipo, estado, whats_mascarado FROM msg_sistema WHERE tipo='boas_vindas' ORDER BY id DESC LIMIT 1").first();
    chk('registrada em msg_sistema (aparece em Automáticos, eco não vira conversa)', sis && sis.estado === 'enviado' && sis.whats_mascarado === '(88) 9****-0000', sis);
    const eqf = await DB.prepare("SELECT origem FROM msg_equipe_fone WHERE fim=?").bind(DEST.replace(/\D/g, '').slice(-8)).first();
    chk('20/12: número das boas-vindas entra na lista da equipe (sem resposta automática de cliente)', eqf && eqf.origem === 'boas_vindas', eqf);
    s1 = await BV({ whatsapp: WHATS['tk2.rh'], sessao: 'tk2.rh', destino: DEST, nome: 'Ana Alice' });
    chk('dois toques seguidos: o segundo é recusado (409), sem mensagem repetida', s1.r.status === 409 && wafly.length === antes + 1, s1.j);
    s1 = await BV({ whatsapp: WHATS['tk2.admin'], sessao: 'tk2.admin', destino: '88921631111', nome: '' });
    chk('Admin total também envia; sem nome começa com "Oi!"', s1.j.ok && wafly[wafly.length - 1].message.startsWith('Oi! Parabéns'), s1.j); }
  console.log('--- 20/12: mensagens do sistema com hora marcada ---');
  { await W.processarSisAgenda_(env, FIX);
    await DB.prepare("INSERT INTO msg_sis_agenda (tipo, fone, nome, quando, criado_em) VALUES ('boas_vindas', '88921639999', 'Ana Alice', ?, ?)").bind(new DataReal(FIX + 3600e3).toISOString(), new DataReal(FIX).toISOString()).run();
    await DB.prepare("INSERT INTO msg_sis_agenda (tipo, fone, nome, quando, criado_em) VALUES ('texto_livre', '88921638888', 'X', ?, ?)").bind(new DataReal(FIX).toISOString(), new DataReal(FIX).toISOString()).run();
    let antes = desde(), r = await W.processarSisAgenda_(env, FIX);
    chk('antes da hora não envia; tipo sem texto fixo nunca envia', wafly.length === antes && r.enviadas === 0, r);
    const ruim = await DB.prepare("SELECT estado FROM msg_sis_agenda WHERE tipo='texto_livre'").first();
    chk('tipo desconhecido fica como falhou', ruim && ruim.estado === 'falhou', ruim);
    r = await W.processarSisAgenda_(env, FIX + 3601e3);
    const m = wafly.slice(antes);
    chk('na hora: 1 boas-vindas com texto fixo', r.enviadas === 1 && m.length === 1 && m[0].message === W.textoBoasVindasEstagio_('Ana Alice'), { r, m });
    r = await W.processarSisAgenda_(env, FIX + 7200e3);
    chk('não repete no minuto seguinte', r.vistas === 0 && wafly.length === antes + 1, r);
    const ok1 = await DB.prepare("SELECT estado, enviado_em FROM msg_sis_agenda WHERE tipo='boas_vindas'").first();
    chk('fica marcada como enviada', ok1 && ok1.estado === 'enviada' && ok1.enviado_em, ok1); }
  console.log('--- 20/12: Esqueci a senha — o Mensageiro busca o código no RH ---');
  { const PX = async () => { const r = await w.fetch(new Request('https://ig.test/msg/sistema/puxar', { method: 'POST', headers: { Origin: O, 'Content-Type': 'text/plain;charset=utf-8' }, body: '{}' }), env, {}); return { r, j: await r.json().catch(() => null) }; };
    chk('seções anteriores: só Admin total pareou (encarregada nunca)', rhSis.filter(b => b.action === 'sistema_parear').every(b => b.sessao === 'tk2.admin'), rhSis.map(b => b.sessao));
    await DB.prepare("DELETE FROM cfg WHERE chave='rh_sistema_segredo'").run(); kv.delete('rhpar_tentou'); rhSis.length = 0;   // começa sem pareamento
    rhFila = [{ tipo: 'senha', whats: '88921637777', texto: 'TENKiTER Modas: seu código para trocar a senha é 123456.' }];
    let antes = desde(), x = await PX();
    chk('sem pareamento: não chama o RH e não envia', x.j.ok && x.j.enviadas === 0 && wafly.length === antes && !rhSis.some(b => b.action === 'sistema_puxar'), x.j);
    await B('GET', '/msg/expediente', null, 'tk2.encarregado');
    chk('encarregada abrindo Mensagens não pareia', !rhSis.some(b => b.action === 'sistema_parear'));
    await B('GET', '/msg/expediente', null, 'tk2.admin');
    const par = rhSis.find(b => b.action === 'sistema_parear');
    chk('Admin total abrindo Mensagens pareia uma vez com a sessão dele', par && par.sessao === 'tk2.admin' && (await DB.prepare("SELECT valor FROM cfg WHERE chave='rh_sistema_segredo'").first())?.valor === SEG_RH, par);
    await B('GET', '/msg/expediente', null, 'tk2.admin');
    chk('não pareia de novo', rhSis.filter(b => b.action === 'sistema_parear').length === 1);
    const respPx = await PX(); const m = wafly.slice(antes);
    chk('puxar: busca no RH com assinatura e envia o código pelo WhatsApp 1', respPx.j.ok && respPx.j.enviadas === 1 && m.length === 1 && m[0].message.includes('123456'), { j: respPx.j, m });
    chk('a resposta para a tela não traz código nem número', !JSON.stringify(respPx.j).includes('123456') && !JSON.stringify(respPx.j).includes('7777'), respPx.j);
    const sis = await DB.prepare("SELECT tipo, estado, whats_mascarado FROM msg_sistema WHERE tipo='senha' ORDER BY id DESC LIMIT 1").first();
    chk('registrada em Automáticos com número mascarado', sis && sis.estado === 'enviado' && sis.whats_mascarado === '(88) 9****-7777', sis);
    rhFila = [{ tipo: 'boas_vindas', whats: '88921636666', texto: 'x' }, { tipo: 'senha', whats: '123', texto: 'y' }];
    antes = desde(); x = await PX();
    chk('só tipo senha com número válido sai pela busca', x.j.enviadas === 0 && wafly.length === antes, x.j);
    x = await PX();
    chk('fila vazia: nada sai', x.j.enviadas === 0 && wafly.length === antes, x.j); }
  globalThis.Date = DataReal;
  console.log('\n' + ok + ' ok, ' + falhas.length + ' falha(s)');
  if (falhas.length) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
