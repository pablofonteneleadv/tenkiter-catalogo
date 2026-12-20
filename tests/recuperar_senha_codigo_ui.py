# RH 3.44 (10/12/2026): "Esqueci a senha" por código de 6 números no WhatsApp. RH SIMULADO (3.44 e 3.43); nada sai para a rede.
#  - fluxo novo: identificador -> Enviar código -> número mascarado -> código (6 números, teclado numérico) -> senha 2x -> entra logado
#  - o pedido vai DIRETO ao RH (mesmo numa página do catálogo), com o token público do RH
#  - RH 3.43 ("Ação desconhecida."): cai no fluxo antigo de CPF + nascimento
#  - Admin total: "por segurança, só pela gestão"; senhas diferentes / curtas e código errado com frase legível
import sys, json, os
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
from mock import *
from playwright.sync_api import sync_playwright
OK = []; BAD = []
def chk(n, c, e=""):
    (OK if c else BAD).append(n); print(("  ✔ " if c else "  ✘ ") + n + ((" — " + str(e)) if (e and not c) else ""))
BASE = os.environ.get("TK_BASE", "http://localhost:8765/")
RH = "AKfycbz5TfA0MqmKfc2deigXssPxLii_1yl-GyOokytCtnIqT4Uehja915MsUCvjHY4Z25TJ"
AXE_ARQ = os.path.join(AQUI, 'axe.min.js'); AXE = open(AXE_ARQ).read() if os.path.exists(AXE_ARQ) else ''
SAIDA = os.path.join(AQUI, 'saida', 'recuperar-codigo'); os.makedirs(SAIDA, exist_ok=True)
def axe(pg, rotulo):
    if not AXE: print("  (axe.min.js ausente: acessibilidade não conferida)"); return
    pg.evaluate(AXE)
    r = pg.evaluate("async()=>{const r=await axe.run('#tkc-recuperar',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return r.violations.map(v=>v.id+' x'+v.nodes.length)}")
    chk('axe — ' + rotulo, not r, r)
USUARIO = {"whatsapp": "88988882748", "name": "Ana Souza", "level": 1, "permissoes": ["portal", "manual_1", "avaliacoes", "cliente"], "perfil": "Cliente, Aluno"}
def novo(b, modo, viewport={"width": 390, "height": 844}, movel=True):
    ctx = b.new_context(viewport=viewport, is_mobile=movel, has_touch=movel)
    install(ctx, perms=PERMS_ALL, log=[]); cfg = {"acoes": [], "rh": [], "modo": modo, "erros": 0, "puxar": []}
    def h(route):
        r = route.request
        if r.url.endswith("/msg/sistema/puxar"):   # 20/12: a tela só avisa o Mensageiro para buscar a mensagem no RH
            cfg["puxar"].append(r.post_data or ""); return route.fulfill(json={"ok": True, "enviadas": 1}, headers={"access-control-allow-origin": "*"})
        if "script.google.com" in r.url and r.method == "POST":
            body = json.loads(r.post_data or "{}"); a = body.get("action"); cfg["acoes"].append(body)
            if a in ("senha_codigo_pedir", "senha_codigo_trocar"):
                cfg["rh"].append({"url_rh": RH in r.url, "token": body.get("token"), **body})
                if cfg["modo"] == "3.43": return route.fulfill(json={"ok": False, "erro": "Ação desconhecida."})
                if a == "senha_codigo_pedir":
                    ident = str(body.get("identificador", ""))
                    if "99990000" in ident: return route.fulfill(json={"ok": False, "precisaGestao": True, "adminTotal": True, "erro": "Por segurança, a senha desta conta só pode ser trocada pela gestão."})
                    return route.fulfill(json={"ok": True, "enviado": True, "mascarado": "(88) 9****-2748", "mensagem": "Enviamos um código de 6 números para o WhatsApp (88) 9****-2748. Ele vale por 10 minutos."})
                if body.get("codigo") != "482913":
                    cfg["erros"] += 1
                    return route.fulfill(json={"ok": False, "codigoInvalido": True, "restam": 5 - cfg["erros"], "erro": "Código errado. Restam %d tentativas." % (5 - cfg["erros"])})
                return route.fulfill(json={"ok": True, "sessao": "tk3.88988882748.9999999999.abc", "usuario": USUARIO})
            if a == "recuperar_senha":
                if body.get("cpf") != "52998224725": return route.fulfill(json={"ok": False, "naoConfere": True, "erro": "Os dados não conferem. Preencha o CPF e a data de nascimento exatamente como você cadastrou."})
                return route.fulfill(json={"ok": True, "sessao": "tk3.88988882748.9999999999.abc", "usuario": USUARIO})
        route.fallback()
    ctx.route("**/*", h); return ctx, cfg
def abrir(ctx, pagina="treinamentos.html", ident="88988882748"):
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("dialog", lambda d: d.accept())
    pg.goto(BASE + pagina); pg.wait_for_timeout(1300)
    pg.evaluate("i=>TKConta.abrirRecuperar({identificador:i,chamar:async()=>({ok:false,erro:'chamada da página'}),aoEntrar:r=>{window.__entrou=r}})", ident)
    pg.wait_for_selector("#tkc-recuperar.aberto"); return pg, errs

with sync_playwright() as p:
    b = p.chromium.launch(args=["--no-sandbox"])
    print("== RH 3.44: fluxo novo (celular) ==")
    ctx, cfg = novo(b, "3.44"); pg, errs = abrir(ctx)
    ov = pg.locator("#tkc-recuperar")
    chk("primeira tela pede só o identificador e o botão Enviar código", pg.locator("#tkc-ident").input_value() == "88988882748" and pg.locator("#tkc-enviar").inner_text() == "Enviar código" and pg.locator("#tkc-cpf").count() == 0)
    axe(pg, "tela do identificador"); pg.screenshot(path=os.path.join(SAIDA, "1-identificador-celular.png"))
    pg.fill("#tkc-ident", ""); pg.click("#tkc-enviar"); pg.wait_for_timeout(200)
    chk("sem identificador: frase clara e nada enviado", "Digite seu WhatsApp" in ov.inner_text() and not cfg["rh"])
    pg.fill("#tkc-ident", "(88) 98888-2748"); pg.click("#tkc-enviar"); pg.wait_for_selector("#tkc-codigo6", timeout=5000)
    chk("pedido foi direto ao RH com o token público", cfg["rh"] and cfg["rh"][0]["url_rh"] and cfg["rh"][0]["token"] == "tenkiter2026" and cfg["rh"][0]["identificador"] == "(88) 98888-2748", cfg["rh"][:1])
    chk("mostra o número mascarado", "(88) 9****-2748" in ov.inner_text())
    pg.wait_for_timeout(300)
    chk("depois do pedido, avisa o Mensageiro para buscar a mensagem (corpo vazio, sem código nem número)", cfg["puxar"] == ["{}"], cfg["puxar"])
    c6 = pg.locator("#tkc-codigo6")
    chk("campo do código: 6 dígitos, teclado numérico, código de uso único", c6.get_attribute("inputmode") == "numeric" and c6.get_attribute("maxlength") == "6" and c6.get_attribute("autocomplete") == "one-time-code")
    try: pg.wait_for_function("document.activeElement && document.activeElement.id === 'tkc-codigo6'", timeout=3000)   # o foco vem num setTimeout curto
    except Exception: pass
    chk("foco vai para o código", pg.evaluate("document.activeElement && document.activeElement.id") == "tkc-codigo6")
    axe(pg, "tela do código"); pg.screenshot(path=os.path.join(SAIDA, "2-codigo-celular.png"))
    c6.fill("48a2b9"); chk("só números no código", c6.input_value() == "4829")
    c6.fill("4829"); pg.fill("#tkc-nova1", "senha-nova-1"); pg.fill("#tkc-nova2", "senha-nova-1"); pg.click("#tkc-trocar"); pg.wait_for_timeout(200)
    chk("código incompleto: frase legível, nada enviado", "6 números" in ov.inner_text() and len(cfg["rh"]) == 1)
    c6.fill("482913"); pg.fill("#tkc-nova1", "curta"); pg.fill("#tkc-nova2", "curta"); pg.click("#tkc-trocar"); pg.wait_for_timeout(200)
    chk("senha curta barrada na tela", "pelo menos 8" in ov.inner_text() and len(cfg["rh"]) == 1)
    pg.fill("#tkc-nova1", "senha-nova-1"); pg.fill("#tkc-nova2", "senha-nova-2"); pg.click("#tkc-trocar"); pg.wait_for_timeout(200)
    chk("senhas diferentes barradas na tela", "não são iguais" in ov.inner_text() and len(cfg["rh"]) == 1)
    c6.fill("111111"); pg.fill("#tkc-nova2", "senha-nova-1"); pg.click("#tkc-trocar"); pg.wait_for_timeout(600)
    chk("código errado: frase do servidor, sem JSON", "Código errado" in ov.inner_text() and "{" not in ov.inner_text(), ov.inner_text()[-200:])
    pg.locator("#tkc-recuperar button:has-text('Enviar outro código')").click(); pg.wait_for_timeout(600)
    chk("reenviar pede outro código ao RH", sum(1 for x in cfg["rh"] if x["action"] == "senha_codigo_pedir") == 2 and "outro código" in ov.inner_text())
    pg.wait_for_timeout(300)
    chk("reenviar também avisa o Mensageiro", len(cfg["puxar"]) == 2, cfg["puxar"])
    c6.fill("482913"); pg.click("#tkc-trocar"); pg.wait_for_timeout(900)
    tr = [x for x in cfg["rh"] if x["action"] == "senha_codigo_trocar"][-1]
    chk("troca enviada com identificador, código e senha nova", tr["codigo"] == "482913" and tr["novaSenha"] == "senha-nova-1" and tr["identificador"] == "(88) 98888-2748", tr)
    chk("entrou logado (aoEntrar com usuario e sessao) e a janela fechou", pg.evaluate("!!(window.__entrou&&window.__entrou.sessao&&window.__entrou.usuario)") and pg.locator("#tkc-recuperar").count() == 0)
    chk("sem erro de JS", not errs, errs); ctx.close()

    print("== RH 3.44: Admin total ==")
    ctx, cfg = novo(b, "3.44"); pg, errs = abrir(ctx, ident="88999990000")
    pg.click("#tkc-enviar"); pg.wait_for_timeout(700)
    t = pg.locator("#tkc-recuperar").inner_text()
    chk("Admin total vê: por segurança, só pela gestão", "só pode ser trocada pela gestão" in t and pg.locator("#tkc-codigo6").count() == 0, t[:200])
    chk("oferece chamar a gestão no WhatsApp", pg.locator("#tkc-recuperar a[href^='https://wa.me/']").count() == 1)
    ctx.close()

    print("== RH 3.43 publicado: cai no fluxo antigo ==")
    ctx, cfg = novo(b, "3.43"); pg, errs = abrir(ctx)
    pg.click("#tkc-enviar"); pg.wait_for_selector("#tkc-cpf", timeout=5000)
    chk("ação desconhecida: abre o formulário de CPF + nascimento com o identificador", pg.locator("#tkc-ident").input_value() == "88988882748" and pg.locator("#tkc-nasc").count() == 1)
    chk("tentou o RH uma vez só", len(cfg["rh"]) == 1)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
    ctx.close()
    ctx, cfg = novo(b, "3.43"); pg, errs = abrir(ctx)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
    pg.evaluate("TKConta.abrirRecuperar({identificador:'88988882748',chamar:async p=>{window.__pag=(window.__pag||[]).concat(p.action);return p.action==='recuperar_senha'?{ok:true,sessao:'tk3.x',usuario:{whatsapp:'88988882748'}}:{ok:false,erro:'x'}},aoEntrar:r=>{window.__entrou=r}})")
    pg.click("#tkc-enviar"); pg.wait_for_selector("#tkc-cpf", timeout=5000)
    pg.fill("#tkc-cpf", "52998224725"); pg.fill("#tkc-nasc", "03052001"); pg.fill("#tkc-nova", "senha-nova-1")
    pg.locator("#tkc-recuperar button:has-text('Trocar a senha e entrar')").click(); pg.wait_for_timeout(600)
    chk("no fluxo antigo a troca vai pelo backend da página e entra", pg.evaluate("(window.__pag||[]).includes('recuperar_senha') && !!window.__entrou"))
    pg.evaluate("TKConta.abrirRecuperar({identificador:'88988882748',chamar:async()=>({ok:false})})"); pg.wait_for_timeout(300)
    chk("depois de saber que o RH é 3.43, abre direto no fluxo antigo (sem perguntar de novo)", pg.locator("#tkc-cpf").count() == 1)
    ctx.close()

    print("== desktop e página do catálogo ==")
    ctx, cfg = novo(b, "3.44", viewport={"width": 1280, "height": 800}, movel=False); pg, errs = abrir(ctx, "index.html")
    pg.screenshot(path=os.path.join(SAIDA, "3-identificador-desktop.png"))
    pg.click("#tkc-enviar"); pg.wait_for_selector("#tkc-codigo6", timeout=5000)
    chk("no catálogo o código também vai direto ao RH", cfg["rh"] and cfg["rh"][0]["url_rh"])
    box = pg.evaluate("(()=>{const r=document.querySelector('#tkc-recuperar .tkc-box').getBoundingClientRect();return [r.width,r.height]})()")
    chk("janela centralizada e compacta no desktop (até 460 px)", box[0] <= 461, box)
    alturas = pg.evaluate("[...document.querySelectorAll('#tkc-recuperar button')].filter(b=>b.offsetParent).map(b=>b.getBoundingClientRect().height)")
    chk("botões com alvo de toque de 44 px ou mais", alturas and min(alturas) >= 44, alturas)
    pg.screenshot(path=os.path.join(SAIDA, "4-codigo-desktop.png"))
    chk("sem erro de JS", not errs, errs); ctx.close()
    b.close()
print("\n%d ok, %d falhas" % (len(OK), len(BAD)))
sys.exit(1 if BAD else 0)
