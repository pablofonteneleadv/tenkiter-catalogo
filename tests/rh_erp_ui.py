"""Visualização simulada do vínculo e das permissões ERP no RH."""
import os
import sys
import json
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(__file__))
from mock import SESSION, install, PERMS_ALL

base = os.environ.get('TK_BASE', 'http://localhost:8765/')
with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    for width, height in ((390, 844), (1440, 900)):
        context = browser.new_context(viewport={'width': width, 'height': height}, service_workers='block')
        context.add_init_script(SESSION)
        install(context, perms=PERMS_ALL, versao='3.46')
        def rh_response(route):
            try:
                request = json.loads(route.request.post_data or '{}')
            except json.JSONDecodeError:
                return route.fallback()
            if request.get('action') != 'acessos_listar':
                return route.fallback()
            erp = ['erp_acessar', 'erp_vender', 'erp_desconto', 'erp_caixa', 'erp_troca',
                   'erp_estoque', 'erp_compras', 'erp_relatorios', 'erp_equipe']
            answer = {'ok': True, 'eu': '88999999999', 'truncado': False, 'totalClientes': 0,
                      'perfis': [{'nome': 'Admin total', 'desc': '', 'permissoes': dict.fromkeys(erp, True)}],
                      'permissoes': [{'chave': key, 'rotulo': key, 'grupo': 'ERP'} for key in erp],
                      'pessoas': [{'whatsapp': '88999999999', 'nome': 'Ana Lojista', 'perfil': 'Admin total',
                                   'status': 'Ativo', 'permissoes': dict.fromkeys(erp, True),
                                   'erpVinculo': 'id_preparado', 'erpId': 'test-person-000001',
                                   'cadastro': '2026-10-01', 'curriculo': ''}]}
            route.fulfill(status=200, content_type='application/json', body=json.dumps(answer))
        context.route('**/*', rh_response)
        page = context.new_page()
        page.goto(base + 'treinamentos.html?painel=rh')
        page.locator('.admin-tab[data-tab="acessos"]').click()
        page.locator('.ac-card').first.wait_for()
        owner = page.locator('.ac-card').first
        owner.locator('.ac-abrir').click()
        assert owner.get_by_text('Vínculo ERP:').count() == 1
        assert owner.get_by_text('ID preparado · ERP ainda não confirmado').count() == 1
        assert owner.get_by_text('ERP · loja').count() == 1
        assert owner.locator('input[data-chave^="erp_"]').count() == 9
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        if os.environ.get('TK_RH_SCREENSHOT'):
            page.screenshot(path=os.environ['TK_RH_SCREENSHOT'].format(width=width), full_page=True)
        context.close()
    browser.close()
print('RH ERP UI: vínculo e permissões visíveis em mobile e desktop')
