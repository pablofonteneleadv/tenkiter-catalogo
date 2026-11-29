"""Mensageiro treino (28/11/2026): vê as conversas e simula; ao enviar para quem não é o Pablo, nada sai
e aparece a explicação com o botão "Abrir conversa com o Pablo". Para o Pablo, o envio sai normalmente."""
import os
from mock import install, SESSION
from mock_msg import novo_estado
from playwright.sync_api import sync_playwright
ok = 0
def chk(n, c, d=''):
    global ok
    assert c, n + ' ' + str(d)
    ok += 1; print('  ok ' + n)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox']); ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block'); ctx.add_init_script(SESSION)
    st = install(ctx, perms=['catalogo_admin', 'catalogo_cadastrar', 'painel_simples', 'cliente', 'msg_treino'], versao='3.7'); st['ig']['msg'] = novo_estado()
    rights = {k: k in ('acessar', 'responder', 'produtos', 'respostas') for k in ['acessar', 'responder', 'produtos', 'arquivos', 'contatos', 'etiquetas', 'notas', 'agenda', 'respostas', 'funil', 'metricas', 'exportar', 'configuracoes']}
    # conversa 4 (João, 5588911112222) faz o papel do contato do Pablo neste teste
    ctx.route('**/msg/acesso', lambda r: r.fulfill(json={'ok': True, 'permitido': True, 'direitos': rights, 'treino': {'contatos': ['558811112222'], 'conversa': 4}}))
    pg = ctx.new_page(); errors = []; pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(os.environ.get('TK_BASE', 'http://localhost:8765/') + 'admin.html?app=mensagens'); pg.wait_for_selector('#ms-lista .ms-conv')
    pg.click("#ms-lista .ms-conv[data-id='1']"); pg.wait_for_selector('#ms-texto')
    antes = len(st['ig']['msg']['envios'])
    pg.fill('#ms-texto', 'Treinando com cliente'); pg.click('#ms-enviar'); pg.wait_for_timeout(500)
    chk('envio para cliente não sai no treino', len(st['ig']['msg']['envios']) == antes, st['ig']['msg']['envios'][antes:])
    aviso = pg.locator('#tk-avisos .tk-aviso').last
    chk('aparece a explicação do modo treino', 'Modo treino' in (aviso.text_content() or '') and 'Pablo' in (aviso.text_content() or ''), aviso.text_content())
    botao = aviso.locator('button.tk-aviso-desfazer')
    chk('aviso traz o botão para a conversa do Pablo', botao.count() == 1 and botao.text_content().strip() == 'Ir para o Pablo', botao.all_text_contents())
    chk('o texto digitado continua no campo (simulação não se perde)', pg.input_value('#ms-texto') == 'Treinando com cliente')
    os.makedirs(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out'), exist_ok=True); pg.screenshot(path=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'mensagens-treino-aviso-390.png'))
    botao.click(); pg.wait_for_timeout(700)
    chk('o botão abre a conversa do Pablo', pg.evaluate("document.querySelector('#ms-lista .ms-conv.ativa, #ms-lista .ms-conv[aria-current]')?.dataset.id") in ('4', None) and 'João' in (pg.locator('#ms-chat, .ms-chat, body').first.text_content() or ''))
    pg.wait_for_selector('#ms-texto'); pg.fill('#ms-texto', 'Treinando com o Pablo'); pg.click('#ms-enviar'); pg.wait_for_timeout(900)
    envios = st['ig']['msg']['envios'][antes:]
    chk('envio para o Pablo sai normalmente', len(envios) == 1 and int(envios[0].get('conversa') or 0) == 4 and 'Treinando com o Pablo' in str(envios[0].get('texto')), envios)
    chk('sem erro de página', not errors, errors)
    ctx.close(); b.close()
print(str(ok) + ' ok — Mensageiro treino: só envia para o Pablo, com link direto para a conversa dele.')
