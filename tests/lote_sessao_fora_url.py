"""AUD-0006 (8.11.0): a edição em lote do catálogo não leva sessão/telefone no endereço e o Admin não adota sessão da URL.
Serviços simulados (tests/mock.py). Uso: python3 tests/lote_sessao_fora_url.py [--before]  (--before roda contra o HEAD para provar a falha)."""
import sys, threading, http.server, subprocess, json
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from mock import install, SESSION
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BEFORE = '--before' in sys.argv


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw): super().__init__(*a, directory=str(ROOT), **kw)
    def log_message(self, *a): pass
    def do_GET(self):
        name = self.path.split('?')[0].lstrip('/')
        if BEFORE and name in ('admin.html', 'index.html', 'catalogo.js'):
            r = subprocess.run(['git', 'show', 'origin/main:' + name], cwd=ROOT, capture_output=True, check=True)
            self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8' if name.endswith('.html') else 'text/javascript; charset=utf-8'); self.end_headers(); self.wfile.write(r.stdout); return
        return super().do_GET()


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{server.server_port}/'
import mock
mock.BASE_LOCAL = BASE
checks = 0


def chk(name, value, extra=''):
    global checks
    assert value, name + (' — ' + str(extra) if extra else '')
    checks += 1; print('OK', name, flush=True)


def ctx_novo(browser, logado=True):
    ctx = browser.new_context(viewport={'width': 412, 'height': 915}, is_mobile=True, has_touch=True, service_workers='block')
    if logado: ctx.add_init_script(SESSION)
    st = install(ctx, versao='4.28', ia=False)
    return ctx, st


def bulk_calls(pg):
    calls = []
    def req(r):
        if r.method == 'POST' and 'bulkUpdate' in (r.post_data or ''): calls.append(json.loads(r.post_data))
    pg.on('request', req)
    return calls


with sync_playwright() as p:
    b = p.chromium.launch()
    # 1) catálogo → Admin: o endereço leva só a seleção e a ação
    ctx, st = ctx_novo(b)
    pg = ctx.new_page(); pg.set_default_timeout(15000)
    navs = []
    pg.on('request', lambda r: navs.append(r.url) if r.is_navigation_request() else None)
    pg.goto(BASE + 'index.html'); pg.wait_for_selector('#grid .card[data-id]')
    ids = [str(x['ID']) for x in st['produtos'] if x['Status'] == 'Ativo'][:2]
    pg.evaluate('(ids)=>{salvarSacola(ids); atualizarSacolaHeader_(); atualizarBarraFiltros_();}', ids)
    pg.locator('#btn-lote-menu').click()
    pg.locator('#lote-menu [data-lote="btn-bulk-preco"]').click()
    pg.wait_for_url('**/admin.html**')
    alvo = [u for u in navs if '/admin.html' in u][0]
    chk('catálogo leva lote e ação para o Admin', 'lote=' in alvo and 'acao=btn-bulk-preco' in alvo, alvo)
    chk('endereço do lote não tem sessão nem telefone', 'sessao=' not in alvo and 'whatsapp=' not in alvo and 'tk2.' not in alvo, alvo)
    ctx.close()

    # 2) link antigo com credencial, sem sessão no aparelho: some do endereço e NÃO é adotado
    ctx, st = ctx_novo(b, logado=False)
    pg = ctx.new_page(); pg.set_default_timeout(15000)
    pg.goto(BASE + 'admin.html?lote=1&acao=btn-bulk-preco&sessao=tk2.segredo.velho&whatsapp=88911112222')
    pg.wait_for_timeout(300)
    chk('Admin tira sessão/telefone do endereço logo ao abrir', 'sessao=' not in pg.url and 'whatsapp=' not in pg.url, pg.url)
    chk('Admin não adota a sessão que veio pela URL', pg.evaluate("() => localStorage.getItem('tm_session')") in (None, ''), pg.evaluate("() => localStorage.getItem('tm_session')"))
    pg.wait_for_selector('#login-overlay.visivel')
    chk('sem sessão, o Admin pede login (não age pelo endereço)', pg.locator('#login-overlay.visivel').count() == 1)
    ctx.close()

    # 3) "novidade" grava direto: com sessão, pede confirmação; recusar não grava nada
    ctx, st = ctx_novo(b)
    pg = ctx.new_page(); pg.set_default_timeout(15000)
    calls = bulk_calls(pg); dialogos = []
    def ao_dialogo(d):
        dialogos.append(d.message); d.dismiss()
    pg.on('dialog', ao_dialogo)
    ids = [str(x['ID']) for x in st['produtos'] if x['Status'] == 'Ativo'][:2]
    pg.goto(BASE + 'admin.html?lote=' + ','.join(ids) + '&acao=btn-bulk-novidade')
    pg.wait_for_selector('#lista-produtos .produto')
    pg.wait_for_function('() => !/lote=/.test(location.search)', timeout=20000)
    pg.wait_for_timeout(800)
    chk('marcar novidade pelo link pede confirmação com a quantidade', any('Marcar 2 produtos como novidade?' in m for m in dialogos), dialogos)
    chk('recusar a confirmação não grava nada', not calls, calls)
    ctx.close()

    # 4) ação fora da lista permitida: nada acontece e o endereço é limpo
    ctx, st = ctx_novo(b)
    pg = ctx.new_page(); pg.set_default_timeout(15000)
    calls = bulk_calls(pg); dialogos = []
    pg.on('dialog', lambda d: (dialogos.append(d.message), d.dismiss()))
    pg.goto(BASE + 'admin.html?lote=' + ','.join(ids) + '&acao=btn-bulk-excluirtudo')
    pg.wait_for_selector('#lista-produtos .produto'); pg.wait_for_timeout(1500)
    chk('ação desconhecida é ignorada (sem diálogo nem gravação) e o endereço é limpo', not calls and not dialogos and 'lote=' not in pg.url, [calls, dialogos, pg.url])
    ctx.close()
    b.close()
print(f'{checks} ok')
