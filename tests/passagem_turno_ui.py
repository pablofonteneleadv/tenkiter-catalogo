"""8.12.0 (AUD-0012): "Passagem de turno" na Gestão. Só Admin total vê (e só ele pede ao servidor); quem não é Admin total
não vê mudança nenhuma. Segunda abertura mostra o último resultado guardado na hora (sem troca ao carregar).
Serviços simulados (tests/mock.py). Uso: python3 tests/passagem_turno_ui.py"""
import sys, json, threading, http.server
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from mock import install, SESSION, PERMS_ALL
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw): super().__init__(*a, directory=str(ROOT), **kw)
    def log_message(self, *a): pass


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{server.server_port}/'
import mock
mock.BASE_LOCAL = BASE
OK, BAD = [], []


def chk(n, c, e=''):
    (OK if c else BAD).append(n); print(('  ✔ ' if c else '  ✘ ') + n + ((' — ' + str(e)) if (e and not c) else ''), flush=True)


TURNO = {'ok': True, 'em': '2026-12-10T12:00:00Z', 'esperando': 11, 'semDono': 8, 'retornos': 5, 'incertas': 1, 'fotosVelhas': 129, 'naoAchou': 70,
         'bomDia': {'abriuEm': '2026-12-10T11:02:00Z', 'enviados': 5, 'responderam': 2, 'semResposta': 3}}   # 14/12: bom dia da abertura de hoje
BOMDIA = '5 enviados · 2 responderam · 3 ainda não'

with sync_playwright() as p:
    b = p.chromium.launch()
    for largura, altura in ((390, 844), (1440, 900)):
        # Admin total: vê o cartão com as contagens
        ctx = b.new_context(viewport={'width': largura, 'height': altura}, is_mobile=largura < 600, has_touch=largura < 600, service_workers='block')
        ctx.add_init_script(SESSION)
        install(ctx, versao='4.28', ia=False)
        pedidos = []
        segurar = {'on': False, 'pend': []}
        def turno(route):
            pedidos.append(route.request.headers.get('x-tk-whats'))
            if segurar['on']: segurar['pend'].append(route); return
            route.fulfill(json=TURNO)
        ctx.route('**/esteira/turno', turno)
        pg = ctx.new_page(); erros = []; pg.on('pageerror', lambda e: erros.append(str(e)))
        pg.goto(BASE + 'admin.html'); pg.wait_for_selector('#passagem-turno:not([hidden])', timeout=20000)
        t = pg.inner_text('#passagem-turno')
        chk(f'{largura}: Admin total vê a passagem de turno com as contagens', all(x in t for x in ['Passagem de turno', '11', '8 sem dono', '129', '70']), t[:300])
        chk(f'{largura}: pedido ao servidor leva a conta (sessão no cabeçalho, nunca no endereço)', len(pedidos) >= 1 and pedidos[0])
        alvos = pg.evaluate("[...document.querySelectorAll('#passagem-turno .pt-bt')].map(b=>b.getBoundingClientRect().height)")
        bd = pg.locator('#passagem-turno .pt-bomdia')
        chk(f'{largura}: linha do bom dia de hoje (enviados, responderam, ainda não) numa linha só', bd.count() == 1 and 'Bom dia de hoje' in bd.inner_text() and BOMDIA in bd.inner_text(), bd.all_inner_texts())
        if bd.count():
            caixa_bd = bd.bounding_box()
            chk(f'{largura}: linha do bom dia com 44 px, sem cor nova (borda e texto do cartão)', caixa_bd and caixa_bd['height'] >= 43.5 and caixa_bd['height'] <= 64 and pg.evaluate("getComputedStyle(document.querySelector('#passagem-turno .pt-bomdia')).backgroundColor") in ('rgba(0, 0, 0, 0)', 'transparent'), caixa_bd)
            pg.screenshot(path=str(ROOT / 'tests' / 'saida' / f'passagem-turno-bomdia-{largura}.png'))
        chk(f'{largura}: botões do cartão com pelo menos 44 px e sem rolagem lateral', alvos and all(x >= 43.5 for x in alvos) and pg.evaluate('document.documentElement.scrollWidth <= innerWidth'), alvos)
        # segunda abertura com o servidor "lento": o guardado aparece na hora
        segurar['on'] = True
        pg.reload(); pg.wait_for_selector('#passagem-turno:not([hidden])', timeout=20000)
        chk(f'{largura}: segunda abertura mostra o último resultado guardado sem esperar o servidor', '129' in pg.inner_text('#passagem-turno') and len(segurar['pend']) >= 1)
        chk(f'{largura}: o bom dia guardado também aparece desde o primeiro instante', BOMDIA in pg.inner_text('#passagem-turno'))
        for r in segurar['pend']:
            try: r.fulfill(json=TURNO)
            except Exception: pass
        chk(f'{largura}: sem erro de JavaScript (Admin total)', not erros, erros)
        ctx.close()

        # Sem Admin total: nada muda, nem pede ao servidor
        ctx = b.new_context(viewport={'width': largura, 'height': altura}, is_mobile=largura < 600, has_touch=largura < 600, service_workers='block')
        ctx.add_init_script(SESSION)
        install(ctx, perms=[x for x in PERMS_ALL if x != 'gerir_acessos'], versao='4.28', ia=False)
        pedidos2 = []
        ctx.route('**/esteira/turno', lambda route: (pedidos2.append(1), route.fulfill(json=TURNO)))
        pg = ctx.new_page(); erros = []; pg.on('pageerror', lambda e: erros.append(str(e)))
        pg.goto(BASE + 'admin.html'); pg.wait_for_selector('#lista-produtos .produto', timeout=20000); pg.wait_for_timeout(2000)
        chk(f'{largura}: quem não é Admin total não vê o cartão', pg.locator('#passagem-turno').is_hidden())
        chk(f'{largura}: quem não é Admin total nem pede a passagem de turno ao servidor', not pedidos2, pedidos2)
        chk(f'{largura}: sem erro de JavaScript (sem Admin total)', not erros, erros)
        ctx.close()
    b.close()
print('\nOK=%d FALHAS=%d %s' % (len(OK), len(BAD), BAD)); sys.exit(1 if BAD else 0)
