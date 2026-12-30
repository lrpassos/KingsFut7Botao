/* Menu inicial e início do jogo */
window.FB = window.FB || {};
FB.Menu = (function () {
  var $ = function (id) { return document.getElementById(id); };
  var cfg = { diff: 'medio', passo: 5, campo: 'preto', teams: [0, 1], forms: ['2-3-1', '2-3-1'] };
  try {
    var s = JSON.parse(localStorage.getItem('k7-cfg') || 'null');
    if (s && Array.isArray(s.teams) && s.teams.every(function (i) { return FB.TEAMS.kings[i]; })) cfg = Object.assign(cfg, s);
  } catch (e) { }

  function seg(id, valor, fn) {
    Array.prototype.forEach.call($(id).querySelectorAll('button'), function (b) {
      b.classList.toggle('on', b.dataset.v === String(valor));
      b.onclick = function () { FB.Sound.init(); FB.Sound.click(); fn(b.dataset.v); render(); };
    });
  }
  function disco(time, px) {
    var c = document.createElement('canvas'), d = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.height = px * d; c.style.width = c.style.height = px + 'px';
    var x = c.getContext('2d'); x.scale(d, d);
    FB.R.drawButton(x, px / 2 - 1, px / 2 - 1, px * 0.4, time, 0, 0);
    return c;
  }
  function escolha(p) {
    var box = $('picker' + p), time = FB.TEAMS.kings[cfg.teams[p]];
    box.innerHTML = '<div class="pk-title">' + (p ? 'Adversário (CPU ou Jogador 2)' : 'Seu time') + '</div><div class="pk-preview"></div><div class="pk-grid"></div><div class="pk-label">Formação no 7×7</div><div class="seg small"></div>';
    var pv = box.querySelector('.pk-preview'), nome = document.createElement('div');
    nome.className = 'pk-name'; nome.textContent = time.name;
    if (FB.Pres.de(p)) nome.insertAdjacentHTML('beforeend', '<small class="pres">👑 ' + FB.Pres.de(p) + '</small>');
    pv.appendChild(disco(time, 58)); pv.appendChild(nome);
    FB.TEAMS.kings.forEach(function (t, i) {
      var b = document.createElement('button'), n = document.createElement('span'), ocupado = cfg.teams[1 - p] === i;
      b.className = 'pk-team' + (cfg.teams[p] === i ? ' on' : '') + (ocupado ? ' taken' : ''); b.disabled = ocupado;
      n.textContent = t.name; b.appendChild(disco(t, 38)); b.appendChild(n);
      b.onclick = function () { FB.Sound.init(); FB.Sound.click(); cfg.teams[p] = i; render(); };
      box.querySelector('.pk-grid').appendChild(b);
    });
    Object.keys(FB.FORMATIONS).forEach(function (f) {
      var b = document.createElement('button'); b.textContent = f; b.classList.toggle('on', cfg.forms[p] === f);
      b.onclick = function () { cfg.forms[p] = f; render(); };
      box.querySelector('.seg').appendChild(b);
    });
  }
  // miniatura de cada campo, desenhada uma vez só
  var minis = null;
  function campos() {
    var box = $('campos');
    if (!minis) {
      minis = FB.CAMPOS.map(function (c) {
        var b = document.createElement('button'), cv = document.createElement('canvas'), n = document.createElement('span'), F = FB.F;
        cv.width = 260; cv.height = Math.round(260 * (F.BY1 - F.BY0) / (F.BX1 - F.BX0));
        var x = cv.getContext('2d'), k = 260 / (F.BX1 - F.BX0); x.scale(k, k); x.translate(-F.BX0, -F.BY0);
        FB.R.usarCampo(c.id); FB.R.drawField(x);
        n.textContent = c.nome; b.className = 'campo'; b.appendChild(cv); b.appendChild(n);
        b.onclick = function () { FB.Sound.init(); FB.Sound.click(); cfg.campo = c.id; render(); };
        box.appendChild(b); return b;
      });
    }
    minis.forEach(function (b, i) { var on = FB.CAMPOS[i].id === cfg.campo; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  }
  function render() {
    campos();
    seg('optDiff', cfg.diff, function (v) { cfg.diff = v; });
    seg('optRitmo', cfg.passo, function (v) { cfg.passo = Number(v); });
    escolha(0); escolha(1);
    try { localStorage.setItem('k7-cfg', JSON.stringify(cfg)); } catch (e) { }
  }
  function show() { $('menu').classList.remove('hidden'); render(); }
  function joga(modo) {
    FB.Sound.init();
    $('menu').classList.add('hidden');
    FB.Game.start({ mode: modo, diff: cfg.diff, ritmo: cfg.passo, campo: cfg.campo, ruleShot: true, forms: cfg.forms.slice(),
      teams: cfg.teams.map(function (i) { return { cat: 'kings', idx: i }; }) });
  }
  function init() {
    $('btnCpu').onclick = function () { joga('1p'); };
    $('btn2p').onclick = function () { joga('2p'); };
    $('btnCamp').onclick = function () { FB.Sound.init(); FB.Sound.click(); FB.Camp.abre(); };
    $('btnHelp').onclick = function () { $('help').classList.remove('hidden'); };
    $('btnHelpClose').onclick = function () { $('help').classList.add('hidden'); };
    $('btnSortear').onclick = function () { FB.Sound.init(); FB.Sound.click(); FB.sortearTimes(); render(); };
    $('btnReinicia').onclick = function () { FB.Game.start(FB.Game.cfg); };
    FB.Pres.init(function () { escolha(0); });
    show();
  }
  return { init: init, show: show, disco: disco, cfg: function () { return cfg; } };
})();
window.addEventListener('DOMContentLoaded', function () { FB.Game.init(); FB.Kings.init(); FB.Menu.init(); });
