/* 8.12.0 (AUD-0012): "Passagem de turno" na Gestão — SÓ Admin total e SÓ leitura.
 * Junta contagens das filas que já existem (Mensagens, Esteira). Não cria fila nova, não copia texto de conversa e
 * não muda nada para quem não é Admin total (o cartão nem aparece). O servidor também barra (rota /esteira/turno).
 * Sem troca ao carregar: mostra o último resultado guardado NESTE aparelho para ESTA conta e só redesenha se mudou;
 * sem nada guardado, o cartão fica escondido até a resposta chegar.
 * 10/12/2026 (T9): "Loja cheia" — botão para pausar/retomar o atendimento online (o mesmo fluxo das Mensagens, via window.TKLojaCheia;
 * quem pode é decidido no servidor). O estado vem do último guardado das Mensagens neste aparelho e é confirmado em /msg/disjuntor.
 * 13/12/2026: "Atendimento online: Aberto / Fechado" — mesmo jeito, via window.TKExpediente, confirmado em /msg/expediente.
 * 14/12/2026: linha do bom dia da abertura de hoje (quantos saíram, quantas responderam, quantas ainda não). Vem em /esteira/turno
 *   (campo bomDia) só para quem abre/fecha o online, decidido no servidor; guardada no aparelho junto com os outros números. */
(function () {
  'use strict';
  var CHAVE = 'tk_turno_v1:';
  var ultimo = '', pedindo = false, ultimoDados = null;
  function lojaCheia() { try { return (window.TKLojaCheia && TKLojaCheia.estado()) || null; } catch (e) { return null; } }
  function expediente() { try { return (window.TKExpediente && TKExpediente.estado()) || null; } catch (e) { return null; } }
  function horaCurta(iso) { var d = new Date(iso); return isNaN(d) ? '' : d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function linhaLojaCheia(lc) {
    if (!lc || !lc.podeAlternar) return '';
    if (lc.ligado) return '<div class="pt-disj ligado" role="status"><span>Loja cheia: atendimento online pausado desde ' + esc(horaCurta(lc.desde)) + (lc.nome ? ' por ' + esc(lc.nome) : '') + '</span><button type="button" class="pt-bt pri" data-pt="retomar">Retomar o online</button></div>';
    return '<div class="pt-disj"><button type="button" class="pt-bt" data-pt="ligar">Loja cheia: pausar o online</button></div>';
  }
  function linhaExpediente(ex) {
    if (!ex || !ex.podeAlternar) return '';
    if (ex.aberto === false) return '<div class="pt-disj ligado" role="status"><span>Atendimento online fechado' + (ex.nome ? ' por ' + esc(ex.nome) : '') + (ex.desde ? ' às ' + esc(horaCurta(ex.desde)) : '') + '</span><button type="button" class="pt-bt pri" data-pt="exp-abrir">Abrir atendimento online</button></div>';
    return '<div class="pt-disj"><button type="button" class="pt-bt" data-pt="exp-fechar">Fechar atendimento online</button></div>';
  }

  function plural(n, um, varios) { return n + ' ' + (n === 1 ? um : varios); }
  function linhaBomDia(b) {
    if (!b || typeof b.enviados !== 'number') return '';
    var h = horaCurta(b.abriuEm), ab = 'Bom dia de hoje' + (h ? ' (' + esc(h) + ')' : '') + ': ';
    if (!b.enviados) return '<p class="pt-bomdia">' + ab + 'nenhum precisou sair.</p>';
    return '<p class="pt-bomdia">' + ab + esc(plural(b.enviados, 'enviado', 'enviados')) + ' · ' +
      esc(plural(b.responderam, 'respondeu', 'responderam')) + ' · ' + esc(b.semResposta + ' ainda não') + '</p>';
  }

  function usuario() { try { return (typeof usuarioAdmin !== 'undefined') ? usuarioAdmin : null; } catch (e) { return null; } }
  function ehAdminTotal(u) { return !!(u && typeof temPermissao === 'function' && temPermissao(u, 'gerir_acessos')); }
  function dono() { var s = (typeof getSessao === 'function' && getSessao()) || null; return s && s.whatsapp ? String(s.whatsapp).replace(/\D/g, '') : ''; }
  function caixa() { return document.getElementById('passagem-turno'); }
  function num(v) { return v == null ? '—' : String(v); }

  function desenhar(d) {
    var c = caixa(); if (!c || !d) return;
    ultimoDados = d; var lc = lojaCheia(), ex = expediente();
    var assinatura = JSON.stringify([d.esperando, d.semDono, d.retornos, d.incertas, d.fotosVelhas, d.naoAchou, lc && lc.podeAlternar, lc && lc.ligado, lc && lc.desde, lc && lc.nome, ex && ex.podeAlternar, ex && ex.aberto, ex && ex.desde, ex && ex.nome, d.bomDia || null]);
    if (assinatura === ultimo && !c.hidden) return;   // nada mudou: não redesenha
    ultimo = assinatura;
    var met = function (n, txt, quente) {
      return '<div class="pt-met' + (quente && n ? ' quente' : '') + '"><strong>' + num(n) + '</strong><span>' + txt + '</span></div>';
    };
    c.innerHTML =
      '<h2 id="pt-titulo">Passagem de turno</h2>' +
      '<p class="pt-sub">O que está pendente agora. Cada número abre a tela onde ele já existe.</p>' +
      '<div class="pt-grade">' +
        met(d.esperando, 'conversas esperando resposta' + (d.semDono ? ' · ' + d.semDono + ' sem dono' : ''), true) +
        met(d.retornos, 'retornos marcados para as próximas 12 h') +
        met(d.incertas, 'envios sem confirmação nas últimas 24 h', true) +
        met(d.fotosVelhas, 'fotos pendentes há mais de 7 dias', true) +
        met(d.naoAchou, 'produtos "não achei" para conferir') +
      '</div>' +
      linhaExpediente(ex) +
      linhaBomDia(d.bomDia) +
      linhaLojaCheia(lc) +
      '<div class="pt-acoes"><button type="button" class="pt-bt pri" data-pt="mensagens">Abrir Mensagens</button><a class="pt-bt" href="esteira.html">Abrir Esteira</a></div>';
    c.hidden = false;
  }

  function guardado() { var w = dono(); if (!w) return null; try { return JSON.parse(localStorage.getItem(CHAVE + w) || 'null'); } catch (e) { return null; } }

  async function atualizar() {
    var c = caixa(); if (!c) return;
    var u = usuario();
    if (!ehAdminTotal(u)) { c.hidden = true; c.innerHTML = ''; ultimo = ''; return; }
    var g = guardado(); if (g) desenhar(g);
    var s = (typeof getSessao === 'function' && getSessao()) || null;
    if (!s || typeof INSTAGRAM_URL === 'undefined' || pedindo) return;
    pedindo = true; var w = dono();
    try {
      var r = await fetch(INSTAGRAM_URL + '/esteira/turno', { headers: { 'X-TK-Whats': s.whatsapp, 'X-TK-Sessao': s.sessao } });
      var j = await r.json().catch(function () { return null; });
      if (j && j.ok && w && w === dono() && ehAdminTotal(usuario())) {   // conta não mudou durante o pedido
        try { localStorage.setItem(CHAVE + w, JSON.stringify(j)); } catch (e) {}
        desenhar(j);
        atualizarLojaCheia(s, w);
      }
    } catch (e) { /* sem rede: fica o último guardado (ou nada) */ }
    finally { pedindo = false; }
  }

  // Confirma a Loja cheia no servidor (quem pode alternar é decidido lá); redesenha só se mudou (evento tk:loja-cheia).
  async function atualizarLojaCheia(s, w) {
    // admin-mensagens.js (TKLojaCheia/TKExpediente) carrega depois deste arquivo: em aparelho lento, espera a página terminar
    if ((!window.TKLojaCheia || !window.TKExpediente) && document.readyState !== 'complete') { window.addEventListener('load', function () { atualizarLojaCheia(s, w); }, { once: true }); return; }
    if (!window.TKLojaCheia || typeof TKLojaCheia.aplicar !== 'function') return;
    try {
      var r = await fetch(INSTAGRAM_URL + '/msg/disjuntor', { headers: { 'X-TK-Whats': s.whatsapp, 'X-TK-Sessao': s.sessao } });
      var j = await r.json().catch(function () { return null; });
      if (j && j.ok && j.disjuntor && w === dono() && ehAdminTotal(usuario())) TKLojaCheia.aplicar(j.disjuntor);
    } catch (e) { /* sem rede: fica o último guardado */ }
    if (!window.TKExpediente || typeof TKExpediente.aplicar !== 'function') return;
    try {
      var r2 = await fetch(INSTAGRAM_URL + '/msg/expediente', { headers: { 'X-TK-Whats': s.whatsapp, 'X-TK-Sessao': s.sessao } });
      var j2 = await r2.json().catch(function () { return null; });
      if (j2 && j2.ok && j2.expediente && w === dono() && ehAdminTotal(usuario())) TKExpediente.aplicar(j2.expediente);
    } catch (e) { /* sem rede: fica o último guardado */ }
  }
  document.addEventListener('click', function (e) {
    var lc = e.target && e.target.closest && e.target.closest('[data-pt="ligar"],[data-pt="retomar"]');
    if (lc) { if (window.TKLojaCheia) TKLojaCheia.abrir(lc.getAttribute('data-pt')); return; }
    var ex = e.target && e.target.closest && e.target.closest('[data-pt="exp-fechar"],[data-pt="exp-abrir"]');
    if (ex) { if (window.TKExpediente) TKExpediente.abrir(ex.getAttribute('data-pt') === 'exp-abrir' ? 'abrir' : 'fechar'); return; }
    var b = e.target && e.target.closest && e.target.closest('[data-pt="mensagens"]'); if (!b) return;
    var m = document.getElementById('btn-abrir-mensagens'); if (m) m.click();
  });
  window.addEventListener('tk:usuario-admin', atualizar);
  window.addEventListener('tk:loja-cheia', function () { if (ultimoDados && ehAdminTotal(usuario())) desenhar(ultimoDados); });
  window.addEventListener('tk:expediente', function () { if (ultimoDados && ehAdminTotal(usuario())) desenhar(ultimoDados); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') atualizar(); });
  if (usuario()) atualizar();
})();
