"""Área "Equipe": dúvidas, entendimento explícito, grupos Gestão/Geral e conversa privada.
Servidor da Equipe SIMULADO aqui (estado em memória); login simulado. Nada sai da máquina."""
import json, os, sys
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright

BASE = os.environ.get('TK_BASE', 'http://127.0.0.1:8777/')
AQUI = os.path.dirname(os.path.abspath(__file__))
OK, BAD = [], []
def chk(n, c, e=''):
    (OK if c else BAD).append(n); print(('  ✔ ' if c else '  ✘ ') + n + ((' — ' + str(e)[:300]) if (e and not c) else ''), flush=True)

SESSION = "localStorage.setItem('tm_session', JSON.stringify({whatsapp:'88999990001',sessao:'tk3.x'}));"

def estado_novo(publica):
    return {'publica': publica, 'lidos': set(), 'assinados': set(), 'duvidas': [], 'duvida_ops': {}, 'tarefas': [{'id': 1, 'titulo': 'Conferir o caixa da manhã', 'detalhe': '', 'para': 'Todas', 'minha': True, 'prazo': '', 'repete': 'diaria', 'criador': 'Karla', 'feita': None, 'atrasada': False},
        {'id': 2, 'titulo': 'Fotografar a chegada da Rose', 'detalhe': '12 peças', 'para': 'Pablo', 'minha': True, 'prazo': '2026-11-26', 'repete': '', 'criador': 'Karla', 'feita': None, 'atrasada': True}], 'msgs': {'geral': [{'id': 1, 'minha': False, 'de': '88999990002', 'autor': 'Iara', 'texto': 'Bom dia, equipe!', 'em': '2026-11-27T12:00:00Z'}], 'gestao': []}, 'chamadas': [], 'coms': [
        {'id': 7, 'autor': 'Karla', 'titulo': 'Novo horário de sábado', 'texto': 'A loja abre às 8h.', 'importante': True, 'em': '2026-11-27T12:10:00Z', 'lidos': 1, 'total': 4},
        {'id': 6, 'autor': 'Pablo', 'titulo': 'Fotos dos vestidos novos', 'texto': 'Fotografar no manequim.', 'importante': False, 'em': '2026-11-26T15:00:00Z', 'lidos': 3, 'total': 4}]}

def duvida_fixture(ident=1, sigilo=False, minha=False, estado='nova'):
    return dict(id=ident, autor='88999990001' if minha else '88999990002', autor_nome='Pablo' if minha else 'Iara', texto='Como conferir o tamanho antes de entregar?', sigilo=sigilo, comunicado=None, estado=estado, sala='', gestor_nome='', resposta='', em='2026-11-27T14:00:00Z', minha=minha, podeConversar=False)

JPG_BYTES = bytes.fromhex('ffd8ffe000104a46494600010100000100010000ffd9')

def instalar(ctx, st):
    def rota(route):
        req = route.request; u = urlparse(req.url); p = u.path; q = parse_qs(u.query)
        corpo = json.loads(req.post_data or '{}') if req.method == 'POST' and p != '/equipe/anexo' else {}
        st['chamadas'].append((req.method, p, corpo))
        J = lambda d, s=200: route.fulfill(status=s, content_type='application/json', body=json.dumps(d))
        if p == '/equipe/inicio':
            coms = [dict(c, meu=(c['autor'] == 'Pablo'), podeEditar=st['publica'], editado=c.get('editado', ''), lido=(c['id'] in st['lidos']), confirmado=(c['id'] in st['assinados']), assinaturas=1 + int(c['id'] in st['assinados']), duvidaPendente=any(d['minha'] and d['comunicado'] == c['id'] and d['estado'] != 'resolvida' for d in st['duvidas'])) for c in st['coms']]
            salas = ([{'id': 'gestao', 'tipo': 'grupo', 'nome': 'Gestão', 'ultima': None, 'naoLidas': 0}] if st['publica'] else []) + [{'id': 'geral', 'tipo': 'grupo', 'nome': 'Geral (toda a equipe)', 'ultima': {'autor': 'Iara', 'texto': 'Bom dia, equipe!', 'em': '2026-11-27T12:00:00Z'}, 'naoLidas': 1}]
            return J({'ok': True, 'eu': {'whats': '88999990001', 'nome': 'Pablo', 'admin': st['publica'], 'publica': st['publica'], 'gestao': st['publica']}, 'comunicados': coms, 'salas': salas,
                      'pessoas': [{'whats': '88999990002', 'nome': 'Iara'}, {'whats': '88999990003', 'nome': 'Karla'}]})
        if p == '/equipe/tarefas': return J({'ok': True, 'tarefas': st['tarefas'], 'hoje': '2026-11-27'})
        if p == '/equipe/tarefa':
            st['tarefas'].insert(0, {'id': 3, 'titulo': corpo['titulo'], 'detalhe': corpo.get('detalhe', ''), 'para': 'Todas' if corpo['para'] == 'todos' else 'Iara', 'minha': corpo['para'] == 'todos', 'prazo': corpo.get('prazo', ''), 'repete': corpo.get('repete', ''), 'criador': 'Pablo', 'feita': None, 'atrasada': False}); return J({'ok': True, 'id': 3})
        if p == '/equipe/tarefa/feita':
            for t in st['tarefas']:
                if t['id'] == corpo['tarefa']:
                    if t.get('prova') and not corpo.get('desfazer') and not corpo.get('anexo'): return J({'ok': False, 'erro': 'Esta tarefa pede uma foto de prova.', 'pedeProva': True}, 400)
                    t['feita'] = None if corpo.get('desfazer') else {'por': 'Pablo', 'em': '2026-11-27T13:20:00Z', 'prova': bool(corpo.get('anexo')), 'dia': 'unica'}
            return J({'ok': True})
        if p == '/equipe/tarefa/apagar': st['tarefas'] = [t for t in st['tarefas'] if t['id'] != corpo['tarefa']]; return J({'ok': True})
        if p == '/equipe/comunicado/editar':
            if not st['publica']: return J({'ok': False, 'erro': 'Só quem publicou ou a gestão edita.'}, 403)
            c = next(c for c in st['coms'] if c['id'] == corpo['comunicado'])
            mudou = any(k in corpo and corpo[k] != c.get(k) for k in ('titulo', 'texto'))
            if mudou: st.setdefault('versoes', []).insert(0, {'titulo': c['titulo'], 'texto': c['texto'], 'trocado_em': '2026-11-29T11:00:00Z', 'trocado_por': 'Pablo'}); c['editado'] = '2026-11-29T11:00:00Z'
            for k in ('titulo', 'texto', 'importante'):
                if k in corpo: c[k] = corpo[k]
            if corpo.get('reconfirmar'): st['assinados'].discard(c['id'])
            return J({'ok': True, 'id': c['id'], 'reconfirmar': bool(corpo.get('reconfirmar'))})
        if p == '/equipe/comunicado/versoes': return J({'ok': True, 'versoes': st.get('versoes', [])})
        if p == '/equipe/comunicado/apagar': st['coms'] = [c for c in st['coms'] if c['id'] != corpo['comunicado']]; return J({'ok': True})
        if p == '/equipe/lido':
            if not corpo.get('entendimento') or any(d['minha'] and d['comunicado'] == corpo['comunicado'] and d['estado'] != 'resolvida' for d in st['duvidas']): return J({'ok': False, 'erro': 'Esclareça a dúvida antes de confirmar.'}, 409)
            st['lidos'].add(corpo['comunicado']); st['assinados'].add(corpo['comunicado']); return J({'ok': True})
        if p == '/equipe/comunicado':
            if not st['publica']: return J({'ok': False, 'erro': 'Só quem publica.'}, 403)
            st['coms'].insert(0, {'id': 8, 'autor': 'Pablo', 'titulo': corpo['titulo'], 'texto': corpo['texto'], 'importante': corpo['importante'], 'em': '2026-11-27T13:00:00Z', 'lidos': 0, 'total': 4}); st['lidos'].add(8); return J({'ok': True, 'id': 8})
        if p == '/equipe/leituras': return J({'ok': True, 'leram': [{'nome': 'Iara'}], 'confirmaram': [{'nome': 'Iara', 'em': '2026-11-27T14:00:00Z', 'declaracao': 'Entendi e não tenho dúvidas'}], 'duvidas': [], 'faltam': [{'nome': 'Karla'}, {'nome': 'Lara'}]})
        if p == '/equipe/duvidas':
            if st.get('negar_duvidas'): return J({'ok': False, 'erro': 'Você não tem acesso à Equipe.'}, 403)
            if st.get('falhar_lista'): return J({'ok': False, 'erro': 'Não consegui carregar as dúvidas.'}, 503)
            return J({'ok': True, 'duvidas': [d for d in st['duvidas'] if not d['sigilo'] or d['minha'] or st['publica']]})
        if p == '/equipe/duvida':
            op = corpo.get('opId')
            if op not in st['duvida_ops']:
                ident = max([d['id'] for d in st['duvidas']] + [0]) + 1
                st['duvida_ops'][op] = ident
                st['duvidas'].append(dict(id=ident, autor='88999990001', autor_nome='Pablo', texto=corpo['texto'], sigilo=corpo['sigilo'], comunicado=corpo.get('comunicado'), estado='nova', sala='', gestor_nome='', resposta='', em='2026-11-27T14:00:00Z', minha=True, podeConversar=False))
                st['assinados'].discard(corpo.get('comunicado'))
            if st.pop('falhar_envio', False): return route.abort('failed')
            return J({'ok': True, 'id': st['duvida_ops'][op]})
        if p.startswith('/equipe/duvida/'):
            d = next(d for d in st['duvidas'] if d['id'] == corpo['duvida'])
            if p.endswith('/editar'):
                if d['estado'] != 'nova': return J({'ok': False, 'erro': 'A gestão já está tratando desta dúvida.'}, 409)
                d.update(texto=corpo['texto'], sigilo=corpo.get('sigilo', d['sigilo'])); return J({'ok': True, 'id': d['id']})
            if p.endswith('/excluir'):
                st['duvidas'] = [x for x in st['duvidas'] if x['id'] != d['id']]; return J({'ok': True, 'id': d['id']})
            if p.endswith('/encaminhar'):
                if corpo['canal'] == 'geral' and d['sigilo']: return J({'ok': False, 'erro': 'Dúvida sigilosa só no privado.'}, 403)
                d.update(estado='em_conversa', sala='geral' if corpo['canal'] == 'geral' else 'p:88999990001:88999990002', gestor_nome='Karla', podeConversar=True)
                convs = d.setdefault('conversas', []); tipo = 'geral' if d['sala'] == 'geral' else 'privado'
                ja = next((c for c in convs if c['tipo'] == tipo and c.get('gestorEu', tipo == 'geral')), None)
                if ja: d['msg'] = ja['msg']
                else:
                    l = st['msgs'].setdefault(d['sala'], []); mid = 500 + d['id'] + 10 * len(convs)
                    l.append({'id': mid, 'minha': True, 'autor': 'Pablo', 'texto': 'Vamos esclarecer esta dúvida aqui.', 'em': '2026-11-29T11:00:00Z', 'cita': {'id': 0, 'autor': d['autor_nome'], 'texto': d['texto'], 'anexo': '', 'de': 'Dúvida'}}); d['msg'] = mid
                    convs.append({'tipo': tipo, 'nome': 'Geral' if tipo == 'geral' else 'Pablo', 'gestorEu': True, 'minha': True, 'sala': d['sala'], 'msg': mid})
            elif p.endswith('/responder'): d.update(estado='respondida', resposta=corpo['resposta'])
            elif p.endswith('/entendi'): d['estado'] = 'resolvida'
            elif p.endswith('/reabrir'): d.update(estado='nova', sala='', podeConversar=False, conversas=[])
            return J({'ok': True, 'id': d['id'], 'estado': d['estado'], 'sala': d['sala'], 'msg': d.get('msg', 0)})
        if p == '/equipe/lembrar': return J({'ok': True, 'faltam': 2, 'avisados': 2})
        if p == '/equipe/config': return J({'ok': True})
        if p == '/equipe/sala':
            sala = q.get('id', [None])[0] or ('p:88999990001:' + q['com'][0]); depois = int(q.get('depois', ['0'])[0])
            if st.get('repetir_sala'): depois = 0   # simula a corrida: envio e atualização automática buscando as mesmas novidades
            return J({'ok': True, 'sala': sala, 'mensagens': [m for m in st['msgs'].setdefault(sala, []) if m['id'] > depois]})
        if p == '/equipe/mensagem':
            sala = corpo.get('sala') or ('p:88999990001:' + corpo['com']); l = st['msgs'].setdefault(sala, [])
            orig = next((m for ms in st['msgs'].values() for m in ms if m['id'] in (corpo.get('cita'), corpo.get('encaminhar'))), None)
            novo = {'id': 100 + len(l), 'minha': True, 'autor': 'Pablo', 'texto': corpo.get('texto', ''), 'em': '2026-11-27T13:05:00Z', 'anexo': ('vídeo' if str(corpo.get('anexo', '')).endswith('.mp4') else 'imagem') if corpo.get('anexo') else ''}
            if corpo.get('cita') and orig: novo['cita'] = {'id': orig['id'], 'autor': orig['autor'], 'texto': orig['texto'], 'anexo': '', 'de': '' if corpo.get('sala') else 'Geral'}
            if corpo.get('encaminhar') and orig: novo.update({'texto': orig['texto'], 'encaminhada': True})
            l.append(novo); return J({'ok': True, 'sala': sala, 'id': novo['id']})
        if p == '/equipe/anexo': st['uploads'] = st.get('uploads', 0) + 1; tp = q.get('tipo', [''])[0]; return J({'ok': True, 'anexo': 'eq/202611/' + 'a' * 24 + ('.mp4' if tp == 'vídeo' else '.jpg'), 'tipo': tp})
        if p == '/equipe/midia': st['midias'] = st.get('midias', []) + [u.query]; return route.fulfill(status=200, content_type='image/jpeg', body=JPG_BYTES)
        return J({'ok': False, 'erro': 'rota'}, 404)
    ctx.route('**/equipe/**', rota)
    ctx.route('**/script.google.com/**', lambda r: r.fulfill(status=200, content_type='application/json', body='{"ok":false}'))

with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox'])
    os.makedirs(os.path.join(AQUI, 'saida'), exist_ok=True)
    for w, h in ((390, 844), (412, 915), (1440, 900)):
        print('== %d px ==' % w)
        ctx = b.new_context(viewport={'width': w, 'height': h}, service_workers='block', timezone_id='America/Fortaleza')
        ctx.add_init_script(SESSION); st = estado_novo(True); instalar(ctx, st)
        pg = ctx.new_page(); erros = []; pg.on('pageerror', lambda e: erros.append(str(e)))
        pg.goto(BASE + 'equipe.html?aberto=1'); pg.wait_for_selector('[data-comunicado="7"]')
        pg.wait_for_function("document.querySelector('#eq-aba-tarefas') && document.querySelector('#eq-aba-tarefas').textContent.includes('·')")
        chk(f'{w}: abas Comunicados, Conversas e Tarefas (padrão tk-abas), com contagem', pg.locator('.tk-abas [role=tab]').count() == 3 and 'Comunicados · 1' in pg.inner_text('#eq-aba-comunicados') and 'Conversas · 1' in pg.inner_text('#eq-aba-conversas') and 'Tarefas · 2' in pg.inner_text('#eq-aba-tarefas'), pg.inner_text('.tk-abas'))
        primeiro = pg.locator('article.card').first
        chk(f'{w}: comunicado importante vem primeiro, com confirmação explícita', '📌 Novo horário de sábado' in primeiro.inner_text() and primeiro.locator('button.tk-btn-prim', has_text='Entendi e não tenho dúvidas').count() == 1)
        primeiro.locator('button', has_text='Entendi e não tenho dúvidas').click(); pg.wait_for_selector('[data-comunicado="7"] .lido')
        chk(f'{w}: entendimento explícito enviado e exibido', ('POST', '/equipe/lido', {'comunicado': 7, 'entendimento': True}) in st['chamadas'] and 'Você confirmou que entendeu' in pg.inner_text('[data-comunicado="7"]'))
        chk(f'{w}: gestão vê contagem de entendimento, sem confundir leitura', 'Entendimento confirmado por 2 de 3' in pg.inner_text('[data-comunicado="7"]'), pg.inner_text('[data-comunicado="7"]'))
        seis = pg.locator('[data-comunicado="6"]')
        chk(f'{w}: quem publicou não vê "Entendi" nem "Tenho uma dúvida" no próprio comunicado', seis.locator('button', has_text='Entendi e não tenho dúvidas').count() == 0 and seis.locator('summary', has_text='Tenho uma dúvida').count() == 0 and 'Você ·' in seis.inner_text())
        pg.click('[data-comunicado="7"] .eq-mais'); pg.wait_for_selector('.eq-menu')
        itens = pg.locator('.eq-menu [role=menuitem]').all_inner_texts()
        if w == 390: pg.screenshot(path=os.path.join(AQUI, 'saida', 'equipe_menu_390.png'))
        chk(f'{w}: menu ⋮ com Editar, Fixar, Quem confirmou, Lembrar, Copiar e Excluir', all(any(x in i for i in itens) for x in ('Editar', 'topo', 'Quem confirmou', 'Lembrar quem falta', 'Copiar texto', 'Excluir')), itens)
        pg.keyboard.press('Escape'); chk(f'{w}: Escape fecha o menu', pg.locator('.eq-menu').count() == 0)
        pg.click('[data-comunicado="7"] .eq-mais'); pg.locator('.eq-menu [role=menuitem]', has_text='Quem confirmou').click(); pg.wait_for_function("document.querySelector('[data-comunicado=\"7\"]').textContent.includes('Faltam')")
        chk(f'{w}: quem confirmou mostra pessoa, data e quem falta', 'Faltam (2): Karla, Lara' in pg.inner_text('[data-comunicado="7"]') and 'Iara' in pg.inner_text('[data-comunicado="7"] .eq-quem'))
        # editar com histórico e nova confirmação
        pg.click('[data-comunicado="6"] .eq-mais'); pg.locator('.eq-menu [role=menuitem]', has_text='Editar').click(); pg.wait_for_selector('form[data-eq-form="editar-6"]')
        fe = pg.locator('form[data-eq-form="editar-6"]')
        if w == 390: fe.scroll_into_view_if_needed(); pg.screenshot(path=os.path.join(AQUI, 'saida', 'equipe_editar_390.png'))
        chk(f'{w}: editar abre no cartão com o texto atual', fe.locator('input[name=titulo]').input_value() == 'Fotos dos vestidos novos' and fe.locator('textarea[name=texto]').input_value() == 'Fotografar no manequim.')
        fe.locator('textarea[name=texto]').fill('Fotografar no manequim, com luz natural.'); fe.locator('input[name=reconfirmar]').check()
        fe.locator('button', has_text='Salvar alterações').click(); pg.wait_for_selector('[data-comunicado="6"] .eq-editado')
        chk(f'{w}: salvar edição manda o texto e o pedido de nova confirmação', any(c[1] == '/equipe/comunicado/editar' and c[2].get('reconfirmar') is True and 'luz natural' in c[2].get('texto', '') for c in st['chamadas']) and 'luz natural' in pg.inner_text('[data-comunicado="6"]'))
        pg.click('[data-comunicado="6"] .eq-editado'); pg.wait_for_function("document.querySelector('[data-comunicado=\"6\"]').textContent.includes('Versões anteriores')")
        chk(f'{w}: "editado" mostra a versão anterior', 'Fotografar no manequim.' in pg.inner_text('[data-comunicado="6"] .eq-quem'))
        pg.click('[data-comunicado="6"] .eq-mais'); pg.locator('.eq-menu [role=menuitem]', has_text='Fixar no topo').click(); pg.wait_for_function("document.querySelector('[data-comunicado=\"6\"] h3').textContent.includes('📌')")
        chk(f'{w}: fixar no topo pelo menu', any(c[1] == '/equipe/comunicado/editar' and c[2].get('importante') is True and 'texto' not in c[2] for c in st['chamadas']))
        pg.locator('[data-eq-details="comunicado"] > summary').click()
        pg.fill('input[name=titulo]', 'Reunião amanhã'); pg.fill('textarea[name=texto]', 'Às 8h, antes de abrir.'); pg.check('input[name=importante]')
        pg.locator('button', has_text='Publicar para a equipe').click(); pg.wait_for_selector('[data-comunicado="8"]')
        chk(f'{w}: publicar comunicado importante', any(c[1] == '/equipe/comunicado' and c[2]['importante'] is True and c[2]['titulo'] == 'Reunião amanhã' for c in st['chamadas']))
        chk(f'{w}: a tela não tem mais a lista "Quem publica" (vem das permissões)', pg.locator('summary', has_text='Quem publica').count() == 0)
        pg.on('dialog', lambda d: d.accept())
        pg.click('[data-comunicado="6"] .eq-mais'); pg.locator('.eq-menu [role=menuitem]', has_text='Excluir').click(); pg.wait_for_selector('[data-comunicado="6"]', state='detached')
        chk(f'{w}: gestão apaga comunicado (com confirmação)', any(c[1] == '/equipe/comunicado/apagar' for c in st['chamadas']))
        pg.click('#eq-aba-tarefas'); pg.wait_for_selector('[data-tarefa="2"]')
        chk(f'{w}: Tarefas: a atrasada vem primeiro, com prazo e "atrasada"', pg.locator('article.tarefa').first.get_attribute('data-tarefa') == '2' and 'atrasada' in pg.inner_text('[data-tarefa="2"]') and 'prazo 26/11/2026' in pg.inner_text('[data-tarefa="2"]'))
        pg.locator('[data-tarefa="1"] input[type=checkbox]').check(); pg.wait_for_function("document.querySelector('[data-tarefa=\"1\"]').textContent.includes('feita por')")
        chk(f'{w}: marcar tarefa como feita mostra quem fez', 'feita por Pablo' in pg.inner_text('[data-tarefa="1"]'))
        pg.locator('summary', has_text='Nova tarefa').click(); pg.fill('input[name=titulo]', 'Arrumar a vitrine'); pg.select_option('select[name=repete]', 'semanal')
        pg.locator('button', has_text='Criar tarefa').click(); pg.wait_for_selector('[data-tarefa="3"]')
        chk(f'{w}: gestão cria tarefa semanal para todas', any(c[1] == '/equipe/tarefa' and c[2]['repete'] == 'semanal' and c[2]['para'] == 'todos' for c in st['chamadas']))
        if w == 390: pg.screenshot(path=os.path.join(AQUI, 'saida', 'equipe_tarefas_390.png'), full_page=True)
        pg.click('#eq-aba-comunicados'); pg.wait_for_selector('[data-comunicado="7"]')
        if w == 390: pg.screenshot(path=os.path.join(AQUI, 'saida', 'equipe_comunicados_390.png'), full_page=True) if os.makedirs(os.path.join(AQUI, 'saida'), exist_ok=True) is None else None
        pg.click('#eq-aba-conversas'); pg.wait_for_selector('.sala[data-sala=geral]')
        chk(f'{w}: Conversas: grupos Gestão e Geral em destaque, com não lidas', pg.locator('.sala[data-sala=gestao]').count() == 1 and '1' in pg.inner_text('.sala[data-sala=geral] .tk-selo'))
        pg.click('.sala[data-sala=geral]'); pg.wait_for_selector('.bal')
        chk(f'{w}: abrir o Geral mostra as mensagens com o nome de quem escreveu', 'Iara' in pg.inner_text('.bal') and 'Bom dia, equipe!' in pg.inner_text('.bal'))
        st['repetir_sala'] = True; pg.wait_for_timeout(3000)
        chk(f'{w}: mensagem que chega duas vezes aparece uma vez só (relato do Pablo, 29/11)', pg.locator('.bal[data-msg="1"]').count() == 1, pg.locator('.bal[data-msg="1"]').count())
        st['repetir_sala'] = False
        pg.fill('.escrever textarea', 'Bom dia! Hoje chega mercadoria.'); pg.click('.escrever button[type=submit]'); pg.wait_for_selector('.bal.minha')
        chk(f'{w}: enviar mensagem no grupo', any(c[1] == '/equipe/mensagem' and c[2].get('sala') == 'geral' for c in st['chamadas']) and 'Hoje chega mercadoria' in pg.inner_text('.bal.minha'))
        # responder, encaminhar e responder em privado (pedido do Pablo, 28/11)
        pg.click('.bal[data-msg="1"]'); pg.locator('.eq-acoes button', has_text='Responder').first.click()
        chk(f'{w}: Responder mostra a mensagem original acima da caixa', 'Bom dia, equipe!' in pg.inner_text('.eq-resp'))
        pg.fill('.escrever textarea', 'Bom dia, Iara!'); pg.click('.escrever button[type=submit]'); pg.wait_for_function("[...document.querySelectorAll('.bal.minha:not(.pendente)')].some(b=>b.querySelector('.eq-cita'))")
        chk(f'{w}: a resposta sai com a mensagem original citada', any(c[1] == '/equipe/mensagem' and c[2].get('cita') == 1 and c[2].get('sala') == 'geral' for c in st['chamadas']) and 'Bom dia, equipe!' in pg.inner_text('.bal.minha .eq-cita'))
        pg.click('.bal[data-msg="1"]'); pg.locator('.eq-acoes button', has_text='Encaminhar').click(); pg.locator('.eq-encaminhar button', has_text='Gestão').click(); pg.wait_for_selector('.eq-encaminhar', state='detached')
        chk(f'{w}: Encaminhar envia a mensagem para outro grupo', any(c[1] == '/equipe/mensagem' and c[2].get('encaminhar') == 1 and c[2].get('sala') == 'gestao' for c in st['chamadas']))
        pg.click('.bal[data-msg="1"]'); pg.locator('.eq-acoes button', has_text='Responder em privado').click(); pg.wait_for_selector('.topo-sala h2:has-text("Iara")')
        chk(f'{w}: Responder em privado abre a conversa com a Iara já com a mensagem do grupo', 'Bom dia, equipe!' in pg.inner_text('.eq-resp'))
        pg.fill('.escrever textarea', 'Te explico aqui.'); pg.click('.escrever button[type=submit]'); pg.wait_for_function("[...document.querySelectorAll('.bal.minha:not(.pendente)')].some(b=>b.querySelector('.eq-cita'))")
        chk(f'{w}: a resposta fica no privado mostrando a mensagem original', any(c[1] == '/equipe/mensagem' and c[2].get('cita') == 1 and c[2].get('com') == '88999990002' for c in st['chamadas']) and 'Geral' in pg.inner_text('.bal.minha .eq-cita'))
        with pg.expect_file_chooser() as fc: pg.click('.escrever button[aria-label="Enviar vídeo"]')
        fc.value.set_files({'name': 'vitrine.mp4', 'mimeType': 'video/mp4', 'buffer': bytes.fromhex('00000018667479706d703432')})
        pg.wait_for_selector('.bal.minha .eq-midia video', state='attached')
        chk(f'{w}: vídeo enviado aparece com player', any(c[1] == '/equipe/mensagem' and '.mp4' in c[2].get('anexo', '') for c in st['chamadas']))
        if w == 390: pg.screenshot(path=os.path.join(AQUI, 'saida', 'equipe_responder_390.png'))
        pg.go_back(); pg.wait_for_selector('.sala[data-sala=geral]'); pg.click('.sala[data-sala=geral]'); pg.wait_for_selector('.bal')
        if w == 390: pg.screenshot(path=os.path.join(AQUI, 'saida', 'equipe_grupo_390.png'))
        pg.go_back(); pg.wait_for_selector('.sala[data-sala=geral]')
        chk(f'{w}: Voltar do celular sai da conversa e volta para a lista', pg.locator('.escrever').count() == 0)
        pg.locator('summary', has_text='Conversa privada').click(); pg.locator('details button', has_text='Iara').click(); pg.wait_for_selector('.escrever')
        pg.fill('.escrever textarea', 'me ajuda na vitrine?'); pg.click('.escrever button[type=submit]'); pg.wait_for_selector('.bal.minha')
        chk(f'{w}: conversa privada com uma colega', any(c[1] == '/equipe/mensagem' and c[2].get('com') == '88999990002' for c in st['chamadas']))
        # fases 5 e 6: foto na conversa (vai pela parte privada) e tarefa com foto de prova
        with pg.expect_file_chooser() as fc: pg.click('.escrever button[aria-label="Enviar foto"]')
        fc.value.set_files({'name': 'vitrine.jpg', 'mimeType': 'image/jpeg', 'buffer': JPG_BYTES})
        pg.wait_for_selector('.bal.minha .eq-midia img')
        chk(f'{w}: foto enviada na conversa aparece no balão (carregada com a sessão, não por link público)', any(c[1] == '/equipe/mensagem' and c[2].get('anexo', '').startswith('eq/') for c in st['chamadas']) and any(m.startswith('msg=') for m in st.get('midias', [])))
        if w == 390: pg.screenshot(path=os.path.join(AQUI, 'saida', 'equipe_foto_390.png'))
        pg.go_back(); pg.wait_for_selector('.sala[data-sala=geral]')
        st['tarefas'].insert(0, {'id': 9, 'titulo': 'Foto da vitrine pronta', 'detalhe': '', 'para': 'Pablo', 'minha': True, 'prazo': '', 'repete': '', 'criador': 'Karla', 'feita': None, 'atrasada': False, 'prova': True})
        pg.click('#eq-aba-tarefas'); pg.evaluate('window.TKEquipe && TKEquipe.recarregar && TKEquipe.recarregar()'); pg.wait_for_selector('[data-tarefa="9"]', timeout=25000)
        chk(f'{w}: tarefa avisa que pede foto de prova', 'pede foto de prova' in pg.inner_text('[data-tarefa="9"]'))
        with pg.expect_file_chooser() as fc: pg.locator('[data-tarefa="9"] input[type=checkbox]').check()
        fc.value.set_files({'name': 'prova.jpg', 'mimeType': 'image/jpeg', 'buffer': JPG_BYTES})
        pg.wait_for_function("document.querySelector('[data-tarefa=\"9\"]').textContent.includes('feita por')", timeout=15000)
        chk(f'{w}: concluir tarefa com prova envia a foto junto', any(c[1] == '/equipe/tarefa/feita' and c[2].get('tarefa') == 9 and c[2].get('anexo', '').startswith('eq/') for c in st['chamadas']))
        pg.locator('[data-tarefa="9"] button', has_text='Ver foto de prova').click(); pg.wait_for_selector('[data-tarefa="9"] .eq-midia img')
        chk(f'{w}: "Ver foto de prova" mostra a foto', any(m.startswith('tarefa=9') for m in st.get('midias', [])))
        pg.click('#eq-aba-conversas'); pg.wait_for_selector('.sala[data-sala=geral]')
        alvos = pg.evaluate("[...document.querySelectorAll('button, summary, textarea')].filter(e=>e.offsetParent).map(e=>e.getBoundingClientRect()).filter(r=>r.height<44||r.width<44).length")
        chk(f'{w}: toques de pelo menos 44 px', alvos == 0, alvos)
        chk(f'{w}: sem rolagem horizontal', pg.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'))
        chk(f'{w}: sem erro de JavaScript', not erros, erros)
        ctx.close()
    print('== Funcionária (não publica) ==')
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block'); ctx.add_init_script(SESSION); st = estado_novo(False); instalar(ctx, st)
    pg = ctx.new_page(); pg.goto(BASE + 'equipe.html?aberto=1'); pg.wait_for_selector('[data-comunicado="7"]')
    chk('funcionária não vê "Novo comunicado", menu ⋮, "Quem confirmou" nem "Excluir"', pg.locator('[data-eq-details="comunicado"]').count() == 0 and pg.locator('.eq-mais').count() == 0 and pg.locator('button', has_text='Quem confirmou').count() == 0 and pg.locator('button', has_text='Excluir').count() == 0)
    pg.click('#eq-aba-tarefas'); pg.wait_for_selector('[data-tarefa="1"]')
    chk('funcionária não vê "Nova tarefa" nem "Excluir" nas tarefas', pg.locator('summary', has_text='Nova tarefa').count() == 0 and pg.locator('button', has_text='Excluir').count() == 0)
    pg.click('#eq-aba-conversas'); pg.wait_for_selector('.sala[data-sala=geral]')
    chk('funcionária vê o Geral e não vê a Gestão', pg.locator('.sala[data-sala=gestao]').count() == 0)
    ctx.close()
    print('== Dúvidas: jornada, sigilo, rascunho e assinatura ==')
    for w, h in ((390, 844), (412, 915), (1440, 900)):
        ctx = b.new_context(viewport={'width': w, 'height': h}, service_workers='block', timezone_id='America/Fortaleza')
        ctx.add_init_script(SESSION); st = estado_novo(False); st['lidos'].add(7); instalar(ctx, st)
        pg = ctx.new_page(); erros = []; pg.on('pageerror', lambda e: erros.append(str(e)))
        pg.goto(BASE + 'equipe.html?aberto=1'); pg.wait_for_selector('[data-comunicado="7"]'); pg.wait_for_selector('.eq-duvidas')
        chk(f'{w}: leitura antiga não vira assinatura', 'Leitura anterior registrada' in pg.inner_text('[data-comunicado="7"]') and pg.locator('[data-comunicado="7"] button', has_text='Entendi e não tenho dúvidas').count() == 1)
        pg.locator('[data-comunicado="7"] summary', has_text='Tenho uma dúvida').click()
        f = pg.locator('form[data-eq-form="duvida-7"]'); f.locator('textarea').fill('Não entendi como conferir o tamanho.')
        f.locator('input[name=sigilo]').check()
        st['coms'][0]['texto'] = 'Confira a etiqueta antes de entregar.'
        pg.evaluate('TKEquipe.recarregar()')
        chk(f'{w}: atualização mantém pergunta, sigilo e formulário aberto', f.locator('textarea').input_value() == 'Não entendi como conferir o tamanho.' and f.locator('input[name=sigilo]').is_checked() and f.is_visible())
        pg.click('#eq-aba-conversas'); pg.click('#eq-aba-comunicados')
        chk(f'{w}: trocar aba mantém rascunho em memória', f.locator('textarea').input_value() == 'Não entendi como conferir o tamanho.' and f.is_visible())
        st['falhar_envio'] = True
        f.locator('button', has_text='Enviar dúvida').click(); pg.wait_for_function("!document.querySelector('form[data-eq-form=\"duvida-7\"] button').disabled")
        chk(f'{w}: erro de envio preserva texto para tentar de novo', f.locator('textarea').input_value() == 'Não entendi como conferir o tamanho.')
        f.locator('button', has_text='Enviar dúvida').click(); pg.wait_for_selector('[data-duvida="1"]')
        envios = [c[2] for c in st['chamadas'] if c[1] == '/equipe/duvida']
        chk(f'{w}: retry usa mesma operação, sem duplicar dúvida', len(envios) == 2 and envios[0]['opId'] == envios[1]['opId'] and len(st['duvidas']) == 1)
        chk(f'{w}: sigilo visível à autora e entendimento bloqueado enquanto há dúvida', 'Sigilo' in pg.inner_text('[data-duvida="1"]') and pg.locator('[data-comunicado="7"] button', has_text='Entendi e não tenho dúvidas').count() == 0)
        chk(f'{w}: texto e rascunho sigiloso não vão ao armazenamento persistente', 'Não entendi como conferir' not in pg.evaluate('JSON.stringify(localStorage)'))
        pg.click('[data-duvida="1"] .eq-mais'); pg.wait_for_selector('.eq-menu')
        itens = pg.locator('.eq-menu [role=menuitem]').all_inner_texts()
        chk(f'{w}: ⋮ da própria dúvida: Editar, Copiar e Excluir (sem ações da gestão)', any('Editar' in i for i in itens) and any('Copiar' in i for i in itens) and any('Excluir' in i for i in itens) and not any('Resolver' in i for i in itens), itens)
        if w == 390: pg.screenshot(path=os.path.join(AQUI, 'saida', 'equipe_duvida_menu_390.png'))
        pg.locator('.eq-menu [role=menuitem]', has_text='Editar').click(); fd = pg.locator('form[data-eq-form="editar-duvida-1"]'); fd.wait_for()
        fd.locator('textarea').fill('Não entendi como conferir o tamanho na etiqueta.'); fd.locator('button', has_text='Salvar').click(); pg.wait_for_function("document.querySelector('[data-duvida=\"1\"]') && document.querySelector('[data-duvida=\"1\"]').textContent.includes('na etiqueta') && !document.querySelector('[data-duvida=\"1\"] form.eq-edit')")
        chk(f'{w}: editar a dúvida manda o texto novo e mantém o sigilo', any(c[1] == '/equipe/duvida/editar' and c[2]['texto'] == 'Não entendi como conferir o tamanho na etiqueta.' and c[2]['sigilo'] is True for c in st['chamadas']) and 'na etiqueta' in pg.inner_text('[data-duvida="1"]'), ([c[2] for c in st['chamadas'] if c[1] == '/equipe/duvida/editar'], pg.inner_text('[data-duvida="1"]')))
        st['duvidas'][0].update(estado='em_conversa', sala='p:88999990001:88999990002', gestor_nome='Karla', podeConversar=True)
        pg.evaluate('TKEquipe.recarregar()'); pg.locator('[data-duvida="1"] button', has_text='Conversa com Karla').click(); pg.wait_for_selector('.escrever')
        chk(f'{w}: encaminhamento abre conversa com contexto e foco para responder', 'Não entendi como conferir' in pg.inner_text('main') and pg.locator('.escrever textarea').evaluate('(e)=>e===document.activeElement'))
        pg.go_back(); pg.wait_for_selector('[data-duvida="1"]')
        chk(f'{w}: Voltar da conversa retorna à dúvida', pg.locator('.eq-duvidas').count() == 1)
        st['duvidas'][0].update(estado='respondida', resposta='Veja o tamanho na etiqueta e confira com o pedido.')
        pg.evaluate('TKEquipe.recarregar()'); pg.locator('[data-duvida="1"] button', has_text='Ainda tenho dúvida').click()
        pg.wait_for_function("document.querySelector('[data-duvida=\"1\"]').textContent.includes('Aguardando a gestão')")
        chk(f'{w}: pessoa pode dizer que ainda não entendeu', st['duvidas'][0]['estado'] == 'nova' and 7 not in st['assinados'])
        st['duvidas'][0]['estado'] = 'respondida'; pg.evaluate('TKEquipe.recarregar()')
        pg.locator('[data-duvida="1"] button', has_text='Agora entendi').click()
        pg.wait_for_function("document.querySelector('[data-duvida=\"1\"]').textContent.includes('Entendimento confirmado')")
        chk(f'{w}: resolver dúvida não assina comunicado automaticamente', st['duvidas'][0]['estado'] == 'resolvida' and 7 not in st['assinados'])
        pg.locator('[data-comunicado="7"] button', has_text='Entendi e não tenho dúvidas').click(); pg.wait_for_selector('[data-comunicado="7"] .lido')
        chk(f'{w}: pessoa confirma comunicado depois de esclarecer', 7 in st['assinados'])
        chk(f'{w}: jornada de dúvidas sem erro de JavaScript', not erros, erros)
        ctx.close()

        ctx = b.new_context(viewport={'width': w, 'height': h}, service_workers='block', timezone_id='America/Fortaleza')
        ctx.add_init_script(SESSION); st = estado_novo(True)
        st['duvidas'] = [duvida_fixture(1, True), duvida_fixture(2, False)]; instalar(ctx, st)
        pg = ctx.new_page(); pg.goto(BASE + 'equipe.html?aberto=1'); pg.wait_for_selector('[data-duvida="1"]')
        chk(f'{w}: dúvida sigilosa oferece apenas privado à gestão', pg.locator('[data-duvida="1"] button', has_text='Resolver no privado').count() == 1 and pg.locator('[data-duvida="1"] button', has_text='Resolver no Geral').count() == 0)
        pg.locator('[data-duvida="1"] button', has_text='Resolver no privado').click(); pg.wait_for_selector('.bal.destaque')
        chk(f'{w}: "Resolver no privado" abre a conversa com a dúvida citada e destacada', 'Como conferir o tamanho' in pg.inner_text('.bal.destaque .eq-cita') and pg.locator('.escrever textarea').count() == 1)
        pg.go_back(); pg.wait_for_selector('[data-duvida="1"] summary')
        # outra pessoa da gestão (Karla) também abriu o próprio privado: a tela diz quem está conversando, sem "a gestão está…"
        st['duvidas'][0]['conversas'].append({'tipo': 'privado', 'nome': 'Karla', 'gestorEu': False, 'minha': False, 'sala': '', 'msg': 0}); pg.evaluate('TKEquipe.recarregar()'); pg.wait_for_timeout(400)
        t1 = pg.inner_text('[data-duvida="1"]')
        chk(f'{w}: sigilo mostra quem está conversando no privado (você e Karla), cada um no seu', 'Conversando no privado (você e Karla)' in t1 and 'A gestão está conversando' not in t1 and pg.locator('[data-duvida="1"] button', has_text='Abrir meu privado').count() == 1 and pg.locator('[data-duvida="1"] button', has_text='Resolver no privado').count() == 0, t1)
        pg.locator('[data-duvida="1"] summary', has_text='Registrar orientação').click()
        pg.locator('[data-duvida="1"] textarea').fill('Orientação privada sem publicar para colegas.')
        pg.locator('[data-duvida="1"] button', has_text='Enviar orientação').click()
        pg.wait_for_function("document.querySelector('[data-duvida=\"1\"]').textContent.includes('Aguardando confirmar entendimento')")
        chk(f'{w}: gestão orienta mas não confirma pela funcionária', pg.locator('[data-duvida="1"] button', has_text='Agora entendi').count() == 0 and st['duvidas'][0]['estado'] == 'respondida')
        pg.locator('[data-duvida="2"] button', has_text='Resolver no Geral').click(); pg.wait_for_selector('.bal.destaque')
        if w == 390: pg.screenshot(path=os.path.join(AQUI, 'saida', 'equipe_duvida_geral_390.png'))
        chk(f'{w}: "Resolver no Geral" leva a dúvida para o Geral, pronta para debater', 'Geral' in pg.inner_text('.topo-sala') and 'Como conferir o tamanho' in pg.inner_text('.bal.destaque') and pg.locator('main details summary', has_text='Dúvida de').count() == 1)
        pg.go_back(); pg.wait_for_selector('[data-duvida="2"] summary')
        chk(f'{w}: depois de levada ao Geral: "Abrir no Geral" (volta à citação) e ainda dá para resolver no privado', pg.locator('[data-duvida="2"] button', has_text='Resolver no Geral').count() == 0 and pg.locator('[data-duvida="2"] button', has_text='Abrir no Geral').count() == 1 and pg.locator('[data-duvida="2"] button', has_text='Resolver no privado').count() == 1 and 'Conversando no Geral' in pg.inner_text('[data-duvida="2"]'))
        pg.locator('[data-duvida="2"] summary').click()
        chk(f'{w}: resumo público alerta para não copiar conversa privada', 'Toda a equipe verá esta orientação' in pg.inner_text('[data-duvida="2"]'))
        pg.click('[data-duvida="2"] .eq-mais'); pg.wait_for_selector('.eq-menu')
        itens = pg.locator('.eq-menu [role=menuitem]').all_inner_texts()
        chk(f'{w}: ⋮ da dúvida para a gestão: abrir conversa, resolver no privado, registrar orientação, copiar e excluir', any('Abrir no Geral' in i for i in itens) and any('Resolver no privado' in i for i in itens) and any('Registrar orientação' in i for i in itens) and any('Excluir' in i for i in itens) and not any('Editar' in i for i in itens), itens)
        pg.keyboard.press('Escape')
        st['duvidas'].append(duvida_fixture(9, False)); pg.evaluate('TKEquipe.recarregar()'); pg.wait_for_selector('[data-duvida="9"]')
        pg.once('dialog', lambda d: d.accept()); pg.click('[data-duvida="9"] .eq-mais'); pg.locator('.eq-menu [role=menuitem]', has_text='Excluir').click(); pg.wait_for_selector('[data-duvida="9"]', state='detached')
        chk(f'{w}: gestão exclui dúvida pelo ⋮ (com confirmação)', any(c[1] == '/equipe/duvida/excluir' and c[2]['duvida'] == 9 for c in st['chamadas']))
        st['duvidas'][0]['estado'] = 'resolvida'; pg.evaluate('TKEquipe.recarregar()')
        pg.locator('[data-duvida="1"] button', has_text='Preparar comunicado').click()
        fc = pg.locator('form[data-eq-form="comunicado"]')
        chk(f'{w}: comunicado derivado de sigilo começa vazio e pede cuidado', fc.locator('textarea').input_value() == '' and 'sem nomes nem detalhes' in fc.inner_text())
        fc.locator('input[name=titulo]').fill('Como conferir o tamanho')
        fc.locator('textarea').fill('Confira a etiqueta e o pedido antes de entregar.')
        dialogos = []; pg.on('dialog', lambda d: (dialogos.append(d.message), d.accept()))
        fc.locator('button', has_text='Publicar para a equipe').click(); pg.wait_for_selector('[data-comunicado="8"]')
        chk(f'{w}: publicação derivada exige revisão explícita e vínculo', bool(dialogos) and 'não identifica' in dialogos[0] and any(c[1] == '/equipe/comunicado' and c[2].get('origemDuvida') == 1 for c in st['chamadas']))
        st['duvidas'][0]['estado'] = 'nova'; pg.evaluate('TKEquipe.recarregar()')
        # Captura sem avisos transitórios; erros não são ocultados.
        pg.wait_for_timeout(6500)
        pg.screenshot(path=os.path.join(AQUI, 'saida', f'equipe_duvidas_{w}.png'), full_page=True)
        alvos = pg.evaluate("[...document.querySelectorAll('button, summary, textarea')].filter(e=>e.offsetParent).map(e=>e.getBoundingClientRect()).filter(r=>r.height<44||r.width<44).length")
        chk(f'{w}: dúvidas com alvos de 44 px e sem rolagem horizontal', alvos == 0 and pg.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), alvos)
        for largura, altura in ((320, 640), (390, 470)):
            pg.set_viewport_size({'width': largura, 'height': altura}); pg.evaluate("document.documentElement.style.fontSize='130%'")
            chk(f'{w}: dúvidas cabem em {largura}x{altura} com texto 130%', pg.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'))
        st['negar_duvidas'] = True; pg.evaluate('TKEquipe.recarregar()')
        chk(f'{w}: acesso revogado limpa conteúdo de dúvidas', pg.locator('[data-duvida]').count() == 0 and 'Como conferir o tamanho antes' not in pg.inner_text('main'))
        ctx.close()

    print('== Visibilidade pública e falha de leitura ==')
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block'); ctx.add_init_script(SESSION); st = estado_novo(False)
    privada = duvida_fixture(1, True); privada['texto'] = 'Segredo que outra colega não pode ver'
    publica = duvida_fixture(2, False, False, 'em_conversa'); publica.update(sala='', podeConversar=False)
    st['duvidas'] = [privada, publica]; instalar(ctx, st); pg = ctx.new_page(); pg.goto(BASE + 'equipe.html?aberto=1'); pg.wait_for_selector('[data-duvida="2"]')
    chk('outra colega vê pública sem receber sigilo nem link da privada', pg.locator('[data-duvida="1"]').count() == 0 and pg.locator('[data-duvida="2"] button', has_text='Ir para conversa').count() == 0 and 'Segredo que outra' not in pg.inner_text('main'))
    st['falhar_lista'] = True; pg.evaluate('TKEquipe.recarregar()')
    chk('falha de leitura oferece tentar de novo sem inventar lista vazia', pg.locator('.eq-duvidas button', has_text='Tentar de novo').count() == 1 and pg.locator('[data-duvida="2"]').count() == 1)
    ctx.close()
    print('== Compacto: itens recolhidos, toque abre (pedido do Pablo, 29/11) ==')
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block'); ctx.add_init_script(SESSION); st = estado_novo(True)
    st['duvidas'] = [duvida_fixture(1, True), duvida_fixture(2, False)]; st['coms'][0]['importante'] = False; instalar(ctx, st)   # comunicado comum (o importante pendente já vem aberto)
    pg = ctx.new_page(); pg.goto(BASE + 'equipe.html'); pg.wait_for_selector('[data-comunicado="7"]'); pg.wait_for_selector('[data-duvida="2"]')
    sete = pg.locator('[data-comunicado="7"]')
    chk('comunicado começa recolhido: título, quem/quando e situação; texto e ações escondidos', sete.locator('.eq-corpo').is_hidden() and 'Confirmar' in sete.locator('.eq-fixo').all_inner_texts()[1] and 'confirmaram' in sete.inner_text() and not sete.locator('button', has_text='Entendi e não tenho dúvidas').is_visible())
    chk('dúvida começa recolhida, com uma linha de resumo e a situação', pg.locator('[data-duvida="2"] .eq-corpo').is_hidden() and pg.locator('[data-duvida="2"] .eq-resumo').is_visible() and 'Aguardando a gestão' in pg.inner_text('[data-duvida="2"]'))
    chk('"+ Nova" e "+ Novo" ficam ao lado dos títulos (não ocupam um cartão inteiro)', pg.locator('.eq-sec [data-eq-details="duvida-nova"] > summary').inner_text().strip() == '+ Nova' and pg.locator('.eq-sec [data-eq-details="comunicado"] > summary').inner_text().strip() == '+ Novo')
    pg.screenshot(path=os.path.join(AQUI, 'saida', 'equipe_compacta_390.png'), full_page=True)
    sete.locator('.eq-cab').click()
    chk('tocar no título abre o comunicado com texto e ações', sete.locator('.eq-corpo').is_visible() and sete.locator('button', has_text='Entendi e não tenho dúvidas').is_visible() and sete.locator('.eq-cab').get_attribute('aria-expanded') == 'true')
    pg.evaluate('TKEquipe.recarregar()'); pg.wait_for_timeout(400)
    chk('o que foi aberto continua aberto quando a tela se atualiza', pg.locator('[data-comunicado="7"] .eq-corpo').is_visible())
    pg.locator('[data-duvida="2"] .eq-resumo').click()
    chk('tocar no resumo da dúvida também abre', pg.locator('[data-duvida="2"] .eq-corpo').is_visible() and pg.locator('[data-duvida="2"] button', has_text='Resolver no Geral').is_visible())
    pg.screenshot(path=os.path.join(AQUI, 'saida', 'equipe_compacta_aberta_390.png'), full_page=True)
    alvos = pg.evaluate("[...document.querySelectorAll('.tk-btn-prim, .tk-btn-sec, .eq-mais, summary')].filter(e=>e.offsetParent).map(e=>e.getBoundingClientRect()).filter(r=>r.height<40).length")
    chk('compacto sem perder alvos de toque (40 px ou mais nos botões)', alvos == 0, alvos)
    ctx.close()
    print('== Aviso do painel do app: abre direto no comunicado; importante pendente em destaque ==')
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block'); ctx.add_init_script(SESSION); st = estado_novo(False); instalar(ctx, st)
    pg = ctx.new_page(); pg.goto(BASE + 'equipe.html?comunicado=6'); pg.wait_for_selector('[data-comunicado="6"]'); pg.wait_for_timeout(600)
    chk('link ?comunicado= abre aquele comunicado já expandido', pg.locator('[data-comunicado="6"] .eq-corpo').is_visible())
    chk('comunicado importante ainda não confirmado vem aberto e em destaque', 'urgente' in (pg.get_attribute('[data-comunicado="7"]', 'class') or '') and pg.locator('[data-comunicado="7"] button', has_text='Entendi e não tenho dúvidas').is_visible())
    pg.screenshot(path=os.path.join(AQUI, 'saida', 'equipe_urgente_390.png'), full_page=True)
    ctx.close()
    print('== Sem conta ==')
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block'); pg = ctx.new_page(); pg.goto(BASE + 'equipe.html?aberto=1'); pg.wait_for_selector('main .card')
    chk('sem conta: pede para entrar, em português', 'Entre na sua conta' in pg.inner_text('main') and pg.locator('button', has_text='Entrar na minha conta').count() == 1)
    ctx.close(); b.close()
print(f'\nOK={len(OK)} FALHAS={len(BAD)} {BAD}')
sys.exit(1 if BAD else 0)
