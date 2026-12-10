/* 8.12.0 (AUD-0012): "Passagem de turno" na Gestão — SÓ Admin total e SÓ leitura.
 * Junta contagens das filas que já existem (Mensagens, Esteira). Não cria fila nova, não copia texto de conversa e
 * não muda nada para quem não é Admin total (o cartão nem aparece). O servidor também barra (rota /esteira/turno).
 * Sem troca ao carregar: mostra o último resultado guardado NESTE aparelho para ESTA conta e só redesenha se mudou;
 * sem nada guardado, o cartão fica escondido até a resposta chegar. */
(function () {
  'use strict';
  var CHAVE = 'tk_turno_v1:';
  var ultimo = '', pedindo = false;

  function usuario() { try { return (typeof usuarioAdmin !== 'undefined') ? usuarioAdmin : null; } catch (e) { return null; } }
  function ehAdminTotal(u) { return !!(u && typeof temPermissao === 'function' && temPermissao(u, 'gerir_acessos')); }
  function dono() { var s = (typeof getSessao === 'function' && getSessao()) || null; return s && s.whatsapp ? String(s.whatsapp).replace(/\D/g, '') : ''; }
  function caixa() { return document.getElementById('passagem-turno'); }
  function num(v) { return v == null ? '—' : String(v); }

  function desenhar(d) {
    var c = caixa(); if (!c || !d) return;
    var assinatura = JSON.stringify([d.esperando, d.semDono, d.retornos, d.incertas, d.fotosVelhas, d.naoAchou]);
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
      }
    } catch (e) { /* sem rede: fica o último guardado (ou nada) */ }
    finally { pedindo = false; }
  }

  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-pt="mensagens"]'); if (!b) return;
    var m = document.getElementById('btn-abrir-mensagens'); if (m) m.click();
  });
  window.addEventListener('tk:usuario-admin', atualizar);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') atualizar(); });
  if (usuario()) atualizar();
})();
