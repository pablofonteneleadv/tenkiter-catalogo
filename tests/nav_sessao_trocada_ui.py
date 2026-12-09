"""8.9.1 (AUD-0005): resposta de sessão que chega DEPOIS de trocar de conta (ou sair) não pode desenhar
nem gravar no aparelho as permissões da conta anterior. Controle: sem troca, a resposta é aplicada normalmente."""
import os, sys, json
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from mock import install
from playwright.sync_api import sync_playwright
BASE = os.environ.get('TK_BASE', 'http://localhost:8765/')
A = {'whatsapp': '88911111111', 'sessao': 'tkAAAA', 'nome': 'Conta A'}
B = {'whatsapp': '88922222222', 'sessao': 'tkBBBB', 'nome': 'Conta B'}
PERMS_A = ['catalogo_admin', 'gerir_acessos', 'dados_pessoais']
falhas = 0
def chk(nome, cond, det=''):
    global falhas
    falhas += 0 if cond else 1
    print(('  ✔ ' if cond else '  ✘ ') + nome + ('' if cond else ' — ' + str(det)), flush=True)

def rodar(p, trocar):
    b = p.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
    ctx.add_init_script("if(!sessionStorage.getItem('__ini')){sessionStorage.setItem('__ini','1');localStorage.setItem('tm_session',%s);localStorage.removeItem('tm_nav_perms');}" % json.dumps(json.dumps(A)))
    install(ctx, perms=[])
    pg = ctx.new_page(); erros = []; pg.on('pageerror', lambda e: erros.append(str(e)))
    presas = []
    def segura(route):
        corpo = route.request.post_data or ''
        if '"action":"sessao"' in corpo.replace(' ', '') and json.loads(corpo).get('sessao') == A['sessao']:
            presas.append(route); return
        route.fallback()
    pg.route('**/macros/s/**', segura)
    pg.goto(BASE + 'index.html'); pg.wait_for_timeout(1500)
    chk('a página pediu a sessão da conta A ao servidor' + (' (troca)' if trocar else ' (controle)'), len(presas) >= 1, len(presas))
    if trocar:
        pg.evaluate("s=>localStorage.setItem('tm_session',s)", json.dumps(B))
    for r in presas:
        r.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'usuario': {'permissoes': PERMS_A}}))
    pg.wait_for_timeout(700)
    cache = pg.evaluate("()=>JSON.parse(localStorage.getItem('tm_nav_perms')||'null')")
    if trocar:
        chk('resposta atrasada da conta A não é gravada para a conta B', not cache or 'gerir_acessos' not in (cache.get('p') or []), cache)
    else:
        chk('controle: sem troca, a resposta é aplicada e gravada', cache and cache.get('w') == A['whatsapp'] and 'gerir_acessos' in cache.get('p', []), cache)
    chk('sem erro de página', not erros, erros)
    ctx.close(); b.close()

with sync_playwright() as p:
    rodar(p, False)
    rodar(p, True)
print('FALHAS=%d' % falhas)
sys.exit(1 if falhas else 0)
