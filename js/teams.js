/* Times sorteados para o Kings Fut7, formações de 6 botões de linha e camisa reserva */
window.FB = window.FB || {};
(function () {
  // 80 nomes guardados: cada sorteio tira 8, com cores e desenho também sorteados. Os 8 ficam salvos no aparelho.
  var NOMES = FB.NOMES = [
    'Trovão da Vila', 'Dragões do Norte', 'Capivara Atômica', 'Furacão da Serra', 'Jacarés do Asfalto',
    'Lobos do Sertão', 'Tubarão Voador', 'Coroa Imperial', 'Falcões da Lua', 'Onça Pintada FC',
    'Cometa do Vale', 'Vulcão da Praia', 'Piratas do Rio', 'Gladiadores SC', 'Relâmpago Real',
    'Tamanduá United', 'Búfalos da Colina', 'Escorpião Dourado', 'Meteoro Azul', 'Guará Central',
    'Titãs do Cais', 'Arara Turbo', 'Samurai da Várzea', 'Bisões de Aço', 'Pantera Negra SC',
    'Zangões da Noite', 'Harpia Selvagem', 'Mamute Gelado', 'Vikings da Ilha', 'Quero-Quero FC',
    'Zebra Maluca', 'Tigres do Porto', 'Robôs da Garagem', 'Cangaço Futebol Arte', 'Bicho-Preguiça FC',
    'Sucuri do Pantanal', 'Fantasmas do Beco', 'Mustang da Fazenda', 'Netuno Marítimo', 'Kraken do Mangue',
    'Unidos da Laje', 'Gaviões do Cerrado', 'Ninjas da Esquina', 'Ursos da Montanha', 'Leões da Feira',
    'Astronautas FC', 'Caranguejo Elétrico', 'Dinossauros SC', 'Magos da Bola', 'Tempestade Tropical',
    'Jegue Veloz', 'Pimenta Brava', 'Sabiá do Bairro', 'Cobras do Deserto', 'Raposa Esperta',
    'Bode Bravo', 'Foguete da Baixada', 'Cavaleiros do Rei', 'Polvo Goleiro', 'Gorilas do Morro',
    'Tatu Bola FC', 'Avalanche Branca', 'Pinguins do Agreste', 'Moleques do Farol', 'Corujas da Madrugada',
    'Nômades da Areia', 'Besouro Verde', 'Xerifes da Área', 'Tornado Rubro', 'Morcegos da Caverna',
    'Zumbis da Prorrogação', 'Faraós do Drible', 'Camaleão FC', 'Hienas da Resenha', 'Lagarto Ligeiro',
    'Espartanos do Canto', 'Ouriço Afiado', 'Abelhas do Mel', 'Javalis da Mata', 'Sereias do Gol'
  ];
  // principal, segunda cor, cor das letras
  var CORES = [['#e0aa2e', '#0d1b2e', '#0d1b2e'], ['#1558d6', '#ffffff', '#ffffff'], ['#c9182b', '#1a1a1a', '#ffffff'], ['#7a4a24', '#f1d9a8', '#ffffff'],
    ['#6a22b8', '#e7d2ff', '#ffffff'], ['#12843f', '#d8f04a', '#ffffff'], ['#e8662a', '#22252b', '#ffffff'], ['#eef3f7', '#18a5c4', '#0e5f73'],
    ['#e2509a', '#3a1030', '#ffffff'], ['#0f9f9a', '#062f38', '#ffffff'], ['#1c1f26', '#f0c04e', '#ffffff'], ['#a8d93a', '#1d3a12', '#1d3a12']];
  var DESENHOS = ['solid', 'stripes', 'hoops', 'halves', 'sash', 'band', 'ring'];
  function mistura(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  FB.sortearTimes = function () {
    var cores = mistura(CORES), siglas = {}, l = [];
    mistura(NOMES).some(function (n) {
      var sg = n.normalize('NFD').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();
      if (siglas[sg]) return false;
      siglas[sg] = 1;
      var c = cores[l.length];
      l.push({ name: n, short: sg, colors: [c[0], c[1]], pat: DESENHOS[Math.floor(Math.random() * DESENHOS.length)], txt: c[2], gk: '#f4f4f4' });
      return l.length === 8;
    });
    FB.TEAMS = { kings: l };
    try { localStorage.setItem('k7-times', JSON.stringify(l)); } catch (e) { }
  };
  try {
    var sv = JSON.parse(localStorage.getItem('k7-times') || 'null');
    if (Array.isArray(sv) && sv.length === 8 && sv.every(function (t) { return t && t.name && t.short && Array.isArray(t.colors); })) FB.TEAMS = { kings: sv };
  } catch (e) { }
  if (!FB.TEAMS) FB.sortearTimes();

  // 6 botões de linha, do mais recuado ao mais avançado
  FB.FORMATIONS = {
    '2-3-1': [[.22, .28], [.22, .72], [.5, .14], [.46, .5], [.5, .86], [.76, .5]],
    '3-2-1': [[.24, .16], [.2, .5], [.24, .84], [.5, .32], [.5, .68], [.76, .5]],
    '2-2-2': [[.22, .3], [.22, .7], [.48, .25], [.48, .75], [.76, .35], [.76, .65]],
    '1-3-2': [[.2, .5], [.44, .16], [.42, .5], [.44, .84], [.76, .32], [.76, .68]]
  };

  FB.teamById = function (cat, idx) {
    var list = FB.TEAMS[cat] || FB.TEAMS.kings;
    return list[idx] || list[0];
  };

  /* ---------- camisa reserva: visitante troca de cor quando os dois times são parecidos ---------- */
  // quanto cada cor aparece no botão, conforme o desenho
  var SHARE = {
    solid: [1], ring: [0.8, 0.2], stripes: [0.55, 0.45], hoops: [0.55, 0.45], halves: [0.5, 0.5],
    tri: [0.34, 0.33, 0.33], sash: [0.65, 0.35], band: [0.65, 0.35], hband: [0.7, 0.15, 0.15]
  };
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  // cor no espaço Lab: a distância entre duas cores fica parecida com o que o olho percebe
  function lab(c) {
    var v = c.map(function (x) { x /= 255; return x > 0.04045 ? Math.pow((x + 0.055) / 1.055, 2.4) : x / 12.92; });
    var f = function (t) { return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; };
    var x = f((v[0] * 0.4124 + v[1] * 0.3576 + v[2] * 0.1805) / 0.95047);
    var y = f(v[0] * 0.2126 + v[1] * 0.7152 + v[2] * 0.0722);
    var z = f((v[0] * 0.0193 + v[1] * 0.1192 + v[2] * 0.9505) / 1.08883);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  }
  function gap(a, b) { var p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }
  function mix(t) {
    var s = SHARE[t.pat] || [1], o = [0, 0, 0], tot = 0;
    s.forEach(function (w, i) { var c = t.colors[i]; if (!c) return; rgb(c).forEach(function (v, k) { o[k] += v * w; }); tot += w; });
    return o.map(function (v) { return v / tot; });
  }
  FB.distanciaCor = function (a, b) { return gap(rgb(a), rgb(b)); };
  FB.CORES = CORES;
  var NEAR = 62;   // abaixo disso as cores confundem no campo
  FB.kitClash = function (a, b) {
    var m = rgb(b.colors[0]);
    if (gap(rgb(a.colors[0]), m) < NEAR) return true;
    // listrados: a cor do visitante também aparece no mandante e, de longe, os dois ficam iguais
    return a.colors.some(function (c) { return gap(rgb(c), m) < NEAR; }) && gap(mix(a), mix(b)) < 18;
  };
  // devolve o visitante já com a camisa certa (a própria, se não confundir com a do mandante)
  FB.awayKit = function (home, away) {
    if (!home || !away || !FB.kitClash(home, away)) return away;
    var hs = SHARE[home.pat] || [1], best = null, bv = -1;
    // primeiro as outras cores do próprio clube; depois branco e preto; amarelo só em último caso
    var opts = away.colors.slice(1).map(function (c) { return [c, 30]; }).concat([['#f4f4f4', 10], ['#161616', 0], ['#ffd400', -60]]);
    opts.forEach(function (o) {
      var c = rgb(o[0]), d = Math.min(gap(c, rgb(home.colors[0])), gap(c, mix(home)));
      if (d < NEAR) return;
      // cor que também aparece bastante no mandante vale menos
      home.colors.forEach(function (hc, i) { if (i && (hs[i] || 0) >= 0.3 && gap(c, rgb(hc)) < NEAR) d -= 35; });
      var v = Math.min(d, 80) + o[1];
      if (v > bv || best === null) { bv = v; best = o[0]; }
    });
    if (!best) return away;
    // detalhe (aro) e iniciais na cor principal do clube, se der leitura; senão preto ou branco
    var base = rgb(best), trim = away.colors.filter(function (c) { return gap(rgb(c), base) > 45; })[0] || (lab(base)[0] > 55 ? '#111111' : '#ffffff');
    return Object.assign({}, away, { colors: [best, trim], pat: 'ring', txt: trim, alt: true });
  };
  // [time 0, time 1] prontos para o jogo; home: 0 ou 1 = mandante (campo neutro: o time 0 fica com a principal)
  FB.matchKits = function (t0, t1, home) {
    return home === 1 ? [FB.awayKit(t1, t0), t1] : [t0, FB.awayKit(t0, t1)];
  };
})();
