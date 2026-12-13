"""Foto de perfil do cliente nas Mensagens: aparece por cima das iniciais só depois de carregada,
sem mudar o tamanho do círculo; sem foto ficam as iniciais; grupo não pede foto; sem rolagem lateral."""
import os, struct, zlib
from pathlib import Path
from playwright.sync_api import sync_playwright
from mock import install, SESSION, PERMS_ALL
import mock_msg

BASE = os.environ.get('TK_BASE', 'http://localhost:8773/')
OUT = Path(__file__).parent / 'saida/reparos/foto-perfil'; OUT.mkdir(parents=True, exist_ok=True)


def png(cor=(200, 40, 40), lado=8):
    linha = b'\x00' + bytes(cor) * lado
    ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', lado, lado, 8, 2, 0, 0, 0)) + ch(b'IDAT', zlib.compress(linha * lado)) + ch(b'IEND', b'')


FOTO = png()
VERSAO = '2026-12-10T12:00:00.000Z'
AV = "id=>{const b=document.querySelector('#ms-lista .ms-conv[data-id=\"'+id+'\"]');const a=b&&b.querySelector('.ms-av');if(!a)return null;const r=a.getBoundingClientRect(),i=a.querySelector('img.ms-av-foto');return {w:r.width,h:r.height,txt:a.textContent.trim(),img:!!i,ok:!!i&&i.complete&&i.naturalWidth>0,cobre:!!i&&Math.abs(i.getBoundingClientRect().width-r.width)<1}}"

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    for w, h in [(390, 844), (1440, 900)]:
        ctx = b.new_context(viewport={'width': w, 'height': h}, service_workers='block'); ctx.add_init_script(SESSION)
        st = install(ctx, perms=PERMS_ALL); s = mock_msg.novo_estado(); st['ig']['msg'] = s
        for c in s['convs']:
            if c['id'] in (1, 3): c['foto'] = VERSAO          # 3 é grupo: a tela não pode pedir foto de grupo
        pedidos, pendentes = [], []

        def perfil(route):
            pedidos.append((route.request.url, route.request.headers.get('x-tk-sessao', ''), route.request.headers.get('x-tk-whats', '')))
            pendentes.append(route)                              # segura a resposta: confere a tela antes de a foto chegar
        ctx.route('**/msg/perfil*', perfil)
        pg = ctx.new_page(); errors = []; pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(BASE + 'admin.html'); pg.wait_for_timeout(1500)
        pg.click('#details-ferramentas > summary'); pg.click('#btn-abrir-mensagens')
        pg.wait_for_selector('#ms-lista .ms-conv[data-id="1"]'); pg.wait_for_timeout(600)
        antes = pg.evaluate(AV, 1)
        assert antes and not antes['img'] and antes['txt'] == 'M', ('antes da foto ficam as iniciais', antes)
        assert len(pedidos) == 1 and '/msg/perfil?c=1' in pedidos[0][0], pedidos
        assert pedidos[0][1] and pedidos[0][2], 'a foto é pedida com a sessão (rota privada)'
        for r in pendentes: r.fulfill(status=200, body=FOTO, headers={'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=86400'})
        pendentes.clear()
        pg.wait_for_function("()=>{const i=document.querySelector('#ms-lista .ms-conv[data-id=\"1\"] .ms-av img.ms-av-foto');return i&&i.complete&&i.naturalWidth>0}")
        depois = pg.evaluate(AV, 1)
        assert depois['ok'] and depois['cobre'] and depois['txt'] == 'M', ('foto por cima das iniciais', depois)
        assert (depois['w'], depois['h']) == (antes['w'], antes['h']), ('o círculo não muda de tamanho', antes, depois)
        sem = pg.evaluate(AV, 4)
        assert sem and not sem['img'] and sem['txt'] == 'J', ('sem foto ficam as iniciais', sem)
        assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), 'sem rolagem lateral na lista'
        pg.screenshot(path=str(OUT / f'lista-{w}.png'))
        # 13/12: tocar na foto amplia, sem abrir a conversa por baixo; Escape fecha
        pg.click('#ms-lista .ms-conv[data-id="1"] .ms-av img.ms-av-foto')
        pg.wait_for_selector('#ms-luz img')
        assert pg.evaluate("!!document.querySelector('#ms-luz img')&&document.querySelector('#ms-luz img').naturalWidth>0"), 'foto ampliada aparece'
        assert pg.locator('.ms-cab').count() == 0 or not pg.locator('.ms-cab').is_visible(), 'tocar na foto não abre a conversa'
        pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
        assert pg.locator('#ms-luz').count() == 0, 'Escape fecha a foto ampliada'
        # abre a conversa: o topo usa a mesma foto guardada em memória (sem novo pedido)
        pg.click('#ms-lista .ms-conv[data-id="1"]')
        pg.wait_for_selector('.ms-cab'); pg.wait_for_timeout(400)
        if pg.locator('.ms-cab .ms-av').is_visible():
            pg.wait_for_function("()=>{const i=document.querySelector('.ms-cab .ms-av img.ms-av-foto');return i&&i.complete&&i.naturalWidth>0}")
        else:
            assert w <= 580, 'no celular o círculo do topo fica oculto (padrão da tela) e não baixa nada'
        assert len(pedidos) == 1, ('cache em memória: sem novo pedido', pedidos)
        assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), 'sem rolagem lateral na conversa'
        pg.screenshot(path=str(OUT / f'conversa-{w}.png'))
        assert not any('c=3' in u for u, _, _ in pedidos), 'grupo não pede foto'
        assert not s['envios']; assert not errors, errors
        print('OK', w, 'foto por cima das iniciais, sem troca de tamanho, cache e grupo sem foto', flush=True); ctx.close()
    b.close()
