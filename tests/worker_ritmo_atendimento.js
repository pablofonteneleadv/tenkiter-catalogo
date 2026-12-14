/* 10/12/2026 — Ritmo do atendimento: presença por minuto, placar do período (espera, p90, rajada, buraco, fila por hora),
   permissões do placar e aviso de cliente esperando (10/20 min, expediente, destinatários, sem repetir).
   D1 SQLite real (node:sqlite); OneSignal e Apps Script SIMULADOS: nada sai para serviço real. */
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), os = require('os');
const { DatabaseSync } = require('node:sqlite');
const sqlite = new DatabaseSync(':memory:');
const DB = { prepare(sql) { let args = []; const st = { bind(...x) { args = x; return st; }, async first() { return sqlite.prepare(sql).get(...args) || null; }, async all() { return { results: sqlite.prepare(sql).all(...args) }; }, async run() { return st._run(); }, _run() { const r = sqlite.prepare(sql).run(...args); return { meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; } }; return st; }, async batch(xs) { sqlite.exec('BEGIN'); try { const r = xs.map(x => x._run()); sqlite.exec('COMMIT'); return r; } catch (e) { sqlite.exec('ROLLBACK'); throw e; } } };
let ok = 0; const chk = (nome, cond, info) => { assert(cond, nome + (info !== undefined ? ' — ' + JSON.stringify(info).slice(0, 400) : '')); ok++; console.log('  ✔ ' + nome); };

(async () => {
  const tmp = path.join(os.tmpdir(), 'tk-ritmo-teste.mjs');
  fs.writeFileSync(tmp, fs.readFileSync(path.join(__dirname, '../instagram-worker/worker.js')));
  const W = await import(require('node:url').pathToFileURL(tmp).href);
  const cache = new Map(), kv = new Map();
  global.caches = { default: { async match(r) { return cache.has(r.url) ? Response.json(cache.get(r.url)) : undefined; }, async put(r, v) { cache.set(r.url, await v.json()); } } };
  // Contas simuladas: Admin total (Pablo), atendente com Mensageiro (Hellen), atendente da escala (Joana).
  const ADMIN = '5588999999999', HELLEN = '5588988887777', JOANA = '5588977776666';
  const permsDe = { [ADMIN]: ['gerir_acessos'], [HELLEN]: ['msg_acessar', 'msg_responder'], [JOANA]: ['msg_acessar', 'msg_responder'] };
  const nomeDe = { [ADMIN]: 'Pablo', [HELLEN]: 'Hellen', [JOANA]: 'Joana' };
  const pushes = [], zaps = [];
  global.fetch = async (u, opt) => {
    u = String(u);
    if (u === 'https://backend.test') { const b = JSON.parse(opt.body); const w = String(b.whatsapp || ''); return Response.json(permsDe[w] ? { ok: true, usuario: { nome: nomeDe[w], permissoes: permsDe[w] } } : { ok: false }); }
    if (u === 'https://api.onesignal.com/notifications') { pushes.push(JSON.parse(opt.body)); return Response.json({ id: 'simulado-' + pushes.length }); }
    if (u.startsWith('https://wafly.com.br')) { const b = JSON.parse(opt.body); zaps.push(b); return Response.json({ messageId: 'WAMESP' + zaps.length }); }   // 14/12: Wafly SIMULADA
    throw new Error('Serviço não simulado: ' + u);
  };
  const CACHE = { async get(k, t) { const v = kv.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, async put(k, v) { kv.set(k, String(v)); }, async delete(k) { kv.delete(k); } };
  const env = { DB, CACHE, MIDIA: require('./helpers/r2_condicional')(), API_URL: 'https://backend.test', MIDIA_URL: 'https://midia.test' };
  const chamar = async (quem, rota, metodo = 'GET', corpo) => { const r = await W.default.fetch(new Request('https://worker.test' + rota, { method: metodo, headers: { 'X-TK-Whats': quem, 'X-TK-Sessao': 'tk3.' + quem }, body: corpo ? JSON.stringify(corpo) : undefined }), env, {}); return { status: r.status, j: await r.json() }; };
  const RealDate = Date; let now = Date.parse('2026-12-09T15:00:00Z');   // quarta-feira, 12h em Fortaleza
  global.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } };
  const iso = (local) => new RealDate(Date.parse('2026-12-09T' + local + ':00-03:00')).toISOString();
  await chamar(ADMIN, '/msg/config');

  console.log('8.1 Presença por minuto');
  const presenca = (quem, ativo) => chamar(quem, '/msg/presenca-min', 'POST', { ativo });
  now = Date.parse('2026-12-09T13:05:10Z');
  chk('sinal aceito', (await presenca(HELLEN, false)).j.ok === true);
  now += 20000; await presenca(HELLEN, true); now += 10000; await presenca(HELLEN, false);
  let linhas = sqlite.prepare('SELECT * FROM msg_presenca_min WHERE usuario=?').all('558888887777');
  chk('mesmo minuto vira 1 linha (idempotente)', linhas.length === 1, linhas);
  chk('ativo fica no maior valor do minuto', linhas[0].ativo === 1 && linhas[0].minuto === '2026-12-09T13:05:00.000Z', linhas[0]);
  now = Date.parse('2026-12-09T13:06:01Z'); await presenca(HELLEN, false); now = Date.parse('2026-12-09T13:07:01Z'); await presenca(HELLEN, true);
  chk('cada minuto é uma linha', sqlite.prepare('SELECT COUNT(*) n FROM msg_presenca_min WHERE usuario=?').get('558888887777').n === 3);
  cache.clear(); kv.clear(); try { sqlite.prepare('DELETE FROM sessao_cache').run(); } catch (e) { /* sem cache de sessão */ }
  const semAcesso = await W.default.fetch(new Request('https://worker.test/msg/presenca-min', { method: 'POST', headers: { 'X-TK-Whats': '5588911112222', 'X-TK-Sessao': 'tk3.x' }, body: '{"ativo":true}' }), env, {});
  chk('sem acesso ao Mensageiro não grava', [401, 403].includes(semAcesso.status) && sqlite.prepare("SELECT COUNT(*) n FROM msg_presenca_min WHERE usuario LIKE '%1112222'").get().n === 0, semAcesso.status);
  sqlite.prepare("INSERT INTO msg_presenca_min(usuario,nome,minuto,ativo) VALUES('velho','V',?,1),('recente','R',?,1)").run(new RealDate(now - 91 * 86400000).toISOString(), new RealDate(now - 89 * 86400000).toISOString());
  await W.limparRitmo_(env, now);
  chk('limpeza tira só o que passou de 90 dias', !sqlite.prepare("SELECT 1 FROM msg_presenca_min WHERE usuario='velho'").get() && !!sqlite.prepare("SELECT 1 FROM msg_presenca_min WHERE usuario='recente'").get());
  sqlite.prepare("DELETE FROM msg_presenca_min WHERE usuario IN ('velho','recente')").run();

  console.log('8.2 Placar calculado em dados montados');
  const T = (h) => Date.parse('2026-12-09T' + h + ':00-03:00');
  const relogio = { inicio: T('00:00'), limite: T('12:00'), tempo: (a, b) => Math.max(0, b - a) / 60000, dia: (ms) => Math.floor((ms - 3 * 3600000) / 86400000), inicioDia: () => T('07:30'), ajustar: (ms) => ms };
  const m = (id, conv, dir, h, extra = {}) => ({ id, conversa_id: conv, direcao: dir, enviada_em: new RealDate(T(h)).toISOString(), status: dir === 'saida' ? 'enviada' : '', por: '', automatica: 0, cortesia: 0, atendente_id: '', ...extra });
  const msgs = [
    m(1, 1, 'entrada', '10:00'), m(2, 1, 'entrada', '10:02'), m(3, 1, 'saida', '10:10', { atendente_id: 'A' }),
    m(4, 2, 'entrada', '10:00'), m(5, 2, 'saida', '10:01', { por: 'auto', automatica: 1 }), m(6, 2, 'saida', '11:10', { atendente_id: 'B' }),
    m(7, 3, 'entrada', '10:05', { cortesia: 1 }), m(8, 3, 'entrada', '10:20'),
    m(9, 4, 'entrada', '11:30'),
  ];
  const r = W.ritmoCalcular_(msgs, [{ conversa_id: 3, em: new RealDate(T('10:30')).toISOString() }], relogio);
  const A = r.pessoas.find((p) => p.usuario === 'A'), B = r.pessoas.find((p) => p.usuario === 'B');
  chk('espera em toda mensagem, atribuída a quem respondeu (mediana/p90)', A.espera.amostra === 2 && A.espera.medianaMin === 9 && A.espera.p90Min === 10, A);
  chk('automática não conta como resposta; >15 e >60 por pessoa', B.espera.medianaMin === 70 && B.mais15 === 1 && B.mais60 === 1, B);
  chk('geral: mediana, p90 e faixas', r.geral.espera.amostra === 3 && r.geral.espera.medianaMin === 10 && r.geral.espera.p90Min === 70 && r.geral.mais15 === 1 && r.geral.mais60 === 1, r.geral);
  chk('cortesia ignorada e encerrar sem resposta descarta a espera', r.geral.espera.amostra === 3 && r.geral.semResposta.total === 1);
  chk('sem resposta no período fica no total geral', r.geral.semResposta.mais15 === 1 && r.geral.semResposta.mais60 === 0, r.geral.semResposta);
  chk('maior buraco: horário e duração', r.geral.buraco && r.geral.buraco.minutos === 60 && r.geral.buraco.inicio === new RealDate(T('10:10')).toISOString() && !r.geral.buraco.aberto, r.geral.buraco);
  chk('fila por hora', r.geral.porHora[10].esperas === 3 && r.geral.porHora[10].mais15 === 1 && r.geral.porHora[11].esperas === 1 && r.geral.porHora[11].mais15 === 1, r.geral.porHora.slice(10, 12));
  const raj = [m(100, 10, 'entrada', '07:55'), m(101, 10, 'saida', '08:00', { atendente_id: 'C' })];
  for (let i = 0; i < 5; i++) raj.push(m(110 + i, 11 + i, 'entrada', '09:00'), m(120 + i, 11 + i, 'saida', '09:4' + (2 * i), { atendente_id: 'C' }));
  for (let i = 0; i < 5; i++) raj.push(m(130 + i, 20, i ? 'saida' : 'entrada', '09:0' + i, i ? { atendente_id: 'D' } : {}));
  raj.push(m(140, 21, 'entrada', '08:10'), m(141, 21, 'saida', '09:50', { atendente_id: 'D' }));
  const rr = W.ritmoCalcular_(raj, [], relogio), C = rr.pessoas.find((p) => p.usuario === 'C'), D = rr.pessoas.find((p) => p.usuario === 'D');
  chk('rajada: pausa ≥ 30 min com cliente esperando + 5 conversas em 10 min', C.rajadas === 1 && C.rajadasLista[0].pausaMin === 100 && C.rajadasLista[0].conversas === 5, C);
  chk('várias mensagens na mesma conversa não viram rajada', D.rajadas === 0, D);

  console.log('8.2 Placar pelas rotas e permissões');
  const conv = (canal, contato, extra = '') => Number(sqlite.prepare("INSERT INTO msg_conversa(canal,contato,nome,grupo,total,ultima_em,criado_em) VALUES(?,?,'Cliente simulado',0,1,?,?)").run(canal, contato, iso('09:00'), iso('09:00')).lastInsertRowid);
  const msg = (c, dir, local, quem = '') => sqlite.prepare("INSERT INTO msg_mensagem(conversa_id,canal,ext_id,direcao,texto,enviada_em,status,atendente_id) VALUES(?,'whatsapp2',?,?,'',?,?,?)").run(c, 'x' + Math.random(), dir, iso(local), dir === 'saida' ? 'enviada' : '', quem);
  const c1 = conv('whatsapp2', '5588900000001'), c2 = conv('whatsapp2', '5588900000002');
  msg(c1, 'entrada', '10:00'); msg(c1, 'saida', '10:20', '558888887777'); msg(c2, 'entrada', '10:00'); msg(c2, 'saida', '10:05', '558899999999');
  now = Date.parse('2026-12-09T15:00:00Z');
  cache.clear(); kv.clear(); try { sqlite.prepare('DELETE FROM sessao_cache').run(); } catch (e) { /* idem */ }
  const eqAdmin = await chamar(ADMIN, '/msg/equipe?de=2026-12-09&ate=2026-12-09');
  const hel = eqAdmin.j.ritmo.pessoas.find((p) => p.usuario === '558888887777');
  chk('gestão vê o placar de todos na gaveta Equipe', eqAdmin.status === 200 && eqAdmin.j.ritmo.pessoas.length >= 2 && !!eqAdmin.j.ritmo.geral, eqAdmin.j.ritmo);
  chk('placar traz tempo no app, ativo e espera da pessoa', hel.appMin === 3 && hel.ativoMin === 2 && hel.espera.medianaMin === 20 && hel.mais15 === 1 && hel.nome === 'Hellen', hel);
  const eqHellen = await chamar(HELLEN, '/msg/equipe?de=2026-12-09&ate=2026-12-09');
  chk('funcionária sem métricas não abre o placar da equipe', eqHellen.status === 403);
  const meu = await chamar(HELLEN, '/msg/ritmo?de=2026-12-09&ate=2026-12-09');
  chk('Meu ritmo: só os próprios números, sem visão geral', meu.status === 200 && meu.j.todos === false && meu.j.ritmo.pessoas.length === 1 && meu.j.ritmo.pessoas[0].usuario === '558888887777' && meu.j.ritmo.geral === null, meu.j);
  chk('Meu ritmo não vaza outra pessoa', !JSON.stringify(meu.j).includes('558899999999') && !JSON.stringify(meu.j).includes('Pablo'));
  const todosAdmin = await chamar(ADMIN, '/msg/ritmo?de=2026-12-09&ate=2026-12-09');
  chk('gestão na rota do ritmo vê todos', todosAdmin.j.todos === true && todosAdmin.j.ritmo.pessoas.length >= 2);
  chk('período inválido recusado em português', (await chamar(HELLEN, '/msg/ritmo?de=2026-01-01&ate=2026-12-09')).j.erro === 'Escolha um período de até 31 dias.');

  console.log('8.3 Aviso de cliente esperando');
  sqlite.prepare("INSERT OR REPLACE INTO cfg(chave,valor) VALUES('mobile_onesignal_key','chave-simulada')").run();
  await chamar(ADMIN, '/msg/mobile/subscription', 'GET').catch(() => null);
  sqlite.exec('CREATE TABLE IF NOT EXISTS msg_mobile (subscription TEXT PRIMARY KEY, dono TEXT NOT NULL, atualizado TEXT NOT NULL)');
  sqlite.exec("CREATE TABLE IF NOT EXISTS app_admin_alerta (whats TEXT PRIMARY KEY, nome TEXT NOT NULL DEFAULT '', em TEXT NOT NULL)");
  const aparelho = (sub, whats) => { sqlite.prepare('INSERT OR REPLACE INTO msg_mobile(subscription,dono,atualizado) VALUES(?,?,?)').run(sub, whats, new RealDate(now).toISOString()); kv.set('mobile-session:' + sub, JSON.stringify({ whats, sessao: 'tk3.' + whats })); };
  const SUB = { hellen: '11111111-1111-1111-1111-111111111111', admin: '22222222-2222-2222-2222-222222222222', joana: '33333333-3333-3333-3333-333333333333' };
  aparelho(SUB.hellen, HELLEN); aparelho(SUB.admin, ADMIN); aparelho(SUB.joana, JOANA);
  sqlite.prepare("INSERT OR REPLACE INTO app_admin_alerta(whats,nome,em) VALUES(?,?,?)").run(ADMIN, 'Pablo', new RealDate(now).toISOString());
  sqlite.prepare("UPDATE msg_conversa SET encerrada_em=?").run(iso('11:00'));   // as conversas do placar não entram nos avisos
  const espera = (contato, local, dono = '', donoId = '') => { const c = Number(sqlite.prepare("INSERT INTO msg_conversa(canal,contato,nome,grupo,total,ultima_em,ult_entrada_em,ult_dir,encerrada_em,dono,dono_id) VALUES('whatsapp2',?,'Maria Cliente',0,1,?,?,'entrada','',?,?)").run(contato, iso(local), iso(local), dono, donoId).lastInsertRowid); sqlite.prepare("INSERT INTO msg_mensagem(conversa_id,canal,ext_id,direcao,texto,enviada_em) VALUES(?,'whatsapp2',?,'entrada','Quero o vestido azul',?)").run(c, 'e' + Math.random(), iso(local)); return c; };
  const cA = espera('5588900000010', '11:00', 'Hellen', '558888887777');
  now = Date.parse(iso('11:11')); pushes.length = 0;
  let av = await W.avisarEsperas_(env, now);
  chk('10 min: avisa só a responsável', av.avisos === 1 && pushes.length === 1 && JSON.stringify(pushes[0].include_subscription_ids) === JSON.stringify([SUB.hellen]), pushes);
  chk('texto curto, sem conteúdo nem nome do cliente', pushes[0].contents.pt === 'Cliente esperando há 11 min · WhatsApp 2 · Hellen' && !JSON.stringify(pushes[0]).includes('vestido') && !JSON.stringify(pushes[0]).includes('Maria'), pushes[0].contents);
  now += 60000; av = await W.avisarEsperas_(env, now);
  chk('não repete a cada minuto', av.avisos === 0 && pushes.length === 1);
  now = Date.parse(iso('11:21')); av = await W.avisarEsperas_(env, now);
  chk('20 min: responsável e Admin total', pushes.length === 2 && [...pushes[1].include_subscription_ids].sort().join() === [SUB.hellen, SUB.admin].sort().join(), pushes[1]);
  now += 120000; av = await W.avisarEsperas_(env, now);
  chk('faixa de 20 também não repete', pushes.length === 2);
  sqlite.prepare("INSERT INTO msg_mensagem(conversa_id,canal,ext_id,direcao,texto,enviada_em,status,atendente_id) VALUES(?,'whatsapp2','r1','saida','',?,'enviada','558888887777')").run(cA, iso('11:24'));
  sqlite.prepare("INSERT INTO msg_mensagem(conversa_id,canal,ext_id,direcao,texto,enviada_em) VALUES(?,'whatsapp2','e2','entrada','',?)").run(cA, iso('11:30'));
  sqlite.prepare('UPDATE msg_conversa SET ult_entrada_em=? WHERE id=?').run(iso('11:30'), cA);
  now = Date.parse(iso('11:41')); await W.avisarEsperas_(env, now);
  chk('nova rodada de espera avisa de novo', pushes.length === 3 && pushes[2].contents.pt.startsWith('Cliente esperando há 11 min'));
  sqlite.prepare("INSERT INTO msg_mensagem(conversa_id,canal,ext_id,direcao,texto,enviada_em,status,atendente_id) VALUES(?,'whatsapp2','r2','saida','',?,'enviada','558888887777')").run(cA, iso('11:42'));
  // Sem responsável: escala "Atendimento online" do dia (Esteira).
  sqlite.exec("CREATE TABLE IF NOT EXISTS est_escala_padrao (dia INTEGER NOT NULL, funcao TEXT NOT NULL, whats TEXT NOT NULL DEFAULT '', PRIMARY KEY (dia, funcao))");
  sqlite.exec("CREATE TABLE IF NOT EXISTS est_escala_dia (data TEXT NOT NULL, funcao TEXT NOT NULL, whats TEXT NOT NULL DEFAULT '', por TEXT, em TEXT, PRIMARY KEY (data, funcao))");
  sqlite.prepare("INSERT INTO est_escala_padrao(dia,funcao,whats) VALUES(3,'Atendimento online','88977776666')").run();
  const cB = espera('5588900000011', '11:40');
  now = Date.parse(iso('11:51')); pushes.length = 0; await W.avisarEsperas_(env, now);
  chk('sem responsável: escala Atendimento online do dia', pushes.length === 1 && JSON.stringify(pushes[0].include_subscription_ids) === JSON.stringify([SUB.joana]) && pushes[0].contents.pt === 'Cliente esperando há 11 min · WhatsApp 2', pushes[0]);
  // Sem escala: quem teve sinal de presença nos últimos 5 min.
  sqlite.prepare("INSERT INTO msg_mensagem(conversa_id,canal,ext_id,direcao,texto,enviada_em,status,atendente_id) VALUES(?,'whatsapp2','r3','saida','',?,'enviada','558877776666')").run(cB, iso('11:52'));
  sqlite.prepare('DELETE FROM est_escala_padrao').run();
  sqlite.prepare("INSERT OR REPLACE INTO msg_presenca_min(usuario,nome,minuto,ativo) VALUES('558888887777','Hellen',?,1)").run(W.minutoIso_(Date.parse(iso('12:00'))));
  const cC = espera('5588900000012', '11:50');
  now = Date.parse(iso('12:01')); pushes.length = 0; await W.avisarEsperas_(env, now);
  chk('sem escala: quem está com o app aberto', pushes.length === 1 && JSON.stringify(pushes[0].include_subscription_ids) === JSON.stringify([SUB.hellen]), pushes);
  sqlite.prepare("INSERT INTO msg_mensagem(conversa_id,canal,ext_id,direcao,texto,enviada_em,status,atendente_id) VALUES(?,'whatsapp2','r4','saida','',?,'enviada','558888887777')").run(cC, iso('12:02'));
  // Fora do expediente (domingo; e quarta 19h): não avisa.
  espera('5588900000013', '12:30');
  pushes.length = 0;
  av = await W.avisarEsperas_(env, Date.parse('2026-12-13T15:00:00Z'));
  chk('domingo: fora do expediente não avisa', av.fora === true && pushes.length === 0);
  av = await W.avisarEsperas_(env, Date.parse('2026-12-09T22:00:00Z'));
  chk('19h: fora do expediente não avisa', av.fora === true && pushes.length === 0);
  // Interruptor: só Admin total; desligado não avisa.
  cache.clear(); kv.forEach((v, k) => { if (!k.startsWith('mobile-session:')) kv.delete(k); }); try { sqlite.prepare('DELETE FROM sessao_cache').run(); } catch (e) { /* idem */ }
  chk('funcionária não muda o interruptor', (await chamar(HELLEN, '/msg/aviso-espera', 'POST', { ligado: false })).status === 403);
  chk('padrão é ligado', (await chamar(ADMIN, '/msg/aviso-espera')).j.ligado === true);
  chk('Admin total desliga', (await chamar(ADMIN, '/msg/aviso-espera', 'POST', { ligado: false })).j.ligado === false);
  now = Date.parse(iso('12:41')); av = await W.avisarEsperas_(env, now);
  chk('desligado: nenhum aviso', av.ligado === false && pushes.length === 0);
  await chamar(ADMIN, '/msg/aviso-espera', 'POST', { ligado: true });
  sqlite.prepare("INSERT OR REPLACE INTO msg_presenca_min(usuario,nome,minuto,ativo) VALUES('558888887777','Hellen',?,1)").run(W.minutoIso_(now));
  av = await W.avisarEsperas_(env, now);
  chk('religado: volta a avisar', pushes.length === 1);
  // revisão 12/12: espera bem mais antiga que a faixa (primeira execução, pane do cron) só é marcada, sem enxurrada de avisos
  sqlite.prepare("INSERT INTO msg_mensagem(conversa_id,canal,ext_id,direcao,texto,enviada_em,status,atendente_id) VALUES((SELECT id FROM msg_conversa WHERE contato='5588900000013'),'whatsapp2','r5','saida','',?,'enviada','558888887777')").run(iso('12:42'));
  espera('5588900000014', '09:00'); pushes.length = 0;
  av = await W.avisarEsperas_(env, Date.parse(iso('12:43')));
  chk('espera de horas: marca sem avisar', pushes.length === 0 && sqlite.prepare("SELECT COUNT(*) n FROM msg_aviso_espera WHERE conversa_id=(SELECT id FROM msg_conversa WHERE contato='5588900000014')").get().n === 2);

  // 13/12: a loja usa só a faixa de 30 min (cfg), com responsável e Admin total juntos
  sqlite.prepare("INSERT OR REPLACE INTO cfg(chave,valor) VALUES('msg_aviso_espera',?)").run(JSON.stringify({ ligado: true, faixas: [30] }));
  const c30 = espera('5588900000020', '15:00', 'Hellen', '558888887777'); pushes.length = 0;
  await W.avisarEsperas_(env, Date.parse(iso('15:12')));
  chk('faixa 30: aos 12 min ainda não avisa', pushes.length === 0, pushes);
  await W.avisarEsperas_(env, Date.parse(iso('15:31')));
  chk('faixa 30: aos 31 min avisa responsável e Admin total', pushes.length === 1 && [...pushes[0].include_subscription_ids].sort().join() === [SUB.hellen, SUB.admin].sort().join(), pushes);
  await W.avisarEsperas_(env, Date.parse(iso('15:40')));
  chk('faixa 30: não repete', pushes.length === 1);
  sqlite.prepare("INSERT INTO msg_mensagem(conversa_id,canal,ext_id,direcao,texto,enviada_em,status,atendente_id) VALUES(?,'whatsapp2','r30','saida','',?,'enviada','558888887777')").run(c30, iso('15:41'));
  const r30 = await chamar(ADMIN, '/msg/aviso-espera', 'POST', { ligado: true });
  chk('ligar mantém as faixas escolhidas', r30.j.ligado === true && JSON.stringify(r30.j.faixas) === '[30]', r30.j);
  sqlite.prepare("DELETE FROM cfg WHERE chave='msg_aviso_espera'").run();
  // Grupo nunca entra.
  const g = Number(sqlite.prepare("INSERT INTO msg_conversa(canal,contato,nome,grupo,total,ultima_em,ult_entrada_em,encerrada_em) VALUES('whatsapp1','123-group','Grupo',1,1,?,?,'')").run(iso('12:00'), iso('12:00')).lastInsertRowid);
  sqlite.prepare("INSERT INTO msg_mensagem(conversa_id,canal,ext_id,direcao,texto,enviada_em) VALUES(?,'whatsapp1','g1','entrada','',?)").run(g, iso('12:00'));
  pushes.length = 0; await W.avisarEsperas_(env, Date.parse(iso('12:50')));
  chk('grupo nunca gera aviso', !pushes.some((p) => p.data.conversa === g));

  console.log('14/12 Aviso de espera pelo WhatsApp 1 (Admins totais e encarregadas)');
  {
    const KARLA = '5588966665555';
    sqlite.prepare("UPDATE msg_conversa SET encerrada_em=? WHERE encerrada_em=''").run(iso('15:50'));   // nada esperando antes deste bloco
    sqlite.prepare("INSERT OR REPLACE INTO cfg(chave,valor) VALUES('msg_aviso_espera',?)").run(JSON.stringify({ ligado: true, faixas: [30] }));
    sqlite.prepare("INSERT OR REPLACE INTO cfg(chave,valor) VALUES('wafly_1',?)").run(JSON.stringify({ instance: 'inst001abc', token: 'token123456', clientToken: 'client123456' }));
    sqlite.exec("CREATE TABLE IF NOT EXISTS msg_expediente_gestor (whats TEXT PRIMARY KEY, nome TEXT NOT NULL DEFAULT '', visto_em TEXT NOT NULL)");
    sqlite.prepare('INSERT OR REPLACE INTO msg_expediente_gestor(whats,nome,visto_em) VALUES(?,?,?)').run(KARLA, 'Karla', iso('08:00'));   // encarregada (abre/fecha o online)
    sqlite.prepare('DELETE FROM msg_aviso_espera_zap').run(); sqlite.prepare("DELETE FROM msg_sistema WHERE tipo='aviso_espera'").run();   // os blocos acima já tentaram (sem Wafly configurada: erro registrado)
    const cli = (canal, contato, nome, local, dono = '') => { const c = Number(sqlite.prepare("INSERT INTO msg_conversa(canal,contato,nome,grupo,total,ultima_em,ult_entrada_em,ult_dir,encerrada_em,dono) VALUES(?,?,?,0,1,?,?,'entrada','',?)").run(canal, contato, nome, iso(local), iso(local), dono).lastInsertRowid); sqlite.prepare("INSERT INTO msg_mensagem(conversa_id,canal,ext_id,direcao,texto,enviada_em) VALUES(?,?,?,'entrada','Quero o vestido azul tamanho M',?)").run(c, canal, 'z' + Math.random(), iso(local)); return c; };
    const responder = (c, local) => sqlite.prepare("INSERT INTO msg_mensagem(conversa_id,canal,ext_id,direcao,texto,enviada_em,status,atendente_id) VALUES(?,(SELECT canal FROM msg_conversa WHERE id=?),?,'saida','',?,'enviada','558888887777')").run(c, c, 'zr' + Math.random(), iso(local));
    const para = (f, desde) => zaps.slice(desde).filter((x) => x.phone === f);
    const z1 = cli('whatsapp1', '5588900000031', 'Ana Souza', '16:00'), z2 = cli('whatsapp1', '5588900000032', 'Bia Lima', '16:00'), z3 = cli('instagram', 'ig-0033', 'Carla Dias', '16:00');
    let antes = zaps.length; pushes.length = 0;
    let av = await W.avisarEsperas_(env, Date.parse(iso('16:31')));
    const lote = zaps.slice(antes);
    chk('WhatsApp agrupado: 1 mensagem por destinatário com as 3 clientes', av.whats === 2 && lote.length === 2 && para(ADMIN, antes).length === 1 && para(KARLA, antes).length === 1, lote);
    chk('destinatários: Admin total e encarregada; atendente comum não recebe', !lote.some((x) => x.phone === HELLEN || x.phone === JOANA), lote.map((x) => x.phone));
    const t = lote[0].message;
    chk('texto do resumo: total, nome, tempo, canal e link de espiar', /^⚠️ TENKiTER: 3 clientes esperando resposta há mais de 30 min\./.test(t) && ['Ana Souza', 'Bia Lima', 'Carla Dias'].every((n) => t.includes(n)) && t.includes('31 min · WhatsApp 1') && t.includes('31 min · Instagram') && [z1, z2, z3].every((id) => t.includes('https://tenkitermodas.com.br/admin.html?app=mensagens&conversa=' + id + '&espiar=1')), t);
    chk('nunca o texto da conversa', !lote.some((x) => /vestido|tamanho/i.test(x.message)));
    chk('push do app continua (responsável/escala, como antes)', pushes.length >= 1, pushes.length);
    // Eco: a mensagem do sistema volta pelo webhook como fromMe e não vira conversa.
    const sis = sqlite.prepare("SELECT estado, ext_id, whats_mascarado FROM msg_sistema WHERE tipo='aviso_espera'").all();
    chk('registro em msg_sistema (tipo aviso_espera, enviado, número mascarado)', sis.length === 2 && sis.every((x) => x.estado === 'enviado' && x.ext_id && !x.whats_mascarado.includes('66665555')), sis);
    await W.default.fetch(new Request('https://worker.test/wh/wafly/1/inicial', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }), env, {}).catch(() => null);
    const seg = (sqlite.prepare("SELECT valor FROM cfg WHERE chave='msg_wh_segredo'").get() || {}).valor;
    const convs0 = sqlite.prepare('SELECT COUNT(*) n FROM msg_conversa').get().n;
    const eco = await (await W.default.fetch(new Request('https://worker.test/wh/wafly/1/' + seg, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'ReceivedCallback', messageId: sis[0].ext_id, phone: KARLA, fromMe: true, momment: now, text: { message: t } }) }), env, {})).json();
    chk('eco do aviso não vira conversa', eco.ignorado === 'mensagem do sistema' && sqlite.prepare('SELECT COUNT(*) n FROM msg_conversa').get().n === convs0, eco);
    // Limite: no máximo 1 a cada 10 min por destinatário; quem cruza no intervalo entra no próximo resumo (total atual).
    const z4 = cli('whatsapp2', '5588900000034', 'Duda Reis', '16:05');
    antes = zaps.length;
    av = await W.avisarEsperas_(env, Date.parse(iso('16:36')));
    chk('limite de 10 min: nova cliente aos 5 min do último resumo não gera WhatsApp', zaps.length === antes && av.avisos === 1, zaps.slice(antes));
    chk('fica pendente para o próximo resumo', sqlite.prepare('SELECT COUNT(*) n FROM msg_aviso_espera_zap WHERE pendente=1').get().n === 2);
    await W.avisarEsperas_(env, Date.parse(iso('16:39')));
    chk('ainda dentro dos 10 min: nada', zaps.length === antes);
    av = await W.avisarEsperas_(env, Date.parse(iso('16:41')));
    const lote2 = zaps.slice(antes);
    chk('passados 10 min: 1 resumo por destinatário com o total atual (4)', lote2.length === 2 && lote2.every((x) => x.message.startsWith('⚠️ TENKiTER: 4 clientes esperando') && x.message.includes('Duda Reis') && x.message.includes('conversa=' + z4 + '&espiar=1')), lote2);
    await W.avisarEsperas_(env, Date.parse(iso('16:42')));
    chk('pendência atendida: não repete no minuto seguinte', zaps.length === antes + 2);
    // Uma cliente só: texto no singular com a responsável.
    [z1, z2, z3, z4].forEach((c) => responder(c, '16:50'));
    const z5 = cli('whatsapp1', '5588900000035', 'Elis Melo', '17:00', 'Karla');
    antes = zaps.length;
    await W.avisarEsperas_(env, Date.parse(iso('17:32')));
    chk('1 cliente: "Nome está esperando… (canal · responsável). Assuma pelo link"', zaps.length === antes + 2 && zaps[antes].message === '⚠️ TENKiTER: Elis Melo está esperando resposta há 32 min (WhatsApp 1 · responsável: Karla). Assuma pelo link: https://tenkitermodas.com.br/admin.html?app=mensagens&conversa=' + z5 + '&espiar=1', zaps.slice(antes));
    chk('mais de 8 clientes: 8 linhas e "e mais N"', (() => { const l = Array.from({ length: 11 }, (_, i) => ({ id: i + 1, canal: 'whatsapp1', nome: 'C' + i, _min: 40 })); const x = W.textoAvisoEsperaWhats_(env, l, 30); return x.split('\n').filter((y) => y.startsWith('• ')).length === 8 && x.endsWith('e mais 3.'); })());
    responder(z5, '17:33');
    // Desligado: nem push nem WhatsApp.
    sqlite.prepare("INSERT OR REPLACE INTO cfg(chave,valor) VALUES('msg_aviso_espera',?)").run(JSON.stringify({ ligado: false, faixas: [30] }));
    const z6 = cli('whatsapp1', '5588900000036', 'Fabi Nunes', '17:00');
    antes = zaps.length; pushes.length = 0;
    av = await W.avisarEsperas_(env, Date.parse(iso('17:45')));
    chk('desligado: não envia WhatsApp nem push', av.ligado === false && zaps.length === antes && pushes.length === 0);
    // Online fechado: não avisa.
    sqlite.prepare("INSERT OR REPLACE INTO cfg(chave,valor) VALUES('msg_aviso_espera',?)").run(JSON.stringify({ ligado: true, faixas: [30] }));
    sqlite.prepare("INSERT OR REPLACE INTO cfg(chave,valor) VALUES('msg_expediente',?)").run(JSON.stringify({ aberto: false, turnoId: 't-teste' }));
    av = await W.avisarEsperas_(env, Date.parse(iso('17:46')));
    chk('atendimento online fechado: não envia WhatsApp nem push', av.fechado === true && zaps.length === antes && pushes.length === 0, av);
    sqlite.prepare("DELETE FROM cfg WHERE chave IN ('msg_expediente','msg_aviso_espera')").run();
    responder(z6, '17:47');
  }
  global.Date = RealDate;
  console.log('\n' + ok + ' ok, 0 falhas');
})().catch((e) => { console.error(e); process.exitCode = 1; });
