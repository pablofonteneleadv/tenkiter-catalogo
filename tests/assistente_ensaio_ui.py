"""14/12/2026: Mensagens → Mais → Automáticos mostra "Assistente virtual: desligada" (sem botão de ligar) e, para o Admin total,
"Rodar ensaio (não envia nada)", que chama POST /msg/assistente/ensaio e lista pergunta → resposta. Worker simulado; nada é enviado."""
import sys, os, json
from urllib.parse import urlparse
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
from mock import *
import mock_msg
from playwright.sync_api import sync_playwright
BASE = os.environ.get("TK_BASE", "http://localhost:8765/")
OK = []; BAD = []
def chk(n, c, e=""):
    (OK if c else BAD).append(n); print(("  ✔ " if c else "  ✘ ") + n + ((" — " + str(e)) if (e and not c) else ""))
SAIDA = os.path.join(AQUI, 'saida', 'assistente-ensaio'); os.makedirs(SAIDA, exist_ok=True)
AXE_ARQ = os.path.join(AQUI, 'axe.min.js'); AXE = open(AXE_ARQ).read() if os.path.exists(AXE_ARQ) else ''
AGORA = "2026-12-14T15:00:00Z"
ASSIST = {"ligada": False, "modelo": "@cf/meta/llama-3.1-8b-instruct-fp8-fast", "maxPorPausa": 3, "tetoDia": 1500, "tetoEnsaio": 2000,
          "hoje": {"neurons": 0, "ensaio": 0, "chamadas": 0, "erros": 0, "esgotado": False}, "respostas": []}
ENSAIO = {"ok": True, "enviado": False, "ligada": False, "modelo": ASSIST["modelo"], "total": 3, "neurons": 27, "respostas": [
    {"pergunta": "Aceita Pix?", "ok": True, "resposta": "Oi! Sou a assistente virtual da TENKiTER. Aceitamos Pix, cartão e dinheiro.", "guarda": ""},
    {"pergunta": "Quanto custa esse vestido?", "ok": True, "resposta": "Isso quem confirma é a equipe, assim que liberar o balcão.", "guarda": "preco"},
    {"pergunta": "Oi", "ok": False, "resposta": "", "guarda": "", "erro": "A IA não respondeu agora."}]}
with sync_playwright() as p:
    b = p.chromium.launch(args=["--no-sandbox"])
    for w, h_ in [(390, 844), (1366, 900)]:
        ctx = b.new_context(viewport={"width": w, "height": h_}, service_workers="block"); ctx.add_init_script(SESSION)
        st = install(ctx, perms=PERMS_ALL, versao='7.40.42'); st['ig'].setdefault('msg', mock_msg.novo_estado())
        ensaios = []; envios = []
        def api(route, _pedido=None):
            req = route.request; path = urlparse(req.url).path
            if path.endswith('/msg/sistema'):
                return route.fulfill(json={"ok": True, "dias": 1, "desde": AGORA, "sistema": [], "automaticas": [], "assistente": ASSIST})
            if path.endswith('/msg/pausas'): return route.fulfill(json={"ok": True, "pausas": []})
            if path.endswith('/msg/assistente/ensaio'):
                ensaios.append((req.method, req.post_data)); return route.fulfill(json=ENSAIO)
            if path.endswith('/msg/enviar') or path.endswith('/msg/iniciar'): envios.append(path)
            route.fallback()
        ctx.route('**/*', api)
        pg = ctx.new_page(); erros = []; pg.on('pageerror', lambda e: erros.append(str(e)))
        pg.goto(BASE + 'admin.html'); pg.wait_for_timeout(1700); pg.click('#details-ferramentas > summary'); pg.locator('#btn-abrir-mensagens').click(); pg.wait_for_selector('#ms-lista .ms-conv'); pg.wait_for_timeout(600)
        pg.click('#ms-nav [data-ms=menu-geral]'); pg.wait_for_timeout(300)
        pg.click('[data-ms=automaticos]'); pg.wait_for_function("document.querySelector('#ms-auto-lista') && !document.querySelector('#ms-auto-lista').hasAttribute('aria-busy') && document.querySelector('#ms-auto-lista').children.length>0")
        t = pg.inner_text('#ms-gaveta')
        chk(f'[{w}] estado "Assistente virtual: desligada" na primeira pintura da lista', 'Assistente virtual: desligada' in t, t[:300])
        chk(f'[{w}] explica quando responde (loja cheia, até 3 por conversa)', 'só com a loja cheia' in t and 'até 3 vezes' in t)
        bt = pg.locator('#ms-gaveta [data-acao="assistente-ensaio"]')
        chk(f'[{w}] botão "Rodar ensaio (não envia nada)"', bt.count() == 1 and bt.inner_text().strip() == 'Rodar ensaio (não envia nada)')
        chk(f'[{w}] não existe botão de ligar a assistente', not any('ligar' in x.lower() and 'assistente' in x.lower() for x in pg.locator('#ms-gaveta button').all_inner_texts()))
        chk(f'[{w}] botão com 44 px de toque', bt.bounding_box()['height'] >= 44, bt.bounding_box())
        bt.click(); pg.wait_for_function("document.querySelector('.ms-assist-ensaio') && document.querySelector('.ms-assist-ensaio').innerText.includes('nada foi enviado')")
        e = pg.inner_text('.ms-assist-ensaio')
        chk(f'[{w}] chama POST /msg/assistente/ensaio uma vez', len(ensaios) == 1 and ensaios[0][0] == 'POST', ensaios)
        chk(f'[{w}] mostra pergunta → resposta e o resumo', 'Aceita Pix?' in e and 'Aceitamos Pix, cartão e dinheiro' in e and '3 perguntas · nada foi enviado · 27 neurons' in e, e)
        chk(f'[{w}] resposta barrada aparece marcada', 'Trocada pela frase segura: falou de preço' in e, e)
        chk(f'[{w}] sem resposta aparece como "ficaria calada"', 'Sem resposta (ficaria calada)' in e)
        chk(f'[{w}] botão volta ao texto normal', bt.inner_text().strip() == 'Rodar ensaio (não envia nada)' and bt.is_enabled())
        chk(f'[{w}] nenhum envio de mensagem', not envios, envios)
        chk(f'[{w}] sem rolagem horizontal', pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        if AXE:
            pg.evaluate(AXE)
            v = pg.evaluate("async()=>{const r=await axe.run(document.querySelector('#ms-gaveta'));return r.violations.filter(v=>['critical','serious'].includes(v.impact)).map(v=>v.id)}")
            chk(f'[{w}] axe sem violação séria na gaveta', not v, v)
        pg.locator('.ms-assist').screenshot(path=os.path.join(SAIDA, f'assistente-{w}.png'))
        chk(f'[{w}] sem erro de JS', not erros, erros); ctx.close()
    b.close()
print("\nFALHAS=%d (%d ok)" % (len(BAD), len(OK)))
sys.exit(1 if BAD else 0)
