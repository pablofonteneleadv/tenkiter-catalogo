# Changelog

## 8.19.1 — Aplicativo 2.7.5

- Aplicativo Android 2.7.5 (versionCode 53): leva o common.js da 8.19.0, com a fila offline que respeita o dono da ação. Sem o aumento de versão o instalador assinado não pode ser republicado, e sem ele as páginas do site não publicam.

## 8.19.0 — Quem responde com o atendimento pausado ou fechado

- Antes: com o atendimento online FECHADO, só o Admin total conseguia responder; com ele PAUSADO ("loja cheia"), ninguém conseguia, nem o Admin total. Agora cada uma das duas situações tem a sua regra, escolhida em Mensagens → ⋯ → Configurações de leitura e nome → "Quem responde com o atendimento parado": Ninguém responde, Só o Admin total, Admin total e encarregado, ou Todo mundo responde.
- Só o Admin total muda a regra; os demais veem qual está valendo. Vale para conversa individual: grupo e mensagem automática continuam como eram. Sem escolha registrada, tudo segue como antes (pausado: ninguém; fechado: só o Admin total).
- Auditoria de 28/12: a fila de ações offline passou a reconhecer o dono do pedido pelos dois formatos de credencial e, quando o dono não bate, guarda e bloqueia em vez de reenviar com a credencial de quem está logado agora.
- Catálogo: "ver mais" acrescenta os produtos novos ao fim sem recriar os cartões que já estão na tela (no celular parava de piscar e de perder a rolagem).
- Gestão: a nota do pedido que está sendo digitada não some mais quando a lista se atualiza sozinha, quando troca o filtro ou ao voltar para o aplicativo.

## 8.18.1 — Criar conta exige o WhatsApp completo

- O cadastro do Treinamento e o da loja aceitavam número incompleto. Uma pessoa criou a conta só com "55", estudou nela, e a ficha do currículo continuou em zero. Agora a tela pede o DDD e o número completo antes de criar a conta.

## 8.18.0 — Curso liberado avisa no WhatsApp e automáticas lidas como conversa

- Curso liberado avisa cada pessoa que passou a ter acesso, pelo WhatsApp 1. Ao baixar o nível de um curso, a tela diz quantas pessoas vão receber e pede confirmação. Ao dar acesso a uma pessoa, o aviso dela sai sozinho.
- Um aviso por pessoa e por curso, 2 minutos depois da liberação: cursos liberados juntos vão na mesma mensagem, e voltar atrás nesse tempo cancela. Sai 1 pessoa por minuto, das 8h às 20h. Quem é da gestão, está inativo ou já foi avisado não recebe. Sem confirmação do WhatsApp, não repete.
- Curso novo ganhou o botão "Avisar quem tem acesso" para usar quando o conteúdo estiver pronto.
- As boas-vindas de estágio agora listam os cursos liberados. Se o RH não responder, a mensagem sai como antes.
- Mensagens → Mais → Automáticos (só Admin total): uma linha por pessoa, e o toque abre as mensagens como conversa, com as respostas dela. Código de senha não é guardado. Mensagem anterior a esta versão aparece sem o texto, menos as boas-vindas.
- Postagens: o site espera até 40 s pela resposta da Wafly sobre o Status 2 (eram 12 s, e ela tem levado de 16 a 25 s). A Saúde das postagens deixa de dizer "Normal" quando há postagem vencida parada por causa da Wafly.

## 8.17.0 — Conector fixo do PDV com o Mensageiro e tela sem espera de 15 segundos

- O PDV ganhou uma ligação própria e permanente com o WhatsApp 1 (`/msg/sistema/erp`). Serve para qualquer tipo de mensagem do PDV: tipo novo não precisa mexer no site, no RH nem no Apps Script.
- Só o servidor do PDV consegue usar: cada pedido vai assinado, vence em 5 minutos e tem uma chave única, então repetir não manda a mensagem de novo. Há limite por número e por minuto. Não ficam guardados o texto, o código nem o número inteiro.
- Começa em piloto: só manda para o WhatsApp do Pablo.
- Mensagens e Esteira não ficam mais presas quando o Apps Script demora em uma resposta: depois de 3,5 s sai uma segunda conferência e vale a que chegar antes. Ao conferir o acesso às Mensagens, a tela espera no máximo 2,5 s se já houver uma conferência de até 10 minutos; a resposta nova é gravada em seguida.
- Sessão inválida ou acesso retirado continuam recusados. Sem conferência recente e com o Apps Script fora, a tela continua fechada.

## 8.16.23 — Tela fechada no meio não derruba mais as outras

- Quando alguém fechava a tela bem na hora em que o servidor preparava o banco, os pedidos seguintes daquele servidor falhavam em sequência (Mensagens, Esteira e Postagens com erro 500; nomes de tecidos com 503). Agora cada pedido espera no próprio relógio e, se o primeiro sumiu, assume o preparo.
- A mesma proteção vale para a lista do catálogo usada nos links, no mapa do site e nos feeds.
- Permissões, prazos de sessão e dados não mudaram. Sem cancelamento, o banco recebe o mesmo número de consultas de antes.

## 8.16.22 — Mudança de acesso chega na hora ao ERP

- Ao demitir, descartar, trocar função ou mudar permissão, a tela avisa o ERP na hora; antes ele só via na conferência de 2 em 2 minutos, que continua como reserva.
- O aviso leva só o assunto ("pessoas"), sem nome, número ou permissão. O ERP busca o conteúdo no RH, com assinatura. O RH não mudou.

## 8.16.21 — Resposta automática não vai mais para a equipe

- As respostas automáticas de cliente ("fora do horário", boas-vindas e aviso de atendimento fechado) não saem mais para números da equipe: PIN do app, área Equipe, equipe da Esteira, alertas de Admin e quem recebeu as boas-vindas do estágio. O número é comparado pelos 8 últimos dígitos, com ou sem o 9.
- Caso real: em 16/12 uma estagiária respondeu às boas-vindas às 6h38 e recebeu "Nosso atendimento funciona das 7h30 às 18h".

## 8.16.20 — "Esqueci a senha" pelo Mensageiro (com o RH 3.49)

- O RH não consegue chamar o servidor das Mensagens, então o código do "Esqueci a senha" nunca saía. Com o RH 3.49, o código fica numa fila do RH por 10 min e o servidor das Mensagens busca e envia pelo WhatsApp 1.
- O código vai de servidor para servidor (busca assinada, uso único) e nunca passa pela tela; a tela só avisa o Mensageiro para buscar.
- O pareamento entre os dois servidores é automático: acontece uma vez quando um Admin total abre Mensagens depois da publicação do RH 3.49.

## 8.16.19 — Mensagens do sistema com hora marcada

- O servidor das Mensagens passa a enviar mensagens do sistema com hora marcada (por enquanto só as boas-vindas do estágio, com o texto fixo). O cron de cada minuto envia na hora, uma vez só, e registra em Automáticos.

## 8.16.18 — Currículos: boas-vindas do estágio pelo Mensageiro

- Ao marcar **Estagiando**, se o RH não conseguir mandar as boas-vindas (o Apps Script não alcança o servidor das Mensagens), a própria tela de Currículos pede o envio ao Mensageiro, pelo WhatsApp 1, como as outras mensagens automáticas da loja.
- Novo botão **Enviar boas-vindas** no card de quem está Estagiando, para reenviar quando preciso (pede confirmação; um envio por número a cada 10 min).
- Só envia quem pode mudar o status do currículo (dados pessoais) ou o Admin total; o texto é fixo, só o primeiro nome muda. Fica registrado em Mensagens → Automáticos.

## 8.16.17 — Mensagens: as duas mensagens do fechamento editáveis na hora

- **Fechar atendimento online:** quem fecha (encarregada ou Admin total) vê as duas mensagens e pode editar as duas antes de confirmar: (1) para quem ainda espera resposta da loja e (2) para quem escrever depois do fechamento. Os textos valem só para aquele fechamento e ficam gravados no turno.
- Texto apagado volta ao padrão: nunca sai mensagem em branco. Só o Admin total pode marcar "Usar estes textos como padrão nos próximos fechamentos".
- Quem escrever URGENTE continua recebendo a confirmação do urgente. O alerta das 18h10 continua igual.

## 8.16.16 — RH: permissões do futuro ERP no painel

- O painel de Acessos mostra as nove permissões do ERP quando o backend RH as fornecer.
- O estado do identificador RH distingue pendência, conflito e ID preparado; a confirmação do vínculo com o ERP continua separada.
- O RH autorizado pode corrigir o nome no cadastro com ID preparado. O painel mantém o texto se o servidor recusar a edição.
- A publicação coordenada requer o backend RH 3.48. O painel não ativa a sincronização sozinho.

## 8.16.15 — Mensagens: botões do topo numa linha e WhatsApp das clientes do Instagram

- **Topo das Mensagens:** "Fechar atendimento online" e "Loja cheia: pausar o online" ficam lado a lado numa linha só. Quando um deles vira aviso (loja cheia ou online fechado), o aviso ocupa a linha inteira, como antes.
- **Ficha do cliente (Instagram):** campo "WhatsApp do cliente" logo abaixo do nome (formato 88 9 88888888). Ao salvar, a conversa do Instagram fica vinculada a esse WhatsApp, pelo mesmo vínculo de canais que já existia.
- **Conversa do Instagram:** embaixo do nome aparece "Incluir WhatsApp" em destaque, que abre a ficha. Depois de salvo, aparece o número. Também deixou de mostrar o código interno do Instagram como se fosse telefone.

## 8.16.14 — Assistente virtual: provador, roupa infantil e modelo maior (continua DESLIGADA)

- Fatos novos confirmados pelo Pablo: a loja tem provador (a assistente convida a cliente para vir experimentar) e vende roupa infantil.
- Modelo padrão passa a ser o Llama 3.3 70B: no ensaio de 30 perguntas o 8B inventou fatos e o 70B não (~29 neurons por resposta, dentro do teto diário).

## 8.16.13 — Aviso da loja cheia só para quem está esperando de verdade

- **Loja cheia:** o aviso agora vai só para quem escreveu HOJE e está esperando resposta. Quem escreveu ontem e hoje só recebeu o bom dia automático (sem responder) não recebe mais o aviso (caso da cliente que recebeu o aviso sem ter perguntado nada).
- Teste novo em `tests/worker_loja_cheia.js` cobre os dois casos.

## 8.16.12 — Assistente virtual da loja cheia (DESLIGADA) e ensaio de 30 perguntas

- **Assistente virtual (desligada até o Pablo aprovar):** com a loja cheia, depois do aviso da pausa, responde a cliente com a IA gratuita da Cloudflare (Llama 3.1 8B), só com os fatos confirmados da loja (horário, pagamento, mototáxi R$ 5, trocas, endereço, site). Nunca fala de preço, desconto, parcelamento, estoque, tamanho, reserva ou prazo; uma rede de proteção troca qualquer resposta arriscada por uma frase segura. Até 3 respostas por conversa por pausa, com teto diário de uso da IA.
- **Ensaio (Admin total, Mensagens → Mais → Automáticos):** "Rodar ensaio (não envia nada)" mostra as respostas para 30 perguntas típicas.
- Testes: novos `worker_assistente_loja_cheia.js` (57 ok) e `assistente_ensaio_ui.py` (28 ok); vizinhos sem mudança.

## 8.16.11 — Aviso de cliente esperando no WhatsApp com link e 🕒 automático depois do bom dia

- **Aviso pelo WhatsApp (pedido do Pablo):** além do push do app, os Admins totais e as encarregadas recebem pelo WhatsApp 1 um resumo das clientes esperando há mais de 30 min: nome, tempo, canal, responsável e um **link que abre a conversa em modo Espiar** (não marca como lida). Uma mensagem por rodada, no máximo 1 a cada 10 min por pessoa, até 8 clientes por mensagem. O eco não vira conversa. Desligado, online fechado ou loja cheia: não avisa.
- **Link direto:** `admin.html?app=mensagens&conversa=ID&espiar=1` abre a conversa em Espiar depois que o acesso é confirmado (sem sessão, abre depois do login).
- **🕒 depois do bom dia:** quando o bom dia da abertura sai, o acompanhamento entra sozinho: sem resposta em 2 h sai o lembrete; sem resposta por mais 2 h a conversa é encerrada por falta de resposta. Se a cliente responde, o 🕒 sai.
- Testes: `worker_ritmo_atendimento.js` 59 ok (16 novos), `worker_expediente.js` 129 ok (10 novos), novo `app_link_espiar_whats.py` 13 ok.

## 8.16.10 — Cadastro mais rápido, aviso de fotos verdadeiro e bom dia na Passagem de turno

- **Cadastro mais rápido:** a foto enquadrada sai por `canvas.toBlob` (fora da tela) e sobe direto da memória, sem converter de volta do texto; a foto da câmera é aberta fora da tela. Na simulação (celular lento, 8 fotos): preparar as fotos caiu de ~22 s para ~17 s, e o toque em Cadastrar responde em 3–4 s (antes a tela travava até 11–17 s). Envios guardados no aparelho continuam retomando como antes.
- **Aviso verdadeiro:** "Tudo certo! Pode salvar." só aparece com as fotos prontas; antes disso, "Preparando fotos 2 de 8… Pode salvar: o cadastro sai quando elas ficarem prontas."
- **Passagem de turno (Admin total):** "Bom dia de hoje (8h00): 5 enviados · 2 responderam · 3 ainda não".
- Testes: `worker_expediente.js` 119 ok, `cadastro_feedback_ui.py` 28 ok, `passagem_turno_ui.py` 22 ok, `enquadrar_cadastro.py` 67 ok, `pre_envio.py` 21 ok, `envios_retomar.py` 6 ok, `esteira_fotos_revisao_ui.py` 31 ok.

## 8.16.9 — Cadastrar produto: bola girando, etapas visíveis e todas as fotos no produto

- **Pedido da Karla (13/12):** ao tocar em Cadastrar não aparecia nada claro e parecia "mil anos". Agora o botão trava com a bola girando e mostra o passo ("Preparando fotos 7 de 8…"); a plaquinha de envio mostra "Enviando fotos x de 8…" com barra de progresso real, depois "Salvando produto…" e "✅ Pronto! Produto cadastrado".
- **Defeito corrigido:** tocando em Cadastrar antes de as fotos ficarem prontas, o produto era salvo só com parte delas (o resto caía no produto seguinte). Agora o cadastro espera e sai sozinho com todas.
- **Mais rápido:** até 4 fotos sobem ao mesmo tempo; a sessão do servidor de mídia é conferida ao abrir o formulário; as miniaturas saem só depois do cadastro; a foto é aberta direto do arquivo (35% mais rápido nesse passo).
- **Servidor de mídia:** gravar o contador de uso não derruba mais o envio (as 8 miniaturas com erro de 13/12).
- Testes: novo `cadastro_feedback_ui.py` (26 ok), `worker_midia_mini.js` 52 ok (4 novos), `midia_r2.py` 12 ok, `pre_envio.py` 21 ok, `cadastro_tipos.py` 17 ok, `envios_retomar.py` 6 ok, `esteira_ui.py` 323 ok.

## 8.16.8 — Fotos antigas do Instagram, app 2.7.4 (troca de usuário na hora) e medida só do site real

- **Fotos do Instagram:** a cada minuto, até 4 conversas do Instagram sem foto (cliente escrevendo nos últimos 30 dias) buscam a foto pela conversa no Zernio (`participantPicture`), 1 tentativa por dia; desliga com `msg_foto_ig = 0`. Conversas antigas sem o id do Zernio guardado continuam sem foto até a cliente escrever de novo.
- **App 2.7.4:** ao trocar de pessoa no app (PIN), as Mensagens passam na hora para a conta nova, inclusive a página guardada em segundo plano; a mesma pessoa renovando a sessão não recarrega. Precisa atualizar o app (Mais → Atualizar app).
- **Medida de abertura:** só é enviada do site real (tenkitermodas.com.br e o app); os testes automáticos estavam mandando medidas de teste para o servidor de produção (as recusas "401" do registro).
- Testes: `worker_mensagens_conversa.js` 572 ok (5 novos), `worker_app_medida.js` 14 ok, `medida_abertura_ui.py` 20 ok, `SessoesTest.kt` novo (CI do Android).

## 8.16.7 — Aviso de cliente esperando só aos 30 minutos

- **Aviso no celular (pedido do Pablo):** a loja passa a usar um único aviso, aos **30 min** sem resposta, para a responsável (ou a escala/quem está no app) **e** a gestão. Os tempos agora ficam na configuração (`msg_aviso_espera.faixas`); ligar/desligar mantém os tempos escolhidos.
- **Sem recusa em segundo plano:** a conferência de nomes do Google (tarefa de fundo) respondia "sem acesso" para quem não tem Configurações em todo carregamento; agora termina sem fazer nada para essas contas.
- Testes: `worker_ritmo_atendimento.js` 43 ok (4 novos); `worker_mensagens_conversa.js` 567, `worker_expediente.js` 113, `worker_sessao_cache.js` 56.

## 8.16.6 — Bom dia da abertura do jeito combinado

- **Quem recebe o bom dia ao abrir o online** (só conversas individuais): todas que receberam o "sentimos muito" no fechamento (inclusive quem escreveu depois ou marcou urgente) e todas que esperam resposta da loja, com ou sem responsável, com a última mensagem da cliente antes das 5h do dia da abertura (até 72 h). Quem escreveu de 5h em diante fica pendente normal, sem mensagem. Instagram só até 23 h depois da última mensagem da cliente.
- **Textos:** "Oi, bom dia! Já estamos abertos e à disposição. Posso continuar o seu atendimento? Você está disponível agora?" e, para quem marcou urgente, "Oi, bom dia! Já estamos abertos e vimos que seu atendimento é urgente. Podemos dar continuidade agora? Você está disponível?".
- **Depois do bom dia** a conversa sai de "Aguardando equipe" (também da contagem do app e do aviso de espera) até a cliente responder. Quando responde, volta no topo: URGENTE, depois "Respondeu ao bom dia" (etiqueta vermelha), depois "Escreveu à noite", depois o resto por maior espera. O destaque some na primeira resposta da equipe.
- **Lembrete de abertura às 8h10** (antes 7h45): se o online ainda estiver fechado, a encarregada e os Admins totais recebem mensagem no WhatsApp.
- Testes: `worker_expediente.js` 113 ok (26 novos), `expediente_ui.py` 80 ok.

## 8.16.5 — Mensagens mais compactas no celular e "Escreveu à noite" em vermelho

- **Tela mais compacta (pedido do Pablo):** no celular, a faixa do online fechado, o botão Loja cheia, Individuais/Grupos, a busca, os títulos das seções e os cards das conversas ficaram com menos espaço vazio e letras um pouco menores. Nada foi tirado e o toque continua com 44 px. No app, o Android aumenta a fonte; a compactação compensa só nos espaços.
- **"Escreveu à noite"** com o mesmo vermelho do URGENTE (essa mudança tinha ficado de fora da 8.16.4).

## 8.16.4 — Permissão "Disjuntor do online" dada no RH passa a valer

- A permissão que libera "Loja cheia" e "Abrir/Fechar atendimento online" (msg_disjuntor) existe no RH 3.44, mas o Apps Script do catálogo (4.35), de onde o servidor das Mensagens lê os acessos, não a conhece. Resultado: só o Admin total conseguia usar os botões. Agora, quem não a recebeu do catálogo é conferido no RH (fonte oficial dos acessos), com a resposta guardada 5 min por sessão. Falha do RH não concede nada.
- Etiqueta "Escreveu à noite" com o mesmo vermelho do URGENTE (texto branco), no tamanho de sempre.
- Testes: `worker_expediente.js` 87 ok (2 novos).

## 8.16.3 — Trocar de usuário apaga o que era da pessoa anterior; acesso novo vale em até 1 minuto

- **Troca de usuário (pedido do Pablo, 13/12):** quando a conta muda no aparelho (Trocar no app, outro login), o site apaga o que ficou guardado da conta anterior (permissões, telas, listas e cópias das Mensagens e da Esteira) e recarrega do zero. Ficam só os dados do aparelho e o que ainda não foi enviado (fila offline, envios e registros pendentes). Vale no painel, na Esteira e na Equipe (`mensagens-troca-conta.js`).
- **Acesso mudado no RH:** a conferência de acesso das Mensagens (`/msg/acesso`) passou a ser sempre ao vivo; a tela já reconfere a cada minuto. Ex.: tirar alguém do Mensageiro treino e pôr no oficial vale em até 1 minuto, sem sair e entrar.
- Testes: novo `troca_conta_ui.py` (7 ok); `worker_sessao_cache.js` 56 ok (novo: acesso ao vivo); `worker_mensagens_conversa.js` 567 ok.

## 8.16.2 — Sem aviso de "acesso" que aparecia sozinho

- Na loja (13/12), funcionárias viam "Seu acesso não permite esta ação. Fale com a gestão." com a lista parada. Vinha de consultas automáticas ao catálogo em segundo plano, para itens que a conta delas não usa. O aviso de permissão agora só aparece logo depois de um toque ou tecla da própria pessoa; consultas em segundo plano negadas ficam em silêncio (nada muda no que cada uma pode fazer).

## 8.16.1 — Vídeo enviado pelo site volta a abrir no WhatsApp do cliente

- Vídeo gravado no celular vem com o índice no fim do arquivo; enviado pela Wafly, o WhatsApp do cliente mostrava "algo errado com o arquivo de vídeo". Agora o servidor reorganiza o MP4 ao receber o anexo (índice antes dos dados e posições corrigidas), sem recodificar nem mudar a qualidade. Conferido com o vídeo real de 13/12: mesmos quadros e som (MD5 dos fluxos igual).
- Vídeos enviados antes da correção continuam com o arquivo antigo: para reenviar, anexe o vídeo de novo.
- Testes: `worker_mensagens_conversa.js` 567 ok (4 novos do vídeo).

## 8.16.0 — Atendimento online Aberto / Fechado e foto do cliente ampliada

- **Abrir e fechar o atendimento online** (Encarregado e Admin total, como a loja cheia; conferido no servidor). **Publicado desligado** (pedido do Pablo, 13/12): o botão não aparece, ninguém abre/fecha e nenhum alerta sai até liberar (cfg `msg_expediente_ativo = 1`). Sem uso, continua aberto como hoje.
  - **Fechar:** a janela mostra quantas clientes vão receber o aviso e pede confirmação. Recebem uma vez por dia, 5 por minuto, só conversas individuais abertas em que a última mensagem é da cliente, de hoje, e que não é só "ok/obrigada": "Oi! Sentimos muito por não termos conseguido concluir seu atendimento hoje. Nosso atendimento online já encerrou, e amanhã entraremos em contato o mais cedo possível. Se for urgente, responda com a palavra URGENTE que daremos prioridade." Fechar encerra a loja cheia sem o "Voltamos".
  - **Fechado:** funcionárias não enviam em conversas individuais (grupos liberados; Admin total liberado); agendadas individuais esperam a abertura; o aviso de cliente esperando fica em silêncio. Quem escreve recebe o fora do expediente uma vez; quem escreve "urgente" fica marcada URGENTE e recebe "Anotado! Sua mensagem ficou marcada como urgente e será uma das primeiras respondidas amanhã." O "amanhã" segue a próxima abertura.
  - **Abrir:** quem recebeu o aviso e não escreveu depois recebe "Bom dia! Já estamos à disposição 😊 Podemos continuar seu atendimento?" (Instagram só até 23 h depois da última mensagem da cliente).
  - **Fila:** URGENTE no topo, depois "Escreveu à noite", depois maior espera; vale até a primeira resposta da equipe.
  - **Esquecimento:** 10 min depois do fim do expediente ainda aberto, ou 15 min depois da abertura ainda fechado, a encarregada e os Admins totais recebem mensagem no WhatsApp 1 (uma por dia).
  - Registro em Automáticos ("Abertura e fechamento") e linha na Passagem de turno.
- **Foto do cliente:** tocar na foto amplia (sem abrir a conversa). A busca da foto do WhatsApp pergunta primeiro onde a Wafly responde.
- Testes: novos `worker_expediente.js` (85 ok, com a trava) e `expediente_ui.py` (78 ok, 390 e 1440); `worker_mensagens_conversa.js` 563 ok; `worker_loja_cheia.js` 68 ok; `worker_ritmo_atendimento.js` 39 ok; `mensagens_foto_perfil_ui.py` com o toque na foto.

## 8.15.0 — Ritmo do atendimento (placar e aviso de cliente esperando) e Esteira rápida ao voltar

- **Esteira rápida ao voltar:** ao voltar para Hoje ou Fotos, a tela mostra na hora a cópia guardada no aparelho (mesma conta, mesmo dia) e confere com o servidor em paralelo. Antes esperava a conferência ao vivo (3–5 s). Se a sessão caiu, o acesso mudou ou virou o dia, a cópia é apagada e a tela abre do jeito normal; cópia de outra conta nunca aparece.
- **Presença por minuto:** com a tela de Mensagens aberta e visível, o app registra um sinal por minuto (só minuto e se estava ativo; guardado 90 dias).
- **Placar do período** (Equipe e atividade → No período, para quem vê métricas): por pessoa, tempo no app, tempo ativo, espera do cliente (metade até / 9 em 10 até), respostas com mais de 15 e de 60 min, rajadas e maior intervalo sem resposta com cliente esperando; e a fila por hora.
- **Meu ritmo** (Mais): cada pessoa vê só os próprios números (filtro no servidor).
- **Aviso de cliente esperando:** no expediente, cliente sem resposta há 10 min gera aviso no celular do responsável (ou de quem está na escala do online); aos 20 min, também do Admin total. Uma vez por rodada de espera; espera bem mais antiga (abertura da loja, primeira execução) não dispara aviso; com a loja cheia pausada, não avisa. Interruptor em Respostas automáticas (Admin total). O placar fica guardado 2 min para não pesar no banco.
- **Fotos do WhatsApp:** a Wafly não estava mandando a foto junto da mensagem. Agora, a cada minuto, o servidor pede à Wafly a foto de até 4 conversas do WhatsApp sem foto (cliente que escreveu nos últimos 30 dias, mais recentes primeiro), no máximo 1 tentativa por conversa por dia; a foto é guardada na nossa mídia como as do Instagram. Desliga com `msg_foto_wafly = 0`.
- **Texto fora do expediente (pedido do Pablo, 12/12):** "Oi! Nosso atendimento funciona das 7h30 às 18h. Amanhã lhe responderemos!" e, em outro parágrafo, "Enquanto isso, veja as novidades pelo nosso site: tenkitermodas.com.br". O "Amanhã" continua acompanhando a próxima abertura (sábado à noite: "Na segunda lhe responderemos!").
- Testes: `worker_mensagens_conversa.js` 563 ok (busca pela API, sem repetir no mesmo dia, interruptor); `worker_ritmo_atendimento.js` 39 ok, `worker_esteira.js` 302 ok; novos `mensagens_ritmo_ui.py` e `esteira_retomada_rapida_ui.py`.

## 8.14.1 — Textos certos no fim de semana e na loja cheia

- **Fora do expediente:** o "Amanhã cedo" do texto padrão agora acompanha a próxima abertura: sábado depois das 18h vira "Na segunda cedo", de madrugada "Hoje às 7h30" e em feriado "No dia 26/12 cedo".
- **Loja cheia:** o aviso padrão não fala mais em assistente virtual (ela continua desligada até a aprovação): "Assim que liberar, a gente te responde por aqui." A etiqueta da conversa virou "Avisado: loja cheia".
- **Fotos do WhatsApp:** registro no servidor quando a Wafly não manda a foto do cliente ou o link falha, para achar a causa (no Instagram a foto já aparece).
- Testes: `worker_loja_cheia.js` 68 ok (novos: "Amanhã cedo" por dia), `worker_mensagens_conversa.js` 559 ok, `worker_msg_sistema.js` 27 ok.

## 8.14.0 — Modo loja cheia, fotos de perfil nas Mensagens e base do RH 3.44 (senha por código e automação do estágio)

- **Modo loja cheia (encarregado ou Admin total):** um toque pausa o atendimento online quando a loja lota. Quem escrever recebe um aviso educado (texto editável) e, ao retomar, quem foi avisado recebe a mensagem de volta. Enquanto pausado, respostas manuais esperam e o servidor recusa envio com aviso em português. Histórico das pausas (quantos foram avisados e quantos voltaram a falar) na aba "Automáticos" do Admin total.
- **Fora do expediente:** resposta automática ligada por padrão (7h30 às 18h, segunda a sábado) com o texto aprovado, enquanto a gestão não configurar outro.
- **Fotos de perfil:** a foto do WhatsApp ou do Instagram do cliente aparece na lista e na conversa (guardada na nossa mídia, carregada só quando aparece na tela).
- **Esqueci a senha por código no WhatsApp:** pronto no site e no servidor; passa a funcionar quando o RH 3.44 for publicado (até lá, o fluxo antigo continua igual). Admin total troca a senha só pela gestão; o código nunca aparece nas Mensagens.
- **Currículos:** ao mudar o status, a tela mostra o que mudou nos acessos (automação do RH 3.44).
- **Aba "Automáticos"** (Mais → Gestão, só Admin total): códigos de senha e boas-vindas enviados, respostas automáticas e pausas.
- Testes: `worker_mensagens_conversa.js` 559 ok; novos `worker_loja_cheia.js` (63), `worker_msg_sistema.js` (27), `loja_cheia_ui.py`, `mensagens_foto_perfil_ui.py`, `recuperar_senha_codigo_ui.py` (27) e `rh344_automaticos_ui.py`.


## 8.13.0 — Conversa abre no fim, Equipe e atividade pelo período, fila por maior espera, Vendeu em primeiro e número certo no app (2.7.3)

- **Conversa abre no fim:** às vezes a conversa abria no topo (a rolagem acontecia antes de a tela ficar visível no celular). Agora fica presa na última mensagem enquanto fotos, vídeos e áudios carregam, e só solta quando a pessoa rola com o dedo, a roda do mouse ou o teclado.
- **Equipe e atividade:** o bloco "Agora" mostra só quem abriu as Mensagens dentro do período escolhido (Hoje, 7 ou 30 dias), mais quem está on-line. Nomes iguais com números diferentes ganham o final do número.
- **Aguardando equipe:** ordenada por maior espera (mais antiga primeiro), com "⚠ Esperando há X min" em destaque a partir de 10 minutos.
- **Encerrar:** "Vendeu" aparece primeiro, em destaque, com um toque. O foco continua em "Concluído", para um Enter sem querer não registrar venda.
- **App 2.7.3:** o número de Mensagens no painel do app passa a contar só conversas individuais abertas com não lidas (vinha da cópia do celular e somava grupos: mostrava 39 quando eram 4). Novo campo `individuais` em `/msg/contagem`; sem ele, o app conta só individuais abertas da cópia local.
- Testes: `worker_mensagens_conversa.js` 545 ok; novos `mensagens_abre_no_fim_ui.py` (falha na 8.12.1) e `mensagens_aguardando_espera_ui.py`; `mensagens_encerrar.py`, `janelas_sem_estouro.py`, `mensagens_lista_secoes_ui.py` e `mensagens_gestor_ui.py` sem falhas; `ContadoresTest.kt` novo (roda no CI do Android).

## 8.12.1 — Transcrição de áudios não fica mais parada durante o dia

- Em 10/12 os áudios pararam de ser transcritos às 8h33. Causa: o dia da cota da Cloudflare vira às 21h em Fortaleza, e de madrugada o histórico (áudios antigos desde 25/10) podia usar o teto inteiro (3.000); quando a loja abria, não sobrava cota até as 21h.
- Agora o histórico para na reserva de 1.500 também de madrugada, e os áudios do dia podem ir até 6.000. A contagem continua pessimista (mínimo de 10 s por áudio): o uso real medido na Cloudflare ficou em cerca de 43% do reservado (09/12: 964 reais para 1.790 reservados; 10/12: 1.280 para 2.996), e só a transcrição usa Workers AI (a Fotos IA usa o Gemini), longe dos 10.000 grátis. Com a correção no ar, a fila retoma sozinha (até 3 áudios por minuto).
- Testes: `worker_mensagens_conversa.js` 535 ok (novos: de madrugada o histórico para na reserva e o áudio recente continua sendo transcrito).

## 8.12.0 — Triagem no Painel da Esteira e passagem de turno na Gestão (só Admin total, só leitura)

- **Triagem (AUD-0008):** novo cartão no Painel da Esteira (que já é só do Admin total). "Fotos para fazer" com filtros Mais de 7 dias, por origem (Reativação, Pedida…) e Todas, das mais antigas para as mais novas; "Conferências para resolver" com o último registro de cada produto em 30 dias, separado em Não achei na loja, Estoque diferente e Tamanho ou cor mudou. Só filtra e abre o cadastro: não grava, não muda estoque, e estoque vazio continua "não informado".
- **Passagem de turno (AUD-0012):** cartão na Gestão só para o Admin total, com conversas esperando (e sem dono), retornos das próximas 12 h, envios sem confirmação em 24 h, fotos com mais de 7 dias e produtos "não achei". Só contagens das filas existentes (rota `/esteira/turno`, barrada no servidor para quem não é Admin total); sem fila nova e sem texto de conversa. Mostra o último resultado guardado na hora e só redesenha se mudou.
- **Exportar conversas no app Android (pedido do Pablo, 10/12):** no app, "Gerar arquivo" dizia "Arquivo pronto" e nada era salvo, porque o WebView não baixa arquivo montado na página (não era permissão). Agora, no app, o servidor guarda o arquivo por até 10 minutos num link de uso único e o aviso mostra **Baixar arquivo**: o toque abre o navegador do celular, que salva em Download. No navegador comum nada muda. O pedido do link exige Admin total; o link vale uma vez e some.
- **Piloto de padrão (3B):** os dois cartões novos usam alvo de toque de 44 px, foco visível e estado marcado nos filtros. Telas do funcionário não mudaram.
- Testes: `worker_esteira.js` 302 ok (7 novos: triagem por origem/idade/tipo, produto reconferido sai, turno só Admin total, nada gravado), `esteira_ui.py` 323 ok (6 novos em 390 e 1440), `passagem_turno_ui.py` novo (16 ok: Admin vê, demais não veem nem pedem, segunda abertura sem esperar o servidor), `worker_mensagens_conversa.js` 533 ok (5 novos do link: corpo sem arquivo, baixa sem sessão como anexo, uso único 410, link inventado 404/410, pedir exige Admin total), `mensagens_exportar_ui.py` com o caso do app (botão de 44 px, link https em outra janela, sem download interno).

## 8.11.0 — Relatório semanal de 09/12: sessão fora do endereço, Treinamentos por conta e envios sem repetição

- **Edição em lote (AUD-0006, P0 preventivo):** o atalho do catálogo levava a sessão e o telefone no endereço do Admin, e o Admin adotava essa sessão. Agora o endereço leva só a seleção e a ação; o Admin apaga parâmetros antigos de sessão logo ao abrir (sem adotar nem guardar) e só age depois da sessão validada, com a lista carregada, com ação da lista permitida e visível para a conta. "Marcar novidade" (grava direto) pede confirmação.
- **Treinamentos (AUD-0007):** o conteúdo protegido passa a valer só para a conta e a "geração" em que foi pedido. Resposta atrasada de outra conta (ou de antes de sair) é descartada; sair limpa lista, metadados, configuração de prova e títulos. No servidor protegido, lista vazia mostra "Nenhum manual disponível" (nunca os manuais-semente) e falha de carga mostra erro.
- **WhatsApp (AUD-0003):** um envio lógico = um pedido à Wafly. O 503 não dispara mais nova tentativa automática; fica "sem confirmação" para a pessoa conferir antes de reenviar.
- **Status (AUD-0010):** só repete com outro requestId quando a Wafly diz `publicationAttempted: false`. Sem o campo, nulo ou true, fica pendente com o mesmo requestId e a fila consulta o recibo.
- **Gestão (AUD-0011):** "toques" virou "Interesses por produto": cada produto da seleção enviada ao WhatsApp conta 1. Os números e o Apps Script não mudam.
- Testes: `lote_sessao_fora_url.py` novo (8 ok; falha na 8.10.1), `treinamentos_troca_conta.py` novo (6 ok; 3 falhas na 8.10.1), `worker_wafly.js` 46 → 52 ok (matriz false/ausente/nulo/true nos dois canais), `worker_mensagens_conversa.js` 528 ok (503 = um único pedido).

## 8.10.1 — Instagram Direct pela API v2 do Zernio (a v1 fica de reserva)

- O Zernio lançou a API v2 (e-mail de 09/12; v1 com suporte até 07/03/2027). Agora o Worker usa a v2 (`https://api.zernio.com/v2`, mesma chave) para conferir a conta, ler a conversa e as mensagens (story respondido, @ e foto da candidata) e **enviar** (`POST /messages` com `conversationId` e `Idempotency-Key`; depois de 24 h repete com `HUMAN_AGENT`).
- Volta segura para a v1: leitura volta em qualquer falha; envio só volta quando a v2 recusa o formato do pedido (400/422 de campo, 404/405/410), nunca em queda ou 5xx, para não mandar a mesma mensagem duas vezes. A versão usada no último envio fica em `cfg.zernio_api_envio` (sem dados do cliente).
- O aviso de mensagens novas (webhook) continua na v1: a v2 ainda não documenta `message.received`/`message.sent` nos avisos dela. Fica para o próximo passo, antes de 07/03/2027.
- Testes: `worker_mensagens_conversa.js` 508 ok (era 505: envio pela v2 com Idempotency-Key, v2 recusa → sai pela v1 uma vez só, v2 fora do ar → não repete); `worker_instagram_janela.js` com o envio da v2.

## 8.10.0 — Transcrição de áudios (IA grátis da Cloudflare, com teto próprio)

- Áudios das conversas com clientes (recebidos e enviados) são transcritos sozinhos pelo Whisper Large v3 Turbo do Cloudflare Workers AI (`@cf/openai/whisper-large-v3-turbo`, português, filtro de voz e vocabulário da loja). A fila roda no cron de cada minuto (até 3 áudios por minuto, mais novos primeiro); o texto aparece embaixo do áudio ("Transcrição") e chega ao vivo. Nada provisório enquanto espera.
- Grupos internos: só sob demanda, pelo botão **Transcrever** no áudio. Áudio que falhou ganha **Transcrever de novo**.
- Cota: a conta tem 10.000 neurons grátis por dia (zera 21h em Fortaleza), dividida com a Fotos IA. A transcrição tem teto próprio de 3.000 neurons/dia (contagem pessimista: mínimo de 10 s por áudio, 46,63 neurons/min) em `msg_transc_uso`. Novembro inteiro deu ~450 min (média 15 min/dia, pico 49). Se a cota da conta acabar, o dia é marcado como esgotado e a fila espera a virada. Áudios acima de 10 min ficam para o botão (até 30 min).
- Histórico: áudios de clientes desde 25/10 entram com a folga do dia (até 1.500 neurons de dia; até o teto das 21h às 6h).
- Exportação: coluna `transcricao_audio` (CSV/JSON) e «…» no TXT; anonimizar também limpa a transcrição.
- Desligar: `cfg msg_transcrever = '0'` (fila e botão param). Esquema `20261209-transcricao-1`: colunas `transcricao`, `transc_estado`, tabela `msg_transc_uso`, índice `ix_msg_transc_fila (transc_estado, tipo, enviada_em)`.
- Revisão independente (Codex): reserva da cota agora é atômica no SQL (duas execuções nunca passam do teto); áudio sem duração tem o custo estimado pelo tamanho do arquivo; a cada 10 min os áudios de grupo saem da fila automática (`manual`) e os sem arquivo há 1 dia viram `sem_arquivo`, para a consulta de cada minuto continuar pequena; limite momentâneo (429) devolve o custo e tenta no minuto seguinte, sem travar o dia.
- Testes: `worker_mensagens_conversa.js` 525 ok (fila, prioridade do recente, grupo fora, teto, cota esgotada, erro legível, botão, desligar, exportação, login); `mensagens_transcricao_ui.py` novo (320/390/1440, axe).

## 8.9.1 — Correções da auditoria de 09/12 (Direct, WhatsApp 503, troca de conta) e exportação anonimizada

- **Direct (AUD-0001):** antes, qualquer "24" no erro do Instagram/Zernio (código, id, horário) virava "já passaram mais de 7 dias" e a equipe desistia sem motivo. Agora só frases de prazo da Meta/Zernio contam, e "mais de 7 dias" só aparece quando a data da última mensagem do cliente confirma; dentro dos 7 dias a tela diz que o Instagram recusou por prazo e sugere tentar de novo ou responder pelo app. Queda de rede/servidor do Zernio é tratada antes ("sem confirmação"). A conversa passou a carregar `ult_entrada_em` no envio (o aviso de 7 dias do Zernio nunca tinha essa data).
- **WhatsApp 503 (AUD-0003):** um 503 não prova que a Wafly não processou. Antes: até 3 POSTs e "NÃO foi enviada". Agora: no máximo 1 nova tentativa, só quando o 503 volta rápido (recusa do portão), e o resultado é "sem confirmação — confira no WhatsApp antes de tentar de novo". Evita mensagem repetida ao cliente.
- **Troca de conta (AUD-0005):** em `nav.js`, a resposta de sessão que chega depois de trocar de conta (ou sair) é ignorada; antes podia gravar as permissões da conta anterior no aparelho para a conta nova (reproduzido no teste na versão 8.9.0). O servidor sempre conferiu as permissões; o efeito era só na barra.
- **Exportação:** todas as partes descrevem o instante da parte 1 (`teto` = maior id no início); mensagem que chega durante a exportação fica para a próxima, sem faltar nem sobrar entre as partes. Nova opção **Anonimizar** (LGPD, para levar o arquivo a ferramentas de fora como o NotebookLM): cliente vira "Cliente <nº>", participante de grupo vira "Participante N", e telefone, e-mail, CPF, cartão de contato e localização saem do texto; o nome do arquivo leva "anonimo".
- Testes: `worker_mensagens_conversa.js` 505 ok (prazo do Direct com cliente recente/8 dias/erro com "24", 503 com 2 pedidos no máximo e "sem confirmação", teto, anonimização); `nav_sessao_trocada_ui.py` novo (falha na 8.9.0, passa na 8.9.1); `mensagens_exportar_ui.py` ampliado (Anonimizar e teto na continuação).

## 8.9.0 — Exportar conversas: filtro primeiro, atalhos de período, continuação por partes e registro para auditoria

- "Tudo (CSV, três canais)", "Tudo (JSON)" e "Este canal" no menu Mais agora abrem a tela de exportação (antes rodavam direto e sempre paravam em 20 mil). A tela já vem com "7 dias" marcado. "Exportar esta conversa" continua baixando direto.
- Tela compacta: Canal e Formato lado a lado; atalhos **Hoje, 3 dias, 7 dias, 1 mês, 3 meses**; De e Até na mesma linha. Mexer na data à mão desmarca o atalho.
- Quando passa de 20 mil, o aviso diz **onde parou** (mensagem #id, contato, canal, data/hora) e quantas faltam; a tela volta com "Gerar parte 2 (continua dali)", que começa exatamente na mensagem seguinte (sem repetir nem pular). Mudar qualquer filtro volta a ser arquivo novo. O próprio arquivo TXT/JSON também traz o aviso de onde parou; o nome do arquivo leva o período e a parte.
- Registro para auditoria: o CSV ganhou `id_mensagem`, `atendente` (nome de quem da equipe enviou; "automática"; "pelo celular" quando foi enviada direto no aparelho), `midia` (foto/áudio/vídeo com duração, formato e se o arquivo está guardado) e `respondendo_a` (a que mensagem a resposta ou a reação se refere: #id, cliente/loja, tipo e trecho; ou story/status). O TXT para IA mostra `#id`, "Loja · Nome" e uma linha `↪` com a mensagem respondida. JSON idem.
- Reações do WhatsApp passam a guardar a mensagem que recebeu o emoji (`reaction.referencedMessage.messageId`); antes ficava só o emoji. Vale para reações novas.
- Testes: `worker_mensagens_conversa.js` (resposta citada, reação, continuação em 6 partes sem repetir/pular, id inválido) e `mensagens_exportar_ui.py` novo (320/390/1440, axe).

## 8.8.6 — Status do WhatsApp: recusa do conversor da Wafly tenta de novo sozinha

- Em 08/12, a partir do fim da tarde, a Wafly recusou todos os vídeos do Status 1 e 2 (HTTP 422 `INVALID_STATUS_MEDIA`, "não foi possível preparar a mídia", `publicationAttempted=false`). Os vídeos estavam dentro dos limites (MP4 H.264 + AAC, 8 a 25 s, até 9,4 MB) e eram idênticos em formato aos que a própria Wafly aceitou às 14h49; o Grupo publicou os mesmos arquivos. A falha é do conversor da Wafly, não do vídeo.
- Agora essa recusa não vira mais erro "corrija a mídia": a postagem volta para a fila e tenta de novo sozinha a cada 15 min, com outro requestId (`-r11`, `-r12`…; seguro porque nada foi publicado), até 8 vezes (~2 h). Depois disso vira erro com "Repostar". Recusa 422 sem esse código continua como antes.
- Registro `tk_wafly_midia_recusada` (postagem, requestId, tentativa) para mostrar à Wafly.
- Testes novos em `worker_wafly.js` (Status 1 e 2, requestId novo, limite de tentativas).

## 8.8.5 — WhatsApp: quedas da Wafly não viram mais "sem confirmação"

- Na manhã de 07/12 a Wafly (WhatsApp 1 e 2) caiu várias vezes (HTTP 503 e lentidão de 20 s+). Quando a Wafly responde 503, a mensagem com certeza não saiu: o servidor agora tenta de novo sozinho (após 1 s e 3 s) e, se continuar fora, avisa "NÃO foi enviada — tente de novo ou responda pelo celular" em vez de "Sem confirmação". Lentidão ou 502/504 continuam "sem confirmação" (podem ter saído).
- Registro `tk_wafly_envio` (canal, código HTTP e tempo, sem número nem texto) para medir as quedas e mostrar à Wafly.
- Teste novo em `worker_mensagens_conversa.js` (3 tentativas, nada gravado como incerta).

## 8.8.4 — Instagram: aviso certo quando o Instagram recusa fora da janela

- Mensageiro (Instagram pelo Zernio): quando o Instagram recusava a resposta (HTTP 403, por exemplo conversa com mais de 7 dias), aparecia "O Zernio não aceitou a chave", o que dava a impressão de que a conexão tinha caído. Agora só aparece "chave" quando a chave é recusada de fato (401); fora da janela aparece o aviso dos 7 dias, e nos demais casos pede para responder pelo app do Instagram.

## 8.8.3 — Rascunho da conversa da Equipe e app 2.7.2 mais leve (pendências da auditoria de 06/12)

- **Equipe:** o texto que estava sendo escrito numa conversa não some mais ao voltar para a lista e reabrir. Fica só na memória da tela (como os outros rascunhos da Equipe), some ao enviar e ao trocar de pessoa.
- **App 2.7.2:** ao fechar a tela do Mensageiro, a página guardada não segura mais a tela antiga na memória do celular; os controles da tela são reinstalados ao abrir de novo.
- Testes: `equipe_ui.py` ganhou o caso do rascunho (falha no código antigo, passa no novo).

## 8.8.2 — Auditoria de domingo, lote 2: Equipe sem envio em dobro, fila de lotes por pessoa, fotos da Esteira completas, app 2.7.1

- **Equipe:** quando a sessão era renovada no meio de um envio, a mensagem/tarefa podia ser criada **duas vezes**. Agora uma resposta válida vale e só repete se a antiga foi recusada. Anexos reabertos reaproveitam o arquivo já baixado (menos dados e memória).
- **Fila de lotes (juntar/separar):** em celular compartilhado, o lote pendente de uma pessoa não roda mais com a conta de outra (guarda só uma impressão do número, nunca o telefone). Voltar a internet agora retoma de verdade os lotes que pararam sem rede.
- **Esteira — revisão de fotos:** "Adicionar fotos" espera terminar de conferir as fotos recém-escolhidas; antes parte da seleção podia ficar de fora.
- **Processador de vídeos:** se não conseguir registrar uma falha, segue para o próximo vídeo em vez de parar a fila.
- **App 2.7.1:** com o celular bloqueado por PIN, ninguém remove pessoas nem muda o tempo de bloqueio sem destravar.

## 8.8.1 — Auditoria de domingo (06/12): dependências sem alerta, vídeos e conversão sem corrida, diagnóstico de falhas

- **Dependências do Worker de Mensagens:** wrangler 4.156.0 → 4.171.0 e versões corrigidas de undici, ws e sharp (via `overrides`); `npm audit` passou de 5 alertas altos para 0. O miniflare 5 (beta) foi descartado porque muda a API usada pelo teste de tempo real.
- **Vídeos (Postagens → Vídeos):** reenviar um vídeo que deu erro agora reserva o trabalho antes de apagar a tentativa anterior (dois toques seguidos não apagam as partes novas) e já acorda o processador na hora; a limpeza automática de 24 h não apaga mais um vídeo que está sendo processado.
- **Conversão externa (FreeConvert):** trava atômica no banco impede duas cobranças quando a mesma sessão confirma em duas abas; a trava é liberada se o FreeConvert recusar.
- **Diagnóstico:** falhas internas do servidor (HTTP 500) passam a registrar categoria e um trecho mascarado da causa (`tk_falha_interna`, sem números, e-mails ou chaves), para achar a origem dos ~250 erros 500 vistos em 48 h nas Mensagens.
- Testes: `worker_video_preparo.js` ganhou o caso da limpeza (falha no código antigo, passa no novo).

## 8.8.0 — Equipe ao vivo, aviso de atualização do app (2.7.0) e "Anexos aguardando" só para a gestão (fases C, F e E da auditoria de 30/11)

- **Equipe ao vivo:** canal próprio da Equipe na Cloudflare (Durable Object `EquipeAoVivo`, binding `EQ_EVENTOS`, protocolo `tk-eq`, segredo `eq_eventos_segredo`), separado do canal das Mensagens. Toda escrita da Equipe que deu certo avisa na hora quem está com a Equipe aberta; o socket só leva `{tipo, seq}` e a tela busca o que mudou pelas rotas normais (com a permissão de cada pessoa). Ticket assinado, de uso único, 5 min, só com acesso à Equipe. Com o canal ligado, a consulta periódica vira reconciliação (lista 90 s, conversa 15 s); sem ele, tudo como antes. Tela escondida fecha o canal; canal caído reconecta sozinho.
- **App 2.7.0:** aviso de atualização no painel — vermelho e obrigatório abaixo da versão mínima (`android/minimo.json`, publicado pelo site), convite discreto quando há versão nova; tela própria de atualização (baixa, confere e instala como antes).
- **Mensageiro:** "Anexos aguardando" (mídia de cliente que a origem ainda não entregou; o servidor repete sozinho e arquiva) só aparece para quem configura as Mensagens. "Mensagens guardadas" continua para todos.
- Fronteira: teste e documento cobrem também o canal ao vivo (classe, binding, segredo e protocolo de cada módulo).
- Testes: novo `worker_equipe_aovivo_runtime.cjs` (Worker real + Durable Object no Miniflare: permissão, origem, assinatura, replay, protocolo, canal separado, aviso sem conteúdo, escrita avisando); novo `equipe_aovivo_ui.py` (aviso atualiza lista e conversa na hora, reconexão, tela escondida); `mensagens_saude_entrada.py` com o caso da atendente; `AtualizacaoTest` (app).

## 8.7.1 — Mensageiro e Equipe separados de vez; fila do Mensageiro sem aviso falso (fases 2 e 4 da auditoria de 30/11)

- **Fronteira travada no CI:** `docs/ia/fronteiras-mensageiro-equipe.md` (quem é dono de quê) e `tests/fronteiras_mensageiro_equipe.py`, que reprova se a Equipe gravar a sessão, chamar rotas do Mensageiro (ou vice-versa), misturar as listas de rotas rápidas ou usar a conferência guardada do outro módulo.
- **Fila do Mensageiro (relato do Pablo, 30/11: "Uma mensagem guardada neste aparelho não foi enviada" depois de recarregar, e a mensagem tinha saído):** falha passageira (sem rede, conta trocando de código) não marca mais "não enviada": a mensagem volta para a fila e sai sozinha (o servidor não duplica pelo `idLocal`). Erros desse tipo já guardados no aparelho também voltam a tentar.
- Testes: `mensagens_fila_ui` com o caso do erro de sessão guardado (sai sozinha uma vez, sem aviso falso); novo teste de fronteira.

## 8.7.0 — Comunicado IMPORTANTE e URGENTE; publicar sem esperar; app 2.6.9 (fase 3 da auditoria de 30/11)

- **Decisão do Pablo (30/11):** dois níveis além do normal. **Importante** não trava: fica em destaque (laranja) no painel do app e no topo da Equipe. **Urgente** trava o app até a pessoa confirmar que leu (ou registrar uma dúvida); escolher Urgente pede uma segunda confirmação de quem publica.
- **Worker:** nível na coluna `importante` (0 normal, 1 importante, 2 urgente; antigos continuam valendo). `/equipe/contagem` traz o urgente primeiro, com texto, autor e se a pessoa já registrou dúvida. Aviso no celular com "🚨 URGENTE" (toca mesmo fora do horário). Publicar aceita `idLocal`: repetir o envio devolve o mesmo comunicado (nunca duplica).
- **Equipe (site):** seletor Normal / Importante / Urgente (com confirmação); **publicar em segundo plano** — a tela libera na hora com o cartão "Publicando…", repete sozinha em falha de rede e, se não der, o texto volta ao formulário. Cartão urgente em vermelho. "Tenho uma dúvida" vindo do app abre o campo da dúvida.
- **App 2.6.9:** tela nativa de leitura obrigatória do URGENTE (abre no painel e antes de qualquer área; Voltar não sai; "Li e entendi" ou "Tenho uma dúvida"); painel com o urgente em vermelho; a contagem da Equipe vem primeiro (não espera a Esteira) e é renovada quando chega notificação da Equipe; rodapé do painel mostra a versão do app; o código da sessão só troca perto de vencer (mesma regra do site).
- Testes: `worker_equipe` 180 ok (níveis, idLocal, dúvida libera a trava, rebaixar); `equipe_ui` 244 ok (segunda confirmação, "Publicando…" com servidor lento, cartão vermelho); novo `UrgenteTest` (app).

## 8.6.3 — Sessão estável: Mensageiro e Equipe sem esperar o Apps Script (fase 1 da auditoria de 30/11)

- **Causa de fundo (auditoria 30/11):** cada conferência de sessão no Apps Script devolve um código novo (prazo de 30 dias contado daquele segundo) e as telas gravavam esse código. O servidor guarda a conferência pelo código: código novo = nova ida ao Apps Script (~3 s), Mensageiro reiniciando e o app recarregando.
- **Site (`common.js`):** regra única `sessaoPrecisaTrocar` — depois de uma conferência, o código guardado só é trocado quando o atual está a menos de 7 dias de vencer (ou não é tk3). Login e troca de conta continuam gravando direto. `treinamentos.html` segue a mesma regra.
- **Worker:** Mensageiro e Equipe usam a conferência guardada no D1 em toda rotina (leituras e escritas), cada módulo com a SUA chave (`eq-sessao-v1`, `msg-sessao-v1`; Esteira continua `est-sessao-v1`). A lista de rotas do Mensageiro não tem mais rotas da Equipe. Só `/equipe/config` e as ações de configuração do Mensageiro conferem sempre ao vivo. Sessão ou acesso que caiu continua invalidando a linha (revalidação em segundo plano a cada 30 s).
- **Apps Script (Cofre, publicação manual):** catálogo 4.35 e RH 3.43 devolvem o MESMO código enquanto faltarem 7 dias ou mais (`acSessaoEstavel_`, bandeira `sessaoEstavel`).
- Testes: novo `tests/sessao_estavel.js` (simula o Apps Script real trocando o código: falha na 8.6.2, passa agora); `worker_sessao_cache` com Mensageiro e Equipe em linhas próprias; `worker_mensagens_rapido` com "cache frio" incluindo o D1.

## 8.6.2 — App 2.6.8: enviar mensagem não recarrega mais o Mensageiro

- **Relato do Pablo (30/11):** ao enviar uma mensagem, a tela ficava cinza, recarregava e aparecia "Uma mensagem guardada neste aparelho não foi enviada" (a mensagem tinha saído).
- Causa (app Android): a renovação da sessão depois do envio fazia o app reconferir o acesso; ao confirmar o acesso, o app avisava "a pessoa mudou" e o Mensageiro recarregava a página inteira.
- Correção: confirmar um acesso que já se supunha não avisa as telas; e o Mensageiro só recarrega se a pessoa que está usando trocou ou perdeu o acesso. O acesso continua conferido por sessão (regra de segurança mantida).

## 8.6.1 — URGENTE: Mensageiro reiniciando em ciclo

- **Relato do Pablo (30/11, horário de pico):** o Mensageiro ficava reiniciando ("Atualizando acesso…", "Carregando…", "Seu acesso não permite esta ação") para atendentes e para a gestão.
- Causa (introduzida na 8.5.4): a Equipe, ao tentar renovar a sessão, regravava no aparelho a sessão guardada pelo app (às vezes antiga) mesmo havendo uma sessão válida; o Mensageiro, ao ver o token mudar, reiniciava tudo e renovava de novo — as duas telas trocavam a sessão em ciclo.
- Correção: a Equipe só usa a sessão do app quando não há nenhuma sessão no aparelho; e o Mensageiro não reinicia mais quando só o token da MESMA pessoa muda (troca de pessoa continua reiniciando).
- Testes: `equipe_sessao_ui.py`, `mensagens_revogacao_ui.py`, `mensagens_acesso_equipe.py`, `app_mensagens_acesso_lento.py` ok.

## 8.6.0 — Equipe: auditoria e recursos que faltavam nas conversas e tarefas

- **Pedido do Pablo (30/11):** auditoria do módulo Equipe inteiro e implementação do que faltava, comparando com apps de comunicação de equipes de loja (Connecteam, Beekeeper, Zenzap, WorkJam).
- **Reações** nas mensagens (👍 ❤️ 😂 😮 🙏 ✅): tocar na mensagem mostra as reações rápidas; embaixo aparece "👍 2" (tocar de novo tira a sua; segurar o dedo/mouse mostra quem reagiu).
- **Editar a própria mensagem** nos primeiros 15 minutos (aparece "editada") e **excluir** (a própria, ou a gestão nos grupos): fica "🚫 Mensagem apagada" para todos; a foto/vídeo/áudio deixa de ser servido.
- **Mudanças chegam sozinhas:** reação, edição e exclusão numa mensagem antiga aparecem para quem está com a conversa aberta, sem recarregar.
- **✓ / ✓✓ no privado:** a mensagem fica com ✓✓ verde quando a outra pessoa abriu a conversa.
- **"Novas mensagens":** ao abrir uma conversa, a tela marca e leva até a primeira mensagem que a pessoa ainda não tinha visto.
- **Buscar nesta conversa** (🔍 no topo).
- **Tarefas:** a gestão **edita** a tarefa (título, detalhe, para quem, prazo, repetição, foto de prova) sem apagar e recriar; excluir tarefa some na hora, sem recarregar.
- Testes: `worker_equipe.js` 169 ok; `equipe_ui.py` 229 ok; `equipe_sessao_ui.py` 5 ok.

## 8.5.7 — Equipe não se refaz sozinha: digitar, excluir e falha passageira

- **Relato do Pablo (30/11):** ao excluir um comunicado a tela recarregava; ao começar um novo, ela se refazia várias vezes e o que estava sendo escrito sumia.
- **Excluir** (comunicado ou dúvida) tira o item da tela na hora, sem recarregar; o servidor confirma por trás e, se não der, o item volta com o aviso.
- **Digitando:** a atualização automática não redesenha a tela enquanto um campo está em uso (o teclado não fecha, nada some); a novidade aparece quando a pessoa sai do campo.
- **Falha passageira de sessão** com a mesma conta não apaga mais a tela, o rascunho nem as dúvidas: avisa e tenta de novo. Só limpa quando a conta saiu, mudou de pessoa ou o acesso foi retirado.
- Testes: `equipe_ui.py` 220 ok (3 novos falham na versão anterior); `equipe_sessao_ui.py` 5 ok.

## 8.5.6 — Avisos da Equipe escritos no painel do app (app 2.6.7)

- **Pedido do Pablo (29/11):** comunicado importante passava despercebido; só havia um número no ícone da Equipe. "Não pode ter desculpa de que, como não entrou na Equipe, não soube do comunicado."
- **Painel do app (o dos ícones), logo abaixo de quem está usando:** até 4 avisos escritos — 📌 **IMPORTANTE · título** (faixa laranja), 📢 comunicados a confirmar e 💬 conversas com mensagens novas (Geral, Gestão ou privado: nome e quantas, nunca o texto, porque o celular é compartilhado). Toque abre direto o comunicado ou a conversa. Pinta na hora com o último guardado da pessoa e troca só se mudou.
- Servidor: `/equipe/contagem` devolve `avisos` (comunicados não confirmados, importantes primeiro; conversas com novas). Quem publicou não recebe aviso do próprio comunicado; quem não está na Gestão não recebe aviso dela.
- Equipe: comunicado **importante ainda não confirmado** vem aberto e em destaque (fundo laranja claro); o link `equipe.html?comunicado=ID` abre aquele comunicado expandido.
- Testes: `worker_equipe.js` 152 ok; `equipe_ui.py` 216 ok. App: compila e testa no CI (APK 2.6.7 publicado na atualização automática ao mesclar).

## 8.5.5 — Equipe compacta (tudo recolhido, toque abre) e abertura mais rápida

- **Pedido do Pablo (29/11):** a Equipe demorava até mostrar o conteúdo final e ocupava muito espaço.
- Mais rápido: as leituras da Equipe usam a mesma conferência de sessão guardada da Esteira (até 10 min, revalidada em segundo plano), em vez de esperar ~3 s do Apps Script a cada abertura. As dúvidas vêm junto no mesmo pedido do início (antes num segundo pedido, e a tela "pulava" quando chegavam); continuam sem ser guardadas no aparelho.
- Compacta: comunicados e dúvidas começam **recolhidos** — título, quem/quando e uma etiqueta de situação ("Confirmar", "✔ Confirmado", "1/3 confirmaram", "Aguardando a gestão"…), e a dúvida mostra uma linha de resumo. Tocar no título ou no resumo abre o texto e as ações; o que foi aberto continua aberto quando a tela se atualiza.
- "+ Nova" (dúvida) e "+ Novo" (comunicado) viraram botões pequenos ao lado dos títulos, em vez de cartões inteiros.
- Testes: `worker_equipe.js` 147 ok; `equipe_ui.py` 214 ok (novo bloco "Compacto"); `worker_sessao_cache` 49 e `worker_esteira` 295 sem falha.

## 8.5.4 — Equipe abre direto, sem "Entre na sua conta" falso

- **Relato do Pablo (29/11):** a Equipe abria com "Entre na sua conta" mesmo com a conta conectada; era preciso passar pela Gestão para voltar e ver o conteúdo, e demorava.
- Antes de pedir login, a tela agora tenta sozinha: repete com a sessão nova se ela mudou durante o pedido, pergunta ao app quem está usando e confere/renova a sessão no servidor. Só pede para entrar se a sessão for inválida de verdade.
- Quando a conta entra ou muda depois que a tela abriu, a Equipe recarrega sozinha.
- "Entrar na minha conta" no app abre a troca de pessoa (PIN), não mais a Gestão inteira.
- Comunicados, tarefas e dúvidas carregam juntos (antes um depois do outro).
- Corrigido: com a sessão inválida, a tela podia ficar em branco.
- Testes: `tests/equipe_sessao_ui.py` (novo, 5; falha na versão anterior), `equipe_ui.py` 207 ok.

## 8.5.3 — Equipe: menu ⋮ também nas dúvidas

- **Pedido do Pablo (29/11).** Cada dúvida tem o ⋮ com o que dá para fazer conforme quem é a pessoa:
  - quem perguntou: **Editar dúvida** (texto e sigilo, enquanto ninguém atendeu), abrir as conversas, **Ver o comunicado**, **Copiar texto**, **Excluir dúvida**;
  - gestão: abrir as conversas, **Resolver no privado / no Geral**, **Registrar orientação**, **Preparar comunicado** (depois de entendida), **Ver o comunicado**, **Copiar texto**, **Excluir dúvida**.
- Excluir esconde a dúvida de todos (o histórico de eventos guarda), tira das contagens e não trava mais a confirmação do comunicado; as mensagens já trocadas continuam nas conversas. Editar fica no histórico.
- "Dúvidas · 1 pendente" no singular.
- Testes: `worker_equipe.js` 146 ok; `equipe_ui.py` 207 ok.

## 8.5.2 — Equipe: dúvida com várias conversas (Geral e um privado por pessoa da gestão)

- **Pedido do Pablo (29/11):** sem sigilo, a gestão sempre tem "Resolver no Geral" (com a citação do original) e "Resolver no privado"; depois de levada, o botão vira "Abrir no Geral" e volta à citação.
- Com sigilo, a tela não diz mais "A gestão está conversando com a pessoa": mostra quem está conversando ("Conversando no privado (você e Karla)"). Cada pessoa da gestão abre o **seu próprio** privado com quem perguntou, com a dúvida citada; ninguém lê o privado do outro.
- Quem perguntou vê "Conversa com Pablo", "Conversa com Karla" e abre cada uma no ponto da citação.
- Servidor: tabela `eq_duvida_conversa` (dúvida × conversa, com quem abriu e a mensagem citada). Abrir de novo volta para a mesma conversa sem repetir a citação. Registrar orientação vale para quem abriu uma conversa sobre a dúvida (ou pelo Geral). Reabrir a dúvida limpa as conversas ligadas (as mensagens continuam nas conversas).
- Testes: `worker_equipe.js` 137 ok; `equipe_ui.py` 195 ok.

## 8.5.1 — Postagens rápidas (agendar e cancelar) e cancelar seleção de mídias

- **Relato do Pablo (29/11, urgente):** "Preparando…" demorava ao agendar 1 postagem; cancelar demorava.
- Causa: cada toque nas Postagens (prever a cota do Instagram, agendar, cancelar, mover) conferia a sessão ao vivo no Apps Script (~3 s cada, medido). Cancelar a mídia fazia isso uma vez por destino (3 destinos ≈ 10 s).
- Agora as ações do dia a dia aproveitam a sessão conferida nos últimos 2 min, como as leituras e as Mensagens; mudar as regras e retomar o Instagram continuam conferindo na hora.
- **Cancelar é instantâneo:** a mídia some da fila no toque e um único pedido (`/post/cancelar-lote`) cancela todos os destinos; se algum já saiu, a fila volta a mostrá-lo e o aviso diz por quê.
- **Seleção por mídia ganhou "Cancelar seleção"**: tira as mídias marcadas de todos os destinos de uma vez.
- Depois de agendar, a confirmação aparece na hora e a fila se atualiza por trás.
- Equipe: resposta enviada aparecia duas vezes na conversa (só uma estava gravada; a tela desenhava duas vezes quando o envio e a atualização automática chegavam juntos). Agora cada mensagem aparece uma vez.
- Testes: `worker_ig.js` 416 ok (cancelar-lote), `worker_mensagens_rapido.js` (1 conferência para fila + cota + cancelar; regras ao vivo), `postagens_zap_proativo_ui.py` 82 ok, `equipe_ui.py` 192 ok (duplicado falha na versão anterior).

## 8.5.0 — Equipe: comunicados com menu ⋮ (editar, fixar, versões) e dúvida levada para a conversa

- **Pedido do Pablo (29/11).** Pesquisa de boas práticas (apps de comunicação para equipe de loja e chats de trabalho): confirmação só quando importa, "editado" visível e com versões anteriores, lembrete para quem falta, e pedir nova confirmação quando o conteúdo muda.
- **Menu ⋮ no comunicado** (quem publicou e a gestão): Editar, Fixar no topo / Tirar do topo, Quem confirmou, Lembrar quem falta, Copiar texto, Ver versões anteriores e Excluir (com confirmação). Os botões soltos saíram do cartão; a linha "Entendimento confirmado por X de Y · ver quem falta" abre a lista.
- **Editar** no próprio cartão: título, texto, anexo (trocar ou remover) e importante. "Pedir nova confirmação de todos" zera as confirmações e avisa a equipe; para corrigir só a escrita, fica desmarcado. A versão anterior fica guardada e o cartão mostra "editado HH:MM" (tocar mostra as versões). Quem publicou também pode excluir o próprio comunicado.
- **Quem publicou** não vê "Entendi" nem "Tenho uma dúvida" no próprio comunicado, e ele não conta como pendente na aba. O servidor também recusa.
- **Resolver no Geral / no privado** agora leva a dúvida para a conversa como mensagem citada ("Dúvida sobre …") e abre a conversa já nela, destacada, pronta para debater. "Ir para conversa" volta exatamente a esse ponto.
- Testes: `tests/worker_equipe.js` 132 ok; `tests/equipe_ui.py` 189 ok (390, 412 e 1440 px).

## 8.4.2 — Mensageiro só com permissão; app não desloga em ciclo (app 2.6.6)

- **Relato do Pablo (29/11):** conta sem Mensageiro (Equipe catálogo 1) via o ícone, entrava nas Mensagens e o app reiniciava várias vezes com "fale com a gestão"; o ícone sumia e voltava.
- Causa 1 (servidor): uma regra antiga do Worker (anterior aos Acessos do RH) ainda abria o Mensageiro para o perfil "Equipe catálogo 1". Agora, com os Acessos do RH, **entrar** no Mensageiro exige a permissão explícita (Mensageiro ou Mensageiro treino); regras antigas só podem tirar.
- Causa 2 (servidor): ao abrir conversa do Instagram, o app pede o reparo do contexto, que exigia "Configurar conexões". Quem não tinha recebia recusa. Agora basta acessar o Mensageiro.
- Causa 3 (app): qualquer recusa era tratada como "perdeu o acesso" (sai e reinicia). No **app 2.6.6**, a recusa de uma ferramenta ou do modo treino só mostra o aviso; perda real de acesso continua saindo.
- Testes: `tests/worker_mensageiro_treino.js` 27 ok (os 4 casos novos falham no servidor anterior).

## 8.4.1 — Equipe: dúvidas sem repetição na tela

- **Pedido do Pablo (29/11):** a tela de Comunicados mostrava dois formulários de dúvida abertos. Agora há uma só entrada geral, recolhida ("+ Nova dúvida", no mesmo cartão do "+ Novo comunicado"), e em cada comunicado o botão **Tenho uma dúvida** fica ao lado de **Entendi e não tenho dúvidas**; o formulário só abre ao tocar.
- A caixa de texto da dúvida usa a mesma letra do resto da tela (antes aparecia em fonte de máquina de escrever).
- Sem mudança de regra: sigilo, envio e confirmação continuam iguais. `tests/equipe_ui.py` 159 ok (390, 412 e 1440 px).

## 8.4.0 — Mensageiro treino: acesso próprio, só envia para o Pablo

- **Pedido do Pablo (28/11):** três acessos separados em RH → Acessos: **Equipe catálogo 1** (catálogo, sem Mensageiro), **Mensageiro** (atendimento) e **Mensageiro treino** (permissão `msg_treino`).
- Mensageiro treino: vê as conversas, abre, monta a resposta e usa respostas rápidas e produtos, mas só **envia** para o contato do Pablo. Ao tentar enviar para outra pessoa, grupo ou Instagram, nada sai e aparece "Modo treino…" com o botão **Ir para o Pablo** (abre a conversa dele). O texto digitado fica no campo.
- Conferido no servidor (Worker) em todo envio: enviar, iniciar conversa e agendar. No treino também não se encerra, assume, etiqueta nem agenda atendimento real; "marcar como lida" não esconde mensagens da equipe.
- Contato de treino: `cfg.msg_treino_contatos` (lista de WhatsApp) ou, sem ela, só o Admin total chamado Pablo (nunca outro Admin total).
- Sem sobreposição: quem tem o Mensageiro completo (ou Admin total) nunca fica em treino. Nas telas de RH, marcar o Mensageiro desmarca o treino e vice-versa (o Apps Script RH 3.42 faz o mesmo no servidor).
- Exige colar **RH 3.42** e **catálogo 4.34** no Apps Script para a permissão aparecer em RH → Acessos. Até lá, nada muda para ninguém.
- Testes: `tests/worker_mensageiro_treino.js` (21) e `tests/mensagens_treino_ui.py` (7).

## 8.3.0 — Equipe: foto, vídeo e áudio; responder, responder em privado e encaminhar; conversa mais rápida; foto de prova nas tarefas

- Conversas da Equipe (Gestão, Geral e privadas): botões 📷 e 🎤 enviam foto ou áudio (com ou sem texto). Comunicado pode levar foto ou áudio. Tarefa pode "Pedir foto de prova ao concluir": quem faz só conclui tirando a foto; a gestão e quem fez veem em "Ver foto de prova".
- Privacidade: os arquivos ficam na parte privada do servidor de mídia (`eq/`, que o endereço público não serve) e só voltam por `/equipe/midia` com a mesma regra de acesso (conversa privada só para os dois; comunicado para a equipe; prova para a gestão e quem fez), sem cache público. Ninguém usa o arquivo enviado por outra pessoa.
- Mesmos limites e formatos das Mensagens (foto JPG/PNG/WebP até 8 MiB; áudio MP3/OGG/M4A até 16 MiB). Colunas novas aditivas.
- **Pedido do Pablo (28/11):** vídeo também (🎥, MP4 até 15 MB) nas conversas e comunicados. Tocar numa mensagem mostra **Responder** (a mensagem original aparece citada), **Responder em privado** (no grupo: abre o privado com a pessoa e a resposta mostra a mensagem do grupo) e **Encaminhar** (para outro grupo ou pessoa, marcada "Encaminhada"). Só se responde ou encaminha o que a própria pessoa pode ver.
- **Conversa mais rápida:** a mensagem aparece na hora ("enviando…") e é confirmada em seguida; o envio usa a sessão já conferida (como o envio das Mensagens), em vez de consultar o Apps Script a cada mensagem; as tabelas da Equipe são preparadas uma vez por instância do servidor (antes, a cada pedido); mensagens novas chegam a cada 2,5 s com a conversa aberta.
- Testes: `tests/worker_equipe.js` (118) e `tests/equipe_ui.py` (159).

## 8.2.0 — Equipe: dúvidas prioritárias e entendimento confirmado

- Funcionárias registram dúvidas junto dos comunicados: visíveis à equipe ou, com Sigilo, apenas à autora e gestão. Pendências têm prioridade; gestão encaminha para conversa privada ou Geral, registra orientação e a autora confirma que entendeu ou reabre a dúvida.
- Comunicados oferecem “Entendi e não tenho dúvidas” e “Tenho uma dúvida”. A confirmação registra identidade, data e declaração explícita, mantém histórico e fica pendente ao surgir nova pergunta. Leituras antigas não viram assinatura automaticamente.
- Depois da solução, gestão pode preparar comunicado revisado; origem sigilosa não copia automaticamente a conversa. Conversas privadas continuam restritas aos participantes.
- Atualizações preservam o formulário em edição; lembretes comuns respeitam o silêncio noturno; a permissão Gestão da Equipe passa pelo acesso completo.
- Mensageiro exige permissão explícita: acesso ao catálogo 1 não libera conversas de clientes. Revogação elimina conteúdo e cache da tela; app Android 2.6.5 confere o acesso antes de mostrar mensagens.
- Rodapés entre setores removidos; o catálogo conserva os ícones normais do cliente e as funções de produto autorizadas.
- Fases de foto/áudio e foto de prova permanecem no roteiro, após esta prioridade solicitada pelo proprietário. Nenhum Apps Script novo neste lote.

## 8.1.0 — Equipe: gestão pelas permissões e Tarefas

- **Pedido do Pablo (27/11):** "Quem publica e quem está na Gestão" sai da tela e passa a vir das permissões. **Admin total, Admin e Responsável RH são gestão**: publicam comunicados (normais e importantes), criam e apagam tarefas, apagam comunicados e estão no grupo Gestão.
- Permissão nova **"Gestão da Equipe"** (`equipe_gestao`, grupo Equipe em RH → Acessos) nos backends Catálogo 4.32 e RH 3.40 (no Cofre, publicação manual do Pablo): vem marcada nesses três perfis e pode ser dada ou tirada de qualquer pessoa (ex.: a encarregada). Até a publicação, o servidor da Equipe já reconhece os três perfis pelo nome.
- **Tarefas** (aba nova): gerais ou de uma pessoa, uma vez / todo dia / toda semana, prazo opcional; atrasada fica em destaque; quem faz marca e aparece "feita por"; dá para desfazer. Só a gestão cria e apaga. Contador do painel do app soma as tarefas de hoje.
- Gestão apaga comunicado (com confirmação). A rota antiga de configuração responde 410 explicando que agora é pelas permissões.
- Testes: `tests/worker_equipe.js` (41) e `tests/equipe_ui.py` (42).

## 8.0.0 — Área Equipe: comunicados com "Li e entendi", grupos Gestão e Geral e conversa interna (com o app 2.6.4)

- **Pedido do Pablo (27/11):** tirar o trabalho do celular pessoal das funcionárias; toda comunicação de trabalho pelo app, no celular da loja. Decisões dele: construir no nosso app, sem ferramenta externa; publicam comunicados Pablo e Karla (depois a encarregada); as funcionárias conversam entre si e o gestor fala no individual, mas o foco é a conversa de equipe, com os grupos **Gestão** e **Geral**.
- Nova tela `equipe.html` (ícone "Equipe" no painel do app): **Comunicados** (importante fica no topo; "Li e entendi" de cada pessoa; quem publica vê "Lido por X de Y", "Quem leu" e "Lembrar quem falta"; o Admin total escolhe quem publica e quem está na Gestão) e **Conversas** (Gestão, Geral e privadas entre a equipe; privada ninguém de fora lê, nem o Admin total).
- Servidor (Worker das Mensagens, D1): rotas `/equipe/*`, só para contas da equipe. Avisos no celular da loja de quem está usando, também para quem não usa as Mensagens (`/app/aparelho`); fora do horário (21h–7h) só o comunicado importante toca.
- App 2.6.4: área Equipe no painel com contador (comunicados sem ler + conversas novas), toque no aviso abre a conversa ou os comunicados.
- Testes novos: `tests/worker_equipe.js` (30) e `tests/equipe_ui.py` (33, 390 e 1440 px).

## 7.99.0 — Exportar só os grupos (sem o Grupo Clientes) e filtros quando passa de 20 mil

- **Relato do Pablo (27/11):** ao exportar para analisar os grupos da gestão, o aviso dizia "Havia mais: use o filtro por datas", mas a tela usada não tinha filtro; e não dava para tirar o Grupo Clientes.
- "Exportar conversas" (Gestão das Mensagens) ganhou **Conversas: Todas / Só grupos / Só individuais**. Em "Só grupos", aparece a lista dos grupos com quantas mensagens cada um tem; o que tiver "clientes" no nome já vem desmarcado, e o que for desmarcado fica fora do arquivo.
- Quando o arquivo para em 20 mil mensagens, a tela de exportação abre sozinha com a mesma escolha, pedindo um período menor (De/Até).
- Servidor: `/msg/exportar` aceita `tipo=grupos|individuais` e `excluir=` (ids); `/msg/exportar/grupos` lista os grupos (mesma permissão de exportar).
- Testes: `worker_mensagens_conversa.js` (+5) e `mensagens_gestor_ui.py` (só grupos, Grupo Clientes fora).

## 7.98.1 — Contador das Postagens no painel (app 2.6.3)

- Painel do ícone: Postagens mostra quantas postagens estão com erro esperando alguém agir (mesma contagem que a fila das Postagens já usa). Currículos continua sem número: a lista vem do Apps Script e um contador exigiria publicar uma versão nova dele.

## 7.98.0 — Voltar para onde estava e contadores no painel (fases 2 e 3 do app 2.6, com o app 2.6.2)

- **App 2.6.2:** quando uma área abre outra (Esteira → cadastro na Gestão, Mensagens → produto, Postagens → produto, barra do site), a janela nova mostra no topo "← Voltar para …"; tocar nela ou no Voltar do Android leva de volta, e a outra janela reabre exatamente como estava (conversa aberta, rascunho guardado).
- **Mensagens → Gestão → conversa:** na lista de produtos da conversa, "Na Gestão" abre o produto na Gestão; lá, "Mandar este produto para <cliente>" volta para a conversa com o texto do produto já na mensagem (a pessoa confere e envia).
- **Painel do ícone:** "↩ Continuar: …" leva para a última coisa que a pessoa estava fazendo (por pessoa, nas últimas 12 h), só se ela pode usar aquela área.
- **Contadores no painel (fase 3):** cada área mostra o que espera pela pessoa: Mensagens = conversas não lidas guardadas no celular; Esteira = o que falta hoje + pedidos a conferir (mesmo resumo que a Esteira já usa). O número aparece na hora com o último guardado e só muda se mudou. Postagens e Currículos ficam sem número até confirmar de onde ele vem (a proposta já previa essa confirmação).
- **Segurar o ícone:** mostra as áreas que a pessoa pode usar, as mais usadas por ela primeiro (até 4), com os mesmos nomes de antes.
- Testes novos: `tests/app_voltar_conversa_ui.py` (13) e `VoltarTest.kt` (2).

## 7.97.0 — Troca de pessoa no celular com PIN (fase 1 do app 2.6, com o app 2.6.1)

- **Proposta app 2.6 aprovada pelo Pablo (26/11):** os celulares rodam entre as funcionárias e as mensagens saíam com o nome da colega. Decisões dele: PIN de 4 dígitos; bloqueio por tempo parado desligado por padrão (15 ou 30 min, escolha do Admin total); só o Admin total remove alguém do celular. Ajuste do Pablo no mesmo dia: **sem limite de pessoas por celular**, **um PIN por pessoa guardado na conta** (vale em todos os celulares) e **sem trava** por erros, com alerta.
- **App 2.6.1:** quantas pessoas precisar por celular. Cada uma entra com a senha uma vez naquele celular; se já criou o PIN em outro celular, não pede de novo. Trocar: "Trocar" no painel do ícone (ou no menu das Mensagens, ou no botão da conta no topo do site) → toca no nome → PIN; ao completar o 4º dígito já troca (o celular confere na hora com a cópia do PIN da conta). Nome de quem está usando e desde quando no topo do painel; só as áreas que a pessoa pode usar. Mensagens e avisos passam para a pessoa nova. Sair deixa de usar, mas a pessoa continua na lista. O app aceita `/admin`, `/esteira` e `www.` como o mesmo site.
- **PIN na conta (servidor das Mensagens, sem Apps Script):** `/app/pin` guarda só o hash (PBKDF2) por WhatsApp; só a própria pessoa cria, troca ou lê o próprio. Toda tentativa (certa ou errada) vai para o registro de segurança `app_pin_log` (celular, modelo, quem estava usando). A cada 3 erros seguidos, alerta sigiloso no WhatsApp das contas Admin total que usam o app, enviado pela loja e ignorado pelas Mensagens (não aparece no app). Sem trava: pode continuar tentando.
- **Site (`common.js`, primeiro script de toda tela):** quando o app diz que a pessoa mudou, o que é da anterior (rascunhos, preferências, permissões guardadas) vai para um pacote só dela e sai da tela; o pacote de quem está usando volta. O que é do aparelho fica; caches grandes são apagados e voltam sozinhos. Navegador comum e app antigo: nada muda.
- `conta.js`: conta ao app quem entrou (nome e direitos) e, no app, "Trocar de conta" vira "Trocar de pessoa".
- Testes novos: `tests/app_troca_pessoa_ui.py` (15), `tests/worker_app_pin.js` (16) e `PessoasTest.kt`.

## 7.96.15 — 20 fotos por produto em todo o site

- **Relato do Pablo (26/11):** na Esteira, "Colocar fotos num produto" dizia "Tem 8 fotos; cabem mais 0", embora o limite já tivesse sido aumentado. O servidor do catálogo já aceita 20 fotos desde a 4.31 (conferido no ar: `catalogo-4.31`), mas a PR #451, que levava o mesmo limite às telas, ficou em conflito e nunca entrou. Esta versão refaz a #451 sobre a main atual.
- Limite de 20 fotos por produto (capa + 19) no cadastro (`MAX_GALERIA`), Cadastrar vários, importação do Instagram, Caixa de fotos da Gestão e Esteira (colocar num produto, revisão antes de enviar, pedido de fotos, fotos do fornecedor). `admin-instagram.js`, `admin-caixa-fotos.js` e `esteira-fotos-revisao.js` com `?v=7.96.15`.
- Testes ajustados ao novo limite.

## 7.96.14 — Medida do tempo de abertura de cada área (fase 0 do app 2.6)

- Preparação da reforma do app (troca de pessoa com PIN, painel inteligente, voltar para onde estava): antes de mexer na velocidade, medir. Novo `medida-abertura.js` nas páginas da equipe (Gestão, Mensagens, Postagens, Esteira, Treinamento/RH, Currículos e Principal): depois de abrir, manda ao servidor das Mensagens (`POST /app/medida`) só números — área, app ou navegador, abertura nova/recarga/volta, tempos de carregamento, versões e um código aleatório do aparelho (para comparar os 3 celulares da loja). Sem WhatsApp, sessão ou nome; só com a equipe logada (cliente no catálogo não manda nada); listas fixas e limites no servidor; apagadas depois de 45 dias; trava de 5.000 por dia.
- Testes novos: `tests/worker_app_medida.js` (14) e `tests/medida_abertura_ui.py` (19). Sem mudança visível.

## 7.96.13 — Envio de fotos da Esteira volta sozinho quando a internet volta

- **Relato do Pablo (26/11):** os envios de fotos da Talita para a caixa ficaram parados em "Sem conexão" (20 e 17 fotos) até alguém tocar em "Tentar de novo". O servidor de fotos estava normal (outras pessoas enviaram no mesmo dia); o envio de foto era o único ponto da Esteira em que a falha de rede não era marcada como de rede, então a fila tratava como erro definitivo.
- Agora: uma nova tentativa em 1,5 s para oscilação curta; se seguir sem rede, a falha é marcada como de rede e a fila tenta de novo sozinha (30 s, 1, 2, 4… até 10 min) e quando a conexão volta. Processos antigos parados em "Sem conexão" também voltam sozinhos. Erros do servidor (foto recusada etc.) continuam esperando a pessoa. Texto: "Sem internet para enviar agora. As fotos ficam guardadas neste aparelho e sobem sozinhas quando a conexão voltar." `esteira-processos.js?v=7.96.13`.
- Teste novo `tests/esteira_processos_rede.py`.

## 7.96.12 — Espiar da notificação abre mais rápido

- **Pedido do Pablo (26/11):** "quando aperta Espiar demora muito para entrar". No app recém-aberto, a tela de Mensagens esperava a resposta dos direitos de acesso (pedida só 0,3 s depois de abrir) e depois uma pausa fixa de 0,5 s antes de abrir a conversa. Agora: os direitos da última conferência ficam guardados no aparelho, por pessoa e sessão, e valem na hora (o servidor confere de novo em seguida e em todo pedido); a conferência sai já ao abrir; a conversa é entregue assim que a tela abre.
- Medida no simulador (acesso em 0,8 s): de 1,5–2,7 s para ~0,4 s na primeira vez e ~0,17 s nas seguintes. Teste novo `tests/app_espiar_tempo.py`.

## 7.96.11 — Instagram do currículo: só escrever o @

- **Pedido do Pablo (26/11):** as candidatas não entendiam abrir o próprio perfil para conferir, o código no Direct nem a prévia do perfil. A tela volta a ser só o campo do @ (obrigatório) com **Continuar** e "Não tenho Instagram", sem nenhuma validação nem consulta ao Instagram. Link colado ainda vira @ e espaços são tirados.
- O servidor do RH (3.37+) exige a marca de Instagram confirmado; o Continuar manda `euConfirmo`, então não precisa publicar Apps Script novo.
- Currículos (RH): sem os selos "IG ✓"/"IG ?"; fica só o "IG ✓ Direct" de quem confirmou pelo Direct antes.

## 7.96.10 — Endereços sem .html voltam para a página certa

- **Relato do Pablo (26/11):** no app, "Atualizar" (versão nova do site) abria "Não achamos essa página". Entre 25 e 26/11 o site redirecionava `/admin.html` para `/admin`; o app guardou esse endereço, e desde a 7.96.8 (páginas só em `.html`) ele não existe mais. Agora `/admin`, `/curriculo` e as demais páginas sem `.html` (e com `/` no fim) levam (301) para a página `.html`, mantendo os parâmetros. A publicação confere `/admin?app=mensagens` → `/admin.html?app=mensagens`.

## 7.96.9 — Espiar da notificação abre a conversa

- **Relato do Pablo (26/11):** no app 2.5.6, tocar em **Espiar** na notificação abria a lista de Mensagens, não a conversa. Com o app recém-aberto, os direitos de acesso ainda chegavam do servidor quando o pedido da notificação era entregue; a abertura era recusada e o pedido se perdia. Agora o pedido fica guardado e é tentado de novo (por até 20 s) até a conversa abrir, espiando ou não. Vale também para "Abrir conversa". Sem APK novo: a correção está no site.
- Teste novo `tests/app_notificacao_espiar_abre.py` (falhava antes, passa agora) com acesso lento e rápido, Espiar e Abrir.

## 7.96.8 — 📎 das Mensagens no app volta a funcionar (páginas .html sem redirecionar)

- **Relato do Pablo (26/11):** o 📎 não abria nada no app. Causa: desde a troca para a Cloudflare, `/admin.html` era redirecionado para `/admin`, e o app só confia na página `/admin.html` (recusava o seletor de arquivos; a entrega da conversa ao tocar na notificação também dependia disso). Agora `html_handling = "none"`: todas as páginas abrem em `.html`, como no Render. A raiz `/` passa por um script mínimo (`site-worker/index.js`, só para `/`) que entrega o `index.html` com os cabeçalhos de segurança. Sem APK novo.
- A publicação confere que `/admin.html` responde 200 sem redirecionar e que `/` responde 200.
- `verificar_android_manifesto.py` manda User-Agent: sem ele a proteção da Cloudflare respondia 403 e a conferência do atualizador do app acusava falha com o manifesto certo no ar (2.5.6, no-store).

## 7.96.7 — Aviso da senha legível no modo escuro; teste da Esteira sem falso alarme

- O aviso "Faltam N caracteres" da senha (7.92.0) usava o laranja de texto do tema claro; no Treinamento em modo escuro o contraste ficava baixo (axe). Agora usa a cor de destaque de cada tema (`--accent-txt`/`--good-text`, com o laranja de sempre nas outras telas). `conta.js?v=7.96.7`.
- `tests/esteira_retomada_fotos_ui.py` contava a medida anônima de velocidade (`/esteira/medida`) como escrita de dado da Esteira; agora a trata como telemetria, como já faz `esteira_primeiro_item_ui.py`. As duas falhas apareceram no portão do Deploy da #519.

## 7.96.6 — Feeds e mapa do site aceitam parâmetro; conferência do deploy sem falso alarme

- As rotas do `tenkiter-og` para `/feed.csv`, `/feed.xml` e `/sitemap.xml` não casavam com endereço com parâmetro (`?t=`, `?utm=`): davam 404. Agora têm `*` no fim e também valem no `www`.
- `verificar_arquivos_internos.py` manda User-Agent: com o domínio na Cloudflare, pedido sem identificação levava 403 da proteção contra robôs e a conferência acusava falha sem motivo (os arquivos internos seguem em 404).

## 7.96.5 — Render retirado: publicação e conferências só na Cloudflare

- **Pedido do Pablo:** o Render não serve mais (o site está no Worker `tenkiter-site` desde 7.96.3). Saem do `deploy.yml` os passos e o job do Render (diagnóstico de distribuição, garantia de build, cabeçalhos e rotas internas do Render) e os scripts `scripts/deploy/render_*.py`/`.sh` e `diagnostico_distribuicao.py`.
- O job de conferência vira "Conferir site publicado (Cloudflare)": commit no `/version.json`, cabeçalhos, arquivos internos fechados (domínio e workers.dev) e, novo, **links de peça, mapa do site e feeds no domínio** (`/feed.csv`, `/feed.xml`, `/sitemap.xml` com 200 e o primeiro `/p/` com `og:title`).
- Testes (`auditoria_interna`, `distribuicao_cache`) deixam de conferir arquivos do Render e passam a conferir o `_headers` da Cloudflare. Documentação (README, CI-CD, deploy, canário, og-worker) atualizada; referências antigas marcadas como históricas.

## 7.96.4 — App 2.5.6: um ícone só, com janelinha de áreas e menu de segurar

- **Pedido do Pablo:** em vez de 8 ícones soltos (o Android não deixa o app criar pasta), fica **um ícone "TENKiTER Gestão"** (o nome separa o app da equipe do app de clientes):
  - **um toque** abre na hora uma janelinha com as áreas (Mensagens, Gestão, Esteira, Postagens, Treinamento, RH, Currículos, Principal); tocar fora fecha;
  - **segurar** o ícone mostra o menu do Android com as áreas (o celular mostra as que couberem) e dá para arrastar uma área para a tela.
- Os ícones antigos de cada área somem da tela inicial depois da atualização (cada área continua abrindo na própria janela).
- **Notificações:** o toque na notificação continua abrindo a conversa nas Mensagens (agora tratado pelo app, não pelo ícone principal).
- Limitação: não testado em aparelho; conferir o toque numa notificação depois de instalar.

## 7.96.3 — Domínio tenkitermodas.com.br ligado ao site na Cloudflare

- A zona do domínio está ativa na Cloudflare (servidores trocados no registro.br em 25/11). O `tenkiter-site` ganha as rotas `tenkitermodas.com.br/*` e `www.tenkitermodas.com.br/*`. Elas passam a valer quando os registros A e www estiverem com a nuvem laranja (Proxied); com a nuvem cinza, o domínio continua indo ao Render (volta imediata).

## 7.96.2 — Site na Cloudflare aplica os cabeçalhos

- O wrangler 3 publicava o `_headers` como arquivo comum (cabeçalhos de segurança e `no-store` do `version.json` não eram aplicados). A publicação do site passa a usar o wrangler 4.50.0, que aplica as regras.

## 7.96.1 — Site também publicado na Cloudflare

- **Motivo:** o Render ficou sem minutos de montagem no mês (gastos por um serviço antigo, o Chatwoot, que tentava montar e falhava ~10 vezes por dia). O site da loja leva ~30 s por montagem.
- **O que muda:** cada publicação agora também sobe o site para a Cloudflare (`tenkiter-site`, só arquivos estáticos, grátis e sem limite de montagem), com a mesma lista de arquivos e os mesmos cabeçalhos do Render (`scripts/deploy/cf_site_headers.py` gera o `_headers` a partir de `render_headers.py`). O deploy confere o commit no ar, os cabeçalhos e que arquivos internos dão 404.
- **Próximo passo:** apontar o domínio tenkitermodas.com.br para a Cloudflare (troca dos servidores DNS no registro.br, feita pelo Pablo) e ligar o domínio no `site-worker/wrangler.toml`.

## 7.96.0 — App: atualização obrigatória e ícone do Treinamento (APK 2.5.4); perfil do Instagram ao digitar

- **Atualização obrigatória (pedido do Pablo):** app com versão mais antiga que a publicada mostra a tela "Atualize o aplicativo" por cima de tudo, sem fechar, com "Atualizar agora" (atualizador do próprio app) e link para baixar o instalador. Vale também para os apps já instalados (pela ponte que eles têm). A versão publicada fica guardada no aparelho, então a trava já nasce com a tela. Navegador comum nunca trava.
- **APK 2.5.4:** ícone novo **Treinamento** (manual e dúvidas da equipe, `treinamentos.html`); o RH continua no ícone RH.
- **Pasta com os ícones:** o Android não deixa um app criar pasta na tela inicial (quem organiza é o próprio celular); fica como está, agrupado à mão.
- **Instagram ao digitar:** a tela já mostra o cartão do perfil (foto, nome, seguidores, "Sou eu") quando o servidor das Mensagens consegue a prévia pública do Instagram. Hoje o Instagram não entrega essa prévia para servidores de nuvem, então a tela segue com "abrir o perfil" e "É o meu Instagram".
- **Testes:** `app_atualizacao_obrigatoria_ui.py` (12) e `curriculo_instagram_ui.py` (36).

## 7.95.1 — Consulta do perfil do Instagram (servidor das Mensagens)

- Rota pública `/cv/ig-perfil?u=` no Worker: lê a prévia pública do perfil (a mesma que o WhatsApp mostra quando se cola um link do Instagram) e devolve nome, foto e seguidores, sem login e sem custo. Guarda 1 dia por @ e limita 60 consultas por IP a cada 10 minutos. Base para mostrar o perfil enquanto a candidata digita (próxima versão).
- Teste: bloco novo em `worker_mensagens_conversa.js` (474).

## 7.95.0 — Treinamento sem troca ao abrir; altura, peso e CEP opcionais

- **Relato do Pablo:** ao abrir o Treinamento aparecia primeiro "Complete seu perfil" e "Faça seu currículo" e só depois a tela certa ("Currículo completo"). "Isso não pode acontecer, nunca."
- **Correção:** a tela inicial nasce com o último resultado guardado no aparelho (currículo e cursos interativos) e só troca se algo mudou de verdade. No primeiro acesso, o espaço fica vazio até a resposta (nada de aviso provisório). "Complete seu perfil" só aparece para quem não tem currículo.
- **Regra nova "Sem troca ao carregar"** (decisão do Pablo) em `docs/ia/padroes-site.md`, no portão da skill de estética e nas regras do Cofre: a primeira pintura de toda tela é a definitiva.
- **Seus dados do currículo:** altura, peso e CEP opcionais (o CEP continua preenchendo o endereço se a pessoa usar); obrigatórios só endereço, **bairro ou distrito**, cidade e estado. Endereço do interior sem número (ex.: "Sítio Boa Vista") é aceito.
- **Depende do servidor RH 3.39** (publicação manual) para o currículo ficar completo sem altura, peso e CEP.
- **Testes:** `sem_troca_inicio_ui.py` (11; na versão anterior falha) e `curriculo_perfil_unificado_ui.py` (15).

## 7.94.0 — Instagram confirmado com um toque (Direct opcional)

- **Relato do Pablo:** na confirmação pelo Direct aparecia "Não consegui conferir a confirmação agora" e muita gente travava ou desistia nessa etapa.
- **Causa do erro:** o servidor das Mensagens recebeu o código, respondeu e encerrou a conversa, mas a consulta do servidor RH ao servidor das Mensagens falhou. O RH 3.38 não depende mais dela.
- **Novo jeito:** ela digita o @ (o campo continua limpando sozinho), toca em "abrir @fulana no Instagram" para conferir o próprio perfil e confirma em "É o meu Instagram, continuar". O Direct continua como opção ("Prefere confirmar pelo Direct da loja?"), com volta para o toque único.
- **Buscar contas enquanto digita (com foto):** testado e não é possível de graça; o Instagram bloqueia as consultas sem login e os serviços que fazem isso são pagos.
- **Currículos (RH):** "IG ✓" (confirmado pela candidata), "IG ✓ Direct" (o código chegou pelo Direct da mesma conta, conferido na hora) ou "IG ?".
- **Depende do servidor RH 3.38** (publicação manual).

## 7.93.0 — Perfil dentro do currículo e Instagram confirmado obrigatório

- **Pedido do Pablo:** confundia ver "Complete seu perfil" ao lado de "Currículo completo", e quem deixava a confirmação do Instagram para depois ficava sem o Instagram certo. "O objetivo é ter o Instagram correto do candidato."
- **O currículo pede tudo que o perfil precisa:**
  - **Suas fotos:** rosto (obrigatória, escrito na tela) e corpo inteiro (pedida junto, sem dizer que é opcional).
  - **Seus dados:** altura, peso e endereço; o CEP preenche rua, bairro, cidade e estado sozinho (ViaCEP), e a pessoa só coloca o número.
- **Instagram confirmado é obrigatório:** saiu o "continuar sem confirmar". Se precisar sair, o mesmo link volta para o mesmo código.
- **Quem já tinha enviado e falta algo** (Instagram sem confirmar, fotos ou dados) vai direto ao que falta e termina na tela de enviado.
- **Portal do Treinamento:** quem tem currículo vê só o aviso do currículo (com o que falta), não mais "Complete seu perfil".
- **Servidor RH 3.37** (publicação manual): o currículo só fica completo com o Instagram confirmado e os dados do perfil; retomar devolve esses dados; salvar o perfil lê a planilha uma vez.
- **Testes:** `curriculo_perfil_unificado_ui.py` (12); `curriculo_foto_trava_ui.py` (26) e `curriculo_instagram_ui.py` (20) atualizados para o fluxo novo.

## 7.92.0 — Senha nova: mínimo de 8 conferido no próprio campo

- **Relato do Pablo:** o currículo dizia "Mínimo 4 caracteres", mas no final só aceitava 8 e obrigava a voltar.
- O servidor já exigia 8 em todo o site; as telas é que diziam 4. Corrigido no currículo, em Minha conta (Criar conta) da loja, no cadastro do Treinamento e nas telas da gestão (nova conta, trocar senha).
- **Conferência enquanto digita** (componente único `TKConta.ligarSenha` em `conta.js`): logo abaixo do campo aparece "Mínimo 8 caracteres", "Faltam N caracteres" ou "✓ Senha com 8 ou mais caracteres". Se tentar seguir com menos, explica na hora e volta o cursor para a senha.
- **Teste novo:** `senha_minima_ui.py` (19).

## 7.91.0 — Currículo: Instagram confirmado pelo Direct da loja

- **Pedido do Pablo:** muitas candidatas escreviam o @ errado. Agora:
  - **o campo limpa sozinho** enquanto ela digita ou cola (link do perfil, espaço, acento, @ repetido) e mostra o que arrumou;
  - **confirmação pelo Direct:** aparece um código (ex.: TK-AB2CD3); ela toca em "Copiar código e abrir o Direct", cola e envia para a loja. O @ e a foto vêm do próprio Instagram, então não tem como ser engano. A tela mostra a foto e o @ e ela confirma "Sim, sou eu". Se a página recarregar ao voltar do Instagram, continua no mesmo código.
  - **a loja responde sozinha** no Direct (mensagem automática, avisa que ela já está concorrendo e que não precisa responder) e a **conversa é encerrada** (não aparece na fila de quem atende, mas fica salva para todos verem).
  - Quem não consegue agora pode continuar sem confirmar; no card de Currículos aparece **IG ✓** (confirmado, com a data) ou **IG ?** (só digitado).
- **Servidor das Mensagens (Worker):** rota pública `/cv/ig` (cria código aleatório com limite por IP e informa se chegou) e reconhecimento do código nas mensagens do Zernio; a foto e "segue a loja" do remetente passam a ser guardadas no aviso.
- **Depende do servidor RH 3.36** (publicação manual) para gravar o Instagram confirmado no currículo.
- **Testes:** `curriculo_instagram_ui.py` (19) e bloco novo em `worker_mensagens_conversa.js` (469).

## 7.90.0 — Currículos: candidata não trava na foto; CPF e zoom no card

- **Relato do Pablo:** várias candidatas dizem que não conseguem continuar depois da foto, mas a foto aparece no card.
- **O que os dados mostraram:** a foto chegava ao servidor; 10 de 56 candidatas recentes enviaram a mesma foto 2 ou 3 vezes em segundos (a confirmação não chegava ao celular e o botão Continuar ficava apagado). E o formulário não guardava o login: se a página recarregasse ao abrir a câmera (comum em celular simples), a pessoa voltava ao começo e caía no site de treinamento pedindo senha.
- **Correções na candidatura:** aviso "Enviando sua foto… não feche esta tela"; se a resposta não chega, o site confere no servidor antes de pedir de novo; com a foto aceita, segue sozinho para as perguntas; Continuar nunca fica apagado (explica o que falta); foto que o celular não abre pede outra foto ou um print; o login fica guardado no aparelho e as respostas ficam salvas como rascunho (7 dias), então recarregar volta para a mesma etapa.
- **Currículos (RH):** CPF no card (só aparece para quem tem a permissão de dados pessoais, depois do servidor RH 3.36); tocar na foto abre a foto grande com zoom; quem já enviou a foto aparece como "Perfil" (antes ficava "Foto"), e o "Cobrar currículo" fala das perguntas.
- **Teste novo:** `curriculo_foto_trava_ui.py` (23 verificações; na versão anterior falha).

## 7.89.1 — Tela vazia no app: conferência de todas as áreas

- **Pergunta do Pablo:** a tela cinza/vazia aparecia também em outros ícones, não só na Esteira.
- **Conferido:** Gestão, Postagens, Mensagens, Principal, RH e Currículos foram testados com o login renovado por outra janela em 5 momentos diferentes (abrindo e já aberta). Nenhuma tela ficou vazia nem pediu login; a causa da 7.88.1 existia só na Esteira.
- **Reforço achado na conferência:** se o arquivo de tamanhos não carregar (rede ruim no app), a Gestão dava erro ao montar a lista e a loja podia ficar sem os cartões. Agora a lista aparece mesmo assim, só sem o resumo de tamanhos.
- **Teste novo:** `sessao_renovada_telas_ui.py` (64 verificações).

## 7.89.0 — Famílias no “Cadastrar vários produtos” e família ao copiar dados

- **👪 Família** ao lado do “Unir fotos”: toque nos produtos (foto solta ou grupo unido) que são o mesmo produto em outra estampa ou tamanho e forme a família. Dá para formar várias famílias; cada uma tem número e cor (selo F1, F2 nas fotos) e pode ser desfeita. Ao cadastrar, cada família é ligada sozinha quando todos os seus produtos forem salvos (se cair a conexão, tenta de novo na próxima vez que a Gestão abrir).
- **Copiar dados de um produto que tem família:** a família vem junto. Logo abaixo do “Copiei os dados de…” aparece “👪 Família … · este produto entra nela ao cadastrar”, com “Não ligar”. No “vários produtos”, quem não tiver família própria entra na família copiada.
- **Tela mais enxuta:** contagem numa linha e “Unir fotos” e “Família” lado a lado; listas de grupos e famílias mais baixas.
- **Regra “Compacto por padrão”** (decisão do Pablo) registrada em `docs/ia/padroes-site.md` e na skill de estética: toda tela nova ou mexida corta espaço que não ajuda, mantendo 44 px de toque.
## 7.88.1 — Correção urgente: Esteira em branco no app

- **Relato do Pablo (captura):** no app, a Esteira ficava em branco (sem abas e sem conteúdo), em qualquer conta e celular; arrastar não resolvia. Pelo navegador abria.
- **Causa:** outras janelas do app (Gestão, Mensagens) renovam o código da sessão. A Esteira comparava esse código: o carregamento em andamento parava no meio e o módulo de fluidez limpava a tela. Desde a 7.88.0 ela não recomeçava mais do zero nesse caso, então a tela ficava vazia.
- **Correção:** a Esteira passa a reconhecer a pessoa pelo WhatsApp (o código renovado é só atualizado, sem interromper nada). Trocar de CONTA continua limpando tudo.
- **Teste novo:** `esteira_sessao_renovada_ui.py` renova o código em vários momentos do carregamento (10 cenários), com a tela aberta em Fotos e com troca de conta.

## 7.88.0 — Cadastro contínuo: sempre com sinal de vida e sem perder o lugar

- **Esteira não volta mais para “Hoje” sozinha.** Quando outra tela (a Gestão) renovava o login, a Esteira achava que a conta tinha mudado, apagava o que lembrava e recomeçava em “Hoje”. Agora, mesma conta, ela continua na mesma aba, filtro e ponto da tela. Se a tela recarregar, volta para a última aba e posição (lembrança marcada na hora em que você sai).
- **Abrir o cadastro pela caixa:** aparece na hora o aviso “Abrindo o cadastro com N fotos da caixa…” com animação, e as fotos começam a ser lidas junto com a Gestão (antes só depois da lista inteira).
- **Cadastrar (vindo da Esteira):** aviso “Salvando…”, e a volta para a Esteira acontece assim que o servidor confirma, sem esperar a Gestão recarregar a lista.
- **Salvar e cadastrar o próximo:** a escolha das próximas fotos abre na hora, mostrando “Salvando…” → “✓ salvo”; dá para escolher enquanto salva (o botão segue sozinho ao terminar). O próximo cadastro abre na mesma tela, sem recarregar a Gestão.
- **Ícone Postagens do app:** a Gestão não aparece mais antes; fica o aviso “Abrindo as Postagens…” com animação até o painel abrir (e checagem 2× mais rápida).
- **Fotos da escolha inteiras** (sem corte) e com **lupa** para ver em tela cheia com zoom.
- **Envio em andamento** deixou de aparecer em vermelho (parecia erro): fundo neutro com roda girando.
- Em Fotos, quando um envio para a caixa termina, a lista mostra as fotos que chegaram (no mesmo ponto da tela; nunca no meio de uma escolha).
- App Android 2.5.3 (PR separada): com a Gestão já aberta, “Abrir o cadastro” usa a mesma tela em vez de recarregar.

## 7.87.0 — Telas mais enxutas no celular e topo do app sem faixa vazia

- **Gestão no celular** (proposta aprovada pelo Pablo): some a barra “Atendente: … | Sair” (o nome e o Sair estão no botão de conta do topo), os números viram uma faixa baixa, “O que fazer agora” fica numa linha com 4 botões, sai o atalho “Ferramentas do gestor” repetido e a linha “Gestão & Atendimento do Catálogo”. O primeiro produto da lista já aparece inteiro na primeira tela.
- **RH no celular:** título menor e sem a frase de explicação. **Esteira:** cartões mais justos.
- Toques continuam com 44 px, campos com letra 16 e todas as funções; no computador nada muda. Capturas em `docs/ux/telas-enxutas-20261122`.
- **Topo “flutuante” no app (relato do Pablo no RH):** dentro do app Android da loja, as páginas somavam a barra de status de novo (faixa vazia em cima e o topo cobrindo o título). Agora o recuo do topo é uma variável única (`--tk-seguro-topo`), que vale 0 dentro do app; no navegador continua igual.

## 7.86.0 — Conta no canto de cima, entrar/sair em todas as telas e "Salvar e cadastrar o próximo"

- **Conta no canto superior direito** da Gestão, Esteira e Currículos: mostra quem está entrado e abre “Trocar de conta” e “Sair”. No RH e na loja, que já tinham a conta no canto direito, “Trocar de conta” entrou nesse menu.
- **Uma conta para todas as telas do aparelho:** sair ou trocar de conta numa tela vale para todas. As outras abas percebem e se atualizam sozinhas (na hora, se estão na frente; senão, quando voltam). Entrar numa tela faz as outras se atualizarem já entradas. Nunca recarrega no meio de uma gravação.
- **Salvar e cadastrar o próximo:** no cadastro aberto com fotos da caixa, o botão salva e, em vez de voltar, mostra as fotos novas que ainda estão na caixa. Você toca nas fotos do próximo produto (até 8; a primeira vira a capa) e o cadastro reabre já com elas. Sem fotos novas, volta para a Esteira.
- **Postagens direto:** `admin.html?abrir=postagens` abre as Postagens (usado pelo atalho do app Android).
- **Preparação para o app com janelas separadas:** quando o app Android avisa que tem janelas próprias, a barra de baixo abre a janela de cada área em vez de trocar a tela. No navegador, nada muda.

## 7.85.0 — Cadastro pela Esteira volta para a Esteira

- Na aba Fotos da Esteira, “Cadastrar produto novo” abria a Gestão. No app Android não existe outra aba: a Gestão tomava o lugar da Esteira e, a cada produto, era preciso entrar na Esteira de novo.
- Agora o cadastro aberto pela Esteira lembra de onde veio. Quando o produto (ou os vários produtos) é salvo sem erro, aparece “Produto cadastrado. Voltando para a Esteira…” e a Esteira reabre na aba Fotos, com o filtro e a rolagem onde a pessoa estava.
- No navegador do computador, se o cadastro abriu em aba própria, essa aba fecha e a Esteira continua na outra.
- Erro, aviso da conferência ou falta de conexão: o cadastro fica aberto para a pessoa resolver. Cadastro aberto por outro caminho continua como antes.
- A confirmação “foto usada” para a Esteira segue mesmo com a troca de tela (envio mantido pelo navegador).

## 7.84.0 — Teto real do Instagram (50 a cada 24 h)

- O Instagram desta conta aceita 50 publicações por API a cada 24 h corridas (conferido na API oficial). O sistema permitia 90/100, então a fila só parava depois da recusa e esperava às cegas (15 → 120 min). Agora o teto é 50 em tudo, e a fila confere a cota oficial perto do limite.
- Sem vaga, o Instagram não é chamado: o item espera a hora exata em que abre a próxima vaga.
- A mídia é um bloco: todos os destinos dela (Instagram, Status 1, Grupo, Status 2) saem juntos. Se um não pode agora (Instagram em pausa ou sem vaga, limite do WhatsApp), o bloco inteiro espera e cada destino mostra o motivo. Ao criar, o bloco já entra no horário em que o Instagram tem vaga. Substitui a regra de 06/11 em que o WhatsApp saía sozinho durante a pausa do Instagram.
- “Na sequência” no Instagram segue um ritmo que faz as 50 durarem o dia (06:30–22:00 ≈ 1 a cada 19 min). Intervalo escolhido pela pessoa, “Dia e hora”, “Agora mesmo” e partes de vídeo continuam como antes.
- Antes de postar, a tela avisa quando o limite vai atrasar algo e oferece saídas: postar assim mesmo, só WhatsApp, escolher menos ou agendar mais tarde. A Nova postagem mostra quantas das 50 já foram usadas.
- O registro da fila guarda o código e o texto originais do Instagram; recusa de teto (2207042) espera a vaga exata em vez de subir a espera.

## 7.83.1 — Enquadrar abre na hora

- A janela Enquadrar é montada com antecedência, mostra a miniatura da foto no mesmo instante do toque e liga a edição quando a foto de verdade chega; reabrir a mesma foto é instantâneo.
- O botão reage ao toque na hora e um segundo toque durante a abertura não abre duas vezes.

## 7.55.8 — vídeos, seleção imediata e solicitações de clientes

- Aba Vídeos separa upload/preparo do rascunho; Recuperar vídeos inclui o original completo e permite limpar a biblioteca sem apagar cópias em uso.
- Postar seleção agora mantém originais em sequência por confirmação, afasta a fila comum e protege envios incertos. Horário da seleção permanece disponível.
- Esteira edita a descrição geral do envio e arquiva/restaura fotos próprias com permissão específica.
- Mensageiro registra fotos pela ficha e pedidos com fotos, descrição, responsável, situação e observações internas; reaproveitamento na resposta prepara um rascunho.

## 7.54.5 — aparência aprovada na auditoria

- Aplica o comparativo aprovado: ferramentas mais legíveis, descrições de14px, alvos de toque de44px e atalho Ferramentas do gestor.
- Retira purge inaplicável ao domínio e desacopla a recuperação Android; mantém verificações obrigatórias e resume os componentes publicados.
- Preserva destinos, permissões, estoque opcional e comportamento das tarefas. Alteração somente no conteúdo remoto; sem novo código Android.

Todas as mudanças relevantes do site TENKiTER Modas.
Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/);
versionamento [SemVer](https://semver.org/lang/pt-BR/).

<!-- novas versões entram logo abaixo desta linha -->

## 7.83.0 — Mais de um tecido por produto

- Na Gestão e na Esteira, o tecido agora aceita mais de uma escolha (mistura como algodão com poliéster, ou tecido e forro). Toque de novo para tirar.
- O catálogo, os filtros, a busca, o Mensageiro e a ficha entendem cada tecido separado: quem filtra por "Algodão" acha também as peças "Algodão, Poliéster".
- Produtos antigos com um tecido só continuam iguais. O limite do campo subiu de 100 para 160 caracteres. Sem mudança no Apps Script.

## 7.82.4 — Falhas em segundo plano deixam rastro

- Worker `tenkiter-ig`: as tarefas do cron (push, fila Zernio, entradas, agenda, nomes Google, catálogo da Esteira, retrato do estoque), o envio de push, os complementos, a foto IA, a resposta automática e a revalidação da sessão passam a registrar a falha no log (`tk_falha_segundo_plano`) em vez de engoli-la. O comportamento não muda: nenhuma delas derruba quem chamou.

## 7.82.3 — Prazo nas consultas ao Apps Script e falha do KV registrada

- Workers: a conferência de sessão do `tenkiter-ig` e do `tenkiter-midia` e a consulta do catálogo do `tenkiter-og` passam a ter prazo (8 s, 8 s e 10 s). Antes, um Apps Script lento prendia a requisição sem limite. O comportamento ao falhar não mudou (sem sessão / erro tratado).
- `tenkiter-og`: a falha ao gravar a lista no KV agora deixa registro no log em vez de passar em silêncio.
- Novo teste `tests/workers_timeouts.js` trava esses prazos.

## 7.82.2 — Sessão guardada com relógio que nunca empata

- Worker: as conferências de sessão e as invalidações usam um relógio que nunca repete valor dentro do processo. Isso elimina o empate de milissegundos entre eventos seguidos (que no teste do CI aparecia ora como resposta lenta regravando permissões antigas, ora como conferência nova descartada) e mantém a trava estrita. A trava de gravação passou a ter teste direto, e o publicado 7.82.1 (X das miniaturas) segue junto.

## 7.82.1 — Sem X vermelho nas miniaturas da foto do produto

- Worker: a gravação da sessão guardada só vale se a conferência começou estritamente depois da já gravada (antes aceitava empate no mesmo milissegundo, o que podia deixar uma resposta lenta regravar permissões antigas depois de uma revogação; o teste de corrida passou a ser determinístico).
- Para a equipe, as miniaturas abaixo da foto aberta não têm mais o X vermelho. O X vermelho fica só no canto esquerdo de cima da foto que está na tela, e tira aquela foto ou vídeo (com confirmação e Desfazer, como antes). Pedido do Pablo.

## 7.82.0 — Esteira abre mais rápido vindo da Gestão e fotos da caixa com revisão

- Quem tem a Esteira e abre a Gestão faz o servidor conferir e guardar a sessão em segundo plano (`GET /esteira/aquecer`, sem dado algum, no máximo uma vez a cada 4 min). Ao tocar em Esteira em seguida, a abertura não espera a conferência de sessão.
- O envio de fotos para a caixa passa pela mesma revisão de fotos de Fotos pedidas: ver em 4:5, girar, enquadrar, mudar a ordem, tirar e conferir antes de seguir para a lista do envio (que continua com o botão "Enviar fotos").

## 7.81.1 — Revisão de fotos publicada e conferência de arquivos públicos

- Corrige a 7.81.0: o módulo da revisão de fotos não constava na lista de arquivos publicados e dava 404 em produção, então "Adicionar fotos" mostrava erro. Agora está na lista.
- O `check_html.py` passa a conferir se todo `.js`/`.css` que uma página pública carrega (por tag ou por `carregarScript`) consta em `scripts/deploy/public-files.json`, para esse erro não se repetir.

## 7.81.0 — Revisar as fotos antes de adicionar ao produto

- Em Fotos pedidas e nas tarefas de fotos da Preparação, escolher as fotos abre uma tela de revisão: fotos grandes no formato 4:5 do site, enquadrar (a mesma janela da Gestão), girar, mudar a ordem, escolher a capa, tirar, ver "Como está hoje" e o que foi pedido. Nada é enviado antes de confirmar em "Adicionar N fotos".
- Depois de confirmar há 8 segundos para Desfazer; se a tela sair de cena, as fotos entram na fila na hora. A capa e a ordem escolhidas valem no produto. O limite de 8 fotos é respeitado na revisão.
- A tela é carregada só quando usada, sem pesar na abertura da Esteira.

## 7.80.0 — Esteira reabre sem esperar a conferência de sessão, com medição real e esqueleto de carregamento

- As leituras da Esteira (Hoje, primeiros cartões, tarefas, Fotos, Caixa e Preparação) aproveitam a última conferência de sessão feita ao vivo no Apps Script, guardada no D1 por até 10 minutos. Quem reabre a Esteira logo depois de usá-la não espera mais os 2–3,5 s da conferência.
- Escritas, `/esteira/sincronizar` e `/esteira/menu` continuam conferindo ao vivo, e cada conferência renova ou invalida o guardado. Passados 30 s, a leitura segue e uma conferência ao vivo corre em segundo plano: se o acesso caiu, a leitura seguinte é recusada (no máximo uma leitura de atraso). Uma conferência lenta que começou antes de uma revogação nunca regrava permissões antigas.
- O token da sessão não é gravado (só um hash de WhatsApp e sessão). A variável `SESSAO_CACHE=off` do Worker volta ao comportamento anterior.
- O app envia, sem identidade, o tempo até o primeiro item de trabalho (Hoje, Fotos e outras abas) com rede, núcleos e memória do aparelho; o Worker guarda em `est_medida` (45 dias) para medir o Android real. Só números e rótulos de uma lista fixa; nunca WhatsApp, sessão ou conteúdo.
- Enquanto a lista carrega, a Esteira mostra um esqueleto no formato dos cartões (sem animação para quem pede menos movimento), mantendo o texto para leitores de tela.

## 7.79.0 — Primeiro cartão de Hoje e Fotos em blocos

- Hoje mostra os primeiros cartões de conferência assim que o Worker devolve identidade, resumo e a lista já gerada do dia (D1 e catálogo em cache), sem esperar RH, geração, tarefas nem leitura remota do catálogo. A resposta completa só acrescenta o restante, reaproveita os cartões já na tela e mantém o botão no lugar.
- O pedido dos primeiros cartões começa no `<head>`, antes de a página e os scripts terminarem de baixar. Sem lista pronta, ou com Worker anterior, a abertura funciona como antes.
- Fotos mostra as ações na hora e carrega os pedidos e a Caixa como blocos independentes, cada um com a sua nova tentativa; as primeiras miniaturas têm prioridade.
- Worker: nova rota `/esteira/hoje/primeiros` (mesma autorização do menu); Caixa e Fotos de contas com acessos configuráveis não esperam o RH (o nome vem do que o D1 guardou no envio); o agendador renova o catálogo a cada ~6 min para a abertura não pagar a leitura lenta.

## 7.78.31 — Navegação durante a retomada da Esteira

- Depois de confirmar o acesso, a Esteira libera as abas enquanto o cache do aparelho abre. A tela recuperada respeita a aba que a pessoa escolher durante a espera.

## 7.78.30 — Inicialização da Esteira com fontes em segundo plano

- A Esteira abre e inicia as consultas mesmo enquanto Inter e Poppins carregam. Usa as fontes do aparelho durante a espera e aplica as fontes da loja quando chegam.

## 7.78.29 — Cache após a retomada da Esteira

- A cópia recém-validada passa a servir também para a troca de abas logo após reabrir a Esteira. A validade original das leituras e a atualização manual continuam funcionando.

## 7.78.28 — Consulta antecipada na aba Hoje

- Quando o dia já tem peças atribuídas, Hoje começa a buscar o catálogo enquanto consulta a equipe. As permissões continuam sendo confirmadas antes de entregar a lista.
- A telemetria de Hoje registra apenas a duração das etapas para localizar a origem da espera.

## 7.78.27 — Fotos e Caixa carregam em paralelo

- A primeira entrada em Fotos busca pedidos e Caixa ao mesmo tempo. O filtro, a paginação e a retomada local continuam disponíveis.

## 7.78.26 — Retomada de Fotos e Caixa na Esteira

- Confirma o acesso e a revisão enquanto abre o cache do aparelho. Com a mesma revisão, recupera Fotos, Caixa, páginas abertas, seleção e posição sem baixar as listas de novo.
- Persiste a Caixa depois de receber a resposta. Se a cópia estiver ausente ou ultrapassar o limite, usa a aba e o filtro guardados para buscar os dados atuais.

## 7.78.25 — Retomada e atualização seletiva na Esteira

- Voltar ao aplicativo conserva a tela enquanto o servidor confirma o acesso e consulta a revisão da aba ativa. Sem mudanças, a tela continua no mesmo ponto.
- Quando o navegador recria a página, a última aba e os dados recentes podem ser restaurados no mesmo aparelho após confirmação de acesso. A conferência em edição e os campos preparados para retomada continuam como rascunho.
- A primeira abertura mantém o resumo disponível enquanto busca a lista de Hoje. Busca de produtos e recuperação de senha passam a carregar seus scripts ao serem usadas.


## 7.78.24 — Informações de Hoje antes da lista completa da Esteira

- A abertura mostra o progresso já registrado e os avisos de pedidos enquanto a lista completa termina de carregar. Se a lista falhar, o resumo continua disponível com opção de tentar novamente.
- A carga completa sobrepõe consultas independentes e dispensa a listagem do catálogo quando nenhuma peça ou tarefa precisa dela.

## 7.78.23 — Inicialização, sessão e acesso da Esteira

- A Esteira consulta as colunas existentes e aplica apenas as que faltam. O índice de Preparação é instalado pelo mesmo fluxo e falhas do banco podem ser retentadas.
- A Esteira consulta as fontes de autorização a cada requisição e deixa de gravar no cache de permissões. A resposta informa separadamente o tempo da sessão no catálogo e, quando acionado, no RH.
- Quando uma leitura confirma a perda de acesso à Esteira, a aba deixa de exibir os dados anteriores e volta ao login com o aviso recebido. Restrições de ações específicas seguem exibindo o aviso da própria ação.

## 7.78.20 — Diagnóstico de falhas por aba da Esteira

- Registra a rota conhecida e a categoria de falha do servidor para facilitar o acompanhamento por aba. A mensagem apresentada ao usuário continua genérica.

## 7.78.19 — Atualização de tarefas sem recarregar Pedidos na Esteira

- Concluir ou criar uma tarefa atualiza as telas afetadas e reaproveita as leituras recentes das outras abas. Respostas de uma leitura invalidada cedem lugar ao retrato atualizado.

## 7.78.18 — Preparação em páginas na Esteira

- A aba monta os primeiros 24 produtos e carrega os próximos sob demanda. Tarefas avulsas e o resumo de fotos continuam na primeira leitura.
- A busca para colocar produtos em preparação considera também as peças das próximas páginas.

## 7.78.17 — Catálogo sob demanda na Preparação da Esteira

- A busca para colocar um produto em preparação e as fichas de cadastro fechadas passam a carregar quando abertas. A ficha continua abrindo automaticamente quando há conferência de cadastro pendente.
- As buscas que começam enquanto a mesma listagem está carregando compartilham a resposta.

## 7.78.16 — Inicialização da Esteira em paralelo com o RH

- Após confirmar o acesso, a consulta da equipe ao RH pode começar enquanto o D1 inicializa. A equipe legada continua a ser consultada depois de o banco estar pronto.

## 7.78.15 — Resumo do Painel da Esteira antes dos detalhes

- Conferências já gravadas, pendências e pedidos aparecem enquanto listas detalhadas e informações do catálogo carregam. Falhas de atualização deixam o resumo disponível com opção de tentar novamente.
- O servidor agrupa as listas por pessoa e deixa a contagem de famílias coerente entre o resumo e o painel completo.

## 7.78.14 — Configurações da Esteira com categorias em separado

- Funções, escala, regras e modelos abrem sem consultar o catálogo. A lista de categorias carrega em separado, com nova tentativa em caso de falha.
- O gestor pode salvar a reativação com as categorias indisponíveis. A categoria fixa cadastrada continua visível e só é enviada se houver edição nesse campo.

## 7.78.13 — Prazo de resposta da Esteira

- Permite que Hoje e as demais abas recebam respostas que levam mais de 20 segundos. Distingue espera esgotada, servidor inacessível e dispositivo offline.

## 7.78.10 — Pedidos, catálogo sob demanda e listas da Esteira

- O editor de Pedidos abre com dados do pedido e do fornecedor. Detalhes do catálogo entram conforme chegam, sem remontar os campos.
- Preparação e Fotos vazias deixam de consultar a lista completa do catálogo. O navegador carrega os detalhes quando são necessários.
- Duas aberturas simultâneas de Hoje gravam as atribuições e o foco de forma transacional. Quando a lista muda durante o cálculo, o Worker relê e recalcula.


## 7.78.7 — Menu da Esteira enquanto a lista de Hoje carrega

- A Esteira confirma em paralelo o acesso ao menu. Depois da confirmação, as abas permitidas ficam disponíveis enquanto as listas de Hoje terminam de carregar.


## 7.78.5 — Caixa de fotos com paginação no servidor

- A Caixa abre com as primeiras 24 fotos e permite carregar as anteriores sem perder as fotos já selecionadas. O servidor mantém contagens por situação e o mesmo controle de acesso.
- A Caixa consulta somente a referência mais antiga de cada foto repetida, inclusive quando o envio original está em outra página.


## 7.78.4 — Navegação e Fotos na Esteira

- O login inicia a Esteira uma vez. A navegação mantém o foco e a revalidação retoma só a aba em uso.
- Fotos começa a carregar a Caixa sem esperar pela fila local. Respostas atrasadas de outro filtro ou outra sessão deixam de substituir a tela.
- O navegador registra marcos de abertura e retorno às abas, disponíveis para medir no Android.


## 7.78.3 — Primeira etapa de desempenho da Esteira

- Hoje busca apenas os dados de conferência e família dos produtos da lista e agrupa as leituras independentes.
- Preparação agrupa tarefas por produto. Caixa e outras rotas evitam ler configurações que não usam. Requisições simultâneas compartilham a inicialização do banco.
- As leituras principais da Esteira informam tempos por etapa ao navegador do site, com acesso confirmado.


## 7.78.1 — Story no Instagram: "Media ID is not available" e "resource does not exist" não derrubam mais a postagem

- Causa: às vezes o Instagram ainda está preparando a mídia quando o servidor consulta ou publica. As duas mensagens eram tratadas como mídia inválida: a postagem gastava tentativa, recriava o container e esperava 5 min (o Story atrasava; ex.: Story de 19:20 ainda na fila às 20:00).
- Agora são tratadas como "preparando": volta em 1 min com o mesmo container, sem pausar o Instagram inteiro, e refaz o container na 3ª e na 5ª tentativa. Só vira erro depois de 6 tentativas.

## 7.77.1 — Mensageiro mostra a foto do story/post que o cliente compartilha no Instagram

- Antes: quando o cliente compartilhava um story ou post, a conversa mostrava só "Compartilhamento" (a imagem era descartada).
- Agora a imagem é copiada para o nosso armazenamento e aparece na conversa. Se o link não for uma imagem, continua só o aviso, sem gravar página como foto e sem ficar tentando de novo.
- Só vale para mensagens novas: as já recebidas não trazem mais o endereço da imagem.

## 7.77.0 — perfil "tudo menos Admin": Esteira, Mensageiro, Fotos com IA e Postador funcionam juntos

- Painel simplificado (perfil Equipe catálogo 1): continua escondendo pedidos, números, preços e configurações, mas agora mostra as ferramentas que a pessoa recebeu — Mensagens, Fotos com IA e Esteira. Antes escondia Fotos com IA mesmo com a permissão.
- Novo atalho "Esteira" em Ferramentas (quem tem o acesso Esteira ou é Admin total).
- Teste do servidor com o perfil completo sem Admin: Esteira, Postador, Fotos com IA e Mensageiro abrem; funil, métricas, exportar e configurações do Mensageiro continuam fechados.

## 7.76.2 — Esteira e demais acessos do RH funcionam mesmo com o Apps Script do catálogo desatualizado

- Causa: o servidor lia as permissões no Apps Script do catálogo publicado (4.29), que não conhece os Acessos configuráveis; por isso "Esteira", Postador, Fotos com IA e Mensageiro marcados no RH não chegavam e a Esteira respondia "Seu acesso não permite entrar".
- Agora, se o catálogo não devolver Acessos configuráveis, a sessão e a equipe da Esteira são conferidas no RH (fonte oficial). Se o RH falhar, nada muda. Quando o catálogo 4.30 for publicado, deixa de ser necessário.
- Teste do servidor cobre catálogo antigo sem/ com RH.

## 7.76.1 — Esteira: lista "Usadas" (e qualquer lista com mais de 100 fotos) volta a abrir

- A lista de fotos recebidas dava erro no servidor quando tinha 100 ou mais fotos diferentes (ex.: "Usadas · 121"), porque a consulta de fotos repetidas passava de 100 parâmetros, o limite do banco. Agora a consulta é feita em blocos.


## 7.76.0 — Esteira: quem tem o acesso "Esteira" entra

- Pessoa com o acesso "Esteira" em RH > Acessos recebia "Seu acesso não permite entrar na Esteira" quando a lista de equipe vinda do RH não a trazia (conta antiga, ajuste individual…). Agora o servidor trata quem tem o acesso como membro da equipe (confere e rodízio), como a própria tela da Esteira já diz. Sem o acesso continua barrado.


## 7.75.0 — Mensagens: aviso de acesso falso corrigido e recusa diz qual permissão falta

- App (atalho/notificação): quem tem acesso às Mensagens e não é Admin recebia "Sua conta não tem acesso ao módulo Mensagens" por engano, porque o app decidia antes de o servidor responder os direitos. Agora espera a resposta.
- Quando o servidor recusa uma ação de Mensagens, o aviso diz qual permissão falta (ex.: "Falta a permissão \"Responder e encerrar atendimentos\" (Acessos → Ferramentas de Mensagens)") e a ferramenta vem no campo `ferramenta`.


## 7.74.0 — Instagram: janela real de resposta e Acompanhar funcionando

- Instagram: o aviso "mais de 24 h" saiu. A regra real é 24 h padrão e até 7 dias com a etiqueta de atendente humano (o Worker já a usava); o aviso só aparece além dos 7 dias e o botão Enviar nunca é travado.
- Agendar e Acompanhar no Instagram só recusam horários depois dos 7 dias (antes: 24 h, por isso o Acompanhar quase não armava). Lembrete e agendadas saem com a etiqueta quando o prazo de 24 h passou; recusas da Meta viram erro claro em português e o Acompanhar não encerra por engano.
- Envio direto pela API da Meta (sem Zernio) também repete com a etiqueta.


## 7.73.0 — encerrar cliente fecha todos os canais; pontuação pela média dos canais

- Mensageiro: encerrar uma conversa (pela seleção, pelo menu da conversa, em lote ou automaticamente por falta de resposta no Acompanhar) encerra todos os canais abertos do mesmo cliente, na mesma operação. A pergunta "Incluir os outros canais deste cliente?" saiu; o aviso diz quais canais também serão encerrados.
- O Worker garante a regra (transação D1, idempotente, sem apagar dados) e reabrir continua individual.
- Ficha do cliente: uma venda encerrada em vários canais conta como uma compra só.
- Pontuação (Hist.): cliente com vários canais conta uma vez, pela média dos canais. Histórico antigo não é reescrito; o cálculo agrupa por rodada de encerramento. Regras e exemplos em docs/ia/mensageiro-pontuacao.md.

## 7.72.0 — painel abre mais leve no celular

- A lista de produtos do painel (e a vitrine) reconhece o tecido de cada produto por um índice lembrado, em vez de refazer a normalização de todos os apelidos para cada produto. No teste, desenhar 700 produtos caiu de ~57 ms para menos de 1 ms (mesmos resultados). No celular emulado esse trabalho ocupava ~1,4 s do processador logo ao abrir o painel, atrasando também o Mensageiro.

## 7.71.0 — Mensageiro: mensagem nova aparece sem esperar a lista

- Quando chega uma mensagem do cliente (ou ao voltar para a tela), ela aparece na conversa aberta na hora; a lista de conversas atualiza ao lado, sem segurar a mensagem (antes a conversa esperava a lista inteira recarregar).

## 7.70.0 — Mensageiro: fila de envio

- Dá para escrever e enviar outras mensagens enquanto uma ainda está saindo, na mesma conversa e em outras. Cada uma aparece na hora na conversa com ⏳ e vira ✓ quando o servidor confirma.
- Na mesma conversa a ordem é sempre a que você escreveu; conversas diferentes saem ao mesmo tempo.
- Se uma mensagem falha, as seguintes DA MESMA conversa esperam ("Aguardando a anterior") e as outras conversas seguem. "Tentar de novo" reenvia com a mesma chave (não duplica); "Descartar" libera as seguintes.
- O texto fica guardado no aparelho antes de sair e volta ao recarregar a página. Mensagem guardada há mais de 30 minutos não sai sozinha: pede para você conferir. Foto, vídeo e áudio entram na mesma ordem, mas ficam só na memória.

## 7.69.0 — Mensageiro mais rápido: abre na hora e conversa sem espera

- A lista de conversas, a conversa aberta e a troca de aba aparecem do que está guardado no aparelho (por conta, sem senhas, links ou fotos) enquanto a rede confirma em segundo plano; o campo de resposta não trava e o que você digitou não some quando a atualização chega.
- A lista não espera mais o resumo para carregar; ao encostar o dedo (ou parar o mouse) numa conversa, a leitura dela já começa.
- Servidor: resumo, lista e conversa fazem as consultas independentes ao mesmo tempo (antes em fila). Nenhum dado é migrado ou apagado.

## 7.67.0 — excluir solicitação de cliente, com permissão

- Mensageiro → Solicitações de clientes ganha "Excluir solicitação": confirmação nativa dizendo a consequência e aviso "Solicitação excluída · Desfazer". A solicitação some de todas as listas e filtros; fotos, conversa e registros continuam guardados (exclusão lógica, com quem excluiu e quando).
- Nova permissão "Excluir solicitações de clientes": por padrão só o Admin total; ele libera outras pessoas em Acessos → Ferramentas de Mensagens. O servidor recusa quem não tem a permissão, mesmo por chamada direta. Funciona para sessões já abertas.
- D1: duas colunas novas e opcionais (`excluida_em`, `excluida_por`) criadas de forma aditiva; nada é apagado.

## 7.66.0 — dívida de padrões: laranja, z-index e avisos (sem mudança visual)

- Laranja solto: 8 usos do laranja da marca em avisos, Minha conta, convite do app e telas de gestão passam a `var(--laranja, #E67E22)` (mesmo valor, com fallback); o check reconhece o fallback do próprio token como correto.
- z-index: nenhum valor mudou; os 24 casos sem degrau equivalente estão listados em `docs/ia/padroes-site.md` (seção 1.1) para decisão do dono.
- Currículo: o limite de escolhas usa o aviso padrão em vez de `alert()`.
- Baseline de `check_padroes.py`: 351 para 232 ocorrências (laranja-solto 321 para 203; alert 5 para 4).

## 7.65.0 — textos com concordância certa e acabamento visual

- Textos de interface após a troca de "peça" por "produto": "Produtos mais vistos", "os próximos produtos colocados em preparação", "o próximo produto", "produtos parados", "vendidos separadamente", "os marcados", "arquivados" e afins, com o gênero certo.
- Textos já gravados continuam reconhecidos: a dica da composição de Fotos IA vale para "peças" e "produtos vendidos separadamente"; o Histórico trata "Editou a peça" e "Editou o produto" como a mesma ação genérica. Nada foi apagado nem migrado.
- Mensagens no computador: as abas do painel estreito não partem mais a palavra ("Solicitações", "Em atendimento"); alvo de 44 px mantido.
- Currículos e "Minha conta": as abas voltam a dividir a linha (Entrar / Criar conta deixou de ficar com 75 px).
- Foco por teclado: anel laranja escuro (#D35400, contraste de 4,2:1 sobre branco; antes 2,9:1) em um único token, `--tk-foco-cor`.
- Lista da Gestão: caixa de seleção com borda branca, anel e sombra escuros; vazia e marcada ficam inequívocas sobre foto clara ou escura (alvo de 44 px igual).

## 7.64.0 — solicitações de clientes com fotos à vista e registro em segundo plano

- Solicitações de clientes mostra até três miniaturas (4:5) lado a lado em cada pedido; o toque amplia e permite passar por todas as fotos, anexar à resposta e voltar à lista.
- Registrar pedido ou fotos de cliente guarda tudo no aparelho e libera a conversa: o envio segue em segundo plano com um indicador flutuante (enviando, concluído ou precisa de atenção) e um painel para acompanhar, minimizar e tentar de novo.
- Reenvio seguro: o pedido e cada foto usam sempre os mesmos identificadores; fotos já confirmadas não sobem de novo e, se a página fechar, os envios guardados retomam ao reabrir o Mensageiro na mesma conta. Nenhuma mensagem é enviada ao cliente.

## [7.63.0] - 2026-11-08

Pagamento de dívida de padrão (catraca de `check_padroes.py`: 387 para 351 ocorrências), uma regra por commit, sem mudar `common.js`.

- `common.js?v=` igual em todas as páginas (7.59.0): só o parâmetro dos HTML mudou (index, esteira, fotos-ia, admin, treinamentos, currículos).
- 404, manual (redirecionamento), treino de cadastro (simulação) e fotos-ia passam a carregar `janelas.css`, `a11y.js` e `tk-padrao.css`. Na simulação a Escolha de categoria mantém os 52 px de antes e o "Preciso de uma ajudinha" ganhou área de toque de 44 px.
- Postagens: o fechar da Colagem e do menu "Adicionar à arte" usa `tk-fechar` (✕ 44 por 44 contornado; a Colagem deixou de ter o texto "✕ Fechar").
- Erro de envio ao Cloudinary e diagnóstico do Zernio sem "HTTP" na tela (o código aparece como "código 404").
- Treinamentos e Instagram (Descartar com Desfazer) usam `TKAviso` no lugar de aviso próprio; o teste local do push usa `SITE_URL`.
- `z-index` 20, 80 e 100 viraram `var(--z-sticky|menu|folha, N)` com o mesmo número (ordem das camadas igual, conferida por estilo calculado nas páginas tocadas).

## 7.62.2 — janelas sempre cabem na tela e arquivos novos chegam certos

- `janelas.css` e `a11y.js` agora têm `?v=` novo em todas as páginas (a correção das abas foi publicada sem trocar o número e o celular podia montar HTML novo com CSS velho).
- Folhas e janelas nunca passam da largura da tela (`max-width:100%`, blocos podem encolher, títulos e parágrafos longos quebram; selos e botões não mudam de tamanho).
- Novo check de CI `check_versao_assets.py`: CSS/JS alterado exige `?v=` novo nas páginas.
- Contagens dos chips de Público (Feminino/Infantil/Masculino) voltam a aparecer na vitrine.


## [7.62.0] - 2026-11-08

- Postagens: "Usar os N produtos juntos" não tem mais teto de 8. O botão fica habilitado com qualquer quantidade e a seleção inteira vai para a postagem, cada foto com os dados do seu produto (antes a oitava cortava os demais em silêncio).
- Prévias em grupos de dez, com "Anteriores / Próximas" e contagem ("1–10 de 100 fotos"): só esse grupo de canvases fica em memória no celular e o cache de imagens é limitado a 20.
- Story com mais de 60 mídias avisa antes de subir arquivos (a fila aceita 60 postagens por envio) e mantém a seleção para enviar em etapas.
- Substitui o PR #385 (parte de Postagens); a parte de registros de clientes/solicitações do #385 não entra nesta versão.

## [7.61.1] - 2026-11-08

- Corrige as faixas de abas (Postagens, Avisos e outras): na 7.61.0 cada aba ficou com a largura da tela inteira e só a primeira aparecia (sumiram Fila, Postar à mão, Já postadas…). A regra única das abas agora fixa a largura pelo texto. Teste novo `tests/abas_visiveis.py` (falha no código anterior).

## [7.61.0] - 2026-11-08

- Padrão de aparência único: novo `tk-padrao.css` (carrega por último em todas as páginas) concentra cores da marca, alvo de toque de 44 px, botão por papel (principal, secundário, perigoso, texto), campo (44 px, fonte 16, raio 8), chip, foco laranja de 3 px, foto 4:5 e selos. Os acabamentos deixam de repetir os tokens.
- Nenhum controle abaixo de 44 px nas telas medidas (vitrine, Gestão, Cadastro, Postagens, Instagram, Métricas, Push, Conexões, Tecidos, Famílias, Fotos IA, Esteira, RH, Verificar): botões dos cartões, chips, abas, tamanhos da vitrine, caixa de seleção da lista, remover foto do Cadastro.
- Cadastro da peça no padrão Opção A: laranja do token, campos de 44 px com raio 8, botão principal sem sombra e com texto escuro; chips e botões no mesmo formato do resto.
- Ações principais com um só raio e altura mínima de 48 px; ações perigosas (Descartar, Desconectar, Excluir) viram secundárias em vermelho; contraste do botão de Verificar corrigido.
- Foco visível único (laranja, 3 px) também em Treinamentos, Currículos e Verificar; tons de laranja e marrom soltos trocados pelos tokens.
- Chips marcados passam a expor `aria-pressed` (a11y.js) em Lista, Push, Métricas, Cadastro e filtros da vitrine; lupa em todas as caixas de busca.
- Foto de produto 4:5 também na vitrine (cartão e galeria) e no Instagram; selos de foto e de estado com um estilo e uma posição.
- Vitrine reserva a altura da grade e o deslocamento de layout em rede lenta cai de 0,155 para 0,025 no celular. Teste `tests/padrao_aparencia_ui.py` trava as regras.

## [7.60.0] - 2026-11-08

- Avisos que não travam a tela: novo `avisos.js` (região única empilhada, sucesso some em 6 s, erro fica até fechar, "Desfazer" quando reversível). Substitui os `alert()` de sucesso/informação da Gestão, Instagram, Conexões, Mensageiro, Postagens, Avisos e Pedir fotos; o aviso não cobre mais a faixa de juntar/separar.
- Confirmações: "toque de novo" da Esteira e das Famílias viram `confirm()` com a consequência; exclusões dizem "Não dá para desfazer"; nova senha em campo de senha numa janela (Treinamentos).
- Arquivar/reativar produto: botão travado, aviso de sucesso com Desfazer e motivo do erro. Treinamentos: aviso anunciado por leitor de tela e foto de perfil só aparece após o servidor confirmar.
- Vocabulário único: produto, seleção, Gestão, Pedir fotos, Público, Tentar de novo, "…", MB, você; plurais corretos. Telas vazias dizem o que fazer.
- Testes `padrao_vocabulario.py` e `avisos_padrao.py`.

## [7.59.0] - 2026-11-08

- Fotos leves: cada foto nova ganha, no momento do envio, cópias de 480 px e 240 px (feitas no aparelho, guardadas ao lado da original no Worker de mídia, contadas no limite de armazenamento). A vitrine, a lista do painel, as bolinhas de fotos e a seleção pedem a cópia (`?w=480`/`?w=240`); sem cópia, o Worker devolve a original. Vitrine em 390 px: de ~9,5 MB para ~0,5 MB de foto ao abrir (medido com fotos de 1080 px e serviços simulados).
- Fotos antigas: workflow manual `Cópias reduzidas das fotos antigas` (`scripts/fotos/gerar_minis.py`) gera as cópias em lotes, sem apagar nada e sem segredo novo (identidade OIDC do GitHub).
- Painel: a lista de produtos e as fotos só são montadas depois do login (antes: ~30 mil nós e ~2,4 MB de fotos atrás da janela de entrada). Lista grande aparece em duas etapas (80 primeiros cartões na hora).
- `common.js` (`fotoMini`) entra no APK: Android 2.4.23 (versionCode 30), sem mudança de comportamento do aplicativo. Todas as páginas passam a carregar `common.js?v=` igual à versão do site.

## [7.58.0] - 2026-11-07

- Regras iguais em todas as telas: a equipe só escolhe categoria já cadastrada (também na barra de seleção da Gestão); só o Admin total cria nome novo, e a trava agora vale no código, não só na aparência.
- Postagens, pedir fotos e foto do cliente ganham chave de operação: tocar de novo depois de um "sem confirmação" não duplica; a tela manda conferir a Fila.
- Preço: o filtro da vitrine compara o preço à vista (o mesmo do cartão) e o rótulo diz isso; o Google recebe o preço de tabela, igual ao compartilhamento da peça.
- Erros sempre em português (foto do cliente, famílias, treinamentos, currículo, Esteira, editor de visual): nunca JSON nem código HTTP. Telefone, contagem de fotos e data/hora de Fortaleza passam por funções únicas (padrao-dados.js).
- Disponibilidade mostra "R$ 89,90"; Gestão em "Mais recentes" sobe peça com foto nova; "Enviar para modelo IA" segue a mesma permissão do cartão; links compartilháveis usam o endereço oficial; desconto à vista lido de uma só constante.

## 7.57.0 — janelas e navegação com uma só gramática

- Toda janela do site fecha igual: botão ✕ de 44 px contornado no canto superior direito (`janelas.css`, classe `tk-fechar`), inclusive Minha conta, Seleção, Rastreio, Compartilhar, menu lateral e Filtros.
- Voltar do Android, Esc, foco inicial/devolvido e Tab preso valem também para a foto ampliada de Mensagens, foto de perfil, certificado, "Zerar dados" e tutorial de Treinamentos, "Escolher capa do vídeo" (agora fecha ao tocar fora), folhas da Esteira e painel de Filtros. O Esc dos Filtros só age quando eles são a janela do topo.
- Disponibilidade e as folhas de edição da Esteira perguntam antes de descartar o que foi alterado (toque fora, Esc, ✕ e Voltar).
- Aba/segmento ativo único (preto, `aria-selected`) em Avisos, Instagram, Postagens, Mensagens, Gestão do atendimento, Esteira, Fotos com IA, Treinamentos, Currículos e Minha conta. Fim do laranja que nunca valia.
- Altura das folhas em `dvh` (com reserva em `vh`) no painel, no detalhe do produto e na janela de avisos; fundo da página travado de um jeito só (`tk-travado`).
- Escala de camadas nomeada (`--z-*`) no lugar dos números soltos.
- Esteira ganha "‹ Gestão" para voltar; "Ir para o conteúdo" e foco laranja de 3 px em todas as páginas.


## [7.56.4] - 2026-11-08

- Mensagens: o envio deixa de demorar vários segundos. Cada mensagem fazia até 3 conferências seguidas de sessão no Google (2 a 3,5 s cada); agora faz no máximo 1, e as ações de rotina do atendimento (enviar, marcar como lida, encerrar, assumir, notas, ficha, agendar) aproveitam o cache de 2 minutos da leitura das conversas. Configurações e acessos continuam conferindo a sessão na hora.
- O nome do atendente e a assinatura saem de uma consulta só ao banco (antes até 6) e em paralelo; o "responsável" da conversa é gravado em segundo plano, sem a pessoa esperar.

## [7.56.3] - 2026-11-07

- Prova do manual: o estagiário (e qualquer pessoa) sempre consegue finalizar. Pergunta impossível de responder (sem alternativas) deixa de travar o botão Corrigir; se algo falhar na correção, o botão é liberado com explicação.
- Nota da avaliação fica guardada no aparelho até o servidor confirmar. Se o servidor recusar ou a internet cair, a tela diz o motivo em português (sessão, permissão, limite, conexão) e oferece "Enviar de novo"; ao entrar de novo, notas pendentes são reenviadas sozinhas (o servidor ignora repetição).

## [7.56.2] - 2026-11-07

- Pedido do cliente deixa de esperar indefinidamente: confirmações têm prazo e podem continuar com a mesma solicitação e as mesmas fotos.
- Rascunho e anexos pendentes ficam neste aparelho, separados por conta, para retomar após fechar ou recarregar; conclusão exige confirmação do servidor.
- Solicitações permite acrescentar fotos ao pedido já registrado, sem refazer texto/ficha; a mesma imagem não cria cópias no pedido, inclusive em tentativas concorrentes.
- Mostra a quantidade de fotos anexadas, prévias e andamento por arquivo. Nenhuma ação envia mensagem automaticamente.


## [7.56.1] - 2026-11-07

- Conclui a biblioteca de vídeos, recuperação por conta e seleção imediata de mídias do PR383, preservando as proteções de pausa, limite e recibos da7.56.0.
- Seleção imediata impedida por erro, falta de conexão ou limite deixa a fila comum seguir, sem liberar a próxima mídia selecionada nem repetir a que falhou.
- Corrige a atualização da fila e das fotos que reconstruía a aba Vídeos, removendo o seletor de arquivos durante o uso. Mantém o alvo de48px e os rascunhos.
- Integra solicitações de clientes com fotos privadas e resposta como rascunho, sem envio automático. Arquivo de fotos próprias permanece sujeito à permissão explícita do RH.


## [7.56.0] - 2026-11-06

- Postagens à prova de falhas bobas: uma falha nunca trava a fila dos outros. Série com parte em erro ou descartada fica “parada” com aviso e não segura o canal; no “Instagram + WhatsApp”, WhatsApp confirmado conta como parte enviada e o Story que faltou vira “Instagram não saiu — Repostar só o Story”. Vigia: nenhuma série segura o mesmo canal por mais de 20 min.
- Limite ou bloqueio do Instagram (“too many actions”, “action is blocked”, rate limit, códigos 4/9/17/32/368/613/80000–80014, subcódigos 2207042/2207051) vira pausa só do Instagram (15 → 30 → 60 → 120 min, volta ao normal após publicações bem-sucedidas), sem erro. Na pausa o WhatsApp do “ambos” sai no horário e o Instagram sai sozinho depois, sem duplicar o WhatsApp; Grupo e Status 2 seguem normais. Espaço mínimo entre publicações do Instagram (padrão 3 min, configurável pelo gestor), até no “Agora mesmo”.
- Token vencido ou sem permissão: pausa do Instagram e aviso ao gestor, sem marcar dezenas de itens como erro; reconectar o token encerra a pausa. Instabilidade do Instagram (rede/5xx): espera curta com tentativas limitadas. “Enviando” preso há mais de 30 min é recuperado sozinho, sem reenviar o que pode já ter saído no WhatsApp/Grupo.
- Fila: faixa discreta “Saúde das postagens” por canal, item “Aguardando pausa do Instagram” com horário previsto e botão do gestor “Retomar Instagram agora”.

## [7.55.7] - 2026-11-05

- Seleção de mídias inteiras permite escolher o início do lote e reestruturar a fila seguinte, mantendo canais juntos, ordem e intervalos, com comparação atômica e backup privado.
- Antecipar uma mídia insere seu bloco no horário viável escolhido, afastando os seguintes em vez de saltar para amanhã por falta de espaço.
- Repostagem preserva a origem da mídia e o intervalo editorial. Seletor de horários e chips acomodam telas estreitas com texto ampliado.


## [7.55.6] - 2026-11-05

- Fotos da Esteira preserva o contexto de trabalho: atualização explícita, sem reconstrução por timer, retomada ou conclusão em segundo plano.
- Pessoas editam descrições e observações dos próprios registros; Admin total edita todos, com histórico e proteção contra conflitos.
- Buscadores da Esteira iniciam em Ativas, permitem mudar a situação e filtrar por preço mínimo e máximo.


## [7.55.5] - 2026-11-05

- Recibos Wafly ausentes (404/REQUEST_NOT_FOUND) preservam a incerteza e o identificador original, sem liberar reenvio automático por ausência de recibo.


## [7.55.4] - 2026-11-05

- Alterar Horário ou Próximo livre calcula e grava um horário comum para todos os destinos pendentes da mesma mídia, incluindo registros antigos identificáveis. Evita que um canal fique16:00 e outro16:33 por ajustes separados.
- Reorganização da fila alinha os canais por origem; modo explícito de prioridade atende mídias parcialmente pendentes antes das ainda não iniciadas, com simulação e backup privado recuperável.
- Preserva publicados, envios em confirmação, pausas e intervalos; concorrência recusa a alteração inteira em vez de mover só alguns destinos. Nenhuma recuperação automática de erros históricos.


## [7.55.3] - 2026-11-05

- Agendamento da mesma mídia compartilha horário e intervalo entre Story, Grupo 1 e os dois Status, respeitando a fila e os mínimos de todos os destinos selecionados.
- Mantém partes de vídeo em ordem, recibos e gravação atômica dos destinos.


## [7.55.2] - 2026-11-05

- Status 2 verifica disponibilidade da agenda antes de enviar. Enquanto a Wafly não confirma contatos/privacidade, preserva as postagens agendadas e os horários, sem novos envios nem IDs de tentativa.
- Recusa `AUDIENCE_UNAVAILABLE` deixa de virar espera por recibo e erro 404; o teste de conexão informa a indisponibilidade da agenda mesmo com WhatsApp conectado.
- Instagram, grupo, Status 1 e comprovantes existentes preservados. Recuperação da agenda depende da Wafly; não significa que publicações reais foram retomadas.

## [7.55.1] - 2026-11-05

- Inclui JavaScript e CSS de permissões na lista pública do build. Omissão desses arquivos causava404 no RH após a publicação7.55.0.
- Build passa a recusar HTML com scripts/estilos locais ausentes; monitor de produção também confere os arquivos do RH. Jornada validada a partir do diretório preparado para publicação.

## [7.55.0] - 2026-11-05

- Nova aba Permissões no RH: criar, renomear e configurar acessos compartilhados, com exclusão por substituição e exceções individuais preservadas.
- Esteira passa a usar pessoas ativas com acesso à área para conferência e rodízio diário; Postador e Fotos IA recebem permissões próprias.
- RH mais compacto, com navegação, filtros e perfis expansíveis. Ativação completa depende da publicação manual de RH3.31 e catálogo4.30.


## [7.54.4] - 2026-11-05

- Separa credenciais dos Workers da zona DNS; confere decisões de estoque e mantém o funcionamento atual.


## [7.54.2] - 2026-11-04

- Corrige pré-checagem que exigia Node indevidamente para suítes autônomas em Python.
- Estabiliza a verificação da ordem de fotos no teste: aguarda a revalidação assíncrona, mantendo a mesma ordem exigida; base HTTP explícita para execução isolada.


## [7.54.1] - 2026-11-04

- Corrige falhas HTTP nos feeds, evita consultas simultâneas duplicadas e amplia monitor e testes do Worker OG.


## [7.54.0] - 2026-11-04

- Esteira: envios duráveis em segundo plano, acompanhamento e retomada por etapas, preservando a tarefa atual.
- Buscas Esteira/IA com produtos ao abrir, fotos recentes e características; IA com Cima, Baixo e Look.

## [7.53.5] - 2026-11-04

- Monitor público somente leitura e proteção verificável dos arquivos internos antigos; diagnóstico preciso do cache.


## [7.53.4] - 2026-11-04

- Confiabilidade interna: distribuição estática restrita, testes privados diretos e proteção contra repetição de pedidos


## [7.53.3] - 2026-11-04

- Status WhatsApp com referência real, seleção opcional de canais vinculados, Esteira com atualização por blocos e preparo das peças recebidas em Fotos IA preservando o lote anterior.


## [7.53.2] - 2026-11-03

- Gestão: ações de lote sempre visíveis, Separar na grade e envio das peças selecionadas para modelo IA, sem iniciar geração.


## [7.53.1] - 2026-11-03

- Retomada segura de postagens pendentes, limites por destino e fila sem bloqueio entre canais


## 7.53.0 — 03/11/2026
- **Fotos com IA ganhou página própria:** `fotos-ia.html`, acessível pela Gestão. Um editor por foto, com pessoas explícitas, look completo ou cima/baixo, referências do cadastro/aparelho, poses individuais, posição do grupo e direção visual TENKiTER. A mesma peça pode ser usada intencionalmente em pessoas diferentes. Opções avançadas ficam recolhidas, sem controles duplicados de quantidade.
- **Lotes recuperáveis:** rascunho IndexedDB por conta, edição e novas combinações durante o envio, estados de recebimento/criação/aprovação separados. Clique duplo e resposta perdida não repetem o pedido; confirmação por identidade antes de reenviar. Arquivos ainda não recebidos retomam ao reabrir a página. Os limites de referências e disponibilidade dos motores são informados antes do envio.
- **Correção do erro no envio dos lotes:** a estrutura específica de Fotos IA é verificada mesmo quando o marcador genérico do banco já está atualizado. Migração aditiva testada sobre banco antigo, preservando registros. Claim atômico no D1 impede processamento simultâneo do mesmo pedido. Erros não expõem SQL e explicam a confirmação necessária.
- **Resultados e catálogo:** histórico paginado e filtrado no servidor, aprovação, comparação sem substituir original, capa/galeria por produto e produto misto com vínculos e preços das peças. Atualização da fila preserva digitação e formulários abertos. Idade, público, tamanho e posição das peças são conferidos no cadastro pelo servidor e prevalecem sobre o estilo.
- **Validação:** jornadas simuladas de lote, falha parcial/resposta perdida, uso no produto e vitrine; banco SQLite real para migração/concorrência; mobile/desktop, 320 px, texto 130%, altura 470 e axe. Evidências e limites em `docs/ux/fotos-ia-pagina-20261103.md`. Nenhuma geração paga nem publicação a clientes realizada como teste. APK e Apps Script preservados.


## 7.52.0 — 03/11/2026
- **Esteira → pedir fotos do jeito que quer** (pedido do Pablo). Na conferência, "Pedir foto nova" virou **"Pedir fotos"** com opções prontas para tocar (várias de uma vez): **No pano**, **No manequim**, **Das outras cores/estampas** e **Outro (escrever)**, que abre um campo de texto; observação opcional. Também dá para pedir pela aba nova **Fotos** ("Pedir fotos de uma peça", com a busca do catálogo). Sem opção, ou "Outro" sem texto, a tela avisa em português e nada é gravado.
- **O pedido vira uma tarefa só de fotos** (`est_tarefa` com `origem='pedido_fotos'`, colunas aditivas `detalhe` e `op`). O cartão mostra só a foto atual (toque abre todas + "Ver no site"), nome/código, o que foi pedido (quem e quando), **Ver no site**, **Editar no cadastro**, **Adicionar fotos** (sobe direto ao servidor de fotos e acrescenta à galeria da peça, como a preparação) e **Feito**. Vários pedidos abertos da mesma peça ficam **no mesmo cartão**, cada um com a sua descrição; "Adicionar fotos" conclui todos de uma vez. Toque duplo/reenvio não duplica (op do aparelho) e o mesmo pedido aberto não se repete. Aparece na aba Fotos e no Hoje de quem está em Fotos; não aparece mais na Preparação (lá fica só "N peças com fotos pedidas → Ver na aba Fotos"). Aceitar a peça para o site não dispensa pedido de fotos. Conferência antiga sem opções continua criando "Foto nova".
- **Caixa de fotos da equipe** (aba Fotos). Qualquer pessoa da equipe envia **várias fotos de uma vez** (câmera ou galeria, até 20 por envio) com **descrição por foto e/ou para todas** e, se souber, liga a uma **peça do catálogo**. As fotos sobem ao servidor de fotos (R2) e ficam guardadas no aparelho (IndexedDB, sem senha nem dados de pessoas) até o servidor confirmar: **envio interrompido retoma** pelo "Tentar de novo" ou sozinho ao voltar para a aba Fotos, sem repetir foto (op idempotente). Foto repetida na mesma escolha fica de fora; repetida de outro envio entra com o aviso "Repetida — igual a uma enviada por X em dd/mm". Tabela nova `est_caixa` (só `CREATE TABLE IF NOT EXISTS`).
- **"Fotos recebidas" para o gestor** (Admin total e quem tem permissão de cadastrar peças): filtros Novas/Usadas/Descartadas, quem enviou e quando, descrições, peça indicada e repetidas. Escolhendo fotos: **Colocar num produto** (acrescenta à galeria, sugere a peça indicada, capa opcional, avisa peça arquivada e o limite de 8 fotos; conta como foto nova da peça), **Cadastrar produto novo** (abre a Gestão em outra aba já com as fotos — **um produto** com todas, ou **vários produtos** pelo "Cadastrar vários produtos" da 7.50.0, onde cada foto vira um produto e **"Unir fotos"** junta as do mesmo produto; as fotos entram pelo endereço, sem subir de novo; ficam "Em cadastro" e, quando cada produto é salvo, viram "Usada" com a peça criada) e **Descartar** (confirmação no botão; "Voltar para a caixa" desfaz descarte e cadastro não feito). Quem não cadastra vê só as próprias fotos e o que já foi usado. Arquivo novo `admin-caixa-fotos.js` (Gestão); no `admin.html`, o "Cadastrar vários produtos" aceita fotos que já estão no servidor (`window.tkVariasComFotos`) e `admin-instagram.js` ignora os avisos das fotos da caixa.
- **Preparação sem o bloco de instruções** ("Peça nova passa por aqui… 1… 2… 3…" saiu): fica o título, "Colocar peça em preparação" e a lista. Textos encurtados: busca de colocar ("Arquivada fica fora do site até ser aceita."), "Outras tarefas" sem parágrafo, tarefa de cadastro com uma linha.
- **Corrigido: "Cadastro conferido" duplicada na peça em preparação.** Causa: ao recolocar em preparação uma peça que já tinha passado por ela (aceita e colocada de novo) ou com dois toques simultâneos em "Preparar", `/esteira/preparar` inseria outra vez todas as tarefas do modelo; a leitura mostrava a feita da rodada anterior e a pendente nova. Agora cada título do modelo existe uma vez por peça (inserção condicional na mesma transação; a feita continua feita e a dispensada volta a pendente). Duplicatas antigas ficam **escondidas na leitura** (Preparação e Hoje), sem apagar nada do banco.
- Aba **Fotos** na Esteira (ponto discreto no celular quando há pendência). Service worker `tk-3.52.0`.
- Testes: `tests/worker_esteira_fotos.js` e `tests/esteira_fotos_ui.py` (novos, no CI e no `rodar_tudo.py`); `tests/esteira_ui.py` ajustado. Evidência em `docs/ux/esteira-fotos-20261103/`.

## [7.51.0] - 2026-11-03

- Fotos com IA: lotes por foto, fotos aprovadas nos produtos, composições vinculadas e comparação de motores Cloudflare.


## 7.50.0 — 03/11/2026
- **Cadastrar vários produtos com uniões** (pedido do Pablo). Toque em **"🔗 Unir fotos"**, marque as fotos que são do mesmo produto e toque em **"Unir N fotos"**: o grupo vira **um produto só** com essas fotos (a 1ª marcada é a capa; "Trocar capa" e "Desfazer" no próprio grupo). Grupos ganham borda colorida e número (G1, G2…); as outras fotos continuam soltas. O contador diz **"Vão ser criados N produtos"** (soltas + grupos) e o botão vira "Cadastrar N produtos". Cada grupo é **um** envio da fila assíncrona (capa + galeria, opId próprio), aproveitando o pré-envio — nada sobe de novo. Funciona por toque e por teclado (Espaço/Enter marcam).
- **"Juntar produtos repetidos" em segundo plano** (Gestão e loja). A janela fecha na hora e um aviso discreto mostra "Juntando 3 peças em TK-0821…" e depois **"Pronto: TK-0821 ficou com 6 fotos; 2 arquivadas."** ou o erro em português com **"Tentar de novo"**. A fila fica no aparelho (`fila-lote.js`, IndexedDB `tenkiter_lote_fila_v1`, sem credencial) e retoma depois de recarregar, com o mesmo opId (Web Locks evita duas abas repetindo). Usa a ação `juntarProdutos` que já existia; o Apps Script não mudou.
- **"Separar"** em produto com mais de 1 foto (menu ⋯ do card e "Mais ações" com uma peça marcada): prévia **"Vai virar 6 produtos"**, escolha entre **unir os novos numa família** (nova, ou a família atual da peça) ou **deixar soltos**. A original fica com a 1ª foto (e o vídeo); cada foto extra vira um produto com as mesmas informações (`create` com opId próprio, depois `update` da original, depois `/familias/ligar` com `juntar:true`). Roda em segundo plano, com progresso real ("2 de 5 novos"), e retoma de onde parou sem duplicar. Exige servidor 4.19+ (opId). Substitui o botão antigo que chamava uma ação inexistente (`separarProduto`).
- **Login instantâneo entre a loja e a Gestão:** quem já entrou num lado aparece logado **na hora** no outro (`sessao-rapida.js`: guarda só nome, perfil, nível e permissões presos a uma impressão da sessão — nunca senha, token ou telefone). O servidor confere por trás; se a sessão não valer mais, desloga com aviso ("Sua sessão terminou neste aparelho. Entre de novo para continuar."). Até a confirmação, excluir de vez, Conexões, Importar planilha, Avisos e Configurações ficam escondidos. `common.js` não mudou (APK).
- **Card da Gestão mostra quantas fotos a peça tem** ("📷 6" na miniatura, como a vitrine).
- **Minha seleção:** tocar na miniatura ou no nome do item abre a peça (por cima da seleção; voltar retorna a ela).
- **"Cadastrar peça" saiu do "O que fazer agora"** — o botão laranja "+ Cadastrar" logo abaixo já faz isso.
- Testes: `tests/gestao_unioes.py` (novo, 390 e 1440), `tests/juntar_admin.py` (segundo plano, recarregar no meio, erro e tentar de novo), `tests/selecao_botoes.py` e `tests/listas_so_admin.py` ajustados; simulação (`tests/mock.py`) do `juntarProdutos` mais fiel, ids próprios por produto criado e respostas seguradas para provar que a tela não espera. Evidência em `docs/ux/gestao-unioes-20261103.md`.

## 7.49.0 — 03/11/2026
- **Postagens: cada foto da peça sabe quando foi postada** (pedido do Pablo: "quero ver qual foi postado e qual não"). Conta qualquer canal; publicado e "Publicado sem confirmação" contam, feito à mão também; agendado, erro e cancelado não. A postagem nova guarda as fotos **originais** do catálogo que usou (coluna aditiva `postagem.fotos_origem`), inclusive as que entraram numa **colagem** ou num modelo/recorte que gera imagem nova; "Repostar" leva junto. Postagens antigas (sem esse registro) casam por endereço igual e, quando a mídia foi transformada, pela posição da foto na mesma peça — nada além disso é suposto.
- **Seleção de fotos no postador:** fotos já postadas vêm **desmarcadas** com o selo em texto **"Postada hoje" / "Postada há N dias"** (também no nome acessível); as não postadas vêm marcadas como antes (Feed escolhe a primeira não postada). Dá para marcar uma postada e usar normalmente (modelo, colagem etc.). Se todas já foram postadas, aparece o aviso "Todas as fotos desta peça já foram postadas (a mais recente há N dias)" e nada fica pré-marcado.
- **Lista de peças do postador:** sinal discreto por peça — "2 fotos novas para postar", "Tudo já postado há 5 dias" ou "Foto ainda não postada".
- **Foto nova sobe na ordem "mais recentes"** (vitrine e lista do postador). Só inclusão de foto conta (preço, nome, tamanho, estoque, reordenar ou trocar a capa por uma foto que já existia não contam; recorte de foto antiga no ✂ Enquadrar também não). Escolhendo outra ordem (nome, preço, novidades…), vale a escolha. Fonte da data: tabela `foto_catalogo` no Worker, alimentada pela Gestão ao salvar (`/esteira/toque` agora leva as fotos que entraram) e por comparação das fotos do catálogo (retrato diário e, no máximo a cada 15 min, quando o mapa público expira). Nada muda no Apps Script.
- **Rota pública `GET /catalogo/fotos-novas`** (só id da peça → data da última foto nova, cache de 5 min no KV e 60 s no navegador). A vitrine usa cache local + limite de 2,5 s: com o Worker fora ou lento, fica exatamente como antes. Rota com sessão `GET /post/fotos-postadas` para o postador.
- Arquivo novo `fotos-novas.js` (vitrine e painel). Service worker `tk-3.49.0`.
- Testes: `tests/worker_fotos_postadas.js` e `tests/fotos_postadas_ui.py` (novos, no CI e no `rodar_tudo.py`). Evidência em `docs/ux/fotos-postadas-20261102/`.

## 7.48.3 — 02/11/2026
- **Postagens no WhatsApp (Wafly) proativas** (decisão do Pablo). Quando a Wafly não confirma, o sistema consulta a cada ~1 min por até 10 min; sem resposta definitiva, marca **"Publicado sem confirmação"** (publicado, com aviso discreto em texto e ícone na Fila e em Já postadas) e a fila segue na ordem. Se a Wafly disser que não publicou (estado de falha ou recibo 404), reenvia **uma vez** logo em seguida com ID novo (`-r1`); se falhar de novo, fica em erro com o motivo em português e sai do fluxo automático — nada atrasado é publicado sozinho horas depois.
- **"Instagram + WhatsApp" não espera mais o WhatsApp:** o Instagram publica no horário e o Status 1 é acompanhado em paralelo, com estado próprio (colunas novas `zap_*`, aditivas; nenhum dado migrado ou apagado).
- **"Repostar"** (também para "Publicado sem confirmação") agenda no próximo horário livre do mesmo canal, depois das que já estão agendadas, e a tela informa o horário. No "ambos", reposta só o canal que não saiu ("Repostar só o WhatsApp", "Repostar só o Story" ou os dois). "Tentar de novo" virou "Postar agora mesmo assim" (opção secundária).
- **"Consultar resultado" sempre responde:** mostra o que a Wafly disse e a hora da consulta ("A Wafly ainda não confirmou (consultado às 18:05)", "Confirmado", "A Wafly diz que não publicou: reenviando agora"), com estado de carregamento. Postagens antigas presas (ex.: 916 e 927) só mudam quando alguém toca em Consultar/Repostar; o Instagram que não saiu nunca é publicado fora da vez.
- **Fila → Por canal:** um grupo por canal; o "Instagram + WhatsApp" aparece no grupo do Story e no WhatsApp Status 1, cada um com o estado do seu canal; contagens, "Marcar", intervalo e "próx." contam só aquele canal.
- **Fila → Por mídia:** ▲▼, Horário, Próximo livre, Postar agora (urgente) e Cancelar ficam numa barra no topo do card aberto e valem para todos os destinos da mídia, no mesmo horário; "Opções do canal" saiu. Cada destino mostra só canal, horário e estado; ações por destino aparecem só quando aquele destino precisa (consultar, repostar, descartar).
- **Já postadas:** mesmos modos da Fila (Por mídia / Por canal) e filtro por data e horário (Todos, Hoje, Ontem, 7 dias, Dia e hora).
- Testes: `tests/worker_zap_proativo.js` (novo), `tests/postagens_zap_proativo_ui.py` (novo); `worker_ig.js`, `worker_canal.js` e testes de fila ajustados à regra nova. Evidência em `docs/ux/postagens-zap-proativo-20261102.md`.

## 7.48.2 — 02/11/2026
- **Postagens → Fila → Por mídia em cards recolhidos** (pedido do Pablo). Cada mídia original começa fechada num card compacto com miniatura, tipo (foto, vídeo, carrossel com nº de fotos, vídeo com nº de partes), ordem na fila, próximo horário, autoria e um chip por destino com o estado em texto e ícone (horário agendado, Enviando, Publicado, Erro, Falta postar, Fila de conversão/Convertendo). Tocar no card (ou Enter/Espaço) mostra os destinos completos, as opções do canal e as ações de sempre. Aberto/fechado é preservado quando a fila se atualiza sozinha e ao alternar com "Por canal", sem pular a rolagem.
- **Miniatura vazia corrigida:** a imagem do card era criada sem `src` e preenchida com `atribSrc(img, url)`, mas `atribSrc` só devolve o texto `src="…"` para HTML — nada era aplicado e sobrava um quadrado branco. Agora a miniatura sai com `atribSrc` no próprio HTML. Vídeo usa o pôster `.jpg` do mesmo nome; se ele não existir (vídeos de Postagens no Worker de mídia não têm pôster), mostra o primeiro quadro do vídeo. Vídeo ainda em conversão mostra "Em processo" com ícone; mídia sem prévia mostra "Sem prévia" — nunca um quadrado vazio. O mesmo plano B vale para as miniaturas da visão "Por canal".
- Teste novo `tests/postagens_fila_midia_cards.py` (390 e 1440); `tests/postagens_fila_midia.py` abre o card antes de usar as ações. Evidência em `docs/ux/postagens-fila-midia-20261102.md`.

## 7.48.1 — 02/11/2026
- **Só o Admin total cria ou escreve nomes de categorias, tamanhos, cores e tecidos** (pedido do Pablo). Quem cadastra sem ser Admin total só escolhe o que já existe:
  - **Tecido (cadastro):** o campo não aceita escrever; toca-se num tecido cadastrado (toque de novo tira). O Admin total continua escrevendo e gerenciando nomes.
  - **"Não achei: criar tamanho novo" e "criar cor/estampa nova":** só aparecem para o Admin total (a criação também é recusada se chamada por fora).
  - **Edição em lote:** sem "Criar" para tamanho, cor ou categoria nova; avisa "Só o Admin total cria nomes novos".
- Teste novo `tests/listas_so_admin.py` (funcionária e Admin, 390 e 1440).

## 7.48.0 — 02/11/2026
- **Esteira — conferência sem quantidade obrigatória:** "Quantas peças você contou?" virou opcional. Em branco, a conferência é registrada e o estoque do site fica como está. O servidor recusa quantidade que não seja número inteiro, com aviso em português.
- **Fotos em tela cheia:** tocar na foto da peça (conferência, Hoje, cartão de família, Preparação, Outras tarefas, Painel e itens de pedido) abre todas as fotos e o vídeo da peça no visualizador do site, com **"Ver no site"** (peça ativa, outra aba). A galeria vem do catálogo público que a Esteira já lê.
- **"Editar no cadastro":** conferência, Preparação e Outras tarefas levam à edição normal da peça na Gestão (`admin.html?editar=<ID>`). O link espera a pessoa entrar e a lista carregar; sem permissão de cadastrar, peça inexistente ou link quebrado, mostra aviso legível.
- **Preparação mais clara:** passos do fluxo no topo; cada peça tem o quadro **"Dados do cadastro"** (fotos, nome, código, preço, categoria, público, tamanhos, cores, tecido, estoque, descrição), aberto enquanto falta conferir cadastro/cores e tamanhos. Tarefas do Hoje e Outras tarefas ficam agrupadas por peça, com foto, código, categoria, cores, tamanhos, estoque e quem pediu.
- **Fornecedores:** cadastro com nome (obrigatório), endereço e até 3 telefones (DDD + número). No "Novo pedido", o fornecedor é escolhido da lista (com busca quando a lista é grande), com "Cadastrar fornecedor" (já escolhe o novo) e "Editar dados". O pedido guarda o id do fornecedor e o nome; pedidos antigos com nome digitado continuam iguais. Só o Admin total (mesma permissão dos pedidos).
- **Busca no catálogo com filtros discretos** (Pedidos → Peça do catálogo, Preparação e Painel → colocar na lista): situação (ativas, esgotadas, arquivadas, todas), categoria e público. Escolher a categoria lista sem digitar; quando a peça está em outra situação, o aviso diz para trocar o filtro.
- **Nada de texto livre para categoria, público, tamanhos, cores e tecido na Esteira:** produto novo do pedido e "veio a mais" usam seleções com todas as opções da Gestão (categorias, públicos, tamanhos e cores do catálogo; tecidos do cadastro de tecidos). Valor antigo fora da lista aparece marcado e precisa ser trocado. O Worker confere de novo (`/esteira/listas`) e recusa nome que não existe; se as listas não responderem, não bloqueia.
- Worker: tabela `est_fornecedor`, colunas `est_pedido.fornecedor_id` e `est_pedido_item.tecido` (criadas sem mexer nos dados existentes).

## 7.47.1 — 02/11/2026
- **Família na edição:** tocar na foto de outra peça da família abre a edição daquela peça.
- **Lista da Gestão:** cards de peças com família mostram o selo "Família · N peças".
- **Ligar como família não liga de novo o que já tem família.** Se alguma peça marcada já está numa família, a janela mostra qual e em qual família, e só deixa continuar depois de escolher:
  - "Tirar desta seleção" (a peça fica onde está);
  - "Tirar da família" (com segundo toque; a peça fica livre para a família nova);
  - ou "Juntar todas na família …" (quando é uma família só).
  - Se todas já estão juntas, avisa que não há nada para ligar.
  - O servidor também recusa a ligação sem essa escolha.
- Corrigido: Esc na janela de famílias fechava duas vezes e podia sair da Gestão.

## 7.47.0 — 02/11/2026
- **Família de produtos reformulada:** família = o mesmo produto cadastrado em várias peças, que podem mudar por **estampa** ou por tamanho (não só tamanho).
- **Ligar como família só reconhece as peças:** a janela não pede nada (sem nome da família, sem "Tamanho/idade" digitado) e não muda nada nas peças. Mostra foto, nome, código e estoque de cada uma e um botão "Ligar N peças como família". O nome da família vem do nome das peças.
- **Nada é digitado à parte:** tamanho, idade e cor nunca são escritos pela pessoa para a família. Quando o nome já termina em tamanho/idade (ex.: "... P", "... 4 anos"), esse rótulo é aproveitado automaticamente; nas estampas o rótulo fica vazio e a foto identifica cada peça.
- **"+ Nova variação desta família"** (antes "+ Novo tamanho"): o cadastro vem igual à peça original, inclusive o nome; fotos, tamanhos, cores e quantidade vêm vazios. Sem campo extra obrigatório.
- **Sugestões de famílias** também juntam peças com o nome igual (estampas), além das que só mudam o tamanho no fim do nome.
- **Vitrine:** "Outros tamanhos" virou **"Outras opções"**, com a foto de cada peça (e o tamanho embaixo quando o nome traz); esgotada fica apagada.
- **Gestão (edição):** a caixa Família mostra a foto de cada peça, com a atual marcada.
- **Esteira:** o cartão da família mostra a foto de cada peça (e o tamanho, se houver) e conta "N peças".
- Famílias já ligadas continuam como estão (nenhuma migração ou exclusão).

## 7.46.1 — 02/11/2026
- Esteira: Limpeza, Caixa, Fotos e Atendimento online já vêm com instruções iniciais (editáveis em Configurações; campo vazio volta ao texto inicial).
- Testes atualizados ao comportamento atual: agendamento (aviso dentro da gaveta, assinatura no texto, anexos antes dos atalhos) e retomada do app (clipe abre a gaveta nativa 2.4.22).

## 7.46.0 — Mensageiro: clipe do app abre a gaveta de anexos estilo WhatsApp (Android 2.4.22) — 02/11/2026
- **No app (2.4.22 / code 29)**, tocar no clipe abre direto uma gaveta nativa, sem o menu intermediário de 3 opções:
  - primeiro quadrado "Câmera" + grade das fotos e vídeos recentes do aparelho, com seleção múltipla numerada na ordem do toque (até 30), duração nos vídeos e botão "Enviar (N)";
  - atalhos "Galeria completa" (seletor do sistema, vários arquivos) e "Áudio de arquivo" (mesma função de antes);
  - câmera dentro do app (CameraX 1.4.1): toque tira foto, segurar grava vídeo (ou alterna Foto/Vídeo), troca frontal/traseira, flash/luz, prévia com Refazer/Enviar.
- **Qualidade dentro dos limites atuais**: vídeo MP4 H.264 Full HD 1080p/30 a 2,8 Mbps (HD 720p se o aparelho não tiver 1080p) com contador e parada automática antes de 15 MB (~40 s); opção "HD · até 1:35" para vídeos longos. Foto na maior resolução do sensor, JPEG 95, girada e só reduzida se passar de 5 MB (limite de imagem da Wafly/WhatsApp); o site não a reduz de novo.
- Tudo entra no mesmo seletor `#ms-arquivo`: prévia, legenda, fila de vários anexos, preparo de vídeo e envio continuam os do site. Nada é enviado pela gaveta.
- Permissões pedidas na hora do uso, com acesso parcial do Android 14 ("Liberar mais fotos"); se negar, abre o seletor do sistema. Enquanto espia (sem atender), câmera e áudio ficam bloqueados com aviso.
- Site no navegador/computador e apps antigos (sem `TKAndroid.gavetaAnexo`) mantêm o menu de 3 opções.
- Validação em aparelho físico pendente.

## 7.45.0 — Esteira: lista focada por categoria, gestor altera as listas, reativação de peça parada e painel completo (entrega 5) — 02/11/2026
- **Lista focada por categoria** (`estMontarListas_`, padrão ligado): cada funcionária recebe os 20 itens concentrados numa categoria principal do dia.
  - Categorias ranqueadas pela soma das pontuações dos 20 itens mais urgentes de cada uma (família = 1 item; exclusões de sempre).
  - Pessoas diferentes ficam com categorias diferentes; rodízio entre dias pela tabela nova `est_foco (data, whats, categoria)`: a categoria de ontem pesa ×0,2, anteontem ×0,45, até 6 dias ×0,75.
  - Categoria fixa por pessoa (Configurações) é respeitada. Faltando itens, completa com a próxima categoria mais urgente, agrupada, evitando o foco das outras.
  - Desligado, a montagem é a de antes. A aba Hoje mostra "Categoria do dia".
- **Gestor altera as listas** (Admin total, Painel → "Ver e alterar a lista"): tirar, colocar (busca no catálogo; família entra inteira), mover para outra pessoa, trocar a categoria do dia (refaz só os não conferidos) e refazer a lista. Item já conferido não sai. Rotas `POST /esteira/lista/tirar|colocar|mover|categoria|refazer`.
- **Reativação de peça parada:**
  - O cron (a cada minuto) faz só uma leitura no KV; uma vez por dia, depois da hora configurada (padrão 6h de Fortaleza, com trava e data no KV e no D1), tira um retrato do catálogo público: `est_estoque (produto, data, estoque)` só quando o estoque muda, retratos com mais de 120 dias apagados.
  - `est_produto.ult_queda_em` muda quando o estoque cai; queda explicada por conferência não conta como venda.
  - Dias parado = hoje − maior data entre última queda, cadastro, aceite e início da observação (1º retrato). Família avaliada junta. Fora: peça em preparação, sem estoque informado ou com estoque 0.
  - Degraus configuráveis (padrão 30/60/90): tarefa "Foto nova" (30) e "Vídeo curto" (60) para Fotos, origem `reativacao`, uma vez por período parado e sem duplicar tarefa aberta. 60+: "Sugerir para Postagens" (só aviso). 90+: "Sugestões de promoção/combinação". O sistema nunca muda preço; "Dispensar por 30 dias" (`POST /esteira/reativacao/dispensar`).
- **Painel completo:** listas por pessoa; "Chegaram e não foram para o site" (preparação há mais de 3 dias); "Esperando Aceitar para o site"; pedidos a caminho (com atraso) e esperando aprovação; peças paradas por degrau e tarefas de reativação abertas; diferença por fornecedor (chegadas de 180 dias, tabela com rolagem própria).
- **Configurações:** foco por categoria, categoria fixa por pessoa, degraus da reativação e hora do retrato (salvamento parcial preserva o resto).
- Testes: `worker_esteira.js` 183 ok; `esteira_ui.py` 221 ok.

## 7.44.0 — Família de produtos (Esteira, entrega 4) — 01/11/2026
- **Família de produtos:** a loja cadastra o mesmo modelo uma vez por tamanho ou idade ("Sunga infantil masculino P", "... M", "... G"). Cada tamanho continua um produto separado, com fotos, estoque e link próprios. Agora esses produtos ficam ligados numa família. A planilha e o Apps Script não mudam: a ligação fica no D1 do instagram-worker (`fam_familia`, `fam_membro`).
- **Servidor (instagram-worker):**
  - `GET /familias` é pública (sem sessão, com CORS das demais rotas). Devolve só id, nome e membros (produto, rótulo, ordem), com cache de 5 min no KV e 60 s no navegador/borda. O cache é limpo a cada mudança.
  - Rotas para `catalogo_cadastrar` ou `gerir_acessos`: `POST /familias/ligar`, `/familias/membro`, `/familias/desligar` (família com uma peça só é desfeita), `/familias/ignorar` e `GET /familias/sugestoes`.
  - As sugestões agrupam peças do catálogo com o mesmo nome depois de tirar o tamanho/idade do fim (PP…EXG, G1–G4, U/Único, 1–16, 34–56, "N anos", "N meses", RN, "Tam N", "Nº N"), ignorando acento e caixa. Só entram grupos de 2 ou mais que ainda não são família.
- **Gestão (admin.html + admin-familias.js):**
  - Na edição da peça aparece a família, com **"+ Novo tamanho desta família"** e **"Tirar da família"** (com segundo toque para confirmar).
  - "+ Novo tamanho" abre o cadastro já preenchido a partir da peça, pelo fluxo de duplicar: nome sem o tamanho e o campo **"Tamanho/idade desta peça"**, que completa o nome final. Fotos, tamanhos, cores e quantidade ficam vazios. Se a peça original ainda não tem família, o formulário também confirma o tamanho dela.
  - Quando o cadastro dá certo, a peça nova entra na família. Se o servidor das famílias estiver fora, a ligação fica guardada no aparelho e é refeita na próxima abertura da Gestão.
  - Seleção em lote: **"Ligar como família"**. A janela sugere o nome da família e o tamanho/idade de cada peça para conferir.
  - **"Sugestões de famílias"** (botão no topo da lista): grupos com fotos e tamanhos, com "Ligar" ou "Ignorar". Ignorar vale para toda a equipe.
- **Vitrine (catalogo.js):** continua um card por tamanho, mas os cards da mesma família ficam sempre lado a lado, na ordem da família. O bloco entra na posição do primeiro membro na ordenação atual. Filtros e busca valem por produto: se só parte dos tamanhos passa, aparecem só esses, ainda juntos.
  - Na peça aberta, **"Outros tamanhos: P · M · G"** leva aos irmãos.
  - `/familias` tem limite de 2,5 s e cache local de 10 min. Se falhar ou demorar, a vitrine fica como antes. A primeira pintura nunca espera essa resposta. Quando a lista chega depois, a grade só é reorganizada se a pessoa ainda está no topo e sem janela aberta; nos outros casos, isso fica para a próxima renderização.
- **Esteira:**
  - Na lista diária, a família conta como 1 dos 20 itens e vai inteira para a mesma pessoa. A pontuação da família é a do membro mais urgente. Tamanho conferido ou atualizado à mão há pouco continua fora; os outros vêm juntos.
  - Na aba Hoje, a família aparece num cartão com os tamanhos dentro. A conferência continua por tamanho, e a família só conta como feita quando todos os tamanhos dela foram conferidos.
  - O progresso "X/20" e o Painel contam a família como 1 (`est_lista.familia`).

## 7.43.0 — Esteira de Produtos (entrega 3: Pedidos, chegada com contagem cega e aprovação) — 01/11/2026
- Nova aba **Pedidos** na esteira.html. Admin total monta o pedido ao fornecedor: fornecedor, previsão de chegada, fotos do pedido (só ela vê) e itens. Cada item é **reposição** de peça do catálogo (busca por nome ou código) ou **produto novo** (nome, categoria, público, preço de venda, tamanhos, cores e fotos do fornecedor), com quantidade e **custo unitário**. O editor soma as peças e o custo. "Salvar e marcar como enviado" deixa o pedido "a caminho".
- **Chegada (equipe):** "Chegou mercadoria" lista os pedidos a caminho. Na **contagem cega**, a pessoa não vê nem a quantidade pedida nem o custo. Ela digita o que contou e o sistema responde na hora "Bateu com o pedido" ou "Não bateu com o pedido", com "Recontar" ou "Confirmar". Também há "Não veio" e "+ Veio um modelo que não está aqui" (nome, quantidade e foto pela câmera ou galeria, pelo mesmo envio da entrega 2). O botão "Enviar para a Karla aprovar" só funciona com tudo contado e as diferenças confirmadas.
- **Aprovação (Admin total):** mostra só as diferenças (faltou, sobrou, não veio, veio a mais) e "N itens vieram certos". A decisão é por item:
  - faltou ou não veio: aceitar o que veio ou cobrar o fornecedor;
  - sobrou: ficar com tudo ou devolver a sobra;
  - veio a mais: incluir no estoque (com custo, categoria e público) ou devolver.
- **"Aprovar e liberar para preparação":**
  - **Reposição:** a quantidade aceita é somada ao estoque, pelo update completo do catálogo.
  - **Produto novo:** é criado com a mesma ação `create` do painel (a foto do fornecedor vira a capa; o custo nunca vai à planilha), arquivado logo em seguida (`bulkUpdate` arquivar) e colocado em **Preparação**. Só aparece no site depois de "Aceitar para o site".
  - Cada passo fica registrado por item no servidor (`/esteira/pedidos/aplicado`). Se algo falhar, a tela diz o que foi feito e o que falta, e oferece "Tentar de novo" item a item, sem duplicar: o produto criado fica guardado, o create leva um `opId` por item, e a soma de estoque guarda o valor de partida.
  - No fim, a tela mostra o resumo do que cobrar e do que devolver ao fornecedor.
- **Aba Hoje:** a equipe vê o aviso "Chegou pedido para conferir". O Admin vê "Chegada esperando aprovação" e o aviso de itens aprovados que ainda não foram ao catálogo.
- **Servidor (instagram-worker, bloco Esteira):**
  - tabelas `est_pedido` e `est_pedido_item` (com as colunas extras `fotos` no pedido e `aplic` no item);
  - rotas `/esteira/pedidos*`;
  - as respostas para quem não é Admin total são montadas por lista branca, sem `custo` nem `qtd_pedida`. O teste comprova isso.
- No celular do Admin, as 5 abas usam nomes curtos ("Preparo", "Ajustes"); o nome completo continua no leitor de tela.

## 7.42.0 — Esteira de Produtos (entrega 2: Preparação) — 01/11/2026
- Nova aba **Preparação** na esteira.html (toda a equipe vê): cada peça em preparação mostra foto, nome, progresso e o checklist de tarefas com "Feito", observação curta e "Desfazer".
- Tarefas padrão (editáveis em Configurações → Tarefas da preparação): Cadastro conferido, 1ª foto, Fotos de detalhe, Foto no manequim, Conferir cores e tamanhos — cada uma com a função que faz. Quem está na função do dia marca; Admin total e quem tem "Aceita para o site" marcam qualquer uma.
- Tarefa de foto: "Adicionar fotos" (câmera ou galeria) sobe pelo mesmo servidor de fotos do painel (`tenkiter-midia` /u) e acrescenta à galeria da peça pelo pacote completo do `update` (peça sem foto: a primeira vira capa).
- **Aceitar para o site** (Admin total ou marca "aceita"), com confirmação no próprio botão: peça arquivada é reativada no catálogo (`bulkUpdate` reativar) antes de registrar; peça já ativa só é marcada. O que faltava fica dispensado.
- "Colocar peça em preparação" com busca por nome/código no catálogo; tarefa avulsa por peça.
- Aba **Hoje** ganha "Tarefas da sua função". "Pedir foto nova" na conferência cria a tarefa "Foto nova" para quem está em Fotos.
- Servidor: tabela `est_tarefa`, colunas novas em `est_produto` (`etapa`, `aceito_em`, `aceito_por` e referência do nome/foto) por ALTER seguro; rotas `/esteira/preparacao`, `/preparar`, `/tarefa`, `/tarefa-nova`, `/aceitar`; Configurações aceitam salvamento parcial (`modelosPreparacao`).





## [7.41.1] - 2026-11-01

- Individuais/Grupos fixos em Em atendimento e Todos; grupos internos entram direto em atendimento e não são encerrados nem contam nas regras de clientes.
- Pendentes destacados por quantidade e espera, usando a meta do canal e animação breve com movimento reduzido respeitado.
- Busca geral inclui encerrados, ignora os filtros da lista e agrupa todos os canais pela identidade, preservando homônimos separados e situação por conversa. Resultados adicionais têm paginação explícita.

## 7.41.0 — Esteira de Produtos (entrega 1) — 01/11/2026
- Nova página independente **esteira.html** (mesmo login do site e do Mensageiro): tela **Hoje** com 20 peças por funcionária para conferir ao longo do dia, função do rodízio com instruções e escala do dia.
- Escolha das peças por pontuação (nunca conferida, dias sem conferência, antiguidade, dias sem atualização, estoque baixo, diferença anterior), agrupando categoria/público para facilitar achar na arara; peça conferida ou atualizada à mão nos últimos 21 dias fica de fora; listas não se repetem entre as funcionárias.
- Conferir peça: mostra cadastro, última atualização e última conferência; contagem com aviso quando difere do site; tirar tamanhos/cores que acabaram; pedir foto nova. O que mudar é salvo no produto pelo mesmo caminho da edição em lote.
- Painel (Admin total): progresso de cada uma, diferença site × loja em 30 dias e idade das peças. Configurações (só Admin total): equipe marcada à mão (confere, rodízio, atendente, aceita para o site), escala padrão da semana + troca manual do dia, funções e instruções, peças por pessoa, dias sem repetir e pesos.
- Gestão e Disponibilidade rápida avisam a Esteira quando fotos, tamanhos, cores ou estoque mudam à mão (preço e descrição não contam).
- Servidor: rotas `/esteira/*` e tabelas `est_*` no D1; catálogo lido da lista pública (cache 10 min). Testes: `tests/worker_esteira.js`, `tests/esteira_ui.py`.

## [7.40.45] - 2026-11-01

- Mensageiro com topo e seções compactos, filtros sob demanda e indicação dos filtros ativos; responsável e histórico deixam de disputar espaço com o telefone.
- Homônimos mantêm o telefone visível para identificação; detalhes completos seguem na conversa. A ordem da fila e a alternância de layouts permanecem iguais.
- No APK, a navegação web respeita a área já reservada pela Activity, evitando uma segunda reserva inferior. Conteúdo remoto, sem novo APK.

## [7.40.44] - 2026-11-01

- Histórico de relacionamento discreto nos cards e conversas para o atendente, no site e APK; detalhes distinguem ocorrências registradas dos eventos que contam para a nota.
- A ordem da fila e as regras de pontuação permanecem iguais.

## [7.40.43] - 2026-11-01

- Gestão com tempos observados, disponibilidade, filtros de espera e ações sem contar entradas no aplicativo.
- Pontuação explicável para retomadas; regras configuráveis de cortesia e retorno ao atendimento anterior.
- Lista com não respondidos acima, canais vinculados juntos e visual contínuo opcional no site e APK.


## [7.40.42] - 2026-10-31

- Central do gestor do Mensageiro com dados reais e configurações; fila por mídia e intervalo entre vídeos originais.


## [7.40.41] - 2026-10-31

- Vídeos selecionados juntos são preparados em segundo plano, com progresso por original, retomada automática do rascunho e inclusão das partes em ordem. A configuração da postagem continua livre durante o preparo.

## [7.40.40] - 2026-10-31

- Preparação de vídeo com progresso de envio, estados claros, bloqueio de repetição e recuperação sem reenviar o original.


## [7.40.39] - 2026-10-31

- Vídeos completos divididos em partes ordenadas; regra exclusiva para continuidade sem intervalo e câmera Android com tamanho controlado.


## [7.40.38] - 2026-10-31

- Processador de vídeo com identificação HTTP explícita; ações de gestão ocultas para atendentes e campos de regras com alvo de 48 px.


## [7.40.37] - 2026-10-31

- Encaminhamento com busca completa, paginação, voltar/Escape e preservação do rascunho; retry não reutiliza citação na próxima mensagem.
- Seleção múltipla preserva fotos válidas mesmo quando um vídeo é recusado ou cancelado.
- Vídeos do Mensageiro usam a mesma regra no WhatsApp e Instagram, preservando a duração; Postagens prepara uma mídia comum de 3–30 s para Status, Grupo e Story, com escolha explícita do trecho e prévia antes de usar.
- Preparação privada sem conversor pago automático; é possível fechar e recuperar o resultado selecionando o mesmo original.
- Equipe/fila atualizam sem recarga manual; painel aceita Todos, separa encerramento de resposta e informa horários/cobertura dos indicadores.
- Android 2.4.13/code 20: câmera acessível por Gravar vídeo, galeria múltipla preservada e atualizador/manifesto vinculados à release assinada. Homologação em aparelho físico permanece pendente.


## [7.40.36] - 2026-10-30

- **Responder uma mensagem específica** na conversa: cada bolha (do cliente e sua) tem a ação **Responder**, que abre uma faixa de prévia acima do compositor com **autor + trecho citado** e um **X** para cancelar
- No **WhatsApp** a resposta sai como **citação nativa**: a mensagem vai com o id da citada (`messageId` no `/send-text` da Wafly), então o cliente vê no app dele exatamente a que mensagem você respondeu
- No **Instagram** a citação vai **dentro do texto**, como `> trecho citado` — a API não tem citação nativa. Se houver foto/vídeo junto, o painel avisa: o Instagram não aceita texto com mídia, então mande a citação numa mensagem só de texto
- A citação aparece **também no histórico do painel**, na bolha enviada, ao recarregar a página — o vínculo (id citado, autor e trecho) é gravado na própria mensagem
- Só dá para citar mensagem **da mesma conversa**: citar mensagem de outra conversa é recusado com aviso, e um envio sem id real (incerto) não inventa `messageId`
- Cabeçalho e as **quatro abas** intactos; a ação fica na linha da hora e respeita alvo de toque de 44px no celular, onde não existe hover
- A **gaveta de Produtos** passou a escrever os tamanhos como a equipe fala: `P · M · G` no cartão e `P, M, G` na mensagem
- `ESQUEMA_` em `20261030-citar-6`; testes novos `tests/worker_citar_mensagem.js` e `tests/mensagens_citacao_ui.py` (320/390/1440 com axe) rodando no CI

## [7.40.35] - 2026-10-30

- Painel de Mensagens reorganizado em **quatro abas de fluxo**: Em atendimento, Pendentes, Todos e Encerrados
- **Pendentes é só leitura**: a conversa abre em modo espiar e o compositor só libera depois de tocar em **Atender**, que move a conversa para Em atendimento já com o responsável
- **Encerrados voltam sozinhos**: se o cliente escrever numa conversa encerrada, ela volta para Pendentes com todo o histórico, **sem** responsável atribuído automaticamente e com um aviso explicando a reabertura
- **Em atendimento** tem filtro **Todos / Só meus** e o atalho **Só não respondidos**
- **Todos** mostra o que não está encerrado; **Encerrados** é o histórico
- O canal (WhatsApp 1, WhatsApp 2, Instagram) deixou de ser aba e virou **filtro** na mesma linha — os filtros antigos (grupos, notas, não lidas, retomada) continuam no painel Filtros
- Nada indicado desapareceu: não lidas, tempo sem resposta, canal de origem, responsável, espiar e assumir continuam visíveis
- Cabeçalho com a mesma altura no Android; as quatro abas não quebram palavra nem cortam texto, mesmo com fonte em 200%

## [7.40.34] - 2026-10-30

- Nova conversa **envia pelo WhatsApp**: a loja escreve primeiro pelo WhatsApp 1 ou 2 (número com DDD) usando a integração já existente, com as credenciais só no servidor (Conexões)
- O envio usa o mesmo caminho de uma resposta normal: reserva por idLocal, recibo do provedor e bolha gravada — toque duplo não manda duas vezes
- Instagram continua **apenas abrindo** a conversa: a API oficial não permite que a loja escreva primeiro, e o campo de mensagem nem aparece nesse canal
- Campos da gaveta empilhados (rótulo em cima, campo embaixo): "WhatsApp com DDD" e "Mensagem" deixam de ser cortados em tela estreita
- Totais da equipe com plural correto ("1 encerramento", "3 respostas")

## [7.40.33] - 2026-10-30

- Equipe e atividade: presença aproximada (2 minutos), totais por pessoa e trilha das ações confirmadas — retomado do #305
- Nova conversa: abre conversa por WhatsApp (número com DDD) ou por @ do Instagram que já escreveu para a loja, sem enviar nada
- A trilha guarda a ação e o cliente, nunca o texto da mensagem; ação que falha não entra na trilha


## [7.40.32] - 2026-10-30

- Filas de espera e atendimento com Todos/Meus sem aumentar o cabeçalho


## [7.40.31] - 2026-10-30

- Agendar com anexos, Acompanhar em horas úteis e painel de agendamentos


## [7.40.22] - 2026-10-28

- Disponibiliza Android 2.4.5 assinado: retomada, Voltar, áudio nativo e seletor visual


## [7.40.21] - 2026-10-28

- Corrige retomada da sessão, Voltar da notificação e prepara áudio e seletor visual nativos no Android 2.4.5


## [7.40.20] - 2026-10-28

- Disponibiliza Android 2.4.4 com assinatura preservada e manifesto conferido


## [7.40.19] - 2026-10-28

- Notas da equipe em Espiar, filtro Com notas, acessos por ferramenta, downloads e filtros de produtos no atendimento


## [7.40.18] - 2026-10-28

- App Mensagens: Voltar após abrir por notificação permanece na lista e ignora respostas atrasadas; aba Instagram não herda filtros ocultos de grupos ou etiquetas do WhatsApp


## [7.40.17] - 2026-10-28

- Instagram: recebimento durável com recuperação automática de falhas. Catálogo: fotos extras sem sobrepor botões e cartões alinhados. Alterações do APK retiradas por orientação do proprietário.


## 7.40.16 — 28/10/2026
- Mensagens: quem fala pelo WhatsApp 1 e pelo WhatsApp 2 com o mesmo número aparece agrupado na lista (como as pessoas vinculadas), sem precisar vincular à mão.

## 7.40.15 — 28/10/2026
- Mensagens: **Funil de vendas** (⋯ → Funil de vendas). Um quadro com uma coluna para cada etiqueta de venda (Novo cliente, Reserva, Aguardando pagamento, Pago, Enviado — as mesmas de Etiquetas; se a equipe renomear ou arquivar, o quadro acompanha). Cada cartão é uma pessoa: nome, canal, prévia, há quanto tempo e responsável. Respeita a aba de canal (Todas, WhatsApp 1, WhatsApp 2, Instagram).
- Mover o cartão troca só a etapa da venda da pessoa; as outras etiquetas (ex.: Troca) ficam. No celular: uma coluna por tela (deslize ou use ‹ ›) e toque no cartão para “Mover para…”, “Tirar do funil” ou “Abrir conversa”. No computador: colunas lado a lado, arrastar e soltar, ou clicar/Enter no cartão para o mesmo menu.
- Servidor: `GET /msg/funil?canal=` (só conversas individuais abertas; a pessoa com vários canais aparece uma vez, pela conversa mais recente; até 30 cartões por coluna, com o total) e `POST /msg/funil/mover` (`etiqueta: 0` tira a etapa). Erros em português.

## 7.40.14 — 28/10/2026
- Mensagens: **Ficha do cliente** — toque no nome/avatar da conversa (ou ⋯ → Ficha do cliente…). Num só lugar: tamanhos que a cliente usa (atalhos PP a GG e 36 a 46 + texto), preferências, cidade/bairro, etiquetas (com “Mudar etiquetas”), as 5 notas internas mais recentes, compras (conversas encerradas como “Vendeu”, com data e canal) e os canais vinculados (WhatsApp 1/2/Instagram, com “Abrir”).
- A ficha é da pessoa: vale para todos os canais vinculados, como notas e etiquetas. Só mostra o que existe (“Nenhuma compra registrada ainda”). A faixa da conversa mostra discretamente “Veste M · 38”.
- Servidor: tabela `msg_ficha`, `GET/POST /msg/ficha` (tamanhos até 60 letras, preferências até 300, cidade até 60; erros em português). Um “Vendeu” corrigido logo depois (sem mensagem no meio) não conta como compra.

## 7.40.13 — 28/10/2026
- Mensagens: **Agendar mensagem** (menu ⋯ da conversa). Escreva agora e escolha “Daqui a 1 hora”, “Amanhã 8h”, “Amanhã 14h” ou o dia e a hora (horário de Fortaleza); o servidor envia sozinho na hora marcada, sem duplicar.
- A conversa mostra uma faixa “1 mensagem agendada para amanhã 08:00 · Ver”; dá para cancelar antes de sair, e falhas ficam registradas com o motivo.

## 7.40.12 — 28/10/2026
- Mensagens: filtro **Retomar** — clientes que pararam de responder (última mensagem foi da loja) ou com etiqueta Reserva/Aguardando pagamento, parados entre 1 e 30 dias. Use o atalho /retorno para chamar de volta.
- Meta de resposta: cliente esperando há mais de 15 min aparece em vermelho na lista, com ⚠.

## 7.40.11 — 28/10/2026
- App Mensagens: abre na hora com o login guardado no aparelho (a conferência com o servidor de contas segue por trás) e mostra as conversas salvas enquanto atualiza.
- Menu ⋯ no app Android 2.4.3: Atualizar app e Permissões do app.

## 7.40.10 — 28/10/2026
- App Mensagens: o Voltar do celular, numa conversa aberta pelo aviso, volta para a lista de conversas em vez de mandar o app para o fundo.

## 7.40.9 — Respostas automáticas e atalhos — 2026-10-28

- Mensagens → Respostas: 11 atalhos prontos (/oi, /preco, /foto, /tamanho, /entrega, /outracidade, /pix, /endereco, /retorno, /obrigado, /saiu), semeados uma vez sem apagar as respostas que a equipe já tinha. Escrever "/oi" e espaço na mensagem coloca o texto; [nome] vira o nome da atendente; o primeiro [colchete] fica selecionado e o envio é bloqueado enquanto houver [valor…], [chave Pix] ou [nome] sem completar. O /pix vem com [chave Pix] e [nome] para a loja completar no app (nada da chave fica no código).
- Mensagens → ⋯ → **Respostas automáticas…** (desligadas por padrão): Boas-vindas (loja aberta, conversa parada havia 12 h, uma vez) e Fora do horário (loja fechada, no máximo 1 vez por período fechado, com {abertura} = "hoje às 7h30", "amanhã às 7h30", "segunda às 7h30", "amanhã às 8h"…). Horário de Fortaleza: seg–sex 7h30–18h, sáb 7h30–14h, domingo fechado; feriados com comércio aberto (8h–13h) editáveis no app. Fora do horário não sai se alguém da equipe respondeu nos últimos 30 min.
- Nunca em grupos, respostas a status sem texto, reações ou mensagens da loja. Sai pela mesma função do "Enviar", com o selo "Automática" na conversa; não vira responsável, não tira a conversa de "Falta responder" e não conta nas métricas de demora. Falha de envio não derruba o webhook e aparece no diagnóstico da gaveta.
- Servidor: `GET/POST /msg/auto`, tabela `msg_auto_envio` (não repetir), cfg `msg_auto`, `msg_auto_diag` e `msg_resp_semeada`. Testes: `worker_mensagens_conversa` 320, `worker_mobile_push` OK.

## 7.40.8 — 28/10/2026
- App Mensagens: a tela não fica mais em branco com a barra Catálogo/Gestão depois do Voltar; se a janela fechar, ela reabre sozinha.
- App Android 2.4.1: a tela carregada fica guardada enquanto o app vive em segundo plano.

## 7.40.7 — Trocar usuário — 2026-10-28

- Mensagens → ⋯ → **Trocar usuário…**: mostra as contas já usadas neste aparelho, com "Usar" para trocar com um toque, "Esquecer" para tirar da lista e "Entrar com outra conta". Trocar não apaga as conversas carregadas. Vale no site e no atendimento do app.

## 7.40.6 — Responsável pela conversa — 2026-10-28

- Quem responde primeiro uma conversa sem responsável vira o responsável, automaticamente.
- Conversa: "Responsável: Pablo" com Liberar, ou o botão Assumir, na faixa abaixo do cabeçalho.
- Lista: "Resp.: Pablo" em cada linha e o filtro **Minhas**.
- Servidor: coluna `dono` em `msg_conversa`, `POST /msg/dono` e `filtro=minhas`. O nome é o de "Respondendo como". Teste: `worker_mensagens_conversa` 277.

## 7.40.5 — Diagnóstico de status no WhatsApp 1 — 2026-10-28

- Servidor: guarda o formato (só nomes de campos e se veio sinal de resposta a status) do último texto comum de cada WhatsApp, para comparar o WhatsApp 1 (respostas a status chegando sem a referência) com o WhatsApp 2 (chegando certo).

## 7.40.4 — Etiquetas nas conversas — 2026-10-28

- Conversa: faixa logo abaixo do cabeçalho com as etiquetas da pessoa e "+ Etiqueta". A gaveta tem a **etapa da venda** (uma por vez: Novo cliente, Reserva, Aguardando pagamento, Pago, Enviado) e **outras** (Troca), com Salvar.
- Lista: até duas etiquetas em cada linha (ponto de cor + nome) e uma fileira de filtros por etiqueta, com a contagem de pessoas.
- As etiquetas valem para a pessoa, somando os canais vinculados.
- Servidor: tabelas `msg_etiqueta` e `msg_alvo_etiqueta`, `GET /msg/etiquetas` (cria as padrão na primeira vez), `POST /msg/rotular` e `etiqueta=` em `/msg/conversas`. Teste: `worker_mensagens_conversa` 275.

## 7.40.3 — Nota interna na conversa — 2026-10-28

- Conversa: botão **Nota** na barra (ao lado de Produtos e Respostas). Com ele ligado, a caixa fica amarela e o texto vira nota interna, que só a equipe vê; nada é enviado ao cliente.
- A nota aparece no fio como cartão amarelo de largura total, com "Só a equipe vê · autor · hora", e vale para todos os canais vinculados da pessoa.
- Servidor: tabela `msg_nota`, `POST /msg/notas` e as notas junto com `/msg/mensagens`. Teste: `worker_mensagens_conversa` 271.

## 7.40.2 — Aviso quando as mensagens param de chegar — 2026-10-28

- Mensagens: faixa vermelha no topo da lista ("Mensagens não estão chegando desde HH:MM") quando o servidor recusa os avisos do WhatsApp ou do Instagram, como no limite do banco em 27/10. Some sozinha quando uma mensagem volta a ser gravada.
- Servidor: marca a falha no KV só quando um aviso falha (no máximo uma gravação a cada 20 s); a tela confere a cada ~40 s, junto com os contadores. Precisa de 2 falhas para avisar, para um erro isolado não acender a faixa.

## 7.40.1 — Conversa mais limpa — 2026-10-28

- "Foi resposta a um story? Ver stories no ar" aparece só na última mensagem recebida sem contexto, e não mais embaixo de cada mensagem.

## 7.40.0 — APK 2.3: pessoas, contatos e contexto real de stories — 2026-10-28

- Não lidas e Falta responder usam a mesma base ativa: pendente inclui toda não lida mais leitura sem resposta; encerradas ficam fora. Contadores identificam pessoas, reunindo canais explicitamente vinculados. Grupos começam desligados e podem ser ligados manualmente.
- Canais de uma pessoa ficam juntos, ordenados internamente pela última mensagem; o bloco sobe pela atividade mais recente. Canais secundários têm apresentação compacta. Aba Nos 2 WhatsApp removida.
- Cabeçalho da conversa abre cadastro com nome, WhatsApp principal/segundo número e vínculo com conversas do Instagram/WhatsApp, sem juntar por nome parecido. Mensagens e histórico de cada canal são preservados.
- Índice privado dos nomes do Google Contatos por telefone normalizado. A importação existente alimentava relatório/limpeza, sem indexar nomes no atendimento; novo fluxo apenas lê Google e resolve nomes no servidor. Nome confirmado manualmente tem prioridade.
- Wafly: referências dentro de texto/contexto, mídia citada e correlação pelo ID de status/publicação. Captura de status próprio quando o provedor entrega o callback. Contexto disponível tem prioridade sobre candidato; aproximação é rotulada.
- Instagram/Zernio: storyReply do webhook/metadados ou lista de mensagens, correspondência por IDs, MIME de vídeo salvo diretamente e recuperação limitada de contexto antigo disponível no provedor. Sem resposta enviada/confirmada como efeito de consulta.
- APK com conversa sem cabeçalho duplicado, bolhas adaptáveis, datas, prévias autenticadas e vídeo interno. Produtos em janela ampla com linhas de altura variável, fotos maiores, ordenação por código recente e ações por peça/seleção.
- APK 2.3.0/code6 mantém assinatura anterior e atualizador verificado. Testes simulados e revisão estética documentados; codecs/teclado/FCM/instalação ainda exigem conferência física.


## 7.39.0 — APK 2.2: seleção e ferramentas completas do atendimento — 2026-10-27

- Corrige toque prolongado consumido pelos controles da linha. Texto, avatar e Espiar selecionam a conversa sem abri-la; botão Selecionar visível e barra com Encerrar/Lidas/Mais. Sincronização não interrompe gesto nem desloca a linha durante a seleção.
- Painel de atendimento e gráfico por hora, configurações de leitura/nome/assinatura, exportação TXT/CSV/JSON e cópia para IA passam a funcionar na tela nativa pelas rotas existentes.
- Conexões WhatsApp/Instagram, diagnósticos, pausa e retomada, segredo/assinatura Meta e ponte Google Contatos (cópia, relatório somente leitura e desligamento) disponíveis no menu nativo. Alterações exigem ações explícitas.
- Produtos com fotos, estoque, busca sem acentos, seleção persistente e links; contexto de stories publicados; histórico anterior além da janela local e botão de novas mensagens. Avisos locais podem ser descartados sem reenviar.
- Integra as mudanças simultâneas até 7.38.2 sem perda: prévia de links no compositor e contatos por partes com progresso/parada/tela acesa.
- APK 2.2.0/code5, mesma assinatura. 38 testes Android simulados; lint Release sem erros. Não envia mensagens ou muda conexões reais como teste.
## 7.38.2 — Conferir as entregas do Zernio — 2026-10-27

- Conexões → Instagram Direct · Zernio: botões **"Conferir entregas"** e **"Testar aviso"**. O servidor pergunta ao próprio Zernio se o aviso de mensagens está ativo, se aponta para este servidor e para o Instagram da loja, e mostra as últimas 10 entregas com o resultado (ex.: "failed (HTTP 404)"). "Testar aviso" pede ao Zernio um aviso de teste e confere se ele chegou aqui.
- Motivo: às 18:12 de 27/10, as DMs novas (respostas a story e "Oi") não chegaram ao servidor; o último aviso recebido foi às 17:57.
- Worker: `POST /msg/zernio/config {diagnostico|testar}` (`GET /v1/webhooks/settings`, `/v1/webhooks/logs`, `POST /v1/webhooks/test`); nunca devolve chave nem segredo.
- Testes: `worker_mensagens_conversa` 247, `conexoes_zernio` 30. SW tk-3.38.23.

## 7.38.1 — Aviso no celular na hora para DM do Instagram — 2026-10-27

- O aviso no celular (app Android) de uma DM nova do Instagram sai assim que o Zernio entrega a mensagem, como já era no WhatsApp. Antes ele ficava na fila esperando a rodada de 1 minuto, e a primeira DM real (27/10, 17:57) ficou sem aviso.
- Medição da primeira DM real: o Zernio leva de 7 a 9 s para avisar o nosso servidor; o nosso servidor grava em menos de 1 s; o site confere a cada 4 s e o app a cada 8 s com a tela aberta.
- Teste: `worker_mobile_push` (DM avisa sem esperar o cron; resposta da loja não avisa).

## 7.38.0 — Cofre mostra também as chaves do servidor das Mensagens — 2026-10-27

- O "Cofre das chaves" (Conexões) passa a listar e copiar as chaves guardadas no servidor das Mensagens: **Zernio**, Wafly 1 e 2 (instância e tokens), Wame, Gemini, FreeConvert, ponte do Google Contatos e chave do aplicativo Android. Mostra só o final de cada uma; a chave continua indo direto para a área de transferência, nunca para a tela.
- Mesma dupla verificação: o servidor repassa a senha ao Apps Script e usa o mesmo código de abertura de 5 minutos. Senha errada conta uma vez só; com o servidor fora do ar, o cofre abre só com as chaves do Apps Script. Trancar ou fechar a janela tranca os dois.
- Instagram Direct · Zernio: novo botão **"Ligar mensagens do Direct"** quando a chave e o Instagram já estão guardados mas o aviso de mensagens está desligado. Usa a chave guardada, sem precisar colar de novo.
- Botão "Copiar" sem chave fica cinza (antes parecia ativo).
- Worker: rotas `/cofre/itens`, `/cofre/abrir`, `/cofre/revelar` e `/cofre/fechar` (só quem gere acessos; código conferido em tempo constante; até 30 cópias em 10 min; registra quem copiou, sem o valor).
- Service worker renovado (tk-3.38.22).

## 7.37.0 — Instagram Direct nas Mensagens pelo Zernio — 2026-10-27

- Ao salvar a chave (ou escolher o Instagram) em Conexões, o servidor liga no Zernio o aviso de mensagens novas, só para o Instagram da loja, com senha própria (assinatura HMAC-SHA256).
- As DMs entram em Mensagens → Instagram com o nome do cliente. Fotos, vídeos, áudios e a menção da loja no story do cliente são copiados para o nosso armazenamento.
- **Story respondido:** o servidor busca no Zernio qual story o cliente respondeu. Se foi publicado pelo site, a conversa mostra a nossa foto (e o produto, quando escolhido); se não, copia a imagem do story antes de o link vencer.
- Responder pelo painel sai pelo Zernio, na conversa certa. Passadas 24 h, tenta de novo com a marcação de atendimento humano da Meta (vale até 7 dias, só para resposta digitada por pessoa). Respostas dadas pelo app do Instagram também aparecem na conversa.
- Conexões mostra "mensagens do Direct ligadas" e a hora do último aviso; remover a chave desliga o aviso no Zernio.
- Worker: rota `/wh/zernio/<segredo>` (responde na hora e grava em segundo plano), tabela `msg_zernio_conv` e envio por `POST /v1/inbox/conversations/{id}/messages`.
- Service worker renovado (tk-3.38.21).

## 7.36.0 — Google Contatos: limpeza aprovada e cadastro automático "TM Cliente" — 2026-10-27

- No relatório, o botão **"Aplicar a limpeza aprovada"** faz tudo em 5 etapas, com a faixa de progresso, a tela acesa e o aviso antes de sair:
  1. cópia de segurança nova (em partes);
  2. leitura dos contatos (relatório novo, com o plano completo);
  3. juntar as pessoas repetidas (fica o contato de nome mais completo; os outros nomes vão para a observação "Também salvo como: …"; telefones e e-mails de todos ficam no que fica);
  4. padronizar os números (+55 e o 9 do celular; 9 dígitos sem DDD ganham o 88; fixo não ganha o 9; número estrangeiro não muda);
  5. criar quem conversou no WhatsApp e não está no Google como **"TM Cliente nome do WhatsApp"** (ou o número) no marcador "Tenkiter Clientes G".
- Ao terminar, liga o **cadastro automático**: cada número novo que escreve no WhatsApp entra numa fila e, a cada minuto, até 5 viram "TM Cliente …" no Google (sem duplicar). Liga e desliga em Configurações → Google Contatos.
- Worker: plano completo em `msg_contatos_plano` (repetidos ligados entre si viram um grupo só), `/msg/contatos/limpeza` por etapas (exige cópia com menos de 6 horas), fila `msg_contatos_fila` e `/msg/contatos/auto`. 9 dígitos sem DDD passam a valer como DDD 88 no relatório.
- Pede a ponte 1.2 (`juntar_lote`, `padronizar_parte`, `criar_lote`, com as chamadas em lote do Google).
- Conexões → Zernio: com mais de um Instagram conectado, o servidor prefere o da loja (nome com "tenkiter") e a tela mostra "Qual Instagram é o da loja?" para escolher (`listar`/`escolher` usam a chave já guardada).
- Service worker renovado (tk-3.38.20).

## 7.35.0 — Chave do Zernio em Conexões e Google Contatos para contas grandes — 2026-10-27

- Gestão → Conexões → Instagram ganhou o bloco "Instagram Direct · Zernio": passo a passo curto, campo de senha para a chave de API e os botões "Salvar e conferir" e "Remover chave".
- O servidor confere a chave listando as contas no Zernio (nada é enviado) e mostra qual Instagram está conectado. A chave fica só no servidor (`zernio_chave`) e nunca volta para a tela.
- Nesta etapa só guarda a chave; as DMs do Instagram entram nas Mensagens na próxima versão.
- Botões da tela Conexões com 44 px de altura (eram 40).
- Google Contatos: o andamento e o resultado de ligar, cópia de segurança e relatório ficam escritos dentro do quadro (antes era um aviso que sumia em 9 segundos, e a cópia pode passar de um minuto).
- Google Contatos para contas grandes (15 mil+ contatos):
  - a cópia de segurança sai em partes pela ponte 1.1 (`backup_parte`): arquivos `parte-NN.json` numa subpasta de "TENKiTER backups";
  - o relatório lê uma página por vez (`etapa: inicio/parte/fim`) e guarda só o necessário numa tabela temporária, apagada no fim;
  - faixa fixa no pé da tela com o progresso ("5.000 de 15.300 contatos"), tela acesa (Wake Lock, quando o aparelho deixa), aviso antes de sair da página e confirmação ao fechar as Mensagens; botões dos contatos travados enquanto roda; sem rede, a mesma parte é tentada de novo até 3 vezes.
- Teste `conexoes_unificada` atualizado para o grupo Android (7 grupos).
- Service worker renovado (tk-3.38.19).

## 7.34.0 — Mensagens: prévia do link escolhida em cada mensagem — 2026-10-27

- No WhatsApp, quando a mensagem tem link, aparece logo acima do campo a caixinha "Mostrar prévia do link (miniatura)". A última escolha de cada canal fica lembrada no aparelho; começa desmarcada.
- Marcada, a mensagem sai pelo envio "link com prévia" da Wafly (`/send-link`), usando o primeiro link do texto. O cartão leva o nome e o preço da peça, "Peças separadas para você" numa seleção ou o nome da loja nos links do site. Link de fora fica com o que o WhatsApp encontrar.
- Desmarcada, ou sem link, tudo continua como antes (texto simples). No Instagram a caixinha não aparece.
- Worker: `/msg/enviar` aceita `previa`, `previaTitulo` e `previaDescricao` (limpos e cortados em 100/200 letras).
- Service worker renovado (tk-3.38.18).

## 7.33.1 — Manifesto do atualizador Android sem cache — 2026-10-27

- Corrige entrega do manifesto 2.0.1 após publicação do APK 2.1.0: configura no-store na origem Render, preservando as demais regras de cabeçalho.
- Deploy passa a conferir no endereço público versão, código, tamanho, SHA, URL do APK e proibição de cache. A versão do site sozinha deixa de ser evidência de que o botão oferece o APK certo.
- Mantém APK 2.1.0/code4 e sua assinatura; não exige outro instalador.


## 7.33.0 — APK 2.1: atendimento nativo e notificações informativas — 2026-10-27

- Lista nativa com canais e contagens locais, grupos/individuais, não lidas, falta responder com tempo de espera, nos dois WhatsApp e encerradas. Contato formatado, indicação de respostas da loja e seleção de até 50 conversas por menu ou toque longo.
- Espiar mantém a conversa não lida; só a abertura normal em primeiro plano confirma leitura, respeitando a configuração de leitura no celular do canal. Ações em lote usam as rotas existentes de leitura, encerramento com motivo e reabertura.
- Produtos e seleções com preços compatíveis com o catálogo, respostas rápidas editáveis para toda a equipe e assinatura conforme configuração do site.
- Fotos/contextos abrem no app; outros anexos no visualizador Android. Envio de foto/vídeo/áudio e gravação AAC com revisão, sem reenvio automático. URLs de mídia e credenciais não entram no banco local.
- Notificações com nome, canal, trecho/tipo da mensagem, ações Espiar/Abrir e privacidade de tela bloqueada. Tarefa antiga consulta a mensagem mais recente; notificações de conversas já lidas/encerradas são descartadas.
- Paginação estável por data+ID e sincronização incremental; primeiro cursor preservado durante a carga inicial. APK 2.1.0/code 4 com a assinatura anterior, disponível pelo atualizador.


## 7.32.1 — APK 2.0.1: caixa de conversas mais clara — 2026-10-27

- Explica a ordem por última mensagem, mostra horário/ontem/data, preserva a ordem temporal também no filtro Não lidas e usa desempate estável por ID.
- Faixa compacta com Todas, Não lidas e seletor de canal; busca e sincronização na mesma linha, sem título duplicado.
- Não lidas são identificadas por texto e nome em negrito; singular correto; tipos de mídia ficam legíveis.
- Atualização assinada com a mesma chave, disponível pelo botão Atualizar app.


## 7.32.0 — APK Mensagens 2.0 e distribuição de atualizações — 2026-10-27

- Nova caixa Android nativa com banco SQLite, leitura local, filtro, busca e resposta de texto. Histórico mais antigo e anexos seguem acessíveis em Completo.
- Sessão cifrada com Android Keystore; logout/troca de conta removem o banco anterior. Sincronização por extensão de notificação OneSignal e WorkManager, com tarefa periódica de recuperação.
- Botão Atualizar app consulta android/latest.json, baixa a release oficial, confere hash/tamanho/package/versão/assinatura e abre o instalador Android com confirmação do usuário.
- APK 2.0.0 assinado com a mesma chave da 1.0.0; instalação inicial sobre a anterior é manual. Próximas versões podem usar o botão interno.
- CI Android passa a executar testes Robolectric, revisão lint e compilação; procedimento de publicação/backup documentado.


## 7.31.0 — Mensagens: push imediato e abertura com recentes — 2026-10-27

- Webhooks de mensagens novas disparam a fila Android em segundo plano, sem aguardar o cron. O cron permanece como recuperação; os IDs idempotentes e a validação de sessão continuam ativos.
- No APK, lista e resumo carregam em paralelo. Produtos, categorias e estatísticas do catálogo deixam de competir pela rede na abertura; Produtos carrega ao abrir sua gaveta.
- Lista e até 80 mensagens por conversa ficam em cache local, por conta/sessão, por até 24 horas (dez consultas, máximo 500 mil caracteres). Anexos, URLs de mídia e tokens não entram nesse cache.
- Conversas salvas aparecem em modo de leitura até o servidor confirmar os dados. Sair ou receber recusa de acesso limpa o cache; falha de rede preserva a leitura local.
- Funciona no APK 1.0.0 existente, sem reinstalação. Primeira carga da página e confirmação de login ainda exigem rede.


## 7.30.2 — Validar vídeos ao escolher arquivos — 2026-10-27

- Vídeos fora dos limites de Status são recusados já na seleção, tanto em Livre quanto em mídias avulsas, antes de entrar na lista.
- Mudar o destino para Status confere também os vídeos já escolhidos e informa o problema sem apagá-los do rascunho.
- O rótulo da seleção acompanha o destino: Status até 30 s/10 MB; demais canais preservam seus limites.


## 7.30.1 — Limites dos vídeos no WhatsApp Status — 2026-10-26

- Antes de agendar, vídeos para Status 1 e 2 são conferidos: até 30 segundos e 10 MB. O rascunho permanece disponível para substituir os arquivos.
- O Worker também lê a duração do MP4 antes de enviar à Wafly, e diferencia o limite de imagem (5 MB) do de vídeo (10 MB).
- O HTTP 422 passa a explicar os formatos e limites exigidos, em vez de mostrar apenas uma recusa genérica.
- Limites de grupo e Instagram continuam independentes. Nenhum item cancelado foi reativado.


## 7.29.0 — Mensagens: selecionar várias peças e mandar a seleção — 2026-10-26

- Na gaveta Produtos da conversa, tocar na foto marca a peça (✓ e linha destacada); a seleção continua ao trocar a busca.
- A barra embaixo mostra quantas peças estão marcadas, com "Limpar", "Copiar link" e "Enviar seleção".
- "Enviar seleção" põe na mensagem o mesmo texto do "Selecionar" da loja: cada peça com código e preço à vista e o link `?sel=` do site, que abre só essas peças. Até 60 peças.
- A seleção vale para a conversa aberta e recomeça ao enviar ou trocar de conversa.
- Service worker renovado (tk-3.38.17).

## 7.28.0 — Google Contatos: ligar a ponte, cópia de segurança e relatório da primeira limpeza — 2026-10-26

- Mensagens → ⋯ → Configurações → "Google Contatos (marcador Tenkiter Clientes G)": liga a ponte (`contatos-ponte-1.0`, Apps Script publicado na conta dos contatos), faz a cópia de segurança no Drive daquela conta e gera o relatório da primeira limpeza.
- O relatório mostra pessoas repetidas pelo número, números a padronizar, números inválidos, contatos sem número e quem conversou no WhatsApp e não está no Google. Só lê: nada muda no Google nesta etapa.
- Worker: rotas `/msg/contatos/*`. O endereço e a chave da ponte ficam só no servidor.
- A caixa de Configurações rola por dentro.
- Service worker renovado (tk-3.38.16).

## 7.27.0 — Mensagens: motivo ao encerrar — 2026-10-26

- Encerrar pergunta o motivo:
  - **Concluído** (padrão) e **Vendeu**: contam como atendimento resolvido na hora;
  - **Cliente parou de responder**: também conta como resolvido e fica no histórico do cliente;
  - **Engano ou spam**: fica fora das métricas.
- O motivo aparece na lista de encerradas e na faixa da conversa. O painel de atendimento soma os encerramentos por motivo.
- Worker:
  - coluna `encerrada_motivo` e tabela `msg_encerramento` (histórico), criadas sozinhas;
  - `/msg/encerrar` com `motivo`;
  - métricas usam os encerramentos;
  - "esperando resposta" ignora conversas encerradas.
- Service worker renovado (tk-3.38.15).

## 7.26.0 — Foto entra inteira no quadro (Encaixar como padrão) — 2026-10-26

- Cadastro (um produto e vários): toda foto nova que não está em 4:5 entra **inteira** no quadro do site (1080×1350), com o fundo desfocado da própria foto nas sobras. Nada fica escondido pelo corte, como acontecia com capturas de tela compridas.
- ✂ Enquadrar continua opcional (zoom, corte, giro). "Voltar à original" leva à foto encaixada padrão, já enviada.
- Fotos de peças já cadastradas não mudam sozinhas.
- Service worker renovado (tk-3.38.14).

## 7.25.0 — Enquadrar abre mais rápido (e o painel fica mais leve) — 2026-10-26

- "✂ Enquadrar" abre em cerca de metade do tempo num celular simples: de ~1,5 s para ~0,7 s no teste com 540 peças.
  - A foto é decodificada fora da tela (`createImageBitmap`) antes do primeiro desenho.
  - O fundo desfocado é calculado uma vez por foto.
  - A janela não trava mais a rolagem do documento inteiro.
- Painel e todas as páginas: os vigias de acessibilidade (`a11y.js`), de ícones dos títulos e dos grupos de ferramentas olham só o que mudou, sem varrer a página inteira a cada alteração. O comportamento é o mesmo.
- Service worker renovado (tk-3.38.13).

## 7.24.0 — Mensagens para o atendimento: produtos, respostas rápidas, filtros Mensagens/Grupos e seleção — 2026-10-26

- Filtros da lista:
  - "Mensagens" e "Grupos" no lugar de "Todas", ligados juntos (tudo) ou cada um sozinho;
  - saiu "Lidas";
  - "Não lidas", "Falta responder", "Nos 2 WhatsApp" e "Encerradas" desligam com um novo toque.
- Seleção com **Marcar lidas** (também no celular, quando o canal está com a opção ligada), **Não lidas** (só no painel) e **Encerrar**.
- "Nos 2 WhatsApp": a conversa encerrada não conta; a pessoa sai do filtro e volta quando escreve de novo na encerrada.
- Na conversa:
  - nova barra com **Produtos** e **Respostas**;
  - Produtos: busca no catálogo, com foto, preço à vista, tamanhos e estoque, e "Colocar na mensagem" (nome, preço, tamanhos, cores e link da peça);
  - Respostas rápidas: começam com endereço, catálogo e Instagram, e a loja edita para toda a equipe.
- Negrito, itálico e riscado do WhatsApp aparecem formatados; a prévia da lista sai sem asteriscos.
- Cartão de contato com nome e número, e localização com nome e endereço.
- Worker:
  - `/msg/conversas` com `tipo` (individual/grupo) e `tipos` (contagens);
  - `/msg/lida` com `conversas` (em lote);
  - `/msg/config` com `respostas`;
  - `outro_id` ignora conversas encerradas.
- Service worker renovado (tk-3.38.12).

## 7.23.0 — Cadastro: "Cadastrar UM produto" e "Cadastrar vários produtos" — 2026-10-26

- Menu Cadastrar com nomes que não se confundem:
  - "Cadastrar UM produto" (até 8 fotos e 3 vídeos, tudo no mesmo produto);
  - "Cadastrar vários produtos" (cada foto vira um produto, com o mesmo título, valor, tamanho e cor).
- Cada cartão tem um desenho pequeno: 3 fotos → 1 produto, ou 3 fotos → 3 produtos.
- Modo "vários produtos":
  - título e botão com o novo nome;
  - passo 1 "Fotos · uma por produto", com a contagem em produtos;
  - sem o "★ CAPA" e sem a dica de capa, que não se aplicam.
- Selo "novos" do Cadastrar legível (preto no laranja). Service worker renovado (tk-3.38.11).

## 7.22.0 — Mensagens: número do cliente, mesma pessoa nos 2 WhatsApp, encerrar conversas e nome do atendente — 2026-10-26

- Conversas que mostravam "tenkitermodas" ou "Tenkitermodas Reserva" (o nome do próprio WhatsApp da loja, gravado quando a primeira mensagem saía do celular) voltam a mostrar o número. Quando o cliente escrever, aparece o nome que ele colocou no WhatsApp. Mensagem enviada pela loja não dá mais nome à conversa.
- O número do cliente aparece sempre: sem nome, no lugar do nome e formatado; com nome, numa linha pequena junto da etiqueta do canal.
- Mesma pessoa nos dois WhatsApp (comparando com e sem o 9º dígito): sinal "Também no WhatsApp 2/1" na lista, faixa com "Abrir" na conversa e filtro "Nos 2 WhatsApp", em laranja quando há alguém.
- Encerrar conversas: uma pelo ⋯ da conversa, ou várias por ⋯ → "Selecionar conversas" (ou segurando o dedo numa conversa). Encerradas vão para o filtro "Encerradas", saem das contagens e voltam sozinhas quando o cliente escreve de novo. Dá para reabrir à mão.
- Nome do atendente antes da resposta: ligado por padrão, com o primeiro nome do cadastro ("*Ana:*" em negrito no WhatsApp; "Ana:" no Instagram). Cada atendente pode escrever o nome que quer ("Respondendo como Ana · Mudar nome", acima da caixa de mensagem). O Admin liga e desliga para todos em ⋯ → "Configurações (leitura e nome)…". A bolha enviada mostra o nome como rótulo.
- A busca da tela de Mensagens passava 24 px da coluna; corrigido.
- Worker: colunas `pessoa` e `encerrada_em` (criadas sozinhas), `outro_id` na lista, filtros `ambos` e `encerradas`, contagens `ambos`/`encerradas`, a rota `/msg/encerrar` e `/msg/config` com `assinatura` e `meuNome` (o nome de cada atendente). Service worker renovado (tk-3.38.10).

## 7.21.0 — Mensagens: aba Todas, Espiar e leitura no celular; aviso de versão nova — 2026-10-26

- Mensagens: aba mestre "Todas" (WhatsApp 1, WhatsApp 2 e Instagram juntos), que é a que abre, com a etiqueta do canal em cada conversa. Novo filtro "Lidas" ao lado de "Não lidas".
- "Espiar" nas conversas não lidas: mostra as mensagens sem marcar como lida, nem no painel nem no celular oficial. Uma faixa avisa que está espiando, e "Atender" libera a resposta e marca como lida.
- Abrir uma conversa normalmente passa a marcar como lida também no celular oficial: WhatsApp pela Wafly (`modify-chat`, e `read-message` se ele não for aceito) e Instagram com o "visto". Antes o site nunca confirmava a leitura no aparelho.
- Configuração em ⋯ → "Leitura no celular…": liga e desliga por canal e mostra o resultado da última tentativa. Se o celular não confirmar, aparece um aviso uma vez por canal.
- Avisos da tela de Mensagens viraram um aviso flutuante: no celular, ficavam escondidos enquanto a conversa estava aberta.
- Todas as páginas: quando sai uma versão nova do site com a página aberta, aparece a faixa "Saiu uma versão nova do site · Atualizar". Ela nunca recarrega sozinha.
- Worker: `/msg/conversas?canal=todos`, filtro `lidas`, `/msg/lida` com `celular:true` e `/msg/config`. Service worker renovado (tk-3.38.9).

## 7.20.0 — Mensagens: quem mandou cada mensagem no grupo — 2026-10-26

- Grupos do WhatsApp na tela de Mensagens: cada mensagem mostra quem mandou (nome do WhatsApp e número; sem nome, só o número), com uma cor por pessoa, como no WhatsApp. Antes não dava para saber quem tinha escrito.
- Menções "@266124864270572" viram "@Nome" quando a pessoa já falou no grupo.
- Grupo não mostra mais "Foi resposta a um story? Ver stories no ar" em toda mensagem; nas conversas individuais continua.
- Worker de mensagens: grava o autor das mensagens de grupo (colunas `autor_nome`, `autor_fone` e `autor_lid`, criadas sozinhas). A prévia da conversa mostra "Nome: texto" e a exportação mostra o nome no lugar de "cliente".
- Vale para mensagens que chegarem depois da publicação: as que já estavam gravadas não têm o autor, porque ele não era guardado.

## 7.19.0 — Ferramentas do gestor reorganizadas — 2026-10-26

- Ferramentas em grupos (Vendas e clientes, Conteúdo, Planilha e histórico, Sistema), cada uma com ícone, título e uma linha dizendo para que serve. Antes eram onze botões de cores diferentes. Os botões e as permissões continuam os mesmos, e o grupo some quando a pessoa não tem nenhuma ferramenta dele.
- Números do topo no padrão do painel. "Peça mais vista" mostra o código e o nome da peça; antes aparecia "Ver produto" sem ser link quando a peça não tinha código.
- Pedidos com cabeçalho neutro (era laranja forte) e o botão Atualizar com ícone.
- Janelas (Auditoria, Central de avisos, Números reais, Importar, Postagens, Fotos com IA, Mensagens, Conexões) com o mesmo cabeçalho: ícone no título, botão fechar de 44 px e abas com a escolhida em preto.
- Campos de busca, data, telefone e senha com 44 px em todo o painel. Na Auditoria, a busca tinha 22 px.
- Importar planilha: botão "Escolher arquivo" em português, mostrando o nome do arquivo (o navegador mostrava "Choose File").
- Números reais: cartões sem emoji e com o número em preto.
- Configurações avançadas e Log em blocos com título; ação principal preta e secundária com borda, lado a lado no computador.
- Painel: modos do "Editar peças" e opção marcada do "Alterar preços" em preto; formulário com ícone nos botões de foto e vídeo, o passo "9 Descrição e destaque" e o Cancelar com borda.
- Páginas da equipe no mesmo padrão (`acabamento-equipe.css`): Currículos, Treinamentos e Painel do RH (o modo escuro continua) e o formulário público "Trabalhe com a gente".
- Privacidade e Exclusão de dados no mesmo padrão; o service worker guarda `acabamento-equipe.css` (tk-3.38.8).
- Loja, acessibilidade: a lista de sugestões da busca tinha botões de "Refinar" e o link do WhatsApp dentro da lista anunciada ao leitor de tela, o que é inválido. Agora só as opções ficam na lista; "Ver as N peças" passa para antes do Refinar.
- Testes antigos atualizados para a loja e os manuais atuais: `filtros_facetas` e `filtros_v66` (chips com contagem), `filtro_menu_rolagem` (o corpo do painel é que rola), `selecao_vida`, `manual_rico` e `modulo0_verificado`.

## 7.18.0 — "Editar peças" rápido e filtro por valor — 2026-10-26

- "Editar peças" (só dados, sem foto) salva todas as peças numa chamada só (`updateLote`, servidor catálogo 4.28). Antes era uma chamada completa por peça, e 20 peças demoravam o mesmo que 20 cadastros com foto. Se uma peça for recusada, só ela fica com erro e "Tentar de novo"; se o grupo não passar (rede, servidor antigo), cada peça segue pelo envio normal. Com o servidor 4.27, nada muda.
- "Escolher peça para copiar": filtro por valor (cada valor cadastrado com a contagem; "Consultar valor" por último) e ordem "Menor valor" / "Maior valor".

## 7.17.0 — acabamento novo no painel de gestão (Opção A) — 2026-10-26

- Painel no mesmo padrão da vitrine (`acabamento-admin.css`): ícones de linha no lugar dos emojis em "O que fazer agora", Cadastrar, busca, Filtros, cartão da peça, menu ⋯ e barra de seleção; cantos de 6–8 px, bordas finas, sem sombra, escolha marcada em preto.
- Cabeçalho de uma faixa (58 px) com a marca à esquerda; faixa do CPF e conteúdo com a mesma largura no computador (antes ia de ponta a ponta).
- Cartão da peça: Editar como botão principal e Stories/Link/Postar em grade 2×2 no celular, todos com 40 px; menu ⋯ com 44 px por item.
- Barra inferior da equipe (todas as páginas) com ícones de linha.
- Erros que já existiam: "Envios e pendências" não aparece mais vazio no meio do painel; botão "✂ Enquadrar" da miniatura com 32 px de toque (tinha 27); selo "novos" legível (era laranja sobre laranja); 15 escapes Unicode de cinco dígitos trocados pelo caractere.
- Testes antigos atualizados para o cadastro atual (tamanho pela etiqueta, público "Homem"): `cadastro_plano_mestre`, `jornada_lojista`, `enquadrar_cadastro`, `admin_busca_status`.
- Mesmas funções, mesma ordem e mesmos textos; service worker renovado (tk-3.38.7).

## 7.16.0 — copiar de outra peça, ordem alfabética e filtros — 2026-10-26

- Cadastro, passo 3: botão "Copiar dados de outra peça" sempre à vista e as 3 parecidas com foto embaixo do nome. A tela cheia "Escolher peça para copiar" abre nos últimos cadastrados, com busca por nome ou código, filtros de situação, público e categoria (com contagem), ordem (mais recentes/A–Z) e fotos grandes. Tocar na peça copia todos os dados dela, com Desfazer; ✎ abre a peça para editar.
- Cores e categorias em ordem alfabética no cadastro (também depois de criar uma opção nova; "Consulte…" por último) e gravadas assim na peça.
- Loja: Tamanho e Cor já abrem expandidos nos filtros; filtros em ordem A→Z de verdade; Blusa/Conjunto/Short/Vestido não somem mais do menu.
- Loja: fechar a peça com o botão voltar não leva mais a lista ao topo; botões da barra de seleção com 44 px numa linha.

## 7.15.1 — "Editar peças" com "Consultar valor" — 2026-10-26

- A janela "Editar peças" recusava "Preço inválido" em peças "Consultar valor": reenviava o preço 0 sem a marca. Agora a peça segue como "Consultar valor" quando o preço não é alterado (também ao tocar em "Tentar de novo" nos envios que falharam).

## 7.15.0 — acabamento novo da vitrine (Opção A) — 2026-10-26

- Ícones de linha (`icones.js`) no lugar dos emojis no cabeçalho, busca, filtros, cards, peça, seleção, favoritos, barra inferior e rodapé.
- Nova camada `acabamento.css`: escala única de texto, cantos de 6–8 px, bordas finas, sem sombras, selos em preto.
- Preço em preto: "R$ x à vista" e "Normal R$ y", sem o riscado que parecia promoção em todas as peças.
- Card com "Consulte esta peça" como botão principal e "Selecionar" como ação secundária; estoque com ponto de cor e texto.
- Peça aberta: Favoritar, Compartilhar e Selecionar numa linha leve e "Consultar no WhatsApp" inteiro, sem caixa alta.
- Cabeçalho de 56 px com botões de 44 px; a busca fica encostada nele (sumiu a faixa vazia ao rolar).
- Filtros do desktop com campos inteiros (sem "Buscar por produ" e "Mín R" cortados).
- Mesmas funções, mesma ordem e mesmos textos de ação; service worker renovado (tk-3.38.5).

## 7.14.2 — IA insiste quando o Gemini está sobrecarregado — 2026-10-26

- "Gerar com IA" (foto): com o Gemini sobrecarregado (503, "high demand", demora), o painel tenta de novo sozinho, com espera crescente, até 12 vezes; mostra o andamento e tem botão Cancelar.
- Chave recusada ou cota de todos os modelos esgotada param na hora, com frase clara.
- Nada de JSON cru na tela. Funciona com o servidor 4.25; o 4.26 (Cofre) também troca de modelo, do mais barato ao mais caro, em cada tentativa.

## 7.14.1 — correção urgente do cadastro — 2026-10-26

- Cadastro, edição em lote, excluir, avisos e fila offline voltavam "WhatsApp ou senha incorretos" com a pessoa logada: a sessão nova (tk3) ia sem o WhatsApp do dono. O painel agora completa o WhatsApp a partir da própria sessão.
- O envio que termina em outra tela do app (nav.js) também manda o WhatsApp.

## 7.13.0 — editor gráfico de tutoriais — 2026-10-25

- Editar abre uma prévia em tela cheia com Anterior/Próxima, escolha visual do alvo e edição do texto flutuante na tela.
- Alterações são aplicadas à lista ao confirmar e descartadas ao cancelar; salvar/publicar continua explícito.
- Gestão das etapas responsiva com ações à esquerda e instruções multilinha.
- Protege etapas contra eventos antigos e remove cliques automáticos de recuperação.
- Valida digitação ao encerrar a edição e compara preços numéricos antes do ajuste do campo.


## 7.12.1 — marcador de tutorial reutilizável — 2026-10-25

- Remove a escolha de curso do tipo “Conteúdo dentro de um capítulo”.
- Permite reutilizar o mesmo código de atividade em qualquer manual e capítulo do Google Docs.
- Mantém a escolha de curso somente para a parte prática exibida ao final.

## 7.12.0 — atividades dentro dos capítulos — 2026-10-25

- Permite definir cada tutorial como curso independente, parte prática final ou conteúdo de um capítulo.
- Gera um marcador copiável `[[TUTORIAL:id]]` para inserir em qualquer ponto do Google Docs.
- Faz a conclusão do capítulo depender de todos os itens presentes: atividade interativa e checagens rápidas.
- Mantém tutoriais antigos vinculados ao manual como parte prática final.

## 7.11.1 — tutoriais dentro dos cursos do Docs — 2026-10-25

- Carrega os manuais autorizados antes de abrir o gravador, sem depender da ordem em que a tela de treinamentos terminou de iniciar.
- Exibe cada manual do Google Docs no campo “Onde aparece”, ordenado e sem duplicações.
- Mostra uma ação de nova tentativa quando a lista de cursos não puder ser carregada.

## 7.11.0 — cursos interativos e híbridos — 2026-10-25

- Substitui as páginas antigas de prática pelo gravador de atividades integrado aos cursos.
- Permite publicar uma atividade como curso interativo independente ou como parte prática de um manual do Google Docs.
- Registra conclusão, versão, acertos, correções, duração e data no servidor, com cópia local para resistir a falhas momentâneas de conexão.
- Mostra relatório de conclusão à gestão e confirmação ao aluno no próprio curso.
- Guarda o arquivo escolhido durante a gravação e oferece o mesmo arquivo para download durante a atividade.
- Compacta cartões e espaçamentos da tela de treinamentos para reduzir rolagem no celular.
- Adiciona a opção desmarcada “Arquivar após cadastrar” para peças criadas apenas em testes.


## 7.3.6 — gravador móvel compacto — 2026-10-24

- Substitui o cabeçalho alto por uma barra compacta de estado e quatro controles, reduzida ainda mais depois que a gravação começa.
- Divide a criação de texto em edição e posicionamento: a formatação fica recolhida e, ao posicionar, o painel vira uma faixa pequena para liberar a tela.
- Mantém comandos rápidos para editar, salvar ou cancelar enquanto a caixa é arrastada sobre a aplicação.

## 7.3.5 — menu inferior visível no tutorial — 2026-10-24

- Preserva o posicionamento `fixed` e `sticky` do elemento destacado, incluindo a navegação inferior do celular.
- Usa a altura visual dinâmica do navegador para gravação e teste em tela cheia, acompanhando abertura e fechamento das barras móveis.
- Mantém a placa de orientação dentro da área visível e fora do botão solicitado.

## 7.3.4 — etapas humanas, gravação e teste em tela cheia — 2026-10-24

- Impede que cliques automáticos usados para recompor menus sejam aceitos como ação do funcionário e pulem etapas do tutorial.
- Permite inserir, formatar e posicionar textos flutuantes sem encerrar a gravação rápida.
- Gravação e teste ocupam a tela inteira, com barra de controle compacta e a aplicação usando todo o espaço restante.
- Adiciona regressão específica para garantir que a etapa 3 só avance depois do toque real.

## 7.3.3 — seletor de foto e textos arrastáveis — 2026-10-24

- O toque no quadro visível de foto/arquivo passa pelo bloqueio do tutorial e abre câmera ou galeria; a validação continua ocorrendo somente depois da escolha real do arquivo.
- Etapas de arquivo aparecem como `Escolher foto/arquivo`, em vez de `Preencher`.
- Caixas de instrução aceitam posição por arraste no editor, guardam coordenadas, aparecem sobre a tela demonstrada e também podem ser movidas durante o tutorial.

## 7.3.2 — identidade correta dos controles do tutorial — 2026-10-24

- O jogador confirma que o elemento encontrado pelo seletor ainda corresponde ao nome do controle gravado, impedindo que uma posição antiga destaque outro botão ou uma caixa de dicas.
- Quando a estrutura da tela mudou, o controle correto é procurado pelo nome acessível; números dinâmicos entre parênteses não invalidam a correspondência.
- A etapa só aceita a ação no controle identificado corretamente e deixa de avançar por colisões de seletores antigos.

## 7.3.1 — jogador de tutorial estável — 2026-10-24

- A indicação passa a acompanhar o elemento no documento e não fica mais presa ao topo da tela quando o alvo sai da área visível.
- Rolagens suaves concorrentes são interrompidas; o jogador relocaliza, centraliza e aguarda o alvo estabilizar antes de liberar a etapa.
- Elementos recriados dinamicamente por formulários, modais e abas são resolvidos novamente pelo seletor da etapa.

## 7.3.0 — auditoria filtrável e recuperação geral do tutorial — 2026-10-24

- A auditoria usa a sessão atual completa, eliminando o falso erro de PIN para contas autenticadas.
- O histórico pode ser filtrado por data inicial, data final e vários usuários ao mesmo tempo, além da pesquisa por produto, código ou ação.
- O jogador de tutoriais recupera sequências de menus, modais e painéis em qualquer setor ao procurar ações anteriores visíveis até reencontrar o alvo.

## 7.2.6 — alvo visível e tela correta no tutorial — 2026-10-24

- O tutorial só posiciona o destaque quando o controle está realmente visível; campos escondidos deixam de enviar a seta para o cabeçalho.
- Se a tela necessária não terminou de abrir, a última ação de abertura é restaurada e o alvo é centralizado antes de mostrar a orientação.
- A placa “TOQUE AQUI” fica ao lado do controle, escolhendo automaticamente espaço acima ou abaixo sem sair da tela.

## 7.2.5 — indicação visual inequívoca — 2026-10-24

- A etapa destaca o cartão inteiro com contorno azul e branco pulsante, escurece o restante da tela e mostra a placa “👉 TOQUE AQUI”.
- Tutoriais antigos que apontam para um texto interno passam a destacar automaticamente o botão ou cartão clicável que contém esse texto.

## 7.2.4 — fotos e cartões no gravador — 2026-10-24

- Escolher uma foto vira uma única etapa e é validado pela presença real do arquivo, inclusive nos tutoriais gravados antes desta correção.
- Cartões de menu, como Cadastrar e Cadastrar nova peça, são capturados como controles completos e recebem uma borda de foco mais forte durante o teste.

## 7.2.3 — tutorial bloqueia toque fora da etapa — 2026-10-24

- Durante o teste, somente o controle destacado da etapa atual responde; tocar em outro botão não navega nem executa a ação.
- Quando a próxima tela ainda está abrindo, o tutorial bloqueia a interface e procura novamente o alvo automaticamente.

## 7.2.2 — sessão compartilhada em todos os módulos — 2026-10-24

- Postagens, Foto IA, Instagram, fotos de clientes, telemetria e upload R2 passam a aceitar a sessão compartilhada `tk3` já emitida pelo login atual.
- A prévia do gravador de tutoriais mantém o administrador autenticado ao abrir Postagens, sem pedir um segundo login.

## 7.2.1 — escolher início e visão do tutorial — 2026-10-24

- O editor abre em modo de preparação e só cria etapas depois de “Começar a gravação daqui”; a preparação é repetida silenciosamente para o aluno.
- A prévia permite escolher a visão de Cliente, Aluno, Novato, Estagiário, Funcionário, Equipe do site, Equipe catálogo, Encarregado, Admin, Admin total ou Responsável RH.


## 7.2.0 — gravação rápida de tutoriais — 2026-10-24

- Cliques gravados passam a executar normalmente, permitindo abrir menus e continuar gravando dentro deles.
- O modo rápido registra cliques, seleções e textos digitados sem abrir o formulário a cada ação; campos recebem validação exata automaticamente.
- Ao encerrar, todas as etapas aparecem numa planilha editável. Textos flutuantes aceitam tamanho, cores, borda, posição, negrito, itálico e sublinhado.


## 7.1.4 — atualização garantida do editor — 2026-10-24

- Os arquivos do editor recebem versão na URL para o celular descartar a cópia antiga imediatamente.

## 7.1.3 — editor de tutoriais sempre visível — 2026-10-24

- O editor deixa de depender da existência de um manual com capítulo de prática e passa a aparecer sempre para quem pode gerir manuais.

## 7.1.2 — sessão preservada entre áreas — 2026-10-24

- Uma rejeição de sessão pelo RH não apaga mais o login válido do Catálogo e da Gestão.
- Quando uma sessão antiga precisa ser convertida, o portal explica que basta entrar uma vez e mantém as opções da barra inferior.

## 7.1.1 — gravador de tutoriais — 2026-10-24

- O RH pode gravar um tutorial escolhendo controles diretamente numa prévia da tela real, escrever orientação e observação, ordenar etapas e definir a regra de acerto.
- O modo de teste destaca a etapa, bloqueia a ação verdadeira e informa o erro imediatamente. Tutoriais publicados aparecem para a equipe e registram acertos, erros e duração.
- Novo backend RH 3.21 guarda tutoriais, versões e resultados com a mesma permissão usada para gerir manuais.

## Pacote 1 — menu, pesquisa e filtros — 2026-10-23

- **Menos coisa antes do primeiro produto.** Gênero e categorias passam a viver num único bloco recolhido no celular (aberto no desktop) e a faixa de vantagens nasce fechada no celular. A vitrine aparece antes, sem 22 controles no caminho.
- **A grade não pula mais ao carregar.** A caixa da foto reserva a altura antes de a imagem chegar (aspect-ratio) e as faixas de pílulas têm altura mínima — o CLS cai de 0,18 para menos de 0,10.
- **Cartão mais limpo e mais baixo.** As duas ações ficam lado a lado em qualquer tela e a categoria saiu do cartão (ela já aparece na pílula selecionada e na janela da peça).
- **Barra inferior só no celular.** No desktop (a partir de 900px) a barra de compra sai de cena e o espaço que ela ocupava volta para a página. No celular ela continua com Início · Buscar · Seleção · Atendente.
- **Nada de letra miúda.** Código do produto, categoria e rótulo da barra inferior têm piso de 12px.
- **"Limpar filtros" sempre à vista** quando há filtro ativo — antes, no celular, ele ficava escondido dentro da gaveta fechada.
- **Categorias repetidas juntadas.** "Blusa" e "Blusas", "Vestido" e "Vestidos", "Conjunto" e "Conjuntos", "Short" e "Shorts" passam a aparecer uma vez só, na forma com mais peças (mapa de sinônimos aplicado na leitura, sem mexer na planilha).
- **Cache-busting** `?v=` em catalogo.js, vitrine.js e vitrine.css, para o navegador não servir a versão antiga.

## Enquadramento por gestos — 2026-10-22

- A foto abre maior e os ajustes ficam recolhidos. Arrastar, pinçar e girar continuam disponíveis; desfazer e aplicar a todas ficam à vista.


## Treinamento protegido — 2026-10-22

- Manuais passam a vir somente da sessão autorizada; conteúdo embutido e cache legado removidos. Configuração de provas usa POST protegido quando o RH anuncia suporte.


## Fotos com IA — 2026-10-21

- Planejar até 20 looks, dividir em grupos de até dois ou três respeitando quatro referências, trocar peças por arrasto/teclado e retomar somente o restante após falha parcial.

- Cada resultado guarda as peças e preços à vista usados no pedido; legenda e link da seleção podem ser copiados numa seção recolhível.

## Capa de vídeo — 2026-10-21

- No cadastro, reproduzir o vídeo e escolher um quadro como nova foto de capa, preservando fotos e vídeo até salvar.


## Em revisão — cadastro (2026-10-21)

- Duplicação mantém nome e atributos, sem mídia; padrões se aplicam somente a cadastros novos.
- A primeira escolha de outro gênero substitui o padrão automático; escolhas seguintes permitem múltiplos gêneros.
- Pendências de envio permanecem acessíveis e o retorno ao menu aguarda confirmação de sucesso.


## [Não publicado] - 2026-10-18 (v4.27)

### Adicionado
- **Seleção com validade**: a seleção de peças expira em 2 h sem uso (3 h se o cliente toca em "segura minha seleção"); ao tentar sair aparece a placa "Libera a seleção / Segura, volto já já / Continuar vendo a loja" (vale também para link `?sel=`).
- **Busca com sugestões**: enquanto digita, mostra peças e categorias que têm resultado; se não existe igual, mostra "Não achei igual" e sinônimos (camisa/camiseta/blusa…).
- **Painel**: ação pendente de conexão vira um chip flutuante (sem `alert`); "O que postar" aceita fotos e vídeos avulsos do aparelho com a ordem escolhida; com "Fazer em todos" desligado, editar o texto vale só para a foto selecionada.
- **🎨 Fotos com IA** (gestor e equipe do site): o Gemini gera uma capa de campanha a partir de 1–4 fotos reais da peça, com instrução editável pelo gestor; sem cota o pedido espera na fila e roda quando a cota volta. **Ainda não foi provado contra o Google real** (modelos de imagem costumam não ter plano gratuito).

### Corrigido
- **Publicação dos Workers pelo deploy** (PR #34): com `skip_ci` os jobs `Publicar …` ficavam *skipped* e nenhum Worker era publicado desde 16/10/2026.

### Alterado
- Workflows fixados em `ubuntu-24.04` (o GitHub migra `ubuntu-latest` para o Ubuntu 26 em 19/10/2026).
- Documentação revisada: versões dos backends (catálogo 4.21, RH 3.16), fim das instruções de colar versões antigas, pendências reunidas em `okou.md`; pacotes de patch já aplicados (`patches/tenkitermodas-v3.11`, `v4.10`) removidos.

## [Não publicado] - 2026-10-18

### Adicionado
- **Treinamento "verificado" (módulo 0, só administrador)**: checagem rápida dentro da lição (sem nota; só libera
  "Confirmo que li" depois de acertar), perguntas da *regra de ouro* na prova (`[CRÍTICA]`: errou uma, não passa),
  aba **Prática & Certificados** para a gestão validar a prática (fica registrado quem e quando), certificado com
  código e QR (sem nota, sem CPF) e página pública `verificar.html`. Novos arquivos: `tm-verificado.js`,
  `verificar.html`, `vendor-qrcode.js` (qrcode-generator 1.4.4, MIT).
  **Só liga quando o backend RH 3.16 anuncia `certificados` em `?action=versao`**; manuais 1 a 3 não mudam.

## [Não publicado] - 2026-10-16

### Adicionado
- **Postagem multicanal (Instagram · WhatsApp · Ambos)**: seletor de canal na tela de postagem do
  painel. O contrato do canal passa a viver em `common.js` e o `POST /post` envia
  `canal=instagram|whatsapp|ambos`. Com `instagram` (padrão) o comportamento é idêntico ao de antes.
- **Integração Wafly (status do WhatsApp) no backend** (Apps Script 4.14 / 3.14, **fora do
  repositório**): envio server-side de texto e status com deduplicação, retry idempotente e validação
  de webhook. As credenciais `WAFLY_CLIENT_TOKEN`, `WAFLY_INSTANCE` e `WAFLY_TOKEN` ficam **apenas**
  nas Propriedades do Script — nunca no repositório, no frontend ou nos logs.

### Alterado
- **Cache do site**: `OneSignalSDKWorker.js` — `VERSAO` de `tk-3.11.0` para `tk-3.12.0`, para renovar o
  cache de `common.js` e `admin-postagens.js` em todos os aparelhos.

### Notas
- Histórico do passo a passo (Apps Script e as 3 propriedades da Wafly) em
  `patches/postagem-multicanal-wafly/como-aplicar.md`.

## [1.0.0] - 2026-10-15

### Adicionado
- **INFRA-01 — Pipeline de CI/CD**: GitHub Actions com scan de segredos, validação de sintaxe JS,
  checagem de estrutura HTML e a bateria de testes que já existia no repositório (`tests/`).
  Portão de qualidade obrigatório antes de qualquer deploy.
- **INFRA-02 — Deploy confiável**: deploy disparado pela API do Render dentro do CI, com
  acompanhamento até o status `live`, limpeza de cache no Cloudflare e verificação do commit
  publicado em `/version.json`. Substitui o fluxo manual (trigger + polling + curl na mão).
- **INFRA-08 — Versionamento**: `VERSION`, `CHANGELOG.md`, `version.json` publicado no ar e
  workflow de release que cria tag semver + GitHub Release.

### Notas
- Os backends `.gs` continuam fora do repositório (por segurança) e seguem com deploy manual
  no Apps Script — ver `docs/CI-CD.md`.

## 7.30.0 — APK de atendimento e preparação de push Android — 2026-10-26

- Adiciona app Android TENKiTER Mensagens (Kotlin, WebView, OneSignal nativo) com site separado no navegador, anexos, áudio autorizado e logout.
- Modo app abre diretamente a caixa de mensagens após login autorizado.
- Adiciona registro de aparelho, fila persistente de avisos individuais e configuração da App API Key em Conexões.
- Notificações reais dependem da configuração Firebase/FCM no OneSignal pelo proprietário. Homologação Android física pendente.
