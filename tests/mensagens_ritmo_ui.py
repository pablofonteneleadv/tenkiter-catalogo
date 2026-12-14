"""10/12/2026 — Ritmo do atendimento na tela (390 e 1440 px).

APIs simuladas (mock + rotas deste teste), nada sai para serviço real. Confere:
- placar no bloco "No período" da gaveta Equipe e atividade (gestão) e a seção "Fila por hora";
- "Meu ritmo" no menu Mais para quem não vê métricas, só com os próprios números;
- sinal de presença por minuto enviado sem erro na tela;
- interruptor do aviso de espera nas respostas automáticas (Admin total) salvo pelo botão Salvar;
- sem rolagem horizontal, alvos de toque e axe sem violações graves.
"""
import os, json
from pathlib import Path
from mock import install, SESSION, PERMS_ALL
import mock_msg
from playwright.sync_api import sync_playwright

BASE = os.environ.get('TK_BASE', 'http://localhost:8774/')
OUT = Path(os.environ.get('TK_EVID', '/tmp/ritmo-ui')); OUT.mkdir(parents=True, exist_ok=True)
AXE = str(Path(__file__).with_name('axe.min.js'))

def pessoa(usuario, nome, app, ativo, resp, med, p90, m15, m60, raj):
    return {'usuario': usuario, 'nome': nome, 'appMin': app, 'ativoMin': ativo, 'respostas': resp,
            'espera': {'amostra': resp, 'medianaMin': med, 'p90Min': p90}, 'mais15': m15, 'mais60': m60,
            'rajadas': raj, 'rajadasLista': [{'em': '2026-12-09T17:40:00.000Z', 'pausaMin': 45, 'conversas': 6}] if raj else []}
HORAS = [{'hora': h, 'esperas': e, 'mais15': m} for h, e, m in [(h, 0, 0) for h in range(24)]]
for h, e, m in [(8, 6, 0), (12, 14, 9), (14, 18, 11), (15, 20, 12), (17, 5, 1)]: HORAS[h] = {'hora': h, 'esperas': e, 'mais15': m}
RITMO = {'ok': True, 'parcial': False, 'pessoas': [pessoa('558888887777', 'Hellen', 412, 301, 96, 6.5, 24, 12, 3, 2), pessoa('558877776666', 'Joana', 380, 250, 71, 4, 18, 7, 1, 0)],
         'geral': {'espera': {'amostra': 167, 'medianaMin': 5.5, 'p90Min': 22}, 'mais15': 19, 'mais60': 4, 'semIdentificacao': 0,
                   'semResposta': {'total': 2, 'mais15': 1, 'mais60': 0}, 'buraco': {'inicio': '2026-12-09T17:05:00.000Z', 'minutos': 42, 'aberto': False}, 'porHora': HORAS}}

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    for w, h in [(390, 844), (1440, 900)]:
        # ---------- Gestão: placar de todos e interruptor do aviso ----------
        c = b.new_context(viewport={'width': w, 'height': h}, is_mobile=w < 600, has_touch=w < 600, service_workers='block')
        c.add_init_script(SESSION); c.add_init_script('window.TKAndroid={atualizar(){},permissoes(){}}')
        st = install(c, versao='4.28', perms=PERMS_ALL); st['ig'].setdefault('msg', mock_msg.novo_estado())
        sinais, avisos = [], []
        c.route('**/msg/presenca-min', lambda r: (sinais.append(json.loads(r.request.post_data or '{}')), r.fulfill(json={'ok': True})))
        c.route('**/msg/equipe?*', lambda r: r.fulfill(json={'ok': True, 'de': '2026-12-03', 'ate': '2026-12-09', 'agora': '2026-12-09T15:00:00.000Z', 'presencas': [], 'totais': [], 'atividades': [], 'temMais': False, 'proximo': 0, 'ritmo': RITMO}))
        def aviso(r):
            if r.request.method == 'POST': avisos.append(json.loads(r.request.post_data)); return r.fulfill(json={'ok': True, 'ligado': avisos[-1]['ligado']})
            return r.fulfill(json={'ok': True, 'ligado': True})
        c.route('**/msg/aviso-espera', aviso)
        pg = c.new_page(); errors = []; pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.set_default_timeout(90000); pg.goto(BASE + 'admin.html?app=mensagens', wait_until='domcontentloaded'); pg.wait_for_selector('#ms-lista .ms-conv'); pg.wait_for_timeout(900)
        for _ in range(70):   # o primeiro sinal sai ao abrir; se a tela ainda carregava, sai no minuto seguinte
            if sinais: break
            pg.wait_for_timeout(1000)
        assert sinais and isinstance(sinais[0].get('ativo'), bool), 'Sinal de presença por minuto não foi enviado'
        pg.click('#ms-nav [data-ms=menu-geral]'); pg.wait_for_selector('.ms-mais-item')
        assert pg.locator('.ms-mais-item[data-ms=meu-ritmo]').count() == 0, 'Quem vê métricas usa a gaveta Equipe, não "Meu ritmo"'
        pg.click('.ms-mais-item[data-ms=equipe-atividade]'); pg.wait_for_selector('#ms-eq-ritmo .ms-rt-card')
        txt = pg.inner_text('#ms-eq-ritmo')
        for esperado in ['Equipe', 'metade até 6 min', '9 em 10 até 22 min', '19 acima de 15 min', 'Maior intervalo', '42 min', 'Hellen', 'No app 6 h 52', 'ativo 5 h 01', '96 respostas', '2 rajadas', 'Joana']:
            assert esperado in txt, (esperado, txt)
        assert txt.index('Hellen') < txt.index('Joana'), 'Ordem alfabética, não ranking'
        fila = pg.inner_text('#ms-eq-fila')
        assert '15h' in fila and '12 de 20 acima de 15 min' in fila and '3h' not in fila.split('\n'), fila
        assert pg.locator('#ms-eq-fila-sec').is_visible()
        pg.click('#ms-eq-ritmo summary'); assert 'Rajada: pausa de 30 min' in pg.inner_text('#ms-eq-ritmo')
        assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), 'Rolagem horizontal no placar'
        assert pg.locator('#ms-eq-ritmo summary').bounding_box()['height'] >= 44
        pg.add_script_tag(path=AXE)
        viol = pg.evaluate("async()=>{const r=await axe.run(document.querySelector('.ms-gaveta-painel'));return r.violations.filter(v=>['critical','serious'].includes(v.impact)).map(v=>v.id)}")
        assert not viol, (w, viol)
        pg.locator('#ms-eq-ritmo').scroll_into_view_if_needed(); pg.screenshot(path=str(OUT / f'placar-{w}.png'), full_page=False)
        # Interruptor do aviso de espera (respostas automáticas, Admin total).
        pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
        pg.click('#ms-nav [data-ms=menu-geral]'); pg.wait_for_selector('.ms-mais-item'); pg.click('.ms-mais-item[data-ms=auto-cfg]'); pg.wait_for_selector('#ms-aviso-espera')
        assert pg.is_checked('#ms-aviso-espera') and 'Nunca o texto da conversa' in pg.inner_text('.ms-gaveta-painel')
        pg.uncheck('#ms-aviso-espera'); pg.click('[data-ms=auto-salvar]'); pg.wait_for_function("document.querySelector('#ms-auto-status')?.textContent.startsWith('Salvo')", timeout=5000)
        assert avisos and avisos[-1] == {'ligado': False}, avisos
        pg.screenshot(path=str(OUT / f'aviso-espera-{w}.png'))
        assert not errors, errors
        c.close()

        # ---------- Funcionária: "Meu ritmo" só com os próprios números ----------
        c = b.new_context(viewport={'width': w, 'height': h}, is_mobile=w < 600, has_touch=w < 600, service_workers='block')
        c.add_init_script(SESSION)
        st = install(c, perms=['catalogo_admin', 'catalogo_cadastrar', 'painel_simples', 'cliente'], versao='3.7'); st['ig']['msg'] = mock_msg.novo_estado()
        rights = {k: True for k in ['acessar', 'responder', 'arquivos', 'contatos', 'etiquetas', 'notas', 'agenda', 'respostas']}; rights.update({k: False for k in ['metricas', 'exportar', 'funil', 'configuracoes']})
        c.route('**/msg/acesso', lambda r: r.fulfill(json={'ok': True, 'permitido': True, 'direitos': rights}))
        c.route('**/msg/presenca-min', lambda r: r.fulfill(json={'ok': True}))
        pedidos = []
        def meu(r):
            pedidos.append(r.request.url)
            return r.fulfill(json={'ok': True, 'todos': False, 'ritmo': {'ok': True, 'pessoas': [RITMO['pessoas'][0]], 'geral': None}})
        c.route('**/msg/ritmo?*', meu)
        pg = c.new_page(); errors = []; pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.set_default_timeout(90000); pg.goto(BASE + 'admin.html?app=mensagens', wait_until='domcontentloaded'); pg.wait_for_selector('#ms-lista .ms-conv'); pg.wait_for_timeout(600)
        pg.click('#ms-mais'); pg.wait_for_selector('#ms-gaveta[data-tipo=mais]')
        assert pg.locator('[data-ms=meu-ritmo]').is_visible(), 'Falta "Meu ritmo" no menu Mais'
        assert pg.locator('[data-ms=meu-ritmo]').bounding_box()['height'] >= 44
        pg.click('[data-ms=meu-ritmo]'); pg.wait_for_selector('#ms-ritmo-meu .ms-rt-card')
        txt = pg.inner_text('#ms-ritmo-meu')
        assert 'Hellen' in txt and 'Joana' not in txt and 'Equipe' not in txt and 'Maior intervalo' not in txt, txt
        assert pg.locator('#ms-eq-fila').count() == 0
        pg.click('[data-ms=ritmo-periodo][data-dias="30"]'); pg.wait_for_timeout(300)
        assert pg.get_attribute('[data-ms=ritmo-periodo][data-dias="30"]', 'aria-pressed') == 'true' and len(pedidos) >= 2
        assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), 'Rolagem horizontal em Meu ritmo'
        pg.add_script_tag(path=AXE)
        viol = pg.evaluate("async()=>{const r=await axe.run(document.querySelector('.ms-gaveta-painel'));return r.violations.filter(v=>['critical','serious'].includes(v.impact)).map(v=>v.id)}")
        assert not viol, (w, viol)
        pg.screenshot(path=str(OUT / f'meu-ritmo-{w}.png'))
        assert not errors, errors
        c.close()
    b.close()
print('Ritmo: placar da gestão, fila por hora, Meu ritmo só com os próprios números, sinal por minuto e interruptor do aviso aprovados (390/1440).')
