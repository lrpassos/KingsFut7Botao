/* Nome do presidente do seu time: digitado no menu, salvo neste aparelho e mostrado no pênalti do presidente e no fim do jogo */
window.FB = window.FB || {};
FB.Pres = (function () {
  var KEY = 'k7-presidente', nome = '';
  function limpa(s) { return String(s).replace(/\s+/g, ' ').trim().slice(0, 18); }
  try { nome = limpa(localStorage.getItem(KEY) || ''); } catch (e) { }
  function esc(s) { return s.replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function grava(s) { nome = limpa(s); try { localStorage.setItem(KEY, nome); } catch (e) { } }
  // t: time na partida (0 = o seu). Devolve '' se não houver nome; já vem pronto para usar em HTML
  function de(t) { return t === 0 ? esc(nome) : ''; }
  function init(mudou) {
    var i = document.getElementById('presNome');
    i.value = nome;
    i.oninput = function () { grava(i.value); mudou(); };
    i.onchange = function () { i.value = nome; };
    // os atalhos do jogo (F, V, A...) não valem enquanto se digita
    i.onkeydown = function (e) { e.stopPropagation(); if (e.key === 'Enter') i.blur(); };
  }
  return { init: init, de: de };
})();
