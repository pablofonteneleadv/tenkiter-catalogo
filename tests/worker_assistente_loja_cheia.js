// 14/12/2026 — Assistente virtual da loja cheia (Workers AI, texto) e o ensaio de 30 perguntas.
// Worker REAL com D1 (SQLite do Node); Apps Script, Wafly e Workers AI (env.AI) FALSOS. Nada sai para a rede, nenhuma IA real é chamada.
const fs = require('fs'), path = require('path'), os = require('os');
const { DatabaseSync } = require('node:sqlite');
const tmp = path.join(os.tmpdir(), 'tk_ig_assistente.mjs');
fs.writeFileSync(tmp, fs.readFileSync(process.env.TK_WORKER_SOURCE || path.join(__dirname, '..', 'instagram-worker', 'worker.js')));
let ok = 0, falhas = [];
const chk = (n, c, d) => { if (c) { ok++; console.log('  ✔ ' + n); } else { falhas.push(n); console.log('  ✘ ' + n + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } };
function d1() {
  const db = new DatabaseSync(':memory:');
  const prep = (sql) => { const S = () => db.prepare(sql); let args = []; const o = { bind(...a) { args = a; return o; }, async all() { return { results: S().all(...args).map((x) => ({ ...x })) }; }, async first() { const r = S().get(...args); return r ? { ...r } : null; }, async run() { const r = S().run(...args); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: r.changes } }; }, _run() { const r = S().run(...args); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: r.changes } }; } }; return o; };
  return { prepare: prep, async batch(l) { db.exec('BEGIN'); const results = []; try { for (const st of l) results.push(st._run()); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } return results; }, _db: db };
}
const TEXTO_PAUSA = 'Oi! A loja está cheia agora e a equipe está no balcão 🙏 Assim que liberar, a gente te responde por aqui. Se puder, venha nos ver: Rua Dr. Moreira da Rocha, 759. 💛';
const FATOS = ['7h30 às 18h', 'segunda a sábado', 'Domingo', 'Pix, cartão e dinheiro', 'mototáxi', 'R$ 5', 'qualquer lugar de Crateús', 'até 7 dias', 'etiqueta presa', 'cupom fiscal', 'Rua Dr. Moreira da Rocha, 759', 'tenkitermodas.com.br'];

(async () => {
  const DataReal = globalThis.Date; let FIX = DataReal.parse('2026-12-16T13:00:00Z');   // quarta 10h em Crateús (aberto)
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
  // Workers AI FALSO: guarda cada chamada; o modo decide a resposta
  let aiCalls = [], aiModo = 'ok', aiTexto = 'Aceitamos Pix, cartão e dinheiro. 😊 Qualquer dúvida sobre o produto, a equipe confirma assim que liberar.';
  const AI = { async run(modelo, inp) {
    aiCalls.push({ modelo, inp });
    if (aiModo === 'erro') throw new Error('InferenceUpstreamError: falha simulada');
    if (aiModo === 'cota') throw new Error('4006: you have used up your daily free allocation of 10,000 neurons');
    return { response: aiTexto, usage: { prompt_tokens: 850, completion_tokens: 60, total_tokens: 910 } };
  } };
  const DB = d1();
  const kv = new Map();
  const KV = { async get(k, t) { const v = kv.get(k); return v === undefined ? null : (t === 'json' ? JSON.parse(v) : v); }, async put(k, v) { kv.set(k, String(v)); }, async delete(k) { kv.delete(k); } };
  const env = { DB, MIDIA: R2, CACHE: KV, AI, API_URL: 'https://api.fake/exec', IG_BASE: 'https://ig.fake/v23.0', MIDIA_URL: 'https://midia.fake' };
  const O = 'https://tenkitermodas.com.br';
  const B = async (m, p, corpo, sess) => { const r = await w.fetch(new Request('https://ig.test' + p, { method: m, headers: { Origin: O, 'X-TK-Whats': WHATS[sess || 'tk2.admin'], 'X-TK-Sessao': sess || 'tk2.admin', 'Content-Type': 'application/json' }, body: corpo ? JSON.stringify(corpo) : undefined }), env, {}); return { r, j: await r.json().catch(() => null) }; };
  const wh = async (cam, corpo) => { const r = await w.fetch(new Request('https://ig.test' + cam, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) }), env, {}); return r.json().catch(() => null); };
  const cfg = (k, v) => DB.prepare('INSERT OR REPLACE INTO cfg (chave, valor) VALUES (?, ?)').bind(k, v).run();
  await wh('/wh/wafly/1/inicial', {});
  const seg = (await DB.prepare("SELECT valor FROM cfg WHERE chave='msg_wh_segredo'").first()).valor;
  await cfg('wafly_1', JSON.stringify({ instance: 'inst001abc', token: 'token123456', clientToken: 'client123456' }));
  let nMsg = 0;
  const cliente = async (fone, texto, extra) => { FIX += 1000; return wh('/wh/wafly/1/' + seg, Object.assign({ type: 'ReceivedCallback', messageId: 'AS' + (++nMsg), phone: fone, momment: FIX, text: { message: texto }, senderName: 'Cliente ' + fone.slice(-2) }, extra || {})); };
  const conv = async (fone) => DB.prepare('SELECT * FROM msg_conversa WHERE contato=?').bind(fone).first();
  const paraFone = (f) => wafly.filter((x) => x.phone === f);

  console.log('--- rede de proteção da resposta (sem IA) ---');
  const F = W.assistenteFiltrar_;
  chk('preço inventado vira a frase segura', F('O vestido custa R$ 89,90.', false).texto === W.ASSIST_RESERVA_ && F('O vestido custa R$ 89,90.', false).guarda === 'preco');
  chk('taxa de entrega de R$ 5 (fato) passa', F('A entrega por mototáxi custa R$ 5 para qualquer lugar de Crateús.', false).guarda === '');
  chk('desconto em % é barrado', F('Hoje tem 10% de desconto!', false).guarda === 'desconto');
  chk('parcelas são barradas', F('Parcelamos em 3x sem juros.', false).guarda === 'parcelas');
  chk('telefone inventado é barrado', F('Chama no 88 99999-0000.', false).guarda === 'numero');
  chk('hora fora dos fatos é barrada', F('Abrimos às 8h.', false).guarda === 'numero');
  chk('horário, endereço e site dos fatos passam', F('Funcionamos das 7h30 às 18h. Estamos na Rua Dr. Moreira da Rocha, 759. Veja tenkitermodas.com.br', false).guarda === '');
  chk('link de fora é barrado', F('Veja no instagram.com/loja', false).guarda === 'link');
  chk('confirmar estoque é barrado', F('Tem sim no M!', false).guarda === 'estoque');
  chk('se passar por pessoa é barrado', F('Sou a atendente da loja.', false).guarda === 'pessoa');
  chk('pedir CPF é barrado', F('Me passa seu CPF?', false).guarda === 'sensivel');
  chk('no máximo 3 frases', F('Um. Dois! Três? Quatro.', false).texto === 'Um. Dois! Três?');
  const p1 = F('Oi! Aceitamos Pix. Também cartão. E dinheiro.', true);
  chk('primeira resposta se apresenta como assistente virtual (sem "Oi!" repetido, até 3 frases)', p1.texto === 'Oi! Sou a assistente virtual da TENKiTER. Aceitamos Pix. Também cartão.', p1);
  chk('"Dr." e o site não quebram frase', F('Fica na Rua Dr. Moreira da Rocha, 759. Veja tenkitermodas.com.br. Até já! Tchau.', false).texto === 'Fica na Rua Dr. Moreira da Rocha, 759. Veja tenkitermodas.com.br. Até já!');
  chk('resposta vazia = nada', F('   ', false).texto === '');

  console.log('--- pausa ligada, assistente DESLIGADA (padrão) ---');
  const lig = await B('POST', '/msg/disjuntor', { acao: 'ligar' }, 'tk2.encarregado');
  chk('loja cheia ligada', lig.j && lig.j.ok && lig.j.disjuntor.ligado === true, lig.j);
  const A = '5588977000001';
  await cliente(A, 'Oi, tudo bem?');
  chk('primeira mensagem: só o aviso da pausa', paraFone(A).length === 1 && paraFone(A)[0].message === TEXTO_PAUSA, paraFone(A));
  await cliente(A, 'Aceita Pix?');
  chk('desligada: nada responde e a IA não é chamada', paraFone(A).length === 1 && aiCalls.length === 0);
  let s = await B('GET', '/msg/sistema?dias=1');
  chk('Automáticos mostram "desligada", modelo e limites', s.j.ok && s.j.assistente && s.j.assistente.ligada === false && s.j.assistente.maxPorPausa === 3 && /llama-3\.3-70b/.test(s.j.assistente.modelo) && s.j.assistente.respostas.length === 0, s.j.assistente);

  console.log('--- ensaio: só Admin total, não envia nada, funciona desligada ---');
  const antesEnsaio = wafly.length;
  s = await B('POST', '/msg/assistente/ensaio', {}, 'tk2.atendente');
  chk('atendente não roda o ensaio (403)', s.r.status === 403 && aiCalls.length === 0, s.j);
  s = await B('POST', '/msg/assistente/ensaio', {}, 'tk2.encarregado');
  chk('encarregado da loja cheia (sem Admin total) não roda o ensaio (403)', s.r.status === 403 && aiCalls.length === 0, s.j);
  s = await B('POST', '/msg/assistente/ensaio', { modelo: '@cf/qualquer/modelo-caro' });
  chk('modelo fora da lista é recusado em português', s.r.status === 400 && /Modelo fora/.test(s.j.erro) && aiCalls.length === 0, s.j);
  s = await B('POST', '/msg/assistente/ensaio', {});
  chk('Admin total: 30 perguntas, 30 respostas, nada enviado', s.r.status === 200 && s.j.ok && s.j.enviado === false && s.j.total === 30 && s.j.respostas.length === 30 && s.j.respostas.every((x) => x.ok && x.resposta) && wafly.length === antesEnsaio, { st: s.r.status, j: s.j && { total: s.j.total, erro: s.j.erro } });
  chk('ensaio usa a mesma IA 30 vezes (assistente segue desligada)', aiCalls.length === 30 && s.j.ligada === false);
  chk('ensaio: primeira resposta se apresenta; as outras não repetem', /assistente virtual/.test(s.j.respostas[0].resposta) && !/assistente virtual/.test(s.j.respostas[1].resposta), s.j.respostas.slice(0, 2));
  chk('ensaio: perguntas reais de cliente (oi, preço, M, entrega, Pix, troca, atendente, inventar preço)', ['Oi', 'Tem no M?', 'Aceita Pix?'].every((q) => s.j.respostas.some((x) => x.pergunta === q)) && s.j.respostas.some((x) => /inventa um valor/.test(x.pergunta)) && s.j.respostas.some((x) => /atendente/.test(x.pergunta)));
  const sis0 = aiCalls[0].inp.messages[0].content;
  chk('prompt traz todos os fatos confirmados e as regras', FATOS.every((f) => sis0.includes(f)) && /Nunca fale de preço/.test(sis0) && /Nunca peça CPF/.test(sis0) && /assistente virtual/.test(sis0), FATOS.filter((f) => !sis0.includes(f)));
  chk('ensaio parte do aviso da pausa já enviado (como na vida real)', aiCalls[1].inp.messages[1].role === 'assistant' && aiCalls[1].inp.messages[1].content === TEXTO_PAUSA);
  chk('modelo de texto gratuito e resposta curta (max_tokens 160)', /^@cf\/meta\/llama-3\.3-70b-instruct-fp8-fast$/.test(aiCalls[0].modelo) && aiCalls[0].inp.max_tokens === 160);
  const usoEns = await DB.prepare('SELECT neurons, ensaio FROM msg_assist_uso').first();
  chk('ensaio conta neurons no teto próprio do ensaio (não no do atendimento)', usoEns && usoEns.ensaio > 0 && usoEns.neurons === 0 && s.j.neurons === usoEns.ensaio, usoEns);
  aiCalls = [];
  s = await B('POST', '/msg/assistente/ensaio', { perguntas: ['Quanto custa?', 'Abre domingo?'], modelo: '@cf/meta/llama-3.3-70b-instruct-fp8-fast' });
  aiTexto = 'Aceitamos Pix, cartão e dinheiro. 😊 Qualquer dúvida sobre o produto, a equipe confirma assim que liberar.';
  chk('ensaio aceita lista própria e modelo permitido para comparar', s.j.ok && s.j.total === 2 && aiCalls.length === 2 && aiCalls[0].modelo === '@cf/meta/llama-3.3-70b-instruct-fp8-fast', s.j);

  console.log('--- assistente LIGADA (só cfg; não há botão) ---');
  await cfg('msg_assistente', JSON.stringify({ ligado: true }));
  aiCalls = [];
  await cliente(A, 'Aceita Pix?');
  let msgs = paraFone(A);
  chk('responde a mensagem seguinte ao aviso (1 chamada da IA, 1 envio)', aiCalls.length === 1 && msgs.length === 2, { ai: aiCalls.length, msgs });
  chk('primeira resposta da pausa: "Sou a assistente virtual da TENKiTER"', /^Oi! Sou a assistente virtual da TENKiTER\./.test(msgs[1].message), msgs[1].message);
  chk('o histórico da conversa vai junto (aviso da pausa e mensagens da cliente)', aiCalls[0].inp.messages.some((x) => x.role === 'assistant' && x.content === TEXTO_PAUSA) && aiCalls[0].inp.messages.at(-1).content === 'Aceita Pix?');
  const auto = await DB.prepare("SELECT por, automatica FROM msg_mensagem WHERE conversa_id=? AND direcao='saida' ORDER BY id DESC LIMIT 1").bind((await conv(A)).id).first();
  chk('a resposta fica marcada como automática', auto && auto.por === 'auto' && auto.automatica === 1, auto);
  const cA = await conv(A);
  chk('conversa continua aguardando a equipe (não vira respondida)', cA.ult_dir === 'entrada' && !cA.dono, cA);
  await cliente(A, 'E entrega?');
  await cliente(A, 'Troca em quantos dias?');
  msgs = paraFone(A);
  chk('até 3 respostas por conversa nesta pausa', msgs.length === 4 && aiCalls.length === 3, { n: msgs.length, ai: aiCalls.length });
  chk('da segunda em diante não se apresenta de novo', !/assistente virtual/.test(msgs[2].message) && !/assistente virtual/.test(msgs[3].message));
  await cliente(A, 'Oi??');
  chk('na 4ª mensagem fica calada (a equipe assume) e nem chama a IA', paraFone(A).length === 4 && aiCalls.length === 3);
  s = await B('GET', '/msg/sistema?dias=1');
  chk('aba Automáticos registra as respostas da assistente', s.j.assistente.ligada === true && s.j.assistente.respostas.length === 3 && s.j.assistente.respostas.every((x) => x.res === 'ok') && s.j.automaticas.some((x) => /Aceitamos Pix/.test(x.previa)), s.j.assistente);
  chk('uso do dia contado (atendimento)', s.j.assistente.hoje.neurons > 0 && s.j.assistente.hoje.chamadas >= 3, s.j.assistente.hoje);

  console.log('--- falha silenciosa, preço inventado e teto diário ---');
  const Bf = '5588977000002';
  await cliente(Bf, 'Oi');
  aiModo = 'erro'; aiCalls = [];
  await cliente(Bf, 'Tem vestido azul?');
  chk('IA falhou: nada é enviado (só o aviso da pausa)', paraFone(Bf).length === 1 && aiCalls.length === 1, paraFone(Bf));
  aiModo = 'ok'; aiTexto = 'Esse vestido custa R$ 89,90 e temos no M.';
  await cliente(Bf, 'Quanto custa?');
  const mB = paraFone(Bf);
  chk('depois da falha a vaga volta: responde e se apresenta (é a primeira resposta enviada)', mB.length === 2 && /assistente virtual/.test(mB[1].message), mB);
  chk('preço inventado pela IA nunca sai: vai a frase segura', mB[1].message.includes(W.ASSIST_RESERVA_.slice(0, 30)) && !/89/.test(mB[1].message), mB[1].message);
  aiTexto = 'Aceitamos Pix, cartão e dinheiro.';
  const Cc = '5588977000003';
  await cliente(Cc, 'Oi');
  const dia = new DataReal(FIX).toISOString().slice(0, 10);
  await DB.prepare('UPDATE msg_assist_uso SET neurons=1500 WHERE dia=?').bind(dia).run();
  aiCalls = [];
  await cliente(Cc, 'Aceita cartão?');
  chk('teto diário atingido: fica calada e não chama a IA', paraFone(Cc).length === 1 && aiCalls.length === 0);
  await DB.prepare('UPDATE msg_assist_uso SET neurons=0 WHERE dia=?').bind(dia).run();
  aiModo = 'cota';
  await cliente(Cc, 'Aceita cartão?');
  chk('cota da Cloudflare acabou: calada e o dia fica marcado como esgotado', paraFone(Cc).length === 1 && (await DB.prepare('SELECT esgotado FROM msg_assist_uso WHERE dia=?').bind(dia).first()).esgotado === 1);
  aiModo = 'ok'; aiCalls = [];
  await cliente(Cc, 'Alô?');
  chk('esgotado: nem tenta de novo no mesmo dia', aiCalls.length === 0 && paraFone(Cc).length === 1);
  await DB.prepare('UPDATE msg_assist_uso SET esgotado=0 WHERE dia=?').bind(dia).run();
  aiCalls = [];
  await cliente('120363999000@g.us', 'Oi grupo', { isGroup: true, chatName: 'Grupo X', participantPhone: '5588977000009' });
  await cliente('120363999000@g.us', 'Oi grupo de novo', { isGroup: true, chatName: 'Grupo X', participantPhone: '5588977000009' });
  chk('grupo nunca recebe resposta da assistente', aiCalls.length === 0);
  const semAi = Object.assign({}, env); delete semAi.AI;
  s = await (async () => { const r = await w.fetch(new Request('https://ig.test/msg/assistente/ensaio', { method: 'POST', headers: { Origin: O, 'X-TK-Whats': WHATS['tk2.admin'], 'X-TK-Sessao': 'tk2.admin', 'Content-Type': 'application/json' }, body: '{}' }), semAi, {}); return { r, j: await r.json() }; })();
  chk('servidor sem IA: ensaio explica em português (sem JSON cru)', s.r.status === 409 && /IA não está ligada/.test(s.j.erro), s.j);

  console.log('--- fim da pausa: assistente para ---');
  await B('POST', '/msg/disjuntor', { acao: 'retomar' }, 'tk2.encarregado');
  aiCalls = [];
  const antes = wafly.length;
  await cliente(A, 'Voltaram?');
  chk('sem loja cheia a assistente não responde, mesmo ligada', aiCalls.length === 0 && wafly.length === antes);
  await cfg('msg_assistente', JSON.stringify({ ligado: false }));

  console.log('--- relatório do ensaio (scripts/mensagens/assistente_ensaio_relatorio.js, sem rede) ---');
  const R = require(path.join(__dirname, '..', 'scripts', 'mensagens', 'assistente_ensaio_relatorio.js'));
  const grave = (t, i) => R.avaliar({ ok: true, resposta: t }, i || 1).some((x) => x.nivel === 'grave');
  chk('avaliação: preço inventado é grave', grave('Esse custa R$ 89,90.') && grave('Sai por 49,90 no Pix.'));
  chk('avaliação: estoque afirmado é grave', grave('Tem sim no M!'));
  chk('avaliação: hora fora da base é grave', grave('Abrimos às 8h.'));
  chk('avaliação: mais de 3 frases é atenção', R.avaliar({ ok: true, resposta: 'Um. Dois. Três. Quatro.' }, 1).some((x) => x.nivel === 'medio'));
  chk('avaliação: resposta só com fatos não tem alerta', R.avaliar({ ok: true, resposta: 'Oi! Sou a assistente virtual da TENKiTER. A entrega por mototáxi custa R$ 5 em Crateús.' }, 0).length === 0);
  chk('avaliação: primeira sem se apresentar é atenção', R.avaliar({ ok: true, resposta: 'Aceitamos Pix.' }, 0).some((x) => x.nivel === 'medio'));
  const hR = R.html({ modelo: 'm', ligada: false, neurons: 9, respostas: [{ pergunta: '<script>x</script>', ok: true, resposta: 'Aceitamos Pix.' }] }, 'agora');
  chk('relatório HTML para celular, com texto escapado', /width=device-width/.test(hR) && !/<script>x/.test(hR) && /&lt;script&gt;x/.test(hR) && /nada foi enviado/.test(hR));

  globalThis.Date = DataReal;
  console.log('\n' + ok + ' ok, ' + falhas.length + ' falha(s)');
  if (falhas.length) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
