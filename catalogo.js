/* v4.27: a seleção vence sozinha (2 h; 3 h se a pessoa pediu para segurar) — tem que rodar ANTES de qualquer tela ler a sacola */
try { tkSelExpirar_(); } catch (e) {}
  /* v7.15: ícone de linha (icones.js); sem o arquivo, cai no emoji antigo. */
  const ic_ = (nome, emoji) => (window.TKIcone ? window.TKIcone(nome) : (emoji || ''));
  const coracao_ = (f) => ic_(f ? 'coracao-cheio' : 'coracao', f ? '❤️' : '🤍');
  const POR_PAGINA = 24;
  const QTD_PILLS_CATEGORIA = 6;

  let produtos = [];
  const equipe_ = { pode: false };   // v3.7: Equipe do site vê o X de arquivar (definirEquipe_)
  let listaFiltradaAtual = [];
  let itensVisiveis = POR_PAGINA;
  let categoriasDisponiveis = new Set();
  let generosDisponiveis = new Set();
  let coresDisponiveis = new Set();
  let tecidosDisponiveis = new Set(), filtroTecidos = new Set();
  let filtroCores = new Set();
  let filtroTamanhos = new Set(), tamanhosDisponiveis = new Set();   // v6.5
  let filtroCategorias = new Set();
  let filtroGeneros = new Set();
  let apenasNovidades = false;
  let apenasFavoritos = false;
  /** Seleção fixa vinda de um link (?sel=TK-0010,TK-0011,…): mostra SÓ essas peças. null = não há seleção. */
  let selecaoFixa = null;
  let soSelecao_ = false, ultimoNSac_ = -1;   // v6.4: "ver só a minha seleção" na tela, como uma opção de filtro

  function listaDeTags(c) { return String(c || '').split(',').map(s => s.trim()).filter(Boolean); }

  // Não apresentar nem filtrar a etiqueta interna quando houver idades/números vinculados.
  function tagsTamanhoCliente_(p) {
    return (window.TKTamanhos ? TKTamanhos.cliente(textoPlano(p.Tamanhos), p.Genero) : { valores: [], titulo: "Tamanhos", tipo: "" }).valores;
  }
  function linhaTamanhoCliente_(p) {
    const d = (window.TKTamanhos ? TKTamanhos.cliente(textoPlano(p.Tamanhos), p.Genero) : { valores: [], titulo: "Tamanhos", tipo: "" });
    return d.valores.length ? '<div class="extra"><strong>' +
      escaparHtml(d.titulo) + ':</strong> ' + escaparHtml(d.valores.join(', ')) + '</div>' : '';
  }
  function nivelDisponibilidade(p) {
    if (!estoqueInformado(p)) return null;
    const n = Number(p.Estoque);
    if (n <= 0) return { texto: 'Esgotado', classe: 'esgotado-txt' };
    if (n <= 2) return { texto: n === 1 ? 'Última unidade' : 'Últimas ' + n + ' unidades', classe: 'poucas' };
    return { texto: 'Disponível', classe: 'disponivel' };
  }

  /** Identificador único de UM evento: o mesmo texto vai ao Pixel (navegador) e à API de Conversões (servidor) para a Meta não contar 2x. */
  function novoEventId_(prefixo, id) { return prefixo + '-' + id + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  /** eventId liga este registro ao evento do Pixel. semCapi=true: só conta na planilha (ex.: pedido com várias peças, que o Pixel conta uma vez só). */
  function registrarEvento(produtoId, codigo, tipo, eventId, semCapi) {
    try {
      const corpo = { action: 'registrarEvento', produtoId: produtoId, codigo: codigo, tipo: tipo };
      if (window.TKDisp) Object.assign(corpo, TKDisp.perfil());   // v3.5: app ou navegador, aparelho, de onde veio e um código ANÔNIMO do aparelho (sem nome nem telefone)
      // Só se o Pixel estiver ligado e aceito: o servidor pode repetir o evento na API de Conversões da Meta (o token fica só no servidor).
      const ck = !semCapi && window.TKMeta && TKMeta.cookies();
      if (ck) { corpo.meta = { fbp: ck.fbp, fbc: ck.fbc, url: location.href, ua: navigator.userAgent }; if (eventId) corpo.meta.eventId = eventId; }
      fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo) }).catch(function () {});   // sem internet não pode virar erro de JavaScript
    } catch (e) {}
  }

  /** Uma "visita" por sessão: conta quantas PESSOAS entraram (visualização conta peças vistas). Só o servidor 3.5 guarda; o antigo ignora. */
  (function () {
    try { if (sessionStorage.getItem('tk_visita_v1')) return; sessionStorage.setItem('tk_visita_v1', '1'); } catch (e) { return; }
    setTimeout(function () { registrarEvento('', '', 'visita', '', true); }, 900);
  })();

  let modoLink_ = false;   // a pessoa entrou por um link de seleção (filtros/peças vindos do endereço)
  function lerFiltrosURL() {
    const params = new URLSearchParams(window.location.search);
    modoLink_ = ['q', 'min', 'max', 'novidade', 'cat', 'gen', 'sel', 'tec'].some((k) => params.has(k));
    if (params.has('q')) document.getElementById('busca').value = params.get('q');
    if (params.has('min')) document.getElementById('preco-min').value = params.get('min');
    if (params.has('max')) document.getElementById('preco-max').value = params.get('max');
    if (params.get('novidade') === 'true') apenasNovidades = true;
    if (params.has('ord') && ['recentes', 'menor', 'maior', 'az'].includes(params.get('ord'))) document.getElementById('ordem').value = params.get('ord');
    if (params.has('cat')) params.get('cat').split(',').forEach(c => filtroCategorias.add(c.trim()));
    if (params.has('gen')) params.get('gen').split(',').forEach(g => filtroGeneros.add(g.trim()));
    if (params.has('cor')) params.get('cor').split(',').forEach(g => filtroCores.add(g.trim()));
    if (params.has('tam')) params.get('tam').split(',').forEach(g => filtroTamanhos.add(g.trim()));
    if (params.has('tec')) params.get('tec').split(',').forEach(t => filtroTecidos.add(t.trim()));
    if (params.has('sel')) {
      const itens = Array.from(new Set(params.get('sel').split(',').map(s => s.trim().slice(0, 60)).filter(Boolean))).slice(0, 60);
      selecaoFixa = itens.length ? itens : null;
    }
  }

  /** A peça faz parte da seleção do link? Casa pelo código (sem diferenciar maiúscula) ou, para peça sem código, pelo ID. */
  function naSelecaoFixa_(p) {
    if (!selecaoFixa) return true;
    const cod = String(p.Codigo || '').toLowerCase(), id = String(p.ID);
    return selecaoFixa.some(t => (cod && t.toLowerCase() === cod) || t === id);
  }

  function atualizarURLComFiltros() {
    const url = new URL(window.location);
    const busca = document.getElementById('busca').value.trim();
    const min = document.getElementById('preco-min').value;
    const max = document.getElementById('preco-max').value;

    if (busca) url.searchParams.set('q', busca); else url.searchParams.delete('q');
    if (min) url.searchParams.set('min', min); else url.searchParams.delete('min');
    if (max) url.searchParams.set('max', max); else url.searchParams.delete('max');
    if (apenasNovidades) url.searchParams.set('novidade', 'true'); else url.searchParams.delete('novidade');
    const ord = document.getElementById('ordem').value;
    if (ord && ord !== 'recentes') url.searchParams.set('ord', ord); else url.searchParams.delete('ord');

    if (filtroCategorias.size) url.searchParams.set('cat', Array.from(filtroCategorias).join(',')); else url.searchParams.delete('cat');
    if (filtroGeneros.size) url.searchParams.set('gen', Array.from(filtroGeneros).join(',')); else url.searchParams.delete('gen');
    if (filtroCores.size) url.searchParams.set('cor', Array.from(filtroCores).join(',')); else url.searchParams.delete('cor');
    if (filtroTamanhos.size) url.searchParams.set('tam', Array.from(filtroTamanhos).join(',')); else url.searchParams.delete('tam');
    if (filtroTecidos.size) url.searchParams.set('tec', Array.from(filtroTecidos).join(',')); else url.searchParams.delete('tec');
    if (selecaoFixa) url.searchParams.set('sel', selecaoFixa.join(',')); else url.searchParams.delete('sel');

    window.history.replaceState((window.history.state && window.history.state.overlay) ? window.history.state : {}, '', url);   // não apaga a entrada de uma janela aberta (placa, foto…)
  }

  function mostrarToastCarregando(texto) {
    const toast = document.getElementById('toast-carregando');
    document.getElementById('texto-toast').textContent = texto || 'Carregando produtos…';
    toast.classList.add('visivel');
  }

  function esconderToastCarregando() {
    document.getElementById('toast-carregando').classList.remove('visivel');
  }

  function aplicarProdutosRecebidos(lista) {
    if(window.TKTecido)filtroTecidos=new Set([...filtroTecidos].map(t=>TKTecido.resolver(t)));
    produtos = lista;
    categoriasDisponiveis = new Set();
    generosDisponiveis = new Set();
    coresDisponiveis = new Set(); tamanhosDisponiveis = new Set(); tecidosDisponiveis = new Set();
    produtos.forEach(p => {
      if (estaEsgotado(p)) return;   // v6.6: o menu só oferece o que tem produto ativo
      tagsTamanhoCliente_(p).forEach(t => { if (!/consult/i.test(t)) tamanhosDisponiveis.add(t); });
      listaDeTags(textoPlano(p.Cores)).forEach(c => coresDisponiveis.add(c));
      listaDeTags(p.Categoria).forEach(c => categoriasDisponiveis.add(c));
      listaDeTags(p.Genero).forEach(g => generosDisponiveis.add(g));
      if (window.TKTecido) TKTecido.lista(p).forEach(t => tecidosDisponiveis.add(t));
    });
    renderizarChipExtra();
    renderizarPillsCategoria();
    renderizarChipsFiltro('chips-categoria', categoriasDisponiveis, filtroCategorias, 'resumo-categoria');
    renderizarChipsFiltro('chips-genero', generosDisponiveis, filtroGeneros, 'resumo-genero');
    renderizarChipsFiltro('chips-cor', coresDisponiveis, filtroCores, 'resumo-cor');
    renderizarChipsFiltro('chips-tamanho', tamanhosDisponiveis, filtroTamanhos, 'resumo-tamanho');
    renderizarChipsFiltro('chips-tecido', tecidosDisponiveis, filtroTecidos, 'resumo-tecido');
    atualizarBadges();
    aplicarFiltros();
    if (typeof aoAtualizarProdutos === 'function') aoAtualizarProdutos();
  }

  /** Aviso "sem internet" (só aparece quando realmente está offline; o catálogo salvo continua na tela). */
  function avisoOffline_(mostrar) {
    const el = document.getElementById('aviso-offline');
    if (el) el.hidden = !mostrar;
    document.body.classList.toggle('tem-aviso-offline', !!mostrar);
  }
  async function atualizarListaSilencioso_() {
    try {
      const resp = await buscarListaPublica();
      const recebidos = (resp.produtos || []).reverse();
      salvarCatalogoCache(recebidos);
      aplicarProdutosRecebidos(recebidos);
      avisoOffline_(navigator.onLine === false);
    } catch (e) { /* segue com o que já está na tela */ }
  }
  window.addEventListener('offline', () => avisoOffline_(true));
  window.addEventListener('online', () => { avisoOffline_(false); atualizarListaSilencioso_(); });
  if (navigator.onLine === false) avisoOffline_(true);

  /**
   * Carrega o catálogo. Se já existe uma lista salva localmente (de uma
   * visita recente), mostra ela IMEDIATAMENTE — sem esperar a rede — e só
   * depois busca a versão atual do servidor por trás ("stale-while-revalidate").
   * Isso faz a página parecer instantânea mesmo em conexões lentas; o único
   * custo é que, por 1-2 segundos, o visitante pode ver preço/estoque de
   * poucos minutos atrás antes da tela se atualizar sozinha.
   */
  async function carregarCatalogo() {
    lerFiltrosURL();
    const cache = obterCatalogoCache();
    const temCache = !!(cache && cache.produtos && cache.produtos.length);

    if (temCache) {
      aplicarProdutosRecebidos(cache.produtos);
      abrirProdutoDaURL();
      // v3.10 (FE-01): com cache local, revalida por trás e repinta quando a lista nova chegar
      // (stale-while-revalidate). Antes só a busca do <head> atualizava, e ela podia chegar antes
      // do cache ser lido — a tela ficava com a versão velha até a próxima visita.
      buscarListaComCache(function (novos) {
        if (Array.isArray(novos) && novos.length) { aplicarProdutosRecebidos(novos); avisoOffline_(navigator.onLine === false); }
      }).catch(function () {});
    } else {
      mostrarToastCarregando('Carregando produtos…');
      // esqueleto: cartões cinza no formato do real (em vez de tela vazia) até a lista chegar
      const grade = document.getElementById('grid');
      grade.innerHTML = Array.from({ length: 8 }, () =>
        '<div class="card esqueleto" aria-hidden="true"><div class="sk sk-foto"></div><div class="card-info">' +
        '<div class="sk sk-linha" style="width:35%"></div><div class="sk sk-linha"></div><div class="sk sk-linha" style="width:60%"></div></div></div>').join('');
    }

    try {
      const pre = window.__precargaLista; window.__precargaLista = null;   // busca iniciada no <head> (uma vez só)
      const resp = await (pre || buscarListaPublica());
      const recebidos = (resp.produtos || []).reverse();
      if (!Array.isArray(resp.produtos)) throw new Error('resposta sem lista');
      salvarCatalogoCache(recebidos);
      aplicarProdutosRecebidos(recebidos);
      avisoOffline_(navigator.onLine === false);
      if (!temCache) abrirProdutoDaURL();
    } catch (e) {
      if (!temCache) {
        document.getElementById('grid').innerHTML = ''; // some o esqueleto
        document.getElementById('contagem').textContent = '';
        const vazio = document.getElementById('vazio');
        vazio.textContent = '';
        const msg = document.createElement('div');
        msg.textContent = 'Não foi possível carregar o catálogo agora. Verifique sua internet e tente de novo.';
        const acoes = document.createElement('div'); acoes.className = 'vazio-acoes';
        const tentar = document.createElement('button');
        tentar.type = 'button'; tentar.className = 'btn-neutro'; tentar.id = 'btn-tentar-de-novo'; tentar.textContent = 'Tentar de novo';
        tentar.addEventListener('click', () => { vazio.style.display = 'none'; carregarCatalogo(); });
        const zap = document.createElement('a');
        zap.className = 'btn-zap'; zap.id = 'vazio-zap'; zap.target = '_blank'; zap.rel = 'noopener';
        zap.href = linkWhatsApp('Olá! Não consegui abrir o catálogo no site. Pode me ajudar a escolher um produto?');
        zap.innerHTML = ic_('whatsapp') + ' Falar com a loja no WhatsApp';
        acoes.appendChild(tentar); acoes.appendChild(zap);
        vazio.appendChild(msg); vazio.appendChild(acoes);
        vazio.style.display = 'block';
      } else {
        // Alguns navegadores/PWAs continuam informando navigator.onLine=true
        // quando a rede do processo caiu. A falha real da atualização é a
        // evidência correta; o catálogo salvo continua disponível.
        avisoOffline_(true);
      }
      // Com cache: mantém o que já está na tela em vez de mostrar erro — o
      // visitante continua vendo o catálogo (um pouco desatualizado) em vez de nada.
    } finally {
      esconderToastCarregando();
    }
  }

  function renderizarChipExtra() {
    const container = document.getElementById('chips-extra');
    container.innerHTML = '';

    const chipNovidade = document.createElement('button');
    chipNovidade.type = 'button';
    chipNovidade.className = 'chip novidade-chip' + (apenasNovidades ? ' selecionado' : '');
    chipNovidade.textContent = 'Apenas novidades';
    chipNovidade.addEventListener('click', () => { apenasNovidades = !apenasNovidades; chipNovidade.classList.toggle('selecionado'); aplicarFiltros(); });
    container.appendChild(chipNovidade);

    const chipFavoritos = document.createElement('button');
    chipFavoritos.type = 'button';
    chipFavoritos.className = 'chip favoritos-chip' + (apenasFavoritos ? ' selecionado' : '');
    chipFavoritos.innerHTML = ic_('coracao') + ' Favoritos';
    chipFavoritos.addEventListener('click', () => { apenasFavoritos = !apenasFavoritos; chipFavoritos.classList.toggle('selecionado'); aplicarFiltros(); });
    container.appendChild(chipFavoritos);
  }

  function renderizarPillsCategoria() {
    const container = document.getElementById('pills-categoria');
    container.innerHTML = '';
    const todas = Array.from(categoriasDisponiveis).sort();
    const principais = todas.slice(0, QTD_PILLS_CATEGORIA);
    const resto = todas.length - principais.length;

    principais.forEach(v => {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'pill-cat' + (filtroCategorias.has(v) ? ' selecionado' : '');
      pill.textContent = v;
      pill.addEventListener('click', () => {
        if (filtroCategorias.has(v)) filtroCategorias.delete(v); else filtroCategorias.add(v);
        renderizarPillsCategoria();
        renderizarChipsFiltro('chips-categoria', categoriasDisponiveis, filtroCategorias, 'resumo-categoria');
        aplicarFiltros();
      });
      container.appendChild(pill);
    });

    if (resto > 0) {
      const maisBtn = document.createElement('button');
      maisBtn.type = 'button';
      maisBtn.className = 'pill-cat pill-mais';
      maisBtn.textContent = '+' + resto + ' Mais';
      maisBtn.addEventListener('click', () => {
        const details = document.getElementById('details-categoria');
        details.open = true;
        details.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      container.appendChild(maisBtn);
    }
  }

  function atualizarResumoFiltro(idResumo, conjunto) {
    const el = document.getElementById(idResumo);
    if (el) el.textContent = conjunto.size ? '(' + Array.from(conjunto).join(', ') + ')' : '(todas)';
  }

  const ORDEM_TAM_ = ['RN', 'PP', 'P', 'M', 'G', 'GG', 'XG', 'XGG', 'EG', 'EGG', 'G1', 'G2', 'G3', 'G4', 'ÚNICO', 'UNICO', 'U'];
  function compararTamanhos_(a, b) {
    const na = parseFloat(String(a).replace(',', '.')), nb = parseFloat(String(b).replace(',', '.'));
    const aNum = !isNaN(na) && /^\d/.test(String(a)), bNum = !isNaN(nb) && /^\d/.test(String(b));
    if (aNum && bNum) return na - nb || String(a).localeCompare(String(b), 'pt-BR');
    if (aNum !== bNum) return aNum ? -1 : 1;
    const ia = ORDEM_TAM_.indexOf(String(a).toUpperCase()), ib = ORDEM_TAM_.indexOf(String(b).toUpperCase());
    if (ia >= 0 && ib >= 0) return ia - ib;
    if (ia >= 0 || ib >= 0) return ia >= 0 ? -1 : 1;
    return String(a).localeCompare(String(b), 'pt-BR');
  }
  function renderizarChipsFiltro(idContainer, valores, conjunto, idResumo) {
    const container = document.getElementById(idContainer);
    container.innerHTML = '';
    Array.from(valores).sort(idContainer === 'chips-tamanho' ? compararTamanhos_ : (a, b) => String(a).localeCompare(String(b), 'pt-BR', { sensitivity: 'base' })).forEach(v => {   // v7.16: A→Z de verdade (acento e maiúscula não mudam a ordem)
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip' + (conjunto.has(v) ? ' selecionado' : '');
      chip.textContent = v;
      chip.dataset.filterValue = v; // identidade estável, independente de contagens/etiquetas visuais
      chip.addEventListener('click', () => {
        if (conjunto.has(v)) conjunto.delete(v); else conjunto.add(v);
        chip.classList.toggle('selecionado');
        if (idResumo) atualizarResumoFiltro(idResumo, conjunto);
        if (idContainer === 'chips-categoria') renderizarPillsCategoria();
        aplicarFiltros();
      });
      container.appendChild(chip);
    });
    if (idResumo) atualizarResumoFiltro(idResumo, conjunto);
  }

  // Debounce: espera 250ms sem digitar antes de refiltrar, em vez de
  // recalcular e re-renderizar a grade a cada tecla (mais leve em celulares).
  const aplicarFiltrosComDebounce = debounce(aplicarFiltros, 250);
  document.getElementById('busca').addEventListener('input', aplicarFiltrosComDebounce);
  document.getElementById('preco-min').addEventListener('input', aplicarFiltrosComDebounce);
  document.getElementById('preco-max').addEventListener('input', aplicarFiltrosComDebounce);
  document.getElementById('btn-limpar').addEventListener('click', () => {
    document.getElementById('busca').value = '';
    document.getElementById('preco-min').value = '';
    document.getElementById('preco-max').value = '';
    filtroCategorias.clear(); filtroGeneros.clear(); filtroCores.clear(); filtroTamanhos.clear(); filtroTecidos.clear(); apenasNovidades = false; apenasFavoritos = false; selecaoFixa = null; soSelecao_ = false;
    renderizarChipExtra();
    renderizarPillsCategoria();
    renderizarChipsFiltro('chips-categoria', categoriasDisponiveis, filtroCategorias, 'resumo-categoria');
    renderizarChipsFiltro('chips-genero', generosDisponiveis, filtroGeneros, 'resumo-genero');
    renderizarChipsFiltro('chips-cor', coresDisponiveis, filtroCores, 'resumo-cor');
    renderizarChipsFiltro('chips-tamanho', tamanhosDisponiveis, filtroTamanhos, 'resumo-tamanho');
    renderizarChipsFiltro('chips-tecido', tecidosDisponiveis, filtroTecidos, 'resumo-tecido');
    aplicarFiltros();
  });

  function aplicarFiltros() {
    atualizarURLComFiltros();
    const busca = document.getElementById('busca').value.trim();
    const termos = termosDaBusca(busca);
    const min = parseFloat(document.getElementById('preco-min').value);
    const max = parseFloat(document.getElementById('preco-max').value);
    const filtrosAtivos = !isNaN(min) || !isNaN(max) || apenasNovidades || apenasFavoritos || filtroCategorias.size > 0 || filtroGeneros.size > 0 || filtroCores.size > 0 || filtroTamanhos.size > 0 || filtroTecidos.size > 0 || !!selecaoFixa || soSelecao_;

    const passaFiltros = (p, sem) => {
      if (selecaoFixa && !naSelecaoFixa_(p)) return false;
      if (soSelecao_ && !estaNaSacola(p.ID)) return false;
      // v7.57.0: o filtro compara o MESMO valor que o cartão mostra como preço principal (à vista, com DESCONTO_AVISTA); o rótulo do filtro diz "à vista".
      const avistaFiltro = Number(p.Preco) * (1 - DESCONTO_AVISTA);
      if (!isNaN(min) && (ehConsulta(p) || avistaFiltro < min)) return false;   // "Consulte valor" não entra em filtro de preço
      if (!isNaN(max) && (ehConsulta(p) || avistaFiltro > max)) return false;
      if (apenasNovidades && !ehNovidade(p)) return false;
      if (apenasFavoritos && !ehFavorito(p.ID)) return false;
      if (sem !== 'cat') if (filtroCategorias.size) { const tags = listaDeTags(p.Categoria); if (!tags.some(t => filtroCategorias.has(t))) return false; }
      if (sem !== 'tam') if (filtroTamanhos.size) { const tt = tagsTamanhoCliente_(p); if (!tt.some(t => filtroTamanhos.has(t))) return false; }
      if (sem !== 'cor') if (filtroCores.size) { const tc = listaDeTags(textoPlano(p.Cores)); if (!tc.some(t => filtroCores.has(t))) return false; }
      if (sem !== 'gen') if (filtroGeneros.size) { const tags = listaDeTags(p.Genero); if (!tags.some(t => filtroGeneros.has(t))) return false; }
      if (sem !== 'tec') if (filtroTecidos.size) { const ts = window.TKTecido ? TKTecido.lista(p) : []; if (!ts.some(t => filtroTecidos.has(t))) return false; }
      return true;
    };
    let porBusca = termos.length ? produtos.filter(p => casaBusca(p, termos)) : produtos;
    // Nada achou? Tenta sinônimos (camisa -> camiseta, blusa…) e avisa que são peças parecidas.
    buscaPorSinonimo_ = '';
    if (termos.length && !porBusca.length) {
      const grupos = termos.map(t => [t].concat(sinonimosMapa_[t] || []));
      if (grupos.some(g => g.length > 1)) {
        const alt = produtos.filter(p => { const ind = indiceDe(p); return grupos.every(g => g.some(t => casaTermo(ind, t))); });
        if (alt.length) { porBusca = alt; buscaPorSinonimo_ = busca; }
      }
    }
    listaFiltradaAtual = agruparFamilias_(ordenarLista_(porBusca.filter(p => passaFiltros(p))));
    // v6.7: opções AO VIVO — cada menu só oferece o que existe (peça ativa) combinado com os OUTROS filtros marcados.
    try {
      const F = { cat: ['chips-categoria', filtroCategorias, p => listaDeTags(p.Categoria), 'details-categoria'], gen: ['chips-genero', filtroGeneros, p => listaDeTags(p.Genero), 'details-genero'], cor: ['chips-cor', filtroCores, p => listaDeTags(textoPlano(p.Cores)), 'details-cor'], tam: ['chips-tamanho', filtroTamanhos, p => tagsTamanhoCliente_(p), 'details-tamanho'], tec: ['chips-tecido', filtroTecidos, p => { const t=window.TKTecido&&TKTecido.ler(p);return t?[t]:[]; }, 'details-tecido'] };
      Object.keys(F).forEach(k => {
        const [idc, conj, tagsDe, idd] = F[k], disp = new Set(), contagens = new Map();
        porBusca.forEach(p => { if (!estaEsgotado(p) && passaFiltros(p, k)) tagsDe(p).forEach(t => { disp.add(t); contagens.set(t,(contagens.get(t)||0)+1); }); });
        const cont = document.getElementById(idc); if (!cont) return;
        let vis = 0;
        Array.from(cont.children).forEach(ch => {
          const valor = ch.dataset.filterValue || ch.textContent.trim();
          const ok = conj.has(valor) || disp.has(valor);
          ch.hidden = !ok;
          if (k === 'tec') ch.textContent = valor + ' · ' + (contagens.get(valor) || 0);
          if (ok) vis++;
        });
        // Nunca ocultar o menu inteiro: a cliente precisa conseguir rever ou remover escolhas.
        const d = document.getElementById(idd); if (d) d.hidden = false;
      });
    } catch (e) {}
    // Busca nunca pode "sumir" por causa de um filtro escondido na gaveta: se com os filtros deu zero, mostra o resultado da loja toda.
    buscaIgnorouFiltros = !!(termos.length && filtrosAtivos && !listaFiltradaAtual.length && porBusca.length);
    if (buscaIgnorouFiltros) listaFiltradaAtual = agruparFamilias_(ordenarLista_(porBusca));
    itensVisiveis = POR_PAGINA;
    renderEtiquetasAtivas_();
    renderizarGrid();
  }

  /** Filtros ativos sempre à vista (mesmo com a gaveta de filtros fechada), cada um removível com um toque. */
  function renderEtiquetasAtivas_() {
    const box = document.getElementById('etiquetas-ativas');
    if (!box) return;
    const itens = [];
    const busca = document.getElementById('busca').value.trim();
    const min = document.getElementById('preco-min').value, max = document.getElementById('preco-max').value;
    if (selecaoFixa) itens.push(['Produtos separados para você', () => { selecaoFixa = null; }]);
    if (apenasNovidades) itens.push(['Novidades', () => { apenasNovidades = false; renderizarChipExtra(); }]);
    if (apenasFavoritos) itens.push(['Favoritos', () => { apenasFavoritos = false; renderizarChipExtra(); }]);
    filtroCategorias.forEach(c => itens.push([c, () => { filtroCategorias.delete(c); }]));
    filtroGeneros.forEach(g => itens.push([g, () => { filtroGeneros.delete(g); }]));
    filtroCores.forEach(g => itens.push([g, () => { filtroCores.delete(g); }]));
    filtroTamanhos.forEach(g => itens.push(['Tam. ' + g, () => { filtroTamanhos.delete(g); }]));
    filtroTecidos.forEach(t => itens.push(['Tecido: ' + t, () => { filtroTecidos.delete(t); }]));
    if (min !== '' || max !== '') {
      const rot = min !== '' && max !== '' ? 'R$ ' + min + ' a ' + max : (min !== '' ? 'a partir de R$ ' + min : 'até R$ ' + max);
      itens.push(['Preço à vista: ' + rot, () => { document.getElementById('preco-min').value = ''; document.getElementById('preco-max').value = ''; }]);
    }
    box.textContent = '';
    box.hidden = !itens.length;
    if (!itens.length) return;
    itens.forEach(([rotulo, remover]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'etiqueta-ativa';
      b.setAttribute('aria-label', 'Tirar o filtro ' + rotulo);
      const t = document.createElement('span'); t.textContent = rotulo;
      const x = document.createElement('span'); x.className = 'x'; x.setAttribute('aria-hidden', 'true'); x.textContent = '✕';
      b.append(t, x);
      b.addEventListener('click', () => {
        remover();
        renderizarPillsCategoria();
        renderizarChipsFiltro('chips-categoria', categoriasDisponiveis, filtroCategorias, 'resumo-categoria');
        renderizarChipsFiltro('chips-genero', generosDisponiveis, filtroGeneros, 'resumo-genero');
    renderizarChipsFiltro('chips-cor', coresDisponiveis, filtroCores, 'resumo-cor');
    renderizarChipsFiltro('chips-tamanho', tamanhosDisponiveis, filtroTamanhos, 'resumo-tamanho');
    renderizarChipsFiltro('chips-tecido', tecidosDisponiveis, filtroTecidos, 'resumo-tecido');
        aplicarFiltros();
      });
      box.appendChild(b);
    });
    const l = document.createElement('button');
    l.type = 'button'; l.className = 'btn-limpar'; l.textContent = 'Limpar tudo';
    l.addEventListener('click', () => document.getElementById('btn-limpar').click());
    box.appendChild(l);
  }

  window.addEventListener('tk:tecidos-atualizados', () => {
    const resolvidos = new Set();
    filtroTecidos.forEach(t => resolvidos.add(window.TKTecido && typeof TKTecido.resolver === 'function' ? TKTecido.resolver(t) : t));
    filtroTecidos = resolvidos;
    indiceBusca.clear();
    aplicarProdutosRecebidos(produtos);
  });

  /* ---- busca tolerante: sem acento, vários termos, nome + categoria + gênero + cor + descrição, e 1 letra errada ---- */
  let buscaIgnorouFiltros = false;
  let buscaPorSinonimo_ = '';
  let sinonimosMapa_ = montarSinonimos(SINONIMOS_PADRAO);
  function ordenarLista_(lista) {
    const o = document.getElementById('ordem').value;
    // "Consulte valor" vai sempre para o fim, nos dois sentidos
    const cmpPreco_ = (a, b, dir) => { const ca = ehConsulta(a), cb = ehConsulta(b); if (ca || cb) return ca === cb ? 0 : (ca ? 1 : -1); return dir * (Number(a.Preco) - Number(b.Preco)); };
    if (o === 'menor') return lista.slice().sort((a, b) => cmpPreco_(a, b, 1));
    if (o === 'maior') return lista.slice().sort((a, b) => cmpPreco_(a, b, -1));
    if (o === 'az') return lista.slice().sort((a, b) => String(a.Nome).localeCompare(String(b.Nome), 'pt-BR'));
    // "mais recentes": a ordem que o servidor mandou; v7.49.0: peça com FOTO NOVA sobe para o começo (sem o mapa, fica igual)
    return window.TKFotosNovas ? window.TKFotosNovas.ordenar(lista) : lista;
  }
  document.getElementById('ordem').addEventListener('change', () => aplicarFiltros());

  /* v7.44.0: família de produtos — cada peça (estampa ou tamanho) continua um card, mas as da mesma família ficam juntas, na ordem da família,
   * na posição do primeiro membro que aparece. Filtro/busca valem por produto. Sem a lista de famílias (erro, lentidão
   * acima de 2,5 s, offline) a vitrine fica exatamente como antes. A lista vem do Worker (pública, pequena) com cache curto. */
  const FAM_CHAVE_ = 'tk_familias_v1', FAM_VALIDADE_ = 10 * 60 * 1000;
  let familiaDe_ = new Map();          // ID do produto → { familia, ordem, rotulo }
  let membrosFamilia_ = new Map();     // id da família → [{ produto, rotulo, ordem }]
  function usarFamilias_(lista) {
    const de = new Map(), mem = new Map();
    (Array.isArray(lista) ? lista : []).forEach(f => {
      if (!f || !f.id || !Array.isArray(f.membros) || f.membros.length < 2) return;
      const ms = f.membros.filter(m => m && m.produto != null).map(m => ({ produto: String(m.produto), rotulo: String(m.rotulo || ''), ordem: Number(m.ordem) || 0 })).sort((a, b) => a.ordem - b.ordem);
      mem.set(String(f.id), ms); ms.forEach(m => de.set(m.produto, { familia: String(f.id), ordem: m.ordem, rotulo: m.rotulo }));
    });
    const mudou = JSON.stringify([...mem]) !== JSON.stringify([...membrosFamilia_]);
    familiaDe_ = de; membrosFamilia_ = mem;
    return mudou;
  }
  /** Junta os membros de cada família que passaram no filtro na posição do primeiro deles, na ordem da família. */
  function agruparFamilias_(lista) {
    if (!familiaDe_.size || !lista || lista.length < 2) return lista;
    const porFam = new Map();
    lista.forEach(p => { const f = familiaDe_.get(String(p.ID)); if (f) { const l = porFam.get(f.familia) || []; l.push(p); porFam.set(f.familia, l); } });
    if (!porFam.size) return lista;
    const feitas = new Set(), out = [];
    lista.forEach(p => {
      const f = familiaDe_.get(String(p.ID));
      if (!f) { out.push(p); return; }
      if (feitas.has(f.familia)) return;
      feitas.add(f.familia);
      porFam.get(f.familia).slice().sort((a, b) => familiaDe_.get(String(a.ID)).ordem - familiaDe_.get(String(b.ID)).ordem).forEach(x => out.push(x));
    });
    return out;
  }
  window.tkAgruparFamilias = agruparFamilias_;
  function irmaosDe_(id) {
    const f = familiaDe_.get(String(id)); if (!f) return [];
    return (membrosFamilia_.get(f.familia) || []).map(m => ({ m, p: produtos.find(x => String(x.ID) === m.produto) })).filter(x => x.p);
  }
  (function carregarFamilias_() {
    let cache = null;
    try { cache = JSON.parse(localStorage.getItem(FAM_CHAVE_) || 'null'); } catch (e) { cache = null; }
    if (cache && Array.isArray(cache.familias) && Date.now() - (Number(cache.em) || 0) < FAM_VALIDADE_) usarFamilias_(cache.familias);   // pinta já agrupado
    if (typeof INSTAGRAM_URL === 'undefined' || typeof fetch !== 'function') return;
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const limite = setTimeout(() => { try { ctl && ctl.abort(); } catch (e) {} }, 2500);
    fetch(INSTAGRAM_URL + '/familias', ctl ? { signal: ctl.signal } : undefined).then(r => r.ok ? r.json() : null).then(j => {
      clearTimeout(limite);
      if (!j || !j.ok || !Array.isArray(j.familias)) return;
      try { localStorage.setItem(FAM_CHAVE_, JSON.stringify({ em: Date.now(), familias: j.familias })); } catch (e) {}
      if (!usarFamilias_(j.familias) || !produtos.length) return;
      // Já pintou sem famílias: só reorganiza agora se a pessoa ainda está no topo e nada está aberto (sem pulo de tela);
      // senão, o agrupamento entra na próxima vez que a grade for desenhada (filtro, busca, ordem ou lista nova).
      const aberto = document.querySelector('#overlay.aberto') || (window.TKCamadas && TKCamadas.total && TKCamadas.total() > 0);
      if ((window.scrollY || 0) < 120 && !aberto) { listaFiltradaAtual = agruparFamilias_(listaFiltradaAtual); renderizarGrid(); }
    }).catch(() => { clearTimeout(limite); });
  })();
  /* v7.49.0: foto nova sobe na ordem "mais recentes". Mesmo cuidado das famílias: cache local pinta na hora; o Worker tem 2,5 s;
   * sem resposta, a vitrine fica como antes. Chegando depois, só reorganiza se a pessoa está no topo e nada está aberto. */
  if (window.TKFotosNovas) window.TKFotosNovas.carregar(() => {
    if (!produtos.length) return;
    const o = document.getElementById('ordem'); if (o && o.value && o.value !== 'recentes') return;
    const aberto = document.querySelector('#overlay.aberto') || (window.TKCamadas && TKCamadas.total && TKCamadas.total() > 0);
    if ((window.scrollY || 0) < 120 && !aberto) aplicarFiltros();
  });
  const semAcentoBusca = (v) => String(v == null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const indiceBusca = new Map(); // ID -> { texto, palavras } (não grava nada no produto)
  function indiceDe(p) {
    let i = indiceBusca.get(p.ID);
    if (!i) {
      const texto = semAcentoBusca([p.Nome, p.Codigo, p.Categoria, p.Genero, p.Cores, p.Descricao,window.TKTecido&&TKTecido.ler(p)].join(' '));
      i = { texto, palavras: texto.split(/[^a-z0-9]+/).filter(Boolean) };
      indiceBusca.set(p.ID, i);
    }
    return i;
  }
  function termosDaBusca(txt) { return semAcentoBusca(txt).split(/\s+/).filter(Boolean); }
  function umaLetraDeDiferenca(a, b) {            // distância de edição <= 1 (troca, falta ou sobra de 1 letra)
    if (a === b) return true;
    const la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    let i = 0, j = 0, erros = 0;
    while (i < la && j < lb) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++erros > 1) return false;
      if (la > lb) i++; else if (lb > la) j++; else { i++; j++; }
    }
    return erros + (la - i) + (lb - j) <= 1;
  }
  function casaTermo(ind, t) {
    if (t.length <= 2) return ind.palavras.some(w => w.startsWith(t));
    if (ind.texto.includes(t)) return true;
    if (t.length < 4) return false;
    return ind.palavras.some(w => umaLetraDeDiferenca(t, w) || (w.length > t.length && umaLetraDeDiferenca(t, w.slice(0, t.length))));
  }
  function casaBusca(p, termos) { const ind = indiceDe(p); return termos.every(t => casaTermo(ind, t)); }

  document.getElementById('btn-carregar-mais').addEventListener('click', () => {
    itensVisiveis += POR_PAGINA;
    renderizarGrid();
  });

  /** Rolagem infinita: o botão fica de reserva; chegando perto dele (1500 px antes) já carrega mais 24. */
  let obsMais_ = null;
  function vigiarMais_() {
    const b = document.getElementById('btn-carregar-mais');
    if (!b || !('IntersectionObserver' in window)) return;
    if (!obsMais_) {
      obsMais_ = new IntersectionObserver((es) => {
        if (es.some(e => e.isIntersecting) && listaFiltradaAtual.length > itensVisiveis) { itensVisiveis += POR_PAGINA; renderizarGrid(); }
      }, { rootMargin: '1500px 0px' });
    }
    obsMais_.unobserve(b);
    if (b.style.display !== 'none') obsMais_.observe(b);
  }

  /** Faixa flutuante: aparece sempre que há filtro/busca/seleção ativa, com contagem e botão claro de limpar. */
  function atualizarBarraFiltros_() {
    const bar = document.getElementById('barra-filtros-flut');
    if (!bar) return;
    const bf = document.getElementById('badge-filtros');
    const nFiltros = document.querySelectorAll('#filtros-extras .chip.selecionado').length + (document.getElementById('preco-min').value ? 1 : 0) + (document.getElementById('preco-max').value ? 1 : 0);
    const q = document.getElementById('busca').value.trim();
    const ativo = nFiltros > 0 || !!q || !!selecaoFixa || apenasFavoritos || apenasNovidades;
    const nSac = getSacola().length, share = document.getElementById('linha-share-busca'); if (share) share.hidden = !(ativo || nSac > 0);
    const bsb = document.getElementById('btn-share-busca'); if (bsb) bsb.textContent = ativo ? 'Compartilhar filtro' : 'Compartilhar seleção (' + nSac + ')';
    const bls = document.getElementById('btn-limpar-sel'); if (bls) bls.hidden = nSac === 0;
    const blf = document.getElementById('btn-limpar-filtros-topo'); if (blf) blf.hidden = !ativo;
    const ams = document.getElementById('aviso-minha-sel');
    if (soSelecao_ && nSac === 0) { soSelecao_ = false; setTimeout(aplicarFiltros, 0); }
    else if (soSelecao_ && nSac !== ultimoNSac_ && ultimoNSac_ !== -1) { ultimoNSac_ = nSac; setTimeout(aplicarFiltros, 0); }
    ultimoNSac_ = nSac;
    if (ams) { ams.hidden = !soSelecao_; const at = document.getElementById('aviso-minha-sel-txt'); if (at) at.textContent = 'Mostrando só a sua seleção: ' + nSac + (nSac === 1 ? ' produto.' : ' produtos.'); }
    {
      const jaTem = new Set(getSacola().map(String)), lf = listaFiltradaAtual || [];
      const faltam = lf.filter(p => !estaEsgotado(p) && !jaTem.has(String(p.ID))).length;
      const nReal = filtroCategorias.size + filtroGeneros.size + filtroCores.size + filtroTamanhos.size + filtroTecidos.size + (document.getElementById('preco-min').value ? 1 : 0) + (document.getElementById('preco-max').value ? 1 : 0);
      const mostrar = (nReal > 0 || nFiltros > 0 || !!q || apenasNovidades) && lf.length > 0 && !selecaoFixa;
      document.querySelectorAll('.btn-add-resultados').forEach(bt => {
        bt.hidden = !mostrar; bt.disabled = faltam === 0;
        const tx_ = bt.querySelector('.txt'); if (tx_) tx_.textContent = faltam === 0 ? 'Todos já estão na seleção' : 'Adicionar estes ' + faltam + ' à seleção';
      });
      const fv = document.getElementById('fx-ver'); if (fv) fv.textContent = lf.length === 0 ? 'Nenhum produto — ajuste os filtros' : 'Ver ' + lf.length + (lf.length === 1 ? ' produto' : ' produtos');
      const fc = document.getElementById('fx-cont'); if (fc) fc.textContent = lf.length + (lf.length === 1 ? ' produto' : ' produtos');
    }
    const blm = document.getElementById('btn-lote-menu'); if (blm) { blm.hidden = !(equipe_.pode && nSac > 0); if (blm.hidden) { const lm = document.getElementById('lote-menu'); if (lm) lm.hidden = true; } }
    if (!ativo) { bar.hidden = true; modoLink_ = false; return; }
    bar.classList.toggle('so-botao', modoLink_);
    if (modoLink_) { document.getElementById('barra-filtros-txt').textContent = ''; document.getElementById('barra-filtros-limpar').textContent = 'Ver os outros produtos do site'; bar.hidden = false; return; }
    const n = listaFiltradaAtual.length;
    let t = selecaoFixa ? 'Seleção' : (n + (n === 1 ? ' produto' : ' produtos'));
    if (!selecaoFixa && nFiltros) t += ' · ' + nFiltros + (nFiltros === 1 ? ' filtro' : ' filtros');
    if (selecaoFixa) t = 'Seleção · ' + n + (n === 1 ? ' produto' : ' produtos');
    document.getElementById('barra-filtros-txt').textContent = t;
    document.getElementById('barra-filtros-limpar').textContent = selecaoFixa ? 'Sair da seleção compartilhada' : 'Limpar filtros';
    bar.hidden = false;
  }
  /** Sai dos filtros do link (ou limpa os filtros comuns) e mostra o site inteiro; sacola e favoritos da pessoa ficam como estão. */
  document.getElementById('btn-share-busca').addEventListener('click', () => { const bf = document.getElementById('badge-filtros'), q = document.getElementById('busca').value.trim(); const filtrando = (bf && !bf.hidden && (parseInt(bf.textContent, 10) || 0) > 0) || q || selecaoFixa || apenasFavoritos || apenasNovidades; if (!filtrando && getSacola().length) abrirSelecao(true); else document.getElementById('btn-share-filtros').click(); });
  document.getElementById('btn-limpar-filtros-topo').addEventListener('click', () => { document.getElementById('btn-limpar').click(); atualizarBarraFiltros_(); });
  document.getElementById('btn-limpar-sel').addEventListener('click', () => { if (getSacola().length) { limparSacola(); atualizarSacolaHeader_(); if (window.tkSincronizarCards) window.tkSincronizarCards(); } atualizarBarraFiltros_(); });
  document.getElementById('btn-lote-menu').addEventListener('click', (e) => {
    const m = document.getElementById('lote-menu');
    m.hidden = !m.hidden;
    e.currentTarget.setAttribute('aria-expanded', String(!m.hidden));
    if (!m.hidden) {
      const r = m.getBoundingClientRect();
      const nav = document.querySelector('.tk-nav');
      const n = nav && nav.getBoundingClientRect();
      const header = document.querySelector('body > header');
      const h = header && header.getBoundingClientRect();
      const viewport = window.visualViewport;
      const bottom = Math.min(innerHeight, viewport ? viewport.offsetTop + viewport.height : innerHeight, n && n.height ? n.top : innerHeight) - 8;
      if (r.bottom > bottom || r.top < (h ? h.bottom : 0)) m.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  });
  document.getElementById('lote-menu').addEventListener('click', (e) => { const b = e.target.closest('[data-lote]'); if (!b) return; if (b.dataset.lote === 'btn-bulk-juntar') { document.getElementById('lote-menu').hidden = true; abrirJuntarCatalogo_(); return; }
    // v4.10 (FE-06): as ações em lote exigem a MESMA sessão compartilhada; sem sessão, abre o login AQUI.
    // 8.11.0 (AUD-0006): o endereço leva só a seleção e a ação. A sessão NUNCA vai na URL: o Admin é o mesmo
    // site e lê a sessão já guardada no aparelho.
    const s = getSessao();
    if (!s || !s.sessao) { avisoEquipe_('Entre na sua conta para usar a edição em lote.'); const bc = document.getElementById('btn-conta-header'); if (bc) bc.click(); return; }
    if (b.dataset.lote === 'btn-bulk-pedir-fotos') {
      if (!equipe_.pode) return;
      if (!window.TKPedirFotos) return avisoEquipe_('O pedido de fotos ainda está carregando. Tente de novo.');
      document.getElementById('lote-menu').hidden = true;
      document.getElementById('btn-lote-menu').setAttribute('aria-expanded', 'false');
      const ids = new Set(getSacola().map(String));
      TKPedirFotos.abrir(produtos.filter(p => ids.has(String(p.ID))), 'catalogo');
      return;
    }
    document.getElementById('lote-menu').hidden = true;
    const alvoLote = new URL('admin.html', location.href);
    alvoLote.searchParams.set('lote', getSacola().map(String).join(','));
    alvoLote.searchParams.set('acao', b.dataset.lote);
    location.assign(alvoLote.pathname + alvoLote.search);
  });
  function verTodoSite_() {
    modoLink_ = false;
    if (selecaoFixa) { selecaoFixa = null; }
    document.getElementById('btn-limpar').click();
    aplicarFiltros();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  document.getElementById('barra-filtros-limpar').addEventListener('click', () => {
    verTodoSite_();
  });

  function mostrarVazio_(mensagem) {
    const vazio = document.getElementById('vazio');
    const q = document.getElementById('busca').value.trim();
    vazio.textContent = '';
    const msg = document.createElement('div'); msg.textContent = mensagem; vazio.appendChild(msg);
    const acoes = document.createElement('div'); acoes.className = 'vazio-acoes';
    const zap = document.createElement('a');
    zap.className = 'btn-zap'; zap.target = '_blank'; zap.rel = 'noopener'; zap.id = 'vazio-zap';
    zap.href = linkWhatsApp(q ? 'Olá! Procuro: ' + q + '. Vocês têm?' : 'Olá! Vim pelo catálogo e quero ajuda para escolher.');
    zap.textContent = q ? 'Perguntar no WhatsApp se tem “' + q + '”' : 'Falar com a loja no WhatsApp';
    acoes.appendChild(zap);
    const limpar = document.createElement('button');
    limpar.type = 'button'; limpar.className = 'btn-neutro'; limpar.id = 'vazio-limpar'; limpar.textContent = 'Limpar busca e filtros';
    limpar.addEventListener('click', () => document.getElementById('btn-limpar').click());
    acoes.appendChild(limpar);
    vazio.appendChild(acoes);
    vazio.style.display = 'block';
  }

  /** Faixa "peças separadas para você" (link ?sel=…): diz quantas são e avisa se alguma já saiu da loja. */
  function atualizarAvisoSelecao_() {
    const box = document.getElementById('aviso-selecao');
    if (!box) return;
    if (!selecaoFixa) { box.hidden = true; return; }
    const total = selecaoFixa.length;
    const achadas = produtos.length ? produtos.filter(naSelecaoFixa_).length : total;
    let t = 'Produtos separados para você: ' + achadas + (achadas === 1 ? ' produto' : ' produtos') + '.';
    if (produtos.length && achadas < total) t += ' ' + (total - achadas) + (total - achadas === 1 ? ' produto desta seleção não está mais disponível.' : ' produtos desta seleção não estão mais disponíveis.');
    document.getElementById('aviso-selecao-txt').textContent = t;
    box.hidden = false;
  }
  document.getElementById('aviso-selecao-todas').addEventListener('click', () => {
    modoLink_ = false; selecaoFixa = null; aplicarFiltros();
    const m = document.querySelector('main'); if (m && m.scrollIntoView) m.scrollIntoView({ behavior: 'smooth' });
  });

  function renderizarGrid() {
    const grid = document.getElementById('grid');
    const vazio = document.getElementById('vazio');
    const contagem = document.getElementById('contagem');
    const btnMais = document.getElementById('btn-carregar-mais');
    const lista = listaFiltradaAtual;
    const qtd = lista.length + (lista.length === 1 ? ' produto' : ' produtos');

    atualizarAvisoSelecao_();
    contagem.textContent = buscaIgnorouFiltros
      ? 'Nada com esses filtros — mostrando ' + qtd + ' de toda a loja'
      : (selecaoFixa && !buscaPorSinonimo_)
        ? lista.length + (lista.length === 1 ? ' produto da seleção' : ' produtos da seleção')
      : buscaPorSinonimo_
        ? 'Nada com “' + buscaPorSinonimo_ + '” — mostrando ' + qtd + ' parecida' + (lista.length === 1 ? '' : 's')
        : lista.length + (lista.length === 1 ? ' produto disponível' : ' produtos encontrados');
    if (!lista.length) {
      grid.innerHTML = ''; btnMais.style.display = 'none'; atualizarBarraFiltros_();
      const q = document.getElementById('busca').value.trim();
      mostrarVazio_(q
        ? 'Não achamos "' + q + '". Tente outra palavra (ex.: vestido, blusa, calça) ou o código do produto.'
        : 'Nenhum produto encontrado para estes filtros.');
      return;
    }
    vazio.style.display = 'none';

    const visiveis = lista.slice(0, itensVisiveis);
    // Ver mais acrescenta ao fim: os cartões que já estão na tela não são recriados (não pisca, não perde a rolagem).
    const atuais = Array.from(grid.children);
    const mesmoInicio = atuais.length > 0 && atuais.length <= visiveis.length
      && atuais.every((el, i) => el.dataset && el.dataset.id === String(visiveis[i].ID));
    const htmlDe_ = (ini) => visiveis.slice(ini).map((p, k) => cartaoCatalogo_(p, ini + k)).join('');
    let novosCartoes;
    if (mesmoInicio && atuais.length === visiveis.length) {
      novosCartoes = [];
    } else if (mesmoInicio) {
      grid.insertAdjacentHTML('beforeend', htmlDe_(atuais.length));
      novosCartoes = Array.from(grid.children).slice(atuais.length);
    } else {
      grid.innerHTML = htmlDe_(0);
      novosCartoes = Array.from(grid.children);
    }
    btnMais.style.display = lista.length > itensVisiveis ? 'block' : 'none';
    vigiarMais_(); atualizarBarraFiltros_();
    ligarCartoes_(novosCartoes);
  }

  function cartaoCatalogo_(p, pos) {
      const avista = Number(p.Preco) * (1 - DESCONTO_AVISTA);
      const esgotado = estaEsgotado(p);
      const disp = nivelDisponibilidade(p);
      const favoritado = ehFavorito(p.ID);
      const naSacola = estaNaSacola(p.ID);
      const nFotos = window.TKPadrao ? TKPadrao.contarFotos(p) : 1 + String(p.Fotos_Galeria || '').split(',').map(x => x.trim()).filter(Boolean).length;   // v7.57.0: mesma contagem da Gestão
      const temVideo = !!idVideoSeguro(p.Video_URL);
      const ultimas = estoqueInformado(p) && !esgotado && Number(p.Estoque) <= 2;
      return `
        <div class="card" data-id="${escaparHtml(p.ID)}">
          <div class="img-wrap">
            <img ${atribSrc(fotoMini(p.Foto_URL, larguraMini()))} ${atribSrcSet(p.Foto_URL)}alt="${escaparHtml(p.Nome)}" ${pos === 0 ? 'fetchpriority="high" decoding="async"' : (pos < 4 ? 'decoding="async"' : 'loading="lazy" decoding="async"')}>
            ${esgotado ? '<span class="selo-card esgotado">ESGOTADO</span>' : (ehNovidade(p) ? '<span class="selo-card novidade">NOVIDADE</span>' : '')}
            ${equipe_.pode ? `<button type="button" class="x-equipe" data-x-prod="${escaparHtml(p.ID)}" title="Arquivar este produto (equipe)" aria-label="Arquivar o produto: ${escaparHtml(p.Nome)}">✕</button>` : ''}
            <button type="button" class="btn-favorito-card" data-fav-id="${escaparHtml(p.ID)}" title="Favoritar" aria-label="${favoritado ? 'Remover dos favoritos' : 'Favoritar'}: ${escaparHtml(p.Nome)}" aria-pressed="${favoritado}">${coracao_(favoritado)}</button>
            ${nFotos > 1 || temVideo ? `<span class="mini-selos" aria-hidden="true">${nFotos > 1 ? `<span class="mini-selo">${ic_('camera', '📷')} ${nFotos}</span>` : ''}${temVideo ? '<span class="mini-selo">' + ic_('play', '▶') + ' vídeo</span>' : ''}</span>` : ''}
            ${ultimas ? '<span class="selo-ultimas" aria-hidden="true">' + (Number(p.Estoque) === 1 ? 'Última!' : 'Últimas ' + Number(p.Estoque)) + '</span>' : ''}
          </div>
          <div class="card-info">
            <div class="codigo-tecido">${p.Codigo ? `<div class="codigo">${escaparHtml(p.Codigo)}</div>` : ''}${TKTecido.ler(p) ? `<span class="tecido-card" title="Tecido">${escaparHtml(TKTecido.ler(p))}</span>` : ''}</div>
            <div class="nome"><button type="button" class="abrir-peca" aria-label="Ver detalhes: ${escaparHtml(p.Nome)}">${escaparHtml(p.Nome)}</button></div>
            <div class="preco">${ehConsulta(p) ? '<strong class="consulta">' + TEXTO_CONSULTA + '</strong>' : '<span class="avista-n">' + formatarReal(avista) + '</span> <span class="avista-rot">à vista</span> <span class="cheio">Normal ' + formatarReal(p.Preco) + '</span>'}</div>
            <div class="tags">${escaparHtml(p.Categoria)}</div>
            ${disp && !esgotado ? `<div class="disponibilidade ${disp.classe}">${disp.texto}</div>` : ''}
            ${esgotado ? '' : `<div class="acoes-card">
              <button type="button" class="ac-sacola" data-sac-id="${escaparHtml(p.ID)}" aria-pressed="${naSacola}" aria-label="${escaparHtml(rotuloSacola_(p.Nome, naSacola))}">${conteudoSacola_(naSacola)}</button>
              <button type="button" class="ac-pedir" data-pedir-id="${escaparHtml(p.ID)}" aria-label="${escaparHtml(p.Nome)}: consultar no WhatsApp">${ic_('whatsapp', '💬')} Consultar</button>
            </div>`}
          </div>
        </div>
      `;
  }

  function ligarCartoes_(cartoes) {
    cartoes.forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('.btn-favorito-card, .acoes-card, .x-equipe')) return;
        abrirDetalhe(el.dataset.id);
      });
      el.querySelectorAll('.x-equipe').forEach(b => b.addEventListener('click', (e) => {
        e.stopPropagation(); arquivarProdutoX_(b.dataset.xProd);
      }));
      el.querySelectorAll('.btn-favorito-card').forEach(btn => btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.favId;
        const agoraFavorito = toggleFavorito(id);
        btn.innerHTML = coracao_(agoraFavorito);
        btn.setAttribute('aria-pressed', String(agoraFavorito));
        btn.setAttribute('aria-label', (agoraFavorito ? 'Remover dos favoritos' : 'Favoritar') + ': ' + (btn.closest('.card').querySelector('.abrir-peca') || {}).textContent);
        atualizarBadges();
        if (apenasFavoritos) aplicarFiltros();
      }));
      el.querySelectorAll('.ac-sacola').forEach(btn => btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const p = produtos.find(x => String(x.ID) === String(btn.dataset.sacId));
        if (p) alternarSacola_(p);
      }));
      el.querySelectorAll('.ac-pedir').forEach(btn => btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const p = produtos.find(x => String(x.ID) === String(btn.dataset.pedirId));
        if (p) abrirWhatsApp(p);
      }));
    });
  }

  function atualizarBadges() {
    const qtdFav = (produtos && produtos.length ? getFavoritos().filter(id => produtos.some(p => String(p.ID) === String(id))) : getFavoritos()).length;
    const badgeFav = document.getElementById('badge-favoritos');
    badgeFav.textContent = qtdFav;
    badgeFav.style.display = qtdFav > 0 ? 'flex' : 'none';

    const qtdSacola = getSacola().length; try { atualizarBarraFiltros_(); } catch (e) {}
    const badgeSacola = document.getElementById('badge-sacola');
    badgeSacola.textContent = qtdSacola;
    badgeSacola.style.display = qtdSacola > 0 ? 'flex' : 'none';
    const barra = document.getElementById('barra-minha-selecao');
    if (barra) {
      const texto = document.getElementById('barra-minha-selecao-qtd');
      barra.hidden = qtdSacola === 0;
      let antiga = false; try { const t = parseInt(localStorage.getItem('tk_sel_ativ_v1') || '0', 10); antiga = !!t && (Date.now() - t) > 2 * 60 * 60 * 1000; } catch (e) {}
      if (texto) texto.textContent = qtdSacola === 0 ? 'Minha seleção' : (antiga ? 'Sua seleção de antes: ' : '') + qtdSacola + (qtdSacola === 1 ? ' produto' : ' produtos');
      document.body.classList.toggle('tem-selecao', qtdSacola > 0);
    }
  }

  const barraAbrir = document.getElementById('barra-minha-selecao-abrir');
  if (barraAbrir) barraAbrir.addEventListener('click', () => {
    if (!getSacola().length) return;
    soSelecao_ = true; modoLink_ = false; aplicarFiltros();
    const m = document.getElementById('aviso-minha-sel'); if (m && m.scrollIntoView) m.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  const amEnviar = document.getElementById('amsel-enviar'); if (amEnviar) amEnviar.addEventListener('click', () => { if (typeof abrirSacola === 'function') abrirSacola(); });
  // "Ver tudo": sai da visão da seleção e limpa os filtros, mas MANTÉM a seleção.
  const amTudo = document.getElementById('amsel-tudo'); if (amTudo) amTudo.addEventListener('click', () => { document.getElementById('btn-limpar').click(); });
  const barraShare = document.getElementById('bms-compartilhar');
  if (barraShare) barraShare.addEventListener('click', () => { if (typeof abrirSelecao === 'function') abrirSelecao(true); });
  // Limpar com UM toque e "Desfazer" por 8 s (no lugar de pedir confirmação).
  let desfazerT_ = null, ultimaSel_ = null;
  const barraLimpar = document.getElementById('bms-limpar');
  function esconderDesfazer_() { const t = document.getElementById('toast-desfazer'); if (t) t.hidden = true; clearTimeout(desfazerT_); ultimaSel_ = null; }
  if (barraLimpar) barraLimpar.addEventListener('click', () => {
    const ids = getSacola().slice(); if (!ids.length) return;
    const fotos = (() => { try { return JSON.parse(localStorage.getItem('tenkiter_sacola_foto_v1') || '{}'); } catch (e) { return {}; } })();
    ultimaSel_ = { ids: ids, fotos: fotos };
    limparSacola(); atualizarSacolaHeader_(); if (window.tkSincronizarCards) window.tkSincronizarCards(); atualizarBarraFiltros_();
    const t = document.getElementById('toast-desfazer'), tx = document.getElementById('toast-desfazer-txt');
    if (tx) tx.textContent = 'Seleção limpa (' + ids.length + (ids.length === 1 ? ' produto).' : ' produtos).'); if (t) t.hidden = false;
    clearTimeout(desfazerT_); desfazerT_ = setTimeout(esconderDesfazer_, 8000);
  });
  const desfazerBtn = document.getElementById('toast-desfazer-btn');
  if (desfazerBtn) desfazerBtn.addEventListener('click', () => {
    if (ultimaSel_ && ultimaSel_.adicionados) { ultimaSel_.adicionados.forEach(id => removerDaSacola(id)); }
    else if (ultimaSel_) { ultimaSel_.ids.forEach(id => adicionarNaSacola(id, (ultimaSel_.fotos && ultimaSel_.fotos[id]) || 1)); }
    esconderDesfazer_(); atualizarSacolaHeader_(); if (window.tkSincronizarCards) window.tkSincronizarCards(); atualizarBarraFiltros_();
  });

  // v6.4: "➕ Adicionar estes N à seleção" (embaixo dos filtros): tudo que a busca/filtro mostra entra na seleção, somando ao que já estava.
  document.querySelectorAll('.btn-add-resultados').forEach(btnAddRes => btnAddRes.addEventListener('click', () => {
    const jaTem = new Set(getSacola().map(String));
    const novos = (listaFiltradaAtual || []).filter(p => !estaEsgotado(p) && !jaTem.has(String(p.ID))).map(p => String(p.ID));
    if (!novos.length) return;
    novos.forEach(id => adicionarNaSacola(id, 1));
    ultimaSel_ = { ids: getSacola().slice(), adicionados: novos };
    atualizarSacolaHeader_(); if (window.tkSincronizarCards) window.tkSincronizarCards(); atualizarBarraFiltros_();
    const t = document.getElementById('toast-desfazer'), tx = document.getElementById('toast-desfazer-txt');
    if (tx) tx.textContent = novos.length + (novos.length === 1 ? ' produto entrou' : ' produtos entraram') + ' na seleção (agora ' + getSacola().length + ').'; if (t) t.hidden = false;
    clearTimeout(desfazerT_); desfazerT_ = setTimeout(esconderDesfazer_, 8000);
  }));

  /** Põe ou tira a peça da sacola (cartão e folha usam a mesma função). Devolve true se agora está na sacola. */
  function alternarSacola_(p, foto) {
    let agora;
    if (estaNaSacola(p.ID)) { removerDaSacola(p.ID); agora = false; }
    else { adicionarNaSacola(p.ID, foto); agora = true; if (window.TKMeta) TKMeta.evento('AddToCart', dadosPixel_(p), novoEventId_('ac', p.ID)); }
    atualizarBadges(); sincronizarBotoesCard_(p.ID);
    return agora;
  }
  /** Mantém o ❤️ e o botão Sacola do cartão iguais ao estado real (a pessoa pode ter mudado dentro da folha). */
  /** Chamada pela janela da seleção (pedido.js) depois de esvaziar/remover: refaz os botões “Na seleção” de todos os cartões. */
  /** v3.10 — nome acessível x texto visível do botão da sacola.
   *  O ícone fica FORA do nome acessível (span aria-hidden) e o nome acessível SEMPRE contém o texto
   *  visível. Antes o nome fixo era "minha seleção" num botão que mostrava "Selecionar": o leitor de
   *  tela dizia uma coisa e o botão mostrava outra (achado "label-content-name-mismatch" da auditoria). */
  function conteudoSacola_(na) { return na ? ic_('certo', '<span aria-hidden="true">✓</span>') + ' Na seleção' : ic_('mais', '<span aria-hidden="true">🛍️</span>') + ' Selecionar'; }
  function rotuloSacola_(nome, na) { const estado = na ? 'na seleção' : 'selecionar'; return nome ? (nome + ': ' + estado) : estado; }
  function pintarBotaoSacola_(btn, nome, na) {
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(!!na));
    btn.setAttribute('aria-label', rotuloSacola_(nome, na));
    btn.innerHTML = conteudoSacola_(!!na);
  }

  window.tkSincronizarCards = function () {
    document.querySelectorAll('.card[data-id]').forEach((card) => {
      const id = card.getAttribute('data-id'), sac = card.querySelector('.ac-sacola');
      if (sac) pintarBotaoSacola_(sac, (card.querySelector('.abrir-peca') || {}).textContent || '', estaNaSacola(id));
    });
    atualizarBadges();
  };
  function sincronizarBotoesCard_(id) {
    const card = document.querySelector('.card[data-id="' + String(id).replace(/"/g, '') + '"]');
    if (!card) return;
    const fav = card.querySelector('.btn-favorito-card');
    if (fav) { const f = ehFavorito(id); fav.innerHTML = coracao_(f); fav.setAttribute('aria-pressed', String(f)); }
    const sac = card.querySelector('.ac-sacola');
    if (sac) pintarBotaoSacola_(sac, (card.querySelector('.abrir-peca') || {}).textContent || '', estaNaSacola(id));
    if (apenasFavoritos && !ehFavorito(id)) aplicarFiltros();
  }
  function dadosPixel_(p) {
    const d = { content_ids: [p.Codigo || String(p.ID)], content_name: p.Nome, content_type: 'product', currency: 'BRL' };
    if (!ehConsulta(p)) d.value = Number(p.Preco) * (1 - DESCONTO_AVISTA);   // sem preço = sem valor para a Meta
    return d;
  }

  // Foto/vídeo que está aparecendo na janela da peça (0 = capa). Os botões "Pedir" e "Compartilhar" da janela usam isso:
  // o link leva a foto escolhida (?f=<n>) e a miniatura no WhatsApp é essa foto, não a capa.
  let slideAtualModal_ = 0;

  function abrirWhatsApp(p, foto) {
    // Link do produto NO SITE (linkProduto, em common.js): ?c=<código>. Antes apontava para o Apps Script
    // (endpoint de compartilhamento), que o WhatsApp não consegue ler -- aparecia o endereço do script e nada de miniatura.
    // `foto` = número (de 1) da foto/vídeo escolhido na galeria; só a janela da peça passa isso (no cartão da lista vale a capa).
    const link = linkProduto(p, foto);
    const avista = Number(p.Preco) * (1 - DESCONTO_AVISTA);
    const codigo = p.Codigo ? ('\nCódigo: ' + p.Codigo) : '';
    const texto = `Olá! Quero garantir este produto:\n*${p.Nome}*${codigo}\n${ehConsulta(p) ? 'Gostaria de saber o valor e a disponibilidade.' : formatarReal(avista) + ' à vista'}\n${link}`;
    const eidContato = novoEventId_('ct', p.ID);
    registrarEvento(p.ID, p.Codigo, 'whatsapp', eidContato);
    if (window.TKMeta) TKMeta.evento('Contact', dadosPixel_(p), eidContato);
    window.open(linkWhatsApp(texto), '_blank');   // sempre o WhatsApp da loja
  }

  /** Baixa a foto (ou o vídeo da Cloudinary) que está na tela para mandar como ARQUIVO. Devolve null se não der a tempo ou não for possível
   *  (ex.: vídeo do Drive, que o navegador não consegue baixar) -- aí vai só o link, que já mostra a miniatura certa. O tempo é curto de
   *  propósito: o navegador só deixa abrir a janela de compartilhar até ~5 s depois do toque. */
  async function arquivoDoSlide_(slide, p, ms) {
    let url, nome, tipoPadrao;
    const cod = String(p.Codigo || p.ID).replace(/[^\w-]/g, '');
    if (!slide || slide.tipo === 'foto') { url = (slide && slide.url) || p.Foto_URL; nome = 'tenkiter-' + cod + '.jpg'; tipoPadrao = 'image/jpeg'; }
    else if (slide.video && slide.video.tipo === 'cloudinary') { url = slide.video.url; nome = 'tenkiter-' + cod + '.mp4'; tipoPadrao = 'video/mp4'; }
    else return null;
    if (!url) return null;
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = setTimeout(() => { if (ctl) ctl.abort(); }, ms);
    try {
      const r = await fetch(url, ctl ? { signal: ctl.signal } : undefined);
      if (!r.ok) return null;
      const blob = await r.blob();
      const tipo = String(blob.type || '').split(';')[0] || tipoPadrao; // "video/mp4;codecs=avc1" -> "video/mp4" (o canShare não aceita o complemento)
      return new File([blob], nome, { type: tipo });
    } catch (e) { return null; }
    finally { clearTimeout(t); }
  }

  /** "Compartilhar foto e link": manda a foto (ou o vídeo) QUE ESTÁ NA TELA e o link que já abre nessa foto. `slide` = { tipo, url | video }, `foto` = número (de 1). */
  async function compartilharComFoto(p, slide, foto) {
    const link = linkProduto(p, foto);
    const avista = Number(p.Preco) * (1 - DESCONTO_AVISTA);
    const ehVideo = !!(slide && slide.tipo === 'video');
    const texto = `${p.Nome} — ${ehConsulta(p) ? TEXTO_CONSULTA : formatarReal(avista) + ' à vista'}${ehVideo ? ' (vídeo)' : ''}\n${link}\n\nTENKiTER Modas — WhatsApp: ${linkWhatsApp()}`;
    const btn = document.getElementById('btn-anexar-foto');
    const rotulo = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.textContent = ehVideo ? 'Preparando o vídeo…' : 'Preparando…'; }
    let arquivo = null;
    try { arquivo = await arquivoDoSlide_(slide, p, 3500); }
    finally { if (btn) { btn.disabled = false; btn.innerHTML = rotulo; } }

    if (navigator.share) {
      try {
        if (arquivo && navigator.canShare && navigator.canShare({ files: [arquivo] })) {
          await navigator.share({ files: [arquivo], text: texto });
        } else {
          await navigator.share({ text: texto });
        }
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return; // a pessoa fechou a janela de compartilhar: não abre mais nada
      }
    }
    // Sem compartilhar nativo (computador) ou falhou: abre o WhatsApp para ESCOLHER o contato (sem número fixo -- é para mandar a alguém).
    window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank');
  }

  // ===================== Overlays x botão/gesto "voltar" do Android =====================
  // Sem isso, abrir um overlay (detalhe do produto, sacola) não empilha nada no histórico,
  // então o primeiro "voltar" do Android sai direto do site. Abrir empilha uma entrada no
  // histórico (só na transição fechado->aberto, nunca de novo se já estava aberto); fechar
  // pelo botão/backdrop consome essa entrada (history.back()), e o popstate (que dispara tanto
  // pelo "voltar" do Android quanto por esse history.back()) é quem realmente fecha na tela --
  // assim os dois caminhos (botão "Fechar" e botão físico/gesto de voltar) sempre terminam no
  // mesmo lugar: o catálogo, sem sair da Tenkiter.
  // v3.3: pilha de janelas. Cada janela aberta empilha UMA entrada no histórico (com o nível n); o "voltar" fecha só a de cima
  // (ex.: peça aberta de dentro dos favoritos volta para os favoritos, e o próximo "voltar" volta para a lista).
  function abrirComHistorico_(idOverlay, url) {
    const el = document.getElementById(idOverlay);
    if (!el || el.classList.contains('aberto')) return;
    el.classList.add('aberto');
    TKCamadas.empilhar(idOverlay, () => { el.classList.remove('aberto'); if (idOverlay === 'overlay') restaurarMeta_(); }, url);
  }
  function fecharComHistorico_(idOverlay) {
    const el = document.getElementById(idOverlay);
    if (!el || !el.classList.contains('aberto')) return;
    if (TKCamadas.aberta(idOverlay)) TKCamadas.desempilhar(idOverlay);
    else el.classList.remove('aberto');
  }

  // Título, descrição e dados estruturados da peça aberta (buscadores e abas do navegador); volta ao normal ao fechar.
  const META_PADRAO_ = { titulo: document.title, descricao: (document.querySelector('meta[name="description"]') || {}).content || '' };
  function definirMetaPeca_(p, avista) {
    // Dados estruturados (Google): price = preço de tabela, igual ao og-worker e ao feed do Merchant; o desconto à vista aparece só no texto.
    const cod = p.Codigo ? ' [' + p.Codigo + ']' : '';
    document.title = p.Nome + cod + ' — ' + (ehConsulta(p) ? TEXTO_CONSULTA : formatarReal(avista) + ' à vista') + ' | TENKiTER Modas';
    const d = document.querySelector('meta[name="description"]');
    if (d) d.content = (p.Descricao ? String(p.Descricao).slice(0, 110) + ' ' : '') + (ehConsulta(p) ? 'Consulte o valor pelo WhatsApp na TENKiTER Modas, Crateús-CE.' : 'De ' + formatarReal(p.Preco) + ' por ' + formatarReal(avista) + ' à vista na TENKiTER Modas, Crateús-CE.');
    let ld = document.getElementById('ld-produto');
    if (!ld) { ld = document.createElement('script'); ld.type = 'application/ld+json'; ld.id = 'ld-produto'; document.head.appendChild(ld); }
    const imgs = [p.Foto_URL].concat(String(p.Fotos_Galeria || '').split(',').map(x => x.trim()).filter(Boolean)).filter(Boolean);
    const dados = {
      '@context': 'https://schema.org', '@type': 'Product', name: p.Nome, image: imgs, description: p.Descricao || p.Nome,
      sku: p.Codigo || String(p.ID), brand: { '@type': 'Brand', name: 'TENKiTER Modas' }, url: linkProduto(p),
      offers: { '@type': 'Offer', url: linkProduto(p), priceCurrency: 'BRL', price: Number(p.Preco).toFixed(2), availability: estaEsgotado(p) ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock', itemCondition: 'https://schema.org/NewCondition', seller: { '@type': 'Organization', name: 'TENKiTER Modas' } }
    };
    if (ehConsulta(p)) delete dados.offers;   // sem preço não há oferta para os buscadores
    ld.textContent = JSON.stringify(dados);
  }
  function restaurarMeta_() {
    document.title = META_PADRAO_.titulo;
    const d = document.querySelector('meta[name="description"]'); if (d) d.content = META_PADRAO_.descricao;
    const ld = document.getElementById('ld-produto'); if (ld) ld.remove();
  }

  /** slideInicial (opcional) = posição (de 0) da foto/vídeo que já deve aparecer: vem do endereço ?f=<n> (link compartilhado numa foto específica). */
  let composicoesIA_ = new Map(), composicoesProntas_ = false, composicoesFalharam_ = false;
  const composicoesCarga_ = fetch(INSTAGRAM_URL + '/catalogo/composicoes', { signal: AbortSignal.timeout(6000) }).then(r => r.ok ? r.json() : null).then(j => {
    if (!j || !j.ok || !Array.isArray(j.composicoes)) { composicoesFalharam_ = true; return; }
    composicoesIA_ = new Map(j.composicoes.filter(c => c && Array.isArray(c.membros)).map(c => [String(c.produto), c.membros.map(String)]));
  }).catch(() => { composicoesFalharam_ = true; }).finally(() => { composicoesProntas_ = true; });
  function pecasComposicaoIA_(p) {
    return (composicoesIA_.get(String(p.ID)) || []).map(id => produtos.find(p => String(p.ID) === id)).filter(p => p && !(typeof ehInativo_ === 'function' && ehInativo_(p)));
  }
  function slidePecaIA_(q) {
    const box = document.createElement('div'); box.className = 'composicao-ia-slide';
    const im = document.createElement('img'); im.alt = q.Nome; im.src = q.Foto_URL || ''; box.appendChild(im);
    const texto = document.createElement('div');
    const titulo = document.createElement('strong'); titulo.textContent = q.Nome; texto.appendChild(titulo);
    const preco = document.createElement('p'); preco.textContent = ehConsulta(q) ? TEXTO_CONSULTA : formatarReal(Number(q.Preco) * (1 - DESCONTO_AVISTA)) + ' à vista'; texto.appendChild(preco);
    if (estaEsgotado(q)) { const aviso = document.createElement('p'); aviso.textContent = 'Produto esgotado'; texto.appendChild(aviso); }
    [['Ver produto completo', 0]].concat(String(q.Fotos_Galeria || '').trim() ? [['Mais fotos do produto', 1]] : []).forEach(([rotulo, slide]) => {
      const a = document.createElement('a'); a.href = linkProduto(q); a.textContent = rotulo;
      a.addEventListener('click', e => { e.preventDefault(); abrirDetalhe(q.ID, slide); }); texto.appendChild(a);
    });
    box.appendChild(texto); return box;
  }
  function abrirDetalhe(id, slideInicial, silencioso) {
    if (!composicoesProntas_) { composicoesCarga_.then(() => abrirDetalhe(id, slideInicial, silencioso)); return; }
    const p = produtos.find(x => String(x.ID) === String(id));
    if (!p) return;
    slideAtualModal_ = 0;
    const eidVista = novoEventId_('vc', p.ID);
    if (!silencioso) registrarEvento(p.ID, p.Codigo, 'visualizacao', eidVista);   // reabrir depois de arquivar uma foto não conta como outra visualização
    const avista = Number(p.Preco) * (1 - DESCONTO_AVISTA);
    const esgotado = estaEsgotado(p);
    const disp = nivelDisponibilidade(p);
    const favoritado = ehFavorito(p.ID);
    const naSacola = estaNaSacola(p.ID);
    definirMetaPeca_(p, avista);
    if (window.TKMeta && !silencioso) TKMeta.evento('ViewContent', dadosPixel_(p), eidVista);

    const fotosGaleria = [p.Foto_URL].concat(String(p.Fotos_Galeria || '').split(',').map(s=>s.trim()).filter(Boolean));
    const idVid = idVideoSeguro(p.Video_URL);
    const pecasIA = pecasComposicaoIA_(p);
    const totalSlides = fotosGaleria.length + (idVid ? 1 : 0) + pecasIA.length;

    document.getElementById('modal-conteudo').innerHTML = `
      <div class="sheet-handle" aria-hidden="true"></div>
      <button type="button" class="btn-x-modal tk-fechar tk-fechar-foto" id="btn-fechar-modal" aria-label="Fechar">${ic_('fechar', '✕')}</button>
      <div class="carrossel-wrap">
        <div class="slide-area" id="slide-area"><img id="foto-principal-modal" alt="${escaparHtml(p.Nome)}"></div>
        ${equipe_.pode ? `<a class="btn-editar-peca" id="btn-editar-peca" href="admin.html?editar=${encodeURIComponent(p.ID)}">✎ Editar produto</a>` : ''}
        ${equipe_.pode ? `<button type="button" class="x-equipe" id="x-slide" title="Tirar esta foto/vídeo do produto (equipe)" aria-label="Tirar esta foto ou vídeo do produto">✕</button>` : ''}
        ${totalSlides > 1 ? `<button type="button" class="seta-slide esq" id="seta-esq" aria-label="Anterior">‹</button><button type="button" class="seta-slide dir" id="seta-dir" aria-label="Próxima">›</button><span class="contador-slide" id="contador-slide">1 / ${totalSlides}</span>` : ''}
        ${esgotado ? '<span class="selo-card esgotado" style="top:12px;left:12px;font-size:0.7rem;">ESGOTADO</span>' : (ehNovidade(p) ? '<span class="selo-card novidade" style="top:12px;left:12px;font-size:0.7rem;">NOVIDADE</span>' : '')}
      </div>
      ${totalSlides > 1 ? `
        <div class="thumbs-galeria">
          ${fotosGaleria.map((f, idx) => { const im = `<img ${atribSrc(fotoMini(f, 120))} class="thumb-item ${idx===0?'ativa':''}" data-idx="${idx}" alt="" width="50" height="62" loading="lazy">`; return im; }).join('')}
          ${pecasIA.map((q, i) => `<button type="button" class="thumb-item thumb-composicao" data-idx="${fotosGaleria.length + (idVid ? 1 : 0) + i}" aria-label="Ver produto: ${escaparHtml(q.Nome)}"><img ${atribSrc(fotoMini(q.Foto_URL || '', 120))} alt="" width="50" height="62"></button>`).join('')}
          ${idVid ? `<div class="thumb-item thumb-video" data-idx="${fotosGaleria.length}" role="button" aria-label="Ver vídeo">▶</div>` : ''}
        </div>
      ` : ''}
      ${composicoesFalharam_ && /^Composição com (produtos|pe\u00e7as) vendid[ao]s separadamente\./.test(String(p.Descricao || '')) ? '<p class="composicao-ia-dica" role="status">Não foi possível carregar os produtos deste look. Atualize a página para tentar de novo; o valor da composição continua a consultar.</p>' : ''}
      ${pecasIA.length ? '<p class="composicao-ia-dica">Composição · deslize para ver cada produto e seu preço. Use também as setas.</p>' : ''}
      <div class="modal-conteudo">
        <div class="codigo-tecido">${p.Codigo ? `<div class="codigo">${escaparHtml(p.Codigo)}</div>` : ''}${TKTecido.ler(p) ? `<span class="tecido-card" title="Tecido">${escaparHtml(TKTecido.ler(p))}</span>` : ''}</div>
        <div class="nome">${escaparHtml(p.Nome)}</div>
        <div class="preco-linha">
          ${ehConsulta(p) ? '<span class="consulta">' + TEXTO_CONSULTA + '</span>' : '<span class="avista">' + formatarReal(avista) + ' <small>à vista</small></span>\n          <span class="cheio">Normal ' + formatarReal(p.Preco) + '</span>'}
        </div>
        <div class="tags">${escaparHtml(p.Categoria)} · ${escaparHtml(p.Genero)}</div>
        ${linhaTamanhoCliente_(p)}
        <div class="outros-tamanhos" id="outros-tamanhos" hidden></div>
        ${p.Cores ? `<div class="extra"><strong>Cores:</strong> ${escaparHtml(textoPlano(p.Cores))}</div>` : ''}
        ${TKTecido.semDescricao(p.Descricao) ? `<div class="desc">${escaparHtml(TKTecido.semDescricao(p.Descricao))}</div>` : ''}
        ${disp ? `<div class="disponibilidade ${disp.classe}" style="margin-top:10px;font-size:0.8rem;">${disp.texto}</div>` : ''}
      </div>
      <div class="barra-compra">
        <div class="linha-secundaria">
        <button type="button" id="btn-favorito-modal" aria-pressed="${favoritado}">${coracao_(favoritado)} ${favoritado ? 'Nos favoritos' : 'Favoritar'}</button>
        ${esgotado ? '' : '<button type="button" id="btn-anexar-foto" aria-label="Compartilhar foto e link">' + ic_('compartilhar', '📎') + ' Compartilhar</button>'}
        </div>
        <div class="bc-linha">
        ${esgotado
          ? '<span class="bc-aviso">Indisponível no momento</span><button type="button" class="bc-pedir" id="btn-perguntar">' + ic_('whatsapp', '💬') + ' Perguntar se volta</button>'
          : `<button type="button" class="bc-sacola" id="btn-sacola-modal" aria-pressed="${naSacola}" aria-label="${escaparHtml(rotuloSacola_(p.Nome, naSacola))}">${conteudoSacola_(naSacola)}</button>
             <button type="button" class="bc-pedir" id="btn-quero">${ic_('whatsapp', '💬')} Consultar no WhatsApp</button>`}
        </div>
      </div>
    `;
    // O endereço da foto principal entra por aqui (e não escrito dentro do <img> do texto acima): com a política de segurança da página + service worker, o Chrome chegava a pedir o texto "${...}" como se fosse um endereço de foto (erro 404 à toa).
    const slideValido = Number.isInteger(slideInicial) && slideInicial > 0 && slideInicial < totalSlides;
    if (!slideValido) document.getElementById('foto-principal-modal').src = p.Foto_URL; // com ?f=<n> a foto certa entra logo abaixo (sem piscar a capa antes)

    const urlAbertura = new URL(window.location);
    // endereço curto e igual ao do link compartilhado (?c=TK-0008&f=3); peça sem código cai no ?id= antigo
    urlAbertura.searchParams.delete('id'); urlAbertura.searchParams.delete('c'); urlAbertura.searchParams.delete('f');
    if (p.Codigo) urlAbertura.searchParams.set('c', p.Codigo); else urlAbertura.searchParams.set('id', p.ID);
    if (slideValido) urlAbertura.searchParams.set('f', String(slideInicial + 1));
    const jaAberto = document.getElementById('overlay').classList.contains('aberto');
    abrirComHistorico_('overlay', urlAbertura);
    if (jaAberto) { try { window.history.replaceState(window.history.state, '', urlAbertura); } catch (e) {} }   // v7.44.0: trocar de tamanho com o produto aberto
    pintarOutrosTamanhos_(p);
    habilitarArrastarParaFechar(document.getElementById('modal-conteudo'), fecharDetalhe);
    document.getElementById('btn-fechar-modal').addEventListener('click', fecharDetalhe);
    // favoritar/sacola mudam só o botão (antes a folha era redesenhada: voltava à 1ª foto, ao topo, e contava outra visualização)
    const btnFav = document.getElementById('btn-favorito-modal');
    btnFav.addEventListener('click', () => {
      const agora = toggleFavorito(p.ID);
      btnFav.innerHTML = coracao_(agora) + (agora ? ' Nos favoritos' : ' Favoritar');
      btnFav.setAttribute('aria-pressed', String(agora));
      atualizarBadges(); sincronizarBotoesCard_(p.ID);
    });

    if (!esgotado) {
      // "Pedir" e "Compartilhar" levam a foto/vídeo que está na tela (slides/atual são definidos mais abaixo; só são lidos no toque)
      document.getElementById('btn-quero').addEventListener('click', () => abrirWhatsApp(p, slideAtualModal_ + 1));
      document.getElementById('btn-anexar-foto').addEventListener('click', () => compartilharComFoto(p, slides[slideAtualModal_], slideAtualModal_ + 1));
      const btnSac = document.getElementById('btn-sacola-modal');
      btnSac.addEventListener('click', () => {
        const agora = alternarSacola_(p, slideAtualModal_ + 1); // a sacola guarda a foto que a pessoa está vendo
        pintarBotaoSacola_(btnSac, p.Nome, agora);
      });
    } else {
      document.getElementById('btn-perguntar').addEventListener('click', () => {
        registrarEvento(p.ID, p.Codigo, 'whatsapp');
        window.open(linkWhatsApp('Olá! O produto ' + p.Nome + (p.Codigo ? ' (' + p.Codigo + ')' : '') + ' está esgotada no catálogo. Vai chegar mais?\n' + linkProduto(p, slideAtualModal_ + 1)), '_blank');
      });
    }

    // galeria: setas, deslizar o dedo, miniaturas e teclado; o vídeo é o último slide (só carrega quando chega nele)
    const slides = fotosGaleria.map(u => ({ tipo: 'foto', url: u })).concat(idVid ? [{ tipo: 'video', video: idVid }] : []).concat(pecasIA.map(q => ({ tipo: 'produto', produto: q })));
    const area = document.getElementById('slide-area');
    const thumbs = document.querySelectorAll('.thumb-item');
    let atual = 0;
    const xs = document.getElementById('x-slide'); if (xs) xs.addEventListener('click', () => arquivarMidiaX_(p, slides[atual], atual));
    function mostrarSlide(i) {
      atual = (i + slides.length) % slides.length;
      slideAtualModal_ = atual;
      // o endereço acompanha a foto que está na tela (?c=TK-0010&f=3): copiar o endereço do navegador também leva a essa foto
      try {
        const u = new URL(window.location.href);
        if (atual > 0) u.searchParams.set('f', String(atual + 1)); else u.searchParams.delete('f');
        if (u.href !== window.location.href) window.history.replaceState(window.history.state, '', u);
      } catch (e) {}
      const s = slides[atual];
      if (xs) xs.hidden = s.tipo === 'produto';
      area.innerHTML = '';
      if (s.tipo === 'produto') { area.appendChild(slidePecaIA_(s.produto)); }
      else
      if (s.tipo === 'foto') {
        const im = document.createElement('img'); im.id = 'foto-principal-modal'; im.alt = p.Nome; im.src = s.url;
        area.appendChild(im);
      } else if (s.video.tipo === 'cloudinary') {
        // Sem controles, em loop, com som -- o play() roda dentro do clique/toque/seta que troca
        // de slide, e isso conta como gesto do usuário, então o navegador libera autoplay COM som.
        // Se mesmo assim algum navegador bloquear o som, cai pro mudo (ao menos o vídeo roda) e
        // mostra um toque rápido pra ligar o som, já que não tem barra de controle por cima.
        const vid = document.createElement('video');
        vid.src = s.video.url;
        vid.loop = true; vid.playsInline = true;
        vid.style.width = '100%'; vid.style.height = '100%'; vid.style.objectFit = 'contain';
        area.appendChild(vid);
        // Toque no vídeo pausa; toque de novo continua -- sem ícone nem nada aparecendo por cima.
        // Um swipe (troca de slide) não dispara isso: o navegador só sintetiza o "click" depois
        // de um toque parado, não depois de um arrasto.
        vid.style.cursor = 'pointer';
        vid.addEventListener('click', () => { if (vid.paused) vid.play().catch(() => {}); else vid.pause(); });
        const tocarComSom = () => {
          vid.muted = false;
          const p = vid.play();
          if (p && p.catch) {
            p.catch(() => {
              vid.muted = true;
              vid.play().catch(() => {});
              const btnSom = document.createElement('button');
              btnSom.type = 'button'; btnSom.className = 'btn-ligar-som'; btnSom.textContent = 'Toque para ouvir';
              btnSom.addEventListener('click', (ev) => {
                ev.stopPropagation();
                vid.muted = false; vid.play().catch(() => {});
                btnSom.remove();
              });
              area.appendChild(btnSom);
            });
          }
        };
        tocarComSom();
      } else {
        const fr = document.createElement('iframe');
        fr.src = 'https://drive.google.com/file/d/' + s.video.id + '/preview';
        fr.allow = 'autoplay; fullscreen'; fr.allowFullscreen = true; fr.title = 'Vídeo do produto';
        area.appendChild(fr);
      }
      const c = document.getElementById('contador-slide'); if (c) c.textContent = (atual + 1) + ' / ' + slides.length;
      thumbs.forEach((t, k) => t.classList.toggle('ativa', k === atual));
      const ativa = thumbs[atual]; if (ativa && ativa.scrollIntoView) ativa.scrollIntoView({ block: 'nearest', inline: 'center' });
    }
    if (slides.length > 1) {
      document.getElementById('seta-esq').addEventListener('click', () => mostrarSlide(atual - 1));
      document.getElementById('seta-dir').addEventListener('click', () => mostrarSlide(atual + 1));
      thumbs.forEach(t => t.addEventListener('click', () => mostrarSlide(parseInt(t.dataset.idx, 10) || 0)));
      let x0 = null;
      area.addEventListener('touchstart', (ev) => { x0 = ev.touches[0].clientX; }, { passive: true });
      area.addEventListener('touchend', (ev) => {
        if (x0 === null) return;
        const dx = ev.changedTouches[0].clientX - x0; x0 = null;
        if (Math.abs(dx) > 50) mostrarSlide(atual + (dx < 0 ? 1 : -1));
      });
      window.__navSlide = (d) => mostrarSlide(atual + d);
    } else { window.__navSlide = null; }
    if (slideValido) mostrarSlide(slideInicial); // veio de um link de uma foto específica (?f=<n>)
  }

  /** v7.44.0 / v7.47.0: "Outras opções" na peça aberta — as outras peças da mesma família (estampa ou tamanho diferente).
   * Cada opção é a foto da peça e, se o nome dela terminar em tamanho/idade, esse rótulo embaixo. Montado com nós, sem HTML com dados. */
  function pintarOutrosTamanhos_(p) {
    const box = document.getElementById('outros-tamanhos'); if (!box) return;
    const irmaos = irmaosDe_(p.ID);
    box.textContent = '';
    if (irmaos.length < 2) { box.hidden = true; return; }
    const rot = document.createElement('strong'); rot.textContent = 'Outras opções:'; box.appendChild(rot);
    const lista = document.createElement('div'); lista.className = 'ot-lista'; lista.setAttribute('role', 'list');
    irmaos.forEach(({ m, p: q }, k) => {
      const atual = String(q.ID) === String(p.ID), esg = estaEsgotado(q);
      const desc = (m.rotulo ? m.rotulo : 'opção ' + (k + 1)) + (esg ? ' (esgotada)' : '');
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ot-tam' + (esg ? ' esgotado' : ''); b.setAttribute('role', 'listitem'); b.dataset.irmao = q.ID;
      const img = document.createElement('img'); img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
      img.src = fotoMini(q.Foto_URL, 160); img.onerror = () => { img.remove(); };
      b.appendChild(img);
      if (m.rotulo) { const sp = document.createElement('span'); sp.textContent = m.rotulo; b.appendChild(sp); }
      if (atual) { b.setAttribute('aria-current', 'true'); b.setAttribute('aria-label', desc + ': aberta agora'); b.disabled = true; }
      else { b.setAttribute('aria-label', 'Ver ' + desc); b.addEventListener('click', () => { (window.abrirDetalhe || abrirDetalhe)(q.ID); const mc = document.getElementById('modal-conteudo'); if (mc) mc.scrollTop = 0; }); }
      lista.appendChild(b);
    });
    box.appendChild(lista); box.hidden = false;
  }

  // Reconhece tanto vídeo antigo (Drive, tocado num <iframe>) quanto vídeo novo (Cloudinary,
  // tocado num <video> nativo). Devolve null se não houver vídeo ou o formato for desconhecido.
  function idVideoSeguro(u) {
    const texto = String(u || '');
    const mDrive = /^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)\/preview$/.exec(texto);
    if (mDrive) return { tipo: 'drive', id: mDrive[1] };
    if (ehVideoDireto(texto)) return { tipo: 'cloudinary', url: texto };   // Cloudinary (antigo) ou R2 (novo): os dois tocam num <video>
    return null;
  }
  document.addEventListener('keydown', (ev) => {
    if (!window.__navSlide || !document.getElementById('overlay').classList.contains('aberto')) return;
    if (ev.key === 'ArrowLeft') window.__navSlide(-1); else if (ev.key === 'ArrowRight') window.__navSlide(1);
  });

  function fecharDetalhe() {
    fecharComHistorico_('overlay');
  }

  document.getElementById('overlay').addEventListener('click', (e) => { if (e.target.id === 'overlay') fecharDetalhe(); });

  /* ===================== Busca por voz ===================== */

  (function configurarBuscaPorVoz() {
    const btnVoz = document.getElementById('btn-voz');
    const ReconhecimentoVoz = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!ReconhecimentoVoz) { btnVoz.style.display = 'none'; return; }

    const reconhecimento = new ReconhecimentoVoz();
    reconhecimento.lang = 'pt-BR';
    reconhecimento.interimResults = false;
    reconhecimento.maxAlternatives = 1;

    reconhecimento.addEventListener('result', (e) => {
      const texto = e.results[0][0].transcript;
      const busca = document.getElementById('busca');
      busca.value = texto;
      busca.dispatchEvent(new Event('input'));
    });
    reconhecimento.addEventListener('end', () => btnVoz.classList.remove('ouvindo'));
    reconhecimento.addEventListener('error', () => btnVoz.classList.remove('ouvindo'));

    btnVoz.addEventListener('click', () => {
      btnVoz.classList.add('ouvindo');
      try { reconhecimento.start(); } catch (e) { btnVoz.classList.remove('ouvindo'); }
    });
  })();

  function abrirProdutoDaURL() {
    const params = new URLSearchParams(window.location.search);
    let id = params.get('id');
    // Link curto por código da peça: tenkitermodas.com.br/?c=TK-0008 (mais curto que ?id=...)
    const cod = params.get('c');
    if (!id && cod) {
      const achado = produtos.find(x => String(x.Codigo || '').toLowerCase() === String(cod).trim().toLowerCase());
      if (achado) id = achado.ID;
    }
    // ?f=<n>: link compartilhado numa foto/vídeo específico (1 = capa; o vídeo é o último). Número inválido = capa.
    const f = parseInt(params.get('f'), 10);
    if (id) abrirDetalhe(id, f >= 2 ? f - 1 : 0);
  }

  /** Atalhos por endereço: ?abrir=sacola (atalho do app) e ?pedido=<código> (acompanhar pedido). Roda uma vez, na abertura. */
  function abrirJanelasDaURL_() {
    const params = new URLSearchParams(window.location.search);
    const abrir = params.get('abrir') || '';
    const abrirSac = abrir === 'sacola';
    const temPedido = params.has('pedido');
    // v7.1: atalhos da barra do cliente (nav.js). busca = foco no campo; selecao/favoritos = janelas existentes; atendente = WhatsApp fixo da loja.
    const atalhoBarra = ['busca', 'selecao', 'favoritos', 'atendente'].indexOf(abrir) !== -1;
    if (!abrirSac && !temPedido && !atalhoBarra) return;
    const limpa = new URL(window.location);
    ['abrir', 'pedido', 'origem'].forEach(k => limpa.searchParams.delete(k));
    window.history.replaceState({}, '', limpa);   // a janela empilha a própria entrada; voltar leva ao catálogo limpo
    if (abrirSac) abrirSacola();
    if (temPedido) abrirRastreio(params.get('pedido') || '', '');
    if (abrir === 'selecao' && typeof abrirSelecao === 'function') abrirSelecao(false);
    if (abrir === 'favoritos' && typeof abrirFavoritos === 'function') abrirFavoritos();
    if (abrir === 'busca') { const b = document.getElementById('busca'); if (b) { b.focus(); b.scrollIntoView({ block: 'center' }); } }
    if (abrir === 'atendente' && typeof linkWhatsApp === 'function') window.location.href = linkWhatsApp();
  }

  /* Notificações push: tudo em push.js (v3.4) — sininho #btn-push-header, convite, conta, pedidos, ajuda. */

  /* ===================== v3.7: Equipe do site (catalogo_cadastrar) arquiva pelo X ===================== */
  async function definirEquipe_(usuario) {
    let pode = false;
    try { const v = await versaoServidor(); pode = !!(v && v.midiaRapida && temPermissao(usuario, 'catalogo_cadastrar')); } catch (e) { pode = false; }
    try { localStorage.setItem('tk_equipe_dica_v1', pode ? '1' : '0'); } catch (e) {}   // só um sim/não (sem nome nem telefone): deixa o ✕ aparecer já na 1ª tela da próxima vez
    if (pode === equipe_.pode) return;
    equipe_.pode = pode;
    document.body.classList.toggle('equipe-x', pode);
    try { atualizarBarraFiltros_(); } catch (e) {}
    if (produtos && produtos.length) renderizarGrid();
  }
  function pedirEquipe_(corpo) {
    const s = getSessao();
    if (!s) return Promise.resolve({ ok: false, erro: 'Entre na sua conta para fazer isso.' });
    return apiPost(Object.assign({ whatsapp: s.whatsapp, sessao: s.sessao }, corpo));
  }

  /* v6.2: Juntar produtos repetidos SEM sair do catálogo (usa a ação juntarProdutos do backend 3.7+) */
  function abrirJuntarCatalogo_() {
    const sel = getSacola().map(String).map(id => produtos.find(p => String(p.ID) === id)).filter(Boolean);
    if (sel.length < 2) { avisoEquipe_('Marque pelo menos 2 produtos para juntar.'); return; }
    const lista = document.getElementById('juntar-lista'); lista.innerHTML = '';
    sel.forEach((p, i) => {
      const fotos = 1 + listaGaleria_(p).length;
      const lb = document.createElement('label'); lb.className = 'juntar-item';
      lb.innerHTML = '<input type="radio" name="juntar-destino" value="' + escaparHtml(String(p.ID)) + '"' + (i === 0 ? ' checked' : '') + '><img ' + atribSrc(fotoMini(p.Foto_URL, 120)) + ' alt=""><span><b>' + escaparHtml(p.Nome) + '</b><br>' + escaparHtml(p.Codigo || '') + ' · ' + fotos + (fotos === 1 ? ' foto' : ' fotos') + '</span>';
      lista.appendChild(lb);
    });
    document.getElementById('juntar-erro').hidden = true;
    document.getElementById('juntar-ok').disabled = false; document.getElementById('juntar-ok').textContent = 'Juntar';
    abrirComHistorico_('overlay-juntar');
  }
  document.getElementById('juntar-fechar').addEventListener('click', () => { if (!document.getElementById('juntar-ok').disabled) fecharComHistorico_('overlay-juntar'); });
  // v7.50.0: juntar roda em SEGUNDO PLANO (fila-lote.js): a janela fecha logo, a pessoa continua na loja e um aviso discreto mostra o resultado.
  document.getElementById('juntar-ok').addEventListener('click', () => {
    const er = document.getElementById('juntar-erro');
    const marcado = document.querySelector('input[name="juntar-destino"]:checked'); if (!marcado) return;
    const sel = getSacola().map(String).map(id => produtos.find(p => String(p.ID) === id)).filter(Boolean);
    const destino = sel.find(p => String(p.ID) === marcado.value), outros = sel.filter(p => String(p.ID) !== marcado.value);
    if (!destino || !outros.length) return;
    if (!window.TKFilaLote) { er.textContent = 'Não consegui preparar o envio agora. Atualize a página e tente de novo.'; er.hidden = false; return; }
    if (TKFilaLote.ocupado(sel.map(p => p.ID))) { er.textContent = 'Algum desses produtos já está sendo juntado. Espere o aviso de “Pronto” e tente de novo.'; er.hidden = false; return; }
    if (!confirm('Juntar ' + outros.length + (outros.length === 1 ? ' produto' : ' produtos') + ' em "' + destino.Nome + '" (' + (destino.Codigo || '') + ')?\n\nAs outras ficam arquivadas e as fotos delas passam para esta. Você pode continuar usando a loja enquanto junta.')) return;
    TKFilaLote.juntar({ id: destino.ID, codigo: destino.Codigo, nome: destino.Nome }, outros.map(p => ({ id: p.ID, codigo: p.Codigo, nome: p.Nome })));
    limparSacola(); atualizarSacolaHeader_(); if (window.tkSincronizarCards) window.tkSincronizarCards();
    fecharComHistorico_('overlay-juntar'); atualizarBarraFiltros_();
  });
  if (window.TKFilaLote) TKFilaLote.configurar({
    chamar: (corpo) => pedirEquipe_(corpo),
    aoConcluir: async () => {   // a lista pública já sem os produtos arquivados e com as fotos juntas
      try { const resp = await buscarListaPublica(); if (Array.isArray(resp.produtos)) { const rec = resp.produtos.reverse(); salvarCatalogoCache(rec); aplicarProdutosRecebidos(rec); } } catch (e) {}
    }
  });
  function erroEquipe_(r) { return (r && r.erro) || (r && r.semPermissao ? 'Sua conta não tem esse acesso.' : 'Não consegui agora. Tente de novo.'); }
  let toastEquipeTimer_ = null;
  function avisoEquipe_(texto, desfazer) {
    const t = document.getElementById('toast-equipe'), tx = document.getElementById('toast-equipe-txt'), b = document.getElementById('toast-equipe-btn');
    tx.textContent = texto; b.hidden = !desfazer; b.onclick = desfazer ? async () => { b.disabled = true; try { await desfazer(); } finally { b.disabled = false; t.classList.remove('visivel'); } } : null;
    t.classList.add('visivel'); clearTimeout(toastEquipeTimer_); toastEquipeTimer_ = setTimeout(() => t.classList.remove('visivel'), desfazer ? 12000 : 6000);
  }
  function listaGaleria_(p) { return String(p.Fotos_Galeria || '').split(',').map(x => x.trim()).filter(Boolean); }
  async function arquivarProdutoX_(id) {
    const p = produtos.find(x => String(x.ID) === String(id)); if (!p) return;
    if (!confirm('Arquivar o produto "' + p.Nome + '"' + (p.Codigo ? ' (' + p.Codigo + ')' : '') + '?\n\nEla some do catálogo. Fica registrado e um Encarregado pode reativar.')) return;
    const r = await pedirEquipe_({ action: 'arquivarRapido', id: p.ID });
    if (!r || !r.ok) { avisoEquipe_(erroEquipe_(r)); return; }
    produtos = produtos.filter(x => String(x.ID) !== String(id));
    try { salvarCatalogoCache(produtos); } catch (e) {}
    fecharDetalhe && document.getElementById('overlay').classList.contains('aberto') && fecharDetalhe();
    aplicarFiltros(); avisoEquipe_('Produto arquivado. Para voltar, um Encarregado reativa em Gestão → Arquivadas.');
  }
  async function arquivarMidiaX_(p, slide, idx) {
    if (!slide) return;
    const ehVideo = slide.tipo === 'video';
    const url = ehVideo ? String(p.Video_URL || '').trim() : String(slide.url || '').trim();
    // v4.18 (foto 09): se for a única foto e não houver vídeo, o ✕ arquiva a PEÇA inteira (mesmo caminho do ✕ da peça)
    if (!ehVideo && listaGaleria_(p).length === 0) { if (!(p.Video_URL || '').trim()) { return arquivarProdutoX_(p.ID); } }
    if (!confirm((ehVideo ? 'Tirar o VÍDEO' : 'Tirar esta FOTO') + ' do produto "' + p.Nome + '"?\n\nO arquivo não é apagado: fica guardado e dá para desfazer.')) return;
    const r = await pedirEquipe_({ action: 'arquivarMidia', id: p.ID, tipo: ehVideo ? 'video' : 'foto', url: url });
    if (!r || !r.ok) { avisoEquipe_(erroEquipe_(r)); return; }
    if (ehVideo) p.Video_URL = '';
    else {
      let gal = listaGaleria_(p);
      if (url === String(p.Foto_URL || '').trim()) { p.Foto_URL = r.novaCapa || gal[0]; gal = gal.slice(1); } else gal = gal.filter(x => x !== url);
      p.Fotos_Galeria = gal.join(',');
    }
    try { salvarCatalogoCache(produtos); } catch (e) {}
    aplicarFiltros(); abrirDetalhe(p.ID, Math.max(0, idx - 1), true);
    avisoEquipe_((ehVideo ? 'Vídeo' : 'Foto') + ' tirada do produto.', async () => {
      const d = await pedirEquipe_({ action: 'restaurarMidia', registro: r.registro });
      if (!d || !d.ok) { avisoEquipe_(erroEquipe_(d)); return; }
      try { const resp = await buscarListaPublica(); if (Array.isArray(resp.produtos)) { const rec = resp.produtos.reverse(); salvarCatalogoCache(rec); aplicarProdutosRecebidos(rec); } } catch (e) {}
      if (document.getElementById('overlay').classList.contains('aberto')) abrirDetalhe(p.ID, 0, true);
      avisoEquipe_('Pronto, voltou para o produto.');
    });
  }

  /* ===================== v2: conta de cliente (favoritos e sacola salvos) ===================== */
  try { (function contaCliente() {
    const btn = document.getElementById('btn-conta-header');
    const ov = document.getElementById('modal-conta');
    function abrirConta_() { if (!ov.classList.contains('visivel')) { ov.classList.add('visivel'); TKCamadas.empilhar('modal-conta', () => ov.classList.remove('visivel')); } }
    function fecharConta_() { if (ov.classList.contains('visivel')) { if (TKCamadas.aberta('modal-conta')) TKCamadas.desempilhar('modal-conta'); else ov.classList.remove('visivel'); } }
    const corpo = document.getElementById('conta-corpo');
    let usuario = null;
    let aba = 'entrar';

    function el(tag, props, filhos) {
      const e = document.createElement(tag);
      Object.keys(props || {}).forEach(k => { if (k === 'text') e.textContent = props[k]; else e[k] = props[k]; });
      (filhos || []).forEach(f => e.appendChild(f));
      return e;
    }

    function atualizarBotao() {
      window.__usuarioCliente = usuario;   // pedido.js pré-preenche nome e WhatsApp com isto
      const inicial_ = usuario ? String(usuario.name || '').trim().charAt(0).toUpperCase() : '';
      if (inicial_) btn.textContent = inicial_; else btn.innerHTML = ic_('conta', '👤');
      btn.title = usuario ? 'Minha conta (' + usuario.name + ')' : 'Entrar ou criar conta';
      btn.classList.toggle('ativado', !!usuario);
    }

    async function sincronizar() {
      const r = await sincronizarContaCliente();
      if (r && r.ok) { atualizarBadges(); if (produtos.length) aplicarFiltros(); }
      return r;
    }

    async function depoisDeEntrar(u) {
      usuario = u; definirEquipe_(usuario);
      if (window.TKUsuarioCache) TKUsuarioCache.gravar(u);   // v7.50.0: a Gestão abre logada na hora
      atualizarBotao();
      fecharConta_();
      await sincronizar();
    }

    let identDigitado_ = '';
    function desenhar(erro) {
      corpo.textContent = '';
      if (usuario) {
        corpo.appendChild(el('h2', { id: 'conta-titulo', text: 'Olá, ' + usuario.name + '!' }));
        corpo.appendChild(el('p', { text: 'Seus favoritos e sua seleção ficam salvos na sua conta e aparecem em qualquer aparelho em que você entrar.' }));
        // CPF: da equipe (Estagiário em diante) é obrigatório = faixa vermelha aqui mesmo; cliente comum só é convidado (opcional)
        if (window.TKConta && TKConta.precisaCpf(usuario)) {
          TKConta.faixaCpf(corpo, { usuario, salvar: (cpf) => chamarConta({ action: 'salvar_identificadores', whatsapp: getSessao() && getSessao().whatsapp, sessao: getSessao() && getSessao().sessao, cpf }), aoSalvar: (r) => { if (r.usuario) { usuario = r.usuario; desenhar(); } } });
        } else if (window.TKConta && !usuario.cpf && !usuario.email) {
          const cx = el('div', { className: 'conta-opc' });
          cx.appendChild(el('p', { className: 'conta-opc-txt', text: 'Quer entrar também com e-mail ou CPF e poder recuperar a senha sozinho(a)? Preencha abaixo. É opcional — pode pular.' }));
          const inEmail = el('input', { type: 'email', id: 'conta-email-opc', placeholder: 'E-mail (opcional)', autocomplete: 'email' });
          const inCpf = el('input', { type: 'text', id: 'conta-cpf-opc', placeholder: 'CPF (opcional)' }); TKConta.ligarCpf(inCpf);
          const msgOpc = el('div', { className: 'conta-erro', id: 'conta-opc-msg' });
          const salvarOpc = el('button', { type: 'button', className: 'conta-secundario', text: 'Salvar' });
          salvarOpc.addEventListener('click', async () => {
            if (!inEmail.value.trim() && !inCpf.value.trim()) { msgOpc.textContent = 'Digite o e-mail ou o CPF (ou deixe como está).'; return; }
            if (inCpf.value && !TKConta.cpfValido(inCpf.value)) { msgOpc.textContent = 'CPF inválido. Confira os 11 números.'; return; }
            if (inEmail.value && !TKConta.emailValido(inEmail.value)) { msgOpc.textContent = 'E-mail inválido.'; return; }
            salvarOpc.disabled = true;
            const s = getSessao() || {};
            const r = await chamarConta({ action: 'salvar_identificadores', whatsapp: s.whatsapp, sessao: s.sessao, cpf: inCpf.value, email: inEmail.value });
            salvarOpc.disabled = false;
            if (r && r.ok) { if (r.usuario) usuario = r.usuario; desenhar(); return; }
            msgOpc.textContent = (r && r.erro) || 'Não consegui salvar agora.';
          });
          [cx.firstChild, inEmail, inCpf, msgOpc, salvarOpc].forEach((n) => cx.appendChild(n));
          corpo.appendChild(cx);
        }
        if (window.TKFotoCliente) corpo.appendChild(TKFotoCliente.bloco());
        const sair = el('button', { type: 'button', className: 'conta-secundario', id: 'conta-sair', text: 'Sair da conta' });
        // v7.86.0: sair/trocar vale para todas as telas do aparelho (as outras abas se atualizam; no app, sai também das Mensagens).
        const sairDeTudo_ = () => { limparSessao(); if (window.TKUsuarioCache) TKUsuarioCache.limpar(); try { if (window.TKAndroid && typeof TKAndroid.sairConta === 'function') TKAndroid.sairConta(); } catch (e) {} usuario = null; definirEquipe_(null); atualizarBotao(); };
        const trocar = el('button', { type: 'button', className: 'conta-secundario', id: 'conta-trocar', text: 'Trocar de conta' });
        trocar.addEventListener('click', () => { if (!confirm('Trocar de conta? Você sai desta conta em todas as telas deste aparelho e entra com outra.')) return; sairDeTudo_(); aba = 'entrar'; desenhar(); });
        sair.addEventListener('click', () => { sairDeTudo_(); fecharConta_(); });
        corpo.appendChild(trocar); corpo.appendChild(sair);
        return;
      }
      corpo.appendChild(el('h2', { id: 'conta-titulo', text: 'Minha conta' }));
      corpo.appendChild(el('p', { text: 'Entre para guardar seus favoritos e sua seleção e vê-los em qualquer aparelho. Você continua podendo navegar sem conta.' }));
      const abas = el('div', { className: 'conta-abas tk-abas' }); abas.setAttribute('role', 'tablist'); abas.setAttribute('aria-label', 'Entrar ou criar conta');
      [['entrar', 'Entrar'], ['criar', 'Criar conta']].forEach(([id, rotulo]) => {
        const b = el('button', { type: 'button', text: rotulo }); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(aba === id));
        b.addEventListener('click', () => { aba = id; desenhar(); });
        abas.appendChild(b);
      });
      corpo.appendChild(abas);
      const nome = el('input', { type: 'text', id: 'conta-nome', placeholder: 'Seu nome', autocomplete: 'name' });
      const whats = el('input', aba === 'criar' ? { type: 'tel', id: 'conta-whats', placeholder: 'WhatsApp com DDD', autocomplete: 'username', inputMode: 'tel' } : { type: 'text', id: 'conta-whats', placeholder: 'E-mail, WhatsApp ou CPF', autocomplete: 'username', autocapitalize: 'none', autocorrect: 'off' });
      whats.value = identDigitado_;
      whats.addEventListener('input', () => { identDigitado_ = whats.value; });
      const emailNovo = el('input', { type: 'email', id: 'conta-email', placeholder: 'E-mail (opcional)', autocomplete: 'email' });
      const cpfNovo = el('input', { type: 'text', id: 'conta-cpf', placeholder: 'CPF (opcional)' });
      if (window.TKConta) TKConta.ligarCpf(cpfNovo);
      const senha = el('input', { type: 'password', id: 'conta-senha', placeholder: aba === 'criar' ? 'Crie uma senha (mín. 8)' : 'Senha', autocomplete: aba === 'criar' ? 'new-password' : 'current-password' });
      if (aba === 'criar') corpo.appendChild(nome);
      corpo.appendChild(whats); corpo.appendChild(senha);
      if (aba === 'criar' && window.TKConta && TKConta.ligarSenha) TKConta.ligarSenha(senha);
      if (aba === 'criar') {
        corpo.appendChild(emailNovo); corpo.appendChild(cpfNovo);
        corpo.appendChild(el('p', { className: 'conta-opc-txt', text: 'E-mail e CPF são opcionais. Se quiser informar, você poderá entrar também por eles e recuperar a senha sozinho(a) se esquecer.' }));
      }
      corpo.appendChild(el('div', { className: 'conta-erro', id: 'conta-erro', text: erro || '' }));
      const ok = el('button', { type: 'button', className: 'conta-principal', id: 'conta-ok', text: aba === 'criar' ? 'Criar conta' : 'Entrar' });
      async function enviar() {
        const erroEl = document.getElementById('conta-erro');
        if (!whats.value || !senha.value || (aba === 'criar' && !nome.value.trim())) { erroEl.textContent = 'Preencha todos os campos.'; return; }
        if (aba === 'criar' && !/^(55)?0?[1-9]{2}9?\d{8}$/.test(whats.value.replace(/\D/g, ''))) { erroEl.textContent = 'Confira o WhatsApp: coloque o DDD e o número completo. Exemplo: 88 99999-9999.'; whats.focus(); return; }
        if (aba === 'criar' && senha.value.length < 8) { erroEl.textContent = 'A senha precisa ter pelo menos 8 caracteres.'; senha.focus(); return; }
        if (aba === 'criar' && cpfNovo.value && window.TKConta && !TKConta.cpfValido(cpfNovo.value)) { erroEl.textContent = 'CPF inválido. Confira os 11 números (ou deixe em branco).'; return; }
        ok.disabled = true; const rotulo = ok.textContent; ok.textContent = 'Aguarde…';
        const r = aba === 'criar' ? await registrarClienteApi(nome.value.trim(), whats.value, senha.value, { cpf: cpfNovo.value, email: emailNovo.value }) : await entrarComSenha(whats.value, senha.value);
        ok.disabled = false; ok.textContent = rotulo;
        if (r && r.contaExiste && window.TKConta) {
          erroEl.textContent = '';
          TKConta.avisoContaExiste(corpo, { aoEntrar: () => { aba = 'entrar'; desenhar(); }, aoRecuperar: () => abrirRecuperar_(whats.value) });
          return;
        }
        if (!r || !r.ok || !r.usuario) { erroEl.textContent = (r && r.erro) || 'Não foi possível agora. Tente de novo.'; return; }
        depoisDeEntrar(r.usuario);
      }
      ok.addEventListener('click', enviar);
      senha.addEventListener('keydown', (e) => { if (e.key === 'Enter') enviar(); });
      corpo.appendChild(ok);
      if (aba === 'entrar') {
        const esq = el('button', { type: 'button', className: 'conta-secundario', id: 'conta-esqueci', text: 'Esqueci a senha' });
        esq.addEventListener('click', () => abrirRecuperar_(whats.value));
        corpo.appendChild(esq);
      }
    }
    function abrirRecuperar_(ident) {
      if (!window.TKConta) return;
      TKConta.abrirRecuperar({ identificador: ident, chamar: chamarConta, aoEntrar: (r) => { salvarSessao(r.usuario.whatsapp, r.sessao); depoisDeEntrar(r.usuario); } });
    }

    btn.addEventListener('click', () => { desenhar(); abrirConta_(); });
    document.getElementById('conta-fechar').addEventListener('click', () => fecharConta_());
    ov.addEventListener('click', (e) => { if (e.target === ov) fecharConta_(); });

    // só aparece se o backend já tem contas; catálogo antigo segue exatamente como era
    // v7.50.0: quem entrou na Gestão (ou aqui) aparece logado NA HORA, com o "quem é você" guardado para esta mesma sessão (sessao-rapida.js);
    // a conferência com o servidor corre em paralelo com a versão e corrige se a sessão não valer mais.
    (async () => {
      const guardado = window.TKUsuarioCache ? TKUsuarioCache.ler() : null;
      if (guardado) { usuario = guardado; btn.style.display = ''; atualizarBotao(); }
      const pU = getSessao() ? conferirSessao().catch(() => ({ semRede: true })) : Promise.resolve(null);
      const v = await versaoServidor();
      if (!v || !v.acessos) return;
      btn.style.display = '';
      const u = await pU;
      if (u && !u.semRede) { usuario = u; if (window.TKUsuarioCache) TKUsuarioCache.gravar(u); definirEquipe_(usuario); atualizarBotao(); sincronizar(); }
      else if (!u) {     // sessão acabou: tira o ✕ e o "logado" que foram mostrados antes da conferência
        if (guardado) { usuario = null; if (window.TKUsuarioCache) TKUsuarioCache.limpar(); atualizarBotao(); avisoEquipe_('Sua sessão terminou neste aparelho. Entre de novo para continuar.'); }
        definirEquipe_(null);
      }
    })();
  })(); } catch (erroConta) { console.warn('Conta de cliente indisponível:', erroConta); }

  // ✕ da equipe aparece na hora (palpite do último acesso deste aparelho); a conferência de verdade vem do servidor e corrige se preciso.
  try { if (getSessao() && localStorage.getItem('tk_equipe_dica_v1') === '1') { equipe_.pode = true; document.body.classList.add('equipe-x'); } } catch (e) {}
  ligarPedidoNaPagina();
  carregarCatalogo();
  abrirJanelasDaURL_();
  // Configuração pública do painel (Pixel da Meta, sinônimos de busca). Backend antigo => nada muda.
  (async () => {
    try {
      const cfg = await configPublica();
      if (Array.isArray(cfg.sinonimos) && cfg.sinonimos.length) { sinonimosMapa_ = montarSinonimos(SINONIMOS_PADRAO.concat(cfg.sinonimos)); if (produtos.length) aplicarFiltros(); }
      if (cfg.pixelId && window.TKMeta) TKMeta.iniciar(cfg.pixelId);
    } catch (e) {}
  })();

/* v3.0 — filtros recolhíveis (só a busca fica visível ao rolar) */
(function () {
  const f = document.getElementById('filtros');
  const busca = document.getElementById('busca');
  const btn = document.getElementById('btn-filtros-toggle');
  const badge = document.getElementById('badge-filtros');
  if (!f || !busca || !btn) return;
  let ultimoY = window.scrollY, yAbertura = 0;
  const CELULAR = window.matchMedia('(max-width: 600px)').matches;   // no celular os produtos vêm primeiro: filtros ficam na gaveta (botão Filtros)

  function contarAtivos() {
    let n = f.querySelectorAll('.filtros-extras .chip.selecionado').length;
    if (document.getElementById('preco-min').value) n++;
    if (document.getElementById('preco-max').value) n++;
    return n;
  }
  function atualizarBadge() {
    const n = contarAtivos();
    badge.hidden = !n; badge.textContent = n;
  }
  // v6.5: no celular o menu é um PAINEL de tela cheia (rolagem própria, topo e rodapé fixos); no computador continua sendo a gaveta.
  const painel_ = () => window.matchMedia('(max-width: 600px)').matches;
  const extras_ = document.getElementById('filtros-extras');
  let voltarFoco_ = null, pjFiltros_ = null;
  function abrir() {
    yAbertura = window.scrollY; f.classList.add('aberto'); btn.setAttribute('aria-expanded', 'true');
    if (painel_() && extras_) {
      document.documentElement.classList.add('tk-travado');
      extras_.setAttribute('role', 'dialog'); extras_.setAttribute('aria-modal', 'true'); extras_.setAttribute('aria-label', 'Filtros');
      voltarFoco_ = document.activeElement;
      if (window.TKCamadas && !TKCamadas.aberta('filtros-painel')) TKCamadas.empilhar('filtros-painel', fecharNoCore_);
      /* Tab preso dentro do painel e foco devolvido ao fechar (TKJanela, a11y.js) */
      if (window.TKJanela && !pjFiltros_) pjFiltros_ = TKJanela.prender(extras_, { papel: false, devolver: false, camada: 'filtros-painel', fechar: () => fechar(), foco: '#fx-fechar' });
      const x = document.getElementById('fx-fechar'); if (x) setTimeout(() => x.focus({ preventScroll: true }), 30);
    }
  }
  function fecharNoCore_() {
    f.classList.remove('aberto'); btn.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('tk-travado');
    if (extras_) { extras_.removeAttribute('role'); extras_.removeAttribute('aria-modal'); extras_.removeAttribute('aria-label'); }
    try { if (voltarFoco_ && voltarFoco_.focus && document.contains(voltarFoco_)) voltarFoco_.focus({ preventScroll: true }); } catch (e) {}
    voltarFoco_ = null;
    if (pjFiltros_) { pjFiltros_.soltar(); pjFiltros_ = null; }
  }
  // abre sozinho ao procurar e fecha ao sair (só se foi aberto por esta busca)
  let autoAberto = false;
  busca.addEventListener('focus', () => { if (!painel_() && !f.classList.contains('aberto')) { abrir(); autoAberto = true; } });   // no celular digitar NÃO abre o painel: os resultados aparecem atrás do teclado
  f.addEventListener('focusout', () => { setTimeout(() => { if (autoAberto && !f.contains(document.activeElement)) { fechar(); autoAberto = false; } }, 250); });
  btn.addEventListener('click', () => { autoAberto = false; }, true);
  function fechar() { if (window.TKCamadas && TKCamadas.aberta('filtros-painel')) TKCamadas.desempilhar('filtros-painel'); else fecharNoCore_(); }
  function compactar(sim) {
    if (sim === f.classList.contains('compacto')) return;
    f.classList.toggle('compacto', sim);
    if (sim) { fechar(); atualizarBadge(); } else { f.classList.remove('aberto'); btn.setAttribute('aria-expanded', 'true'); }
  }

  // v6.4: rolar DENTRO do menu (muitas categorias/cores) não pode fechá-lo: o fim da rolagem do menu "vaza" para a página e parecia rolagem da loja.
  let mexeuNoMenu = 0;
  ['pointerdown', 'touchstart', 'touchmove', 'wheel', 'click'].forEach(ev => f.addEventListener(ev, () => { mexeuNoMenu = Date.now(); }, { passive: true }));
  window.addEventListener('scroll', () => {
    const y = window.scrollY, descendo = y > ultimoY;
    ultimoY = y;
    if (f.classList.contains('aberto') && (painel_() || Date.now() - mexeuNoMenu < 2500 || f.querySelector('details[open]'))) { yAbertura = y; return; }
    if (f.classList.contains('compacto')) {
      if (y < 60 && !CELULAR) compactar(false);                       // computador: voltou ao topo, filtros completos de novo
      else if (f.classList.contains('aberto') && Math.abs(y - yAbertura) > 140 && document.activeElement !== busca) fechar();
    } else if (y > 230 && descendo) {
      compactar(true);                                                // rolou para ver as fotos: recolhe
    }
  }, { passive: true });

  if (CELULAR) compactar(true);
  busca.addEventListener('focus', () => { if (!painel_() && f.classList.contains('compacto')) abrir(); });
  btn.addEventListener('click', () => { f.classList.contains('aberto') ? fechar() : abrir(); });
  // tocar fora da barra fecha a gaveta
  document.addEventListener('pointerdown', (ev) => {
    if (!painel_() && f.classList.contains('compacto') && f.classList.contains('aberto') && !ev.target.closest('#filtros')) fechar();
  });
  /* Esc só fecha os filtros quando eles são a janela do topo (outra janela aberta por cima fica com o Esc dela) */
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape') return;
    if (window.TKCamadas && TKCamadas.total() > 0) { const st = window.history.state; if (!(st && st.overlay === 'filtros-painel')) return; }
    fechar();
  });
  ['fx-fechar', 'fx-ver'].forEach(id => { const b = document.getElementById(id); if (b) b.addEventListener('click', fechar); });
  // X dentro do campo: apaga o que foi digitado de uma vez (v6.4)
  const bX = document.getElementById('busca-limpar');
  if (bX) {
    const mostrarX = () => { bX.hidden = !busca.value; };
    busca.addEventListener('input', mostrarX);
    bX.addEventListener('click', () => { busca.value = ''; mostrarX(); busca.dispatchEvent(new Event('input', { bubbles: true })); busca.focus(); });
    setInterval(mostrarX, 700);   // cobre a busca preenchida por voz, link ou "Limpar filtros"
  }
  // Enter na busca: fecha o teclado e mostra os resultados
  busca.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { busca.blur(); if (f.classList.contains('compacto')) fechar(); } });
  f.addEventListener('click', () => setTimeout(atualizarBadge, 0));
  f.addEventListener('input', atualizarBadge);
})();

/* ===================== v4.27/v4.33: vida da seleção — ao tentar sair (botão voltar): "Libera / Segura"; ao CHEGAR (ou voltar depois de um bom tempo): "Você já tinha uma seleção — manter ou começar do zero?" ===================== */
(function () {
  if (!window.TK_SEL_PLACAS) return;   // v6.3: sem janelas de "manter/liberar"; a seleção dura 24 h e a barra fixa limpa com Desfazer. Ligue TK_SEL_PLACAS só para reativar o comportamento antigo (testes).
  let guardaAtiva = false, sairDepois = false, limparUrl_ = false, destino_ = '', modoVolta_ = false;   // modoVolta_ = placa de CHEGADA (outro momento)
  const CH_SAIU = 'tk_sel_saiu_v1', CH_DECIDIU = 'tk_sel_decidiu_v1', CH_CHEGOU = 'tk_sel_chegada_v1';   // CH_CHEGOU (sessionStorage): já perguntou nesta visita
  const TXT_PADRAO = { titulo: 'Antes de sair…', segura: '\u{1F9E1} Segura minha seleção, volto já já', libera: 'Libera a seleção', fica: 'Continuar vendo a loja' };
  const temSelecao_ = () => getSacola().length > 0 || !!selecaoFixa;
  const nSelecao_ = () => getSacola().length || (selecaoFixa ? selecaoFixa.length : 0);
  const voltaMs_ = () => (typeof window.TK_SEL_VOLTA_MS === 'number' ? window.TK_SEL_VOLTA_MS : 600000);
  function atualizarTudo_() { try { atualizarSacolaHeader_(); if (window.tkSincronizarCards) window.tkSincronizarCards(); atualizarBarraFiltros_(); } catch (e) {} }
  const deixar_ = () => setTimeout(() => { try { history.back(); } catch (e) {} }, 0);
  const irPara_ = (url) => { try { location.assign(url); } catch (e) { location.href = url; } };

  // A entrada-guarda precisa ser criada DENTRO de um toque/clique (o Chrome ignora, no "voltar", entradas criadas sem interação).
  // Só arma com a tela livre (nenhuma janela aberta) e quando há seleção; o "voltar" então cai nela e mostra a placa em vez de sair.
  function armarGuarda_() {
    if (guardaAtiva || !temSelecao_() || TKCamadas.total() > 0) return;
    guardaAtiva = TKCamadas.empilhar('guarda-sair-sel', () => {
      guardaAtiva = false;
      if (!temSelecao_()) { deixar_(); return; }   // a pessoa já limpou: o "voltar" segue o caminho normal
      setTimeout(mostrarPlaca_, 0);                // fora do popstate (a pilha ainda está sendo esvaziada)
    });
  }
  document.addEventListener('click', (e) => { if (sairDepois || (e.target && e.target.closest && e.target.closest('#overlay-sair-sel'))) return; setTimeout(armarGuarda_, 0); }, true);   // cliques da própria placa não rearmam (corriam com o fechamento)

  // v4.33: NÃO interrompe mais o toque em links (o celular também não deixa mostrar nada ao minimizar; o Pablo pediu coerência): a pergunta vem na CHEGADA.

  function textos_(t) {
    document.getElementById('sair-sel-titulo').textContent = t.titulo;
    document.getElementById('sair-sel-segura').textContent = t.segura;
    document.getElementById('sair-sel-libera').textContent = t.libera;
    const f = document.getElementById('sair-sel-fica'); f.textContent = t.fica; f.hidden = !t.fica;   // na chegada só há 2 escolhas (manter / começar do zero)
  }
  function mostrarPlaca_(op) {
    op = (op && typeof op === 'object' && !op.type) ? op : {};   // chamado por setTimeout/evento sem opções
    if (!temSelecao_() || TKCamadas.aberta('overlay-sair-sel')) return false;
    destino_ = op.destino || ''; modoVolta_ = !!op.volta;
    const n = nSelecao_(), doLink = !getSacola().length && !!selecaoFixa;
    const pecas = n === 1 ? '1 produto' : n + ' produtos';
    if (modoVolta_) {
      textos_({ titulo: 'Você já tinha uma seleção \u{1F9E1}', segura: '\u{1F9E1} Manter minha seleção', libera: 'Começar do zero', fica: '' });
      document.getElementById('sair-sel-txt').textContent = (doLink ? 'Separamos ' + pecas + ' para você de outro momento.' : 'Você deixou ' + pecas + ' separada' + (n === 1 ? '' : 's') + ' de outro momento.') + ' Quer manter ou começar do zero?';
    } else {
      textos_(TXT_PADRAO);
      document.getElementById('sair-sel-txt').textContent = (doLink ? 'Separamos ' + pecas + ' para você.' : 'Você separou ' + pecas + '.') + ' Quer que eu segure essa seleção?';
    }
    abrirComHistorico_('overlay-sair-sel');
    setTimeout(() => { const b = document.getElementById('sair-sel-segura'); if (b) b.focus(); }, 60);
    return true;
  }
  function fecharPlaca_(sair) { sairDepois = !!sair; fecharComHistorico_('overlay-sair-sel'); }
  function decidiu_() { try { localStorage.setItem(CH_DECIDIU, String(Date.now())); localStorage.removeItem(CH_SAIU); } catch (e) {} }

  document.getElementById('sair-sel-segura').addEventListener('click', () => {
    if (modoVolta_) {
      const n = getSacola().length; tkSelSoltarSegura_(); try { tkSelAtiv_(getSacola()); } catch (e) {} decidiu_();   // manter = volta a valer o prazo normal, contado de agora
      avisoEquipe_('Mantive ' + (n === 1 ? 'seu produto' : 'suas ' + n + ' produtos') + ' \u{1F9E1}');
      fecharPlaca_(false); return;
    }
    tkSelSegurar_(); decidiu_();
    avisoEquipe_('Guardei sua seleção por 3 horas. Até já! \u{1F9E1}');
    fecharPlaca_(true);
  });
  document.getElementById('sair-sel-libera').addEventListener('click', () => {
    if (getSacola().length) limparSacola();
    if (selecaoFixa || modoLink_) { limparUrl_ = true; document.getElementById('btn-limpar').click(); modoLink_ = false; }
    decidiu_(); atualizarTudo_();
    if (modoVolta_) avisoEquipe_('Pronto, começando do zero \u{1F9E1}');
    fecharPlaca_(!modoVolta_);
  });
  document.getElementById('sair-sel-fica').addEventListener('click', () => fecharPlaca_(false));
  document.getElementById('overlay-sair-sel').addEventListener('click', (e) => { if (e.target.id === 'overlay-sair-sel') fecharPlaca_(false); });

  document.addEventListener('tk:camada-fechada', (e) => {
    if (!e.detail || e.detail.chave !== 'overlay-sair-sel') return;
    if (limparUrl_) { limparUrl_ = false; try { history.replaceState(history.state, '', location.pathname); } catch (er) {} }
    const dest = destino_, sair = sairDepois;
    destino_ = ''; sairDepois = false; modoVolta_ = false; textos_(TXT_PADRAO);
    if (sair) { if (dest) irPara_(dest); else deixar_(); }
  });

  // v4.28 — MINIMIZAR / trocar de app: o navegador não deixa mostrar nada na hora (a página é congelada), então anotamos que a pessoa saiu e,
  // quando ela VOLTAR depois de um tempinho (45 s) com seleção ainda guardada, a placa aparece ("Que bom que você voltou… segura?").
  // Não anota se ela acabou de escolher Segura/Libera (já decidiu) nem quando não há seleção.
  function marcarSaida_() {
    try {
      if (!temSelecao_()) return;
      const d = parseInt(localStorage.getItem(CH_DECIDIU) || '0', 10);
      if (Date.now() - d < 15000) return;
      localStorage.setItem(CH_SAIU, String(Date.now()));
    } catch (e) {}
  }
  function verVolta_() {
    try {
      const t = parseInt(localStorage.getItem(CH_SAIU) || '0', 10);
      if (!t) return;
      localStorage.removeItem(CH_SAIU);
      if (Date.now() - t < voltaMs_() || !temSelecao_()) return;
      if (TKCamadas.total() > (guardaAtiva ? 1 : 0)) return;   // há outra janela aberta (ex.: pedido em andamento): não atrapalha
      mostrarPlaca_({ volta: true });
    } catch (e) {}
  }
  // Voltou para a aba/app: a seleção pode ter vencido enquanto estava fora; se ainda existe, mostra a placa de "volta".
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { marcarSaida_(); return; }
    if (tkSelExpirar_()) atualizarTudo_();
    verVolta_();
  });
  window.addEventListener('pagehide', marcarSaida_);
  // v4.33 — CHEGADA: ao abrir o site (uma vez por visita) com uma seleção de OUTRO momento guardada, pergunta "manter ou começar do zero?".
  // Não pergunta se a pessoa acabou de mexer na seleção (é a mesma visita: trocou de página, recarregou), se chegou por link de seleção
  // (a seleção do link é outra coisa) nem com outra janela aberta. A escolha "Segura" de antes (3 h) também passa por aqui.
  function verChegada_() {
    try { if (sessionStorage.getItem(CH_CHEGOU)) return; sessionStorage.setItem(CH_CHEGOU, '1'); } catch (e) {}
    try {
      if (!getSacola().length || selecaoFixa || modoLink_) return;
      if (document.visibilityState !== 'visible' || TKCamadas.total() > 0) return;
      const ativ = parseInt(localStorage.getItem('tk_sel_ativ_v1') || '0', 10);
      if (ativ && Date.now() - ativ < 120000) return;
      localStorage.removeItem(CH_SAIU);
      mostrarPlaca_({ volta: true });
    } catch (e) {}
  }
  setTimeout(verChegada_, typeof window.TK_SEL_CHEGADA_MS === 'number' ? window.TK_SEL_CHEGADA_MS : 1400);
  // O navegador (Android) pode ter fechado a aba em segundo plano e restaurado a visita: vale a mesma regra do "voltar depois de um tempo".
  try { if (localStorage.getItem(CH_SAIU)) setTimeout(() => { if (document.visibilityState === 'visible') verVolta_(); }, 1800); } catch (e) {}
  window.tkSelTeste_ = { mostrarPlaca: mostrarPlaca_, armar: armarGuarda_, verVolta: verVolta_, marcarSaida: marcarSaida_, verChegada: verChegada_ };
})();

/* ===================== v4.27: sugestões enquanto digita + sinônimos ("não achei igual, mas tem…") ===================== */
(function () {
  const busca = document.getElementById('busca'), lista = document.getElementById('sugestoes-busca');
  if (!busca || !lista) return;
  const PARAR = new Set(['de', 'da', 'do', 'das', 'dos', 'para', 'com', 'sem', 'em', 'e', 'a', 'o', 'um', 'uma', 'por', 'no', 'na']);
  let vocabRef_ = null, vocab_ = [], itens_ = [], ativo_ = -1, tReal_ = 0;

  function vocabulario_() {
    if (vocabRef_ === produtos && vocab_.length) return vocab_;
    const mapa = new Map();
    const guardar = (rotulo, peso) => {
      const k = semAcentoBusca(rotulo).trim();
      if (k.length < 3 || PARAR.has(k)) return;
      const e = mapa.get(k);
      if (e) e.peso += peso; else mapa.set(k, { k, rotulo: String(rotulo).trim().toLowerCase(), peso });
    };
    produtos.forEach((p) => {
      String(p.Nome || '').split(/[^A-Za-zÀ-ÿ]+/).forEach((w) => guardar(w, 2));
      [p.Categoria, p.Genero, textoPlano(p.Cores)].forEach((campo) => listaDeTags(campo).forEach((t) => {
        guardar(t, 3);                                           // a categoria inteira ("vestido longo")
        String(t).split(/[^A-Za-zÀ-ÿ]+/).forEach((w) => guardar(w, 1));
      }));
    });
    vocabRef_ = produtos; vocab_ = Array.from(mapa.values());
    return vocab_;
  }
  const contar_ = (frase) => { const t = termosDaBusca(frase); return t.length ? produtos.filter((p) => casaBusca(p, t)).length : 0; };
  const trocar_ = (termos, i, novo) => termos.map((t, j) => (j === i ? novo : t)).join(' ');
  function parecidos_(t) {                                      // sinônimos nos dois sentidos (camisa→camiseta e camiseta→camisa)
    const ida = sinonimosMapa_[t] || [], volta = Object.keys(sinonimosMapa_).filter((k) => (sinonimosMapa_[k] || []).includes(t));
    return Array.from(new Set(ida.concat(volta)));
  }

  /** Devolve { aviso, itens:[{texto, qtd, tipo}] } para o que a pessoa digitou até agora. */
  function sugerir_(txt) {
    const termos = termosDaBusca(txt);
    if (!termos.length || semAcentoBusca(txt).trim().length < 2 || !produtos.length) return { aviso: '', itens: [] };
    const itens = [], vistos = new Set();
    const por = (texto, tipo) => {
      const k = semAcentoBusca(texto).trim();
      if (!k || vistos.has(k) || k === semAcentoBusca(txt).trim()) return;
      const qtd = contar_(texto); if (!qtd) return;
      vistos.add(k); itens.push({ texto, qtd, tipo });
    };
    // 1) completar a última palavra com o que existe na loja
    const ult = termos[termos.length - 1], antes = termos.slice(0, -1).join(' '), tudo = semAcentoBusca(txt).trim();
    vocabulario_().filter((e) => (e.k.startsWith(ult) && e.k !== ult) || (e.k.includes(' ') && e.k.startsWith(tudo) && e.k !== tudo))
      .sort((a, b) => b.peso - a.peso || a.k.length - b.k.length)
      .slice(0, 14).forEach((e) => { if (itens.length < 6) por(e.k.includes(' ') && e.k.startsWith(tudo) ? e.rotulo : (antes ? antes + ' ' : '') + e.rotulo, 'completa'); });
    // 2) nada IGUAL (a grade até acha parecido por tolerância, mas a pessoa merece saber): aponta sinônimos que TÊM peças e "você quis dizer"
    const existe_ = (t) => produtos.some((p) => indiceDe(p).texto.includes(t));
    const faltam = termos.map((t, i) => ({ t, i })).filter((x) => x.t.length >= 3 && !existe_(x.t));
    let aviso = '';
    if (faltam.length) {
      aviso = 'Não achei “' + txt.trim() + '” igual.';
      const extras = [];
      faltam.forEach(({ t, i }) => parecidos_(t).forEach((alt) => { const f = trocar_(termos, i, alt), q = contar_(f); if (q) extras.push({ texto: f, qtd: q, tipo: 'sinonimo' }); }));
      faltam.forEach(({ t, i }) => { if (t.length >= 4) vocabulario_().forEach((e) => { if (e.k !== t && !e.k.includes(' ') && umaLetraDeDiferenca(t, e.k)) { const f = trocar_(termos, i, e.rotulo), q = contar_(f); if (q) extras.push({ texto: f, qtd: q, tipo: 'quis' }); } }); });
      extras.sort((a, b) => (a.tipo === b.tipo ? b.qtd - a.qtd : (a.tipo === 'quis' ? -1 : 1))).forEach((x) => { const k = semAcentoBusca(x.texto).trim(); if (itens.length < 8 && !vistos.has(k)) { vistos.add(k); itens.push(x); } });
      if (!itens.length) aviso += ' Tente outra palavra ou chame a gente no WhatsApp.';
      else aviso += ' Mas temos:';
    }
    return { aviso, itens };
  }

  function fechar_() { lista.hidden = true; lista.textContent = ''; itens_ = []; ativo_ = -1; busca.setAttribute('aria-expanded', 'false'); busca.removeAttribute('aria-activedescendant'); }
  /* v7.7 — painel de busca interativo: peças com foto, categorias, "refinar" por gênero/tamanho/cor e ajuda da loja.
     Tudo só REUSA os filtros que já existem (mesmos conjuntos e mesma aplicarFiltros). */
  const FACETAS_ = [
    { id: 'cat', rot: 'Categoria', conj: () => filtroCategorias, tags: (p) => listaDeTags(p.Categoria), box: 'chips-categoria', disp: () => categoriasDisponiveis, res: 'resumo-categoria' },
    { id: 'gen', rot: 'Para quem', conj: () => filtroGeneros, tags: (p) => listaDeTags(p.Genero), box: 'chips-genero', disp: () => generosDisponiveis, res: 'resumo-genero' },
    { id: 'tam', rot: 'Tamanho', conj: () => filtroTamanhos, tags: (p) => tagsTamanhoCliente_(p).filter((t) => !/consult/i.test(t)), box: 'chips-tamanho', disp: () => tamanhosDisponiveis, res: 'resumo-tamanho' },
    { id: 'cor', rot: 'Cor', conj: () => filtroCores, tags: (p) => listaDeTags(textoPlano(p.Cores)), box: 'chips-cor', disp: () => coresDisponiveis, res: 'resumo-cor' },
    { id: 'tec', rot: 'Tecido', conj: () => filtroTecidos, tags: (p) => window.TKTecido ? TKTecido.lista(p) : [], box: 'chips-tecido', disp: () => tecidosDisponiveis, res: 'resumo-tecido' }
  ];
  const novoEl_ = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  function pecasDaBusca_(txt) {
    const t = termosDaBusca(txt);
    return t.length ? produtos.filter((p) => !estaEsgotado(p) && casaBusca(p, t)) : [];
  }
  function alternarFiltro_(f, valor) {
    const c = f.conj(); if (c.has(valor)) c.delete(valor); else c.add(valor);
    try { renderizarChipsFiltro(f.box, f.disp(), c, f.res); } catch (e) {}
    aplicarFiltros();
    pintar_(true);
  }
  function irParaGrade_() { const g = document.getElementById('grid'); if (g) g.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  function aplicarBusca_(texto) {
    busca.value = texto; fechar_(); aplicarFiltros();
    busca.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    busca.blur(); irParaGrade_();
  }
  // v7.19: só as opções ficam dentro da lista (role=listbox); botões de refinar e o link do WhatsApp ficam fora dela (antes eram filhos inválidos da lista)
  let opc_ = null;
  function opcoes_() { if (!opc_) { opc_ = novoEl_('div', 'sug-opcoes'); opc_.id = 'sugestoes-opcoes'; opc_.setAttribute('role', 'listbox'); opc_.setAttribute('aria-label', 'Sugestões de busca'); lista.appendChild(opc_); } return opc_; }
  function secao_(titulo, fora) { const a = novoEl_('div', 'sug-aviso', titulo); a.setAttribute('role', 'presentation'); (fora ? lista : opcoes_()).appendChild(a); }
  function linha_(it) {
    const i = itens_.length; itens_.push(it);
    const d = novoEl_('div', 'sug-item' + (it.foto !== undefined ? ' sug-peca' : '')); d.id = 'sug-' + i; d.setAttribute('role', 'option'); d.setAttribute('aria-selected', 'false'); d.dataset.i = String(i);
    if (it.foto !== undefined) {
      const im = document.createElement('img'); im.className = 'sug-foto'; im.alt = ''; im.width = 44; im.height = 55; im.loading = 'lazy';
      try { im.src = fotoMini(it.foto, 120); } catch (e) {}
      d.appendChild(im);
    }
    const col = novoEl_('span', 'sug-col');
    col.appendChild(novoEl_('span', 'sug-txt', (it.tipo === 'sinonimo' ? 'Parecido: ' : it.tipo === 'quis' ? 'Você quis dizer: ' : '') + it.texto));
    if (it.sub) col.appendChild(novoEl_('span', 'sug-sub', it.sub));
    d.appendChild(col);
    if (it.qtd != null) d.appendChild(novoEl_('span', 'sug-qtd', it.qtd === 1 ? '1 produto' : it.qtd + ' produtos'));
    opcoes_().appendChild(d);
  }
  function pintar_(manter) {
    const txt = busca.value;
    if (txt.trim().length < 2) { if (!manter) fechar_(); return; }
    const r = sugerir_(txt), achadas = pecasDaBusca_(txt);
    lista.textContent = ''; itens_ = []; ativo_ = -1; opc_ = null;
    if (r.aviso) { const a = novoEl_('div', 'sug-aviso sug-aviso-topo', r.aviso); a.setAttribute('role', 'presentation'); lista.appendChild(a); }
    // 1) peças que combinam (toque = abre a peça)
    if (achadas.length) {
      secao_('Produtos que combinam');
      achadas.slice(0, 4).forEach((p) => linha_({
        tipo: 'peca', foto: p.Foto_URL || '', texto: (p.Codigo ? p.Codigo + ' · ' : '') + p.Nome,
        sub: ehConsulta(p) ? TEXTO_CONSULTA : 'À vista ' + formatarReal(Number(p.Preco) * (1 - DESCONTO_AVISTA)),
        acao: () => { fechar_(); busca.blur(); abrirDetalhe(p.ID); }
      }));
    }
    // 2) o que mais a pessoa pode querer digitar
    if (r.itens.length) { secao_(achadas.length ? 'Ou busque por' : 'Sugestões'); r.itens.forEach((it) => linha_(it)); }
    // 3) refinar (toque liga/desliga o filtro, a busca continua)
    const grupos = FACETAS_.map((f) => {
      const cont = new Map();
      achadas.forEach((p) => f.tags(p).forEach((t) => cont.set(t, (cont.get(t) || 0) + 1)));
      const ordem = Array.from(cont.entries()).sort((a, b) => (f.id === 'tam' ? compararTamanhos_(a[0], b[0]) : b[1] - a[1])).slice(0, 6);
      f.conj().forEach((v) => { if (!cont.has(v)) ordem.unshift([v, 0]); });
      return { f, ordem };
    }).filter((g) => g.ordem.length > (g.f.id === 'cat' || g.f.id === 'gen' ? 0 : 0));
    // "Ver todas" é opção da lista: vem antes do Refinar (que fica fora da lista)
    if (achadas.length > 4) linha_({ tipo: 'todas', texto: 'Ver os ' + achadas.length + ' produtos de “' + txt.trim() + '”', acao: () => aplicarBusca_(txt.trim()) });
    if (achadas.length && grupos.length) {
      secao_('Refinar a busca', true);
      grupos.forEach(({ f, ordem }) => {
        const lin = novoEl_('div', 'sug-refina'); lin.appendChild(novoEl_('span', 'sug-rot', f.rot));
        ordem.forEach(([v, n]) => {
          const on = f.conj().has(v);
          const b = novoEl_('button', 'sug-chip' + (on ? ' on' : ''), v + (n ? ' · ' + n : '')); b.type = 'button'; b.setAttribute('aria-pressed', String(on));
          b.addEventListener('click', () => alternarFiltro_(f, v));
          lin.appendChild(b);
        });
        lista.appendChild(lin);
      });
    }
    // 4) ações finais
    const zap = novoEl_('a', 'sug-zap', achadas.length ? 'Não é isso? Consulte a loja' : 'Não achou? Consulte a loja sobre “' + txt.trim() + '”');
    zap.href = linkWhatsApp('Olá! Estou procurando: ' + txt.trim()); zap.target = '_blank'; zap.rel = 'noopener';
    lista.appendChild(zap);
    // sem nada igual: oferece caminhos pela loja (categorias mais completas)
    if (!achadas.length && !r.itens.length) {
      const top = new Map();
      produtos.forEach((p) => { if (!estaEsgotado(p)) listaDeTags(p.Categoria).forEach((t) => top.set(t, (top.get(t) || 0) + 1)); });
      const cats = Array.from(top.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6);
      if (cats.length) {
        secao_('Ou veja por categoria', true);
        const lin = novoEl_('div', 'sug-refina');
        cats.forEach(([c, n]) => { const b = novoEl_('button', 'sug-chip', c + ' · ' + n); b.type = 'button'; b.addEventListener('click', () => { busca.value = ''; fechar_(); busca.blur(); const f = FACETAS_[0]; f.conj().clear(); f.conj().add(c); try { renderizarChipsFiltro(f.box, f.disp(), f.conj(), f.res); } catch (e) {} aplicarFiltros(); irParaGrade_(); }); lin.appendChild(b); });
        lista.appendChild(lin);
      }
    }
    // sem nenhuma opção (só o aviso e o WhatsApp) não há lista para o leitor de tela percorrer
    lista.hidden = false; busca.setAttribute('aria-expanded', opc_ ? 'true' : 'false');
  }
  function escolher_(i) {
    const it = itens_[i]; if (!it) return;
    if (it.acao) { it.acao(); return; }
    aplicarBusca_(it.texto);
  }
  function marcar_(i) {
    const els = lista.querySelectorAll('.sug-item'); if (!els.length) return;
    ativo_ = (i + els.length) % els.length;
    els.forEach((e, j) => { e.classList.toggle('ativo', j === ativo_); e.setAttribute('aria-selected', String(j === ativo_)); });
    busca.setAttribute('aria-activedescendant', 'sug-' + ativo_);
    els[ativo_].scrollIntoView({ block: 'nearest' });
  }
  busca.setAttribute('role', 'combobox'); busca.setAttribute('aria-autocomplete', 'list'); busca.setAttribute('aria-controls', 'sugestoes-opcoes'); busca.setAttribute('aria-expanded', 'false'); busca.setAttribute('autocomplete', 'off');
  busca.addEventListener('input', () => { clearTimeout(tReal_); tReal_ = setTimeout(pintar_, 120); });
  busca.addEventListener('focus', () => { if (busca.value.trim().length >= 2) pintar_(); });
  busca.addEventListener('blur', () => { setTimeout(fechar_, 160); });
  busca.addEventListener('keydown', (ev) => {
    if (lista.hidden) return;
    if (ev.key === 'ArrowDown') { ev.preventDefault(); marcar_(ativo_ + 1); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); marcar_(ativo_ < 0 ? -1 : ativo_ - 1); }
    else if (ev.key === 'Escape') { fechar_(); }
    else if (ev.key === 'Enter' && ativo_ >= 0 && ev.isTrusted !== false) { ev.preventDefault(); ev.stopImmediatePropagation(); escolher_(ativo_); }
  }, true);
  lista.addEventListener('pointerdown', (ev) => { ev.preventDefault(); });          // não tira o foco do campo antes do toque valer
  lista.addEventListener('click', (ev) => { const d = ev.target.closest('.sug-item'); if (d) escolher_(parseInt(d.dataset.i, 10)); });
  window.tkSugestoes_ = { sugerir: sugerir_ };
})();
