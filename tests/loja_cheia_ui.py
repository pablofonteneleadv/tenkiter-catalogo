"""10/12/2026 (T9): "Loja cheia" — pausar/retomar o atendimento online pelas Mensagens e pela Passagem de turno da Gestão.
Botão só para quem pode (o servidor diz em podeAlternar), confirmação nativa com a consequência, faixa no topo, compositor bloqueado,
retomar com/sem aviso. Celular 390 e computador 1440. Serviços simulados (tests/mock.py + rotas falsas deste teste); nada sai para a rede.
Uso: python tests/loja_cheia_ui.py   (TK_EVID=<pasta> guarda capturas)"""
import sys, os, json, threading, http.server, datetime
from pathlib import Path
AQUI = Path(__file__).parent; sys.path.insert(0, str(AQUI))
import mock
from mock import install, SESSION, PERMS_ALL
from playwright.sync_api import sync_playwright

ROOT = AQUI.parent
EVID = os.environ.get('TK_EVID', '')
AXE = (AQUI / 'axe.min.js').read_text(encoding='utf-8') if (AQUI / 'axe.min.js').exists() else ''


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw): super().__init__(*a, directory=str(ROOT), **kw)
    def log_message(self, *a): pass


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = os.environ.get('TK_BASE') or f'http://127.0.0.1:{server.server_port}/'
mock.BASE_LOCAL = BASE
OK, BAD = [], []


def chk(n, c, e=''):
    (OK if c else BAD).append(n); print(('  ✔ ' if c else '  ✘ ') + n + ((' — ' + str(e)) if (e and not c) else ''), flush=True)


def foto(pg, nome):
    if EVID: os.makedirs(EVID, exist_ok=True); pg.screenshot(path=os.path.join(EVID, nome))


def axe(pg, rotulo):
    if not AXE: return
    pg.evaluate(AXE)
    r = pg.evaluate("async()=>{const r=await axe.run(document.getElementById('overlay-mensagens'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return r.violations.filter(v=>['critical','serious'].includes(v.impact)).map(v=>v.id+'×'+v.nodes.length)}")
    chk('axe — ' + rotulo, not r, r)


PADRAO = 'Oi! A loja está cheia agora e a equipe está no balcão 🙏 Por aqui, por um tempinho, quem te responde é a assistente virtual da TENKiTER. Se puder, venha nos ver: Rua Dr. Moreira da Rocha, 759. 💛'
VOLTA = 'Oi! Voltamos 😊 Agora é com a gente — me conta como posso te ajudar?'
ERRO = 'Atendimento online pausado pelo encarregado. Volte quando ele liberar.'
TURNO = {'ok': True, 'em': '2026-12-10T12:00:00Z', 'esperando': 4, 'semDono': 2, 'retornos': 1, 'incertas': 0, 'fotosVelhas': 3, 'naoAchou': 1}


def ligar_rotas(ctx, est):
    """Rotas falsas SÓ deste teste (registradas depois do mock: têm precedência)."""
    def disj(route):
        req = route.request
        if req.method == 'GET':
            est['gets'] += 1
            return route.fulfill(json={'ok': True, 'disjuntor': est['estado']()})
        b = json.loads(req.post_data or '{}'); est['posts'].append(b)
        if not est['pode']: return route.fulfill(status=403, json={'ok': False, 'erro': 'Só o encarregado da loja (ou o Admin total) pausa e retoma o atendimento online.'})
        if b.get('acao') == 'ligar':
            est['ligado'] = True; est['desde'] = datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%S.000Z')
            return route.fulfill(json={'ok': True, 'enfileirados': 3, 'disjuntor': est['estado']()})
        est['ligado'] = False
        return route.fulfill(json={'ok': True, 'avisos': 2 if b.get('aviso') else 0, 'disjuntor': est['estado']()})
    def enviar(route):
        if est['ligado']:
            est['recusados'] += 1
            return route.fulfill(status=423, json={'ok': False, 'pausado': True, 'erro': ERRO})
        return route.fallback()
    ctx.route('**/msg/disjuntor', disj)
    ctx.route('**/msg/enviar', enviar)
    ctx.route('**/esteira/turno', lambda route: route.fulfill(json=TURNO))


def novo_estado(pode=True, ligado=False):
    est = {'pode': pode, 'ligado': ligado, 'desde': '2026-12-10T15:05:00.000Z', 'posts': [], 'gets': 0, 'recusados': 0}
    def estado():
        d = {'ligado': est['ligado'], 'podeAlternar': est['pode']}
        if est['ligado']: d.update({'desde': est['desde'], 'nome': 'Karla', 'pausaId': 'p1'})
        if est['pode']: d.update({'textoPadrao': PADRAO, 'textoVoltaPadrao': VOLTA})
        return d
    est['estado'] = estado
    return est


def reais(erros):
    # 'TKTecido is not defined' acontece também na base (origin/main) neste Windows, em passagem_turno_ui.py: corrida do admin-tecidos.js, não desta tela
    return [x for x in erros if 'TKTecido' not in x]


def abrir_ferramentas(pg):
    if not pg.locator('#btn-abrir-mensagens').is_visible(): pg.click('#details-ferramentas > summary')
    pg.wait_for_selector('#btn-abrir-mensagens:not([hidden])', state='visible', timeout=15000); pg.wait_for_timeout(250)


def abrir_mensagens(pg):
    pg.goto(BASE + 'admin.html'); pg.wait_for_selector('#details-ferramentas > summary', timeout=20000); pg.wait_for_timeout(2600)
    abrir_ferramentas(pg)
    pg.click('#btn-abrir-mensagens')
    try: pg.wait_for_selector('.ms-conv', timeout=20000)
    except Exception:   # servidor estático local lento: uma nova tentativa (no CI não acontece)
        pg.reload(); pg.wait_for_selector('#details-ferramentas > summary', timeout=20000); pg.wait_for_timeout(2600); abrir_ferramentas(pg)
        pg.click('#btn-abrir-mensagens'); pg.wait_for_selector('.ms-conv', timeout=20000)
    pg.wait_for_timeout(600)


with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    for largura, altura in ((390, 844), (1440, 900)):
        mob = largura < 600
        # ===== quem pode (Admin total / encarregado) =====
        ctx = b.new_context(viewport={'width': largura, 'height': altura}, is_mobile=mob, has_touch=mob, service_workers='block'); ctx.set_default_navigation_timeout(90000)
        ctx.add_init_script(SESSION); ctx.add_init_script('window.TK_MENSAGENS_POLL_MS=400;')
        install(ctx, perms=PERMS_ALL, versao='4.28')
        est = novo_estado(); ligar_rotas(ctx, est)
        dialogos = []
        pg = ctx.new_page(); erros = []; pg.on('pageerror', lambda e: erros.append(str(e)))
        resposta = {'aceitar': False}
        def dlg(d):
            dialogos.append(d.message)
            d.accept() if resposta['aceitar'] else d.dismiss()
        pg.on('dialog', dlg)
        abrir_mensagens(pg)
        try: pg.wait_for_selector('#ms-disj-ligar', timeout=10000)   # sem estado guardado: o botão chega com a resposta (espaço vazio antes, nada trocado)
        except Exception: pass
        bt = pg.locator('#ms-disj-ligar')
        chk(f'{largura}: botão "Loja cheia: pausar o online" no topo das Mensagens', bt.is_visible() and bt.inner_text().strip() == 'Loja cheia: pausar o online')
        chk(f'{largura}: botão com pelo menos 44 px e sem rolagem lateral', pg.evaluate("document.querySelector('#ms-disj-ligar').getBoundingClientRect().height>=43.5") and pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        foto(pg, f'loja-cheia-{largura}-botao.png')
        bt.click(); pg.wait_for_selector('#ms-gaveta #ms-disj-texto', timeout=4000)
        chk(f'{largura}: janela de pausa traz o texto padrão editável', pg.input_value('#ms-disj-texto') == PADRAO)
        axe(pg, f'janela de pausa ({largura})')
        foto(pg, f'loja-cheia-{largura}-janela.png')
        pg.click('#ms-disj-confirmar'); pg.wait_for_timeout(300)
        chk(f'{largura}: confirmação nativa diz a consequência', dialogos and 'Ninguém da equipe vai conseguir responder' in dialogos[-1], dialogos)
        chk(f'{largura}: cancelar a confirmação não pausa nada', not est['posts'] and pg.locator('#ms-gaveta').count() == 1)
        pg.fill('#ms-disj-texto', 'Loja lotada! Já já te respondemos.')
        resposta['aceitar'] = True
        pg.click('#ms-disj-confirmar'); pg.wait_for_selector('#ms-disjuntor.ligado', timeout=4000); pg.wait_for_timeout(200)
        chk(f'{largura}: confirmar manda ligar com o texto editado', est['posts'] and est['posts'][-1].get('acao') == 'ligar' and est['posts'][-1].get('texto') == 'Loja lotada! Já já te respondemos.', est['posts'])
        faixa = pg.inner_text('#ms-disjuntor')
        chk(f'{largura}: faixa "Loja cheia: atendimento online pausado desde HH:MM por NOME"', 'Loja cheia: atendimento online pausado desde ' in faixa and 'por Karla' in faixa, faixa)
        chk(f'{largura}: botão "Retomar o online" no lugar do pausar', pg.locator('#ms-disj-retomar').is_visible() and pg.locator('#ms-disj-ligar').count() == 0)
        foto(pg, f'loja-cheia-{largura}-faixa.png')
        # conversa aberta: faixa no topo e compositor bloqueado
        pg.click("#ms-lista .ms-conv[data-id='1']"); pg.wait_for_selector('#ms-texto', timeout=5000); pg.wait_for_timeout(500)
        atender = pg.locator('[data-ms=atender]')
        if atender.count() and atender.first.is_visible(): atender.first.click(); pg.wait_for_timeout(500)
        chk(f'{largura}: conversa mostra a faixa da pausa no topo', pg.locator('#ms-conversa .ms-disj-conv').is_visible() and 'por Karla' in pg.inner_text('#ms-conversa .ms-disj-conv'))
        chk(f'{largura}: compositor bloqueado (campo e Enviar desligados)', pg.evaluate("document.querySelector('#ms-texto').disabled && document.querySelector('#ms-enviar').disabled"), pg.evaluate("[document.querySelector('#ms-texto')?.disabled, document.querySelector('#ms-enviar')?.disabled]"))
        chk(f'{largura}: campo diz que o online está pausado', pg.get_attribute('#ms-texto', 'placeholder') == 'Online pausado')
        axe(pg, f'conversa pausada ({largura})')
        foto(pg, f'loja-cheia-{largura}-conversa.png')
        # retomar (no celular volta para a lista, onde fica a faixa)
        if mob: pg.click('#ms-conversa .ms-voltar'); pg.wait_for_timeout(400)
        pg.click('#ms-disj-retomar'); pg.wait_for_selector('#ms-gaveta #ms-disj-com', timeout=4000)
        chk(f'{largura}: retomar oferece "sem aviso" e "com aviso" (texto sugerido editável)', pg.locator('#ms-disj-sem').is_visible() and pg.input_value('#ms-disj-volta') == VOLTA)
        alturas = pg.evaluate("[...document.querySelectorAll('#ms-gaveta .ms-disj-acoes .ms-btn')].map(b=>b.getBoundingClientRect().height)")
        chk(f'{largura}: botões de retomar com pelo menos 44 px', alturas and all(x >= 43.5 for x in alturas), alturas)
        foto(pg, f'loja-cheia-{largura}-retomar.png')
        pg.click('#ms-disj-com'); pg.wait_for_timeout(500)
        chk(f'{largura}: "Retomar com aviso" manda aviso:true com o texto', est['posts'][-1] == {'acao': 'retomar', 'aviso': True, 'texto': VOLTA}, est['posts'][-1])
        chk(f'{largura}: depois de retomar, a faixa some e o pausar volta', pg.locator('#ms-disjuntor.ligado').count() == 0 and pg.locator('#ms-disj-ligar').is_visible())
        pg.click("#ms-lista .ms-conv[data-id='1']"); pg.wait_for_selector('#ms-texto', timeout=5000); pg.wait_for_timeout(400)
        chk(f'{largura}: compositor liberado de novo', pg.evaluate("!document.querySelector('#ms-texto').disabled") and pg.locator('#ms-conversa .ms-disj-conv').count() == 0)
        # retomar sem aviso
        if mob: pg.click('#ms-conversa .ms-voltar'); pg.wait_for_timeout(400)
        pg.click('#ms-disj-ligar'); pg.wait_for_selector('#ms-disj-confirmar'); pg.click('#ms-disj-confirmar'); pg.wait_for_selector('#ms-disj-retomar', timeout=4000)
        pg.click('#ms-disj-retomar'); pg.wait_for_selector('#ms-disj-sem'); pg.click('#ms-disj-sem'); pg.wait_for_timeout(400)
        chk(f'{largura}: "Retomar sem aviso" manda aviso:false', est['posts'][-1].get('acao') == 'retomar' and est['posts'][-1].get('aviso') is False, est['posts'][-1])
        chk(f'{largura}: sem erro de JavaScript (quem pode)', not reais(erros), reais(erros))
        ctx.close()

        # ===== atendente sem a permissão, com a loja pausada =====
        ctx = b.new_context(viewport={'width': largura, 'height': altura}, is_mobile=mob, has_touch=mob, service_workers='block'); ctx.set_default_navigation_timeout(90000)
        ctx.add_init_script(SESSION); ctx.add_init_script('window.TK_MENSAGENS_POLL_MS=400;')
        install(ctx, perms=PERMS_ALL, versao='4.28')
        est = novo_estado(pode=False, ligado=True); ligar_rotas(ctx, est)
        pg = ctx.new_page(); erros = []; pg.on('pageerror', lambda e: erros.append(str(e))); pg.on('dialog', lambda d: d.dismiss())
        abrir_mensagens(pg); pg.wait_for_selector('#ms-disjuntor.ligado', timeout=4000)
        chk(f'{largura}: atendente vê a faixa da pausa, sem botão de retomar nem de pausar', 'por Karla' in pg.inner_text('#ms-disjuntor') and pg.locator('#ms-disj-retomar').count() == 0 and pg.locator('#ms-disj-ligar').count() == 0)
        pg.click("#ms-lista .ms-conv[data-id='1']"); pg.wait_for_selector('#ms-texto', timeout=5000); pg.wait_for_timeout(400)
        chk(f'{largura}: atendente encontra o compositor bloqueado', pg.evaluate("document.querySelector('#ms-texto').disabled"))
        # segunda abertura com o servidor lento: o estado guardado pinta na hora (sem troca ao carregar)
        est['gets'] = 0
        ctx.unroute('**/msg/disjuntor')
        segura = []
        ctx.route('**/msg/disjuntor', lambda route: segura.append(route))
        pg.reload(); pg.wait_for_selector('#details-ferramentas > summary', timeout=20000); pg.wait_for_timeout(2600)
        abrir_ferramentas(pg)
        pg.click('#btn-abrir-mensagens'); pg.wait_for_timeout(300)
        chk(f'{largura}: reabrir com servidor lento mostra a faixa guardada desde a primeira pintura', pg.locator('#ms-disjuntor.ligado').count() == 1 and len(segura) >= 1, [pg.locator('#ms-disjuntor.ligado').count(), len(segura), pg.evaluate("[document.getElementById('ms-disjuntor')?.outerHTML?.slice(0,200), !!document.querySelector('#overlay-mensagens.aberto'), Object.keys(localStorage).filter(k=>k.startsWith('tk_disj'))]")])
        for r in segura:
            try: r.fulfill(json={'ok': True, 'disjuntor': est['estado']()})
            except Exception: pass
        chk(f'{largura}: sem erro de JavaScript (atendente)', not reais(erros), reais(erros))
        ctx.close()

        # ===== Gestão: Passagem de turno (Admin total) =====
        ctx = b.new_context(viewport={'width': largura, 'height': altura}, is_mobile=mob, has_touch=mob, service_workers='block'); ctx.set_default_navigation_timeout(90000)
        ctx.add_init_script(SESSION); ctx.add_init_script('window.TK_MENSAGENS_POLL_MS=400;')
        install(ctx, versao='4.28', ia=False)
        est = novo_estado(); ligar_rotas(ctx, est)
        pg = ctx.new_page(); erros = []; pg.on('pageerror', lambda e: erros.append(str(e))); pg.on('dialog', lambda d: d.accept())
        pg.goto(BASE + 'admin.html')
        try: pg.wait_for_selector('#passagem-turno [data-pt="ligar"]', timeout=20000)
        except Exception:
            print('DEPURA', pg.evaluate("[document.getElementById('passagem-turno')?.outerHTML.slice(0,400), typeof TKLojaCheia, typeof TKLojaCheia?.aplicar, JSON.stringify(TKLojaCheia?.estado())]"), reais(erros), erros); raise
        chk(f'{largura}: Passagem de turno tem "Loja cheia: pausar o online"', pg.inner_text('#passagem-turno [data-pt="ligar"]').strip() == 'Loja cheia: pausar o online')
        chk(f'{largura}: botões do cartão com 44 px e sem rolagem lateral', all(x >= 43.5 for x in pg.evaluate("[...document.querySelectorAll('#passagem-turno .pt-bt')].map(b=>b.getBoundingClientRect().height)")) and pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        foto(pg, f'loja-cheia-{largura}-turno.png')
        pg.click('#passagem-turno [data-pt="ligar"]'); pg.wait_for_selector('#ms-gaveta #ms-disj-confirmar', timeout=8000)
        pg.click('#ms-disj-confirmar'); pg.wait_for_selector('#ms-disjuntor.ligado', timeout=4000)
        chk(f'{largura}: pelo cartão abre o mesmo fluxo e pausa', est['posts'] and est['posts'][-1].get('acao') == 'ligar')
        pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
        if pg.locator('#overlay-mensagens.aberto').count(): pg.click('#ms-fechar'); pg.wait_for_timeout(400)
        pg.wait_for_selector('#passagem-turno [data-pt="retomar"]', timeout=4000)
        chk(f'{largura}: cartão mostra a pausa e o "Retomar o online"', 'Loja cheia: atendimento online pausado desde' in pg.inner_text('#passagem-turno') and pg.locator('#passagem-turno [data-pt="retomar"]').is_visible())
        foto(pg, f'loja-cheia-{largura}-turno-pausado.png')
        chk(f'{largura}: sem erro de JavaScript (Gestão)', not reais(erros), reais(erros))
        ctx.close()
    b.close()
print('\nOK=%d FALHAS=%d %s' % (len(OK), len(BAD), BAD)); sys.exit(1 if BAD else 0)
