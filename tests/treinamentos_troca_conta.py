"""AUD-0007 (8.11.0): em Treinamentos, a resposta atrasada da conta A não entra na tela da conta B (sair → entrar com outra
conta pelo caminho real da página) e a lista vazia do servidor protegido não vira manuais-semente.
Serviços simulados (tests/mock.py; o servidor responde A depois que B já entrou). Uso: python3 tests/treinamentos_troca_conta.py [--before]"""
import sys, json, threading, http.server, subprocess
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
        if BEFORE and name == 'treinamentos.html':
            r = subprocess.run(['git', 'show', 'origin/main:' + name], cwd=ROOT, capture_output=True, check=True)
            self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.end_headers(); self.wfile.write(r.stdout); return
        return super().do_GET()


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{server.server_port}/'
import mock
mock.BASE_LOCAL = BASE
OK, BAD = [], []


def chk(n, c, e=''):
    (OK if c else BAD).append(n); print(('  ✔ ' if c else '  ✘ ') + n + ((' — ' + str(e)) if (e and not c) else ''), flush=True)


USR_B = {'whatsapp': '88900000002', 'name': 'Bruna Conta B', 'nome': 'Bruna Conta B', 'level': 1, 'permissoes': ['portal', 'manual_1'], 'perfil': 'Estagiário'}


def conteudo(titulo):
    return {'ok': True, 'manuais': [{'id': '1', 'titulo': titulo, 'blurb': 'resumo', 'nivelMinimo': 1, 'ordem': 1, 'liberado': True,
            'parts': [{'title': 'Parte', 'chapters': [{'title': 'Cap', 'id': 'cap-1', 'hash': 'h1', 'blocks': [{'type': 'p', 'text': titulo}]}]}]}], 'provas': {}}


with sync_playwright() as p:
    b = p.chromium.launch()

    # 1) A sai com o pedido dela ainda no ar; B entra; a resposta de A chega depois
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, service_workers='block')
    ctx.add_init_script(SESSION)
    install(ctx, perms=['portal', 'manual_1', 'avaliacoes', 'cliente'], versao='3.7', protegido=True)
    segurados, conta = [], {'b': False}

    def api(route):
        r = route.request
        if 'script.google.com' not in r.url or r.method != 'POST': return route.fallback()
        corpo = json.loads(r.post_data or '{}'); ac = corpo.get('action')
        if ac == 'treinamento_conteudo' and corpo.get('sessao') == 'tk2.x.y':
            segurados.append(route); return                       # A: o servidor "demora"
        if ac == 'treinamento_conteudo': return route.fulfill(json=conteudo('MANUAL-DA-CONTA-B'))
        if ac == 'login' or (ac == 'sessao' and conta['b']):
            conta['b'] = True; return route.fulfill(json={'ok': True, 'sessao': 'tk2.b', 'usuario': USR_B})
        return route.fallback()
    ctx.route('**/*', api)
    erros = []; pg = ctx.new_page(); pg.on('pageerror', lambda e: erros.append(str(e)))
    pg.on('dialog', lambda d: d.accept())
    pg.goto(BASE + 'treinamentos.html')
    pg.wait_for_function('() => !!document.getElementById("btn-logout")', timeout=15000)
    pg.wait_for_timeout(300)
    chk('o pedido do conteúdo da conta A ficou no ar', len(segurados) >= 1, len(segurados))
    pg.evaluate('() => document.getElementById("btn-logout").click()')
    pg.wait_for_selector('#login-whats', timeout=10000)
    pg.fill('#login-whats', '88900000002'); pg.fill('#login-pass', '123456'); pg.click('#login-btn')
    pg.wait_for_function('() => /MANUAL-DA-CONTA-B/.test(document.getElementById("app").innerText)', timeout=15000)
    for rt in segurados:
        try: rt.fulfill(json=conteudo('SEGREDO-DA-CONTA-A'))
        except Exception: pass
    pg.wait_for_timeout(1200)
    try: pg.evaluate('() => document.getElementById("brand-home") && document.getElementById("brand-home").click()')
    except Exception: pass
    pg.wait_for_timeout(600)
    txt = pg.inner_text('#app')
    chk('a conta B vê o conteúdo dela', 'MANUAL-DA-CONTA-B' in txt, txt[:300])
    chk('a resposta atrasada da conta A não aparece para a conta B', 'SEGREDO-DA-CONTA-A' not in txt, txt[:300])
    chk('sem erro de JavaScript', not erros, erros)
    ctx.close()

    # 2) servidor protegido devolve lista vazia: "nenhum manual", nunca os manuais-semente
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, service_workers='block')
    ctx.add_init_script(SESSION)
    install(ctx, perms=['portal'], versao='3.7', protegido=True)
    ctx.route('**/*', lambda route: route.fulfill(json={'ok': True, 'manuais': [], 'provas': {}})
              if 'script.google.com' in route.request.url and route.request.method == 'POST' and '"treinamento_conteudo"' in (route.request.post_data or '')
              else route.fallback())
    pg = ctx.new_page(); erros = []; pg.on('pageerror', lambda e: erros.append(str(e)))
    pg.goto(BASE + 'treinamentos.html')
    pg.wait_for_function('() => /Nenhum manual|Manual|TM /.test(document.getElementById("app").innerText) && !document.getElementById("tm-carregando")', timeout=15000)
    pg.wait_for_timeout(500)
    txt = pg.inner_text('#app')
    chk('lista vazia do servidor protegido mostra "Nenhum manual disponível" (sem manuais-semente)', pg.locator('.card[data-manual]').count() == 0 and 'Nenhum manual disponível' in txt, txt[:300])
    chk('sem erro de JavaScript (lista vazia)', not erros, erros)
    ctx.close(); b.close()
print('\nOK=%d FALHAS=%d %s' % (len(OK), len(BAD), BAD)); sys.exit(1 if BAD else 0)
