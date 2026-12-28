"""8.18.0: liberar curso em Treinamentos avisa pelo WhatsApp 1 (POST /cursos/avisar do servidor das Mensagens). RH e servidor simulados."""
import sys, os, json
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
from mock import *
from playwright.sync_api import sync_playwright
BASE = os.environ.get("TK_BASE", "http://localhost:8765/")
OK = []; BAD = []
def chk(n, c, e=""):
    (OK if c else BAD).append(n); print(("  ✔ " if c else "  ✘ ") + n + ((" — " + str(e)[:500]) if (e and not c) else ""))
nivel = {"m1": 10}; modelo = {"nome": "Funcionário", "desc": "", "permissoes": {"portal": True, "manual_1": True}, "protegido": False, "configurado": True, "pessoas": 2}; avisos = []; resposta = {"ok": True}; dialogos = []; aceitar = [True]; erros = []
def rh(route):
    try: b = json.loads(route.request.post_data or "{}")
    except Exception: b = {}
    a = b.get("action")
    if a == "treinamento_conteudo":
        return route.fulfill(json={"ok": True, "provas": {}, "resets": {}, "manuais": [{"id": "m1", "titulo": "Iniciando na loja", "blurb": "", "nivelMinimo": nivel["m1"], "ordem": 1, "liberado": True, "docUrl": "https://docs.google.com/document/d/aaa/edit", "parts": [{"title": "P", "chapters": [{"title": "C", "id": "l1", "hash": "h", "blocks": []}]}]}]}, headers={"access-control-allow-origin": "*"})
    if a == "atualizar_manual_config":
        nivel["m1"] = b["nivelMinimo"]; return route.fulfill(json={"ok": True}, headers={"access-control-allow-origin": "*"})
    if a == "acessos_status": st["acpessoas"][1]["status"] = b["novoStatus"]
    if a in ("acessos_modelos_listar", "acessos_modelos_salvar"):
        if a == "acessos_modelos_salvar": modelo.update(nome=b["nome"], permissoes={k: True for k in b["permissoes"]})
        return route.fulfill(json={"ok": True, "revisao": 1, "permissoes": [{"chave": k, "rotulo": k, "grupo": "Cursos"} for k in ("portal", "manual_1", "manual_2")], "modelos": [dict(modelo)]}, headers={"access-control-allow-origin": "*"})
    if "action=versao" in route.request.url: return route.fulfill(json={"ok": True, "versao": "3.45", "acessos": True, "acessosConfiguraveis": True, "conteudoProtegido": True, "configQuizProtegida": True}, headers={"access-control-allow-origin": "*"})
    return route.fallback()
def avisar(route):
    b = json.loads(route.request.post_data); avisos.append(b); r = dict(resposta)
    if b.get("confirmar"): r["agendado"] = True
    return route.fulfill(json=r, headers={"access-control-allow-origin": "*"})
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, service_workers="block", locale="pt-BR")
    ctx.add_init_script(SESSION); st = install(ctx, perms=PERMS_ALL + ["avaliacoes", "manual_1"], log=[], versao="3.7", protegido=True)
    ctx.route("**/script.google.com/**", rh); ctx.route("**/cursos/avisar", avisar)
    pg = ctx.new_page(); pg.on("pageerror", lambda e: erros.append(str(e)))
    pg.on("dialog", lambda d: (dialogos.append(d.message), d.accept() if aceitar[0] else d.dismiss()))
    pg.goto(BASE + "treinamentos.html?painel=rh"); pg.wait_for_timeout(1800)
    texto = lambda: pg.inner_text("body")
    abre = lambda: pg.evaluate("document.querySelectorAll('details').forEach(d => { if (d.querySelector('.manual-nivel-sel')) d.open = true; })")

    print("== curso ==")
    pg.click('.admin-tab[data-tab="conteudo"]'); pg.wait_for_selector(".manual-nivel-sel", state="attached"); abre(); pg.wait_for_timeout(300)
    chk("curso em teste (nível 10) não oferece aviso", not pg.locator(".manual-avisar-btn").is_visible())
    resposta.update(total=3, titulo="Iniciando na loja")
    pg.select_option(".manual-nivel-sel", "1"); pg.wait_for_selector(".manual-avisar-btn"); pg.wait_for_timeout(500)
    chk("mudar o nível consulta e depois confirma, dizendo de qual nível veio", len(avisos) == 2 and avisos[0]["manualId"] == "m1" and avisos[0]["de"] == 10 and not avisos[0].get("confirmar") and avisos[1]["confirmar"] is True, avisos)
    chk("a pergunta diz quantas pessoas, por onde e o ritmo", dialogos and "3 pessoas" in dialogos[-1] and "WhatsApp 1" in dialogos[-1] and "8h às 20h" in dialogos[-1], dialogos)
    chk("confirma na tela", "na fila para 3 pessoas" in texto())
    chk("vai com a sessão de quem está usando", avisos[0]["whatsapp"] and avisos[0]["sessao"])
    aceitar[0] = False; avisos.clear(); resposta.update(total=1, parcial=True)
    pg.click(".manual-avisar-btn"); pg.wait_for_timeout(500)
    chk("Cancelar não manda nada", len(avisos) == 1 and not avisos[0].get("confirmar") and "de" not in avisos[0], avisos)
    chk("uma pessoa no singular e aviso de lista incompleta", "1 pessoa " in dialogos[-1] and "pode faltar alguém" in dialogos[-1], dialogos[-1])
    aceitar[0] = True; avisos.clear(); n = len(dialogos); resposta.clear(); resposta.update(ok=True, total=0, titulo="x")
    pg.click(".manual-avisar-btn"); pg.wait_for_timeout(500)
    chk("todo mundo já avisado: explica, sem perguntar", len(dialogos) == n and "já foi avisado" in texto())
    resposta.clear(); resposta.update(ok=False, erro="O RH não respondeu a lista de pessoas. Tente de novo.")
    pg.click(".manual-avisar-btn"); pg.wait_for_timeout(500)
    chk("falha: diz o motivo e que o curso está salvo", "O RH não respondeu" in texto() and "O curso está salvo" in texto())
    cx = pg.locator(".manual-avisar-btn").bounding_box()
    chk("botão com 44 px e tela sem rolagem horizontal", cx["height"] >= 44 and pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), cx)

    chk("falha não some sozinha", (pg.wait_for_timeout(9500), "O curso está salvo" in texto())[1])
    print("== voltar atrás ==")
    avisos.clear(); resposta.clear(); resposta.update(ok=True, total=2, titulo="Iniciando na loja"); nivel["m1"] = 10
    pg.reload(); pg.wait_for_timeout(1800); pg.click('.admin-tab[data-tab="conteudo"]'); pg.wait_for_selector(".manual-nivel-sel", state="attached"); abre()
    pg.evaluate("""() => { const s=document.querySelector('.manual-nivel-sel'); const m=v=>{s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}))}; m('1'); setTimeout(()=>m('10'), 60); }"""); pg.wait_for_timeout(1500)
    chk("10 para 1 e logo 1 para 10: o servidor recebe a volta por último", [a.get("de") for a in avisos][:3] == [10, 10, 1] and avisos[-1]["de"] == 1, avisos)

    print("== pessoa ==")
    avisos.clear(); resposta.clear(); resposta.update(ok=True, total=2)
    pg.click('.admin-tab[data-tab="acessos"]'); pg.wait_for_selector(".ac-card"); pg.wait_for_timeout(500)
    pg.locator(".ac-ferramentas summary").click(); pg.click("#ac-todos"); pg.wait_for_timeout(500)
    card = pg.locator('.ac-card[data-whats="88988887777"]')
    if not card.locator('.ac-perfis-detalhes').evaluate('(e)=>e.open'): card.locator('.ac-perfis-detalhes summary').click()
    card.locator('input[data-perfil-set="Aluno"]').check(); pg.wait_for_timeout(900)
    chk("dar perfil avisa a pessoa, com o que ela já abria antes", len(avisos) == 1 and avisos[0]["alvo"] == "88988887777" and avisos[0]["antes"] == [], avisos)
    chk("a tela diz que ela vai receber", "Cris vai receber no WhatsApp: 2 cursos liberados" in texto())
    avisos.clear(); st_btn = lambda: pg.locator('.ac-card[data-whats="88988887777"] .ac-status')
    if not st_btn().is_visible(): pg.evaluate("document.querySelectorAll('.ac-card details').forEach(d => d.open = true)")
    st_btn().click(); pg.wait_for_timeout(900)
    chk("desativar cancela o que está na fila", len(avisos) == 1 and avisos[0]["alvo"] == "88988887777" and avisos[0]["antes"] == [1, 2, 3], avisos)
    if not st_btn().is_visible(): pg.evaluate("document.querySelectorAll('.ac-card details').forEach(d => d.open = true)")
    chk("botão virou Reativar", st_btn().inner_text() == "Reativar"); n = len(dialogos); st_btn().click(); pg.wait_for_timeout(900)
    chk("reativar pergunta antes de avisar", len(dialogos) == n + 1 and "Avisar Cris" in dialogos[-1] and avisos[-1]["antes"] == [], (dialogos[n:], avisos))
    print("== perfil ==")
    avisos.clear(); pg.click('[data-tab="permissoes"]'); pg.wait_for_selector(".rp-linha")
    pg.locator(".rp-linha", has_text="Funcionário").click(); pg.evaluate("document.querySelectorAll('.rp-grupo').forEach(d => d.open = true)")
    pg.locator('[data-rp-chave="manual_2"]').check(); pg.get_by_role("button", name="Salvar acesso", exact=True).click(); pg.wait_for_selector(".rp-sucesso"); pg.wait_for_timeout(500)
    chk("perfil ganhou curso: consulta, pergunta e confirma", len(avisos) == 2 and avisos[0]["perfil"] == "Funcionário" and avisos[0]["antes"] == [1] and "88988887777" in avisos[0]["retrato"] and avisos[1].get("confirmar") and "2 pessoas ganharam acesso" in dialogos[-1], (avisos, dialogos[-1]))
    avisos.clear(); pg.locator(".rp-linha", has_text="Funcionário").click(); pg.locator("#rp-nome").fill("Funcionário da loja"); pg.get_by_role("button", name="Salvar acesso", exact=True).click(); pg.wait_for_selector(".rp-sucesso"); pg.wait_for_timeout(400)
    chk("perfil salvo sem mexer nos cursos: nada", not avisos, avisos)
    chk("sem erro de JavaScript", not erros, erros)
    ctx.close(); b.close()
print("\nOK=%d FALHAS=%d %s" % (len(OK), len(BAD), BAD)); sys.exit(1 if BAD else 0)
