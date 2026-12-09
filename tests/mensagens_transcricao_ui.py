"""8.10.0: transcrição de áudio na conversa. Com transcrição: texto embaixo do áudio (rótulo "Transcrição").
Áudio de cliente ainda na fila: nada provisório (a fila do servidor faz em até 1 min). Erro: botão "Transcrever de novo",
que chama /msg/transcrever e mostra o texto sem recarregar a conversa. Nenhuma chamada real."""
import os, sys, json
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from mock import install, SESSION, PERMS_ALL
import mock_msg
from playwright.sync_api import sync_playwright
BASE = os.environ.get('TK_BASE', 'http://localhost:8765/')
mock_msg.ASSINATURA_PADRAO = False
falhas = 0
def chk(nome, cond, det=''):
    global falhas
    falhas += 0 if cond else 1
    print(('  ✔ ' if cond else '  ✘ ') + nome + ('' if cond else ' — ' + str(det)), flush=True)

def aud(i, min_atras, extra):
    x = {"id": i, "conversa_id": 1, "direcao": "entrada", "tipo": "áudio", "texto": "", "enviada_em": mock_msg.iso(min_atras), "status": "", "por": "", "status_em": mock_msg.iso(min_atras),
         "midia": 1, "midia_mime": "audio/ogg", "midia_seg": 7, "ctx_tipo": "", "ctx_midia": 0, "ctx_aprox": 0, "transcricao": "", "transc_estado": ""}
    x.update(extra); return x

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    for width, height in [(320, 700), (390, 844), (1440, 900)]:
        ctx = b.new_context(viewport={'width': width, 'height': height}, is_mobile=width < 600, has_touch=width < 600, service_workers='block')
        ctx.add_init_script(SESSION); ctx.add_init_script('window.TK_MENSAGENS_POLL_MS=400;')
        st = install(ctx, perms=PERMS_ALL, versao='4.28'); S = st['ig'].setdefault('msg', mock_msg.novo_estado())
        S['msgs'] += [aud(71, 128, {"transcricao": "Oi, tem esse vestido no M? Quero pra sábado.", "transc_estado": "feito"}),
                      aud(72, 127, {}), aud(73, 126, {"transc_estado": "erro"}), aud(74, 125, {"transc_estado": "vazio"})]
        pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pedidos = []
        def transc(route):
            pedidos.append(json.loads(route.request.post_data or '{}'))
            route.fulfill(status=200, content_type='application/json', body=json.dumps({"ok": True, "transcricao": "Pode mandar no Pix?"}))
        pg.route('**/msg/transcrever', transc)
        pg.goto(BASE + 'admin.html'); pg.wait_for_timeout(1500); pg.click('#details-ferramentas > summary')
        pg.locator('#btn-abrir-mensagens').evaluate("e=>e.scrollIntoView({block:'center'})"); pg.click('#btn-abrir-mensagens'); pg.wait_for_selector('#ms-abas .ms-aba')
        pg.click('[data-ms=abrir][data-id="1"]'); pg.wait_for_selector('#ms-fio .ms-bolha[data-id="71"]')
        b71 = pg.locator('#ms-fio .ms-bolha[data-id="71"]')
        chk('áudio transcrito: texto embaixo do áudio com o rótulo', b71.locator('.ms-transc').count() == 1 and 'Oi, tem esse vestido no M?' in b71.inner_text() and 'TRANSCRI' in b71.locator('.ms-transc-rot').inner_text().upper(), b71.inner_text())
        b72 = pg.locator('#ms-fio .ms-bolha[data-id="72"]')
        chk('áudio de cliente na fila: nada provisório e sem botão', b72.locator('.ms-transc, .ms-transc-bt').count() == 0)
        chk('sem fala reconhecida: aviso discreto', 'sem fala reconhecida' in pg.locator('#ms-fio .ms-bolha[data-id="74"]').inner_text())
        bt = pg.locator('#ms-fio .ms-bolha[data-id="73"] .ms-transc-bt')
        chk('erro: botão "Transcrever de novo" com 44 px', bt.count() == 1 and 'Transcrever de novo' in bt.inner_text() and bt.bounding_box()['height'] >= 44)
        bt.click(); pg.wait_for_selector('#ms-fio .ms-bolha[data-id="73"] .ms-transc')
        chk('botão chama /msg/transcrever e mostra o texto sem recarregar', pedidos and pedidos[-1].get('id') == 73 and 'Pode mandar no Pix?' in pg.locator('#ms-fio .ms-bolha[data-id="73"]').inner_text() and pg.locator('#ms-fio .ms-bolha[data-id="73"] .ms-transc-bt').count() == 0, pedidos)
        chk('sem rolagem lateral', pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        if width == 390: pg.locator('#ms-fio .ms-bolha[data-id="71"]').screenshot(path=str(Path(os.environ.get('TEMP', '/tmp')) / 'transcricao-390.png'))
        pg.add_script_tag(path=str(Path(__file__).with_name('axe.min.js')))
        v = pg.evaluate("async()=>{const r=await axe.run(document.querySelector('#ms-fio'));return r.violations.filter(v=>['critical','serious'].includes(v.impact)).map(v=>v.id)}")
        chk('acessibilidade (axe) na conversa', not v, v)
        chk('sem erro de página', not errs, errs)
        ctx.close(); print('OK', width, 'transcrição na conversa', flush=True)
    b.close()
print('FALHAS=%d' % falhas)
sys.exit(1 if falhas else 0)
