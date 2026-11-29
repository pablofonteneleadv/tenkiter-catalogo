# Área "Equipe" — plano completo até a conclusão (fonte para qualquer IA que der seguimento)

Atualizado em 27/11/2026. Dono das decisões: Pablo (proprietário). Preserve as decisões e siga este roteiro. O pedido atual prevalece sobre o histórico; melhorias coerentes com o pedido são conduzidas autonomamente conforme as regras globais. Não iniciar ideias desconexas nem pedir novamente autorização já concedida.

## Continuidade após a PR 533
- PR 533 mesclada: `b8772696188b110a183ece92df98e5cca9341010`; site 8.1.0 e Deploy 46051131339 conferidos em 27/11/2026. `/equipe/inicio` sem sessão devolve 401; `equipe.html` devolve 200.
- Pedido posterior de Pablo: priorizar dúvidas da equipe junto dos comunicados. Esta fase 4B vem antes das fases 5/6; foto/áudio e foto de prova continuam no roteiro, não foram descartados nem entregues por esta revisão.
- Implementação da fase 4B em andamento; não considerar publicada sem atualizar este checkpoint com PR, CI e deploy.

## 1. Objetivo do negócio (por que existe)
Tirar o trabalho do **celular pessoal** das funcionárias. Toda comunicação de trabalho acontece **no app TENKiTER, no celular da loja**, com a pessoa certa logada pela troca de pessoa com PIN (app 2.6, ver `CHANGELOG.md` 7.97.0). Hoje os recados e os grupos de gestão do WhatsApp se perdem.

**Critério de projeto concluído** (todas as fases abaixo no ar, com testes verdes e checadas no ar):
1. Comunicados com "Li e entendi" individual e relatório de leitura — **feito (8.0.0)**.
2. Grupos Gestão e Geral + conversas privadas — **feito (8.0.0)**.
3. Gestão definida pelas permissões, sem lista na tela — **esta PR (8.1.0)** + publicação manual do Apps Script (passo P1).
4. Tarefas gerais e individuais — **esta PR (8.1.0)**.
5. Foto e áudio nas conversas e comunicados — **feito (8.3.0)**.
6. Foto de prova ao concluir tarefa — **feito (8.3.0)**.
7. Congelar os grupos de gestão do WhatsApp — **pendente (fase 7, depende de data do Pablo)**.

## 2. Decisões do Pablo (não mudar sem pedir)
- Construir **no nosso app**, sem ferramenta externa nem API de terceiros (Connecteam e similares descartados).
- **Gestão da Equipe vem das permissões, nunca de lista na tela.** É gestão quem tem a permissão `equipe_gestao` (RH → Acessos, grupo "Equipe") **ou** os perfis **Admin total, Admin e Responsável RH**. Gestão: publica comunicados (normais e importantes), exclui comunicados, cria e exclui tarefas, está no grupo Gestão, vê "quem leu".
- Funcionárias conversam entre si (privadas 1 a 1); o foco é a conversa de equipe, com dois grupos fixos: **Gestão** e **Geral** (Geral = toda a equipe).
- Conversa privada: ninguém de fora lê, **nem o Admin total**.
- Avisos (push) vão para o celular da loja de quem está usando, inclusive quem não usa as Mensagens. **21h–7h (Fortaleza) só o comunicado importante toca** (recomendação aceita até o Pablo dizer outra coisa).
- Pessoas da TENKiTER: a gestão é o Pablo (Admin total) e a Karla. **Bruno não é da TENKiTER** (é de outro projeto do Pablo): nunca citá-lo aqui.
- Vocabulário oficial do site: "Excluir" (não "Apagar"), "Gestão", "Tentar de novo"; ação destrutiva com `confirm()` dizendo a consequência (ver `docs/ia/padroes-site.md`).

## 3. O que já existe (mapa)
| Peça | Onde |
|---|---|
| Tela | `equipe.html` (abas Comunicados, Conversas, Tarefas). Primeira pintura com o último estado guardado da pessoa (`tk_equipe_v1:<whats>`), regra "Sem troca ao carregar". |
| Servidor | `instagram-worker/worker.js`, bloco "Área Equipe": `rotasEquipe_`, `eqEhGestao_`, `eqAvisar_`, `eqAparelho_`. Rotas `/equipe/*` e `/app/aparelho`. |
| Banco (D1) | `eq_pessoa` (whats, nome, visto, gestao), `eq_comunicado`, `eq_leitura`, `eq_msg`, `eq_lido`, `eq_tarefa`, `eq_tarefa_feita`. Aparelhos: `msg_mobile` (compartilhada com as Mensagens). |
| App Android | `Modulo.EQUIPE` / `JanelaEquipe` (`Janelas.kt`), ícone `ic_janela_equipe`, contador no painel (`Contadores.kt`, `/equipe/contagem`), toque no aviso abre a Equipe (`TenkiterApp.kt`), `ligarAvisosEquipe` liga os avisos ao trocar de pessoa e 1×/dia. |
| Permissão no Apps Script | Cofre privado: `catalogo-codigo-4.32.gs.txt` e `funcionario-codigo-3.40.gs.txt` (permissão `equipe_gestao`). |
| Testes | `tests/worker_equipe.js` (Node 24, `node:sqlite`), `tests/equipe_ui.py` (Playwright, 390 e 1440 px), `JanelasTest.kt`. Registrados em `scripts/ci/testes_impacto_manifesto.json` (módulos mensagens/infra — **não** colocar no módulo `padroes`, que tem exatamente 4 testes). |

### Rotas do servidor (todas exigem sessão; só contas da equipe)
- `GET /equipe/inicio` · `GET /equipe/contagem` (comunicados sem ler + mensagens novas + tarefas de hoje)
- `POST /equipe/comunicado` (gestão) · `POST /equipe/comunicado/apagar` (gestão) · `POST /equipe/lido` · `GET /equipe/leituras?id=` (gestão) · `POST /equipe/lembrar` (gestão)
- `GET /equipe/sala?id=|com=&depois=` · `POST /equipe/mensagem {sala|com, texto}`
- `GET /equipe/tarefas` · `POST /equipe/tarefa` (gestão) · `POST /equipe/tarefa/feita {tarefa, desfazer?}` · `POST /equipe/tarefa/apagar` (gestão)
- `/equipe/config` → 410 (aposentada: agora é pelas permissões)
- `POST /app/aparelho {subscription}` (liga os avisos do aparelho para a pessoa)

## 4. Passos manuais que só o Pablo faz
- **P1 — Publicar o Apps Script** (regra do projeto: Apps Script é publicação manual do Pablo): Catálogo `catalogo-codigo-4.32.gs.txt` e RH `funcionario-codigo-3.40.gs.txt` (no Cofre). Depois, a IA confere `?action=versao` (catálogo deve responder `catalogo-4.32` com `equipeGestao: true`; RH `3.40`). **Não declarar publicado sem conferir.** Antes de P1, o servidor já reconhece os 3 perfis pelo nome; a permissão só aparece no RH → Acessos depois de P1.
- **P2 — Primeiro uso**: Pablo abre o app 2.6.4+ com a conta dele (cadastra o WhatsApp para os alertas de PIN e entra na lista da Equipe). Karla abre a Equipe uma vez.
- **P3 — Data para congelar os grupos de gestão do WhatsApp** (fase 7). Não congelar nada sem a data dele.

## 5. Próximas fases (fazer nesta ordem, uma PR por fase)
Regras para todas: branch `ia/equipe-<assunto>-<AAAAMMDD>`; testes antes/depois (base `origin/main` × candidata, diferença zero de falhas nos vizinhos); `python scripts/ci/check_padroes.py`; skill `tenkiter-estetica-humana` (390 e 1440, toque ≥ 44 px, sem rolagem lateral); CHANGELOG + VERSION; mudança de APK sobe `versionCode`/`versionName` em `android/app/build.gradle` (nunca reaproveitar versão: o `scripts/android/release.py` recusa fonte diferente com a mesma tag); merge só com CI verde; conferir o deploy (`/version.json`).

### Fase 4B — Dúvidas prioritárias e confirmação de entendimento (pedido de 27/11)
- A própria funcionária registra a dúvida junto dos Comunicados. Por padrão toda a equipe vê; marcando **Sigilo**, somente a autora e a gestão veem. Isso é aplicado no servidor, não apenas escondido na tela.
- Gestão vê primeiro as dúvidas aguardando resposta e escolhe **privado** (gestor que atende + autora) ou **Geral**. Dúvida sigilosa só segue no privado. O encaminhamento oferece **Ir para a conversa**, com contexto e retorno à dúvida; não força navegação nem impede outras tarefas do app.
- A gestão registra um resumo da orientação. Em dúvida pública, esse resumo é público, mas a conversa privada continua somente dos participantes. Avisar o gestor antes de registrar o resumo; nunca copiar automaticamente mensagens privadas.
- Estados: nova → em conversa → respondida → resolvida. Só a autora confirma que entendeu; pode dizer que ainda tem dúvida e reabrir. A gestão não assina nem confirma em nome da funcionária.
- Depois de resolvida, a gestão decide se prepara um comunicado. O texto é revisado antes de publicar. Origem sigilosa não preenche automaticamente texto, resposta ou nomes; exige revisão explícita para publicação de orientação geral sem detalhes privados.
- No comunicado, oferecer **Entendi e não tenho dúvidas** e **Tenho uma dúvida**. Registrar pessoa autenticada, data e declaração explícita; abrir ou ler não é assinar. Leituras antigas permanecem históricas, sem conversão automática em confirmação.
- Pergunta vinculada deixa o entendimento pendente; assinatura anterior fica no histórico como revogada, sem apagar a auditoria. Não permitir nova confirmação enquanto houver dúvida aberta. Depois de esclarecida, pedir confirmação explícita do comunicado.
- A confirmação registra o que a pessoa declarou; não prova por si só que aprendeu. Perguntas recorrentes orientam treinamento, sem ranking de constrangimento nem suposição de incapacidade.
- Aceite: fluxo completo autora/gestão/colega; sigilo por rota direta/lista/contador/push; encaminhamento e retorno; reabertura; assinatura não automática; retry sem duplicação; rascunho/foco preservados durante atualização; celular e desktop; nenhum aviso real em teste.
- Correções relacionadas da revisão: preservar rascunhos em atualizações, respeitar silêncio para lembrete comum e reconhecer `equipe_gestao` no acesso completo. Revisar separadamente a paginação de tarefas (limite global antes do filtro pode ocultar pendência).

### Fase 5 — Foto e áudio nas conversas e comunicados
- Reusar o envio de mídia que já existe no projeto (servidor de mídia `tenkiter-midia` / anexos das Mensagens): **não** criar outro armazenamento nem serviço externo. Investigar como as Mensagens fazem upload (`/msg/anexo` no Worker e `NativeTools`/`admin-mensagens.js`) e reaproveitar a mesma rota ou uma rota irmã sob `/equipe/anexo` com a mesma checagem de equipe.
- `eq_msg` e `eq_comunicado` ganham um campo opcional de anexo (tipo, chave, mime). Mostrar foto (com `atribSrc`, nunca interpolar src) e áudio com controle nativo.
- Aceite: foto e áudio enviados e vistos em Gestão, Geral e privada; privada continua inacessível a terceiros; testes no `worker_equipe.js` e `equipe_ui.py`.

### Fase 6 — Foto de prova ao concluir tarefa
- Opção "pedir foto de prova" na criação da tarefa (gestão). Ao marcar como feita, quem faz anexa a foto (mesmo envio da fase 5). A gestão vê a foto no "feita por".
- Aceite: tarefa com prova não fica "feita" sem a foto; testes nos dois arquivos de teste.

### Fase 7 — Congelar os grupos de gestão do WhatsApp (só com a data do Pablo — P3)
- Antes: exportar o histórico dos grupos (Mensagens → Gestão → Exportar conversas → Só grupos, já existe desde 7.99.0).
- Publicar na Equipe um comunicado importante avisando a mudança (texto aprovado pelo Pablo).
- Congelar (só administradores escrevem) é feito **pelo Pablo no WhatsApp**; a IA só prepara o texto e o passo a passo. Não usar API para mexer em grupos.

## 6. O que NÃO fazer
- Não reintroduzir lista de "quem publica / quem está na Gestão" na tela (a gestão vem só das permissões).
- Não ler, exportar nem mostrar conversa privada para ninguém além dos dois participantes.
- Não usar ferramenta externa, API de terceiros ou serviço pago para a Equipe.
- Não editar nem publicar Apps Script em produção (só preparar no Cofre; quem publica é o Pablo).
- Não enviar avisos reais em teste (OneSignal sempre simulado nos testes).
- Não mudar decisões da seção 2 sem pedido do Pablo; não citar Bruno.
- Não marcar fase como concluída sem: PR mesclada, deploy conferido e testes verdes.

## 7. Como testar localmente (Windows)
- Worker: `node tests/worker_equipe.js` com **Node 24** (precisa de `node:sqlite`).
- Tela: servir a raiz (`python -m http.server 8795 --bind 127.0.0.1`) e `TK_BASE=http://127.0.0.1:8795/ PYTHONUTF8=1 python tests/equipe_ui.py`. Capturas em `tests/saida/` (não commitar).
- Vizinhos para comparar base × candidata: `worker_app_pin.js`, `worker_esteira.js`, `worker_mensagens_conversa.js`, `app_troca_pessoa_ui.py`.

## Checkpoint 28/11/2026 (Claude)
- Revisão da PR 534 (fase 4B, Mensageiro só com permissão explícita, sem rodapés): três testes do Mensageiro estavam com a regra antiga (catálogo abria conversas) e foram ajustados; demais vizinhos iguais à base.
- Apps Script Catálogo 4.32 e RH 3.40 conferidos no ar (`equipeGestao: true`). Achado: o padrão do Apps Script dava o Mensageiro ao perfil "Equipe catálogo 1"; Catálogo **4.33** e RH **3.41** (Cofre) tiram esse padrão — **aguardando publicação manual do Pablo**.
- Fases 5 e 6 feitas nesta continuação (8.3.0). Resta só a fase 7 (data do Pablo, P3).

## Checkpoint 29/11/2026 (Claude)
- 4.33/3.41 publicados pelo Pablo e conferidos. PR 534 (8.2.0) e PR 535 (8.3.0) mescladas e publicadas.
- **Mensageiro treino** (PR 536, 8.4.0): três acessos separados em RH → Acessos — *Equipe catálogo 1* (sem Mensageiro), *Mensageiro* e *Mensageiro treino* (`msg_treino`). No treino a pessoa vê e simula, mas só envia para o Pablo (Worker confere; tela mostra o aviso com "Ir para o Pablo"). Mensageiro completo desliga o treino e vice-versa.
- Para valer: Pablo cola **RH 3.42** e **Catálogo 4.34** (Cofre). Depois, em RH → Acessos, os acessos de fábrica "Mensageiro" e "Mensageiro treino" aparecem na lista.
- Resta da Equipe: fase 7 (data do Pablo, P3).
