"""Regressão: uma atualização de pedidos não pode apagar notas em edição.
O Apps Script é simulado exclusivamente por mock.py. Nenhuma planilha é acessada.
"""
import sys, os, re
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
os.makedirs(os.path.join(AQUI, 'saida'), exist_ok=True)
from mock import *
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeout

BASE = os.environ.get('TK_BASE', 'http://localhost:8765/').rstrip('/') + '/'
OK = []; BAD = []

def chk(n, c, e=''):
    (OK if c else BAD).append(n)
    print(('  ✔ ' if c else '  ✘ ') + n + ((' — ' + str(e)) if (e and not c) else ''))

def ped(n, nome, nota):
    return {'codigo': f'PED-{n:04d}', 'data': '10/10/2026 11:00',
            'atualizado': '10/10/2026 11:00', 'status': 'novo',
            'entrega': 'retirada', 'total': 50.0,
            'itens': [{'id': '1790000000003', 'nome': 'Blusa Floral',
                       'codigo': 'TK-0003', 'preco': 50.0}],
            'nome': nome, 'whatsapp': '88998765432', 'endereco': '',
            'obs': '', 'nota': nota, 'origem': 'site',
            'historico': [{'quando': '10/10/2026 11:00', 'status': 'novo', 'por': 'cliente'}]}

def cartao(pg, n):
    return pg.locator(f'#ped-lista [data-card-ped="PED-{n:04d}"]')

def campo(pg, n):
    return cartao(pg, n).locator('input:not([type]), input[type=text], textarea').first

def gravada(st, n):
    return next(p['nota'] for p in st['pedidos'] if p['codigo'] == f'PED-{n:04d}')

def esperar_resumo(pg, n):
    pg.wait_for_function('n => document.getElementById("ped-sum-txt")?.textContent.includes(n + " em aberto")', arg=n)

def abrir_pedidos(pg):
    for seletor in ('#details-ferramentas', '#card-pedidos'):
        resumo = pg.locator(seletor + ':not([open]) > summary')
        if resumo.count():
            resumo.click()
            pg.wait_for_timeout(250)
    campo(pg, 1).wait_for(state='visible')

def iniciar_atualizacao_atrasada(pg):
    # O mock continua sendo o único responsável pelas rotas. A resposta real
    # do mock é aguardada no navegador antes de ser entregue ao painel.
    pg.evaluate('''() => {
        const fetchOriginal = window.fetch;
        window.fetch = async function (...args) {
            const resposta = await fetchOriginal.apply(this, args);
            const dados = await resposta.clone().json().catch(() => null);
            if (Array.isArray(dados?.pedidos) &&
                dados.pedidos.some(p => p.codigo === 'PED-0004')) {
                window.fetch = fetchOriginal;
                await new Promise(resolve => { window.__liberarListaTeste = resolve; });
            }
            return resposta;
        };
        document.dispatchEvent(new Event('visibilitychange'));
        window.dispatchEvent(new Event('focus'));
    }''')
    pronta = '() => typeof window.__liberarListaTeste === "function"'
    try:
        pg.wait_for_function(pronta, timeout=2000)
    except PlaywrightTimeout:
        # Também exercita o temporizador real do painel quando a volta ao
        # foco não dispara uma consulta imediata.
        pg.clock.fast_forward(180000)
        pg.wait_for_function(pronta, timeout=10000)

def testar(pg, st, erros, dialogos):
    print('== Pedidos: notas em edição durante atualização automática ==')
    pg.goto(BASE + 'admin.html')
    esperar_resumo(pg, 3)
    abrir_pedidos(pg)
    chk('primeira abertura sem diálogo novo', not dialogos, dialogos)
    chk('nota gravada aparece na primeira abertura', campo(pg, 1).input_value() == 'Nota original')
    chk('segundo pedido tem sua própria nota', campo(pg, 2).input_value() == 'Nota de João')
    chk('terceiro pedido começa com nota gravada', campo(pg, 3).input_value() == 'Retirar sábado')

    # Mudar a ordem impede uma solução que associe rascunhos pela posição.
    st['pedidos'][1]['nota'] = 'Alterada no servidor'
    st['pedidos'].reverse()
    st['pedidos'].append(ped(4, 'Clara', 'Pedido novo'))
    st['seq'] = 4
    iniciar_atualizacao_atrasada(pg)
    rascunho = 'Separar azul & branco <M>  '
    try:
        # A consulta já recebeu os dados antigos. Só agora a pessoa edita.
        campo(pg, 1).fill(rascunho)
        campo(pg, 3).fill('')
        campo(pg, 3).blur()
        chk('rascunho digitado antes da entrega da resposta', campo(pg, 1).input_value() == rascunho)
        chk('nenhum campo da lista está com foco', pg.evaluate('() => !document.getElementById("ped-lista").contains(document.activeElement)'))
    finally:
        pg.evaluate('''() => {
            window.__liberarListaTeste();
            delete window.__liberarListaTeste;
        }''')

    esperar_resumo(pg, 4)
    cartao(pg, 4).wait_for(state='visible')
    chk('a lista realmente recarregou e mostrou o pedido novo', cartao(pg, 4).is_visible())
    chk('rascunho sobrevive à resposta atrasada mesmo sem foco', campo(pg, 1).input_value() == rascunho, repr(campo(pg, 1).input_value()))
    chk('apagar todo o texto também é uma edição', campo(pg, 3).input_value() == '', repr(campo(pg, 3).input_value()))
    chk('nota sem edição recebe a atualização do servidor', campo(pg, 2).input_value() == 'Alterada no servidor', campo(pg, 2).input_value())
    chk('rascunhos não foram gravados automaticamente', gravada(st, 1) == 'Nota original' and gravada(st, 3) == 'Retirar sábado')
    chk('pedido novo não herdou rascunho de outro cartão', campo(pg, 4).input_value() == 'Pedido novo')

    print('== Salvar e sair sem salvar ==')
    nova = 'NotaGravada73'
    campo(pg, 1).fill(nova)
    salvar = cartao(pg, 1).get_by_role('button', name=re.compile('salvar|gravar|guardar', re.I))
    if not salvar.count():
        salvar = campo(pg, 1).locator('xpath=following-sibling::button[1]')
    with pg.expect_response(lambda r: nova in (r.request.post_data or ''), timeout=10000) as resposta:
        salvar.first.click()
    resposta.value.finished()
    pg.wait_for_timeout(300)
    chk('salvar continua gravando no servidor', gravada(st, 1) == nova, gravada(st, 1))

    campo(pg, 1).fill('Descartar esta alteração')
    pg.locator('#ped-filtros [data-pf="concluido"]').click()
    cartao(pg, 1).wait_for(state='hidden')
    pg.locator('#ped-filtros [data-pf="todos"]').click()
    campo(pg, 1).wait_for(state='visible')
    chk('sair da edição sem salvar descarta a alteração', campo(pg, 1).input_value() == nova, campo(pg, 1).input_value())
    chk('rascunho vazio descartado não apaga a nota gravada', campo(pg, 3).input_value() == 'Retirar sábado', campo(pg, 3).input_value())
    chk('o servidor conserva a última nota salva', gravada(st, 1) == nova and gravada(st, 3) == 'Retirar sábado')
    chk('sem erros JavaScript', not erros, erros)

try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--no-sandbox'])
        try:
            ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, service_workers='block')
            ctx.add_init_script(SESSION)
            log = []
            st = install(ctx, log=log, sem_codigo=3, ia=False)
            st['pedidos'] += [ped(1, 'Maria Souza', 'Nota original'),
                              ped(2, 'João Lima', 'Nota de João'),
                              ped(3, 'Ana Silva', 'Retirar sábado')]
            st['seq'] = 3
            erros = []; dialogos = []
            pg = ctx.new_page()
            pg.set_default_timeout(12000)
            pg.clock.install()
            pg.on('pageerror', lambda e: erros.append(str(e)))
            def dialogo(d):
                dialogos.append(d.message)
                d.accept()
            pg.on('dialog', dialogo)
            testar(pg, st, erros, dialogos)
        finally:
            b.close()
except Exception as e:
    chk('execução do teste', False, str(e))

print('OK=%d FALHAS=%d' % (len(OK), len(BAD)))
sys.exit(1 if BAD else 0)
