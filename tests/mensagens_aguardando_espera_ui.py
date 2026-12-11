"""T8.5 (10/12/2026): "Aguardando equipe" ordena pela maior espera do cliente e destaca a espera a partir de 10 min.
As outras seções seguem a ordem cronológica. Serviços simulados (mock_msg): nada é enviado."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from mock import install, SESSION, PERMS_ALL
import mock_msg

BASE = os.environ.get('TK_BASE', 'http://localhost:8773/')
OUT = Path(__file__).parent / 'saida/mensagens-fim'; OUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    for w, h in [(320, 700), (390, 844), (1440, 900)]:
        ctx = b.new_context(viewport={'width': w, 'height': h}, service_workers='block'); ctx.add_init_script(SESSION)
        st = install(ctx, perms=PERMS_ALL); s = mock_msg.novo_estado(); st['ig']['msg'] = s
        s['convs'] = [c for c in s['convs'] if c['id'] in [1, 2, 4, 5]]
        # espera do cliente (min): 5 → 3 min, 1 → 95 min, 4 → 25 min; 2 respondida. Última atividade: 5 é a mais recente.
        espera = {1: 95, 4: 25, 5: 3}; atividade = {1: 8, 2: 1, 4: 6, 5: 2}
        for c in s['convs']:
            c['pessoa'] = 'p%d' % c['id']; c['ultima_em'] = c['atualizada_em'] = mock_msg.iso(atividade[c['id']])
            if c['id'] in espera: c.update(aguarda_resposta=1, ult_dir='entrada', ult_entrada_em=mock_msg.iso(espera[c['id']]), nao_lidas=1)
            else: c.update(aguarda_resposta=0, ult_dir='saida', nao_lidas=0)
        pg = ctx.new_page(); errors = []; pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(BASE + 'admin.html'); pg.wait_for_timeout(1500)
        pg.click('#details-ferramentas > summary'); pg.click('#btn-abrir-mensagens'); pg.wait_for_selector('#ms-lista .ms-conv'); pg.wait_for_timeout(700)
        ids = pg.locator('#ms-lista .ms-conv').evaluate_all('xs=>xs.map(x=>Number(x.dataset.id))')
        assert ids == [1, 4, 5, 2], ('maior espera primeiro; demais conversas intactas', ids)
        txt = lambda i: pg.locator("#ms-lista .ms-conv[data-id='%d'] .ms-aguarda" % i).inner_text()
        assert txt(1) == '⚠ Esperando há 1 h' and txt(4) == '⚠ Esperando há 25 min', (txt(1), txt(4))
        assert 'ms-espera-longa' in pg.locator("#ms-lista .ms-conv[data-id='4'] .ms-aguarda").get_attribute('class')
        assert txt(5).startswith('Falta responder') and 'ms-espera-longa' not in pg.locator("#ms-lista .ms-conv[data-id='5'] .ms-aguarda").get_attribute('class'), txt(5)
        cor = pg.locator("#ms-lista .ms-conv[data-id='4'] .ms-aguarda").evaluate('e=>getComputedStyle(e).color')
        assert cor == 'rgb(180, 35, 24)', cor
        pg.add_script_tag(path=str(Path(__file__).with_name('axe.min.js')))
        assert not pg.evaluate("async()=> (await axe.run(document.querySelector('#overlay-mensagens'))).violations.filter(x=>['serious','critical'].includes(x.impact)).map(x=>x.id)")
        pg.screenshot(path=str(OUT / f'aguardando-espera-{w}.png'))
        # lista contínua (sem seções): ordem cronológica e sem o destaque da seção
        pg.click('#ms-nav [data-ms=menu-geral]'); pg.click('[data-ms=lista-continua]'); pg.wait_for_timeout(300)
        ids = pg.locator('#ms-lista .ms-conv').evaluate_all('xs=>xs.map(x=>Number(x.dataset.id))')
        assert ids == [2, 5, 4, 1], ids
        assert pg.locator('#ms-lista .ms-espera-longa').count() == 0
        assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not s['envios']; assert not errors, errors
        print('OK', w, 'aguardando por maior espera, destaque a partir de 10 min, lista contínua intacta e axe', flush=True); ctx.close()
    b.close()
