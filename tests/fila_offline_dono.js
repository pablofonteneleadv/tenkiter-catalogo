/* Fila real de common.js. Armazenamento, relógio, login e rede simulados. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

(async () => {
  const js = fs.readFileSync(path.join(__dirname, '..', 'common.js'), 'utf8');
  const inicio = js.indexOf('function getFilaOffline('), fim = js.indexOf('const LOJA=', inicio);
  assert.ok(inicio >= 0 && fim > inicio, 'Não encontrei a fila offline em common.js');
  const fonte = js.slice(inicio, fim);
  const chave = 'tenkiter_fila_offline';
  const A = '5588999999999', B = '5588988888888';
  let agora = Math.floor(Date.now() / 1000);
  const tk3 = (dono, prazo) => 'tk3.' + dono + '.' + prazo + '.simulada';
  const antigo = tk3(A, agora + 10), a = tk3(A, agora + 3600), b = tk3(B, agora + 3600);
  const a2 = 'tk2.' + A + '.simulada', b2 = 'tk2.' + B + '.simulada';
  const lote = { action: 'bulkUpdate', pin: antigo, funcionario: 'Teste A', opId: 'lote-1' };

  function cenario() {
    const dados = new Map();
    const localStorage = {
      getItem(k) { return dados.has(k) ? dados.get(k) : null; },
      setItem(k, v) { dados.set(k, String(v)); },
      removeItem(k) { dados.delete(k); }
    };
    const f = {
      envios: [],
      entrar(whatsapp, token) { this.atual = token; this.sessao = { whatsapp, token }; },
      fila() { return JSON.parse(localStorage.getItem(chave) || '[]'); },
      responder(corpo) { return corpo.pin === antigo ? { ok: false, sessaoInvalida: true } : { ok: true }; }
    };
    const ctx = vm.createContext({
      API_URL: 'https://fila.invalid', localStorage,
      Date: class extends Date { static now() { return agora * 1000; } },
      logDebug_() {},
      credencialAdmin: () => f.atual,
      getSessao: () => f.sessao,
      async fetch(url, op) {
        const corpo = JSON.parse(op.body);
        f.envios.push(corpo);
        const resposta = await f.responder(corpo);
        return { ok: true, json: async () => resposta };
      }
    });
    vm.runInContext('globalThis.window = globalThis;\n' + fonte, ctx, { filename: 'common.js' });
    f.guardar = ctx.enfileirarAcaoOffline;
    f.sincronizar = ctx.sincronizarFilaOffline;
    f.enviar = ctx.enviarComFila;
    return f;
  }

  async function exigirBloqueio(f, caso) {
    const antes = f.fila();
    assert.ok(antes.length > 0, caso + ': fila de teste vazia');
    const r = await f.sincronizar();
    assert.equal(f.envios.filter(c => c.pin === b || c.sessao === b || c.pin === b2 || c.sessao === b2).length, 0, caso + ': usou a credencial de B');
    assert.equal(f.envios.length, 0, caso + ': houve POST antes da autorização');
    assert.deepEqual(f.fila(), antes, caso + ': perdeu ou alterou item guardado');
    assert.equal(r.enviados, 0, caso);
    assert.equal(r.restantes, antes.length, caso);
    assert.equal(r.bloqueio, 'identidade', caso);
  }

  // Regressão principal: A enfileira, sua sessão vence e B entra no mesmo aparelho.
  const f = cenario();
  f.entrar(A, antigo);
  assert.equal(f.guardar(lote), 1);
  agora += 60;
  f.entrar(B, b);
  await exigirBloqueio(f, 'tk3 de A expirado com B logado');

  // O próprio dono volta com sessão renovada. Apenas um POST, inclusive com chamadas concorrentes.
  f.entrar(A, a);
  const [ok, paralelo] = await Promise.all([f.sincronizar(), f.sincronizar()]);
  assert.equal(paralelo.ocupado, true);
  assert.equal(ok.enviados, 1);
  assert.equal(ok.restantes, 0);
  assert.deepEqual(f.fila(), []);
  await f.sincronizar();
  assert.deepEqual(f.envios, [{ ...lote, pin: a }], 'A ação deve sair uma única vez com a sessão renovada de A');

  // Ambos os formatos são reconhecidos, inclusive na mudança de tk2 para tk3.
  const legado = cenario();
  legado.entrar(A, a2);
  legado.guardar({ action: 'bulkUpdate', pin: a2 });
  legado.entrar(B, b);
  await exigirBloqueio(legado, 'tk2 de A com tk3 de B');
  legado.entrar(A, a2);
  assert.equal((await legado.sincronizar()).enviados, 1);
  assert.deepEqual(legado.envios, [{ action: 'bulkUpdate', pin: a2 }]);

  // Identidade conferida novamente a cada item, mesmo se o login mudar durante o primeiro POST.
  const m = cenario();
  const editar = { action: 'editarProduto', pin: a2, sessao: antigo, whatsapp: '(88) 99999-9999', funcionario: 'Teste A', opId: 'edicao-1' };
  m.entrar(A, a);
  m.guardar(editar);
  m.guardar(lote);
  const segundo = m.fila().slice(1);
  m.responder = () => { m.entrar(B, b); return { ok: true }; };
  const parcial = await m.sincronizar();
  assert.equal(parcial.enviados, 1);
  assert.equal(parcial.restantes, 1);
  assert.equal(parcial.bloqueio, 'identidade');
  assert.deepEqual(m.envios, [{ ...editar, pin: a, sessao: a }], 'Renovar pin e sessao juntos, preservando os demais campos');
  assert.deepEqual(m.fila(), segundo, 'O segundo item precisa continuar intacto');

  // Origens desconhecidas, malformadas ou contraditórias nunca autorizam envio.
  for (const [nome, campos, atual = a] of [
    ['sem credencial', {}],
    ['PIN legado', { pin: '1234' }],
    ['versão desconhecida', { pin: 'tk1.' + A + '.antiga' }],
    ['tk2 incompleto', { pin: 'tk2.' + A + '.' }],
    ['tk3 incompleto', { pin: 'tk3.' + A + '.1234567890' }],
    ['tk3 sem assinatura', { pin: 'tk3.' + A + '.1234567890.' }],
    ['tk3 com prazo inválido', { pin: 'tk3.' + A + '.invalido.assinatura' }],
    ['tk3 com parte extra', { pin: a + '.extra' }],
    ['pin e sessao de donos distintos', { pin: a, sessao: b }],
    ['sessao desconhecida junto de pin válido', { pin: a, sessao: 'desconhecida' }],
    ['whatsapp de outro dono', { pin: a, whatsapp: B }],
    ['sessão atual vencida', { pin: a2 }, antigo],
    ['sessão atual desconhecida', { pin: a2 }, 'tk9.' + A + '.teste'],
    ['sem login atual', { pin: a2 }, '']
  ]) {
    const t = cenario();
    t.entrar(A, atual);
    t.guardar({ action: 'bulkUpdate', ...campos });
    await exigirBloqueio(t, nome);
  }

  const conflito = cenario();
  conflito.entrar(A, a);
  conflito.sessao.whatsapp = B;
  conflito.guardar(lote);
  await exigirBloqueio(conflito, 'WhatsApp do login contradiz credencialAdmin');

  // Recusa e resultado incerto não descartam o original nem fazem uma segunda tentativa.
  for (const [nome, responder, bloqueio] of [
    ['acesso recusado', () => ({ ok: false, sessaoInvalida: true }), 'acesso'],
    ['permissão recusada', () => ({ ok: false, semPermissao: true }), 'acesso'],
    ['resposta inconclusiva', () => ({}), 'incerto'],
    ['falha de rede', () => { throw new Error('offline'); }, 'incerto']
  ]) {
    const t = cenario();
    t.entrar(A, a);
    t.guardar(editar);
    const antes = t.fila();
    t.responder = responder;
    const r = await t.sincronizar();
    assert.equal(r.enviados, 0, nome);
    assert.equal(r.restantes, 1, nome);
    assert.equal(r.bloqueio, bloqueio, nome);
    assert.deepEqual(t.fila(), antes, nome + ': original alterado');
    assert.deepEqual(t.envios, [{ ...editar, pin: a, sessao: a }], nome + ': tentativa duplicada ou credencial incorreta');
  }

  // Enfileiramento offline original continua funcionando.
  const off = cenario();
  off.entrar(A, a);
  off.responder = () => { throw new Error('offline'); };
  const pendente = { action: 'bulkUpdate', pin: a, opId: 'offline-1' };
  assert.equal((await off.enviar(pendente)).enfileirado, true);
  assert.deepEqual(off.fila().map(i => i.corpo), [pendente]);
  off.envios.length = 0;
  off.responder = () => ({ ok: true });
  assert.equal((await off.sincronizar()).enviados, 1);
  assert.deepEqual(off.envios, [pendente]);
  assert.deepEqual(off.fila(), []);

  console.log('OK: fila offline respeita o dono, preserva pendências e não repete o POST na sincronização.');
})().catch(e => { console.error(e); process.exit(1); });
