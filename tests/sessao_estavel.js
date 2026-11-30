// 8.6.3 (auditoria 30/11/2026) — sessão estável. Simula o Apps Script REAL: cada conferência devolve um código novo
// (tk3 com prazo de 30 dias contado daquele segundo). O site só pode trocar o código guardado quando o atual está perto
// de vencer (menos de 7 dias) ou não é tk3; login continua gravando direto. Nada sai para a rede.
const fs = require('fs'), path = require('path'), vm = require('vm');
let ok = 0, falhas = [];
const chk = (n, c, d) => { if (c) { ok++; console.log('  ✔ ' + n); } else { falhas.push(n); console.log('  ✘ ' + n + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : '')); } };

const loja = new Map(); let eventos = 0, conferencias = 0, resposta = null;
const W = '88999990001';
const tk3 = (dias) => 'tk3.' + W + '.' + (Math.floor(Date.now() / 1000) + Math.round(dias * 86400)) + '.' + 'a'.repeat(64);
const ctx = {
  console, JSON, Date, Math, String, Number, Array, Object, RegExp, Promise, setTimeout, clearTimeout, encodeURIComponent, decodeURIComponent, URL,
  localStorage: { getItem: (k) => (loja.has(k) ? loja.get(k) : null), setItem: (k, v) => loja.set(k, String(v)), removeItem: (k) => loja.delete(k) },
  location: { href: 'https://tenkitermodas.com.br/', hostname: 'tenkitermodas.com.br', search: '', pathname: '/' },
  navigator: { userAgent: 'teste' }, document: { addEventListener() {}, createElement: () => ({ style: {} }), head: { appendChild() {} }, getElementById: () => null, querySelector: () => null },
  Event: function (t) { this.type = t; }, CustomEvent: function (t) { this.type = t; },
  fetch: async (u, init) => {
    const b = JSON.parse((init && init.body) || '{}');
    if (b.action === 'sessao') { conferencias++; return { json: async () => resposta(b) }; }
    return { json: async () => ({ ok: true }) };
  },
};
ctx.window = ctx; ctx.window.addEventListener = (t) => {}; ctx.window.dispatchEvent = (e) => { if (e && e.type === 'tk:sessao') eventos++; };
ctx.history = { pushState() {}, back() {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'common.js'), 'utf8'), ctx, { filename: 'common.js' });

// Apps Script real (sem a 4.35): SEMPRE devolve um código novo.
const rotativo = () => ({ ok: true, usuario: { whatsapp: W, nome: 'Pablo', permissoes: ['gerir_acessos'] }, sessao: tk3(30) });

(async () => {
  const guardado = () => JSON.parse(loja.get('tm_session') || 'null');
  chk('a regra é exposta como TKSessao.precisaTrocar', typeof ctx.TKSessao.precisaTrocar === 'function');

  // 1) código atual com 20 dias: dez conferências seguidas não trocam nada nem avisam as outras telas
  const atual = tk3(20);
  loja.set('tm_session', JSON.stringify({ whatsapp: W, sessao: atual }));
  resposta = rotativo; eventos = 0;
  for (let i = 0; i < 10; i++) await ctx.conferirSessao();
  chk('10 conferências com o Apps Script trocando o código: o código guardado continua o mesmo', guardado().sessao === atual, guardado());
  chk('nenhum aviso de "sessão mudou" para Mensageiro/Equipe', eventos === 0, eventos);
  chk('as conferências aconteceram de verdade', conferencias === 10, conferencias);

  // 2) perto de vencer (3 dias): troca uma vez
  const velho = tk3(3); loja.set('tm_session', JSON.stringify({ whatsapp: W, sessao: velho })); eventos = 0;
  await ctx.conferirSessao();
  const novo = guardado().sessao;
  chk('com menos de 7 dias, a conferência renova o código', novo !== velho && ctx.sessaoDiasRestantes(novo) > 29, novo);
  chk('a renovação avisa as outras telas uma vez', eventos === 1, eventos);
  await ctx.conferirSessao(); await ctx.conferirSessao();
  chk('depois de renovado, para de trocar', guardado().sessao === novo && eventos === 1, { eventos });

  // 3) formatos antigos (tk2) migram para tk3 na primeira conferência
  loja.set('tm_session', JSON.stringify({ whatsapp: W, sessao: 'tk2.' + W + '.abc' }));
  await ctx.conferirSessao();
  chk('tk2 antigo vira tk3 na conferência', /^tk3\./.test(guardado().sessao), guardado());

  // 4) Apps Script 4.35 (devolve o mesmo código): nada muda
  const fixo = tk3(25); loja.set('tm_session', JSON.stringify({ whatsapp: W, sessao: fixo })); eventos = 0;
  resposta = (b) => ({ ok: true, usuario: { whatsapp: W, nome: 'Pablo', permissoes: [] }, sessao: b.sessao });
  await ctx.conferirSessao();
  chk('com o Apps Script 4.35 (mesmo código) nada é regravado', guardado().sessao === fixo && eventos === 0);

  // 5) sessão recusada continua saindo (segurança)
  resposta = () => ({ ok: false, sessaoInvalida: true, erro: 'Sessão expirada. Entre de novo.' });
  await ctx.conferirSessao();
  chk('sessão recusada pelo servidor continua sendo apagada', guardado() === null);

  // 6) login grava direto (inclusive por cima de uma sessão válida)
  loja.set('tm_session', JSON.stringify({ whatsapp: W, sessao: fixo }));
  ctx.salvarSessao(W, tk3(30));
  chk('login/troca de conta continua gravando direto', guardado().sessao !== fixo);

  // 7) regra pura
  const r = ctx.sessaoPrecisaTrocar;
  chk('regra: mesmo código nunca troca', r(fixo, fixo) === false);
  chk('regra: resposta sem código nunca troca', r(fixo, '') === false && r(fixo, undefined) === false);
  chk('regra: tk3 com 8 dias não troca; com 6 dias troca', r(tk3(8), tk3(30)) === false && r(tk3(6), tk3(30)) === true);
  chk('regra: tk3 vencido ou malformado troca', r(tk3(-1), tk3(30)) === true && r('tk3.x.y', tk3(30)) === true);

  console.log(ok + ' ok, ' + falhas.length + ' falhas');
  if (falhas.length) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
