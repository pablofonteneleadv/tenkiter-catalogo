"""8.8.0 (auditoria 30/11, fase C) — Equipe AO VIVO na tela. Servidor e socket SIMULADOS (WebSocket falso na página);
nada sai da máquina. Confere: pede o ticket da Equipe e abre o canal com o protocolo próprio (tk-eq); um aviso "atualizar"
busca a lista na hora (sem esperar a consulta periódica); conversa aberta busca as mensagens novas na hora; socket caído
volta sozinho; esconder a tela fecha o canal."""
import json, os
from playwright.sync_api import sync_playwright

BASE = os.environ.get('TK_BASE', 'http://127.0.0.1:8777/')
OK, BAD = [], []
def chk(n, c, e=''):
    (OK if c else BAD).append(n); print(('  ✔ ' if c else '  ✘ ') + n + ((' — ' + str(e)[:300]) if (e and not c) else ''), flush=True)

FALSO_WS = """(()=>{window.__ws=[];class F{constructor(u,p){this.url=u;this.protocolos=p;this.readyState=0;window.__ws.push(this);setTimeout(()=>{this.readyState=1;this.onopen&&this.onopen();this.chega({tipo:'atualizar',seq:window.__seq||0})},20)}
chega(m){this.onmessage&&this.onmessage({data:JSON.stringify(m)})}send(){}close(){if(this.readyState===3)return;this.readyState=3;setTimeout(()=>this.onclose&&this.onclose({code:1000}),0)}}window.WebSocket=F})()"""

def inicio(titulo):
    return {'ok': True, 'eu': {'whats': '88999990001', 'nome': 'Pablo', 'admin': True, 'publica': True, 'gestao': True},
            'comunicados': [{'id': 1, 'autor': 'Karla', 'meu': False, 'podeEditar': True, 'editado': '', 'titulo': titulo, 'texto': 'Abre às 8h.', 'importante': False, 'nivel': 0, 'em': '2026-11-29T12:00:00Z', 'lido': False, 'lidos': 0, 'total': 3, 'confirmado': False, 'assinaturas': 0}],
            'salas': [{'id': 'geral', 'tipo': 'grupo', 'nome': 'Geral (toda a equipe)', 'ultima': None, 'naoLidas': 0}], 'pessoas': [], 'duvidas': []}

with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
    ctx.add_init_script("localStorage.setItem('tm_session', JSON.stringify({whatsapp:'88999990001',sessao:'tk3.88999990001.1999999999.' + 'a'.repeat(64)}));")
    ctx.add_init_script(FALSO_WS)
    st = {'titulo': 'Horário de sábado', 'pedidos': [], 'msgs': []}
    def equipe(route):
        req = route.request; p = req.url.split('?')[0].rsplit('/equipe', 1)[1]; st['pedidos'].append((req.method, p))
        if p == '/inicio': body = inicio(st['titulo'])
        elif p == '/tempo-real/ticket': body = {'ok': True, 'token': 'abc.' + 'f' * 64, 'socketUrl': 'wss://ig.test/equipe-tempo-real', 'renovarEm': 240000}
        elif p == '/tarefas': body = {'ok': True, 'tarefas': [], 'hoje': '2026-11-29'}
        elif p == '/sala': body = {'ok': True, 'sala': 'geral', 'mensagens': st['msgs'][:], 'alteradas': [], 'lidoOutro': 0, 'lidoAntes': 0, 'agora': '2026-11-29T12:00:00Z'}
        else: body = {'ok': True}
        return route.fulfill(status=200, content_type='application/json', body=json.dumps(body))
    ctx.route('**/equipe/**', equipe)
    pg = ctx.new_page(); erros = []; pg.on('pageerror', lambda e: erros.append(str(e)))
    pg.goto(BASE + 'equipe.html'); pg.wait_for_selector('[data-comunicado="1"]', timeout=15000)
    pg.wait_for_function('window.__ws && window.__ws.length >= 1 && window.TKEquipe && window.TKEquipe.aoVivo()', timeout=5000)
    w0 = pg.evaluate('({u: window.__ws[0].url, p: window.__ws[0].protocolos})')
    chk('pede o ticket da Equipe e abre o canal próprio (tk-eq), sem a sessão na URL', ('POST', '/tempo-real/ticket') in st['pedidos'] and w0['u'].endswith('/equipe-tempo-real') and w0['p'][0] == 'tk-eq' and w0['p'][1].startswith('tk-ticket.') and 'tk3' not in json.dumps(w0), w0)

    # aviso do servidor: a lista muda na hora (a consulta periódica é de 90 s com o canal ligado)
    st['titulo'] = 'Horário NOVO de sábado'
    n0 = sum(1 for x in st['pedidos'] if x[1] == '/inicio')
    pg.evaluate("window.__ws.at(-1).chega({tipo:'atualizar',seq:1})")
    pg.wait_for_function("document.querySelector('[data-comunicado=\"1\"] h3').textContent.includes('NOVO')", timeout=3000)
    chk('aviso "atualizar" busca a lista na hora (uma consulta)', sum(1 for x in st['pedidos'] if x[1] == '/inicio') == n0 + 1)
    pg.evaluate("window.__ws.at(-1).chega({tipo:'atualizar',seq:1})"); pg.wait_for_timeout(600)
    chk('o mesmo número de aviso repetido não busca de novo', sum(1 for x in st['pedidos'] if x[1] == '/inicio') == n0 + 1)

    # conversa aberta: aviso busca as mensagens novas na hora
    pg.click('#eq-aba-conversas'); pg.locator('text=Geral (toda a equipe)').first.click()
    pg.wait_for_selector('#eq-chat', timeout=5000); pg.wait_for_timeout(400)
    st['msgs'] = [{'id': 5, 'autor': 'Iara', 'nome': 'Iara', 'texto': 'Chegou mercadoria', 'em': '2026-11-29T12:01:00Z', 'minha': False, 'reacoes': []}]
    pg.evaluate("window.__ws.at(-1).chega({tipo:'atualizar',seq:2})")
    pg.wait_for_function("document.querySelector('#eq-chat') && document.querySelector('#eq-chat').textContent.includes('Chegou mercadoria')", timeout=3000)
    chk('conversa aberta: a mensagem nova aparece logo depois do aviso', True)

    # socket caiu: volta sozinho com ticket novo
    antes = pg.evaluate('window.__ws.length')
    pg.evaluate("window.__ws.at(-1).close()")
    pg.wait_for_function(f'window.__ws.length > {antes} && window.TKEquipe.aoVivo()', timeout=6000)
    chk('canal caído reconecta sozinho', True)

    # tela escondida fecha o canal; ao voltar, reconecta
    pg.evaluate("Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))")
    pg.wait_for_timeout(100)
    chk('tela escondida fecha o canal', pg.evaluate('!window.TKEquipe.aoVivo() && window.__ws.at(-1).readyState === 3'))
    antes = pg.evaluate('window.__ws.length')
    pg.evaluate("Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'))")
    pg.wait_for_function(f'window.__ws.length > {antes} && window.TKEquipe.aoVivo()', timeout=6000)
    chk('ao voltar para a tela, reconecta', True)
    chk('sem erros de JavaScript', not erros, erros)
    ctx.close(); b.close()
print(f'OK={len(OK)} FALHAS={len(BAD)}', BAD)
raise SystemExit(1 if BAD else 0)
