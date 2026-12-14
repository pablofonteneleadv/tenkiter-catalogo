"""Cadastrar produto no celular com várias fotos e servidor lento (13/12/2026, Karla: "aperta pra cadastrar e mil anos... coloca a bola").
Simula o percurso dela (390x844, toque) com SERVIÇOS SIMULADOS (tests/mock.py): 8 fotos JPG de ~1,8 MB, Worker de mídia com 5 s nas 3
primeiras subidas e 1,3 s nas demais, miniaturas lentas com metade em HTTP 500, Apps Script "create" com 6 s. Toca em Cadastrar logo
depois de escolher as fotos (o pior caso: o pré-envio ainda está subindo) e confere o que a pessoa vê:
  - retorno imediato NO PRÓPRIO BOTÃO (desabilitado, girando, "Enviando fotos x de 8…" → "Salvando produto…" → "Pronto!");
  - o andamento continua visível na tela (sem rolar), com aria-live para leitor de tela;
  - "pronto" não espera as miniaturas nem a recarga da lista.
Roda com o perfil Admin total e com o painel simplificado (equipe). Prints em tests/saida/cadastro-feedback/<ROTULO>-<perfil>-<t>.png
(ROTULO=antes|depois, padrão depois).   TK_BASE=http://127.0.0.1:8765/ python3 tests/cadastro_feedback_ui.py"""
import os, sys, re, json, time
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
from mock import install, SESSION, PERMS_ALL
from playwright.sync_api import sync_playwright
from PIL import Image

BASE = os.environ.get("TK_BASE", "http://localhost:8765/")
ROTULO = os.environ.get("ROTULO", "depois")
SAIDA = os.path.join(AQUI, "saida", "cadastro-feedback"); os.makedirs(SAIDA, exist_ok=True)
SO_MEDIR = os.environ.get("SO_MEDIR") == "1"   # só registra (usado para a medição "antes"): não reprova
OK, BAD = [], []
def chk(n, c, e=""):
    (OK if c else BAD).append(n); print(("  ✔ " if c else "  ✘ ") + n + ((" — " + str(e)[:300]) if (e and not c) else ""))

N_FOTOS = 8
CPU = float(os.environ.get("CPU", "4"))
MODO = os.environ.get("MODO", "apressada")   # apressada = toca em Cadastrar logo depois de escolher as fotos; paciente = espera todas aparecerem
DIGITAR = float(os.environ.get("DIGITAR", "4"))
TOQUE_APOS = float(os.environ.get("TOQUE_APOS", "1.5"))   # segundos entre escolher as fotos e tocar em Cadastrar (pessoa com pressa)
FOTOS = []
for i in range(N_FOTOS):
    f = os.path.join(SAIDA, "foto%d.jpg" % (i + 1)); FOTOS.append(f)
    if not os.path.exists(f):
        im = Image.merge("RGB", [Image.effect_noise((1800, 2400), 40).point(lambda v, c=c: v * 0.6 + c) for c in (60 + i * 9, 90, 140 - i * 7)])
        im.save(f, quality=85)

PERFIS = {
    "admin": PERMS_ALL,
    "simples": ["catalogo_admin", "catalogo_cadastrar", "painel_simples", "cliente"],
}

ESTADO = """() => {
  const vis = (el) => { if (!el || el.hidden) return false; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && r.bottom > 0 && r.top < innerHeight; };
  const b = document.getElementById('btn-salvar'), fl = document.getElementById('envios-flut');
  const giro = [b, fl].some(x => x && vis(x) && x.querySelector('.env-bola, .env-spin'));
  return { btn: b ? b.textContent.trim().replace(/\\s+/g, ' ') : '', btnDis: !!(b && b.disabled), btnVis: vis(b),
    form: document.getElementById('card-form').open, flutVis: vis(fl), flut: fl && !fl.hidden ? fl.textContent.trim().replace(/\\s+/g, ' ') : '',
    status: (document.getElementById('status') || {}).textContent || '', giro, y: Math.round(scrollY) };
}"""

def rodar(p, perfil):
    print("== %s · %s ==" % (ROTULO, perfil))
    b = p.chromium.launch(args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, service_workers="block")
    ctx.add_init_script(SESSION); log = []
    st = install(ctx, perms=PERFIS[perfil], log=log, versao="4.19", ia=False); st["midia"]["modo"] = "ok"
    presos = []   # (hora de soltar, route, como)
    cont = {"u": 0, "mini": 0, "mini500": 0}
    # O Worker confere a sessão no Apps Script (~5 s) e guarda o resultado por 2 min: pedido que chega com a conferência "fria" paga os 5 s
    # (os que chegam juntos pagam cada um, como no servidor real); depois, ~1,3 s por foto. Miniatura: 0,8 s e metade dá HTTP 500 (como em 13/12).
    sess = {"quente_ate": 0.0}
    def midia(route):
        u = route.request.url; agora = time.time(); fria = agora >= sess["quente_ate"]
        def aquece(t):
            sess["quente_ate"] = max(sess["quente_ate"], t + 120)
        if route.request.method == "GET" and u.endswith("/uso"):
            cont["uso"] = cont.get("uso", 0) + 1; t = agora + (5.0 if fria else 0.2)
            if fria: aquece(t)
            presos.append((t, route, "uso")); return
        if route.request.method != "POST": return route.fallback()
        if "mini=" in u:
            cont["mini"] += 1; falha = cont["mini"] % 2 == 0
            if falha: cont["mini500"] += 1
            cont.setdefault("mini_em", []).append(round(agora, 2))
            presos.append((agora + 0.8, route, "500" if falha else "ok")); return
        cont["u"] += 1; t = agora + (5.0 if fria else 1.3)
        if fria: aquece(t)
        presos.append((t, route, "ok"))
    ctx.route(re.compile(r".*tenkiter-midia.*/(u|uso)(\?.*)?$"), midia)
    def script(route):
        r = route.request; corpo = r.post_data or ""
        if r.method == "POST" and '"action":"create"' in corpo: presos.append((time.time() + 6.0, route, "create")); return
        if r.method == "GET" and "action=list" in r.url and "todos=true" in r.url: presos.append((time.time() + 2.5, route, "ok")); return
        return route.fallback()
    ctx.route("**script.google.com/**", script)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("dialog", lambda d: d.accept())
    # celular de entrada: processador ~4x mais lento que o do computador (ler/reduzir/encaixar as fotos pesa no aparelho)
    try: ctx.new_cdp_session(pg).send("Emulation.setCPUThrottlingRate", {"rate": CPU})
    except Exception as e: print("  (sem limitação de CPU: %s)" % e)

    def soltar():
        agora = time.time()
        for x in [x for x in presos if x[0] <= agora]:
            presos.remove(x)
            try:
                if x[2] == "500": x[1].fulfill(status=500, body="Worker threw exception", content_type="text/plain")
                elif x[2] == "uso": x[1].fulfill(json={"ok": True, "bytes": 1, "arquivos": 1, "limite": 10, "alerta": False})
                else:
                    if x[2] == "create": cont["create_resp"] = time.time()
                    x[1].fallback()
            except Exception: pass
    def esperar(ms):
        fim = time.time() + ms / 1000.0
        while time.time() < fim:
            soltar(); pg.wait_for_timeout(40)

    pg.goto(BASE + "admin.html"); esperar(2500)
    # abre "Cadastrar" → "Cadastrar UM produto" pelo toque, como ela faz
    pg.locator("#card-menu-cadastro > summary").tap(); esperar(400)
    pg.locator("#menu-cad-nova").tap(); esperar(800)
    pg.fill("#nome", "Vestido Karla"); pg.fill("#preco", "129.90")
    if pg.locator("#estoque").is_visible(): pg.fill("#estoque", "2")
    if not pg.locator("#chips-genero .chip:first-child").evaluate('e => e.classList.contains("selecionado")'):
        pg.locator("#chips-genero .chip:first-child").tap()
    pg.locator("#btn-abrir-categorias").tap(); esperar(300)
    pg.locator("#cat-lista .cat-item:has-text('Vestido')").tap(); pg.locator("#cat-pronto").tap(); esperar(300)
    pg.locator('#cad-etiquetas button').filter(has_text=re.compile(r'^P$')).first.tap()
    esperar(DIGITAR * 1000)   # o tempo de uma pessoa digitar nome, preço e escolher categoria/tamanho
    pg.set_input_files("#galeria-input", FOTOS)
    t_esc = time.time()
    if MODO == "paciente":   # espera todas as fotos aparecerem na grade e nada mais "preparando"
        while time.time() - t_esc < 120 and not pg.evaluate("document.querySelectorAll('#galeria-grid .galeria-item').length >= %d && !(document.getElementById('fotos-lendo') && !document.getElementById('fotos-lendo').hidden)" % N_FOTOS): esperar(200)
    else: esperar(TOQUE_APOS * 1000)
    fotos_no_toque = pg.locator("#galeria-grid .galeria-item").count()
    # 14/12/2026 (Pablo): enquanto as fotos são preparadas o aviso do formulário não pode dizer "Tudo certo! Pode salvar."
    aviso_toque = pg.evaluate("({lendo: !!(document.getElementById('fotos-lendo') && !document.getElementById('fotos-lendo').hidden), falta: document.getElementById('cad-falta').textContent, pronto: document.getElementById('cad-falta').classList.contains('pronto')})")
    pg.locator("#btn-salvar").scroll_into_view_if_needed()
    pg.screenshot(path=os.path.join(SAIDA, "%s-%s%s-antes-do-toque.png" % (ROTULO, MODO == "paciente" and "paciente-" or "", perfil)))
    pg.locator("#btn-salvar").tap(); t0 = time.time()
    print("  fotos na grade no momento do toque (%.1f s depois de escolher): %d de %d" % (t0 - t_esc, fotos_no_toque, N_FOTOS))
    linha = []; prints = {0.5: "0s5", 2: "2s", 5: "5s", 15: "15s"}; tirados = set(); t_pronto = None; t_pronto_flut = None
    while time.time() - t0 < 60:
        soltar(); pg.wait_for_timeout(40)
        dt = time.time() - t0
        e = pg.evaluate(ESTADO); e["t"] = round(dt, 2)
        if not linha or {k: v for k, v in e.items() if k not in ("t",)} != {k: v for k, v in linha[-1].items() if k not in ("t",)}: linha.append(e)
        for alvo, nome in prints.items():
            if dt >= alvo and nome not in tirados:
                tirados.add(nome); pg.screenshot(path=os.path.join(SAIDA, "%s-%s%s-%s.png" % (ROTULO, MODO == "paciente" and "paciente-" or "", perfil, nome)))
        txt = (e["btn"] + " " + e["flut"])
        if t_pronto is None and re.search(r"Pronto|salvo", txt, re.I) and (e["btnVis"] or e["flutVis"]): t_pronto = dt
        if t_pronto is not None and dt > max(t_pronto + 1.5, 15.5): break
    pg.screenshot(path=os.path.join(SAIDA, "%s-%s%s-fim.png" % (ROTULO, MODO == "paciente" and "paciente-" or "", perfil)))
    print("  linha do tempo (o que a pessoa vê):")
    for e in linha: print("   %5.2fs botão=%r%s form=%s plaquinha=%s %r giro=%s status=%r y=%d" % (e["t"], e["btn"], " (desab.)" if e["btnDis"] else "", "aberto" if e["form"] else "fechado", "visível" if e["flutVis"] else "não", e["flut"][:90], e["giro"], e["status"][:70], e["y"]))
    print("  TEMPO do toque até 'pronto' na tela: %s (da escolha das fotos: %s)" % ("%.1f s" % t_pronto if t_pronto is not None else "não apareceu", "%.1f s" % (t_pronto + t0 - t_esc) if t_pronto is not None else "-"))
    sobra = pg.locator("#galeria-grid .pre-badge").count() if pg.evaluate("document.getElementById('card-form').open") else None
    pg.evaluate("document.getElementById('card-form').open = true"); esperar(300)
    vazou = pg.evaluate("fotosItens.length")
    print("  fotos que ficaram no formulário do PRÓXIMO produto: %d" % vazou)
    cr = [x for x in log if x.get("action") == "create"]
    nfotos = [(1 if x.get("fotoUrlExistente") else 0) + len([g for g in str(x.get("fotosGaleriaExistentes", "")).split(",") if g]) for x in cr]
    mini_em = cont.get("mini_em", [])
    print("  subidas /u=%d  consulta /uso=%d  miniaturas=%d (500: %d; 1ª aos %s s do toque)  creates=%d com fotos=%s" % (cont["u"], cont.get("uso", 0), cont["mini"], cont["mini500"], ("%.1f" % (mini_em[0] - t0)) if mini_em else "-", len(cr), nfotos))
    res = {"aviso": aviso_toque, "linha": linha, "pronto": t_pronto, "creates": cr, "errs": errs, "ups": cont["u"], "vazou": vazou, "escolha": t_pronto + t0 - t_esc if t_pronto is not None else None,
           "resp": (cont["create_resp"] - t0) if "create_resp" in cont else None, "minis": [m - t0 for m in mini_em]}
    b.close()
    return res

with sync_playwright() as p:
    tempos = {}
    for perfil in ("admin", "simples"):
        r = rodar(p, perfil); tempos[perfil] = {"toque": r["pronto"] and round(r["pronto"], 1), "escolha": r["escolha"] and round(r["escolha"], 1)}
        if SO_MEDIR: continue
        prim = next((e for e in r["linha"] if e["t"] <= 0.6), r["linha"][0])
        ETAPA = r"(Preparando|Enviando) fotos? \d+ de %d|Salvando produto" % N_FOTOS
        no_botao = prim["btnVis"] and prim["btnDis"] and re.search(ETAPA, prim["btn"])
        na_plaquinha = prim["flutVis"] and re.search(ETAPA, prim["flut"])
        chk("%s: logo ao tocar aparece o que está acontecendo (botão ocupado ou plaquinha com a etapa)" % perfil, no_botao or na_plaquinha, prim)
        chk("%s: bola girando visível logo ao tocar" % perfil, prim["giro"], prim)
        av = r["aviso"]
        if av["lendo"]: chk("%s: com fotos sendo preparadas o aviso diz isso (nada de \"Tudo certo\")" % perfil, "Tudo certo" not in av["falta"] and re.search(r"Preparando fotos \d+ de %d" % N_FOTOS, av["falta"]) and not av["pronto"], av)
        else: chk("%s: fotos prontas: \"Tudo certo! Pode salvar.\"" % perfil, av["falta"] == "Tudo certo! Pode salvar." and av["pronto"], av)
        if MODO == "apressada": chk("%s: conta as fotos (\"fotos x de %d\")" % (perfil, N_FOTOS), any(re.search(r"fotos? \d+ de %d" % N_FOTOS, e["btn"] + e["flut"]) for e in r["linha"]), [(e["btn"], e["flut"][:40]) for e in r["linha"]])
        chk("%s: passa por \"Salvando produto\"" % perfil, any("Salvando produto" in e["btn"] + e["flut"] for e in r["linha"]), [(e["btn"], e["flut"][:40]) for e in r["linha"]])
        chk("%s: a bola gira o tempo todo até ficar pronto" % perfil, all(e["giro"] for e in r["linha"] if r["pronto"] is not None and e["t"] < r["pronto"] - 0.05), [e for e in r["linha"] if not e["giro"] and r["pronto"] and e["t"] < r["pronto"] - 0.05][:2])
        chk("%s: o andamento nunca some da tela até ficar pronto" % perfil, all(e["btnVis"] or e["flutVis"] for e in r["linha"] if r["pronto"] is None or e["t"] <= r["pronto"]), [e for e in r["linha"] if not (e["btnVis"] or e["flutVis"])][:2])
        chk("%s: \"Pronto\" aparece" % perfil, r["pronto"] is not None, r["linha"][-1])
        chk("%s: \"Pronto\" logo que o servidor confirma (sem esperar a lista nem as miniaturas)" % perfil, r["pronto"] is not None and r["resp"] is not None and r["pronto"] - r["resp"] < 1.5, (r["pronto"], r["resp"]))
        chk("%s: miniaturas só depois do cadastro (não disputam a internet com as fotos)" % perfil, r["resp"] is not None and not [m for m in r["minis"] if 0 <= m < r["resp"] - 0.2], ([round(m, 1) for m in r["minis"]], r["resp"]))
        chk("%s: um produto só, com as %d fotos" % (perfil, N_FOTOS), len(r["creates"]) == 1 and r["creates"][0].get("fotoUrlExistente") and len([x for x in str(r["creates"][0].get("fotosGaleriaExistentes", "")).split(",") if x]) == N_FOTOS - 1, r["creates"])
        chk("%s: cada foto subiu uma vez só" % perfil, r["ups"] == N_FOTOS, r["ups"])
        chk("%s: nenhuma foto vaza para o formulário do próximo produto" % perfil, r["vazou"] == 0, r["vazou"])
        chk("%s: sem erro de JavaScript" % perfil, not r["errs"], r["errs"])
    print("\nTempos até 'pronto' (s, do toque e da escolha das fotos) [%s, CPU %gx]: %s" % (MODO, CPU, json.dumps(tempos)))
print("\nOK=%d FALHAS=%d %s" % (len(OK), len(BAD), BAD)); sys.exit(1 if BAD else 0)
