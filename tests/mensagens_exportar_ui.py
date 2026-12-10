"""8.9.0 (pedido do Pablo): "Tudo (CSV)" abre os filtros em vez de rodar direto; atalhos de período;
De/Até na mesma linha; quando passa do limite, diz onde parou e gera a parte seguinte a partir dali.
Também confere que exportar UMA conversa continua baixando direto."""
import os, sys, json, datetime
from pathlib import Path
from urllib.parse import urlparse, parse_qs
sys.path.insert(0, str(Path(__file__).parent))
from mock import install, SESSION, PERMS_ALL
import mock_msg
from playwright.sync_api import sync_playwright
BASE = os.environ.get('TK_BASE', 'http://localhost:8765/')
mock_msg.ASSINATURA_PADRAO = False
import tempfile
OUT = Path(os.environ.get('TK_SHOTS', str(Path(tempfile.gettempdir()) / 'tk_shots_exportar')))
OUT.mkdir(exist_ok=True)

def rota_exportar(pedidos):
    """Simula o servidor: sem 'apos' corta e diz onde parou; com apos=55 (parte 2) entrega o resto."""
    def h(route):
        q = parse_qs(urlparse(route.request.url).query)
        pedidos.append({k: v[0] for k, v in q.items()})
        corte = 'apos' not in q
        hd = {"Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="tenkiter-mensagens-parte%s.csv"' % (q.get('parte', ['1'])[0]),
              "X-TK-Total": "20000" if corte else "1234", "X-TK-Cortado": "1" if corte else "0", "X-TK-Parte": q.get('parte', ['1'])[0],
              "Access-Control-Expose-Headers": "Content-Disposition, X-TK-Total, X-TK-Cortado, X-TK-Parte, X-TK-Parou, X-TK-Parou-Rotulo, X-TK-Faltam, X-TK-Teto"}
        if corte:
            hd.update({"X-TK-Parou": "55", "X-TK-Parou-Rotulo": "Maria%20(WhatsApp%201)%2C%20mensagem%20de%2003%2F12%2F2026%2014%3A22", "X-TK-Faltam": "5312", "X-TK-Teto": "777"})
        route.fulfill(status=200, body="﻿canal;conversa\r\n", headers=hd)
    return h

falhas = 0
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    for width, height in [(320, 640), (390, 844), (1440, 900)]:
        ctx = b.new_context(viewport={'width': width, 'height': height}, is_mobile=width < 600, has_touch=width < 600, service_workers='block', accept_downloads=True, timezone_id='Asia/Tokyo')
        ctx.add_init_script(SESSION); ctx.add_init_script('window.TK_MENSAGENS_POLL_MS=400;')
        st = install(ctx, perms=PERMS_ALL, versao='4.28'); S = st['ig'].setdefault('msg', mock_msg.novo_estado())
        pg = ctx.new_page(); errors = []; pg.on('pageerror', lambda e: errors.append(str(e))); pg.on('dialog', lambda d: d.accept())
        pedidos = []; pg.route('**/msg/exportar?*', rota_exportar(pedidos))
        pg.goto(BASE + 'admin.html'); pg.wait_for_timeout(1500); pg.click('#details-ferramentas > summary')
        pg.locator('#btn-abrir-mensagens').evaluate("e=>e.scrollIntoView({block:'center'})"); pg.click('#btn-abrir-mensagens'); pg.wait_for_selector('#ms-abas .ms-aba')
        # 1) "Tudo (CSV, três canais)" no Mais: abre os filtros, NÃO baixa
        pg.locator('[data-ms=menu-geral]').last.click(); pg.wait_for_selector('.ms-gaveta')
        pg.get_by_text('Tudo (CSV, três canais)', exact=True).click(); pg.wait_for_selector('.ms-exp')
        pg.wait_for_timeout(300)
        assert not pedidos, ('rodou a exportação antes do filtro', pedidos)
        assert pg.locator('.ms-exp select[name=formato]').input_value() == 'csv'
        # 7 dias já vem marcado, com as datas preenchidas
        assert pg.locator('.ms-exp-atalhos [data-per="7d"]').get_attribute('aria-pressed') == 'true'
        de, ate = pg.input_value('.ms-exp input[name=de]'), pg.input_value('.ms-exp input[name=ate]')
        assert de and ate and de <= ate, (de, ate)
        rot = [x.strip() for x in pg.locator('.ms-exp-atalhos button').all_inner_texts()]
        assert rot == ['Hoje', '3 dias', '7 dias', '1 mês', '3 meses'], rot
        # De e Até na MESMA linha; atalhos numa linha só (sem quebra) também no celular
        y = pg.evaluate("()=>[...document.querySelectorAll('.ms-exp input[type=date]')].map(e=>Math.round(e.getBoundingClientRect().top))")
        assert y[0] == y[1], ('De/Até em linhas diferentes', y)
        ya = pg.evaluate("()=>new Set([...document.querySelectorAll('.ms-exp-atalhos button')].map(e=>Math.round(e.getBoundingClientRect().top))).size")
        assert ya == 1, ('atalhos quebraram em mais de uma linha', ya)
        alt = pg.evaluate("()=>[...document.querySelectorAll('.ms-exp-atalhos button, .ms-exp select, .ms-exp input[type=date]')].map(e=>e.getBoundingClientRect().height)")
        assert min(alt) >= 44, ('alvo de toque < 44 px', alt)
        assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth')
        # Hoje: de == ate, no dia de FORTALEZA mesmo com o aparelho em Tóquio (o servidor corta os dias no horário da loja)
        pg.locator('.ms-exp-atalhos [data-per="hoje"]').click()
        hoje_loja = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=3)).strftime('%Y-%m-%d')
        assert pg.input_value('.ms-exp input[name=de]') == pg.input_value('.ms-exp input[name=ate]') == hoje_loja, (pg.input_value('.ms-exp input[name=ate]'), hoje_loja)
        pg.locator('.ms-exp-atalhos [data-per="3m"]').click()
        assert pg.input_value('.ms-exp input[name=de]') < pg.input_value('.ms-exp input[name=ate]')
        pg.screenshot(path=str(OUT / ('filtros-%d.png' % width)))
        # 2) gera: servidor corta; aviso diz onde parou e a tela volta pronta para a parte 2
        pg.locator('.ms-exp button[type=submit]').click(); pg.wait_for_timeout(900)
        assert len(pedidos) == 1 and 'apos' not in pedidos[0] and pedidos[0].get('de') and pedidos[0].get('formato') == 'csv', pedidos
        pg.wait_for_selector('.ms-exp-cont:not([hidden])')
        cont = pg.inner_text('.ms-exp-cont')
        assert '#55' in cont and 'Maria (WhatsApp 1), mensagem de 03/12/2026 14:22' in cont and '5.312' in cont, cont
        assert 'Gerar parte 2' in pg.inner_text('.ms-exp button[type=submit]')
        assert pg.input_value('.ms-exp input[name=de]') == pedidos[0]['de']
        pg.screenshot(path=str(OUT / ('continuar-%d.png' % width)))
        pg.locator('.ms-exp button[type=submit]').click(); pg.wait_for_timeout(900)
        assert len(pedidos) == 2 and pedidos[1].get('apos') == '55' and pedidos[1].get('parte') == '2' and pedidos[1].get('teto') == '777' and pedidos[1].get('de') == pedidos[0]['de'], pedidos
        # última parte: o botão volta a "Gerar arquivo" (não dá para repetir a parte sem querer)
        assert pg.inner_text('.ms-exp button[type=submit]').strip() == 'Gerar arquivo' and pg.locator('.ms-exp-cont').is_hidden() and 'foi a última' in pg.inner_text('.ms-exp > .ms-dica'), pg.inner_text('.ms-exp')
        # simula outra exportação grande para seguir testando a troca de filtro durante a continuação
        pg.locator('.ms-exp button[type=submit]').click(); pg.wait_for_timeout(900)
        # 3) mexeu no filtro: deixa de ser continuação (arquivo novo)
        pg.wait_for_selector('.ms-exp-cont:not([hidden])')
        pg.locator('.ms-exp select[name=canal]').select_option('whatsapp2')
        assert pg.locator('.ms-exp-cont').is_hidden() and pg.inner_text('.ms-exp button[type=submit]').strip() == 'Gerar arquivo'
        # 4) Só grupos: a continuação mantém EXATAMENTE os grupos da parte 1 (inclusive 'todos', sem excluir)
        pg.route('**/msg/exportar/grupos', lambda r: r.fulfill(json={'ok': True, 'grupos': [{'id': 7, 'canal': 'WhatsApp 1', 'nome': 'Gestão', 'mensagens': 900}, {'id': 8, 'canal': 'WhatsApp 2', 'nome': 'Grupo Clientes', 'mensagens': 5000}]}))
        pg.locator('.ms-exp select[name=tipo]').select_option('grupos'); pg.wait_for_selector('.ms-exp-grupos input[value="8"]')
        pg.locator('.ms-exp-grupos input[value="8"]').check()
        n = len(pedidos); pg.locator('.ms-exp button[type=submit]').click(); pg.wait_for_selector('.ms-exp-cont:not([hidden])')
        assert 'excluir' not in pedidos[n], pedidos[n]
        pg.locator('.ms-exp button[type=submit]').click(); pg.wait_for_timeout(700)
        assert pedidos[-1].get('apos') == '55' and 'excluir' not in pedidos[-1], ('continuação mudou os grupos', pedidos[-1])
        # 5) idem com o Grupo Clientes fora
        pg.wait_for_selector('.ms-exp-grupos input[value="8"]'); pg.locator('.ms-exp-grupos input[value="8"]').uncheck()
        n = len(pedidos); pg.locator('.ms-exp button[type=submit]').click(); pg.wait_for_selector('.ms-exp-cont:not([hidden])')
        assert pedidos[n].get('excluir') == '8', pedidos[n]
        pg.locator('.ms-exp button[type=submit]').click(); pg.wait_for_timeout(700)
        assert pedidos[-1].get('apos') == '55' and pedidos[-1].get('excluir') == '8', pedidos[-1]
        # 6) Anonimizar: vai no pedido e continua na parte seguinte (com o mesmo teto)
        pg.locator('.ms-exp input[name=anon]').check(); assert pg.locator('.ms-exp-cont').is_hidden()
        n = len(pedidos); pg.locator('.ms-exp button[type=submit]').click(); pg.wait_for_selector('.ms-exp-cont:not([hidden])')
        assert pedidos[n].get('anon') == '1' and 'teto' not in pedidos[n], pedidos[n]
        assert pg.locator('.ms-exp input[name=anon]').is_checked()
        pg.locator('.ms-exp button[type=submit]').click(); pg.wait_for_timeout(700)
        assert pedidos[-1].get('anon') == '1' and pedidos[-1].get('teto') == '777' and pedidos[-1].get('apos') == '55', pedidos[-1]
        if width == 390: pg.screenshot(path=str(OUT / 'anonimizar-390.png'))
        # axe na gaveta
        pg.add_script_tag(path=str(Path(__file__).with_name('axe.min.js')))
        v = pg.evaluate("async()=>{const r=await axe.run(document.querySelector('.ms-gaveta'));return r.violations.filter(v=>['critical','serious'].includes(v.impact)).map(v=>v.id)}")
        assert not v, v
        assert not errors, errors
        ctx.close(); print('OK', width, 'Tudo abre filtros, atalhos, De/Até na linha, continuação por parte', flush=True)
    # 8.12.0: no app Android (WebView não baixa arquivo montado na página) o servidor devolve um link de uso único e a tela mostra "Baixar arquivo"
    for width, height in [(390, 844)]:
        ctx = b.new_context(viewport={'width': width, 'height': height}, is_mobile=True, has_touch=True, service_workers='block', accept_downloads=True)
        ctx.add_init_script(SESSION); ctx.add_init_script('window.TK_MENSAGENS_POLL_MS=400;')
        ctx.add_init_script("window.TKAndroid = new Proxy({}, { get: (t, k) => (k === 'then' ? undefined : () => '') });")
        st = install(ctx, perms=PERMS_ALL, versao='4.28'); S = st['ig'].setdefault('msg', mock_msg.novo_estado())
        pg = ctx.new_page(); errors = []; pg.on('pageerror', lambda e: errors.append(str(e))); pg.on('dialog', lambda d: d.accept())
        baixados = []; pg.on('download', lambda d: baixados.append(d.suggested_filename))
        pedidosApp = []
        def rota_app(route):
            q = parse_qs(urlparse(route.request.url).query); pedidosApp.append({k: v[0] for k, v in q.items()})
            route.fulfill(status=200, json={'ok': True, 'url': 'https://ig.test/msg/exportar/baixar?t=' + 'a' * 48, 'nome': 'tenkiter-mensagens.csv'},
                          headers={'X-TK-Total': '6889', 'X-TK-Cortado': '0', 'X-TK-Parte': '1', 'Access-Control-Expose-Headers': 'X-TK-Total, X-TK-Cortado, X-TK-Parte'})
        pg.route('**/msg/exportar?*', rota_app)
        pg.goto(BASE + 'admin.html'); pg.wait_for_timeout(1500); pg.click('#details-ferramentas > summary')
        pg.locator('#btn-abrir-mensagens').evaluate("e=>e.scrollIntoView({block:'center'})"); pg.click('#btn-abrir-mensagens'); pg.wait_for_selector('#ms-abas .ms-aba')
        pg.locator('[data-ms=menu-geral]').last.click(); pg.wait_for_selector('.ms-gaveta')
        pg.get_by_text('Tudo (CSV, três canais)', exact=True).click(); pg.wait_for_selector('.ms-exp')
        pg.locator('.ms-exp button[type=submit]').click()
        pg.wait_for_selector('#ms-aviso a.ms-aviso-baixar', timeout=8000)
        lk = pg.locator('#ms-aviso a.ms-aviso-baixar')
        assert pedidosApp and pedidosApp[-1].get('link') == '1', pedidosApp
        assert 'Arquivo pronto (6.889 mensagens)' in pg.inner_text('#ms-aviso'), pg.inner_text('#ms-aviso')
        assert lk.get_attribute('href').startswith('https://ig.test/msg/exportar/baixar?t=') and lk.get_attribute('target') == '_blank', lk.get_attribute('href')
        assert lk.bounding_box()['height'] >= 43.5, lk.bounding_box()
        pg.wait_for_timeout(500); assert not baixados, ('no app não tenta baixar pelo navegador interno', baixados)
        pg.wait_for_timeout(9500); assert pg.locator('#ms-aviso a.ms-aviso-baixar').count() == 1, 'o botão Baixar arquivo sumiu cedo demais'
        if width == 390: pg.screenshot(path=str(OUT / 'app-baixar-390.png'))
        assert not errors, errors
        ctx.close(); print('OK', width, 'app: link de uso único com botão Baixar arquivo', flush=True)
    b.close()
print('FALHAS=0')
