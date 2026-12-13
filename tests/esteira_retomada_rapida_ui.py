"""Volta para a Esteira sem esperar a conferência ao vivo (medida de 02–10/12: retomada de Hoje e Fotos levava 3–5 s).

Com /esteira/sincronizar simulado LENTO (5 s), a cópia guardada da MESMA conta, de hoje e da mesma aba aparece antes de 1 s
na volta para Hoje e para Fotos; a conferência chega depois e decide: igual mantém a tela sem nova leitura; acesso revogado
fecha para a entrada e apaga a cópia; acesso diferente apaga a cópia e recarrega. Outra conta nunca vê a cópia.
Tudo simulado (perfil Chromium em disco, APIs falsas); nada vai ao Apps Script, ao Worker real nem ao servidor de mídia."""
from datetime import datetime, timedelta, timezone
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

AQUI = Path(__file__).parent
fonte = AQUI / "esteira_retomada_fotos_ui.py"
fx = {"__file__": str(fonte), "__name__": "retomada_base"}
exec(compile(fonte.read_text(encoding="utf-8").split("\nwith sync_playwright() as p:")[0], str(fonte), "exec"), fx)
BASE, LER, ACESSO = fx["BASE"], fx["LER"], fx["ACESSO"]
DIA = (datetime.now(timezone.utc) - timedelta(hours=3)).date().isoformat()
EVID = Path(os.environ.get("TK_EVID", AQUI / "saida" / "esteira-fluidez" / "retomada-rapida"))
EVID.mkdir(parents=True, exist_ok=True)
LENTO_MS = 5000
REVOGADO = "Seu acesso não permite entrar na Esteira."

ok, falhas = 0, []


def chk(nome, cond, det=None):
    global ok
    if cond:
        ok += 1
        print("  ✔ " + nome, flush=True)
    else:
        falhas.append(nome)
        print("  ✘ " + nome + ("" if det is None else " — " + str(det)[:400]), flush=True)


def contexto(chromium, perfil, estado, largura=390, altura=844):
    ctx, pg, caixa, pedidos = fx["contexto"](chromium, perfil, largura, altura, estado)

    def hoje(rota):
        req = rota.request
        caminho = urlsplit(req.url).path
        if caminho.endswith("/hoje/primeiros"):
            return rota.fulfill(json={"ok": False})
        if caminho.endswith("/hoje/tarefas"):
            return rota.fulfill(json={"ok": True, "tarefas": []})
        estado["gets"].append(("hoje", ""))
        outra = req.headers.get("x-tk-whats") != "88999999999"
        funcao = "Caixa" if outra else "Fotos"
        eu = {"whats": req.headers.get("x-tk-whats"), "nome": "Outra" if outra else "Iara",
              "admin": estado["admin"], "membro": True, "confere": True, "aceitar": estado["admin"]}
        return rota.fulfill(json={
            "ok": True, "data": DIA, "eu": eu, "categoria": "Vestidos", "pedidos": {},
            "lista": [], "feitas": 0, "total": 0, "pecas": 0,
            "funcoes": [{"funcao": funcao, "instrucoes": "Instrução " + estado["rev"]}], "tarefas": [], "escala": [],
            "acesso": estado.get("acesso", ACESSO), "diaRevisao": DIA, "revisao": estado["rev"]})

    ctx.route("**/esteira/hoje**", hoje)
    return ctx, pg


def novo_estado():
    e = fx["novo_estado"](admin=True)
    e["acesso"] = ACESSO
    return e


def esperar_snapshot(pg, condicao):
    for _ in range(80):
        if pg.evaluate(f"async () => {{ const salvo = await ({LER})(); return {condicao}; }}"):
            return True
        pg.wait_for_timeout(50)
    return False


def sync_retido(pg, estado):
    for _ in range(100):
        for r in estado["retidas"]:
            if urlsplit(r.request.url).path.endswith("/sincronizar"):
                estado["retidas"].remove(r)
                return r
        pg.wait_for_timeout(50)
    raise AssertionError(estado["gets"])


def sync_ok(acesso=ACESSO, rev="r1"):
    return {"ok": True, "eu": {"admin": True, "gestorFotos": True, "nome": "Iara"},
            "acesso": acesso, "data": DIA, "revisao": rev}


def preparar_hoje(chromium, perfil):
    estado = novo_estado()
    ctx, pg = contexto(chromium, perfil, estado)
    pg.goto(BASE + "esteira.html", timeout=30000)
    pg.fill("#login-w", "88999999999")
    pg.fill("#login-s", "senha")
    pg.locator("#login-s").press("Enter")
    pg.get_by_text("Sua função hoje: Fotos").wait_for()
    chk("Hoje: cópia gravada com acesso, nome e leitura", esperar_snapshot(
        pg, "salvo?.aba === 'hoje' && salvo.acesso && salvo.eu?.nome === 'Iara' && salvo.leituras.length > 0"))
    ctx.close()
    return estado


def voltar_lento(chromium, perfil, estado, aba, alvo):
    """Reabre com sincronizar retido; devolve (ctx, pg, rota retida, ms até a cópia)."""
    estado["gets"].clear()
    estado["reter_sync"] = True
    ctx, pg = contexto(chromium, perfil, estado)
    pg.goto(BASE + "esteira.html", wait_until="domcontentloaded", timeout=30000)
    sync = sync_retido(pg, estado)
    t0 = pg.evaluate("performance.now()")
    visivel = True
    try:
        pg.locator(alvo).first.wait_for(timeout=LENTO_MS - 500)
    except Exception:
        visivel = False
    # Do início da abertura da Esteira (marca 'abertura', antes da conferência) até a cópia pintada (marca 'retomada').
    ms = pg.evaluate(f"""(() => {{ const ini = performance.getEntriesByName('esteira:hoje:abertura')[0],
      fim = performance.getEntriesByName('esteira:{aba}:retomada')[0]; return ini && fim ? fim.startTime - ini.startTime : -1; }})()""")
    return ctx, pg, sync, visivel, ms, t0


def hoje_rapido(chromium):
    with TemporaryDirectory(ignore_cleanup_errors=True) as perfil:
        estado = preparar_hoje(chromium, perfil)
        ctx, pg, sync, visivel, ms, _ = voltar_lento(chromium, perfil, estado, "hoje", "text=Sua função hoje: Fotos")
        chk("Hoje: cópia aparece com a conferência ainda pendente", visivel)
        chk("Hoje: cópia pintada em menos de 1 s", 0 <= ms < 1000, ms)
        print(f"    retomada de Hoje em {ms:.0f} ms (sincronizar retido {LENTO_MS} ms)", flush=True)
        chk("Hoje: nenhuma leitura completa antes da conferência", ("hoje", "") not in estado["gets"], estado["gets"])
        pg.screenshot(path=str(EVID / "hoje-copia-390.jpg"), type="jpeg", quality=78)
        pg.wait_for_timeout(LENTO_MS)
        sync.fulfill(json=sync_ok())
        pg.wait_for_timeout(600)
        chk("Hoje: conferência igual mantém a tela", pg.get_by_text("Sua função hoje: Fotos").is_visible())
        chk("Hoje: conferência igual não relê a aba", ("hoje", "") not in estado["gets"], estado["gets"])
        chk("Hoje: cópia continua guardada", esperar_snapshot(pg, "salvo?.aba === 'hoje'"))
        chk("Hoje: sem erros nem escritas", not estado["erros"] and not estado["escritas"], estado)
        ctx.close()

        # Revisão nova: a cópia aparece e a atualização posterior (que já existia) troca pelos dados novos.
        estado["rev"] = "r2"
        ctx, pg, sync, visivel, ms, _ = voltar_lento(chromium, perfil, estado, "hoje", "text=Instrução r1")
        chk("Hoje (revisão nova): cópia aparece antes da conferência", visivel and 0 <= ms < 1000, ms)
        sync.fulfill(json=sync_ok(rev="r2"))
        pg.get_by_text("Instrução r2").wait_for()
        chk("Hoje (revisão nova): atualiza depois da conferência", ("hoje", "") in estado["gets"], estado["gets"])
        ctx.close()

        # Acesso diferente (permissões mudaram): apaga a cópia e recarrega com dados novos.
        estado["acesso"] = "acesso-novo"
        ctx, pg, sync, visivel, ms, _ = voltar_lento(chromium, perfil, estado, "hoje", "text=Sua função hoje: Fotos")
        sync.fulfill(json=sync_ok(acesso="acesso-novo", rev="r2"))
        for _ in range(60):
            if ("hoje", "") in estado["gets"]:
                break
            pg.wait_for_timeout(50)
        chk("Acesso diferente: relê Hoje com o acesso novo", ("hoje", "") in estado["gets"], estado["gets"])
        pg.get_by_text("Sua função hoje: Fotos").wait_for()
        chk("Acesso diferente: nova cópia só com o acesso novo",
            esperar_snapshot(pg, "salvo === null || salvo.acesso === 'acesso-novo'"))
        ctx.close()


def hoje_revogado(chromium, sinal="acessoRevogado"):
    with TemporaryDirectory(ignore_cleanup_errors=True) as perfil:
        estado = preparar_hoje(chromium, perfil)
        ctx, pg, sync, visivel, ms, _ = voltar_lento(chromium, perfil, estado, "hoje", "text=Sua função hoje: Fotos")
        chk("Revogado: cópia apareceu enquanto conferia", visivel)
        sync.fulfill(status=401 if sinal == "exigeLogin" else 403, json={"ok": False, sinal: True, "erro": REVOGADO})
        pg.locator("#login-w").wait_for()
        pg.wait_for_timeout(400)
        chk("Revogado: tela fecha para a entrada", pg.locator("#login-w").is_visible())
        chk("Revogado: conteúdo da cópia sai da tela", not pg.get_by_text("Sua função hoje").count())
        chk("Revogado: mensagem do servidor aparece", pg.get_by_text(REVOGADO, exact=False).count() > 0)
        chk("Revogado: cópia apagada do aparelho", esperar_snapshot(pg, "salvo === null"))
        chk("Revogado: dica da última aba apagada",
            pg.evaluate("localStorage.getItem('tk-esteira-ultima-aba-v1')") is None)
        pg.screenshot(path=str(EVID / "revogado-390.jpg"), type="jpeg", quality=78)
        ctx.close()


def outra_conta(chromium, mesma_pessoa=False):
    with TemporaryDirectory(ignore_cleanup_errors=True) as perfil:
        estado = preparar_hoje(chromium, perfil)
        estado["gets"].clear()
        estado["reter_sync"] = True
        ctx, pg = contexto(chromium, perfil, estado)
        whats = "88999999999" if mesma_pessoa else "88911112222"
        pg.add_init_script(f"localStorage.setItem('tm_session', JSON.stringify({{whatsapp:'{whats}', sessao:'tk3.outra.sessao'}}))")
        pg.add_init_script("""window.viuCopiaAnterior = false;
          new MutationObserver(() => {
            if (document.body?.innerText.includes('Instrução r1')) window.viuCopiaAnterior = true;
          }).observe(document, {childList:true, subtree:true, characterData:true});""")
        estado["rev"] = "r2"
        pg.goto(BASE + "esteira.html", wait_until="domcontentloaded", timeout=30000)
        pg.get_by_text("Instrução r2").wait_for()
        chk("Outra sessão: nunca vê a cópia anterior, nem transitoriamente", not pg.evaluate("window.viuCopiaAnterior"))
        chk("Outra conta: não usa a retomada", not pg.evaluate(
            "performance.getEntriesByName('esteira:hoje:retomada').length"))
        ctx.close()



def perfil_alterado(chromium):
    for campo in ("admin", "dia"):
        with TemporaryDirectory(ignore_cleanup_errors=True) as perfil:
            estado = preparar_hoje(chromium, perfil)
            ctx, pg, sync, visivel, ms, _ = voltar_lento(chromium, perfil, estado, "hoje", "text=Instrução r1")
            resposta = sync_ok(rev="r2")
            estado["rev"] = "r2"
            if campo == "admin":
                estado["admin"] = False
                resposta["eu"]["admin"] = False
            else:
                resposta["data"] = "2000-01-01"
            sync.fulfill(json=resposta)
            pg.get_by_text("Instrução r2").wait_for()
            chk(f"{campo} diferente: descarta a cópia e relê Hoje", ("hoje", "") in estado["gets"])
            if campo == "admin":
                chk("Admin removido: abas administrativas saem", pg.locator("[data-aba=painel], [data-aba=config]").count() == 0)
            chk(f"{campo} diferente: sem erros", not estado["erros"], estado["erros"])
            ctx.close()


def fotos_rapido(chromium):
    with TemporaryDirectory(ignore_cleanup_errors=True) as perfil:
        estado = novo_estado()
        ctx, pg = contexto(chromium, perfil, estado)
        pg.goto(BASE + "esteira.html", timeout=30000)
        pg.fill("#login-w", "88999999999")
        pg.fill("#login-s", "senha")
        pg.locator("#login-s").press("Enter")
        pg.get_by_text("Sua função hoje: Fotos").wait_for()
        pg.locator("[data-aba=fotos]").tap()
        pg.locator("[data-caixa]").first.wait_for()
        chk("Fotos: cópia gravada com gestor de fotos", esperar_snapshot(
            pg, "salvo?.aba === 'fotos' && salvo.eu?.gestorFotos === true && salvo.leituras.length === 2"))
        ctx.close()

        ctx, pg, sync, visivel, ms, _ = voltar_lento(chromium, perfil, estado, "fotos", "[data-caixa]")
        chk("Fotos: cópia aparece com a conferência ainda pendente", visivel)
        chk("Fotos: cópia pintada em menos de 1 s", 0 <= ms < 1000, ms)
        print(f"    retomada de Fotos em {ms:.0f} ms (sincronizar retido {LENTO_MS} ms)", flush=True)
        chk("Fotos: nenhuma leitura de fotos/caixa", not fx["foto_gets"](estado), estado["gets"])
        pg.screenshot(path=str(EVID / "fotos-copia-390.jpg"), type="jpeg", quality=78)
        pg.wait_for_timeout(LENTO_MS)
        sync.fulfill(json=sync_ok())
        pg.wait_for_timeout(600)
        chk("Fotos: conferência igual mantém a lista", pg.locator("[data-caixa]").first.is_visible())
        chk("Fotos: conferência igual não relê", not fx["foto_gets"](estado), estado["gets"])
        ctx.close()

        ctx, pg, sync, visivel, ms, _ = voltar_lento(chromium, perfil, estado, "fotos", "[data-caixa]")
        sync.fulfill(status=403, json={"ok": False, "acessoRevogado": True, "erro": REVOGADO})
        pg.locator("#login-w").wait_for()
        pg.wait_for_timeout(400)
        chk("Fotos revogado: fecha para a entrada sem a lista", not pg.locator("[data-caixa], #fotos-pedidas").count())
        chk("Fotos revogado: cópia apagada", esperar_snapshot(pg, "salvo === null"))
        chk("Fotos: sem erros nem escritas", not estado["erros"] and not estado["escritas"], estado)
        ctx.close()


with sync_playwright() as p:
    hoje_rapido(p.chromium)
    hoje_revogado(p.chromium)
    hoje_revogado(p.chromium, "exigeLogin")
    outra_conta(p.chromium)
    outra_conta(p.chromium, mesma_pessoa=True)
    perfil_alterado(p.chromium)
    fotos_rapido(p.chromium)
print(f"OK={ok} FALHAS={len(falhas)}")
for f in falhas:
    print("  falhou: " + f)
raise SystemExit(bool(falhas))
