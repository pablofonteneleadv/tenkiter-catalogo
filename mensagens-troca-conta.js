/* 13/12/2026 (pedido do Pablo): quando a conta muda neste aparelho (troca de usuário no app, login de outra pessoa),
 * apaga o que ficou guardado da conta anterior (permissões, telas, listas e cópias) e recarrega a página do zero.
 * Assim ninguém fica com tela, informação ou acesso da pessoa anterior.
 * Fica guardado só o que é do aparelho ou dado ainda não enviado (fila offline, envios e registros pendentes). */
(function () {
  'use strict';
  var MARCA = 'tk_conta_ultima', RECARREGOU = 'tk_conta_recarregou';
  var MANTER = { tm_session: 1, tk_conta_ultima: 1, tk_aparelho_v1: 1, tk_app_usuario: 1, tenkiter_api_url_override: 1,
    tenkiter_log_debug: 1, tenkiter_log_debug_entradas: 1, tenkiter_fila_offline: 1, tenkiter_sacola: 1, tenkiter_sacola_foto_v1: 1,
    tenkiter_favoritos: 1, tenkiter_arte_pref: 1, tenkiter_canal_postagem: 1 };
  var BANCOS = ['tk_msg_recentes_web_v1', 'tk-esteira-retomada-v1'];
  function conta() {
    try { var s = JSON.parse(localStorage.getItem('tm_session') || 'null'); return s && s.whatsapp ? String(s.whatsapp).replace(/\D/g, '') : ''; } catch (e) { return ''; }
  }
  function limpar() {
    try {
      var tirar = [];
      for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && !MANTER[k]) tirar.push(k); }
      tirar.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
    } catch (e) {}
    try { sessionStorage.clear(); } catch (e) {}
    try { if (window.indexedDB) BANCOS.forEach(function (b) { try { indexedDB.deleteDatabase(b); } catch (e) {} }); } catch (e) {}
    try { if (window.caches && caches.keys) caches.keys().then(function (ks) { ks.forEach(function (k) { caches.delete(k); }); }); } catch (e) {}
  }
  function conferir() {
    var atual = conta();
    if (!atual) return;                                   // sem conta (saiu): nada a fazer aqui
    var antes = '';
    try { antes = localStorage.getItem(MARCA) || ''; } catch (e) {}
    if (antes === atual) return;
    try { localStorage.setItem(MARCA, atual); } catch (e) {}
    if (!antes) return;                                   // primeira vez neste aparelho: só anota
    limpar();
    try { localStorage.setItem(MARCA, atual); } catch (e) {}
    var ja = ''; try { ja = sessionStorage.getItem(RECARREGOU) || ''; } catch (e) {}
    if (ja === atual) return;                             // proteção contra recarregar em laço
    try { sessionStorage.setItem(RECARREGOU, atual); } catch (e) {}
    setTimeout(function () { location.reload(); }, 50);
  }
  window.TKTrocaConta = { conferir: conferir };
  conferir();
  window.addEventListener('storage', function (e) { if (!e || e.key === 'tm_session' || e.key === null) conferir(); });
  // (a troca dentro da própria página — login/renovação — já reinicia as telas; aqui cobre o app, outra aba e a volta ao app)
  document.addEventListener('visibilitychange', function () { if (!document.hidden) conferir(); });
})();
