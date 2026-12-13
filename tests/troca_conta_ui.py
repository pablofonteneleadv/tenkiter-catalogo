"""13/12/2026: trocar de conta no aparelho apaga o que era da conta anterior e recarrega a página (mensagens-troca-conta.js).
Sem servidor real: página mínima servida pelo próprio teste, com o mesmo arquivo do site."""
import os, pathlib
from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parent.parent
JS = (RAIZ / 'mensagens-troca-conta.js').read_text(encoding='utf-8')
HTML = '<!doctype html><html><head><meta charset="utf-8"></head><body><p id="x">ok</p><script>' + JS + '</script></body></html>'
ok = []; falhas = []
def chk(nome, cond, extra=''):
    (ok if cond else falhas).append(nome); print(('  ✔ ' if cond else '  ✘ ') + nome + ('' if cond else ' — ' + str(extra)), flush=True)

with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context()
    ctx.route('https://tk.teste/**', lambda r: r.fulfill(status=200, body=HTML, headers={'Content-Type': 'text/html; charset=utf-8'}))
    pg = ctx.new_page(); pg.goto('https://tk.teste/admin.html')
    pg.evaluate("""()=>{localStorage.setItem('tm_session',JSON.stringify({whatsapp:'88911110001',sessao:'tk3.a'}));
      localStorage.setItem('tm_nav_perms','{"x":1}');localStorage.setItem('tk_msg_direitos_v1','{"k":"a"}');
      localStorage.setItem('tk_aparelho_v1','aparelho');localStorage.setItem('tenkiter_fila_offline','[1]');}""")
    pg.reload(); pg.wait_for_timeout(300)
    chk('primeira conta: só anota, não apaga nada', pg.evaluate("localStorage.getItem('tk_conta_ultima')") == '88911110001' and pg.evaluate("localStorage.getItem('tm_nav_perms')") == '{"x":1}')
    # outra aba troca a conta (como o app faz ao trocar de usuário)
    pg2 = ctx.new_page(); pg2.goto('https://tk.teste/esteira.html')
    with pg.expect_navigation(timeout=5000):
        pg2.evaluate("localStorage.setItem('tm_session',JSON.stringify({whatsapp:'88922220002',sessao:'tk3.b'}))")
    pg.wait_for_timeout(300)
    chk('troca de conta: recarrega a página', True)
    chk('permissões e telas guardadas da conta anterior são apagadas', pg.evaluate("localStorage.getItem('tm_nav_perms')") is None and pg.evaluate("localStorage.getItem('tk_msg_direitos_v1')") is None)
    chk('mantém a sessão nova, o aparelho e a fila offline', '88922220002' in (pg.evaluate("localStorage.getItem('tm_session')") or '') and pg.evaluate("localStorage.getItem('tk_aparelho_v1')") == 'aparelho' and pg.evaluate("localStorage.getItem('tenkiter_fila_offline')") == '[1]')
    chk('anota a conta nova', pg.evaluate("localStorage.getItem('tk_conta_ultima')") == '88922220002')
    n = []; pg.on('framenavigated', lambda f: n.append(1))
    pg.reload(); pg.wait_for_timeout(800)
    chk('mesma conta: não recarrega de novo (sem laço)', len(n) == 1, n)
    pg.evaluate("localStorage.removeItem('tm_session')"); pg.reload(); pg.wait_for_timeout(300)
    chk('sem conta (saiu): nada é apagado nem recarregado', pg.evaluate("localStorage.getItem('tk_aparelho_v1')") == 'aparelho')
    b.close()
print(('OK ' if not falhas else '') + f'{len(ok)} ok, {len(falhas)} falhas')
if falhas: raise SystemExit(1)
