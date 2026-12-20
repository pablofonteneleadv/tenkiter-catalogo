// 10/12/2026 (T9) — "Loja cheia": disjuntor do atendimento online + "fora do horário" padrão (8.4).
// Worker REAL com D1 (SQLite do Node); Apps Script e Wafly FALSOS. Nada sai para a rede, nenhuma IA é chamada.
const fs = require('fs'), path = require('path'), os = require('os');
const { DatabaseSync } = require('node:sqlite');
const tmp = path.join(os.tmpdir(), 'tk_ig_loja_cheia.mjs');
fs.writeFileSync(tmp, fs.readFileSync(process.env.TK_WORKER_SOURCE || path.join(__dirname, '..', 'instagram-worker', 'worker.js')));
let ok = 0, falhas = [];
const chk = (n, c, d) => { if (c) { ok++; console.log('  ✔ ' + n); } else { falhas.push(n); console.log('  ✘ ' + n + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } };
function d1() {
  const db = new DatabaseSync(':memory:');
  const prep = (sql) => { const S = () => db.prepare(sql); let args = []; const o = { bind(...a) { args = a; return o; }, async all() { return { results: S().all(...args).map((x) => ({ ...x })) }; }, async first() { const r = S().get(...args); return r ? { ...r } : null; }, async run() { const r = S().run(...args); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: r.changes } }; }, _run() { const r = S().run(...args); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: r.changes } }; } }; return o; };
  return { prepare: prep, async batch(l) { db.exec('BEGIN'); const results = []; try { for (const st of l) results.push(st._run()); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } return results; }, _db: db };
}
const TEXTO_PAUSA = 'Oi! A loja está cheia agora e a equipe está no balcão 🙏 Assim que liberar, a gente te responde por aqui. Se puder, venha nos ver: Rua Dr. Moreira da Rocha, 759. 💛';
const TEXTO_FORA = 'Oi! Nosso atendimento funciona das 7h30 às 18h. Amanhã lhe responderemos!\n\nEnquanto isso, veja as novidades pelo nosso site: tenkitermodas.com.br';
const ERRO_423 = 'Atendimento online pausado pelo encarregado. Volte quando ele liberar.';

(async () => {
  // relógio controlado: Date.now e new Date() andam juntos
  const DataReal = globalThis.Date; let FIX = DataReal.parse('2026-12-08T22:30:00Z');   // terça 19h30 em Crateús (fechado)
  globalThis.Date = class extends DataReal { constructor(...a) { super(...(a.length ? a : [FIX])); } static now() { return FIX; } };
  const W = await import(require('url').pathToFileURL(tmp).href), w = W.default;
  const cacheMem = new Map();
  globalThis.caches = { default: { async match(r) { const v = cacheMem.get(r.url); return v ? new Response(v) : undefined; }, async put(r, x) { cacheMem.set(r.url, await x.text()); }, async delete(r) { cacheMem.delete(r.url || String(r)); } } };
  const objs = new Map();
  const meta = new Map(), r2meta = new Map(), tempDatas = new Map(); let seqR2 = 0;
  const R2 = {   // mesmo R2 falso de tests/worker_mensagens_conversa.js (etag e onlyIf: a entrada durável trava por etag)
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
  let wafly = [];
  globalThis.fetch = async (u, init) => {
    u = String(u);
    if (u.startsWith('https://wafly.com.br')) { const b = JSON.parse(init.body); wafly.push(b); return new Response(JSON.stringify({ messageId: 'WAMID' + wafly.length + '-' + Math.random().toString(36).slice(2, 8) }), { status: 200 }); }
    if (u.startsWith('https://api.fake')) { const b = JSON.parse(init.body || '{}'); const s = SESS[b.sessao]; if (s) return new Response(JSON.stringify({ ok: true, usuario: Object.assign({ whatsapp: WHATS[b.sessao] }, s) })); return new Response(JSON.stringify({ ok: false })); }
    if (u.startsWith('https://onesignal.com') || u.startsWith('https://api.onesignal.com')) throw new Error('push real proibido no teste');
    throw new Error('fetch inesperado: ' + u);
  };
  const DB = d1();
  const kv = new Map();
  const KV = { async get(k, t) { const v = kv.get(k); return v === undefined ? null : (t === 'json' ? JSON.parse(v) : v); }, async put(k, v) { kv.set(k, String(v)); }, async delete(k) { kv.delete(k); } };
  const env = { DB, MIDIA: R2, CACHE: KV, API_URL: 'https://api.fake/exec', IG_BASE: 'https://ig.fake/v23.0', MIDIA_URL: 'https://midia.fake' };
  const O = 'https://tenkitermodas.com.br';
  const B = async (m, p, corpo, sess) => { const r = await w.fetch(new Request('https://ig.test' + p, { method: m, headers: { Origin: O, 'X-TK-Whats': WHATS[sess || 'tk2.admin'], 'X-TK-Sessao': sess || 'tk2.admin', 'Content-Type': 'application/json' }, body: corpo ? JSON.stringify(corpo) : undefined }), env, {}); return { r, j: await r.json().catch(() => null) }; };
  const wh = async (cam, corpo) => { const r = await w.fetch(new Request('https://ig.test' + cam, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) }), env, {}); return r.json().catch(() => null); };
  const cfg = (k, v) => DB.prepare('INSERT OR REPLACE INTO cfg (chave, valor) VALUES (?, ?)').bind(k, v).run();
  await wh('/wh/wafly/1/inicial', {});
  const seg = (await DB.prepare("SELECT valor FROM cfg WHERE chave='msg_wh_segredo'").first()).valor;
  await cfg('wafly_1', JSON.stringify({ instance: 'inst001abc', token: 'token123456', clientToken: 'client123456' }));
  let nMsg = 0;
  const cliente = async (fone, texto, extra) => { const rr = await wh('/wh/wafly/1/' + seg, Object.assign({ type: 'ReceivedCallback', messageId: 'LC' + (++nMsg), phone: fone, momment: FIX, text: { message: texto }, senderName: 'Cliente ' + fone.slice(-2) }, extra || {})); if (process.env.TK_DEBUG) console.log('wh', fone, JSON.stringify(rr)); return rr; };
  const conv = async (fone) => DB.prepare('SELECT * FROM msg_conversa WHERE contato=?').bind(fone).first();
  const paraFone = (f) => wafly.filter((x) => x.phone === f);

  console.log('--- 8.4 fora do horário: padrão ligado, texto confirmado, uma vez por noite ---');
  let a = await B('GET', '/msg/auto');
  chk('padrão: "fora do horário" ligado com o texto confirmado', a.j.ok && a.j.auto.foraHorario.ligado === true && a.j.auto.foraHorario.texto === TEXTO_FORA, a.j.auto && a.j.auto.foraHorario);
  chk('padrão: expediente 7h30–18h de segunda a sábado, domingo fechado', JSON.stringify(a.j.auto.expediente.semana) === JSON.stringify({ 0: [], 1: [[450, 1080]], 2: [[450, 1080]], 3: [[450, 1080]], 4: [[450, 1080]], 5: [[450, 1080]], 6: [[450, 1080]] }), a.j.auto.expediente);
  chk('padrão: boas-vindas continuam desligadas', a.j.auto.boasVindas.ligado === false);
  await cliente('5588911000100', 'Oi, ainda tá aberto?');
  chk('fora do horário: sai com o texto exato', paraFone('5588911000100').length === 1 && paraFone('5588911000100')[0].message === TEXTO_FORA, wafly);
  { const q = W.quandoAbreTexto_;   // 12/12: "Amanhã cedo" só quando a loja abre amanhã
    chk('fora do horário: amanhã mantém o texto', q(TEXTO_FORA, 'amanhã às 7h30') === TEXTO_FORA);
    chk('fora do horário: sábado à noite vira "Na segunda cedo"', q(TEXTO_FORA, 'segunda às 7h30').includes('Na segunda lhe responderemos!') && !q(TEXTO_FORA, 'segunda às 7h30').includes('Amanhã'));
    chk('fora do horário: madrugada vira "Hoje às 7h30"', q(TEXTO_FORA, 'hoje às 7h30').includes('Hoje às 7h30 lhe responderemos!'));
    chk('fora do horário: feriado longo vira "No dia 26/12 cedo"', q(TEXTO_FORA, 'dia 26/12 às 7h30').includes('No dia 26/12 lhe responderemos!'));
    chk('fora do horário: texto próprio sem "Amanhã cedo" não muda', q('Volto já', 'segunda às 7h30') === 'Volto já'); }
  FIX += 2 * 3600000; await cliente('5588911000100', 'Alô?');                              // 21h30
  FIX = DataReal.parse('2026-12-09T09:00:00Z'); await cliente('5588911000100', 'Bom dia?');   // quarta 6h (mesma noite)
  chk('fora do horário: uma vez por conversa por noite', paraFone('5588911000100').length === 1, paraFone('5588911000100').length);
  const cFora = await conv('5588911000100');
  chk('fora do horário: conversa não fica marcada como respondida (continua aguardando a equipe)', cFora.ult_dir === 'entrada' && cFora.nao_lidas === 3 && !cFora.dono, cFora);
  const espera = await B('GET', '/msg/conversas?canal=todos&filtro=sem_resposta');
  chk('fora do horário: pela manhã aparece em "falta responder"', espera.j.ok && espera.j.conversas.some((c) => c.id === cFora.id), espera.j);
  FIX = DataReal.parse('2026-12-09T22:00:00Z'); await cliente('5588911000100', 'Oi de novo');     // quarta 19h: outra noite
  chk('fora do horário: na noite seguinte sai de novo (uma por noite)', paraFone('5588911000100').length === 2);
  FIX = DataReal.parse('2026-12-12T19:00:00Z'); await cliente('5588911000101', 'Sábado 16h, aberto?');   // sábado 16h: aberto até 18h
  chk('sábado às 16h a loja está aberta: nada de "fora do horário"', paraFone('5588911000101').length === 0);
  { // 20/12 (Pablo): funcionária não recebe resposta automática de cliente
    FIX = DataReal.parse('2026-12-09T22:30:00Z');   // quarta 19h30 (fechado)
    await DB.prepare("CREATE TABLE IF NOT EXISTS app_pin (whats TEXT PRIMARY KEY, sal TEXT NOT NULL, hash TEXT NOT NULL, iter INTEGER NOT NULL, em TEXT NOT NULL, erros INTEGER NOT NULL DEFAULT 0)").run();
    await DB.prepare("INSERT INTO app_pin (whats,sal,hash,iter,em) VALUES ('88977001234','s','h',1,'x')").run();
    await cliente('558877001234', 'Sim consigo');   // mesmo número sem o 9 e com 55
    chk('equipe (PIN do app, número sem o 9): nada de "fora do horário"', paraFone('558877001234').length === 0, paraFone('558877001234'));
    await DB.prepare("CREATE TABLE IF NOT EXISTS msg_equipe_fone (fim TEXT PRIMARY KEY, origem TEXT NOT NULL DEFAULT '', em TEXT NOT NULL)").run();
    await DB.prepare("INSERT INTO msg_equipe_fone (fim,origem,em) VALUES ('94919194','boas_vindas','x')").run();
    await cliente('5588994919194', 'Oi, li a mensagem');
    chk('estagiária que recebeu as boas-vindas: nada de "fora do horário"', paraFone('5588994919194').length === 0);
    await cliente('5588977009999', 'Oi, cliente nova');
    chk('cliente comum continua recebendo "fora do horário"', paraFone('5588977009999').length === 1);
    chk('contatoEhEquipe_: conversa de cliente devolve falso', (await W.contatoEhEquipe_(env, (await conv('5588977009999')).id)) === false);
  }
  await cfg('msg_auto', JSON.stringify({ boasVindas: { ligado: false, texto: 'x' }, foraHorario: { ligado: false, texto: 'Texto do gestor' } }));
  a = await B('GET', '/msg/auto');
  chk('não sobrescreve o que o gestor salvou', a.j.auto.foraHorario.ligado === false && a.j.auto.foraHorario.texto === 'Texto do gestor', a.j.auto.foraHorario);
  await cfg('msg_auto', JSON.stringify({ boasVindas: { ligado: true }, foraHorario: { ligado: true } }));   // boas-vindas ligadas: não podem sair durante a pausa

  console.log('--- conversas aguardando (quarta 10h) ---');
  FIX = DataReal.parse('2026-12-16T13:00:00Z');   // quarta 10h
  const AG = ['5588922000001', '5588922000002', '5588922000003', '5588922000004', '5588922000005', '5588922000006', '5588922000007'];
  for (const f of AG) await cliente(f, 'Quero ver o vestido');
  await cliente('5588922000010', 'Conversa antiga');
  await cliente('5588922000011', 'Já encerrada');
  await cliente('5588922000012', 'Já respondida');
  await cliente('120363999000@g.us', 'Oi grupo', { isGroup: true, chatName: 'Grupo X', participantPhone: '5588922000013' });
  const cAntiga = await conv('5588922000010'), cEnc = await conv('5588922000011'), cResp = await conv('5588922000012');
  await DB.prepare('UPDATE msg_conversa SET ult_entrada_em=? WHERE id=?').bind(new DataReal(FIX - 25 * 3600000).toISOString(), cAntiga.id).run();
  await DB.prepare('UPDATE msg_conversa SET encerrada_em=? WHERE id=?').bind(new DataReal(FIX).toISOString(), cEnc.id).run();
  // 14/12 (caso real, Lucia): escreveu ontem 18h05 (menos de 24 h) e hoje só recebeu o bom dia automático — não pode receber o aviso da loja cheia
  await cliente('5588922000020', 'Ontem à noite'); await cliente('5588922000021', 'Madrugada');
  const cOntem = await conv('5588922000020'), cBd = await conv('5588922000021');
  await DB.prepare('UPDATE msg_conversa SET ult_entrada_em=? WHERE id=?').bind(new DataReal(DataReal.parse('2026-12-15T21:05:00Z')).toISOString(), cOntem.id).run();
  try { await DB.prepare("ALTER TABLE msg_conversa ADD COLUMN exp_bomdia_em TEXT NOT NULL DEFAULT ''").run(); } catch (e) {}
  await DB.prepare('UPDATE msg_conversa SET ult_entrada_em=?, exp_bomdia_em=? WHERE id=?').bind(new DataReal(DataReal.parse('2026-12-16T09:30:00Z')).toISOString(), new DataReal(DataReal.parse('2026-12-16T10:45:00Z')).toISOString(), cBd.id).run();
  const env0 = await B('POST', '/msg/enviar', { conversa: cResp.id, texto: 'Já te respondo!', idLocal: 'resp0000001' }, 'tk2.atendente');
  chk('antes da pausa a atendente envia normalmente', env0.r.status === 200 && env0.j.ok, env0.j);
  const ag = await B('POST', '/msg/agendar', { conversa: cResp.id, texto: 'Lembrete agendado', quando: new DataReal(FIX + 2 * 60000).toISOString(), idLocal: 'agenda000001' }, 'tk2.atendente');
  chk('antes da pausa a atendente agenda normalmente', ag.r.status === 200 && ag.j.ok, ag.j);
  const enviadosAntes = wafly.length;

  console.log('--- quem pode ligar ---');
  let s = await B('GET', '/msg/disjuntor', null, 'tk2.atendente');
  chk('todos do Mensageiro leem o estado (desligado, sem poder alternar)', s.r.status === 200 && s.j.disjuntor.ligado === false && s.j.disjuntor.podeAlternar === false && !('textoPadrao' in s.j.disjuntor), s.j);
  s = await B('POST', '/msg/disjuntor', { acao: 'ligar' }, 'tk2.atendente');
  chk('atendente sem msg_disjuntor não liga (403 conferido no servidor)', s.r.status === 403 && /encarregado/.test(s.j.erro), s.j);
  s = await B('GET', '/msg/disjuntor', null, 'tk2.encarregado');
  chk('encarregado com msg_disjuntor pode alternar e recebe o texto padrão', s.j.disjuntor.podeAlternar === true && s.j.disjuntor.textoPadrao === TEXTO_PAUSA, s.j);
  s = await B('GET', '/msg/disjuntor', null, 'tk2.admin');
  chk('Admin total também pode alternar', s.j.disjuntor.podeAlternar === true);
  s = await B('POST', '/msg/disjuntor', { acao: 'qualquer' }, 'tk2.encarregado');
  chk('ação inválida é recusada em português', s.r.status === 400 && /pausar ou retomar/.test(s.j.erro), s.j);

  console.log('--- ligar ---');
  const lig = await B('POST', '/msg/disjuntor', { acao: 'ligar' }, 'tk2.encarregado');
  chk('ligar: ok, 7 conversas individuais aguardando na fila (sem grupo, encerrada, antiga nem respondida)', lig.r.status === 200 && lig.j.ok && lig.j.enfileirados === 7 && lig.j.disjuntor.ligado === true && lig.j.disjuntor.naFila === 7, lig.j);
  chk('ligar: nada sai na hora (fila escalonada)', wafly.length === enviadosAntes);
  const estado = JSON.parse((await DB.prepare("SELECT valor FROM cfg WHERE chave='msg_disjuntor'").first()).valor);
  chk('cfg msg_disjuntor = {ligado, por, nome, desde, pausaId}', estado.ligado === true && estado.por && estado.nome && estado.desde && estado.pausaId, estado);
  const lig2 = await B('POST', '/msg/disjuntor', { acao: 'ligar' }, 'tk2.admin');
  chk('ligar de novo não cria outra pausa', lig2.j.ok && lig2.j.jaLigado === true && (await DB.prepare('SELECT COUNT(*) n FROM msg_pausa').first()).n === 1, lig2.j);
  s = await B('GET', '/msg/disjuntor', null, 'tk2.atendente');
  chk('atendente vê que está pausado, desde quando e por quem', s.j.disjuntor.ligado === true && s.j.disjuntor.nome && s.j.disjuntor.desde === estado.desde && !('naFila' in s.j.disjuntor), s.j);
  const nov = await B('GET', '/msg/novidades?desde=' + encodeURIComponent(new DataReal(FIX - 60000).toISOString()), null, 'tk2.atendente');
  chk('novidades trazem o estado da pausa para a tela ao vivo', nov.j.ok && nov.j.disjuntor && nov.j.disjuntor.ligado === true, nov.j && nov.j.disjuntor);

  console.log('--- ligado: servidor recusa envios da equipe ---');
  const c1 = await conv(AG[0]);
  let e = await B('POST', '/msg/enviar', { conversa: c1.id, texto: 'Oi!', idLocal: 'pausa000001' }, 'tk2.atendente');
  chk('enviar: HTTP 423 com a frase da pausa', e.r.status === 423 && e.j.erro === ERRO_423 && e.j.pausado === true, { st: e.r.status, j: e.j });
  e = await B('POST', '/msg/enviar', { conversa: c1.id, texto: 'Oi!', idLocal: 'pausa000002' }, 'tk2.admin');
  chk('enviar: nem o Admin total envia durante a pausa', e.r.status === 423);
  e = await B('POST', '/msg/agendar', { conversa: c1.id, texto: 'Depois', quando: new DataReal(FIX + 3600000).toISOString(), idLocal: 'pausa000003' }, 'tk2.atendente');
  chk('agendar: HTTP 423', e.r.status === 423 && e.j.erro === ERRO_423);
  e = await B('POST', '/msg/iniciar', { canal: 'whatsapp1', destino: '88977776666', texto: 'Oi' }, 'tk2.atendente');
  chk('iniciar: HTTP 423', e.r.status === 423 && e.j.erro === ERRO_423);
  chk('nenhum envio da equipe saiu', wafly.length === enviadosAntes);
  FIX += 3 * 60000;
  await W.processarAgenda_(env, FIX);
  const agRow = await DB.prepare("SELECT status FROM msg_agenda WHERE texto LIKE '%Lembrete agendado%'").first();
  chk('agendada antes da pausa espera o fim da pausa (continua pendente)', agRow && agRow.status === 'pendente' && wafly.length === enviadosAntes, agRow);

  console.log('--- fila escalonada: um aviso por conversa ---');
  let r1 = await W.processarDisjuntor_(env, FIX);
  chk('cron: no máximo 5 por minuto', r1.enviados === 5 && wafly.length === enviadosAntes + 5, r1);
  FIX += 60000; let r2 = await W.processarDisjuntor_(env, FIX);
  chk('cron seguinte: as 2 restantes', r2.enviados === 2 && wafly.length === enviadosAntes + 7, r2);
  FIX += 60000; await W.processarDisjuntor_(env, FIX);
  const avisos = wafly.slice(enviadosAntes);
  chk('cada conversa aguardando recebeu exatamente 1 aviso com o texto padrão', AG.every((f) => avisos.filter((x) => x.phone === f).length === 1) && avisos.every((x) => x.message === TEXTO_PAUSA), avisos.map((x) => x.phone));
  chk('14/12: quem escreveu ontem ou só recebeu o bom dia não recebe o aviso da loja cheia', !paraFone('5588922000020').concat(paraFone('5588922000021')).some((x) => /loja está cheia/.test(x.message)), [paraFone('5588922000020'), paraFone('5588922000021')]);
  chk('grupo, encerrada, antiga e respondida não receberam aviso', !avisos.some((x) => ['5588922000010', '5588922000011', '5588922000012'].includes(x.phone) || /@g\.us|group/.test(x.phone)));
  const c1b = await conv(AG[0]);
  chk('aviso automático não marca a conversa como respondida', c1b.ult_dir === 'entrada' && !c1b.dono, c1b);

  console.log('--- durante a pausa: novos e quem já foi avisado ---');
  let antes = wafly.length;
  await cliente(AG[0], 'Ainda tem o vestido?');
  chk('quem já foi avisado não recebe de novo', wafly.length === antes);
  chk('assistente desligada (padrão) não é chamada', !(await DB.prepare("SELECT 1 FROM cfg WHERE chave='msg_assistente_ult'").first()));
  await cliente('5588933000001', 'Oi, cheguei agora');
  const novos = wafly.slice(antes);
  chk('cliente novo recebe o aviso da pausa uma vez (e não as boas-vindas)', novos.length === 1 && novos[0].message === TEXTO_PAUSA && novos[0].phone === '5588933000001', novos);
  FIX += 60000; await cliente('5588933000001', 'Tem tamanho M?');
  chk('cliente novo não recebe o aviso duas vezes', wafly.length === antes + 1);
  await cfg('msg_assistente', JSON.stringify({ ligado: true }));
  await cliente('5588933000001', 'E a cor azul?');
  const ult = await DB.prepare("SELECT valor FROM cfg WHERE chave='msg_assistente_ult'").first();
  chk('com msg_assistente ligada, a mensagem seguinte vai para o gancho da assistente', ult && JSON.parse(ult.valor).conversa === (await conv('5588933000001')).id && wafly.length === antes + 1, ult);
  await cfg('msg_assistente', JSON.stringify({ ligado: false }));
  antes = wafly.length;
  await cliente('120363999000@g.us', 'Grupo de novo', { isGroup: true, chatName: 'Grupo X', participantPhone: '5588922000013' });
  chk('grupo não recebe aviso durante a pausa', wafly.length === antes);
  const lista = await B('GET', '/msg/conversas?canal=todos', null, 'tk2.atendente');
  const marcadas = lista.j.conversas.filter((c) => c.assistente === 1).map((c) => c.contato);
  chk('lista marca "Atendido pela assistente" em quem foi avisado ou escreveu', AG.every((f) => marcadas.includes(f)) && marcadas.includes('5588933000001') && !marcadas.includes('5588922000012'), marcadas);
  const conv1 = await B('GET', '/msg/mensagens?conversa=' + c1.id, null, 'tk2.atendente');
  chk('conversa aberta também traz a marca', conv1.j.ok && conv1.j.conversa.assistente === 1);

  console.log('--- aviso das 3 h e das 18 h ---');
  const pausa = await DB.prepare('SELECT * FROM msg_pausa').first();
  let rA = await W.processarDisjuntor_(env, FIX + 60000);
  chk('antes de 3 h: sem alerta', rA.alerta === '' && !(await DB.prepare('SELECT alerta_3h FROM msg_pausa').first()).alerta_3h);
  const t3h = DataReal.parse(pausa.inicio) + 3 * 3600000 + 60000;
  FIX = t3h; rA = await W.processarDisjuntor_(env, t3h);
  chk('passou de 3 h: alerta registrado (push reaproveitado, sem push real no teste)', rA.alerta === 'alerta_3h' && (await DB.prepare('SELECT alerta_3h FROM msg_pausa').first()).alerta_3h !== '', rA);
  rA = await W.processarDisjuntor_(env, t3h + 60000);
  chk('alerta das 3 h só uma vez', rA.alerta === '');
  s = await B('GET', '/msg/disjuntor', null, 'tk2.encarregado');
  chk('faixa: estado avisa o responsável que passou de 3 h', s.j.disjuntor.alerta === '3h', s.j.disjuntor);
  FIX = DataReal.parse('2026-12-16T21:01:00Z');   // 18h01 em Crateús
  rA = await W.processarDisjuntor_(env, FIX);
  chk('chegou às 18h: alerta registrado uma vez', rA.alerta === 'alerta_18h' && (await DB.prepare('SELECT alerta_18h FROM msg_pausa').first()).alerta_18h !== '', rA);
  s = await B('GET', '/msg/disjuntor', null, 'tk2.encarregado');
  chk('faixa: estado avisa que já são 18h', s.j.disjuntor.alerta === '18h');
  FIX = DataReal.parse('2026-12-16T20:00:00Z');   // volta às 17h para retomar com a loja aberta

  console.log('--- retomar com aviso ---');
  s = await B('POST', '/msg/disjuntor', { acao: 'retomar', aviso: true }, 'tk2.atendente');
  chk('atendente sem permissão não retoma', s.r.status === 403);
  antes = wafly.length;
  const ret = await B('POST', '/msg/disjuntor', { acao: 'retomar', aviso: true, texto: 'Voltamos! Agora é com a gente 😊' }, 'tk2.encarregado');
  chk('retomar com aviso: 8 conversas (7 avisadas + 1 nova), sem grupo', ret.j.ok && ret.j.avisos === 8 && ret.j.disjuntor.ligado === false, ret.j);
  await W.processarDisjuntor_(env, FIX); await W.processarDisjuntor_(env, FIX + 60000); await W.processarDisjuntor_(env, FIX + 120000);
  const voltas = wafly.slice(antes);
  chk('"voltamos" sai escalonado, uma vez por conversa, com o texto escolhido', voltas.length === 8 && new Set(voltas.map((x) => x.phone)).size === 8 && voltas.every((x) => x.message === 'Voltamos! Agora é com a gente 😊'), voltas.map((x) => x.phone));
  chk('"voltamos" não vai para quem não foi avisado nem escreveu', !voltas.some((x) => ['5588922000010', '5588922000012', '5588911000100'].includes(x.phone)));
  e = await B('POST', '/msg/enviar', { conversa: c1.id, texto: 'Oi, voltei!', idLocal: 'volta000001' }, 'tk2.atendente');
  chk('depois de retomar, a equipe envia de novo', e.r.status === 200 && e.j.ok, e.j);
  await W.processarAgenda_(env, FIX + 180000);
  chk('agendada que esperava a pausa sai depois de retomar', (await DB.prepare("SELECT status FROM msg_agenda WHERE texto LIKE '%Lembrete agendado%'").first()).status === 'enviada');
  const ret2 = await B('POST', '/msg/disjuntor', { acao: 'retomar' }, 'tk2.encarregado');
  chk('retomar de novo é inofensivo', ret2.j.ok && ret2.j.jaRetomado === true);
  const lista2 = await B('GET', '/msg/conversas?canal=todos', null, 'tk2.atendente');
  const m2 = lista2.j.conversas.filter((c) => c.assistente === 1).map((c) => c.contato);
  chk('depois de retomar: a marca fica até a equipe responder', !m2.includes(AG[0]) && m2.includes(AG[1]), m2);

  console.log('--- registro da pausa ---');
  s = await B('GET', '/msg/pausas', null, 'tk2.encarregado');
  chk('histórico das pausas é só do Admin total', s.r.status === 403);
  s = await B('GET', '/msg/pausas', null, 'tk2.admin');
  const p1 = s.j.pausas && s.j.pausas[0];
  chk('registro: início, fim, quem, avisados e quantos voltaram a falar', s.j.ok && p1 && p1.inicio && p1.fim && p1.nome && p1.avisados === 8 && p1.voltaram === 2 && p1.escreveram === 2, p1);

  console.log('--- retomar sem aviso ---');
  antes = wafly.length;
  await cliente('5588944000001', 'Oi, outra cliente');   // aguardando (17h, loja aberta; boas-vindas saem)
  antes = wafly.length;
  const lig3 = await B('POST', '/msg/disjuntor', { acao: 'ligar', texto: 'Loja lotada! Já já respondemos.' }, 'tk2.admin');
  chk('segunda pausa com texto editado no momento de ligar', lig3.j.ok && lig3.j.enfileirados >= 1, lig3.j);
  await W.processarDisjuntor_(env, FIX + 240000);
  const avisoEditado = wafly.slice(antes);
  chk('aviso da pausa usa o texto editado', avisoEditado.length >= 1 && avisoEditado.every((x) => x.message === 'Loja lotada! Já já respondemos.'), avisoEditado);
  const lig4 = await B('POST', '/msg/disjuntor', { acao: 'retomar' }, 'tk2.admin');
  antes = wafly.length;
  await W.processarDisjuntor_(env, FIX + 300000); await W.processarDisjuntor_(env, FIX + 360000);
  chk('retomar sem aviso: nada sai', lig4.j.ok && lig4.j.avisos === 0 && wafly.length === antes, lig4.j);
  await cliente('5588955000001', 'Oi');
  const bv = wafly.slice(antes);
  chk('depois da pausa as boas-vindas voltam a funcionar', bv.length === 1 && bv[0].message !== TEXTO_PAUSA, bv);
  // pausa desligada antes da fila andar: os avisos que faltavam são cancelados
  for (const f of ['5588966000001', '5588966000002']) await cliente(f, 'Oi, quero ver');
  antes = wafly.length;
  await B('POST', '/msg/disjuntor', { acao: 'ligar' }, 'tk2.admin');
  await B('POST', '/msg/disjuntor', { acao: 'retomar' }, 'tk2.admin');
  await W.processarDisjuntor_(env, FIX + 420000);
  chk('pausa desligada antes da fila: avisos que não saíram não saem mais', wafly.length === antes);

  globalThis.Date = DataReal;
  console.log('\n' + ok + ' ok, ' + falhas.length + ' falha(s)');
  if (falhas.length) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
