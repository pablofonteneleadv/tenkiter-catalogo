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
const TEXTO_ABRE = 'Bom dia! Já estamos à disposição 😊 Podemos continuar seu atendimento?';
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
  let wafly = [];
  globalThis.fetch = async (u, init) => {
    u = String(u);
    if (u.startsWith('https://wafly.com.br')) { const b = JSON.parse(init.body); wafly.push(b); return new Response(JSON.stringify({ messageId: 'WAMID' + wafly.length + '-' + Math.random().toString(36).slice(2, 8) }), { status: 200 }); }
    if (u.startsWith('https://api.fake')) { const b = JSON.parse(init.body || '{}'); const s = SESS[b.sessao]; if (s) return new Response(JSON.stringify({ ok: true, usuario: Object.assign({ whatsapp: WHATS[b.sessao] }, s) })); return new Response(JSON.stringify({ ok: false })); }
    if (u.startsWith('https://rh.fake')) { const b = JSON.parse(init.body || '{}'); const s = SESS[b.sessao]; if (!s) return new Response(JSON.stringify({ ok: false })); const perms = b.sessao === 'tk2.rhdisj' ? s.permissoes.concat(['msg_disjuntor']) : s.permissoes; return new Response(JSON.stringify({ ok: true, usuario: Object.assign({ whatsapp: WHATS[b.sessao] }, s, { permissoes: perms, acessosConfiguraveis: true }) })); }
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
  await cfg('msg_expediente_ativo', '1');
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
  chk('encarregada vê o texto padrão e a prévia (A, H e K: 3 clientes)', s.j.expediente.podeAlternar === true && s.j.expediente.textoFecha === TEXTO_FECHA && s.j.expediente.previaFechar === 3 && s.j.expediente.textoEditavel === false, s.j.expediente);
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
  let rA = await W.processarExpediente_(env, L('2026-12-17T07:40:00'));
  chk('quinta 7h40: ainda sem alerta', rA.alerta === '' && desde() === antes, rA);
  FIX = L('2026-12-17T07:46:00');
  rA = await W.processarExpediente_(env, FIX);
  const alertas = wafly.slice(antes);
  const ALERTA_ABRE = 'Atendimento online ainda fechado às 7h45. Abra no app quando a equipe estiver pronta (Mensagens → Abrir atendimento online).';
  chk('quinta 7h46 ainda fechado: alerta para encarregadas e Admin total pelo WhatsApp', rA.alerta === 'abre' && alertas.length === 3 && alertas.every((x) => x.message === ALERTA_ABRE) && ['5588900002222', '5588900003333', '5588999990000'].every((f) => alertas.some((x) => x.phone === f)), alertas);
  rA = await W.processarExpediente_(env, FIX + 5 * 60000);
  chk('alerta das 7h45 só 1 vez por dia', rA.alerta === '' && desde() === antes + 3);
  const sis = (await DB.prepare("SELECT tipo, estado, ext_id FROM msg_sistema WHERE tipo='expediente_alerta'").all()).results;
  chk('alertas registrados em msg_sistema (enviados, com id da Wafly)', sis.length === 3 && sis.every((x) => x.estado === 'enviado' && x.ext_id), sis);
  const totalConv = (await DB.prepare('SELECT COUNT(*) n FROM msg_conversa').first()).n;
  let ecoR = await wh('/wh/wafly/1/' + seg, { type: 'ReceivedCallback', messageId: sis[0].ext_id, phone: '5588900002222', fromMe: true, momment: FIX, text: { message: ALERTA_ABRE } });
  ecoR = await wh('/wh/wafly/1/' + seg, { type: 'ReceivedCallback', messageId: 'OUTRO-ID-ECO', phone: '5588900003333', fromMe: true, momment: FIX, text: { message: ALERTA_ABRE } });
  chk('eco das mensagens de sistema não vira conversa nas Mensagens', (await DB.prepare('SELECT COUNT(*) n FROM msg_conversa').first()).n === totalConv && !(await conv('5588900002222')) && !(await conv('5588900003333')), ecoR);

  console.log('--- ordem da fila (derivada no servidor) ---');
  let lista = await B('GET', '/msg/conversas?canal=todos&filtro=sem_resposta', null, 'tk2.atendente');
  const prio = (f) => { const c = lista.j.conversas.find((x) => x.contato === f); return c ? c.exp_prioridade : undefined; };
  chk('urgente = 2, escreveu à noite = 1, o resto = 0', prio(U) === 2 && prio(N) === 1 && prio(A) === 1 && prio(K) === 0, lista.j.conversas.map((c) => [c.contato, c.exp_prioridade]));
  chk('resposta automática (confirmação do urgente) não limpa a marca', prio(U) === 2);

  console.log('--- abrir (quinta 8h) ---');
  FIX = L('2026-12-17T08:00:00');
  await DB.prepare("INSERT INTO msg_expediente_aviso (dia, conversa_id, turno_id, enviado_em) VALUES ('2026-12-16', ?, ?, ?)").bind(cG.id, turno1, new DataReal(L('2026-12-16T18:10:00')).toISOString()).run();   // Instagram avisado, mas cliente escreveu há mais de 23 h
  s = await B('POST', '/msg/expediente', { acao: 'abrir' }, 'tk2.encarregado');
  chk('abrir: retomada só para quem recebeu o aviso e não escreveu depois (K)', s.j.ok && s.j.retomadas === 1 && s.j.expediente.aberto === true, s.j);
  s = await B('POST', '/msg/expediente', { acao: 'abrir' }, 'tk2.encarregado2');
  chk('abrir de novo: "Já foi aberto por … às 8h00."', s.j.ok && s.j.jaAberto && /^Já foi aberto por .+ às 8h00\.$/.test(s.j.aviso), s.j);
  antes = desde();
  await W.processarExpediente_(env, FIX); await W.processarExpediente_(env, FIX + 60000);
  const ret = wafly.slice(antes);
  chk('"Bom dia!" sai 1 vez, só para K (A escreveu depois; Instagram > 23 h não)', ret.length === 1 && ret[0].phone === K && ret[0].message === TEXTO_ABRE, ret);
  s = await B('POST', '/msg/enviar', { conversa: (await conv(N)).id, texto: 'Bom dia! Temos sim', idLocal: 'abre000001' }, 'tk2.atendente');
  chk('aberto: a atendente envia de novo', s.r.status === 200 && s.j.ok, s.j);
  await W.processarAgenda_(env, FIX + 120000);
  chk('agendada que esperava sai depois de abrir', (await DB.prepare("SELECT status FROM msg_agenda WHERE texto LIKE '%Lembrete agendado%'").first()).status === 'enviada');
  lista = await B('GET', '/msg/conversas?canal=todos', null, 'tk2.atendente');
  chk('depois da primeira resposta humana a etiqueta some (N = 0; U segue 2)', prio(N) === 0 && prio(U) === 2, lista.j.conversas.map((c) => [c.contato, c.exp_prioridade]));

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
  chk('turno da quarta: quem fechou/abriu, avisos, urgentes, noite e retomadas', s.j.ok && t1 && t1.fechou_nome && t1.abriu_nome && t1.avisos_fecha === 2 && t1.urgentes === 1 && t1.noite === 3 && t1.retomadas === 1, t1);
  chk('3 turnos registrados', s.j.turnos.length === 3, s.j.turnos.length);

  console.log('--- texto editável só pelo Admin total ---');
  s = await B('POST', '/msg/expediente', { acao: 'fechar', texto: 'Texto da encarregada' }, 'tk2.encarregado');
  chk('encarregada fecha, mas o texto dela é ignorado', s.j.ok && (await DB.prepare('SELECT texto_fecha FROM msg_expediente_turno ORDER BY fechou_em DESC LIMIT 1').first()).texto_fecha === TEXTO_FECHA);
  await B('POST', '/msg/expediente', { acao: 'abrir' }, 'tk2.encarregado');
  FIX += 60000;
  s = await B('POST', '/msg/expediente', { acao: 'fechar', texto: 'Encerramos por hoje. amanhã falamos!' }, 'tk2.admin');
  chk('Admin total edita o texto (fica salvo para os próximos)', s.j.ok && (await DB.prepare('SELECT texto_fecha FROM msg_expediente_turno ORDER BY fechou_em DESC LIMIT 1').first()).texto_fecha === 'Encerramos por hoje. amanhã falamos!' && s.j.expediente.textoFecha === 'Encerramos por hoje. amanhã falamos!', s.j.expediente);

  console.log('--- 13/12: permissão do RH que o catálogo não conhece ---');
  { const s1 = await B('GET', '/msg/expediente', null, 'tk2.rhdisj');
    chk('msg_disjuntor dada no RH vale no servidor (catálogo 4.35 não a devolve)', s1.j.ok && s1.j.expediente.podeAlternar === true, s1.j);
    const s2 = await B('GET', '/msg/expediente', null, 'tk2.atendente');
    chk('sem a permissão no RH, continua sem poder abrir/fechar', s2.j.ok && s2.j.expediente.podeAlternar === false, s2.j); }
  globalThis.Date = DataReal;
  console.log('\n' + ok + ' ok, ' + falhas.length + ' falha(s)');
  if (falhas.length) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
