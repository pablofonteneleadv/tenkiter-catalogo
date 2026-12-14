"""Link do aviso de espera pelo WhatsApp (14/12/2026, pedido do Pablo): admin.html?app=mensagens&conversa=ID&espiar=1
abre direto a conversa em modo ESPIAR (não chama /msg/lida), mesmo com os direitos de acesso chegando devagar.
Sem sessão, o pedido fica guardado no endereço (abre depois de entrar). Serviços SIMULADOS."""
import os,sys,json,time
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from mock import install,SESSION
import mock_msg
from playwright.sync_api import sync_playwright
BASE=os.environ.get('TK_BASE','http://127.0.0.1:8777/')
PERMS_FUNCIONARIA=["catalogo_admin","painel_simples"]
falhas=[]
def ok(nome,cond,info=''):
 print(('  ✔ ' if cond else '  ✘ ')+nome+('' if cond else ' '+str(info)))
 if not cond:falhas.append(nome)
with sync_playwright() as p:
 b=p.chromium.launch(args=['--no-sandbox'])
 dire={k:True for k in ['acessar','responder','produtos','arquivos','contatos','etiquetas','notas','agenda','respostas']}
 dire.update({'funil':False,'metricas':False,'exportar':False,'configuracoes':False,'excluir_solicitacao':False})
 for atraso in (0.0,1.5):
  c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);c.add_init_script(SESSION)
  st=install(c,perms=PERMS_FUNCIONARIA,versao='3.4');st['ig']['msg']=mock_msg.novo_estado()
  def fazer(atraso):
   def lento(route):
    time.sleep(atraso);route.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*'},body=json.dumps({'ok':True,'direitos':dire}))
   return lento
  c.route('**/msg/acesso',fazer(atraso))
  lidas=[]
  c.on('request',lambda r:lidas.append(r.url) if '/msg/lida' in r.url else None)
  pg=c.new_page();erros=[];pg.on('pageerror',lambda e:erros.append(str(e)))
  pg.goto(BASE+'admin.html?app=mensagens&conversa=1&espiar=1')
  pg.wait_for_timeout(5000)
  vista=pg.evaluate("(document.getElementById('ms-app')||{dataset:{}}).dataset.vista||''")
  nome='acesso em %.1fs'%atraso
  ok(nome+': abre a conversa do link',vista=='conversa',vista)
  ok(nome+': em modo espiar (Atender visível)',pg.evaluate("!!document.querySelector('#ms-app .ms-espiar-acoes')"))
  ok(nome+': não marca como lida (/msg/lida não chamado)',not lidas and not st['ig']['msg']['lidas'] and not st['ig']['msg'].get('lote_lida'),lidas)
  ok(nome+': tira conversa/espiar do endereço (atualizar não reabre)','conversa=' not in pg.url and 'espiar=' not in pg.url and 'app=mensagens' in pg.url,pg.url)
  ok(nome+': sem erro de página',not erros,erros)
  c.close()
 # Sem sessão: nada abre e o pedido continua no endereço para depois de entrar.
 c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
 st=install(c,perms=PERMS_FUNCIONARIA,versao='3.4');st['ig']['msg']=mock_msg.novo_estado()
 pg=c.new_page();erros=[];pg.on('pageerror',lambda e:erros.append(str(e)))
 pg.goto(BASE+'admin.html?app=mensagens&conversa=1&espiar=1')
 pg.wait_for_timeout(2500)
 ok('sem sessão: não abre a conversa',pg.evaluate("(document.getElementById('ms-app')||{dataset:{}}).dataset.vista||''")!='conversa')
 ok('sem sessão: o pedido fica no endereço','conversa=1' in pg.url and 'espiar=1' in pg.url,pg.url)
 ok('sem sessão: sem erro de página',not erros,erros)
 c.close()
 b.close()
if falhas:
 print('FAIL',falhas);sys.exit(1)
print('PASS app: link do WhatsApp abre a conversa em modo espiar sem marcar como lida')
