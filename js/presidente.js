/* Nome dos presidentes: digitados no menu, salvos neste aparelho e mostrados no pênalti do presidente e no fim do jogo.
   O segundo é opcional e só vale no modo 2 jogadores. */
window.FB = window.FB || {};
FB.Pres = (function () {
  var KEYS = ['k7-presidente', 'k7-presidente2'], CAMPOS = ['presNome', 'presNome2'], nomes = ['', ''];
  function limpa(s) { return String(s).replace(/\s+/g, ' ').trim().slice(0, 18); }
  KEYS.forEach(function (k, t) { try { nomes[t] = limpa(localStorage.getItem(k) || ''); } catch (e) { } });
  function esc(s) { return s.replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  // os dois devolvem '' se não houver nome; o texto já vem pronto para usar em HTML
  function nome(t) { return esc(nomes[t]); }   // no menu
  function de(t) { return t === 0 || (FB.Game.cfg && FB.Game.cfg.mode === '2p') ? nome(t) : ''; }   // na partida
  function selo(n) { return n ? '<small class="pres">👑 ' + n + '</small>' : ''; }
  function init(mudou) {
    CAMPOS.forEach(function (id, t) {
      var i = document.getElementById(id);
      i.value = nomes[t];
      i.oninput = function () { nomes[t] = limpa(i.value); try { localStorage.setItem(KEYS[t], nomes[t]); } catch (e) { } mudou(t); };
      i.onchange = function () { i.value = nomes[t]; };
      // os atalhos do jogo (F, V, A...) não valem enquanto se digita
      i.onkeydown = function (e) { e.stopPropagation(); if (e.key === 'Enter') i.blur(); };
    });
  }
  return { init: init, nome: nome, de: de, selo: selo };
})();
