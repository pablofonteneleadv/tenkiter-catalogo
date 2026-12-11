"""T4 (10/12/2026): a conversa abre no FIM e fica lá enquanto as fotos chegam atrasadas.
Rolar para cima solta (não puxa de volta); mensagem nova com a pessoa no fim mantém o fim.
Serviços simulados (mock_msg): nada é enviado."""
import os, struct, zlib
from pathlib import Path
from playwright.sync_api import sync_playwright
from mock import install, SESSION, PERMS_ALL
import mock_msg

BASE = os.environ.get('TK_BASE', 'http://localhost:8773/')
OUT = Path(__file__).parent / 'saida/mensagens-fim'; OUT.mkdir(parents=True, exist_ok=True)


def png(w, h):
    linha = b'\x00' + bytes([180, 150, 120]) * w
    bloco = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + bloco(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + bloco(b'IDAT', zlib.compress(linha * h)) + bloco(b'IEND', b'')


ALTA = png(300, 700)   # foto alta: a bolha cresce de 120 px para 340 px quando chega
DIST = "(()=>{const f=document.getElementById('ms-fio');return Math.round(f.scrollHeight-f.scrollTop-f.clientHeight)})()"

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    for w, h in [(320, 700), (390, 844), (1440, 900)]:
        ctx = b.new_context(viewport={'width': w, 'height': h}, service_workers='block')
        ctx.add_init_script(SESSION); ctx.add_init_script('window.TK_MENSAGENS_POLL_MS=400;')
        st = install(ctx, perms=PERMS_ALL); s = mock_msg.novo_estado(); st['ig']['msg'] = s
        s['convs'] = [c for c in s['convs'] if c['id'] == 6]
        s['msgs'] = [x for x in s['msgs'] if x['conversa_id'] != 6]
        for i in range(70):   # conversa longa: texto com fotos no meio e no fim
            foto = i % 9 == 4 or i == 68
            x = {"id": 300 + i, "conversa_id": 6, "direcao": 'entrada' if i % 2 else 'saida', "tipo": 'imagem' if foto else 'texto',
                 "texto": '' if foto else 'Mensagem número %d da conversa longa' % i, "enviada_em": mock_msg.iso(200 - i * 2), "status": '' if i % 2 else 'lida',
                 "por": '', "status_em": mock_msg.iso(200 - i * 2), "midia": 1 if foto else 0, "midia_mime": 'image/png' if foto else '', "ctx_tipo": '', "ctx_midia": 0, "ctx_aprox": 0}
            s['msgs'].append(x)
        c6 = s['convs'][0]; c6.update(total=70, previa='Mensagem número 69 da conversa longa', ultima_em=mock_msg.iso(62), atualizada_em=mock_msg.iso(62), nao_lidas=0, ult_dir='entrada')
        pg = ctx.new_page(); errors = []; pg.on('pageerror', lambda e: errors.append(str(e)))
        presas = []
        pg.route('**/msg/midia*', lambda r: presas.append(r))   # segura cada foto até o teste soltar

        def soltar():
            n = len(presas)
            while presas: presas.pop().fulfill(status=200, body=ALTA, headers={'Content-Type': 'image/png', 'Access-Control-Allow-Origin': '*'})
            return n

        pg.goto(BASE + 'admin.html'); pg.wait_for_timeout(1500)
        pg.click('#details-ferramentas > summary'); pg.click('#btn-abrir-mensagens'); pg.wait_for_selector('#ms-lista .ms-conv')
        pg.click("#ms-lista .ms-conv[data-id='6']"); pg.wait_for_selector('#ms-fio .ms-bolha'); pg.wait_for_timeout(800)
        assert pg.locator('#ms-fio .ms-bolha').count() >= 70
        assert pg.evaluate(DIST) <= 2, ('abre no fim', pg.evaluate(DIST))
        assert presas, 'as fotos perto do fim foram pedidas e estão seguras'
        for _ in range(3):   # fotos chegam aos poucos, com atraso
            pg.wait_for_timeout(350); soltar(); pg.wait_for_timeout(250)
            assert pg.evaluate(DIST) <= 2, ('fica no fim enquanto as fotos chegam', pg.evaluate(DIST))
        pg.screenshot(path=str(OUT / f'abre-no-fim-{w}.png'))

        # rolar para cima é intenção da pessoa: as fotos que chegam depois não a puxam de volta
        caixa = pg.locator('#ms-fio').bounding_box(); pg.mouse.move(caixa['x'] + caixa['width'] / 2, caixa['y'] + caixa['height'] / 2)
        pg.mouse.wheel(0, -1400)
        try: pg.wait_for_function('() => { const f = document.getElementById("ms-fio"); return f && f.scrollHeight - f.scrollTop - f.clientHeight > 300; }', timeout=8000)   # rolagem suave termina no tempo do aparelho
        except Exception: pass
        pg.wait_for_timeout(600)   # e as fotos que chegam depois não puxam de volta
        topo = pg.evaluate("document.getElementById('ms-fio').scrollTop"); longe = pg.evaluate(DIST)
        assert longe > 300, ('rolou para cima', longe)
        pg.wait_for_timeout(300); soltar(); pg.wait_for_timeout(700)
        assert pg.evaluate(DIST) > 300, ('não puxa de volta para o fim', pg.evaluate(DIST))
        assert abs(pg.evaluate("document.getElementById('ms-fio').scrollTop") - topo) < 400, 'a leitura continua no mesmo trecho'

        # voltar ao fim pelo gesto e receber mensagem nova: continua no fim
        pg.mouse.wheel(0, 20000); pg.wait_for_timeout(500); soltar(); pg.wait_for_timeout(400)
        assert pg.evaluate(DIST) <= 2, ('voltou ao fim', pg.evaluate(DIST))
        s['msgs'].append({"id": 900, "conversa_id": 6, "direcao": 'entrada', "tipo": 'texto', "texto": 'Chegou agora: ainda tem o M?', "enviada_em": mock_msg.agora(), "status": '', "por": '', "status_em": mock_msg.agora()})
        c6.update(atualizada_em=mock_msg.agora(), ultima_em=mock_msg.agora(), previa='Chegou agora: ainda tem o M?')
        pg.wait_for_function("document.getElementById('ms-fio').textContent.includes('Chegou agora')", timeout=8000); pg.wait_for_timeout(300)
        assert pg.evaluate(DIST) <= 2, ('mensagem nova com a pessoa no fim mantém o fim', pg.evaluate(DIST))
        assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not s['envios'], s['envios']; assert not errors, errors
        print('OK', w, 'abre no fim, fotos atrasadas, rolar para cima respeitado, mensagem nova no fim', flush=True)
        ctx.close()
    b.close()
