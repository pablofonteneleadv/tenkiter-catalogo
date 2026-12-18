"""Visualização simulada do vínculo e das permissões ERP no RH."""
import os
import sys
import json
import hashlib
import urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(__file__))
from mock import SESSION, install, PERMS_ALL

base = os.environ.get('TK_BASE', 'http://localhost:8765/')
local_html = Path(__file__).resolve().parent.parent / 'treinamentos.html'
served_html = urllib.request.urlopen(base + 'treinamentos.html', timeout=5).read()
assert hashlib.sha256(served_html).digest() == hashlib.sha256(local_html.read_bytes()).digest(), (
    'TK_BASE entrega outro checkout de treinamentos.html; use uma porta livre para este worktree.')
with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    for width, height, user_perms in ((390, 844, PERMS_ALL), (1440, 900, PERMS_ALL),
                                      (390, 844, ['portal', 'dados_pessoais', 'rh_gerir_acessos'])):
        context = browser.new_context(viewport={'width': width, 'height': height}, service_workers='block')
        context.add_init_script(SESSION)
        install(context, perms=user_perms, versao='3.48')
        edits=[]
        def rh_response(route):
            try:
                request = json.loads(route.request.post_data or '{}')
            except json.JSONDecodeError:
                return route.fallback()
            if request.get('action') == 'acessos_nome_erp':
                edits.append(request)
                return route.fulfill(json={'ok':len(edits)>1,'erro':'Conflito de teste'})
            if request.get('action') != 'acessos_listar':
                return route.fallback()
            erp = ['erp_acessar', 'erp_vender', 'erp_desconto', 'erp_caixa', 'erp_troca',
                   'erp_estoque', 'erp_compras', 'erp_relatorios', 'erp_equipe']
            owner_permissions = dict.fromkeys(erp + ['gerir_acessos'], True)
            staff_permissions = dict.fromkeys(erp, False)
            answer = {'ok': True, 'eu': '88999999999', 'truncado': False, 'totalClientes': 0,
                      'perfis': [{'nome': 'Admin total', 'desc': '', 'permissoes': owner_permissions},
                                 {'nome': 'Responsável RH', 'desc': '', 'permissoes': {'rh_gerir_acessos': True}},
                                 {'nome': 'Funcionário', 'desc': '', 'permissoes': staff_permissions}],
                      'permissoes': [{'chave': key, 'rotulo': key, 'grupo': 'ERP'} for key in erp] +
                                    [{'chave': 'gerir_acessos', 'rotulo': 'Admin total', 'grupo': 'RH'},
                                     {'chave': 'rh_gerir_acessos', 'rotulo': 'Gerir equipe', 'grupo': 'RH'}],
                      'pessoas': [{'whatsapp': '88999999999', 'nome': 'Ana Lojista', 'perfil': 'Admin total',
                                   'status': 'Ativo', 'permissoes': owner_permissions,
                                   'erpVinculo': 'id_preparado', 'erpId': 'test-person-000001',
                                   'cadastro': '2026-10-01', 'curriculo': ''},
                                  {'whatsapp': '88988887777', 'nome': 'Bia Operadora', 'perfil': 'Funcionário',
                                   'status': 'Ativo', 'permissoes': staff_permissions,
                                   'erpVinculo': 'id_preparado', 'erpId': 'test-person-000002',
                                   'cadastro': '2026-10-02', 'curriculo': ''}]}
            route.fulfill(status=200, content_type='application/json', body=json.dumps(answer))
        context.route('**/*', rh_response)
        page = context.new_page()
        page.goto(base + 'treinamentos.html?painel=rh', wait_until='domcontentloaded', timeout=60000)
        access_tab = page.locator('.admin-tab[data-tab="acessos"]')
        access_tab.wait_for(state='visible', timeout=90000)
        access_tab.click()
        page.locator('.ac-card').first.wait_for()
        owner = page.locator('.ac-card').first
        owner.get_by_text('ID preparado · ERP ainda não confirmado').wait_for(timeout=10000)
        owner.locator('.ac-abrir').click()
        assert owner.get_by_text('Vínculo ERP:').count() == 1
        assert owner.get_by_text('ID preparado · ERP ainda não confirmado').count() == 1
        assert owner.get_by_text('ERP · loja').count() == 1
        assert owner.locator('input[data-chave^="erp_"]').count() == 9
        if 'gerir_acessos' not in user_perms:
            assert page.locator('.admin-tab[data-tab="permissoes"]').count() == 0
            assert owner.locator('.ac-reset, .ac-excluir, .ac-status').count() == 0
            assert owner.locator('input[data-chave="gerir_acessos"]').is_disabled()
            assert owner.locator('input[data-chave="rh_gerir_acessos"]').is_disabled()
            assert owner.locator('input[data-chave="erp_vender"]').is_disabled()
            assert owner.locator('input[data-perfil-set="Admin total"]').is_disabled()
            page.locator('#ac-nova').click()
            assert page.locator('#ac-n-perfil option[value="Admin total"]').count() == 0
            assert page.locator('#ac-n-perfil option[value="Responsável RH"]').count() == 0
            staff = page.locator('.ac-card[data-whats="88988887777"]')
            assert staff.locator('.ac-status').count() == 1
            assert staff.locator('.ac-reset, .ac-excluir').count() == 0
            staff.locator('.ac-abrir').click()
            assert staff.locator('input[data-chave="erp_vender"]').is_enabled()
            assert owner.locator('.ac-nome-erp').count()==0
            staff.locator('.ac-nome-erp').click()
            field=staff.locator('.ac-editor-nome input')
            assert field.input_value()=='Bia Operadora'
            field.fill('Bia Teste')
            staff.locator('.ac-salvar-nome').click()
            staff.locator('.ac-editor-nome [role=alert]').filter(has_text='Conflito de teste').wait_for(timeout=7000)
            assert field.input_value()=='Bia Teste'
            staff.locator('.ac-salvar-nome').click()
            field.wait_for(state='detached')
            assert len(edits)==2 and edits[-1]['erpId']=='test-person-000002'
            assert edits[-1]['nomeNovo']=='Bia Teste' and edits[-1]['nomeAnterior']=='Bia Operadora'
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        if os.environ.get('TK_RH_SCREENSHOT'):
            page.screenshot(path=os.environ['TK_RH_SCREENSHOT'].format(width=width), full_page=True)
        context.close()
    browser.close()
print('RH ERP UI: vínculo e permissões visíveis em mobile e desktop')
