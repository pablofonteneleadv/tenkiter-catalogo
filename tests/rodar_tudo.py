#!/usr/bin/env python3
"""Roda toda a bateria de testes do site (simula lojista, cliente, pedido, funcionária, acessibilidade, teclado, busca, painel de gestão,
telas novas, categorias do painel, compartilhar a foto escolhida e a seleção, central de avisos, avisos/instalação no celular, service worker offline, Story em vídeo, lista rápida) e os testes de código sem navegador (backend do Apps Script e Worker da Cloudflare).

Uso:
    pip install playwright pillow && playwright install chromium     (uma vez)
    apt install ffmpeg      (para o teste do Story em vídeo; sem ele aquela bateria avisa e falha)
    node (v18+) para os testes backend_gs.js e worker_og.js
    curl -L https://cdn.jsdelivr.net/npm/axe-core@4.10.2/axe.min.js -o tests/axe.min.js   (uma vez; não vai pro git)
    python3 tests/rodar_tudo.py                    # testa os arquivos desta pasta (sobe um servidor local sozinho)
    TK_BASE=https://tenkiter-catalogo.onrender.com/ python3 tests/rodar_tudo.py   # testa o site publicado

O Apps Script é SIMULADO (mock.py): nada aqui toca na planilha nem no WhatsApp reais.
Sai com código 1 se algo falhar.
"""
import os, re, subprocess, sys, time
from pathlib import Path
AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
SUITES = [  # (arquivo, como saber que passou)
    ("rh_modelos.py", lambda o: "OK jornada RH 320" in o),
    ("backend_modelos.js", lambda o: "FALHAS=0" in o),
    ("worker_acessos_modelos.js", lambda o: "0 falhas" in o),
    ("worker_conector_erp.js", lambda o: "0 falha(s)" in o),   # 8.17.0: conector do PDV assinado e sessão sem espera
    ("worker_cursos_aviso.js", lambda o: "0 falha(s)" in o),   # 8.18.0: curso liberado avisa; automáticas como conversa
    ("worker_msg_sistema.js", lambda o: "0 falha(s)" in o),   # RH 3.44: /msg/sistema/enviar (bilhete/segredo), msg_sistema, eco ignorado, GET só Admin total
    ("worker_credenciais.py", lambda out: True),
    ("estoque_opcional.js", lambda out: "PASS estoque opcional:" in out),
    ("worker_og_runtime.cjs", lambda out: "PASS OG runtime:" in out),
    ("worker_promessa_presa_runtime.cjs", lambda out: "PASS promessa presa:" in out),
    ("worker_og_resiliencia.js", lambda out: "PASS OG resiliente:" in out),
    ("auditoria_interna.py", lambda out: True),
    ("saude_publica.py", lambda out: True),
    ("distribuicao_cache.py", lambda out: True),
    ("pedido_idempotencia.js", lambda out: "OK: intenção estável" in out),
    ("recuperacao_whatsapp.js", lambda out: "PASS recuperação:" in out),
    ("worker_abas_fluxo.py", lambda out: "FALHAS=0" in out),
    ("assinatura_upload.js", lambda out: "PASS: contrato restrito" in out),
    ("filtros_facetas.py", lambda out: "FALHAS: []" in out),
    ("mensagens_acessos_rh.py", lambda out: "RH: ferramentas por pessoa" in out),
    ("axe_telas_a.py", lambda o: o.strip() == "" or "[critical]" not in o and "[serious]" not in o and "[moderate]" not in o),
    ("axe_telas_b.py", lambda o: "TOTAL com problema: 0" in o),
    ("jornada_cliente.py", lambda o: "FALHAS=0" in o),
    ("listas_so_admin.py", lambda o: "FALHAS=0" in o),
    ("jornada_lojista.py", lambda o: "FALHAS=0" in o),
    ("jornada_funcionaria.py", lambda o: "FALHAS=0" in o),  # falha de sincronização não pode ser considerada sucesso
    ("mensagens_acesso_equipe.py", lambda o: "ferramentas administrativas ocultas" in o),
    ("mensagens_dashboard.py", lambda o: "FALHAS=0" in o),
    ("mensagens_funil.py", lambda o: "FALHAS=0" in o),  # etiquetas de cliente e funil de venda não podem perder controles
    ("mensagens_audio_ogg.py", lambda o: "FALHAS=0" in o),
    ("teclado.py", lambda o: "FALHAS=0" in o),
    ("busca.py", lambda o: "FALHAS=0" in o),
    ("jornada_pedido.py", lambda o: "FALHAS=0" in o),
    ("admin_gestao.py", lambda o: "FALHAS=0" in o),
    ("lote_falhas.py", lambda o: "FALHAS=0" in o),
    ("novas_telas.py", lambda o: "FALHAS=0" in o),
    ("compartilhar_foto.py", lambda o: "FALHAS=0" in o),   # compartilhar/pedir/sacola levam a FOTO ou VÍDEO escolhido (?f=N)
    ("admin_categorias.py", lambda o: "FALHAS=0" in o),    # criar categoria, ✎/× só Admin total, sugestões de nome
    ("juntar_admin.py", lambda o: "FALHAS=0" in o),   # juntar produtos repetidos na lista do admin (v7.50.0: em segundo plano, retomável)
    ("gestao_unioes.py", lambda o: "FALHAS=0" in o),  # v7.50.0: uniões no cadastro, Separar, sessão rápida loja↔Gestão, seleção abre a peça, selo de fotos
    ("aparencia_aprovada_ui.py", lambda o: "PASS aparência aprovada" in o),
    ("padrao_aparencia_ui.py", lambda o: "PASS padrão de aparência" in o),   # v7.57.0: alvos 44, campos, foco, tokens, 4:5 (base do enforcement)
    ("x_equipe.py", lambda o: "FALHAS=0" in o),   # X de arquivar na loja (Equipe do site)
    ("botao_voltar.py", lambda o: "FALHAS=0" in o),   # botão voltar fecha só a janela de cima
    ("abas_visiveis.py", lambda o: "FALHAS=0" in o),   # faixas de abas: várias abas visíveis, nunca uma por tela
    ("textos_visual.py", lambda o: "FALHAS=0" in o),   # v7.65: concordância dos textos, compatibilidade com textos gravados, abas (Mensagens/Currículos/Minha conta), foco e caixa de seleção
    ("janelas_padrao.py", lambda o: "FALHAS=0" in o),   # v7.57.0: ✕ único, abas, foco, Voltar/Esc e camadas em todas as janelas
    ("selecao_link.py", lambda o: "RESULTADO:" in o and " 0 falhas" in o),   # compartilhar seleção leva as PEÇAS (?sel=…), não só a loja
    ("rolagem_infinita.py", lambda o: "FALHAS=0" in o),   # rolagem infinita + faixa flutuante de filtros
    ("central_avisos.py", lambda o: "FALHAS=0" in o),      # Central de avisos do lojista (público, {nome}, agendar, modelos, histórico, preparar)
    ("push_cliente.py", lambda o: "FALHAS=0" in o),        # avisos + instalar app no cliente com OneSignal FALSO (Android, iPhone, Instagram, computador)
    ("conexoes_admin.py", lambda o: "FALHAS=0" in o),      # Conexões do Admin total: chave no servidor (nunca na tela), situação, regras do Render, publicar
    ("numeros_reais.py", lambda o: "FALHAS=0" in o),       # Números reais com filtros (período, horário opcional, dia da semana, origem, aparelho, fonte, categoria) + instalados/aviso ativo
    ("aparelho_anonimo.py", lambda o: "FALHAS=0" in o),    # contagem anônima de aparelhos: visita, de onde veio, instalou, aviso ativo, conta (só token), sem dado pessoal
    ("central_contagens.py", lambda o: "FALHAS=0" in o),   # Central de avisos com a contagem ao lado de cada público
    ("instalabilidade.py", lambda o: "FALHAS=0" in o),     # diagnóstico do próprio Chrome: o site é instalável
    ("lista_rapida.py", lambda o: "FALHAS=0" in o),
    ("story_video.py", lambda o: "FALHAS=0" in o),
    ("service_worker.py", lambda o: "FALHAS=0" in o),   # sobe e DESLIGA o próprio servidor para testar "sem internet" de verdade
    ("backend_gs.js", lambda o: "FALHAS=0" in o),        # backend do Apps Script rodando em memória (sem planilha real)
    ("backend_contas.js", lambda o: "FALHAS=0" in o),     # bloco de contas compartilhado (CPF, e-mail, login múltiplo, recuperar senha) igual nos dois backends
    ("auditoria_produto.py", lambda o: "FALHAS=0" in o),   # quem cadastrou/editou aparece na lista e no formulário (backend 4.1)
    ("auditoria_filtros.py", lambda o: "auditoria_filtros: OK" in o), # sessão atual + período + vários usuários
    ("tutorial_seletor_antigo.py", lambda o: "tutorial_seletor_antigo: OK" in o), # botão reorganizado continua reconhecido pelo nome acessível
    ("tutorial_nav_simulada.py", lambda o: "tutorial_nav_simulada: OK" in o and "barra do app ok" in o),  # destaque do alvo na barra inferior simulada + barra do app some durante o teste
    ("tutorial_mexer_imagem.py", lambda o: "tutorial_mexer_imagem: OK" in o),  # gesto na imagem (Enquadrar): grava uma etapa e no teste basta mexer
    ("tutorial_teste_sem_gravar.py", lambda o: "tutorial_teste_sem_gravar: OK" in o),  # o teste do tutorial nunca grava no servidor nem na fila real
    ("tutorial_editor_ver_etapa.py", lambda o: "tutorial_editor_ver_etapa: OK" in o),  # editor visual: reproduz a tela da etapa, rola e trava o enquadramento
    ("tutorial_material_apoio.py", lambda o: "tutorial_material_apoio: OK" in o),  # material de apoio: lista/adiciona/remove no editor e baixa tudo de uma vez
    ("tutorial_teste_area_visivel.py", lambda o: "tutorial_teste_area_visivel: OK" in o),  # teste dentro do app: a janela mede a área visível real e a barra inferior (alvo) nunca fica fora da tela
    ("tutorial_arquivo_limpo_pelo_app.py", lambda o: "tutorial_arquivo_limpo_pelo_app: OK" in o),  # etapa de foto: conta mesmo quando o app limpa o campo de arquivo
    ("tutorial_teste_admin_isolado.py", lambda o: "tutorial_teste_admin_isolado: OK" in o),  # teste dentro do admin real: o fetch guardado pela página também é isolado
    ("conexoes_unificada.py", lambda o: "FALHAS=0" in o),   # Conexões em grupos: Instagram, IA, WhatsApp, Meta/Google, serviços e cofre num só lugar
    ("envios_retomar.py", lambda o: "FALHAS=0" in o),      # fila de envios guardada no aparelho: retoma sozinha, sem duplicar
    ("opcoes_lista.py", lambda o: "0 falhas" in o),        # v4.18: tamanhos e cores do servidor, Admin total cria e vale para todos
    ("cadastro_plano_mestre.py", lambda o: "P-38/39/41/42: PASS" in o),
    ("pre_envio.py", lambda o: "FALHAS=0" in o),          # v4.20: pré-envio das mídias, opId, keepalive ao minimizar, retomada sem perguntar
    ("cadastro_feedback_ui.py", lambda o: "FALHAS=0" in o),   # v8.17: Cadastrar com 8 fotos e servidor lento: bola girando, "Enviando fotos x de y" → "Pronto!", sem fotos vazando
    ("consultar_valor.py", lambda o: "FALHAS=0" in o),    # v4.21: "Consultar valor" (catálogo, sacola, cadastro, lote, Postagens)
    ("admin_busca_status.py", lambda o: "FALHAS=0" in o), # v4.21: busca do admin respeita o filtro de status + emojis dos botões
    ("postagens_toque.py", lambda o: "FALHAS=0" in o),     # v4.22: Postagens: foto travada/girar, textos escolhidos por toque (2 dedos)
    ("admin_lista_v424.py", lambda o: "FALHAS=0" in o),    # v4.24: barra de lote responsiva + busca como menu expansível (filtro de cor)
    ("admin_editar_link.py", lambda o: "FALHAS=0" in o),   # v7.48.0: link "Editar no cadastro" da Esteira (admin.html?editar=ID)
    ("convite_app.py", lambda o: "FALHAS=0" in o),        # plaquinha flutuante de convite para instalar o app (só no site em celular)
    ("contas_cpf.py", lambda o: "FALHAS=0" in o),         # telas: login múltiplo, Esqueci a senha, conta já existe, faixa vermelha de CPF, CPF obrigatório no currículo
    ("recuperar_senha_codigo_ui.py", lambda o: " 0 falhas" in o),   # RH 3.44: Esqueci a senha por código de 6 números (RH 3.44 e 3.43 simulados)
    ("rh344_automaticos_ui.py", lambda o: " 0 falhas" in o),        # RH 3.44: resumo dos acessos automáticos no currículo + aba Automáticos das Mensagens
    ("backend_func.js", lambda o: "FALHAS=0" in o),      # backend de Funcionários/Acessos: vários perfis por pessoa + travas de Admin
    ("cursos_aviso_ui.py", lambda o: "FALHAS=0" in o),   # 8.18.0: aviso de curso liberado em Treinamentos
    ("acessos_perfis.py", lambda o: "FALHAS=0" in o),    # painel de Acessos do RH: caixinhas de perfil
    ("worker_og.js", lambda o: "FALHAS=0" in o),         # Worker da Cloudflare com o Apps Script simulado
    ("worker_midia.js", lambda o: "FALHAS=0" in o),      # Worker de mídia (R2) com R2/KV/Apps Script falsos: quem envia, tipos, travas de tamanho e de armazenamento
    ("midia_r2.py", lambda o: "FALHAS=0" in o),          # painel -> R2 (e reserva no Cloudinary)
    ("worker_midia_mini.js", lambda o: "FALHAS=0" in o), # v7.57: cópias reduzidas (480/240 px) das fotos, ?w= com queda para a original, gerador das fotos antigas (OIDC falso)
    ("fotos_mini_script.py", lambda o: "FALHAS=0" in o),  # v7.57: scripts/fotos/gerar_minis.py com Worker simulado (idempotente, nada apagado)
    ("painel_leve.py", lambda o: "FALHAS=0" in o),        # v7.57: vitrine < 1 MB de foto; painel sem lista nem foto antes do login
    ("fotoia_plano.js", lambda o: "FOTOIA PLANO PASS" in o),
    ("worker_fotoia_migracao.js", lambda o: "FOTOIA MIGRACAO PASS" in o),
    ("worker_fotoia_catalogo.js", lambda o: "FOTOIA CATALOGO WORKER PASS" in o),
    ("worker_ig.js", lambda o: "FALHAS=0" in o),         # Worker do importador do Instagram (D1/R2/KV e Instagram falsos): ciclo, agrupamento, cópia, ações, token
    ("worker_esteira_fotos.js", lambda o: "FALHAS=0" in o),   # v7.51.0: pedido de fotos (opções + Outro), caixa de fotos da equipe, preparação sem tarefa duplicada
    ("worker_sessao_cache.js", lambda o: " 0 falhas" in o),
    ("sessao_estavel.js", lambda o: " 0 falhas" in o),
    ("fronteiras_mensageiro_equipe.py", lambda o: "FALHAS=0" in o),
    ("worker_app_medida.js", lambda o: " 0 falhas" in o),   # 7.96.14: medida anônima do tempo de abertura das áreas   # v7.80.0: leituras da Esteira aproveitam a conferência de sessão (D1); escrita, sincronizar e menu ao vivo
    ("workers_timeouts.js", lambda o: " 0 falhas" in o),   # v7.82.3: consultas de sessão/catálogo dos Workers têm prazo
    ("worker_fotos_postadas.js", lambda o: "FALHAS=0" in o),   # v7.49.0: registro por foto postada, mapa público de fotos novas, foto nova x outra edição
    ("cofre_admin.py", lambda o: "FALHAS=0" in o),       # cofre das Conexões: copiar chaves só com login + senha de novo
    ("foto_cliente.py", lambda o: "FALHAS=0" in o),   # cliente manda foto pela conta (Ela usa TM)
    ("postagens_v49.py", lambda o: "FALHAS=0" in o),   # v4.9: várias peças, filtros, Ela usa TM com seletor, ocultar, 10 posições
    ("editor_visual.py", lambda o: "FALHAS=0" in o),   # v5.5: editor visual sem código (camadas)
    ("editor_toque.py", lambda o: "FALHAS=0" in o),   # v5.7: editor no celular (dedo), tela cheia, imagens fixas, desfazer
    ("visual_v58.py", lambda o: "FALHAS=0" in o),   # v5.8: texto do editor vale, contador, rascunho, opções do botão, login tolerante
    ("visual_v59.py", lambda o: "FALHAS=0" in o),   # v5.9: tipografia/estilos da marca, elementos da identidade, PNG do celular, foto como elemento no fundo
    ("visual_v60.py", lambda o: "FALHAS=0" in o),   # v6.0: ajuste por formato Feed/Story com pergunta, virar texto comum no preço
    ("excluir_avaliacao_lento.py", lambda o: "FALHAS=0" in o),   # v5.6: excluir sem travar, abertura lenta não vai ao login
    ("painel_v49.py", lambda o: "FALHAS=0" in o),
    ("equipe_catalogo1.py", lambda o: "FALHAS=0" in o),   # v4.9: perfil Equipe catálogo 1 (painel simplificado)   # v4.9: ferramentas no topo, Postagens fixa, miniatura amplia
    ("postagens_repostar.py", lambda o: "FALHAS=0" in o),
    ("postagens_destinos.py", lambda o: "FALHAS=0" in o),
    ("postagens_grupo.py", lambda o: "FALHAS=0" in o),
    ("postagens_admin.py", lambda o: "FALHAS=0" in o),   # aba Postagens: feed/carrossel/reels/story, templates, agenda, fila, Story com link manual
    ("conteudo_protegido.py", lambda o: "FALHAS=0" in o),   # treinamentos: manuais e provas só pelo servidor, com sessão e permissão (RH 3.4)
    ("prova_resiliente.py", lambda o: "FALHAS=0" in o),   # prova: sem pergunta impossível, motivo claro ao falhar, nota guardada e reenviada
    ("provas_v52.py", lambda o: "FALHAS=0" in o),   # v5.2: prova só corrige respondida, n de 3 vem do servidor, botão Editar produto
    ("manual_rico.py", lambda o: "FALHAS=0" in o),          # manual rico no site: formatação por trecho, foto ao lado, vídeo, caixas, lição que só conclui acertando, botões da prova
    ("modulo0_verificado.py", lambda o: "FALHAS=0" in o),   # módulo 0 verificado: checagem na lição, regra de ouro, prática validada, certificado e verificação
    ("vitrine_orientacao.py", lambda o: "FALHAS=0" in o),   # vitrine: Consultar/Selecionar, etiquetas de filtro, rolagem, ajuda no fim
    ("instagram_admin.py", lambda o: "FALHAS=0" in o),   # painel: Produtos para aceitar (lista, editor, aceitar -> cadastro, conectar)
    # --- v4.25–v4.27 (18/10/2026): estavam FORA da bateria até 18/10 (achado na revisão das pendências) ---
    ("postagens_fila.py", lambda o: "FALHAS=0" in o),      # fila de Postagens com regras (pausa, intervalo por tipo, ▲▼, Próximo livre)
    ("postagens_modelo_formato.js", lambda o: "FALHAS=0" in o),
    ("postagens_colagem.py", lambda o: "FALHAS=0" in o),   # 🧩 Colagem + 🖼️ Gerar imagens
    ("esteira_processos_ui.py", lambda o: "PASS processos:" in o),
    ("esteira_envios_fundo_ui.py", lambda o: "PASS envio real simulado" in o),
    ("produtos_busca_esteira_ia.py", lambda o: "PASS 4 viewports:" in o),
    ("esteira_ui.py", lambda o: "FALHAS=0" in o),
    ("esteira_fotos_ui.py", lambda o: "FALHAS=0" in o),
    ("esteira_sessao_renovada_ui.py", lambda o: "FALHAS=0" in o),   # v7.88.1: código de sessão renovado por outra tela não deixa a Esteira em branco
    ("app_atualizacao_obrigatoria_ui.py", lambda o: "FALHAS=0" in o), # v7.96.0: app desatualizado trava até atualizar
    ("sem_troca_inicio_ui.py", lambda o: "FALHAS=0" in o),          # v7.95.0: a tela inicial do Treinamento nasce definitiva (sem aviso provisório)
    ("curriculo_perfil_unificado_ui.py", lambda o: "FALHAS=0" in o), # v7.93.0: perfil pedido dentro do currículo; Instagram confirmado obrigatório
    ("senha_minima_ui.py", lambda o: "FALHAS=0" in o),              # v7.92.0: senha nova com mínimo 8 conferida no campo
    ("curriculo_instagram_ui.py", lambda o: "FALHAS=0" in o),       # v7.91.0: @ limpo ao digitar e confirmado pelo Direct da loja
    ("curriculo_foto_trava_ui.py", lambda o: "FALHAS=0" in o),      # v7.90.0: candidata não trava na foto; CPF e zoom no card de Currículos
    ("sessao_renovada_telas_ui.py", lambda o: "FALHAS=0" in o),     # v7.89.1: renovação do login e arquivo de tamanhos ausente não deixam nenhuma tela vazia
    ("conta_topo_ui.py", lambda o: "FALHAS=0" in o),
    ("telas_enxutas_ui.py", lambda o: "FALHAS=0" in o),
    ("familias_varias_ui.py", lambda o: "FALHAS=0" in o),   # v7.89.0: famílias no "vários produtos" e família ao copiar dados   # v7.87.0: Gestão/RH/Esteira mais enxutas no celular e topo do app sem somar a barra de status   # v7.86.0: conta no canto superior direito, sair/entrar em todas as telas, janelas do app   # v7.51.0: aba Fotos da Esteira, caixa de fotos (envio em lote, retomada, gestor) e cadastro na Gestão com as fotos
    ("esteira_retomada_fotos_ui.py", lambda o: "PASS retomada de Fotos e Caixa" in o),
    ("esteira_retomada_rapida_ui.py", lambda o: "FALHAS=0" in o),  # cópia imediata; validação ao vivo, revogação e isolamento por sessão
    ("esteira_primeiro_item_ui.py", lambda o: "FALHAS=0" in o),   # v7.79.0: primeiro cartão de Hoje e blocos independentes de Fotos
    ("esteira_fotos_revisao_ui.py", lambda o: "FALHAS=0" in o),   # v7.81.0: revisar fotos antes de adicionar ao produto, com desfazer
    ("esteira_aquecer_ui.py", lambda o: "FALHAS=0" in o),   # v7.82.0: Gestão aquece a sessão da Esteira
    ("pedir_fotos_lote.py", lambda o: "RESULTADO" in o),  # Gestão e catálogo: observação, falha parcial e troca de conta
    ("fotos_postadas_ui.py", lambda o: "FALHAS=0" in o),  # v7.49.0: foto nova sobe na vitrine/postador; fotos postadas desmarcadas com "Postada há N dias"
    ("postagens_v425.py", lambda o: "FALHAS=0" in o),      # prévia leve, foto travada/centralizada, largura, Fazer em todos
    ("video_validacao.py", lambda o: "FALHAS: 0" in o),   # v6.7: validação de vídeo no navegador (cadastro e agendamento)
    ("postagens_avulsas.py", lambda o: "FALHAS=0" in o),   # v4.27: fotos/vídeos avulsos e ordem nas Postagens
    ("postagens_recuperar.py", lambda o: "FALHAS=0" in o), # rascunho local e recuperação após recarregar
    ("postagens_texto_foto.py", lambda o: "FALHAS=0" in o),# v4.27: texto por foto com "Fazer em todos" desligado
    ("postagens_elementos.py", lambda o: "FALHAS=0" in o),     # v4.36: mover/aumentar qualquer elemento, ➕ Adicionar, biblioteca só do Admin
    ("postagens_elementos_fotos.py", lambda o: "FALHAS=0" in o), # v4.36: elemento só nesta foto x todas
    ("postagens_terminou.py", lambda o: "FALHAS=0" in o),  # v4.29: pergunta "terminou de editar?" ao rolar para baixo
    ("postagens_multi.py", lambda o: "FALHAS=0" in o),     # v4.29: várias peças juntas, escopo "fazer em todas" (mesma peça × todas)
    ("capa_video.py", lambda o: "P-43 PASS" in o),
    ("enquadrar_lote.py", lambda o: "P-40 LOTE: PASS" in o),
    ("enquadrar_cadastro.py", lambda o: "FALHAS=0" in o),  # v4.32: janela ✂ Enquadrar do cadastro (zoom/mover/girar, prévias Site/Feed/Story, voltar à original)
    ("curriculos_lento.py", lambda o: "FALHAS=0" in o),    # v4.32: curriculos.html com servidor lento (não cai no login, gravação sem repetir, TKOcupado)
    ("selecao_vida.py", lambda o: "FALHAS=0" in o),        # v4.27: seleção que expira (2 h/3 h), placa libera/segura, sugestões e sinônimos da busca
    ("selecao_botoes.py", lambda o: "FALHAS: []" in o),    # v6.1: Compartilhar / Limpar seleção / Edição em lote
    ("pendente_flutuante.py", lambda o: "FALHAS=0" in o),  # v4.27: ação pendente de conexão vira chip flutuante
    ("foto_ia_catalogo.py", lambda o: "FOTOS IA CATÁLOGO PASS" in o),
    ("foto_ia_lotes.py", lambda o: "P-26 LOTES PASS" in o),
    ("foto_ia.py", lambda o: "FALHAS=0" in o),             # v4.27: painel 🎨 Fotos com IA (fila, instrução editável, aviso de plano sem imagens)
    ("worker_grupo.js", lambda o: "FALHAS=0" in o),
    ("worker_canal.js", lambda o: "FALHAS=0" in o),        # Worker: canal Instagram/WhatsApp/Ambos
    ("worker_zap_proativo.js", lambda o: "FALHAS=0" in o), # v7.48.3: Wafly proativa (consulta 1 min/10 min, reenvio único, ambos em paralelo)
    ("backend_v316.js", lambda o: "FALHAS=0" in o),        # RH 3.16: manual só-gestor, prática validada, certificado (precisa do .gs.txt do RH)
    ("backend_manual_rico.js", lambda o: "FALHAS=0" in o), # RH 3.17: cor/marca-texto/links, foto ao lado, vídeo, tabela, guia e prova-modelo no manual novo (precisa do .gs.txt do RH)
    # --- #305 (retomado em 7.40.34): equipe, presença, atividade e Nova conversa ---
    ("worker_equipe_inicio.js", lambda o: "Equipe/início:" in o and "aprovados." in o),  # Worker: presença, equipe, trilha e envio pelo WhatsApp na Nova conversa
    ("mensagens_equipe_inicio_ui.py", lambda o: "axe aprovados" in o),  # gavetas, heartbeat, envio, Instagram sem envio e axe
    ("worker_video_preparo.js", lambda o: "OK: ACL/isolamento" in o),
    ("worker_postagens_runtime.cjs", lambda o: "OK: Durable Object" in o),
    ("worker_video_partes.js", lambda o: "OK: partes integrais" in o),
    ("worker_encerramento_regras.js", lambda o: "OK:" in o),
    ("worker_relacionamento_atendente.js", lambda o: "OK: relacionamento para atendente" in o),
    ("worker_prioridade_clientes.js", lambda o: "OK: prioridade explicável" in o),
    ("worker_pontuacao_canais.js", lambda o: "OK: encerrar cliente fecha todos os canais" in o),
    ("worker_tempo_atendimento.js", lambda o: "OK: tempos por sinais" in o),
    ("worker_ritmo_atendimento.js", lambda o: "0 falhas" in o),   # 10/12: presença por minuto, placar (espera/p90/rajada/buraco), aviso 10/20 min e permissões
    ("mensagens_ritmo_ui.py", lambda o: "Ritmo:" in o and "aprovados" in o),   # 10/12: placar, Fila por hora, Meu ritmo e interruptor do aviso (390/1440)
    ("worker_gestor.js", lambda o: "OK: gestor Admin total" in o),
    ("worker_fila_originais.js", lambda o: "OK: três originais" in o),
    ("worker_teto_instagram.js", lambda o: "FALHAS=0" in o),   # v7.84.0: teto real 50/24 h, vaga exata, ritmo do "Na sequência" e aviso antes de postar
    ("worker_postagens_prova_falhas.js", lambda o: "FALHAS=0" in o),   # v7.56: pausa do Instagram com backoff, vigia de 20 min, série parada, token, enviando preso
    ("worker_post_chave.js", lambda o: "FALHAS=0" in o),   # v7.57: chave de operação do POST /post (tocar de novo não duplica)
    ("postagens_teto_ig_ui.py", lambda o: "FALHAS=0" in o),   # v7.84.0: aviso do teto do Instagram antes de postar, com saídas
    ("postagens_chave_ui.py", lambda o: "FALHAS=0" in o),   # v7.57: Postagens reusa a chave e diz "Sem confirmação"
    ("padrao_regras_dados.py", lambda o: "FALHAS=0" in o),   # v7.57: padrao-dados.js, preço à vista, foto do cliente, pedir fotos, travas estáticas
    ("mensagens_relacionamento_ui.py", lambda o: "OK 1440" in o),
    ("mensagens_grupos_busca_ui.py", lambda o: "OK 1440" in o),
    ("mensagens_layout_compacto.py", lambda o: "OK 1440" in o),
    ("mensagens_lista_secoes_ui.py", lambda o: "OK 1440" in o),
    ("mensagens_foto_perfil_ui.py", lambda o: "OK 1440" in o),
    ("mensagens_abre_no_fim_ui.py", lambda o: "OK 1440" in o),
    ("mensagens_aguardando_espera_ui.py", lambda o: "OK 1440" in o),
    ("tempo_presenca_ui.py", lambda o: "OK: interação" in o),
    ("mensagens_gestor_ui.py", lambda o: "OK 1440" in o),
    ("mensagens_exportar_ui.py", lambda o: "FALHAS=0" in o),
    ("mensagens_transcricao_ui.py", lambda o: "FALHAS=0" in o),   # 8.10.0: transcrição embaixo do áudio, botão Transcrever
    ("nav_sessao_trocada_ui.py", lambda o: "FALHAS=0" in o),
    ("lote_sessao_fora_url.py", lambda o: "8 ok" in o),          # 8.11.0 (AUD-0006): edição em lote sem sessão no endereço
    ("treinamentos_troca_conta.py", lambda o: "FALHAS=0" in o),
    ("worker_loja_cheia.js", lambda o: " 0 falha(s)" in o),   # 10/12/2026 (T9): Loja cheia — permissão, 423 no servidor, aviso 1x por pausa, retomar, alertas 3 h/18h, registro; fora do horário padrão
    ("worker_assistente_loja_cheia.js", lambda o: " 0 falha(s)" in o),   # 14/12/2026: assistente virtual da loja cheia (env.AI falso) — desligada não responde, 3 por pausa, teto diário, falha silenciosa, rede de proteção, ensaio só Admin total sem envio
    ("assistente_ensaio_ui.py", lambda o: "FALHAS=0" in o),          # 14/12/2026: Automáticos mostra "Assistente virtual: desligada" e o botão do ensaio (390/1366), sem botão de ligar
    ("troca_conta_ui.py", lambda o: "OK " in o),   # 13/12/2026: trocar de conta apaga o guardado da anterior e recarrega
    ("loja_cheia_ui.py", lambda o: "FALHAS=0" in o),        # 10/12/2026 (T9): botão, confirmação, faixa, compositor bloqueado e retomar (390/1440) + Passagem de turno
    ("worker_expediente.js", lambda o: " 0 falha(s)" in o),  # 14/12/2026: bom dia na passagem de turno (/esteira/turno) · 13/12/2026: Atendimento online Aberto/Fechado — permissão, 423 só em individual, aviso 1x/dia, urgente, retomada, alertas 18h10/7h45, eco
    ("expediente_ui.py", lambda o: "FALHAS=0" in o),         # 13/12/2026: botão, prévia, confirmação, faixa, compositor (individual travado; grupo/Admin livres), urgente no topo (390/1440)
    ("passagem_turno_ui.py", lambda o: "FALHAS=0" in o),        # 8.12.0 (AUD-0012): só Admin total vê; sem troca ao carregar  # 8.11.0 (AUD-0007): resposta atrasada de outra conta descartada   # 8.9.1 (AUD-0005): resposta de sessão atrasada não grava permissões da conta anterior   # 8.9.0: Tudo abre filtros, atalhos de período, continuação por parte
    ("postagens_fila_midia.py", lambda o: "OK 320" in o),
    ("postagens_fila_midia_cards.py", lambda o: "FALHAS=0" in o),   # v7.48.2: Por mídia em cards recolhidos, miniatura real/placeholder, estado preservado
    ("postagens_zap_proativo_ui.py", lambda o: "FALHAS=0" in o),    # v7.48.3: Por canal por perna, barra de ações da mídia, sem confirmação, Já postadas com filtros
    ("postagens_prova_falhas_ui.py", lambda o: "FALHAS=0" in o),   # v7.56: faixa Saúde das postagens, aguardando pausa do Instagram, Repostar só o Story, Retomar Instagram agora
    ("mensagens_camera_menu.py", lambda o: "OK 1440" in o),
    ("video_camera_90s.py", lambda o: "OK: 90 s completos" in o),
    ("video_partes_encoder.py", lambda o: "OK: partes 59/75/90s" in o),
    ("video_processor_http.py", lambda o: "OK: identificação HTTP" in o),
    ("android_manifest_release.py", lambda o: "OK: release estável" in o),
    ("transcode_profiles.py", lambda o: "OK: HEVC" in o),
    ("reparos_integrados_ui.py", lambda o: "OK 1440" in o),
    ("video_upload_feedback.py", lambda o: "OK 1440" in o),
    ("video_lote_limites.py", lambda o: "OK vagas" in o),
    ("postagens_video_status.py", lambda o: "OK 320" in o),
    ("mensagens_registros_fundo_ui.py", lambda o: "FALHAS=0" in o),  # v7.64.0: registro de cliente em segundo plano (fila no aparelho, indicador flutuante, reenvio sem duplicar); exige o SQLite de tests/fixtures
    ("worker_instagram_janela.js", lambda o: "OK: Instagram janela real" in o),  # v7.74.0: Instagram 24 h + 7 dias, Agendar/Acompanhar
    ("mensagens_instagram_janela_ui.py", lambda o: "PASS Instagram janela" in o),
    ("painel_simples_ferramentas.py", lambda o: "FALHAS=0" in o),  # v7.77.0: painel simplificado mostra IA/Esteira/Mensagens recebidas
    ("app_mensagens_acesso_lento.py", lambda o: "PASS app Mensagens: aviso falso" in o),  # v7.75.0: direitos lentos não geram aviso falso de acesso
    ("app_link_espiar_whats.py", lambda o: "PASS app: link do WhatsApp abre a conversa em modo espiar" in o),  # 14/12: link do aviso de espera abre em espiar
    ("mensagens_velocidade_ui.py", lambda o: "OK velocidade 1440" in o),  # v7.69.0: lista, conversa e troca de aba aparecem do guardado antes da rede lenta; campo livre; nada de credencial no cache
    ("mensagens_fila_ui.py", lambda o: "FALHAS=0" in o),  # v7.70.0: fila de envio (ordem por conversa, outra conversa em paralelo, falha no meio espera, recarga com fila pendente, resposta perdida sem duplicar)
    ("mensagens_receber_rapido.py", lambda o: "FALHAS=0" in o),  # v7.71.0: mensagem nova aparece na conversa aberta sem esperar a lista recarregar
    ("worker_solicitacoes_excluir.js", lambda o: "OK solicitações excluir" in o),  # v7.67.0: exclusão lógica + permissão no servidor (D1 SQLite em memória)
    ("mensagens_solicitacoes_excluir_ui.py", lambda o: "OK 320 excluir" in o),  # v7.67.0: botão por permissão, confirm(), Desfazer, axe; exige o SQLite de teste (fixtures/solicitacoes_server.cjs)
    ("janelas_sem_estouro.py", lambda o: "FALHAS=0" in o),  # v7.62.1: nenhuma janela/aba passa da largura do celular
    ("postagens_multi_sem_limite.py", lambda o: "FALHAS=0" in o),  # v7.62.0: produtos juntos sem teto de 8, prévias paginadas, aviso acima de 60
    ("padrao_vocabulario.py", lambda o: "FALHAS=0" in o),   # v7.57.0: vocabulário único (produto, seleção, Gestão…) e avisos
    ("avisos_padrao.py", lambda o: "FALHAS=0" in o),        # v7.57.0: TKAviso, arquivar com Desfazer, campo de senha
]

# Testes que LEEM o .gs.txt do backend. O .gs.txt não fica no repositório público (fica no cofre privado), então no GitHub
# (CI) eles NÃO têm o que testar: em vez de quebrar a bateria inteira, são pulados e a lista dos pulados é impressa no fim
# (e vira aviso `::warning` no GitHub). Rode-os localmente, com o .gs.txt na raiz ou em ../tenkiter-cofre.
PRECISA_GS = {"recuperacao_whatsapp.js": ("catalogo", (4, 27)), "assinatura_upload.js": ("catalogo", (4, 24)), "backend_gs.js": ("catalogo", (0, 0)), "backend_contas.js": ("funcionario", (0, 0)),
              "backend_modelos.js": ("funcionario", (3, 30)),
              "backend_func.js": ("funcionario", (0, 0)), "backend_v316.js": ("funcionario", (3, 16)),
              "backend_manual_rico.js": ("funcionario", (3, 17))}   # (prefixo, versão mínima)
PROPRIO_SERVIDOR = {"service_worker.py"}   # no teste local, esta bateria cuida do próprio servidor (precisa desligá-lo)
def main():
    import argparse
    from run_support import preflight, backend_available, write_report, sqlite_fixture_server
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--suite', action='append', help='Arquivo de uma suíte; pode repetir. Sem opção, roda a bateria completa.')
    parser.add_argument('--list', action='store_true', help='Lista as suítes sem executá-las.')
    parser.add_argument('--require-backends', action='store_true', help='Falha se uma suíte selecionada não encontrar o backend privado.')
    parser.add_argument('--json-report', default=os.path.join(AQUI, 'saida', 'resumo-testes.json'))
    args = parser.parse_args()
    names = {name for name, _ in SUITES}
    if args.suite and set(args.suite) - names:
        parser.error('Suíte desconhecida: ' + ', '.join(sorted(set(args.suite) - names)))
    selected = [s for s in SUITES if not args.suite or s[0] in args.suite]
    if args.list:
        print('\n'.join(name for name, _ in selected))
        return 0
    results = []
    errors = preflight(Path(RAIZ), selected)
    if errors:
        write_report(args.json_report, results, errors)
        print('AMBIENTE INCOMPLETO: ' + '; '.join(errors))
        return 2
    base = os.environ.get('TK_BASE')
    server = None
    try:
        needs_http = any('TK_BASE' in Path(AQUI, name).read_text() for name, _ in selected)
        if not base and needs_http:
            # HTTPServer identifica conflito/erro de bind sem usar um servidor alheio.
            from functools import partial
            from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
            from threading import Thread
            handler = partial(SimpleHTTPRequestHandler, directory=RAIZ)
            try:
                server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
            except OSError as error:
                errors.append('Servidor local indisponível: ' + str(error))
                print('AMBIENTE INCOMPLETO: ' + errors[-1])
                return 2
            Thread(target=server.serve_forever, daemon=True).start()
            base = 'http://127.0.0.1:%d/' % server.server_port
        # Só estas suites exigem Worker/SQLite falso; porta exclusiva e cleanup automático.
        with sqlite_fixture_server(Path(RAIZ), selected) as fixture_port:
            for name, passed in selected:
                env = dict(os.environ)
                if fixture_port is not None: env['TK_QA_PORT'] = fixture_port
                if base: env['TK_BASE'] = base
                if name in PRECISA_GS and not backend_available(Path(RAIZ), *PRECISA_GS[name]):
                    results.append({'suite': name, 'status': 'skipped', 'reason': 'Backend privado ausente; configure TK_COFRE_DIR.'})
                    print('↷ ' + name + ' — backend privado ausente')
                    continue
                if name in PROPRIO_SERVIDOR and not os.environ.get('TK_BASE'):
                    env.pop('TK_BASE', None)
                command = ['node' if name.endswith(('.js', '.cjs')) else sys.executable, os.path.join(AQUI, name)]
                started = time.monotonic()
                try:
                    run = subprocess.run(command, capture_output=True, text=True, timeout=900, env=env)
                    output = run.stdout + run.stderr
                    ok = run.returncode == 0 and passed(run.stdout)
                    code = run.returncode
                except subprocess.TimeoutExpired:
                    output = 'TEMPO ESGOTADO (900 s) em ' + name
                    ok, code = False, None
                results.append({'suite': name, 'status': 'passed' if ok else 'failed',
                                'exit_code': code, 'seconds': round(time.monotonic() - started, 3)})
                print(('✔ ' if ok else '✘ ') + name)
                if not ok:
                    print('\n'.join('    ' + line for line in output.strip().splitlines()[-25:]))
    finally:
        if server:
            server.shutdown()
            server.server_close()
        report = write_report(args.json_report, results, errors)
    counts = report['counts']
    print('APROVADAS=%d FALHARAM=%d PULADAS=%d' % (counts['passed'], counts['failed'], counts['skipped']))
    if counts['skipped']:
        print('::%s::Suítes privadas omitidas: %d. Não representam validação do backend.' %
              ('error' if args.require_backends else 'warning', counts['skipped']))
    return 1 if counts['failed'] or args.require_backends and counts['skipped'] else 0


if __name__ == '__main__':
    from pathlib import Path
    sys.exit(main())
