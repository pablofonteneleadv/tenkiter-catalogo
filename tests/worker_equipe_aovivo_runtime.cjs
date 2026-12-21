/* 8.8.0 — Equipe AO VIVO no runtime Cloudflare local (Miniflare: Worker real + Durable Object SQLite).
 * Canal próprio da Equipe, separado do das Mensagens: ticket só com a permissão da Equipe, origem, assinatura, replay,
 * protocolo próprio (tk-eq), aviso só com {tipo, seq} e escrita na Equipe avisando na hora. Nada sai para a Internet. */
const assert = require('node:assert/strict'), path = require('node:path');
const { Miniflare } = require('../instagram-worker/node_modules/miniflare');
(async () => {
  const raiz = path.resolve(__dirname, '../instagram-worker');
  let permissoes = ['equipe_gestao'];
  const mf = new Miniflare({
    name: 'teste-equipe-aovivo', modules: true, modulesRules: [{ type: 'ESModule', include: ['**/*.js'] }],
    script: `import worker from './worker.js';export {MensagensAoVivo} from './mensagens-aovivo.js';export {EquipeAoVivo} from './equipe-aovivo.js';export default {async fetch(req,env,ctx){const u=new URL(req.url);if(u.pathname==='/teste/sinal-msg'){await env.MSG_EVENTOS.get(env.MSG_EVENTOS.idFromName('whatsapp1')).avisar();return new Response('ok')}return worker.fetch(req,env,ctx)}}`,
    scriptPath: path.join(raiz, 'teste-entry-equipe.js'), modulesRoot: raiz,
    compatibilityDate: '2025-01-01', compatibilityFlags: ['web_socket_auto_reply_to_close'], d1Databases: ['DB'], kvNamespaces: ['CACHE'], r2Buckets: ['MIDIA'],
    durableObjects: { MSG_EVENTOS: { className: 'MensagensAoVivo', useSQLite: true }, EQ_EVENTOS: { className: 'EquipeAoVivo', useSQLite: true } },
    bindings: { API_URL: 'https://backend.test', ORIGENS: 'https://painel.test' },
    outboundService: async (req) => { assert.equal(new URL(req.url).hostname, 'backend.test', 'Rede só backend simulado'); return Response.json({ ok: true, usuario: { nome: 'Ana Teste', permissoes, perfis: [] } }); },
  });
  try {
    const H = (sessao = 'tk3.teste-equipe') => ({ Origin: 'https://painel.test', 'X-TK-Whats': '88999999999', 'X-TK-Sessao': sessao, 'Content-Type': 'application/json' });
    const ticket = (h = H()) => mf.dispatchFetch('https://worker.test/equipe/tempo-real/ticket', { method: 'POST', headers: h, body: '{}' });
    assert.equal((await ticket({ Origin: 'https://painel.test' })).status, 401, 'Sem sessão não há ticket');
    let r = await ticket(); assert.equal(r.status, 200); const j = await r.json();
    assert.equal(j.ok, true); assert.equal(j.socketUrl, 'wss://worker.test/equipe-tempo-real'); assert(!JSON.stringify(j).includes('tk3.teste-equipe'), 'Ticket não carrega a sessão');
    const ws = (t, { origin = 'https://painel.test', query = '', proto = 'tk-eq', rota = '/equipe-tempo-real' } = {}) => mf.dispatchFetch('https://worker.test' + rota + query, { headers: { Upgrade: 'websocket', Origin: origin, 'Sec-WebSocket-Protocol': proto + ', tk-ticket.' + t } });
    assert.equal((await ws(j.token, { origin: 'https://invasor.test' })).status, 403, 'Origem de fora recusada');
    assert.equal((await ws(j.token, { query: '?x=1' })).status, 403, 'Sem parâmetros na URL do socket');
    assert.equal((await ws(j.token + 'x')).status, 401, 'Assinatura adulterada');
    assert.equal((await ws(j.token, { proto: 'tk-msg' })).status, 401, 'Protocolo das Mensagens não abre a Equipe');
    assert.equal((await ws(j.token, { proto: 'tk-msg', rota: '/msg/tempo-real' })).status, 401, 'Ticket da Equipe não abre o canal das Mensagens');
    assert.equal((await mf.dispatchFetch('https://worker.test/equipe-tempo-real')).status, 426);
    const resp = await ws(j.token); assert.equal(resp.status, 101); assert.equal(resp.headers.get('Sec-WebSocket-Protocol'), 'tk-eq');
    const sock = resp.webSocket, recebidos = []; sock.accept(); sock.addEventListener('message', (e) => recebidos.push(JSON.parse(e.data)));
    const esperar = async (fn) => { for (let i = 0; i < 400; i++) { if (await fn()) return; await new Promise((ok) => setTimeout(ok, 10)); } throw Error('Evento não recebido'); };
    await esperar(() => recebidos.length); assert.deepEqual(Object.keys(recebidos[0]).sort(), ['seq', 'tipo']);
    assert.equal((await ws(j.token)).status, 409, 'Ticket não pode ser reutilizado');
    sock.send('{"tipo":"ping"}'); await esperar(() => recebidos.some((x) => x.tipo === 'pong'));
    // escrita na Equipe avisa na hora; o aviso não leva conteúdo
    const antes = recebidos.filter((x) => x.tipo === 'atualizar').at(-1).seq;
    r = await mf.dispatchFetch('https://worker.test/equipe/mensagem', { method: 'POST', headers: H(), body: JSON.stringify({ sala: 'geral', texto: 'segredo da loja' }) });
    assert.equal(r.status, 200, 'Mensagem no Geral gravada'); await r.arrayBuffer();
    await esperar(() => recebidos.some((x) => x.tipo === 'atualizar' && x.seq > antes));
    assert(!JSON.stringify(recebidos).includes('segredo'), 'Socket não carrega o texto');
    assert(recebidos.every((x) => Object.keys(x).every((k) => ['tipo', 'seq'].includes(k))), 'Só tipo e seq');
    // canais independentes: aviso das Mensagens não chega à Equipe
    const seq = recebidos.filter((x) => x.tipo === 'atualizar').at(-1).seq;
    await (await mf.dispatchFetch('https://worker.test/teste/sinal-msg')).arrayBuffer(); await new Promise((ok) => setTimeout(ok, 60));
    assert.equal(recebidos.filter((x) => x.tipo === 'atualizar').at(-1).seq, seq, 'Canal das Mensagens não mexe na Equipe');
    // leitura não avisa ninguém (só escrita)
    await (await mf.dispatchFetch('https://worker.test/equipe/inicio', { headers: H() })).arrayBuffer(); await new Promise((ok) => setTimeout(ok, 60));
    assert.equal(recebidos.filter((x) => x.tipo === 'atualizar').at(-1).seq, seq, 'Leitura não gera aviso');
    // escrita recusada (texto vazio) não acorda ninguém
    // 21/12/2026: lê a resposta na hora. Antes ela ficava parada 60 ms antes do r.json() e, numa execução do CI (18/12),
    // o corpo chegou inutilizável ("Body has already been read"). Toda resposta deste teste agora é lida ou descartada na hora.
    r = await mf.dispatchFetch('https://worker.test/equipe/mensagem', { method: 'POST', headers: H(), body: JSON.stringify({ sala: 'geral', texto: '' }) });
    const vazia = await r.json(); await new Promise((ok) => setTimeout(ok, 60));
    assert.notEqual(vazia.ok, true, 'Mensagem vazia é recusada');
    assert.equal(recebidos.filter((x) => x.tipo === 'atualizar').at(-1).seq, seq, 'Escrita recusada não gera aviso');
    // sem a permissão da Equipe não há ticket
    permissoes = []; assert.equal((await ticket(H('tk3.sem-equipe'))).status, 403, 'Sem acesso à Equipe não recebe ticket');
    sock.close();
    console.log('Equipe ao vivo runtime: ticket com permissão, origem, assinatura, replay, protocolo próprio, canal separado das Mensagens, aviso só com tipo/seq e escrita avisando na hora aprovados.');
  } finally { await mf.dispose(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
