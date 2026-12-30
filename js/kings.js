/* Regras do Kings Fut7: fases do relógio, dado, cartas secretas, presidente, cartões, shootouts e Matchball.
   A partida em si (toques, faltas, bola parada, goleiro) está em game.js, que chama as funções daqui. */
window.FB = window.FB || {};
FB.Kings = (function () {
  var G = FB.Game, A = G.api, S = FB.Sound, F = FB.F, W = F.W, H = F.H;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- números fáceis de ajustar ---------- */
  var REGRAS = {
    amarelo: 850, vermelho: 1250,        // velocidade da batida que vira cartão
    minAmarelo: 2, minVermelho: 5,       // minutos fora
    forcaEstrela: 1.3,                   // o toque da estrela sai 30% mais forte
    minCarta: 4,                         // duração do Gol x2 e da Suspensão
    tempoShootout: 15,                   // segundos para finalizar (pessoa)
    cobrancas: 3,                        // shootouts por time antes das alternadas
    entrada: 3,                          // segundos a mais entre a entrada de um botão e outro (0' a 5')
    fimMatchball: 41,                    // minuto em que o Matchball acaba: vence quem está na frente
    iaCarta: 0.22                        // chance de a IA abrir uma carta a cada vez dela
  };
  var FASES = [
    { id: 'escalonado', ini: 0, nome: 'ESCALONADO' },
    { id: 'reg1', ini: 5, nome: '1º TEMPO · CARTAS', janela: true },
    { id: 'dobro', ini: 17, nome: 'BOLA x2' },
    { id: 'dado', ini: 20, nome: 'DADO' },
    { id: 'reg2', ini: 23, nome: '2º TEMPO · CARTAS', janela: true },
    { id: 'final', ini: 36, nome: 'MATCHBALL' }
  ];
  var CARTAS = {
    x2: { nome: 'Gol x2', icone: '✌️', txt: 'Seus gols valem 2 por 4 minutos.' },
    suspensao: { nome: 'Suspensão', icone: '⛔', txt: 'O adversário perde 1 botão por 4 minutos.' },
    estrela: { nome: 'Jogador Estrela', icone: '⭐', txt: 'O botão brilha, toca 30% mais forte e o primeiro gol dele vale 2.' },
    penalti: { nome: 'Pênalti', icone: '🎯', txt: 'Cobrança imediata para você.' },
    shootout: { nome: 'Shootout', icone: '⚡', txt: 'Você sai do meio-campo sozinho contra o goleiro.' },
    inverso: { nome: 'Pênalti Inverso', icone: '🔄', txt: 'O adversário cobra. Se errar, o gol é seu!' },
    presidente: { nome: 'Pênalti do Presidente', icone: '👑', txt: 'O seu presidente cobra. Depois o adversário responde.' },
    coringa: { nome: 'Coringa', icone: '🃏', txt: 'Escolha qualquer carta ou roube uma do adversário.' }
  };
  // posições [x, y] no próprio campo (0 = gol, 1 = meio) para cada quantidade de botões de linha
  var MINI = {
    1: [[.6, .5]], 2: [[.3, .5], [.72, .5]], 3: [[.28, .5], [.62, .25], [.64, .75]],
    4: [[.25, .3], [.25, .7], [.65, .3], [.67, .7]], 5: [[.22, .3], [.22, .7], [.48, .5], [.7, .25], [.72, .75]]
  };

  var K = {};
  function outro(t) { return 1 - t; }
  function fase() { return K.fase.id; }
  function faseDe(m) { var f = FASES[0]; FASES.forEach(function (x) { if (m >= x.ini) f = x; }); return f; }
  function embaralha(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function depois(ms, fn) { var s = G.session; setTimeout(function () { A.whenRunning(s, fn); }, ms); }
  function vibra(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { } }

  function novaMao() {
    return embaralha(Object.keys(CARTAS)).slice(0, 3).map(function (id) { return { id: id, usada: false }; });
  }
  function inicio() {
    G.mt = 0;
    K = { fase: FASES[0], dado: 1, efeitos: [], mao: [novaMao(), novaMao()], ouro: false, fim: false, fila: [], volta: null, sofreu: null, hudT: 0 };
    fechar();
  }
  function fechar() { ['cartas', 'dado', 'aviso'].forEach(function (i) { $(i).classList.add('hidden'); }); }

  /* ---------- quem está em campo ---------- */
  function fora(t) { return K.efeitos.filter(function (e) { return e.fora && e.t === t; }).map(function (e) { return e.num; }); }
  function limite() {
    if (fase() === 'escalonado') return Math.min(6, 1 + Math.floor(G.mt));
    if (fase() === 'dado') return K.dado;
    if (fase() === 'final') return Math.max(1, 5 - Math.floor(G.mt - 36));
    return 6;
  }
  function alvo(t) { return Math.max(1, limite() - fora(t).length); }
  function estrela(t) { var e = K.efeitos.filter(function (x) { return x.tipo === 'estrela' && x.t === t; })[0]; return e ? e.num : 0; }
  function ehEstrela(b) { return !!K.efeitos && !b.isBall && b.team >= 0 && b.num === estrela(b.team); }
  function forca(b) { return ehEstrela(b) ? REGRAS.forcaEstrela : 1; }
  function numeros(t) {
    var f = fora(t), l = [2, 3, 4, 5, 6, 7].filter(function (n) { return f.indexOf(n) < 0; });
    var e = estrela(t);
    if (e && l.indexOf(e) >= 0) { l.splice(l.indexOf(e), 1); l = l.slice(0, alvo(t) - 1).concat(e); }   // a estrela sempre joga, mais à frente
    return l.slice(0, alvo(t));
  }
  function pontos(t) {
    var ns = numeros(t), p = ns.length === 6 ? FB.FORMATIONS[G.cfg.forms[t]] || FB.FORMATIONS['2-3-1'] : MINI[ns.length];
    return ns.map(function (n, i) { return [p[i][0], p[i][1], n]; });
  }
  function linha(t) { return G.world.bodies.filter(function (b) { return !b.isBall && b.team === t; }); }
  function tira(b) { G.world.bodies.splice(G.world.bodies.indexOf(b), 1); }

  // põe ou tira botões até bater com a fase atual; devolve true se mudou algo
  function sincroniza() {
    var mudou = false, ball = G.world.ball;
    [0, 1].forEach(function (t) {
      var f = fora(t), e = estrela(t);
      linha(t).forEach(function (b) { if (f.indexOf(b.num) >= 0) { tira(b); mudou = true; } });
      var l = linha(t), n = alvo(t);
      if (l.length > n) {
        l.sort(function (a, b) { return (a.num === e ? 1e9 : -Math.hypot(a.x - ball.x, a.y - ball.y)) - (b.num === e ? 1e9 : -Math.hypot(b.x - ball.x, b.y - ball.y)); });
        l.slice(0, l.length - n).forEach(tira); mudou = true;   // sai primeiro quem está mais longe da bola
      }
      for (var k = l.length; k < n; k++) {
        var tem = linha(t).map(function (b) { return b.num; });
        var num = [2, 3, 4, 5, 6, 7].filter(function (x) { return tem.indexOf(x) < 0 && f.indexOf(x) < 0; })[0];
        if (!num) break;
        var p = FB.FORMATIONS['2-3-1'][num - 2], b = FB.makeBody(-999, -999, F.BR, 1, t, num, false);
        G.world.bodies.push(b);
        A.putFree(b, t === 0 ? p[0] * W / 2 : W - p[0] * W / 2, p[1] * H);
        b.nasc = performance.now();
        mudou = true;
      }
    });
    return mudou;
  }
  function desatualizado() { return [0, 1].some(function (t) { var f = fora(t); return linha(t).length !== alvo(t) || linha(t).some(function (b) { return f.indexOf(b.num) >= 0; }); }); }

  // interrompe a IA que estava pensando e recomeça a vez com o campo novo
  function larga() { G.aiTurnId = (G.aiTurnId || 0) + 1; G.aiAim = null; G.aiBusy = false; G.drag = null; }
  function segue() { larga(); G.state = 'aim'; G.updateHUD(); G.maybeAI(); }

  /* ---------- relógio e fases ---------- */
  function tick(dt, live) {
    if (live) {
      G.mt += dt / (G.cfg.ritmo + (fase() === 'escalonado' ? REGRAS.entrada : 0));
      K.efeitos = K.efeitos.filter(function (e) {
        if (!e.fim || e.fim > G.mt) return true;
        A.toast(e.fora ? G.teams[e.t].name + ': o botão ' + e.num + ' já pode voltar.' : 'Acabou o Gol x2 do ' + G.teams[e.t].name + '.', 2200);
        return false;
      });
    }
    var c = G.special;
    if (c && c.tipo === 'shootout' && !c.fim && G.state === 'aim' && G.human[c.kicker] && !G.announced) {
      c.t -= dt;
      if (c.t <= 0) return fimCobranca(false, 'Tempo esgotado!');
    }
    if (!c && G.state === 'aim' && !G.drag && !G.penaltyKicker && !G.announced) {
      var f = faseDe(G.mt);
      if (f !== K.fase) entra(f);
      else if (f.id === 'final' && G.mt >= REGRAS.fimMatchball) return G.score[0] === G.score[1] ? comecaSerie() : (larga(), A.gameOver());
      else if (desatualizado()) {
        sincroniza(); segue();
        if (f.id === 'escalonado') { S.whistle('short'); A.toast('Entra mais um de cada lado: ' + limite() + ' × ' + limite(), 1800); }
      }
    }
    K.hudT -= dt;
    if (K.hudT <= 0) { K.hudT = 0.25; painel(); }
  }
  function entra(f) {
    K.fase = f;
    if (f.id === 'dado') { G.mt = 20; return rolaDado(); }
    if (f.id === 'final') {
      G.mt = 36; K.efeitos = [];   // cartas e punições terminam aqui
      if (G.score[0] === G.score[1]) return comecaSerie();
      aviso('MATCHBALL', 'Quem está na frente fecha com 1 gol. Acaba no minuto ' + REGRAS.fimMatchball);
    } else if (f.id === 'dobro') aviso('BOLA x2', 'Todo gol vale 2 até os 20 minutos');
    else aviso(f.id === 'reg1' ? '7 × 7' : '2º TEMPO', 'Janela aberta: use as suas cartas secretas');
    S.whistle('start');
    sincroniza(); segue();
  }
  function aviso(t, sub) {
    var el = $('aviso');
    el.innerHTML = '<b>' + t + '</b><span>' + sub + '</span>';
    el.classList.remove('hidden'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    vibra(40);
    clearTimeout(aviso.t); aviso.t = setTimeout(function () { el.classList.add('hidden'); }, 2600);
  }
  // sorteia 1, 2 ou 3, sem repetir o resultado da partida anterior (guardado no aparelho)
  var ultimoDado = 0;
  try { ultimoDado = Number(localStorage.getItem('k7-dado')) || 0; } catch (e) { }
  function sorteiaDado() {
    var faces = [1, 2, 3].filter(function (n) { return n !== ultimoDado; });
    ultimoDado = faces[Math.floor(Math.random() * faces.length)];
    try { localStorage.setItem('k7-dado', ultimoDado); } catch (e) { }
    return ultimoDado;
  }
  function rolaDado() {
    larga(); G.state = 'wait'; G.world.stopAll(); G.updateHUD();
    S.whistle('end');
    K.dado = sorteiaDado();
    var el = $('dado'), cubo = $('cubo');
    $('dadoTxt').textContent = 'Fim do 1º tempo. O dado decide como começa o 2º…';
    $('cena').className = 'cena'; cubo.className = ''; el.classList.remove('hidden'); void cubo.offsetWidth;
    // sobe girando, cai, quica duas vezes e para na face sorteada (tempos iguais aos do kings.css)
    $('cena').className = 'cena joga'; cubo.className = 'rola f' + K.dado;
    S.flick(0.8);
    depois(1800, function () { S.hit(1000); vibra(40); });
    depois(2350, function () { S.hit(600); vibra(20); });
    depois(2800, function () { S.hit(300); vibra(60); $('dadoTxt').innerHTML = 'Deu <b>' + K.dado + ' × ' + K.dado + '</b> (mais os goleiros)!'; });
    depois(4100, function () { el.classList.add('hidden'); A.kickoff(1, false); });
  }

  /* ---------- gols ---------- */
  function temX2(t) { return K.efeitos.some(function (e) { return e.tipo === 'x2' && e.t === t; }); }
  function valor(t, m) {
    var v = fase() === 'dobro' || temX2(t) ? 2 : 1, e = estrela(t);
    if (m && m.team === t && e && m.shooter.num === e) {   // primeiro gol da estrela
      v = 2;
      K.efeitos = K.efeitos.filter(function (x) { return !(x.tipo === 'estrela' && x.t === t); });
    }
    return v;   // nunca passa de 2
  }
  // no Matchball: quem estava na frente fez = acabou; empatou = gol de ouro
  function anotaGol(t, antes) {
    if (fase() !== 'final' || G.serie) return;
    if (K.ouro || antes[t] > antes[outro(t)] || G.score[t] > G.score[outro(t)]) K.fim = true;
    else if (G.score[0] === G.score[1]) { K.ouro = true; depois(2300, function () { aviso('GOL DE OURO', 'Quem fizer o próximo gol vence'); }); }
  }

  /* ---------- cartões ---------- */
  function corCartao(m) { return m.foulSpeed >= REGRAS.vermelho ? 'vermelho' : m.foulSpeed >= REGRAS.amarelo ? 'amarelo' : null; }
  function cartao(t, m, cor) {
    if (!cor) return false;
    vibra([40, 30, 40]);
    if (fase() === 'final') {
      G.turn = outro(t); G.touches = 0; A.endSetPiece(); G.restart = null;
      cobra([{ tipo: cor === 'amarelo' ? 'shootout' : 'penalti', kicker: outro(t) }]);
      return true;
    }
    var min = cor === 'amarelo' ? REGRAS.minAmarelo : REGRAS.minVermelho;
    K.efeitos.push({ tipo: cor, t: t, num: m.shooter.num, fora: true, fim: G.mt + min });
    sincroniza();
    return false;
  }

  /* ---------- cartas secretas ---------- */
  function janela() { return !!K.fase.janela && faseDe(G.mt) === K.fase; }
  function fechadas(t) { return K.mao[t].filter(function (c) { return !c.usada; }); }
  function podeCarta(t) {
    return G.state === 'aim' && G.turn === t && janela() && !G.special && !G.announced && !G.penaltyKicker && fechadas(t).length > 0;
  }
  function verso() { return '<span class="lado verso"><img src="img/icone-192.png" alt=""></span>'; }
  function frente(id) { var c = CARTAS[id]; return '<span class="lado frente"><i>' + c.icone + '</i><b>' + c.nome + '</b><small>' + c.txt + '</small></span>'; }

  function abre(t) {
    larga(); G.state = 'carta'; G.updateHUD();
    var hum = G.human[t];
    $('cartasTit').textContent = hum ? 'Cartas do ' + G.teams[t].name : G.teams[t].name + ' vai usar uma carta';
    $('cartasSub').textContent = hum ? 'Escolha uma. Só depois de virar você descobre qual é, e ela vale na hora.' : '';
    var box = $('cartasLista'); box.innerHTML = ''; box.className = 'mao';
    K.mao[t].forEach(function (c, i) {
      var b = document.createElement('button');
      b.className = 'carta' + (c.usada ? ' usada' : ''); b.disabled = c.usada || !hum;
      b.setAttribute('aria-label', c.usada ? CARTAS[c.id].nome + ', já usada' : 'Carta fechada ' + (i + 1));
      // a página não entrega o segredo: a frente só é escrita na hora de virar
      b.innerHTML = '<span class="vira">' + (c.usada ? frente(c.id) : verso()) + '</span>';
      b.onclick = function () { vira(t, i); };
      box.appendChild(b);
    });
    $('btnCartasNao').classList.toggle('hidden', !hum);
    $('cartas').classList.remove('hidden');
  }
  function vira(t, i) {
    var c = K.mao[t][i]; if (c.usada || G.state !== 'carta') return;
    c.usada = true;
    var el = $('cartasLista').children[i], v = el.firstChild;
    Array.prototype.forEach.call($('cartas').querySelectorAll('button'), function (b) { b.disabled = true; });
    v.insertAdjacentHTML('beforeend', frente(c.id).replace('frente"', 'frente atras"'));
    void el.offsetWidth; el.classList.add('virada');
    S.click(); vibra(30);
    depois(700, function () { S.hit(700); });
    depois(1900, function () { executa(t, c.id); });
  }
  function executa(t, id) {
    var o = outro(t), nome = G.teams[t].name, ball = G.world.ball;
    function perto(a, b) { return Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y); }
    if (id === 'coringa') return coringa(t);
    $('cartas').classList.add('hidden');
    if (id === 'penalti') return cobra([{ tipo: 'penalti', kicker: t }]);
    if (id === 'shootout') return cobra([{ tipo: 'shootout', kicker: t }]);
    if (id === 'presidente') {
      aviso('👑 PRESIDENTE', (FB.Pres.de(t) ? FB.Pres.de(t) + ' cobra pelo ' + nome : nome + ' cobra') + '; depois o adversário responde');
      return cobra([{ tipo: 'penalti', kicker: t, pres: true }, { kicker: o, pres: true, resposta: true }]);
    }
    if (id === 'inverso') return cobra([{ tipo: 'penalti', kicker: o, inverso: true }]);
    if (id === 'x2') {
      K.efeitos = K.efeitos.filter(function (e) { return !(e.tipo === 'x2' && e.t === t); });
      K.efeitos.push({ tipo: 'x2', t: t, fim: G.mt + REGRAS.minCarta });
      aviso('GOL x2', nome + ' · 4 minutos');
    } else if (id === 'suspensao') {
      var alvoB = linha(o).sort(perto)[0];
      K.efeitos.push({ tipo: 'suspensao', t: o, num: alvoB.num, fora: true, fim: G.mt + REGRAS.minCarta });
      aviso('SUSPENSÃO', G.teams[o].name + ' perde o botão ' + alvoB.num + ' por 4 minutos');
      sincroniza();
    } else {
      var e = linha(t).sort(perto)[0];
      K.efeitos = K.efeitos.filter(function (x) { return !(x.tipo === 'estrela' && x.t === t); });
      K.efeitos.push({ tipo: 'estrela', t: t, num: e.num });
      aviso('JOGADOR ESTRELA', nome + ' · botão ' + e.num + ': 30% mais força e o próximo gol vale 2');
    }
    segue();
  }
  function coringa(t) {
    var ids = Object.keys(CARTAS).filter(function (x) { return x !== 'coringa'; }), rou = fechadas(outro(t));
    function rouba() {
      var c = rou[Math.floor(Math.random() * rou.length)]; c.usada = true;
      A.toast('Carta roubada: ' + CARTAS[c.id].nome + '!', 2600);
      executa(t, c.id);
    }
    if (!G.human[t]) return rou.length && Math.random() < 0.4 ? rouba() : executa(t, ids[Math.floor(Math.random() * ids.length)]);
    opcoes('Coringa!', 'Escolha o efeito ou roube uma carta fechada do adversário.', ids.map(function (id) {
      return { txt: CARTAS[id].icone + ' ' + CARTAS[id].nome, sub: CARTAS[id].txt, fn: function () { executa(t, id); } };
    }).concat(rou.length ? [{ txt: '🕵️ Roubar carta', sub: 'Sai uma das ' + rou.length + ' fechadas do adversário e vale para você.', fn: rouba }] : []));
  }
  // lista de escolhas dentro da mesma janela das cartas
  function opcoes(tit, sub, lista) {
    G.state = 'carta';
    $('cartasTit').textContent = tit; $('cartasSub').textContent = sub;
    var box = $('cartasLista'); box.innerHTML = ''; box.className = 'escolhas';
    lista.forEach(function (o) {
      var b = document.createElement('button'); b.className = 'ghost';
      b.innerHTML = o.txt + '<small>' + o.sub + '</small>';
      b.onclick = function () { S.click(); $('cartas').classList.add('hidden'); o.fn(); };
      box.appendChild(b);
    });
    $('btnCartasNao').classList.add('hidden');
    $('cartas').classList.remove('hidden');
  }
  // IA: de vez em quando abre uma carta na janela
  function iaCarta() {
    var t = G.turn;
    if (G.human[t] || !podeCarta(t) || Math.random() > REGRAS.iaCarta) return false;
    var ops = K.mao[t].map(function (c, i) { return c.usada ? -1 : i; }).filter(function (i) { return i >= 0; });
    var q = ops[Math.floor(Math.random() * ops.length)];
    abre(t);
    depois(1100, function () { if (G.state !== 'carta') return; vira(t, q); });
    return true;
  }

  /* ---------- cobranças especiais: pênalti, shootout, inverso, presidente e série final ---------- */
  // guarda o jogo como estava, faz a fila de cobranças e volta
  function cobra(fila) {
    K.volta = { world: G.world, turn: G.turn, touches: G.touches, setPiece: G.setPiece, restart: G.restart, placeMode: G.placeMode, placed: G.placed, gkBall: G.gkBall, foulCircle: G.foulCircle };
    K.fila = fila; K.sofreu = null;
    proxima();
  }
  function proxima() {
    var c = K.fila.shift();
    if (!c) return terminaCobrancas();
    if (!c.resposta) return monta(c);
    if (!G.human[c.kicker]) { c.tipo = Math.random() < 0.6 ? 'penalti' : 'shootout'; return monta(c); }
    opcoes('Resposta do ' + G.teams[c.kicker].name, 'Como você quer responder?', [
      { txt: '👑 Pênalti', sub: (FB.Pres.de(c.kicker) ? 'O presidente ' + FB.Pres.de(c.kicker) : 'O seu presidente') + ' cobra.', fn: function () { c.tipo = 'penalti'; monta(c); } },
      { txt: '⚡ Shootout', sub: 'Sai do meio-campo contra o goleiro.', fn: function () { c.tipo = 'shootout'; monta(c); } }
    ]);
  }
  function monta(c) {
    var t = c.kicker, dir = t === 0 ? 1 : -1, w = new FB.World(), b = FB.makeBody(W / 2 - dir * 46, H / 2, F.BR, 1, t, estrela(t) || 7, false);
    larga(); A.endSetPiece();
    G.special = c; G.restart = null; G.wall = null; G.move = null; G.prep = null; G.penaltyKicker = null; G.kDown = [0, 0];
    G.turn = t; G.touches = 0; G.announced = false; G.lob = false; G.ballDead = true;
    b.pres = !!c.pres;
    w.ball = FB.makeBody(W / 2, H / 2, F.BALLR, 0.4, -1, 0, true);
    w.bodies = [b, w.ball];
    w.keepers = [{ x: F.KHX + 6, y: H / 2, hx: F.KHX, hy: F.KHY, team: 0 }, { x: W - F.KHX - 6, y: H / 2, hx: F.KHX, hy: F.KHY, team: 1 }];
    w.onContact = A.onContact;
    G.world = w; G.state = 'aim';
    if (c.tipo === 'penalti') {
      A.setupPenalty(t, outro(t));
      if (c.inverso) A.toast('Pênalti inverso: se o ' + G.teams[t].name + ' errar, o gol é do ' + G.teams[outro(t)].name + '!', 3000);
      return;
    }
    c.t = REGRAS.tempoShootout;
    S.whistle('start');
    A.toast('Shootout do ' + G.teams[t].name + ': 3 toques. Avance e peça o Prepare-se para chutar.', 3000);
    G.updateHUD(); G.maybeAI();
  }
  // o toque terminou sem gol
  function resolveCobranca(m) {
    var c = G.special;
    if (c.tipo === 'penalti' || m.announced) return fimCobranca(false, m.keeperTouched ? 'Defendeu!' : null);
    G.touches++;
    if (!m.touched) return fimCobranca(false, 'Não tocou na bola!');
    if (G.touches >= 3) return fimCobranca(false, 'Acabaram os 3 toques!');
    G.state = 'aim'; A.toast('Toque ' + (G.touches + 1) + '/3', 1000);
    G.updateHUD(); G.maybeAI();
  }
  function fimCobranca(ok, msg) {
    var c = G.special; if (!c || c.fim) return;
    c.fim = true;
    larga(); G.penaltyKicker = null; G.announced = false; G.prep = null; G.move = null;
    if (!ok) G.world.stopAll();
    var gol = c.inverso ? !ok : ok, dono = c.inverso ? outro(c.kicker) : c.kicker, val = 1;
    if (c.serie) { G.serie.kicks[c.kicker]++; if (ok) G.serie.goals[c.kicker]++; }
    else if (gol) {
      var antes = G.score.slice(); val = valor(dono, null);
      G.score[dono] += val; G.stats[dono].gols += val; K.sofreu = outro(dono);
      anotaGol(dono, antes);
    }
    var bn = $('goalBanner');
    bn.innerHTML = (gol ? 'GOL!' + (val > 1 ? ' <em>x2</em>' : '') : ok ? 'NÃO VALE!' : 'PERDEU!') + '<small>' + (msg ? msg + ' ' : '') + (gol ? 'Gol do ' + (c.pres && FB.Pres.de(dono) ? 'presidente ' + FB.Pres.de(dono) : G.teams[dono].name) : c.inverso ? 'Inverso: o gol não conta' : G.teams[c.kicker].name) + '</small>';
    bn.style.setProperty('--c1', G.teams[gol ? dono : c.kicker].colors[0]);
    bn.classList.remove('hidden'); $('toast').classList.remove('show');
    if (gol) { S.goal(); A.confetti(c.kicker === 0 ? 'R' : 'L', dono); vibra([60, 40, 120]); } else S.whistle('short');
    G.state = 'goal'; G.goalT = 1.8; G.slowT = ok ? 0.8 : 0; G.ballDead = true;
    G.depois = c.serie ? proxSerie : proxima;
    G.updateHUD();
  }
  function terminaCobrancas() {
    var v = K.volta; G.special = null; K.volta = null;
    if (K.fim) return A.gameOver();
    if (K.sofreu !== null) { var s = K.sofreu; K.sofreu = null; return A.kickoff(s, false); }
    // ninguém marcou: o jogo volta exatamente de onde parou
    ['world', 'turn', 'touches', 'setPiece', 'restart', 'placeMode', 'placed', 'gkBall', 'foulCircle'].forEach(function (k) { G[k] = v[k]; });
    G.kDown = [0, 0]; G.announced = false; G.ballDead = true;
    A.toast('Segue o jogo! Vez do ' + G.teams[G.turn].name + '.', 2000);
    segue();
  }
  function comecaSerie() {
    larga(); G.state = 'wait'; G.world.stopAll();
    G.serie = { goals: [0, 0], kicks: [0, 0] };
    aviso('SHOOTOUTS', 'Empate: ' + REGRAS.cobrancas + ' para cada lado, depois alternados');
    S.whistle('end'); G.updateHUD();
    depois(2000, proxSerie);
  }
  function proxSerie() {
    var g = G.serie.goals, k = G.serie.kicks, N = REGRAS.cobrancas, fim;
    if (k[0] < N || k[1] < N) fim = g[0] > g[1] + (N - k[1]) || g[1] > g[0] + (N - k[0]);
    else fim = k[0] === k[1] && g[0] !== g[1];
    if (fim) { G.special = null; return A.gameOver(); }
    monta({ tipo: 'shootout', kicker: k[0] <= k[1] ? 0 : 1, serie: true });
  }
  // IA no shootout: não pode deixar passar o último toque sem chutar
  function forcaChute() {
    var c = G.special; if (!c || c.tipo !== 'shootout' || !G.ballInAttack(G.turn)) return false;
    var d = G.turn === 0 ? W - G.world.ball.x : G.world.ball.x;
    return G.touches === 2 || d < 360;
  }

  /* ---------- tela ---------- */
  function mmss(m) { var s = Math.max(0, Math.ceil(m * 60)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function painel() {
    if (!K.fase || !G.teams[0]) return;
    var c = G.special, n = K.fase.nome, l = limite();
    if (fase() === 'escalonado' || fase() === 'dado') n += ' ' + l + '×' + l;
    if (fase() === 'final') n = G.serie ? 'SHOOTOUTS ' + G.serie.goals[0] + ' × ' + G.serie.goals[1] : (K.ouro ? 'GOL DE OURO ' : 'MATCHBALL ') + l + '×' + l;
    if (c && c.tipo === 'shootout' && !c.fim && G.human[c.kicker] && !G.announced) n = '⚡ ' + Math.ceil(c.t) + ' s para chutar' + (c.serie ? ' · ' + G.serie.goals[0] + '×' + G.serie.goals[1] : '');
    if ($('goalTarget').textContent !== n) $('goalTarget').textContent = n;
    document.body.classList.toggle('fase-dobro', fase() === 'dobro');
    var ic = { x2: '✌️ x2', suspensao: '⛔', amarelo: '🟨', vermelho: '🟥', estrela: '⭐' };
    var h = K.efeitos.map(function (e) {
      return '<span style="--tc:' + G.teams[e.t].colors[0] + '">' + G.teams[e.t].short + ' ' + ic[e.tipo] + (e.num ? ' ' + e.num : '') + (e.fim ? ' ' + mmss(e.fim - G.mt) : '') + '</span>';
    }).join('');
    if ($('efeitos').innerHTML !== h) $('efeitos').innerHTML = h;
  }
  function hud() {
    if (!K.fase) return;
    var b = $('btnCartas'), t = G.turn, ok = G.human[t] && !G.aiBusy && podeCarta(t);
    b.classList.toggle('hidden', !ok);
    var tx = '<i>🃏</i> Cartas (' + fechadas(t).length + ')';
    if (b.dataset.tx !== tx) { b.dataset.tx = tx; b.innerHTML = tx; }
    painel();
  }
  // botão entrando em campo: vem da lateral mais perto até o lugar dele, em 1,1 s (só no desenho)
  function entrada(b) {
    if (!b.nasc) return 0;
    var u = (performance.now() - b.nasc) / 1100;
    if (u >= 1) { b.nasc = 0; return 0; }
    var falta = Math.pow(1 - Math.max(0, u), 3);
    return (b.y < H / 2 ? -(b.y + F.M - b.r) : H + F.M - b.r - b.y) * falta;
  }
  // luz dourada com raios girando embaixo do Jogador Estrela
  function brilho(ctx, b) {
    if (!ehEstrela(b)) return;
    var s = performance.now() / 1000, p = 0.5 + 0.5 * Math.sin(s * 5), r = b.r, i, a;
    ctx.save(); ctx.translate(b.x, b.y + entrada(b));
    var g = ctx.createRadialGradient(0, 0, r * 0.8, 0, 0, r * (2.1 + 0.3 * p));
    g.addColorStop(0, 'rgba(255,240,150,.95)'); g.addColorStop(0.4, 'rgba(255,196,30,.55)'); g.addColorStop(1, 'rgba(255,170,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,250,205,' + (0.55 + 0.35 * p) + ')';
    for (i = 0; i < 8; i++) {
      a = s * 0.9 + i * Math.PI / 4; var l = r * (i % 2 ? 1.6 : 2);
      ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.13) * r, Math.sin(a - 0.13) * r); ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l); ctx.lineTo(Math.cos(a + 0.13) * r, Math.sin(a + 0.13) * r); ctx.fill();
    }
    ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r + 3 + 1.5 * p, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  function marca(ctx, b, rot) {
    var s = b.pres ? '👑' : b.num === estrela(b.team) ? '⭐' : '';
    if (!s) return;
    ctx.save(); ctx.translate(b.x, b.y + entrada(b)); ctx.rotate(rot);
    ctx.font = '22px system-ui, "Segoe UI Emoji", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd34d'; ctx.fillText(s, 0, -b.r - 8);
    ctx.restore();
  }
  function bola(ctx, b) {
    if (!K.fase || fase() !== 'dobro' || G.special) return;
    var z = b.z || 0, x = b.x - z * 0.15, y = b.y - z * 0.2, r = b.r * (1 + z / 70), p = 0.5 + 0.5 * Math.sin(performance.now() / 160);
    ctx.save();
    ctx.globalAlpha = 0.6; ctx.fillStyle = '#ffbf1f'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1; ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 3; ctx.shadowColor = '#ffb400'; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(x, y, r + 4 + 3 * p, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  function init() {
    $('btnCartas').onclick = function () { S.init(); S.click(); if (G.human[G.turn] && podeCarta(G.turn)) abre(G.turn); };
    $('btnCartasNao').onclick = function () { S.click(); $('cartas').classList.add('hidden'); segue(); };
  }

  return {
    init: init, inicio: inicio, fechar: fechar, pontos: pontos, tick: tick, valor: valor, anotaGol: anotaGol, corCartao: corCartao, cartao: cartao,
    acabou: function () { return K.fim; }, ouro: function () { return K.ouro; }, iaCarta: iaCarta, forcaChute: forcaChute,
    resolveCobranca: resolveCobranca, fimCobranca: fimCobranca, hud: hud, entrada: entrada, forca: forca, brilho: brilho, marca: marca, bola: bola, vibra: vibra,
    REGRAS: REGRAS, CARTAS: CARTAS, abre: abre, estado: function () { return K; }   // estado: usado nos testes
  };
})();
