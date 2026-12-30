/* Campeonato: 8 times em 2 grupos de 4, semifinal e final. Salvo neste aparelho. */
window.FB = window.FB || {};
FB.Camp = (function () {
  var $ = function (id) { return document.getElementById(id); }, KEY = 'k7-camp';
  var TABELA = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];   // rodadas dentro do grupo
  var C = null;

  function salva() { try { localStorage.setItem(KEY, JSON.stringify(C)); } catch (e) { } }
  function le() {
    try { var x = JSON.parse(localStorage.getItem(KEY) || 'null'); if (x && x.times && x.times.length === 8 && x.jogos && x.campos) return x; } catch (e) { }
    return null;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function mistura(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

  // jogo: { et: 0,1,2 = rodada · 3 = semifinal · 4 = final, a, b, ga, gb, v: vencedor, so: foi nos shootouts }
  function novo(eu) {
    var ord = mistura([0, 1, 2, 3, 4, 5, 6, 7]);
    C = { times: FB.TEAMS.kings.map(function (t) { return Object.assign({}, t); }), eu: eu, grupos: [ord.slice(0, 4), ord.slice(4)], et: 0, jogos: [],
      campos: mistura(FB.CAMPOS.map(function (c) { return c.id; })).slice(0, 5) };   // cada jogo num campo
    TABELA.forEach(function (r, i) { C.grupos.forEach(function (g) { r.forEach(function (p) { C.jogos.push({ et: i, a: g[p[0]], b: g[p[1]] }); }); }); });
    salva();
  }
  function tabela(g) {
    var l = g.map(function (t) { return { t: t, p: 0, j: 0, v: 0, gp: 0, gc: 0 }; });
    C.jogos.forEach(function (x) {
      if (x.et > 2 || x.v === undefined) return;
      [[x.a, x.ga, x.gb], [x.b, x.gb, x.ga]].forEach(function (y) {
        var r = l.filter(function (z) { return z.t === y[0]; })[0]; if (!r) return;
        r.j++; r.gp += y[1]; r.gc += y[2];
        if (x.v === y[0]) { r.v++; r.p += x.so ? 2 : 3; } else r.p += x.so ? 1 : 0;
      });
    });
    return l.sort(function (a, b) { return b.p - a.p || (b.gp - b.gc) - (a.gp - a.gc) || b.gp - a.gp || b.v - a.v || g.indexOf(a.t) - g.indexOf(b.t); });
  }
  function meu() { return C.jogos.filter(function (x) { return x.et === C.et && x.v === undefined && (x.a === C.eu || x.b === C.eu); })[0]; }
  function simula(x) {
    function gols() { var n = 0; while (n < 6 && Math.random() < 0.58) n++; return n; }
    x.ga = gols(); x.gb = gols(); x.so = x.ga === x.gb;
    x.v = x.so ? (Math.random() < 0.5 ? x.a : x.b) : x.ga > x.gb ? x.a : x.b;
  }
  // fecha a etapa: simula o que falta e monta a próxima; sem o seu time, segue até o campeão
  function avanca() {
    do {
      C.jogos.forEach(function (x) { if (x.et === C.et && x.v === undefined) simula(x); });
      if (C.et === 2) {
        var A = tabela(C.grupos[0]), B = tabela(C.grupos[1]);
        C.jogos.push({ et: 3, a: A[0].t, b: B[1].t }, { et: 3, a: B[0].t, b: A[1].t });
      } else if (C.et === 3) {
        var s = C.jogos.filter(function (x) { return x.et === 3; });
        C.jogos.push({ et: 4, a: s[0].v, b: s[1].v });
      } else if (C.et === 4) C.campeao = C.jogos.filter(function (x) { return x.et === 4; })[0].v;
      C.et++;
    } while (C.et < 5 && !meu());
    salva();
  }

  function joga() {
    var x = meu(), m = FB.Menu.cfg(), rival = x.a === C.eu ? x.b : x.a;
    FB.TEAMS.camp = C.times;
    FB.Sound.init();
    $('camp').classList.add('hidden');
    FB.Game.start({ mode: '1p', diff: m.diff, ritmo: m.passo, ruleShot: true, forms: m.forms.slice(), campo: C.campos[C.et],
      teams: [{ cat: 'camp', idx: C.eu }, { cat: 'camp', idx: rival }],
      onEnd: function (r) {
        var casa = x.a === C.eu;
        x.ga = r.score[casa ? 0 : 1]; x.gb = r.score[casa ? 1 : 0]; x.so = r.so; x.v = r.win === 0 ? C.eu : rival;
        avanca();
      },
      onContinue: mostra });
  }

  function nome(t) { return '<span class="disco" data-t="' + t + '"></span>' + esc(C.times[t].name); }
  function linhaJogo(x) {
    var meuJogo = x.a === C.eu || x.b === C.eu, fim = x.v !== undefined;
    function lado(t) { return '<span class="' + (fim ? (x.v === t ? 'win' : 'lose') : '') + '">' + nome(t) + '</span>'; }
    return '<div class="tie' + (meuJogo ? ' me' : '') + '">' + lado(x.a) + '<b>' + (fim ? x.ga + ' × ' + x.gb : '×') + '</b>' + lado(x.b) + (x.so ? '<small>vitória nos shootouts</small>' : '') + '</div>';
  }
  function etapa(e) { return C.jogos.filter(function (x) { return x.et === e; }); }
  function mostra() {
    var el = $('camp'), h = '<div class="menu-wrap"><header class="brand"><h1>🏆 Campeonato</h1><button class="ghost" id="cpMenu">Voltar ao menu</button></header>';
    $('menu').classList.add('hidden'); el.classList.remove('hidden');
    if (!C) {
      var t = FB.TEAMS.kings[FB.Menu.cfg().teams[0]];
      h += '<div class="nextmatch"><div class="nm-teams">Você joga com o ' + esc(t.name) + '</div><p>👕 Quer outro time? Volte ao menu e escolha em <b>Seu time</b>, na primeira página, antes de começar.</p><p>8 times em 2 grupos. Os 2 melhores de cada grupo vão à semifinal. São de 3 a 5 jogos seus, cada um num campo diferente.</p>' +
        '<p>Vitória vale 3 pontos; nos shootouts, 2 para quem ganha e 1 para quem perde.</p><button class="big" id="cpNovo">Começar</button></div>';
    } else {
      var x = meu(), NOMES = ['1ª rodada', '2ª rodada', '3ª rodada', 'Semifinal', 'Final'];
      if (x) {
        var riv = x.a === C.eu ? x.b : x.a, campo = FB.CAMPOS.filter(function (c) { return c.id === C.campos[C.et]; })[0];
        h += '<div class="nextmatch"><div class="nm-label">' + NOMES[C.et] + ' · Campo ' + campo.nome + '</div><div class="nm-teams"><span>' + nome(C.eu) + '</span>×<span>' + nome(riv) + '</span></div><button class="big" id="cpJoga">Jogar</button></div>';
      } else h += '<div class="nextmatch"><div class="taca">🏆</div><div class="nm-teams"><span>' + nome(C.campeao) + '</span></div><p>' + (C.campeao === C.eu ? 'Você é o campeão!' : 'É o campeão. O seu time parou ' + (etapa(4).some(function (j) { return j.a === C.eu || j.b === C.eu; }) ? 'na final.' : etapa(3).some(function (j) { return j.a === C.eu || j.b === C.eu; }) ? 'na semifinal.' : 'na fase de grupos.')) + '</p><button class="big" id="cpNovo">Novo campeonato</button></div>';
      if (C.et > 3) h += '<h3>Final</h3><div class="ties">' + etapa(4).map(linhaJogo).join('') + '</div>';
      if (C.et > 2) h += '<h3>Semifinais</h3><div class="ties">' + etapa(3).map(linhaJogo).join('') + '</div>';
      h += '<div class="grps">' + C.grupos.map(function (g, i) {
        return '<div class="grp"><h4>Grupo ' + 'AB'[i] + '</h4><table class="standings"><tr><th></th><th class="tn">Time</th><th>P</th><th>J</th><th>V</th><th>SG</th></tr>' + tabela(g).map(function (r, k) {
          return '<tr class="' + (r.t === C.eu ? 'me' : '') + '"><td class="' + (k < 2 ? 'z-lib' : '') + '">' + (k + 1) + '</td><td class="tn">' + nome(r.t) + '</td><td><b>' + r.p + '</b></td><td>' + r.j + '</td><td>' + r.v + '</td><td>' + (r.gp - r.gc) + '</td></tr>';
        }).join('') + '</table></div>';
      }).join('') + '</div><h3>Jogos dos grupos</h3><div class="ties">' + [0, 1, 2].map(function (e) { return etapa(e).map(linhaJogo).join(''); }).join('') + '</div>';
      if (x) h += '<p class="foot"><button class="ghost" id="cpSai">Desistir deste campeonato</button></p>';
    }
    el.innerHTML = h + '</div>';
    Array.prototype.forEach.call(el.querySelectorAll('.disco'), function (d) { d.appendChild(FB.Menu.disco(C.times[Number(d.dataset.t)], 26)); });
    el.scrollTop = 0;
    $('cpMenu').onclick = function () { el.classList.add('hidden'); FB.Menu.show(); };
    if ($('cpNovo')) $('cpNovo').onclick = function () { FB.Sound.init(); FB.Sound.click(); if (C) { C = null; return mostra(); } novo(FB.Menu.cfg().teams[0]); mostra(); };
    if ($('cpJoga')) $('cpJoga').onclick = joga;
    if ($('cpSai')) $('cpSai').onclick = function () {
      if (this.dataset.ok) { C = null; try { localStorage.removeItem(KEY); } catch (e) { } return mostra(); }
      this.dataset.ok = 1; this.textContent = 'Toque de novo para apagar o campeonato';
    };
  }
  function abre() { C = le(); mostra(); }
  return { abre: abre, estado: function () { return C; }, avanca: avanca, mostra: mostra };
})();
