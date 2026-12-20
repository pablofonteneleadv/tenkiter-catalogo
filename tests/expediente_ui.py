"""13/12/2026: "Atendimento online: Aberto / Fechado" nas Mensagens (e na Passagem de turno da Gestão).
Encarregada vê "Fechar atendimento online", confirma (confirm() nativo com quantas clientes recebem o aviso), a faixa aparece e o
compositor de conversa INDIVIDUAL trava (grupo e Admin total livres); funcionária vê a faixa e o compositor travado; urgente no topo
da fila "Aguardando equipe" com etiqueta. Celular 390 e computador 1440. Serviços simulados (tests/mock.py + rotas falsas deste teste).
Uso: python tests/expediente_ui.py   (TK_EVID=<pasta> guarda capturas)"""
import sys, os, json, threading, http.server, datetime
from pathlib import Path
AQUI = Path(__file__).parent; sys.path.insert(0, str(AQUI))
import mock, mock_msg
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
    (OK if c else BAD).append(n); print(('  ✔ ' if c else '  ✘ ') + n + ((' — ' + str(e)[:400]) if (e and not c) else ''), flush=True)


def foto(pg, nome):
    if EVID: os.makedirs(EVID, exist_ok=True); pg.screenshot(path=os.path.join(EVID, nome))


def axe(pg, rotulo):
    if not AXE: return
    pg.evaluate(AXE)
    r = pg.evaluate("async()=>{const r=await axe.run(document.getElementById('overlay-mensagens'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return r.violations.filter(v=>['critical','serious'].includes(v.impact)).map(v=>v.id+'×'+v.nodes.length)}")
    chk('axe — ' + rotulo, not r, r)


PADRAO = 'Oi! Sentimos muito por não termos conseguido concluir seu atendimento hoje. Nosso atendimento online já encerrou, e amanhã entraremos em contato o mais cedo possível. Se for urgente, responda com a palavra URGENTE que daremos prioridade.'
FORA = 'Oi! Nosso atendimento funciona das 7h30 às 18h. Amanhã lhe responderemos!'
ERRO = 'Atendimento online fechado. Ele reabre quando o encarregado abrir.'
TURNO = {'ok': True, 'em': '2026-12-10T12:00:00Z', 'esperando': 4, 'semDono': 2, 'retornos': 1, 'incertas': 0, 'fotosVelhas': 3, 'naoAchou': 1}


def novo_estado(pode=True, aberto=True, liberado=False):
    est = {'pode': pode, 'aberto': aberto, 'liberado': liberado, 'desde': '2026-12-16T21:05:00.000Z', 'posts': [], 'gets': 0, 'recusados': 0}
    def estado(previa=False):
        d = {'aberto': est['aberto'], 'podeAlternar': est['pode'], 'liberado': est['liberado']}
        if not est['aberto']: d.update({'desde': est['desde'], 'nome': 'Karla', 'turnoId': 'e1'})
        if est['pode']:
            d.update({'textoFecha': PADRAO, 'textoFechaPadrao': PADRAO, 'textoFora': FORA, 'textoEditavel': True, 'podeSalvarPadrao': est['liberado']})
            if est['aberto'] and previa: d['previaFechar'] = 3
        return d
    est['estado'] = estado
    return est


def ligar_rotas(ctx, est):
    """Rotas falsas SÓ deste teste (registradas depois do mock: têm precedência)."""
    def exp(route):
        req = route.request
        if req.method == 'GET':
            est['gets'] += 1
            return route.fulfill(json={'ok': True, 'expediente': est['estado']('previa=1' in req.url)})
        b = json.loads(req.post_data or '{}'); est['posts'].append(b)
        if not est['pode']: return route.fulfill(status=403, json={'ok': False, 'erro': 'Só o encarregado da loja (ou o Admin total) abre e fecha o atendimento online.'})
        if b.get('acao') == 'fechar':
            est['aberto'] = False; est['desde'] = datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%S.000Z')
            return route.fulfill(json={'ok': True, 'enfileirados': 3, 'expediente': est['estado']()})
        est['aberto'] = True
        return route.fulfill(json={'ok': True, 'retomadas': 1, 'expediente': est['estado']()})
    def enviar(route):
        b = json.loads(route.request.post_data or '{}')
        if not est['aberto'] and not est['liberado'] and int(b.get('conversa') or 0) != 3:
            est['recusados'] += 1
            return route.fulfill(status=423, json={'ok': False, 'fechado': True, 'erro': ERRO})
        return route.fallback()
    def novidades(route):   # o Worker real manda o campo `expediente` em /msg/novidades
        try:   # resposta mínima (sem mudanças nas conversas) só com o estado do online
            route.fulfill(json={'ok': True, 'cursor': datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%S.000Z'), 'conversas': [], 'mensagens': [], 'expediente': est['estado']()})
        except BaseException:   # página navegou no meio (pedido cancelado): nada a fazer
            pass
    ctx.route('**/msg/expediente*', exp)
    ctx.route('**/msg/enviar', enviar)
    ctx.route('**/msg/novidades*', novidades)
    ctx.route('**/esteira/turno', lambda route: route.fulfill(json=TURNO))


def estado_msg(st):
    s = mock_msg.novo_estado()
    for c in s['convs']:
        if c['id'] == 4: c['exp_prioridade'] = 3     # escreveu "urgente" com o online fechado
        if c['id'] == 5: c['exp_prioridade'] = 2     # respondeu ao bom dia da abertura
        if c['id'] == 6: c['exp_prioridade'] = 1     # escreveu com o online fechado
    st['ig']['msg'] = s
    return s


def reais(erros):
    return [x for x in erros if 'TKTecido' not in x]   # corrida do admin-tecidos.js também na base (ver loja_cheia_ui.py)


def abrir_ferramentas(pg):
    if not pg.locator('#btn-abrir-mensagens').is_visible(): pg.click('#details-ferramentas > summary')
    pg.wait_for_selector('#btn-abrir-mensagens:not([hidden])', state='visible', timeout=45000); pg.wait_for_timeout(250)


def abrir_mensagens(pg):
    pg.goto(BASE + 'admin.html'); pg.wait_for_selector('#details-ferramentas > summary', timeout=20000); pg.wait_for_timeout(2600)
    abrir_ferramentas(pg)
    pg.click('#btn-abrir-mensagens')
    try: pg.wait_for_selector('.ms-conv', timeout=20000)
    except Exception:   # servidor estático local lento: uma nova tentativa
        pg.reload(); pg.wait_for_selector('#details-ferramentas > summary', timeout=20000); pg.wait_for_timeout(2600); abrir_ferramentas(pg)
        pg.click('#btn-abrir-mensagens'); pg.wait_for_selector('.ms-conv', timeout=20000)
    pg.wait_for_timeout(600)


def abrir_conversa(pg, cid):
    if not pg.locator(f"#ms-lista .ms-conv[data-id='{cid}']").count():   # grupo: liga "Grupos" no seletor fixo (as individuais continuam)
        alvo = pg.locator('#ms-tipos [data-tipo=grp]')
        if alvo.count() and alvo.get_attribute('aria-pressed') != 'true': alvo.click()
        pg.wait_for_selector(f"#ms-lista .ms-conv[data-id='{cid}']", timeout=10000)
    pg.click(f"#ms-lista .ms-conv[data-id='{cid}']"); pg.wait_for_selector('#ms-texto', timeout=8000); pg.wait_for_timeout(500)
    atender = pg.locator('[data-ms=atender]')
    if atender.count() and atender.first.is_visible(): atender.first.click(); pg.wait_for_timeout(500)


def voltar(pg, mob):
    if mob: pg.click('#ms-conversa .ms-voltar'); pg.wait_for_timeout(400)


def novo_ctx(b, largura, altura, mob):
    ctx = b.new_context(viewport={'width': largura, 'height': altura}, is_mobile=mob, has_touch=mob, service_workers='block'); ctx.set_default_navigation_timeout(90000)
    ctx.add_init_script(SESSION); ctx.add_init_script('window.TK_MENSAGENS_POLL_MS=400;')
    return ctx


with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    for largura, altura in ((390, 844), (1440, 900)):
        mob = largura < 600
        # ===== encarregada (pode abrir/fechar, não é Admin total) =====
        ctx = novo_ctx(b, largura, altura, mob)
        st = install(ctx, perms=PERMS_ALL, versao='4.28'); estado_msg(st)
        est = novo_estado(); ligar_rotas(ctx, est)
        dialogos = []; resposta = {'aceitar': False}
        pg = ctx.new_page(); erros = []; pg.on('pageerror', lambda e: erros.append(str(e)))
        def dlg(d):
            dialogos.append(d.message)
            d.accept() if resposta['aceitar'] else d.dismiss()
        pg.on('dialog', dlg)
        abrir_mensagens(pg)
        try: pg.wait_for_selector('#ms-onl-fechar', timeout=10000)
        except Exception: pass
        bt = pg.locator('#ms-onl-fechar')
        chk(f'{largura}: encarregada vê "Fechar atendimento online" no topo das Mensagens', bt.is_visible() and bt.inner_text().strip() == 'Fechar atendimento online')
        chk(f'{largura}: botão com pelo menos 44 px e sem rolagem lateral', pg.evaluate("document.querySelector('#ms-onl-fechar').getBoundingClientRect().height>=43.5") and pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        # fila: urgente no topo, depois "respondeu ao bom dia", depois "escreveu à noite", depois a maior espera
        ordem = pg.evaluate("""(()=>{const out=[];let dentro=false;for(const li of document.querySelectorAll('#ms-lista > li')){if(li.classList.contains('ms-lista-secao')){dentro=/Aguardando equipe/.test(li.textContent);continue;}if(dentro){const b=li.querySelector('.ms-conv');if(b)out.push(Number(b.dataset.id));}}return out})()""")
        chk(f'{largura}: "Aguardando equipe": urgente 1º, respondeu ao bom dia 2º, escreveu à noite 3º, depois a maior espera', ordem[:3] == [4, 5, 6] and 1 in ordem[3:] and len(ordem) > 3, ordem)
        tag_u = pg.locator("#ms-lista .ms-conv[data-id='4'] .ms-onl-tag.urgente")
        chk(f'{largura}: etiqueta "URGENTE" vermelha na conversa urgente', tag_u.count() == 1 and tag_u.inner_text().strip() == 'URGENTE' and pg.evaluate("getComputedStyle(document.querySelector(\"#ms-lista .ms-conv[data-id='4'] .ms-onl-tag\")).backgroundColor") == 'rgb(180, 35, 24)')
        tag_b = pg.locator("#ms-lista .ms-conv[data-id='5'] .ms-onl-tag.bomdia")
        chk(f'{largura}: etiqueta "Respondeu ao bom dia" vermelha', tag_b.count() == 1 and tag_b.inner_text().strip() == 'Respondeu ao bom dia' and tag_b.evaluate('e=>getComputedStyle(e).backgroundColor') == 'rgb(180, 35, 24)' and tag_b.evaluate('e=>getComputedStyle(e).color') == 'rgb(255, 255, 255)')
        chk(f'{largura}: etiqueta "Escreveu à noite"', pg.locator("#ms-lista .ms-conv[data-id='6'] .ms-onl-tag").inner_text().strip() == 'Escreveu à noite' and pg.locator("#ms-lista .ms-conv[data-id='1'] .ms-onl-tag").count() == 0)
        axe(pg, f'lista com etiquetas ({largura})')
        foto(pg, f'expediente-{largura}-lista.png')
        bt.click(); pg.wait_for_selector('#ms-gaveta #ms-onl-confirmar', timeout=6000)
        chk(f'{largura}: janela mostra ANTES de confirmar quantas clientes recebem o aviso', pg.inner_text('#ms-onl-previa').strip() == '3 clientes vão receber o aviso.', pg.inner_text('#ms-onl-previa'))
        chk(f'{largura}: encarregada vê e edita a mensagem 1 (quem espera resposta)', pg.locator('#ms-onl-texto').evaluate('e=>e.tagName') == 'TEXTAREA' and pg.input_value('#ms-onl-texto') == PADRAO)
        chk(f'{largura}: encarregada vê e edita a mensagem 2 (quem escrever depois)', pg.locator('#ms-onl-fora').evaluate('e=>e.tagName') == 'TEXTAREA' and pg.input_value('#ms-onl-fora') == FORA)
        chk(f'{largura}: as duas com rótulo visível', pg.locator("label[for='ms-onl-texto']").is_visible() and pg.locator("label[for='ms-onl-fora']").is_visible())
        chk(f'{largura}: encarregada não vê "salvar como padrão"', pg.locator('#ms-onl-padrao').count() == 0)
        pg.fill('#ms-onl-fora', 'Fechamos mais cedo hoje. Amanhã respondemos!')
        chk(f'{largura}: botão de confirmar com 44 px', pg.evaluate("document.querySelector('#ms-onl-confirmar').getBoundingClientRect().height>=43.5"))
        axe(pg, f'janela de fechar ({largura})')
        foto(pg, f'expediente-{largura}-janela.png')
        pg.click('#ms-onl-confirmar'); pg.wait_for_timeout(300)
        chk(f'{largura}: confirmação nativa diz a consequência e o número', dialogos and 'não responde as conversas individuais' in dialogos[-1] and '3 clientes recebem o aviso de fechamento' in dialogos[-1], dialogos)
        chk(f'{largura}: cancelar a confirmação não fecha nada', not est['posts'] and pg.locator('#ms-gaveta').count() == 1)
        resposta['aceitar'] = True
        pg.click('#ms-onl-confirmar'); pg.wait_for_selector('#ms-expediente.fechado', timeout=5000); pg.wait_for_timeout(200)
        chk(f'{largura}: confirmar manda fechar com as duas mensagens', est['posts'] and est['posts'][-1] == {'acao': 'fechar', 'texto': PADRAO, 'textoFora': 'Fechamos mais cedo hoje. Amanhã respondemos!'}, est['posts'])
        faixa = pg.inner_text('#ms-expediente')
        chk(f'{largura}: faixa "Atendimento online fechado por Karla às HH:MM"', 'Atendimento online fechado por Karla às ' in faixa, faixa)
        chk(f'{largura}: "Abrir atendimento online" no lugar do fechar, com 44 px', pg.locator('#ms-onl-abrir').is_visible() and pg.locator('#ms-onl-fechar').count() == 0 and pg.evaluate("document.querySelector('#ms-onl-abrir').getBoundingClientRect().height>=43.5"))
        chk(f'{largura}: sem rolagem lateral com a faixa', pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        foto(pg, f'expediente-{largura}-faixa.png')
        abrir_conversa(pg, 1)
        chk(f'{largura}: conversa individual: faixa com a frase e compositor travado', pg.locator('#ms-conversa .ms-onl-conv').is_visible() and pg.inner_text('#ms-conversa .ms-onl-conv').strip() == ERRO and pg.evaluate("document.querySelector('#ms-texto').disabled && document.querySelector('#ms-enviar').disabled"))
        chk(f'{largura}: campo diz que o atendimento online está fechado', pg.get_attribute('#ms-texto', 'placeholder') == 'Atendimento online fechado')
        axe(pg, f'conversa individual fechada ({largura})')
        foto(pg, f'expediente-{largura}-conversa.png')
        voltar(pg, mob)
        abrir_conversa(pg, 3)
        chk(f'{largura}: grupo continua liberado (sem faixa, compositor ativo)', pg.locator('#ms-conversa .ms-onl-conv').count() == 0 and pg.evaluate("!document.querySelector('#ms-texto').disabled"))
        voltar(pg, mob)
        pg.click('#ms-onl-abrir'); pg.wait_for_timeout(500)
        chk(f'{largura}: abrir pede confirmação com o "Bom dia!"', dialogos and 'Bom dia!' in dialogos[-1] and est['posts'][-1] == {'acao': 'abrir'}, [dialogos[-1:], est['posts'][-1:]])
        chk(f'{largura}: depois de abrir, a faixa some e o "Fechar" volta', pg.locator('#ms-expediente.fechado').count() == 0 and pg.locator('#ms-onl-fechar').is_visible())
        abrir_conversa(pg, 1)
        chk(f'{largura}: compositor liberado de novo', pg.evaluate("!document.querySelector('#ms-texto').disabled") and pg.locator('#ms-conversa .ms-onl-conv').count() == 0)
        chk(f'{largura}: sem erro de JavaScript (encarregada)', not reais(erros), reais(erros))
        ctx.close()

        # ===== funcionária (sem permissão): fecha com a tela aberta =====
        ctx = novo_ctx(b, largura, altura, mob)
        st = install(ctx, perms=PERMS_ALL, versao='4.28'); estado_msg(st)
        est = novo_estado(pode=False, aberto=True); ligar_rotas(ctx, est)
        pg = ctx.new_page(); erros = []; pg.on('pageerror', lambda e: erros.append(str(e))); pg.on('dialog', lambda d: d.dismiss())
        abrir_mensagens(pg)
        chk(f'{largura}: funcionária não vê botão de abrir/fechar', pg.locator('#ms-onl-fechar').count() == 0 and pg.locator('#ms-expediente').is_hidden())
        abrir_conversa(pg, 1)
        est['aberto'] = False   # a encarregada fechou em outro aparelho: chega pelo /msg/novidades
        pg.wait_for_selector('#ms-conversa .ms-onl-conv', timeout=8000); pg.wait_for_timeout(200)
        chk(f'{largura}: ao fechar com a tela aberta, o compositor individual trava sozinho', pg.evaluate("document.querySelector('#ms-texto').disabled") and pg.inner_text('#ms-conversa .ms-onl-conv').strip() == ERRO)
        voltar(pg, mob)
        chk(f'{largura}: funcionária vê a faixa informativa, sem botões', pg.locator('#ms-expediente.fechado').is_visible() and 'Atendimento online fechado por Karla' in pg.inner_text('#ms-expediente') and 'Só os grupos continuam liberados' in pg.inner_text('#ms-expediente') and pg.locator('#ms-expediente button').count() == 0)
        abrir_conversa(pg, 3)
        chk(f'{largura}: funcionária: grupo liberado', pg.evaluate("!document.querySelector('#ms-texto').disabled") and pg.locator('#ms-conversa .ms-onl-conv').count() == 0)
        axe(pg, f'funcionária com o online fechado ({largura})')
        foto(pg, f'expediente-{largura}-funcionaria.png')
        # reabrir com o servidor lento: a faixa guardada pinta desde a primeira pintura (sem troca ao carregar)
        ctx.unroute('**/msg/expediente*')
        segura = []
        ctx.route('**/msg/expediente*', lambda route: segura.append(route))
        pg.reload(); pg.wait_for_selector('#details-ferramentas > summary', timeout=20000); pg.wait_for_timeout(2600)
        abrir_ferramentas(pg)
        pg.click('#btn-abrir-mensagens'); pg.wait_for_timeout(300)
        chk(f'{largura}: reabrir com servidor lento mostra a faixa guardada na hora', pg.locator('#ms-expediente.fechado').count() == 1 and len(segura) >= 1, [pg.locator('#ms-expediente.fechado').count(), len(segura)])
        for r in segura:
            try: r.fulfill(json={'ok': True, 'expediente': est['estado']()})
            except Exception: pass
        chk(f'{largura}: sem erro de JavaScript (funcionária)', not reais(erros), reais(erros))
        ctx.close()

        # ===== Admin total: edita o texto e continua liberado =====
        ctx = novo_ctx(b, largura, altura, mob)
        st = install(ctx, perms=PERMS_ALL, versao='4.28'); estado_msg(st)
        est = novo_estado(pode=True, aberto=True, liberado=True); ligar_rotas(ctx, est)
        pg = ctx.new_page(); erros = []; pg.on('pageerror', lambda e: erros.append(str(e))); pg.on('dialog', lambda d: d.accept())
        abrir_mensagens(pg); pg.wait_for_selector('#ms-onl-fechar', timeout=10000)
        pg.click('#ms-onl-fechar'); pg.wait_for_selector('#ms-gaveta textarea#ms-onl-texto', timeout=6000)
        chk(f'{largura}: Admin total edita o texto do aviso', pg.input_value('#ms-onl-texto') == PADRAO)
        pg.fill('#ms-onl-texto', 'Encerramos por hoje. amanhã falamos!')
        chk(f'{largura}: Admin total vê "usar como padrão"', pg.locator('#ms-onl-padrao').is_visible())
        pg.check('#ms-onl-padrao')
        pg.click('#ms-onl-confirmar'); pg.wait_for_selector('#ms-expediente.fechado', timeout=5000)
        chk(f'{largura}: fechar manda o texto editado', est['posts'][-1] == {'acao': 'fechar', 'texto': 'Encerramos por hoje. amanhã falamos!', 'textoFora': FORA, 'salvarPadrao': True}, est['posts'][-1:])
        chk(f'{largura}: faixa diz que o Admin total pode responder', 'Você é Admin total' in pg.inner_text('#ms-expediente'))
        abrir_conversa(pg, 1)
        chk(f'{largura}: Admin total: conversa individual liberada', pg.evaluate("!document.querySelector('#ms-texto').disabled") and pg.locator('#ms-conversa .ms-onl-conv').count() == 0)
        chk(f'{largura}: sem erro de JavaScript (Admin total)', not reais(erros), reais(erros))
        ctx.close()

        # ===== Gestão: Passagem de turno (Admin total) =====
        ctx = novo_ctx(b, largura, altura, mob)
        install(ctx, versao='4.28', ia=False)
        est = novo_estado(pode=True, aberto=True, liberado=True); ligar_rotas(ctx, est)
        pg = ctx.new_page(); erros = []; pg.on('pageerror', lambda e: erros.append(str(e))); pg.on('dialog', lambda d: d.accept())
        pg.goto(BASE + 'admin.html')
        try: pg.wait_for_selector('#passagem-turno [data-pt="exp-fechar"]', timeout=20000)
        except Exception: print('DEPURA', pg.evaluate("[document.getElementById('passagem-turno')?.outerHTML.slice(0,500), typeof TKExpediente]"), reais(erros))
        chk(f'{largura}: Passagem de turno tem "Fechar atendimento online"', pg.locator('#passagem-turno [data-pt="exp-fechar"]').count() == 1 and pg.inner_text('#passagem-turno [data-pt="exp-fechar"]').strip() == 'Fechar atendimento online')
        chk(f'{largura}: botões do cartão com 44 px e sem rolagem lateral', all(x >= 43.5 for x in pg.evaluate("[...document.querySelectorAll('#passagem-turno .pt-bt')].map(b=>b.getBoundingClientRect().height)")) and pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        foto(pg, f'expediente-{largura}-turno.png')
        chk(f'{largura}: sem erro de JavaScript (Gestão)', not reais(erros), reais(erros))
        ctx.close()
    b.close()
print('\nOK=%d FALHAS=%d %s' % (len(OK), len(BAD), BAD)); sys.exit(1 if BAD else 0)
