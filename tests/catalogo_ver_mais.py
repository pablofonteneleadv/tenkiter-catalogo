"""Ver mais acrescenta produtos sem remover ou recriar os cartões anteriores. API simulada."""
import os
from copy import deepcopy
from mock import install
from playwright.sync_api import sync_playwright

BASE = os.environ.get('TK_BASE', 'http://localhost:8765/')
ok = falhas = 0


def conferir(condicao, descricao):
    global ok, falhas
    if condicao:
        ok += 1
        print('OK:', descricao)
    else:
        falhas += 1
        print('FALHA:', descricao)


PAGINAR = '''async () => {
    const grid = document.getElementById('grid');
    const cartoes = () => Array.from(grid.children).filter(c => c.classList.contains('card'));
    const antes = cartoes();
    const ids = antes.map(c => c.dataset.id);
    const fotos = antes.map(c => c.querySelector('.img-wrap img'));
    const botoes = Array.from(document.querySelectorAll('button, [role=button], input[type=button]')).filter(b =>
        !grid.contains(b) && !b.disabled && b.getClientRects().length &&
        (grid.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
    );
    const botao = botoes.find(b => /mais/i.test(b.id)) || botoes.find(b =>
        /mais/i.test([b.textContent, b.value, b.getAttribute('aria-label')].join(' '))
    );
    if (!botao) throw new Error('Botão de carregar mais produtos não encontrado depois do grid');

    const registros = [];
    const observador = new MutationObserver(rs => registros.push(...rs));
    observador.observe(grid, {childList: true});
    // O clique sem rolagem evita disparar também a paginação automática.
    botao.click();
    await new Promise(resolve => requestAnimationFrame(resolve));
    registros.push(...observador.takeRecords());
    observador.disconnect();

    const depois = cartoes();
    const novos = depois.slice(antes.length);
    const removidos = new Set(registros.flatMap(r => Array.from(r.removedNodes)));
    const acrescentados = registros.flatMap(r => Array.from(r.addedNodes)).filter(n =>
        n.nodeType === 1 && n.classList.contains('card')
    );
    const idsDepois = depois.map(c => c.dataset.id);
    return {
        antes: antes.length,
        depois: depois.length,
        mesmos: antes.filter((c, i) => c === depois[i] && c.isConnected).length,
        removidos: antes.filter(c => removidos.has(c)).length,
        fotos: fotos.every((img, i) => !img || (depois[i] && depois[i].querySelector('.img-wrap img') === img)),
        prefixo: ids.every((id, i) => id === idsDepois[i]),
        novos: novos.length,
        sufixo: novos.every(c => !antes.includes(c) && !ids.includes(c.dataset.id)),
        somenteNovos: acrescentados.length === novos.length && novos.every((c, i) => acrescentados[i] === c),
        unicos: idsDepois.every(Boolean) && new Set(idsDepois).size === depois.length
    };
}'''

try:
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--no-sandbox'])
        ctx = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, service_workers='block')
        try:
            st = install(ctx, versao='3.7')
            modelo = next((x for x in st['produtos'] if x.get('Status') == 'Ativo'), st['produtos'][0])
            produtos = []
            for i in range(53):
                prod = deepcopy(modelo)
                codigo = f'TK-{9100+i}'
                for chave in list(prod):
                    if chave.lower().replace('_', '') in ('id', 'produtoid', 'idproduto'):
                        prod[chave] = f'produto-paginacao-{i:03d}'
                prod.update(Codigo=codigo, Nome=f'Vestido paginação {i:03d}', Status='Ativo', Estoque=3, Genero='Feminino Adulto', Tamanhos='M')
                produtos.append(prod)
            st['produtos'][:] = produtos

            pg = ctx.new_page()
            erros = []
            pg.on('pageerror', lambda e: erros.append(str(e)))
            pg.goto(BASE.rstrip('/') + '/index.html')
            pg.wait_for_function("document.querySelectorAll('#grid > .card').length >= 24", timeout=15000)
            conferir(pg.locator('#grid > .card').count() == 24, 'primeira página com exatamente 24 cartões')

            for inicio, fim in [(24, 48), (48, 53)]:
                etapa = f'{inicio}→{fim}'
                r = pg.evaluate(PAGINAR)
                conferir(r['antes'] == inicio, f'{etapa}: quantidade inicial')
                conferir(r['depois'] == fim, f"{etapa}: quantidade final ({r['depois']})")
                conferir(r['mesmos'] == inicio, f"{etapa}: identidade dos cartões antigos preservada ({r['mesmos']} de {inicio})")
                conferir(r['removidos'] == 0, f"{etapa}: nenhum cartão antigo removido do DOM ({r['removidos']} removidos)")
                conferir(r['fotos'], f'{etapa}: elementos das fotos anteriores preservados')
                conferir(r['prefixo'], f'{etapa}: IDs anteriores na mesma ordem')
                conferir(r['novos'] == fim - inicio and r['sufixo'], f'{etapa}: produtos novos somente depois dos anteriores')
                conferir(r['somenteNovos'], f'{etapa}: somente os novos cartões inseridos no DOM')
                conferir(r['unicos'], f'{etapa}: produtos sem duplicação')
            conferir(not erros, f'sem erros JavaScript: {erros}')
        finally:
            ctx.close()
            browser.close()
except Exception as e:
    conferir(False, f'{type(e).__name__}: {e}')

print(f'OK={ok} FALHAS={falhas}')
raise SystemExit(1 if falhas else 0)
