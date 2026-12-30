/* IA: testa jogadas possíveis simulando a física e escolhe a melhor (com erro conforme a dificuldade) */
window.FB = window.FB || {};
FB.AI = (function () {
  var F = FB.F, W = F.W, H = F.H;

  var P = {
    facil:   { nA: 0.13,  nP: 0.22, frac: 0.35, top: 6, kErr: 55, ann: 240, skipAnn: 0.35, think: 750, noLob: true },
    medio:   { nA: 0.062, nP: 0.10, frac: 0.6,  top: 3, kErr: 22, ann: 320, skipAnn: 0.1,  think: 650, gol: [16, 26] },
    dificil: { nA: 0.024, nP: 0.05, frac: 0.85, top: 1, kErr: 6,  ann: 380, skipAnn: 0,    think: 550, gol: [16, 26, 36], limpo: 1, smart: true, look: 4, robust: 6 },
    super:   { nA: 0.009, nP: 0.02, frac: 1,    top: 1, kErr: 2,  ann: 430, skipAnn: 0,    think: 500, gol: [16, 26, 36, 45], limpo: 2, smart: true, expert: true, look: 8, robust: 10 }
  };

  function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) * 1.15; }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function forca(b) { return FB.Kings.forca(b); }   // Jogador Estrela: toque mais forte
  function dirOf(t) { return t === 0 ? 1 : -1; }
  function goalX(t) { return t === 0 ? W : 0; }       // gol que o time t ataca
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

  function candidates(g, p) {
    var w = g.world, t = g.turn, ball = w.ball, dir = dirOf(t), gx = goalX(t);
    var mine = w.bodies.filter(function (b) { return !b.isBall && b.team === t; })
      .sort(function (a, b) { return dist(a, ball) - dist(b, ball); })
      .filter(function (b, i) { return i < (p.smart ? 6 : 4) || forca(b) > 1; });   // a estrela alcança bola distante
    if (g.penaltyKicker) mine = [g.penaltyKicker];
    var targets = [], i, j;
    if (g.announced) {
      [F.GY1 + 12, F.GY1 + 30, H / 2, F.GY2 - 30, F.GY2 - 12].forEach(function (y) { targets.push({ x: gx + dir * 25, y: y }); });
    } else {
      var dxs = [110, 220, 340], dys = [-150, 0, 150];
      for (i = 0; i < dxs.length; i++) for (j = 0; j < dys.length; j++)
        targets.push({ x: clamp(ball.x + dir * dxs[i], 30, W - 30), y: clamp(ball.y + dys[j], 30, H - 30) });
      w.bodies.filter(function (b) { return !b.isBall && b.team === t && (b.x - ball.x) * dir > -40 && dist(b, ball) < 450; })
        .sort(function (a, b) { return dist(a, ball) - dist(b, ball); })
        .slice(0, 4)
        .forEach(function (m) { targets.push({ x: m.x + dir * 40, y: m.y, mate: m }); });
    }
    var powers = g.announced ? [0.8, 0.92, 1] : [0.4, 0.65, 0.9];
    var out = [];
    mine.forEach(function (b) {
      targets.forEach(function (T) {
        if (T.mate === b) return;
        var dx = T.x - ball.x, dy = T.y - ball.y, dl = Math.hypot(dx, dy);
        if (dl < 1) return;
        dx /= dl; dy /= dl;
        var cx = ball.x - dx * (b.r + ball.r), cy = ball.y - dy * (b.r + ball.r);
        var ux = cx - b.x, uy = cy - b.y, ul = Math.hypot(ux, uy);
        if (ul < 1) return;
        ux /= ul; uy /= ul;
        if (ux * dx + uy * dy < 0.35) return;
        powers.forEach(function (pw) {
          var c = { b: w.bodies.indexOf(b), vx: ux * pw * F.MAXV, vy: uy * pw * F.MAXV };
          out.push(c);
          // bola alta (passa por cima dos botões) nos toques mais fortes
          if (pw >= 0.65 && !p.noLob) out.push(Object.assign({}, c, { lob: true }));
          // chute a gol no vermelho extremo
          if (g.announced && pw === 1) out.push(Object.assign({}, c, { extreme: true }));
        });
      });
    });
    // como uma pessoa: o botão mais perto da bola sempre é considerado, mesmo sem ângulo perfeito
    // (empurra a bola de frente ou raspando de um lado)
    mine.slice(0, g.penaltyKicker ? 1 : 2).forEach(function (b) {
      var bx = ball.x - b.x, by = ball.y - b.y, bl = Math.hypot(bx, by) || 1, base = Math.atan2(by, bx);
      [-0.18, 0, 0.18].forEach(function (off) {
        [0.45, 0.7, 0.9].forEach(function (pw) {
          var a = base + off * Math.min(1, 120 / bl);
          out.push({ b: w.bodies.indexOf(b), vx: Math.cos(a) * pw * F.MAXV, vy: Math.sin(a) * pw * F.MAXV, near: true });
        });
      });
    });
    var near = out.filter(function (c) { return c.near; }), rest = shuffle(out.filter(function (c) { return !c.near; }));
    // os lances do mais próximo nunca são descartados; dos outros, só uma parte (conforme a dificuldade)
    return near.concat(rest.slice(0, Math.max(8, Math.round(rest.length * p.frac))));
  }

  function simulate(g, c) {
    var w = g.world.clone(), t = g.turn, shooter = w.bodies[c.b];
    var rec = { first: null, touched: false, keeper: false, minGoal: 1e9 };
    w.onContact = function (a, b, s, obj) {
      if (typeof b === 'string') { if (b === 'keeper' && a.isBall && obj.team !== t) rec.keeper = true; return; }
      var ball = a.isBall ? a : (b.isBall ? b : null);
      if (ball) {
        var o = ball === a ? b : a;
        if (o.team === t) rec.touched = true;
        if (o === shooter && !rec.first) { rec.first = 'ball'; if (c.lob) FB.applyLob(ball); }
      } else if (a === shooter || b === shooter) {
        var other = a === shooter ? b : a;
        if (other.team !== t && !rec.first && s >= F.FOUL_MIN) rec.first = 'opp';
      }
    };
    var bv = FB.boostVel(c.vx, c.vy, !!c.extreme);
    var fo = forca(shooter);
    shooter.vx = bv.vx * fo; shooter.vy = bv.vy * fo;
    var dt = 1 / 200, time = 0, n = 0, gx = goalX(t);
    while (time < 3.5) {
      w.step(dt); time += dt; n++;
      var bl = w.ball, gd = Math.abs(bl.x - gx) + Math.max(0, Math.abs(bl.y - H / 2) - 60);
      if (gd < rec.minGoal) rec.minGoal = gd;
      if (w.goal || w.out) break;
      if (n % 10 === 0 && !w.moving()) break;
    }
    return { w: w, rec: rec, lob: !!c.lob, reach: dist(g.world.bodies[c.b], g.world.ball) / (fo * fo) };
  }

  function minDistTeam(w, p, team) {
    var m = 1e9;
    for (var i = 0; i < w.bodies.length; i++) {
      var b = w.bodies[i];
      if (!b.isBall && b.team === team) m = Math.min(m, dist(b, p));
    }
    return m;
  }

  // existe botão meu atrás da bola, em boa linha com o gol adversário?
  function behindScore(w, t) {
    var ball = w.ball, gx = goalX(t), best = 0;
    var gdx = gx - ball.x, gdy = H / 2 - ball.y, gl = Math.hypot(gdx, gdy) || 1;
    w.bodies.forEach(function (b) {
      if (b.isBall || b.team !== t) return;
      var dx = ball.x - b.x, dy = ball.y - b.y, d = Math.hypot(dx, dy) || 1;
      var cos = (dx * gdx + dy * gdy) / (d * gl);
      if (cos > 0.5 && d < 260) best = Math.max(best, 160 - d * 0.5 + cos * 40);
    });
    return best;
  }

  function score(g, p, sim) {
    var w = sim.w, r = sim.rec, t = g.turn, o = 1 - t, ball = w.ball;
    var ownGoal = t === 0 ? 'L' : 'R', oppGoal = t === 0 ? 'R' : 'L';
    if (w.goal === ownGoal) return -1e5;
    if (w.goal === oppGoal) return ((g.announced || !g.cfg.ruleShot) && !(g.noDirect && g.noDirect())) ? 1e5 : -2500;
    if (r.first === 'opp') return -3000 - Math.random();
    if (!r.touched) return -4000 - Math.random();
    if (w.out) {
      var res = FB.outResult(w, t);
      if (res.team !== t) return (res.kind === 'escanteio' ? -2600 : -1800) - Math.random();
      return (res.kind === 'escanteio' ? 350 : 60) + Math.random();   // saiu no adversário: a posse fica comigo
    }
    var prog = t === 0 ? ball.x / W : (W - ball.x) / W;
    var dOpp = minDistTeam(w, ball, o), dMine = minDistTeam(w, ball, t);
    var s = prog * 400;
    var continues = !g.announced && g.touches + 1 < 3;
    if (g.announced) {
      s += -r.minGoal * 4 + dOpp * 0.4;
      if (p.expert) s += behindScore(w, t) * 0.3;   // rebote a favor
    } else if (continues) {
      s += clamp(dOpp - dMine, -200, 200) * 1.5;
      if (p.smart) s += behindScore(w, t) * 1.2;
      if (p.expert) {
        // terminar perto do gol com chance de chute no próximo toque
        var dg = t === 0 ? W - ball.x : ball.x;
        if (dg < P.super.ann) s += 120;
      }
    } else {
      s += dOpp * 1.2 + prog * 200;
    }
    // a vez vai passar: não deixa a bola pronta para o adversário bater para o meu gol
    if (p.smart && !continues) s -= behindScore(w, o) * (prog < 0.5 ? 1.1 : 0.35);
    if (prog < 0.25) s -= 300;
    if (sim.lob) s -= 90;   // bola alta só quando compensa
    // botão longe da bola = jogada arriscada (o erro de mira cresce com a distância): prefere o mais próximo
    s -= Math.max(0, sim.reach - 60) * (g.announced ? 0.5 : 1.1);
    return s + Math.random() * 2;
  }

  // distância do goleiro à linha do gol, sem subir em cima da bola quando ela está na pequena área
  function fundo(d, ball, gl) { return Math.max(10, Math.min(d, Math.abs(ball.x - gl) - 20)); }

  // chance de gol (0 a 1) se eu chutar com o campo deste jeito, já contando o goleiro bem colocado
  function shotChance(g, w0, t) {
    var ball0 = w0.ball, dir = dirOf(t), gx = goalX(t), def = 1 - t;
    if (t === 0 ? ball0.x <= W / 2 : ball0.x >= W / 2) return 0;
    var w = w0.clone(), ball = w.ball, k = w.keepers[def], side = def === 0 ? 1 : -1;
    w.goal = null; w.out = null;
    if (k) {
      k.x = gx + side * fundo(32, ball, gx);
      k.y = H / 2 + (ball.y - H / 2) * ((k.x - gx) / ((ball.x - gx) || 1));
    }
    var mine = w.bodies.filter(function (b) { return !b.isBall && b.team === t; })
      .sort(function (a, b) { return dist(a, ball) - dist(b, ball); }).filter(function (b, i) { return i < 2 || forca(b) > 1; });
    var fake = { world: w, turn: t }, goals = 0, name = t === 0 ? 'R' : 'L';
    mine.forEach(function (b) {
      if (dist(b, ball) > 300 * forca(b)) return;
      [F.GY1 + 14, F.GY1 + 34, F.GY2 - 34, F.GY2 - 14].forEach(function (y) {
        var dx = gx + dir * 25 - ball.x, dy = y - ball.y, dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
        var ux = ball.x - dx * (b.r + ball.r) - b.x, uy = ball.y - dy * (b.r + ball.r) - b.y, ul = Math.hypot(ux, uy);
        if (ul < 1 || (ux * dx + uy * dy) / ul < 0.35) return;
        var c = { b: w.bodies.indexOf(b), vx: ux / ul * F.MAXV, vy: uy / ul * F.MAXV };
        if (simulate(fake, c).w.goal === name) goals++;
        else if (simulate(fake, Object.assign({ lob: true }, c)).w.goal === name) goals++;
      });
    });
    return goals ? 0.4 + 0.6 * Math.min(1, (goals - 1) / 3) : 0;
  }

  // mesma jogada com a mira um pouco torta (o erro que a IA pode cometer)
  function tilt(c, a) {
    var cs = Math.cos(a), sn = Math.sin(a);
    return Object.assign({}, c, { vx: c.vx * cs - c.vy * sn, vy: c.vx * sn + c.vy * cs });
  }

  // difícil e muito difícil: pensa melhor nas jogadas mais promissoras
  //  - chute: prefere o que ainda entra se a mira sair um pouco torta
  //  - passe: evita o que vira falta ou bola perdida por pouco e procura deixar a bola pronta para o chute
  function refineOne(g, p, r) {
    var offs = g.announced ? [-1, -0.5, 0.5, 1] : [-0.8, 0.8], sum = 0;
    offs.forEach(function (o) { var c = tilt(r.c, o * p.nA); sum += score(g, p, simulate(g, c)); });
    var s = (r.s + sum) / (offs.length + 1);
    if (!g.announced && g.touches + 1 < 3 && !r.sim.w.goal && !r.sim.w.out && r.sim.rec.touched && r.sim.rec.first === 'ball')
      s += 700 * shotChance(g, r.sim.w, g.turn);
    r.s = s;
  }

  function plan(g, cb) {
    var p = P[g.cfg.diff] || P.medio;
    var cands = candidates(g, p), res = [], i = 0, token = g.session, vez = g.aiTurnId;
    function velho() { return token !== g.session || vez !== g.aiTurnId; }   // mudou a fase ou saiu uma carta: larga a conta
    function chunk() {
      if (velho()) return;
      var end = Math.min(cands.length, i + 8);
      for (; i < end; i++) { var sm = simulate(g, cands[i]); res.push({ c: cands[i], sim: sm, s: score(g, p, sm) }); }
      if (i < cands.length) return setTimeout(chunk, 0);
      res.sort(function (a, b) { return b.s - a.s; });
      if (!p.smart) return finish();
      todos = res;
      best = res.slice(0, g.announced ? p.robust : p.look);
      setTimeout(refine, 0);
    }
    var best = null, todos = null, j = 0;
    function refine() {
      if (velho()) return;
      if (j < best.length) { refineOne(g, p, best[j++]); return setTimeout(refine, 0); }
      res = best.sort(function (a, b) { return b.s - a.s; });
      finish();
    }
    function finish() {
      function erra(pick) {
        var ang = Math.atan2(pick.vy, pick.vx) + gauss() * p.nA;
        var sp = Math.min(F.MAXV, Math.hypot(pick.vx, pick.vy) * (1 + gauss() * p.nP));
        return { b: pick.b, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, lob: !!pick.lob, extreme: !!pick.extreme };
      }
      if (!p.limpo) return cb(erra(res[Math.floor(Math.random() * Math.min(p.top, res.length))].c));
      // difícil e muito difícil: confere o toque antes de soltar; se for bater primeiro no adversário, troca de mira ou de jogada
      var mv = null, lista = res.concat(todos.filter(function (r) { return res.indexOf(r) < 0 && r.sim.rec.first === 'ball'; }).slice(0, 12));
      for (var i = 0; i < lista.length; i++) for (var k = 0; k < 3; k++) {
        mv = erra(lista[i].c);
        if (!comete(mv)) return cb(mv);
      }
      // procura outro caminho: qualquer botão que chegue na bola antes de bater em alguém
      var ball = g.world.ball, quem = g.penaltyKicker ? [g.penaltyKicker] : g.world.bodies.filter(function (b) { return !b.isBall && b.team === g.turn; }).sort(function (a, b) { return dist(a, ball) - dist(b, ball); });
      for (var q = 0; q < quem.length; q++) for (var o = 0; o < 7; o++) {
        var b = quem[q], d = dist(b, ball), a = Math.atan2(ball.y - b.y, ball.x - b.x) + [0, 1, -1, 2, -2, 3, -3][o] * 0.3 * Math.min(1, (b.r + ball.r) / d);
        var c = { b: g.world.bodies.indexOf(b), vx: Math.cos(a) * F.MAXV * (d > 250 ? 1 : 0.7), vy: Math.sin(a) * F.MAXV * (d > 250 ? 1 : 0.7) }, sm = simulate(g, c);
        if (sm.rec.first === 'ball' && !sm.w.goal && !comete(c)) return cb(c);
      }
      // nenhuma jogada limpa: toque fraco, que só encosta e não é falta
      mv.lob = mv.extreme = false;
      for (var f = 0; f < 6 && comete(mv); f++) { mv.vx *= 0.7; mv.vy *= 0.7; }
      cb(mv);
    }
    function comete(mv) {
      return (p.limpo > 1 ? [0, -0.02, 0.02] : [0]).some(function (a) { return simulate(g, tilt(mv, a)).rec.first === 'opp'; });
    }
    setTimeout(chunk, 0);
  }

  function shouldAnnounce(g) {
    var p = P[g.cfg.diff] || P.medio, t = g.turn, w = g.world, ball = w.ball;
    if (!g.ballInAttack(t)) return false;
    if (g.noDirect && g.noDirect()) return false;   // lateral/escanteio: não pode direto ao gol
    var dgoal = t === 0 ? W - ball.x : ball.x;
    var gx = goalX(t), gdx = gx - ball.x, gdy = H / 2 - ball.y, gl = Math.hypot(gdx, gdy) || 1;
    var alc = 1;   // com a estrela por perto, dá para chutar de mais longe
    var shooter = w.bodies.filter(function (b) {
      if (b.isBall || b.team !== t) return false;
      var dx = ball.x - b.x, dy = ball.y - b.y, d = Math.hypot(dx, dy) || 1;
      var ok = d < 280 * forca(b) && (dx * gdx + dy * gdy) / (d * gl) > 0.45;
      if (ok) alc = Math.max(alc, forca(b));
      return ok;
    }).length;
    if (!shooter) return false;
    var ann = p.ann * alc * alc;
    if (Math.random() < p.skipAnn) return false;
    if (p.smart && g.touches < 2) {
      // ainda tem toque sobrando: só chuta se tiver chance de verdade; senão procura posição melhor
      return dgoal < ann * 1.3 && shotChance(g, w, t) >= 0.4;
    }
    if (dgoal < ann) return true;
    if (g.touches === 2 && dgoal < ann * 1.5) return true;
    return false;
  }

  // chutes que o adversário tem agora e que entrariam sem goleiro: [{ peso, pts: caminho da bola perto do gol }]
  function chutes(g, def) {
    var w0 = g.world, t = 1 - def, gx = goalX(t), dir = dirOf(t), ball = w0.ball, nome = t === 0 ? 'R' : 'L', out = [];
    var quem = g.penaltyKicker ? [g.penaltyKicker] : w0.bodies.filter(function (b) { return !b.isBall && b.team === t; })
      .sort(function (a, b) { return dist(a, ball) - dist(b, ball); }).filter(function (b, i) { return i < 3 || forca(b) > 1; });
    quem.forEach(function (b) {
      var d = dist(b, ball), fo = forca(b);
      if (d > 420 * fo) return;
      [F.GY1 + 13, F.GY1 + 40, H / 2, F.GY2 - 40, F.GY2 - 13].forEach(function (y) {
        var dx = gx + dir * 12 - ball.x, dy = y - ball.y, dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
        var ux = ball.x - dx * (b.r + ball.r) - b.x, uy = ball.y - dy * (b.r + ball.r) - b.y, ul = Math.hypot(ux, uy);
        if (ul < 1 || (ux * dx + uy * dy) / ul < 0.3) return;
        [false, true].forEach(function (lob) {
          var w = w0.clone(), s = w.bodies[w0.bodies.indexOf(b)], pts = [], tocou = false, falta = false;
          w.goal = null; w.out = null; w.keepers[def] = null;
          w.onContact = function (a, c) {
            if (typeof c === 'string' || tocou) return;
            if ((a === s && c.isBall) || (c === s && a.isBall)) { tocou = true; if (lob) FB.applyLob(w.ball); }
            else if ((a === s && c.team === def) || (c === s && a.team === def)) falta = true;
          };
          var v = FB.boostVel(ux / ul * F.MAXV, uy / ul * F.MAXV, false);
          s.vx = v.vx * fo; s.vy = v.vy * fo;
          for (var n = 0; n < 400 && !w.goal && !w.out && !falta; n++) {
            w.step(1 / 200);
            if (Math.abs(w.ball.x - gx) < 70) pts.push([w.ball.x, w.ball.y]);
            if (n % 20 === 19 && !w.moving()) break;
          }
          if (w.goal === nome && !falta) out.push({ peso: 1 / (1 + d / 150), pts: pts });
        });
      });
    });
    return out;
  }

  // onde a IA coloca o goleiro quando o adversário pede "Prepare-se"
  // cabe(p): devolve a posição dentro da pequena área, ou null se um botão ou a bola estiver no lugar
  function keeperSpot(g, def, cabe) {
    var p = P[g.cfg.diff] || P.medio, ball = g.world.ball;
    var gl = def === 0 ? 0 : W, side = def === 0 ? 1 : -1;
    function naLinha(d) {   // na reta entre a bola e o meio do gol
      d = fundo(d, ball, gl);
      return { x: gl + side * d, y: H / 2 + (ball.y - H / 2) * (d / (Math.abs(ball.x - gl) || 1)) };
    }
    var pos = naLinha(16);
    if (p.gol) {
      // do médio para cima: estuda os chutes possíveis e fica onde fecha mais deles
      var ch = chutes(g, def), bv = -1e9;
      p.gol.forEach(function (d) {
        var meio = naLinha(d);
        for (var y = F.GY1 + 6; y <= F.GY2 - 6; y += 4) {
          var c = cabe({ x: meio.x, y: y }); if (!c) continue;
          var v = -Math.abs(c.y - meio.y) * 0.004;
          ch.forEach(function (s) {
            var perto = 1e9;
            s.pts.forEach(function (q) { if (Math.abs(q[0] - c.x) < F.KHX + F.BALLR) perto = Math.min(perto, Math.abs(q[1] - c.y)); });
            if (perto < F.KHY + F.BALLR - 3) v += s.peso * (1 + 0.2 * (1 - perto / 36));
          });
          if (v > bv) { bv = v; pos = c; }
        }
      });
    }
    return cabe({ x: pos.x, y: pos.y + gauss() * p.kErr }) || cabe(pos);
  }

  function thinkTime(g) { return (P[g.cfg.diff] || P.medio).think; }

  return { plan: plan, shouldAnnounce: shouldAnnounce, keeperSpot: keeperSpot, thinkTime: thinkTime };
})();
