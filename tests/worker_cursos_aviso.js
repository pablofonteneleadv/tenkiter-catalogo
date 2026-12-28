// 28/12/2026 — curso liberado avisa cada pessoa no WhatsApp 1 (POST /cursos/avisar + cron), cursos nas boas-vindas e automáticas lidas
// como conversa (GET /msg/sistema/conversa, só Admin total). Worker REAL com D1 (SQLite do Node); RH e Wafly FALSOS. Nada sai para a rede.
const fs = require('fs'), path = require('path'), os = require('os');
const { DatabaseSync } = require('node:sqlite');
const tmp = path.join(os.tmpdir(), 'tk_ig_cursos.mjs');
fs.writeFileSync(tmp, fs.readFileSync(process.env.TK_WORKER_SOURCE || path.join(__dirname, '..', 'instagram-worker', 'worker.js')));
let ok = 0; const falhas = [];
const chk = (n, c, d) => { if (c) { ok++; console.log('  ✔ ' + n); } else { falhas.push(n); console.log('  ✘ ' + n + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 500) : '')); } };
function d1() {
  const db = new DatabaseSync(':memory:');
  const prep = (sql) => { const S = () => db.prepare(sql); let args = []; const o = { bind(...a) { args = a; return o; }, async all() { return { results: S().all(...args).map((x) => ({ ...x })) }; }, async first() { const r = S().get(...args); return r ? { ...r } : null; }, async run() { const r = S().run(...args); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: r.changes } }; }, _run() { const r = S().run(...args); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: r.changes } }; } }; return o; };
  return { prepare: prep, async batch(l) { db.exec('BEGIN'); const results = []; try { for (const st of l) results.push(st._run()); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } return results; } };
}
(async () => {
  const W = await import(require('url').pathToFileURL(tmp).href), w = W.default;
  const cache = new Map(); globalThis.caches = { default: { async match(r) { const v = cache.get(r.url); return v ? new Response(v) : undefined; }, async put(r, x) { cache.set(r.url, await x.text()); } } };
  const kv = new Map(), KV = { async get(k) { return kv.has(k) ? kv.get(k) : null; }, async put(k, v) { kv.set(k, String(v)); }, async delete(k) { kv.delete(k); } };
  const SESS = { 'tk3.admin': ['gerir_acessos', 'gerir_manuais', 'portal', 'dados_pessoais', 'msg_acessar'], 'tk3.rh': ['dados_pessoais', 'msg_acessar'], 'tk3.manuais': ['gerir_manuais', 'portal'], 'tk3.aluna': ['portal', 'manual_1'] };
  let manuais, pessoas, truncado = false, leitura = [], rhFora = '', wafly = [], modo = 'ok';
  const P = (nome, whatsapp, niveis, extra) => Object.assign({ nome, whatsapp, status: 'Ativo', permissoes: Object.assign({ portal: true }, Object.fromEntries(niveis.map((n) => ['manual_' + n, true]))) }, extra || {});
  const zera = () => {
    manuais = [{ id: 'mA', titulo: 'Iniciando na loja', nivelMinimo: 1 }, { id: 'mB', titulo: 'Atendimento', nivelMinimo: 2 }, { id: 'mC', titulo: 'Rascunho', nivelMinimo: 10 }];
    pessoas = [P('Ana Souza', '88988880001', [1]), P('Bia Lima', '88988880002', [1, 2]), P('Caio Inativo', '88988880003', [1, 2], { status: 'Inativo' }), P('Dora Gestora', '88988880004', [1, 2, 3], { permissoes: { portal: true, manual_1: true, manual_2: true, gerir_manuais: true } }), P('Eva Cliente', '88988880005', [], { permissoes: {} }), P('Fia Sem Conta', '88988880006', [1, 2], { semAcesso: true }), P('Admin Eu', '88900001111', [1, 2, 3])];
  };
  zera();
  globalThis.fetch = async (u, init) => {
    u = String(u); const b = JSON.parse((init && init.body) || '{}'), J = (o) => new Response(JSON.stringify(o));
    if (u.startsWith('https://wafly.com.br')) { if (modo === 'recusa') return new Response('{"error":"bad"}', { status: 400 }); if (modo === 'cai') throw new Error('timeout'); wafly.push(b); return J({ messageId: 'W' + Math.random() }); }
    if (u.startsWith('https://rh.fake') || u.startsWith('https://api.fake')) {
      const perms = SESS[b.sessao]; if (rhFora === b.action) return new Response('<html>erro</html>', { status: 500 });
      if (b.action === 'sessao') return J(perms ? { ok: true, usuario: { nome: 'Pessoa', permissoes: perms } } : { ok: false });
      if (b.action === 'treinamento_conteudo') return J(perms && perms.includes('portal') ? { ok: true, manuais } : { ok: false });
      if (b.action === 'curriculos_treinamento') return J(perms && perms.includes('dados_pessoais') ? { ok: true, acessoConferido: true, leitura } : { ok: false });
      if (b.action === 'acessos_listar') { if (!perms || !perms.includes('gerir_acessos')) return J({ ok: false, erro: 'Sem permissão.' });
        let l = pessoas; if (b.busca) l = l.filter((p) => p.whatsapp.includes(b.busca)); else if (b.perfis && b.perfis[0] === 'Funcionario') l = l.filter((p) => /Funcion/.test(p.perfil || '')); else if (b.perfis) l = l.slice(1); else if (truncado) l = l.slice(0, 1);
        return J({ ok: true, pessoas: l, truncado: truncado && !b.busca && !b.perfis, perfis: [{ nome: 'Cliente' }, { nome: 'Aluno', permissoes: { portal: true, manual_1: true } }, { nome: 'Vendas', permissoes: { portal: true, manual_2: true } }] }); }
      return J({ ok: false, erro: 'Ação desconhecida.' });
    }
    throw new Error('fetch inesperado: ' + u);
  };
  const DB = d1(), env = { DB, MIDIA: { async put() { return {}; }, async get() { return null; }, async head() { return null; }, async delete() {}, async list() { return { objects: [], truncated: false }; } }, CACHE: KV, API_URL: 'https://api.fake/exec', RH_URL: 'https://rh.fake/exec', SESSAO_CACHE: 'off' };
  const req = async (rota, corpo, metodo) => { const r = await w.fetch(new Request('https://ig.test' + rota, { method: metodo || 'POST', headers: { Origin: 'https://tenkitermodas.com.br', 'Content-Type': 'text/plain' }, body: metodo === 'GET' ? undefined : JSON.stringify(corpo) }), env, {}); return { s: r.status, j: await r.json().catch(() => null) }; };
  const avisa = (c, sessao = 'tk3.admin') => req('/cursos/avisar', Object.assign({ whatsapp: '88900001111', sessao }, c));
  const le = async (rota, sess) => { const r = await w.fetch(new Request('https://ig.test' + rota, { headers: { Origin: 'https://tenkitermodas.com.br', 'X-TK-Whats': '88900001111', 'X-TK-Sessao': sess } }), env, {}); return { s: r.status, j: await r.json().catch(() => null) }; };
  await w.fetch(new Request('https://ig.test/wh/wafly/1/inicial', { method: 'POST', body: '{}' }), env, {});
  await DB.prepare('INSERT OR REPLACE INTO cfg (chave, valor) VALUES (?, ?)').bind('wafly_1', JSON.stringify({ instance: 'inst001abc', token: 'token123456', clientToken: 'client123456' })).run();
  const fila = async () => (await DB.prepare('SELECT manual, whats, nome, estado, quando FROM curso_aviso ORDER BY manual, whats').all()).results;
  const limpa = async () => { await DB.prepare('DELETE FROM curso_aviso').run(); wafly = []; };
  const dia = (h, m = 0) => { const d = new Date(Date.now() + 864e5); d.setUTCHours(h + 3, m, 0, 0); return d.getTime(); };   // amanhã, hora de Fortaleza

  console.log('--- quem pode ---');
  chk('sem sessão: 400', (await req('/cursos/avisar', { manualId: 'mA' })).s === 400);
  chk('sessão inválida: 401', (await avisa({ manualId: 'mA' }, 'tk3.falsa')).s === 401);
  chk('aluna não avisa ninguém: 403', (await avisa({ manualId: 'mA', confirmar: true }, 'tk3.aluna')).s === 403);
  let x = await avisa({ manualId: 'mA', confirmar: true }, 'tk3.manuais');
  chk('quem edita curso sem ser Admin total: explica', x.s === 403 && /Admin total/.test(x.j.erro), x);
  chk('GET: 405', (await req('/cursos/avisar', null, 'GET')).s === 405);
  chk('nada entrou na fila', !(await DB.prepare("SELECT 1 FROM sqlite_master WHERE name='curso_aviso'").first()) || (await fila()).length === 0);

  console.log('--- curso liberado ---');
  manuais[2].nivelMinimo = 2;   // Rascunho saiu do teste (10) para o nível 2
  x = await avisa({ manualId: 'mC', de: 10 });
  chk('prévia conta só quem pode abrir (sem inativa, gestora, eu, sem conta)', x.j.ok && x.j.total === 1 && !x.j.agendado, x);
  chk('prévia não grava', (await fila()).length === 0);
  x = await avisa({ manualId: 'mC', de: 10, confirmar: true }); let f = await fila();
  chk('confirmou: entra na fila', x.j.total === 1 && f.length === 1 && f[0].nome === 'Bia Lima' && f[0].estado === 'pendente', f);
  x = await avisa({ manualId: 'mC', de: 10, confirmar: true });
  chk('confirmar duas vezes não duplica', x.j.total === 0 && (await fila()).length === 1, x);
  manuais[2].nivelMinimo = 1; x = await avisa({ manualId: 'mC', de: 2, confirmar: true }); f = await fila();
  chk('baixou de 2 para 1: só quem ainda não tinha', x.j.total === 1 && f.length === 2 && f.some((p) => p.nome === 'Ana Souza'), { x, f });
  manuais[2].nivelMinimo = 10; x = await avisa({ manualId: 'mC', de: 1 });
  chk('voltou para teste antes de sair: cancela os avisos', x.j.emTeste && x.j.total === 0 && (await fila()).length === 0, x);
  chk('curso inexistente: 404', (await avisa({ manualId: 'zz' })).s === 404);
  rhFora = 'treinamento_conteudo'; x = await avisa({ manualId: 'mA', confirmar: true }); rhFora = '';
  chk('RH sem responder: erro em português e nada gravado', x.s === 503 && /RH/.test(x.j.erro) && (await fila()).length === 0, x);
  truncado = true; x = await avisa({ manualId: 'mA', confirmar: true }); truncado = false;
  chk('lista cortada pelo RH: completa por perfil', x.j.total === 2 && (await fila()).length === 2, x);

  console.log('--- pessoa ganhou acesso ---');
  await limpa(); zera();
  x = await avisa({ alvo: '88988880002', antes: [1] });
  chk('só os cursos que ela ainda não abria', x.j.total === 1 && x.j.titulos[0] === 'Atendimento', x);
  x = await avisa({ alvo: '88988880001', antes: [1] });
  chk('nada novo: nada enviado', x.j.ok && x.j.total === 0, x);
  pessoas[1].permissoes.manual_2 = false; await avisa({ alvo: '88988880002', antes: [1, 2] });
  chk('perdeu o acesso antes de sair: cancela', (await fila()).length === 0);
  chk('sem gerir acessos: 403', (await avisa({ alvo: '88988880002', antes: [] }, 'tk3.manuais')).s === 403);

  console.log('--- cancelamentos (o que mudou antes de sair não pode sair) ---');
  await limpa(); zera(); await avisa({ alvo: '88988880001', antes: [] }); pessoas = pessoas.filter((p) => p.nome !== 'Ana Souza');
  await avisa({ alvo: '88988880001', antes: [1, 2, 3] }); chk('pessoa excluída no RH: aviso cancelado', (await fila()).length === 0);
  zera(); await avisa({ alvo: '88988880002', antes: [] }); pessoas[1].status = 'Inativo'; await avisa({ alvo: '88988880002', antes: [1, 2, 3] });
  chk('pessoa desativada: aviso cancelado', (await fila()).length === 0);
  pessoas[1].status = 'Ativo'; x = await avisa({ alvo: '88988880002', antes: [] }); chk('reativada: volta para a fila', x.j.total === 2 && (await fila()).length === 2, x);
  await limpa(); zera(); await avisa({ manualId: 'mA', confirmar: true }); manuais = manuais.filter((m) => m.id !== 'mA');
  x = await avisa({ manualId: 'mA' }); chk('curso excluído: avisos cancelados', x.s === 404 && (await fila()).length === 0);
  zera(); await avisa({ manualId: 'mA', confirmar: true }); manuais[0].nivelMinimo = 10; truncado = true; await avisa({ manualId: 'mA', de: 1 }); truncado = false;
  chk('voltou para teste com a lista do RH incompleta: cancela todos', (await fila()).length === 0, await fila());
  zera(); await avisa({ alvo: '88988880001', antes: [] }); const semAna = pessoas; pessoas = pessoas.slice(1); await avisa({ manualId: 'mA' }); pessoas = semAna;
  chk('quem não veio na lista do RH não perde o aviso', (await fila()).length === 1);

  console.log('--- perfil mudou ---');
  await limpa(); zera(); pessoas[0].perfil = 'Cliente, Funcionário'; pessoas[0].permissoes.manual_2 = true; pessoas[1].perfil = 'Funcionário, Vendas';
  x = await avisa({ perfil: 'Funcionario', antes: [1] }); chk('prévia: só quem ganhou (outro perfil já dava = não é novidade)', x.j.total === 1 && (await fila()).length === 0, x);
  x = await avisa({ perfil: 'Funcionario', antes: [1], confirmar: true }); f = await fila(); chk('confirmou: só o curso novo', f.length === 1 && f[0].nome === 'Ana Souza' && f[0].manual === 'mB', f);
  pessoas[0].permissoes.manual_2 = false; await avisa({ perfil: 'Funcionario', antes: [1, 2] }); chk('perfil perdeu o curso: cancela', (await fila()).length === 0);
  chk('perfil sem gerir acessos: 403', (await avisa({ perfil: 'Funcionario', antes: [] }, 'tk3.manuais')).s === 403);

  await limpa(); zera(); pessoas[0].perfil = 'Funcionário'; pessoas[0].permissoes.manual_2 = true; pessoas[1].perfil = 'Funcionário';
  x = await avisa({ perfil: 'Funcionario', antes: [1], retrato: { '88988880001': [1, 2], '88988880002': [1] }, confirmar: true }); f = await fila();
  chk('quem já tinha o curso por ajuste individual não recebe', x.j.total === 1 && f.length === 1 && f[0].nome === 'Bia Lima', { x, f });
  x = await avisa({ perfil: 'Funcionario', antes: [1, 2, 3], retrato: {} }); chk('quem não está no retrato não conta como novidade', x.j.total === 0, x);
  console.log('--- quem tem menos acesso também cancela ---');
  manuais[1].nivelMinimo = 10; x = await avisa({ manualId: 'mB', de: 2 }, 'tk3.manuais'); chk('gestor de cursos volta para teste: cancela', x.j.ok && (await fila()).length === 0, x);
  zera(); await avisa({ manualId: 'mA', confirmar: true }); manuais[0].nivelMinimo = 3; x = await avisa({ manualId: 'mA', de: 1 }, 'tk3.manuais'); chk('gestor de cursos sobe o nível: cancela', x.s === 403 && (await fila()).length === 0, x);
  zera(); await avisa({ alvo: '88988880002', antes: [] }); chk('aluna não cancela nada', (await avisa({ alvo: '88988880002', cancelar: true }, 'tk3.aluna')).s === 403 && (await fila()).length === 2);
  chk('RH (Currículos) tira da fila quem saiu', (await avisa({ alvo: '88988880002', cancelar: true }, 'tk3.rh')).j.ok && (await fila()).length === 0);

  console.log('--- envio ---');
  await limpa(); zera();
  await avisa({ alvo: '88988880002', antes: [] }); await new Promise((ok_) => setTimeout(ok_, 20)); await avisa({ alvo: '88988880001', antes: [] });   // 20 ms: a ordem da fila não pode depender da velocidade da máquina
  chk('antes de 2 minutos não sai', (await W.processarCursos_(env, Date.now())).enviadas === 0 && wafly.length === 0);
  chk('de madrugada não sai', (await W.processarCursos_(env, dia(3))).fora === true && (await W.processarCursos_(env, dia(20))).fora === true && wafly.length === 0);
  await W.processarCursos_(env, dia(9));
  chk('uma pessoa por vez, com todos os cursos dela na mesma mensagem', wafly.length === 1 && /^Oi, Bia! Novos cursos/.test(wafly[0].message) && /- Iniciando na loja\n- Atendimento/.test(wafly[0].message) && /treinamentos\.html/.test(wafly[0].message), wafly);
  chk('vai para o número certo', /88988880002$/.test(String(wafly[0].phone)), wafly[0]);
  modo = 'recusa'; let r = await W.processarCursos_(env, dia(9, 1));
  chk('recusa clara: volta para a fila, 10 minutos depois', r.estado === 'pendente' && (await W.processarCursos_(env, dia(9, 5))).enviadas === 0, r);
  modo = 'ok'; r = await W.processarCursos_(env, dia(9, 12));
  chk('segunda tentativa sai (um curso só, no singular)', r.enviadas === 1 && /^Oi, Ana! Um curso foi liberado/.test(wafly[1].message), wafly[1]);
  await avisa({ alvo: '88988880001', antes: [] });
  chk('curso já avisado não repete', (await W.processarCursos_(env, dia(10))).enviadas === 0 && wafly.length === 2);
  await limpa(); await avisa({ alvo: '88988880001', antes: [] }); modo = 'cai'; r = await W.processarCursos_(env, dia(9)); modo = 'ok';
  chk('sem confirmação: não manda de novo', r.estado === 'sem_confirmacao' && (await W.processarCursos_(env, dia(11))).enviadas === 0 && wafly.length === 0, r);
  x = await avisa({ manualId: 'mA' }); chk('sem confirmação aparece na conta, sem contar como nova', x.j.incertas === 1 && x.j.total === 1, x);   // a nova é a Bia
  await avisa({ manualId: 'mA', incertos: true, confirmar: true }); chk('reenvio só com pedido explícito', (await fila()).filter((p) => p.manual === 'mA').every((p) => p.estado === 'pendente'), await fila());
  await limpa(); await avisa({ alvo: '88988880001', antes: [] }); await avisa({ alvo: '88988880002', antes: [] }); modo = 'cai'; await W.processarCursos_(env, dia(9)); modo = 'ok';
  chk('Wafly instável: a fila espera 10 minutos', (await W.processarCursos_(env, dia(9, 5))).enviadas === 0 && (await W.processarCursos_(env, dia(9, 11))).enviadas === 1);
  await limpa(); await avisa({ alvo: '88988880001', antes: [] }); await DB.prepare("UPDATE curso_aviso SET estado='enviando', quando=?").bind(new Date(dia(9)).toISOString()).run();
  await W.processarCursos_(env, dia(9, 5)); const meio = (await fila())[0].estado; await W.processarCursos_(env, dia(9, 12));
  chk('envio que caiu no meio vira "sem confirmação" depois de 10 min, sem repetir', meio === 'enviando' && (await fila())[0].estado === 'sem_confirmacao' && wafly.length === 0);
  await limpa(); await avisa({ manualId: 'mA', confirmar: true }); modo = 'recusa'; await W.processarCursos_(env, dia(9)); modo = 'ok'; r = await W.processarCursos_(env, dia(9, 1));
  chk('número recusado não segura os outros', r.enviadas === 1 && /Bia/.test(wafly[0].message), wafly);
  await limpa(); await avisa({ alvo: '88988880001', antes: [] }); modo = 'recusa'; for (let i = 0; i < 8; i++) r = await W.processarCursos_(env, dia(9 + i)); modo = 'ok';
  chk('para depois de 6 recusas', (await fila())[0].estado === 'falhou', await fila());

  console.log('--- boas-vindas com os cursos ---');
  await limpa(); leitura = [{ manualId: 'mA', titulo: 'Iniciando na loja' }, { manualId: 'mB', titulo: 'Atendimento' }];
  x = await req('/cv/boas-vindas', { whatsapp: '88900001111', sessao: 'tk3.rh', destino: '88988880001', nome: 'Ana Souza' });
  chk('lista os cursos', x.j.ok && /Os cursos liberados para você são:\n- Iniciando na loja\n- Atendimento/.test(wafly[0].message) && /Esqueci a senha/.test(wafly[0].message), wafly);
  await avisa({ alvo: '88988880001', antes: [] });
  chk('curso citado nas boas-vindas não gera outro aviso', (await fila()).every((p) => p.estado === 'enviado'), await fila());
  rhFora = 'curriculos_treinamento'; x = await req('/cv/boas-vindas', { whatsapp: '88900001111', sessao: 'tk3.rh', destino: '88988880002', nome: 'Bia' }); rhFora = '';
  chk('RH sem responder os cursos: boas-vindas saem mesmo assim', x.j.ok && /Os manuais do seu nível ficam em: https/.test(wafly[1].message), wafly[1]);

  console.log('--- automáticas como conversa ---');
  await DB.prepare("INSERT INTO msg_conversa (canal, contato, nome, grupo, ultima_em, previa, total, criado_em) VALUES ('whatsapp1','5588988880001','Ana S',0,?,'',1,?)").bind(new Date().toISOString(), new Date().toISOString()).run();
  const cv = (await DB.prepare("SELECT id FROM msg_conversa WHERE nome='Ana S'").first()).id;
  await DB.prepare("INSERT INTO msg_mensagem (conversa_id, canal, ext_id, direcao, texto, enviada_em) VALUES (?, 'whatsapp1', 'R1', 'entrada', 'Consegui entrar, obrigada!', ?)").bind(cv, new Date(Date.now() + 5000).toISOString()).run();
  await DB.prepare("INSERT INTO msg_sistema (tipo, whats_mascarado, estado, em) VALUES ('boas_vindas', '(88) 9****-0739', 'enviado', ?)").bind(new Date(Date.now() - 1000).toISOString()).run();
  let l = await le('/msg/sistema?dias=7', 'tk3.admin'); const linha = l.j.sistema.find((s) => s.tipo === 'boas_vindas' && /0001$/.test(s.whats)), velha = l.j.sistema.find((s) => /0739$/.test(s.whats));
  chk('lista traz nome e prévia, sem o número inteiro', linha && linha.nome === 'Ana Souza' && /^Oi, Ana!/.test(linha.previa) && !JSON.stringify(l.j).includes('88988880001') && !JSON.stringify(l.j).includes('8888880001'), linha);
  chk('mesma pessoa, mesmo grupo; pessoas diferentes, grupos diferentes', new Set(l.j.sistema.filter((s) => /0001$/.test(s.whats)).map((s) => s.grupo)).size === 1 && linha.grupo !== velha.grupo);
  chk('conversa só para Admin total', (await le('/msg/sistema/conversa?id=' + linha.id, 'tk3.rh')).s === 403);
  x = await le('/msg/sistema/conversa?id=' + linha.id, 'tk3.admin');
  chk('conversa: texto inteiro e a resposta da pessoa, em ordem', x.j.ok && x.j.itens.some((i) => i.auto && /Os cursos liberados/.test(i.texto)) && x.j.itens.at(-1).de === 'pessoa' && /Consegui entrar/.test(x.j.itens.at(-1).texto), x.j);
  chk('conversa não traz o número inteiro', !JSON.stringify(x.j).includes('8888880001'));
  x = await le('/msg/sistema/conversa?id=' + velha.id, 'tk3.admin');
  chk('envio antigo: boas-vindas mostram o texto padrão da época, marcado', x.j.itens.length === 1 && x.j.itens[0].padrao && /^Oi! Parabéns/.test(x.j.itens[0].texto), x.j);
  chk('mensagem que não existe: 404', (await le('/msg/sistema/conversa?id=99999', 'tk3.admin')).s === 404);
  chk('código nunca é guardado', W.sisTextoSemCodigo_('senha', 'seu código é 482913. Vale por 10 minutos') === 'seu código é ••••. Vale por 10 minutos' && W.sisTextoSemCodigo_('pdv_codigo', 'código *4821*') === 'código *••••*' && !/4821/.test(W.sisTextoSemCodigo_('pdv_outro', 'Seu codigo 4 8 2 1')) && W.sisTextoSemCodigo_('curso', 'Curso 2026') === 'Curso 2026' && !/4821/.test(W.sisTextoSemCodigo_('pdv_confirma', 'use 4821 para confirmar')));
  await DB.prepare("CREATE TABLE IF NOT EXISTS eq_pessoa (whats TEXT PRIMARY KEY, nome TEXT NOT NULL DEFAULT '', visto TEXT NOT NULL)").run();
  await DB.prepare('INSERT OR REPLACE INTO eq_pessoa (whats, nome, visto) VALUES (?, ?, ?)').bind('88988880739', 'Outra Pessoa', new Date().toISOString()).run();
  l = await le('/msg/sistema?dias=7', 'tk3.admin'); chk('envio antigo não ganha o nome de quem só tem o final igual', l.j.sistema.find((s) => /0739$/.test(s.whats)).nome === '');

  console.log('\n' + ok + ' ok, ' + falhas.length + ' falha(s)');
  if (falhas.length) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
