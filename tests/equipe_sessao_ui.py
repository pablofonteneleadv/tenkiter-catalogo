"""29/11/2026 (relato do Pablo): a Equipe abria com "Entre na sua conta" mesmo com a conta conectada e só funcionava depois de
passar pela Gestão. A tela precisa se recuperar sozinha: renovar a sessão e tentar de novo, sem mostrar o pedido de login.
Servidor da Equipe e Apps Script SIMULADOS; nada sai da máquina."""
import json, os, sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get('TK_BASE', 'http://127.0.0.1:8777/')
OK, BAD = [], []
def chk(n, c, e=''):
    (OK if c else BAD).append(n); print(('  ✔ ' if c else '  ✘ ') + n + ((' — ' + str(e)[:300]) if (e and not c) else ''), flush=True)

INICIO = {'ok': True, 'eu': {'whats': '88999990001', 'nome': 'Pablo', 'admin': True, 'publica': True, 'gestao': True},
          'comunicados': [{'id': 1, 'autor': 'Karla', 'meu': False, 'podeEditar': True, 'editado': '', 'titulo': 'Horário de sábado', 'texto': 'Abre às 8h.', 'importante': False, 'em': '2026-11-29T12:00:00Z', 'lido': False, 'lidos': 0, 'total': 3, 'confirmado': False, 'duvidaPendente': False, 'assinaturas': 0, 'anexo': ''}],
          'salas': [{'id': 'geral', 'tipo': 'grupo', 'nome': 'Geral (toda a equipe)', 'ultima': None, 'naoLidas': 0}], 'pessoas': []}

def montar(ctx, st):
    def equipe(route):
        req = route.request; tok = req.headers.get('x-tk-sessao', '')
        st['tokens'].append(tok)
        if tok == 'tk2.velha': return route.fulfill(status=401, content_type='application/json', body=json.dumps({'ok': False, 'erro': 'Entre na sua conta de administrador.'}))
        p = req.url.split('?')[0].rsplit('/equipe', 1)[1]
        body = INICIO if p == '/inicio' else {'ok': True, 'tarefas': [], 'hoje': '2026-11-29'} if p == '/tarefas' else {'ok': True, 'duvidas': []} if p == '/duvidas' else {'ok': True}
        return route.fulfill(status=200, content_type='application/json', body=json.dumps(body))
    def gas(route):
        b = json.loads(route.request.post_data or '{}') if route.request.method == 'POST' else {}
        if b.get('action') == 'sessao':
            st['conferiu'] += 1
            if st.get('invalida'): return route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': False, 'sessaoInvalida': True}))
            return route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'usuario': {'whatsapp': '88999990001', 'nome': 'Pablo', 'permissoes': ['gerir_acessos']}, 'sessao': 'tk2.nova'}))
        return route.fulfill(status=200, content_type='application/json', body='{"ok":false}')
    ctx.route('**/equipe/**', equipe)
    ctx.route('**/script.google.com/**', gas)

with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox'])
    print('== Sessão velha guardada: renova e entra sozinha ==')
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
    ctx.add_init_script("localStorage.setItem('tm_session', JSON.stringify({whatsapp:'88999990001',sessao:'tk2.velha'}));")
    st = {'tokens': [], 'conferiu': 0}; montar(ctx, st)
    pg = ctx.new_page(); vistos = []
    pg.on('console', lambda m: None)
    pg.goto(BASE + 'equipe.html')
    # observa a tela desde o início: o pedido de login nunca pode aparecer
    pg.evaluate("window.__viuLogin=false;new MutationObserver(()=>{if(document.body.innerText.includes('Entre na sua conta'))window.__viuLogin=true}).observe(document.body,{childList:true,subtree:true,characterData:true})")
    pg.wait_for_selector('[data-comunicado="1"]', timeout=15000)
    chk('com a sessão velha, a Equipe renova e mostra os comunicados', pg.locator('[data-comunicado="1"]').count() == 1)
    chk('o pedido de login não aparece no caminho', not pg.evaluate('window.__viuLogin'))
    chk('conferiu a sessão uma vez e usou a sessão nova', st['conferiu'] >= 1 and 'tk2.nova' in st['tokens'], st)
    ctx.close()

    print('== Sessão realmente inválida: aí sim pede para entrar ==')
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
    ctx.add_init_script("localStorage.setItem('tm_session', JSON.stringify({whatsapp:'88999990001',sessao:'tk2.velha'}));")
    st = {'tokens': [], 'conferiu': 0, 'invalida': True}; montar(ctx, st)
    pg = ctx.new_page(); pg.goto(BASE + 'equipe.html'); pg.wait_for_selector('main .card', timeout=15000)
    chk('sessão inválida de verdade: mostra "Entre na sua conta" e nenhum dado da Equipe', 'Entre na sua conta' in pg.inner_text('main') and pg.locator('[data-comunicado]').count() == 0)
    ctx.close()

    print('== Sessão chega depois que a tela abriu ==')
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
    st = {'tokens': [], 'conferiu': 0}; montar(ctx, st)
    pg = ctx.new_page(); pg.goto(BASE + 'equipe.html'); pg.wait_for_timeout(800)
    pg.evaluate("salvarSessao('88999990001','tk2.boa')")
    pg.wait_for_selector('[data-comunicado="1"]', timeout=15000)
    chk('quando a conta entra, a Equipe carrega sozinha (sem passar pela Gestão)', pg.locator('[data-comunicado="1"]').count() == 1)
    ctx.close(); b.close()
print(f'\nOK={len(OK)} FALHAS={len(BAD)} {BAD}')
sys.exit(1 if BAD else 0)
