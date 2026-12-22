/* Campainha do ERP (/avisos/tocar e /avisos/estado): só assunto e hora; e as telas tocam só quando gravam. */
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert'), { pathToFileURL } = require('url');
const raiz = path.join(__dirname, '..'), le = f => fs.readFileSync(path.join(raiz, f), 'utf8').replace(/\r\n/g, '\n');
let ok = 0; const t = async (n, f) => { await f(); ok++; console.log('ok', n); };
(async () => {
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'avisos-')), 'worker.mjs'); fs.writeFileSync(tmp, le('instagram-worker/worker.js'));
  const { rotaAvisos_ } = await import(pathToFileURL(tmp).href), cfg = new Map(); let gravou = 0;
  const env = { DB: { prepare: sql => { let a = []; return { bind(...x) { a = x; return this; },
    async first() { return cfg.has(a[0]) ? { valor: cfg.get(a[0]) } : null; },
    async all() { return { results: [...cfg].filter(([k]) => sql.includes("'" + k + "'")).map(([chave, valor]) => ({ chave, valor })) }; },
    async run() { gravou++; cfg.set(a[0], a[1]); } }; } } };
  const J = (c, s = 200) => ({ c, s }), u = p => new URL('https://x' + p);
  const toca = (corpo, em, method = 'POST') => rotaAvisos_(env, { method, text: async () => typeof corpo === 'string' ? corpo : JSON.stringify(corpo) }, u('/avisos/tocar'), J, em);
  const estado = () => rotaAvisos_(env, { method: 'GET' }, u('/avisos/estado'), J);
  await t('sem toque, estado vazio', async () => assert.deepEqual((await estado()).c, { ok: true, mudou: {} }));
  await t('toque grava a hora', async () => { assert.equal((await toca({ assunto: 'pessoas' }, 5000)).c.ok, true); assert.deepEqual((await estado()).c.mudou, { pessoas: 5000 }); });
  await t('toques colados viram um; o seguinte conta', async () => { const n = gravou; await toca({ assunto: 'pessoas' }, 5100); assert.equal(gravou, n); await toca({ assunto: 'pessoas' }, 5400); assert.equal((await estado()).c.mudou.pessoas, 5400); });
  await t('assunto desconhecido, corpo ruim ou grande são recusados', async () => { for (const c of [{ assunto: 'zernio_chave' }, {}, 'x', 'null', '[]', { assunto: 'pessoas', x: 'a'.repeat(300) }]) assert.equal((await toca(c, 9000)).s, 400); });
  await t('estado não devolve outra configuração', async () => { cfg.set('zernio_chave', 'segredo'); assert.ok(!JSON.stringify((await estado()).c).includes('segredo')); });
  await t('método errado é recusado', async () => assert.equal((await toca({ assunto: 'pessoas' }, 1, 'GET')).s, 405));
  // telas: executa a função real
  const h = le('treinamentos.html'), i = h.indexOf('function avisarErp_('), f = h.indexOf('function permObj('), tocou = [];
  const tela = resp => Function('submitResult', 'state', 'INSTAGRAM_URL', 'fetch', h.slice(i, f) + ';return acessosReq')(async () => resp, { user: { whatsapp: 'w', password: 's' } }, 'https://w', async (url, o) => { tocou.push(o.body); });
  await t('acessos: gravou toca; leitura e recusa não', async () => {
    for (const a of ['acessos_status', 'acessos_perfil', 'acessos_permissao', 'acessos_criar', 'acessos_excluir', 'acessos_nome_erp', 'acessos_modelos_salvar', 'alterar_status_user']) await tela({ ok: true })({ action: a, whatsappAlvo: '85988880000' });
    assert.equal(tocou.length, 8); assert.ok(tocou.every(x => x === '{"assunto":"pessoas"}'));
    await tela({ ok: true })({ action: 'acessos_listar' }); await tela({ ok: false })({ action: 'acessos_status' }); assert.equal(tocou.length, 8);
  });
  await t('acessos: resposta volta igual', async () => assert.deepEqual(await tela({ ok: true, x: 1 })({ action: 'acessos_status' }), { ok: true, x: 1 }));
  await t('currículos: situação toca, no fim', async () => assert.match(le('curriculos.html'), /finally \{ if \(action === 'curriculos_atualizar'\) avisarErp_\(\);/));
  console.log(ok + ' ok'); fs.rmSync(path.dirname(tmp), { recursive: true });
})().catch(e => { console.error('FALHOU', e.message); process.exit(1); });
