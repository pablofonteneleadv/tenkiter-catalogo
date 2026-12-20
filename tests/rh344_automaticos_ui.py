"""RH 3.44 (10/12/2026): (1) curriculos.html mostra o resumo dos acessos automáticos depois de salvar o status
(Estagiando / Desistiu / erro do WhatsApp) e o registro "Automático" no histórico; (2) Mensagens → Mais → "Automáticos"
(só Admin total) com Hoje / 7 / 30 dias, sem códigos; /msg/pausas ausente (404) vira lista vazia. Tudo simulado."""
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
SAIDA = os.path.join(AQUI, 'saida', 'rh344-automaticos'); os.makedirs(SAIDA, exist_ok=True)
AXE_ARQ = os.path.join(AQUI, 'axe.min.js'); AXE = open(AXE_ARQ).read() if os.path.exists(AXE_ARQ) else ''
CV = {"CvId": "CV1", "Nome": "Ana Souza", "WhatsApp": "88988882748", "Status": "Novo", "Criado": "2026-12-01T12:00:00Z", "Etapa": "Enviado", "Historico": "[]"}
def resp(route, corpo):
    route.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"}, body=json.dumps(corpo))
with sync_playwright() as p:
    b = p.chromium.launch(args=["--no-sandbox"])
    print("== curriculos.html: resumo da automação ==")
    ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, service_workers="block")
    ctx.add_init_script(SESSION); install(ctx, perms=PERMS_ALL, versao="4.1", protegido=True)
    pg = ctx.new_page(); erros = []; pg.on("pageerror", lambda e: erros.append(str(e))); pg.on("dialog", lambda d: d.accept())
    respostas = []; bv_pedidos = []; bv_resp = [{"ok": True}]
    def h(route):
        r = route.request
        if r.method != "POST": return route.fallback()
        if r.url.endswith("/cv/boas-vindas"):   # 19/12: boas-vindas pelo Mensageiro
            bv_pedidos.append(json.loads(r.post_data or "{}")); return resp(route, bv_resp.pop(0) if bv_resp else {"ok": True})
        try: d = json.loads(r.post_data or "{}")
        except Exception: return route.fallback()
        a = d.get("action")
        if a == "curriculos_listar": return resp(route, {"ok": True, "curriculos": [dict(CV)], "status": ["Novo", "Entrevista", "Estagiando", "Desistiu", "Demitida", "Descartada"], "motivos": []})
        if a == "curriculos_treinamento": return resp(route, {"ok": True, "acessoConferido": True, "leitura": [], "resultados": []})
        if a == "curriculos_atualizar": return resp(route, respostas.pop(0))
        return route.fallback()
    pg.route("**/*", h)
    pg.goto(BASE + "curriculos.html"); pg.wait_for_timeout(2500)
    pg.evaluate("document.querySelectorAll('[data-k=st]').length || 0")
    pg.click(".item .topo"); pg.wait_for_timeout(500)
    hist = json.dumps([{"status": "Estagiando", "quando": "2026-12-10", "obs": "", "registradoEm": "2026-12-10T12:00:00Z", "auto": "Acessos de estágio liberados; boas-vindas enviadas pelo WhatsApp 1."}])
    respostas.append({"ok": True, "historico": hist, "automacao": {"tipo": "estagio", "acessos": True, "mensagem": "enviada", "erroWhatsApp": False, "resumo": "Acessos de estagiária liberados e mensagem enviada"}})
    pg.select_option("[data-k=st]", "Estagiando")
    if pg.locator("[data-k=dev]").is_visible(): pg.fill("[data-k=dev]", "2026-12-10")
    pg.click("[data-k=sv]"); pg.wait_for_timeout(700)
    ms = pg.inner_text("[data-k=ms]")
    chk("Estagiando: 'Acessos de estagiária liberados e mensagem enviada'", "Acessos de estagiária liberados e mensagem enviada" in ms, ms)
    chk("RH já enviou: a tela não pede outra mensagem ao Mensageiro", not bv_pedidos, bv_pedidos)
    chk("botão 'Enviar boas-vindas' aparece com Estagiando", pg.locator("[data-k=bv]").is_visible())
    chk("resumo anunciado (role=status) e sem cor de erro", pg.get_attribute("[data-k=ms]", "role") == "status" and "erro-auto" not in (pg.get_attribute("[data-k=ms]", "class") or ""))
    chk("histórico mostra o registro automático", "Automático: Acessos de estágio liberados" in pg.inner_text("[data-k=hist]"))
    pg.screenshot(path=os.path.join(SAIDA, "curriculo-estagiando.png"), full_page=True)
    respostas.append({"ok": True, "historico": hist, "automacao": {"tipo": "retirada", "acessos": True, "mensagem": "nao", "resumo": "Acessos retirados: ficou só Cliente e Aluno"}})
    pg.select_option("[data-k=st]", "Desistiu"); pg.click("[data-k=sv]"); pg.wait_for_timeout(700)
    chk("Desistiu: 'Acessos retirados: ficou só Cliente e Aluno'", "Acessos retirados: ficou só Cliente e Aluno" in pg.inner_text("[data-k=ms]"))
    respostas.append({"ok": True, "historico": hist, "automacao": {"tipo": "estagio", "acessos": True, "mensagem": "falhou", "erroWhatsApp": True, "resumo": "Acessos de estagiária liberados, mas a mensagem de boas-vindas não foi enviada pelo WhatsApp. Avise a pessoa por outro meio."}})
    pg.select_option("[data-k=st]", "Estagiando")
    if pg.locator("[data-k=dev]").is_visible(): pg.fill("[data-k=dev]", "2026-12-10")
    pg.click("[data-k=sv]"); pg.wait_for_timeout(700)
    t = pg.inner_text("[data-k=ms]")
    chk("Apps Script falhou: a tela manda as boas-vindas pelo Mensageiro (número e nome do currículo, sessão de quem salvou)", len(bv_pedidos) == 1 and bv_pedidos[0].get("destino") == CV.get("WhatsApp") and bv_pedidos[0].get("nome") == CV.get("Nome") and bv_pedidos[0].get("sessao"), bv_pedidos)
    chk("Mensageiro enviou: 'boas-vindas enviadas pelo WhatsApp 1 ✓' sem destaque de erro", "boas-vindas enviadas pelo WhatsApp 1" in t and "erro-auto" not in (pg.get_attribute("[data-k=ms]", "class") or "") and "{" not in t, t)
    bv_resp.append({"ok": False, "incerto": True, "erro": "O WhatsApp 1 não confirmou o envio. Confira no WhatsApp antes de mandar de novo."})
    pg.click("[data-k=bv]"); pg.wait_for_timeout(700)
    t = pg.inner_text("[data-k=ms]")
    chk("botão reenvia (com confirmação) e mostra o erro legível em destaque", len(bv_pedidos) == 2 and "não confirmou o envio" in t and "erro-auto" in (pg.get_attribute("[data-k=ms]", "class") or ""), t)
    respostas.append({"ok": True, "historico": hist})
    pg.select_option("[data-k=st]", "Entrevista"); pg.click("[data-k=sv]"); pg.wait_for_timeout(700)
    chk("status sem automação (RH 3.43 ou status comum): só 'Salvo ✓'", pg.inner_text("[data-k=ms]").strip() == "Salvo ✓", pg.inner_text("[data-k=ms]"))
    chk("fora de Estagiando o botão de boas-vindas some", not pg.locator("[data-k=bv]").is_visible())
    chk("sem erro de JS (currículos)", not erros, erros); ctx.close()

    print("== Mensagens → Mais → Automáticos ==")
    for w, h_, pausas_existe in [(390, 844, False), (1366, 900, True)]:
        ctx = b.new_context(viewport={"width": w, "height": h_}, service_workers="block"); ctx.add_init_script(SESSION)
        st = install(ctx, perms=PERMS_ALL, versao='7.40.42'); st['ig'].setdefault('msg', mock_msg.novo_estado())
        pedidos = []
        agora = "2026-12-10T15:00:00Z"
        def api(route, _pedido=None, pausas_existe=pausas_existe):   # o Playwright passa (route, request)
            req = route.request; path = urlparse(req.url).path
            if path.endswith('/msg/sistema'):
                q = urlparse(req.url).query; pedidos.append(q)
                dias = 30 if 'dias=30' in q else 1
                sis = [{"id": 1, "tipo": "senha", "whats": "(88) 9****-2748", "estado": "enviado", "em": agora}, {"id": 2, "tipo": "boas_vindas", "whats": "(88) 9****-4444", "estado": "erro", "em": agora}]
                if dias == 30: sis.append({"id": 3, "tipo": "senha", "whats": "(88) 9****-1111", "estado": "sem_confirmacao", "em": "2026-11-20T12:00:00Z"})
                return route.fulfill(json={"ok": True, "dias": dias, "sistema": sis, "automaticas": [{"id": 9, "conversa": 1, "canal": "whatsapp1", "em": agora, "previa": "Olá! Já já respondemos.", "nome": "Cliente Auto"}]})
            if path.endswith('/msg/pausas'):
                if not pausas_existe: return route.fulfill(status=404, json={"ok": False, "erro": "Rota não encontrada."})
                return route.fulfill(json={"ok": True, "pausas": [{"inicio": agora, "fim": "2026-12-10T15:30:00Z", "motivo": "Loja cheia", "nome": "Karla"}]})
            route.fallback()
        ctx.route('**/*', api)
        pg = ctx.new_page(); erros = []; pg.on('pageerror', lambda e: erros.append(str(e)))
        pg.goto(BASE + 'admin.html'); pg.wait_for_timeout(1700); pg.click('#details-ferramentas > summary'); pg.locator('#btn-abrir-mensagens').click(); pg.wait_for_selector('#ms-lista .ms-conv'); pg.wait_for_timeout(600)
        pg.click('#ms-nav [data-ms=menu-geral]'); pg.wait_for_timeout(300)
        chk(f'[{w}] item Automáticos no grupo Gestão do menu Mais', pg.locator('[data-ms=automaticos]').count() == 1)
        pg.click('[data-ms=automaticos]'); pg.wait_for_function("document.querySelector('#ms-auto-lista') && !document.querySelector('#ms-auto-lista').hasAttribute('aria-busy') && document.querySelector('#ms-auto-lista').children.length>0")
        t = pg.inner_text('#ms-gaveta')
        chk(f'[{w}] abre em Hoje e lista senha e boas-vindas com número mascarado', 'dias=1' in pedidos[0] and 'Código de "Esqueci a senha"' in t and 'Boas-vindas de estágio' in t and '(88) 9****-2748' in t, t[:300])
        chk(f'[{w}] estado legível (Enviada / Falhou)', 'Enviada' in t and 'Falhou' in t)
        chk(f'[{w}] respostas automáticas aparecem', 'Cliente Auto' in t and 'Já já respondemos' in t)
        if pausas_existe: chk(f'[{w}] pausas do modo loja cheia aparecem', 'Loja cheia' in t and 'Por Karla' in t, t[-300:])
        else: chk(f'[{w}] /msg/pausas ainda não existe (404): seção vazia, sem erro', 'Pausas do modo loja cheia (0)' in t and 'Nada neste período' in t, t)
        pg.click('#ms-gaveta [data-dias="30"]'); pg.wait_for_function("document.querySelector('#ms-gaveta').innerText.includes('9****-1111')")
        chk(f'[{w}] filtro 30 dias recarrega e marca o botão', any('dias=30' in q for q in pedidos) and pg.get_attribute('#ms-gaveta [data-dias="30"]', 'aria-pressed') == 'true' and 'Sem confirmação do WhatsApp' in pg.inner_text('#ms-gaveta'))
        chk(f'[{w}] sem rolagem horizontal', pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        alt = pg.evaluate("[...document.querySelectorAll('#ms-gaveta [data-dias]')].map(b=>b.getBoundingClientRect().height)")
        chk(f'[{w}] filtros com 44 px de toque', min(alt) >= 44, alt)
        if AXE:
            pg.evaluate(AXE)
            v = pg.evaluate("async()=>{const r=await axe.run(document.querySelector('#ms-gaveta'));return r.violations.filter(v=>['critical','serious'].includes(v.impact)).map(v=>v.id)}")
            chk(f'[{w}] axe sem violação séria na gaveta', not v, v)
        pg.screenshot(path=os.path.join(SAIDA, f'automaticos-{w}.png'))
        pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
        chk(f'[{w}] Esc fecha a gaveta', pg.locator('#ms-gaveta').count() == 0)
        chk(f'[{w}] sem erro de JS (Mensagens)', not erros, erros); ctx.close()
    b.close()
print("\n%d ok, %d falhas" % (len(OK), len(BAD)))
sys.exit(1 if BAD else 0)
