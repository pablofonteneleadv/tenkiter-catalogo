"""Fronteira entre Mensageiro e Equipe (auditoria de 30/11/2026). Teste estático: reprova se um módulo voltar a depender do
outro ou se a Equipe voltar a gravar a sessão do aparelho (foi o que fez o Mensageiro reiniciar em ciclo na 8.5.4).
Regras completas em docs/ia/fronteiras-mensageiro-equipe.md."""
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FALHAS = []


def chk(nome, cond, det=''):
    if cond:
        print('  ✔', nome)
    else:
        FALHAS.append(nome)
        print('  ✘', nome, '—', str(det)[:300])


ler = lambda p: (RAIZ / p).read_text(encoding='utf-8')
equipe, worker, common = ler('equipe.html'), ler('instagram-worker/worker.js'), ler('common.js')
mensageiro = {p: ler(p) for p in ['admin-mensagens.js', 'mensagens-fila.js', 'mensagens-acessos.js', 'app-mensagens.js'] if (RAIZ / p).exists()}

# 1) A Equipe só LÊ a sessão. Quem grava é o login e o common.js.
chk('Equipe não chama salvarSessao/limparSessao', not re.search(r'\b(salvarSessao|limparSessao)\s*\(', equipe))
gravacoes = [l for l in equipe.splitlines() if "setItem('tm_session'" in l or 'setItem("tm_session"' in l]
chk('Equipe só grava tm_session no caso "aparelho sem sessão nenhuma" (vinda do app)', len(gravacoes) <= 1 and all('!atual' in l for l in gravacoes), gravacoes)
chk('Equipe não troca a sessão depois de conferir (usa a regra única do common.js)', 'r.sessao' not in equipe and '.sessao=' not in equipe.replace(' ', ''))

# 2) Nenhum módulo usa as rotas ou os arquivos do outro
chk('Equipe não chama rotas do Mensageiro (/msg/)', not re.search(r"['\"`]/msg/", equipe), re.findall(r"['\"`]/msg/[a-z/-]*", equipe)[:5])
chk('Equipe não carrega scripts do Mensageiro', not re.search(r'(admin-mensagens|mensagens-fila|mensagens-acessos)\.js', equipe))
for nome, txt in mensageiro.items():
    chk(f'{nome} não chama rotas da Equipe (/equipe/)', not re.search(r"['\"`]/equipe/", txt), re.findall(r"['\"`]/equipe/[a-z/-]*", txt)[:5])

# 3) Servidor: listas e conferências guardadas separadas por módulo
m = re.search(r"const MSG_ROTINA_POST_ = new Set\(\[([^\]]*)\]\)", worker)
chk('lista de rotas rápidas do Mensageiro existe', bool(m))
chk('lista de rotas rápidas do Mensageiro não tem rotas da Equipe', m and '/equipe/' not in m.group(1), m.group(1)[:200] if m else '')
mm = re.search(r"const SESSAO_MODULOS_ = \{([^}]*)\}", worker)
chaves = re.findall(r"'([a-z-]+-sessao-v\d+)'", mm.group(1)) if mm else []
chk('cada módulo tem a sua chave de conferência guardada (Esteira, Equipe, Mensageiro)', len(chaves) == 3 and len(set(chaves)) == 3, chaves)
chk('configuração da Equipe confere sempre ao vivo', "EQ_SEMPRE_AO_VIVO_ = new Set(['/equipe/config'" in worker)

# 3b) Canal ao vivo: a Equipe tem o seu (classe, binding, segredo e protocolo próprios); nada do canal das Mensagens
aovivo = (RAIZ / 'instagram-worker' / 'equipe-aovivo.js').read_text(encoding='utf-8') if (RAIZ / 'instagram-worker' / 'equipe-aovivo.js').exists() else ''
wr = ler('instagram-worker/wrangler.toml')
chk('Equipe ao vivo tem classe própria (EquipeAoVivo) e binding próprio (EQ_EVENTOS)', 'class EquipeAoVivo' in aovivo and 'name = "EQ_EVENTOS"' in wr and 'class_name = "EquipeAoVivo"' in wr)
chk('canal da Equipe usa protocolo próprio (tk-eq)', "'tk-eq'" in aovivo and "'tk-eq'" in equipe and "'tk-msg'" not in equipe)
m3 = re.search(r'async function eqTicketAoVivo_[\s\S]*?\n}', worker); m4 = re.search(r'async function eqConectarAoVivo_[\s\S]*?\n}', worker)
corpo_eq = (m3.group(0) if m3 else '') + (m4.group(0) if m4 else '')
chk('canal da Equipe não usa o segredo nem o binding das Mensagens', corpo_eq and 'msg_wh_segredo' not in corpo_eq and 'MSG_EVENTOS' not in corpo_eq and 'eq_eventos_segredo' in worker, corpo_eq[:120])
chk('Equipe não usa o canal das Mensagens (/msg/tempo-real)', '/msg/tempo-real' not in equipe)

# 4) Regra única da sessão no common.js
chk('common.js tem a regra única sessaoPrecisaTrocar', 'function sessaoPrecisaTrocar(' in common)
chk('conferirSessao usa a regra (não grava código novo a cada conferência)', 'sessaoPrecisaTrocar(s.sessao,r.sessao)&&salvarSessao' in common)

print(f'FALHAS={len(FALHAS)}', FALHAS)
sys.exit(1 if FALHAS else 0)
