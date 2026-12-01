# Fronteiras: Mensageiro × Equipe

Decisão do Pablo (30/11/2026, auditoria): Mensageiro (atendimento de clientes) e Equipe (comunicação interna) são **módulos separados**. Mexer em um não pode afetar o outro. A trava automática é `tests/fronteiras_mensageiro_equipe.py` (roda no CI).

## Quem é dono de quê

| Assunto | Dono | Os outros podem |
|---|---|---|
| Sessão do aparelho (`tm_session`) | Login e `common.js` (`salvarSessao`, `conferirSessao`, `sessaoPrecisaTrocar`) | Só **ler** (`getSessao`). A Equipe só grava no caso "aparelho sem sessão nenhuma" vinda do app. |
| Troca do código da sessão | `common.js` (`sessaoPrecisaTrocar`: só com menos de 7 dias ou se não for tk3) e o app (`Sessoes.estavel`) | Nunca gravar `r.sessao` de uma conferência por conta própria. |
| Rotas `/msg/*` | `admin-mensagens.js`, `mensagens-*.js`, app (Mensagens) | A Equipe não chama. |
| Rotas `/equipe/*` | `equipe.html`, app (painel e trava do urgente: `/equipe/contagem`, `/equipe/lido`) | O Mensageiro não chama. |
| Conferência guardada no Worker | `SESSAO_MODULOS_`: `est-sessao-v1` (Esteira), `eq-sessao-v1` (Equipe), `msg-sessao-v1` (Mensageiro) | Nenhum módulo usa a chave do outro. |
| Canal ao vivo | Mensagens: `MSG_EVENTOS`/`MensagensAoVivo`, protocolo `tk-msg`, segredo `msg_wh_segredo`, `/msg/tempo-real`. Equipe: `EQ_EVENTOS`/`EquipeAoVivo`, protocolo `tk-eq`, segredo `eq_eventos_segredo`, `/equipe-tempo-real` | Nenhum módulo abre o canal do outro; o socket só leva `{tipo, seq}`. |
| Rotas rápidas de escrita | Mensageiro: `MSG_ROTINA_POST_` (só `/msg/`). Equipe: tudo menos `EQ_SEMPRE_AO_VIVO_` (`/equipe/config`) | Não misturar as listas. |

## Regras

1. **Nenhuma tela grava código de sessão novo depois de conferir** se o atual ainda vale 7 dias ou mais. O Apps Script (catálogo 4.35 / RH 3.43) também devolve o mesmo código. Motivo: código novo = o Worker perde a conferência guardada (~3 s por tela) e as telas que observam a sessão reiniciam.
2. **Mensageiro só reinicia quando a PESSOA muda** (outro WhatsApp) ou perde o acesso. Código renovado da mesma pessoa não reinicia nada.
3. **Falha passageira não é falha de envio**: na fila do Mensageiro, sem rede ou sessão trocando, a mensagem volta para a fila e sai sozinha (o servidor não duplica pelo `idLocal`).
4. **Comunicado** (Equipe): Normal, Importante (destaque, não trava) e Urgente (trava o app até confirmar ou registrar dúvida; escolher Urgente pede segunda confirmação). Publicar é em segundo plano com `idLocal`.
5. Mudança que precise cruzar a fronteira: proponha em PR própria, atualize este documento e o teste de fronteira juntos.
