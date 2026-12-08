// Liga Kampung — render: everything the eye sees, on one canvas.
// The pitch with its marked areas, the crowd ring, the players and kits,
// the ball with its shadow and motion streak, and the scoreboard.
var LK = window.LK || (window.LK = {});

LK.render = {
  crowd: [], // {x, y, color, phase, base}

  buildCrowd: function () {
    var P = LK.PITCH;
    var spots = [];
    var push = function (x, y) {
      spots.push({
        x: x,
        y: y,
        color: LK.CROWD_COLORS[Math.floor(Math.random() * LK.CROWD_COLORS.length)],
        phase: Math.random() * Math.PI * 2,
        base: y,
      });
    };
    // Side stands: columns of fans left and right of the pitch.
    for (var sx = 14; sx < P.x - 8; sx += 15) {
      for (var sy = P.y + 14; sy < P.y + P.h - 6; sy += 15) push(sx, sy);
    }
    for (var rx = P.x + P.w + 14; rx < LK.CANVAS_W - 8; rx += 15) {
      for (var ry = P.y + 14; ry < P.y + P.h - 6; ry += 15) push(rx, ry);
    }
    // Bottom stand: three rows under the pitch.
    for (var bx = 12; bx < LK.CANVAS_W - 8; bx += 15) {
      for (var by = P.y + P.h + 14; by < LK.CANVAS_H - 8; by += 15) push(bx, by);
    }
    // Top stand: one row between the scoreboard and the pitch.
    for (var tx = 12; tx < LK.CANVAS_W - 8; tx += 15) push(tx, LK.BOARD_H + 11);
    this.crowd = spots;
  },

  drawPitch: function (ctx) {
    var P = LK.PITCH;
    // Mown stripes.
    for (var i = 0; i < 10; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#3a9e4b' : '#348e43';
      ctx.fillRect(P.x + (P.w / 10) * i, P.y, P.w / 10 + 1, P.h);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    // Boundary, halfway line, centre circle and spot.
    ctx.strokeRect(P.x, P.y, P.w, P.h);
    ctx.beginPath();
    ctx.moveTo(P.x + P.w / 2, P.y);
    ctx.lineTo(P.x + P.w / 2, P.y + P.h);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(P.x + P.w / 2, P.y + P.h / 2, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(P.x + P.w / 2, P.y + P.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes, six-yard boxes, penalty spots and arcs.
    this.drawBox(ctx, P.x, P.y, 1);
    this.drawBox(ctx, P.x + P.w, P.y, -1);
    // Corner arcs.
    ctx.beginPath();
    ctx.arc(P.x, P.y, 12, 0, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(P.x + P.w, P.y, 12, Math.PI / 2, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(P.x, P.y + P.h, 12, -Math.PI / 2, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(P.x + P.w, P.y + P.h, 12, Math.PI, Math.PI * 1.5);
    ctx.stroke();
  },

  drawBox: function (ctx, goalLineX, topY, dir) {
    var P = LK.PITCH;
    var midY = topY + P.h / 2;
    ctx.strokeRect(Math.min(goalLineX, goalLineX + dir * 150), midY - 165, 150, 330);
    ctx.strokeRect(Math.min(goalLineX, goalLineX + dir * 62), midY - 95, 62, 190);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(goalLineX + dir * 108, midY, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(goalLineX + dir * 150, midY - 92, 52, dir === 1 ? -0.93 : Math.PI - 0.93, dir === 1 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
  },

  drawGoals: function (ctx) {
    var P = LK.PITCH;
    var midY = P.y + P.h / 2;
    var half = LK.GOAL_MOUTH / 2;
    var goals = [
      { x: P.x, dir: -1 },
      { x: P.x + P.w, dir: 1 },
    ];
    for (var g = 0; g < goals.length; g++) {
      var gx = goals[g].x;
      var dir = goals[g].dir;
      // Net: pale box behind the line.
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(Math.min(gx, gx + dir * LK.GOAL_DEPTH), midY - half, LK.GOAL_DEPTH, LK.GOAL_MOUTH);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1;
      for (var ny = midY - half; ny <= midY + half; ny += 12) {
        ctx.beginPath();
        ctx.moveTo(gx, ny);
        ctx.lineTo(gx + dir * LK.GOAL_DEPTH, ny);
        ctx.stroke();
      }
      // Posts and crossbar.
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(gx, midY - half);
      ctx.lineTo(gx, midY + half);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(gx, midY - half);
      ctx.lineTo(gx + dir * LK.GOAL_DEPTH, midY - half);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(gx, midY + half);
      ctx.lineTo(gx + dir * LK.GOAL_DEPTH, midY + half);
      ctx.stroke();
    }
  },

  drawCrowd: function (ctx, time) {
    var cheer = LK.match.crowdCheer;
    var wave = LK.match.crowdWave;
    for (var i = 0; i < this.crowd.length; i++) {
      var c = this.crowd[i];
      var jump = 0;
      if (cheer > 0.05) jump = Math.abs(Math.sin(time * 14 + c.phase)) * 9 * cheer;
      else jump = Math.sin(wave * 2 + c.x * 0.02) * 1.2; // gentle wave on the title screen
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.arc(c.x, c.base - jump, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  drawPlayers: function (ctx) {
    var players = LK.players;
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      var team = LK.TEAMS[p.team];
      // Shadow.
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(p.x + 2, p.y + LK.PLAYER_R - 2, LK.PLAYER_R, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Kit: a circle with the team's colour and a white trim ring.
      ctx.fillStyle = team.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, LK.PLAYER_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = team.trim;
      ctx.lineWidth = 2;
      ctx.stroke();
      // Facing tick.
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.faceX * (LK.PLAYER_R + 4), p.y + p.faceY * (LK.PLAYER_R + 4));
      ctx.stroke();
      // Shirt number.
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(p.number), p.x, p.y + 0.5);
      // Controlled player: white ring plus a marker above.
      if (p.controlled) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, LK.PLAYER_R + 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - LK.PLAYER_R - 16);
        ctx.lineTo(p.x - 6, p.y - LK.PLAYER_R - 24);
        ctx.lineTo(p.x + 6, p.y - LK.PLAYER_R - 24);
        ctx.closePath();
        ctx.fill();
      }
      // Tired players get a small puff above their heads.
      if (p.tired) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText('~', p.x, p.y - LK.PLAYER_R - 12);
      }
    }
  },

  drawBall: function (ctx) {
    var b = LK.ball;
    // Motion streak: the last few positions, fading.
    for (var i = 0; i < b.trail.length; i++) {
      var t = b.trail[i];
      var a = (i / b.trail.length) * 0.25;
      ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(t.x, t.y, LK.BALL_R * (0.4 + 0.6 * (i / b.trail.length)), 0, Math.PI * 2);
      ctx.fill();
    }
    // Shadow stays on the grass; the ball rises above it.
    var lift = b.z * 0.55;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 3, LK.BALL_R + 1, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    var scale = 1 + b.z / 260;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x, b.y - lift, LK.BALL_R * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Pentagon dot so the ball reads while spinning.
    ctx.fillStyle = '#222222';
    ctx.beginPath();
    ctx.arc(b.x, b.y - lift, 2.6 * scale, 0, Math.PI * 2);
    ctx.fill();
  },

  drawBoard: function (ctx) {
    var W = LK.CANVAS_W;
    ctx.fillStyle = '#10231a';
    ctx.fillRect(0, 0, W, LK.BOARD_H);
    ctx.fillStyle = '#1d4d33';
    ctx.fillRect(0, LK.BOARD_H - 4, W, 4);
    var m = LK.match;
    var t0 = LK.TEAMS[0];
    var t1 = LK.TEAMS[1];
    ctx.textBaseline = 'middle';
    // Home team, left.
    ctx.fillStyle = t0.color;
    ctx.fillRect(16, 10, 26, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(t0.name.toUpperCase(), 50, 24);
    // Score, centre.
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(m.score[0] + '  -  ' + m.score[1], W / 2, 25);
    // Away team, right.
    ctx.textAlign = 'right';
    ctx.fillText(t1.name.toUpperCase(), W - 50, 24);
    ctx.fillStyle = t1.color;
    ctx.fillRect(W - 42, 10, 26, 26);
    // Clock under the score.
    var s = Math.max(0, Math.ceil(m.timeLeft));
    var mm = String(Math.floor(s / 60));
    var ss = ('0' + (s % 60)).slice(-2);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(mm + ':' + ss, W / 2, 46);
    ctx.fillStyle = '#9db8a6';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('LIGA KAMPUNG', 16, 46);
    ctx.textAlign = 'right';
    var state = m.state === 'fulltime' ? 'FULL TIME' : m.state === 'goal' ? 'GOOOL!' : 'BABAK 1';
    ctx.fillText(state, W - 16, 46);
  },

  drawHints: function (ctx) {
    var p = LK.controlledPlayer(LK.players);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, LK.CANVAS_H - 26, LK.CANVAS_W, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('WASD / panah gerak  •  J umpan  •  K / klik mouse tembak  •  Shift lari  •  P jeda', 14, LK.CANVAS_H - 13);
    // Stamina bar of the controlled player, bottom right.
    if (p) {
      ctx.textAlign = 'right';
      ctx.fillStyle = p.tired ? '#ff6b6b' : '#9db8a6';
      ctx.fillText('STAMINA', LK.CANVAS_W - 190, LK.CANVAS_H - 13);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(LK.CANVAS_W - 180, LK.CANVAS_H - 20, 150, 12);
      ctx.fillStyle = p.tired ? '#ff6b6b' : '#06d6a0';
      ctx.fillRect(LK.CANVAS_W - 180, LK.CANVAS_H - 20, 150 * (p.stamina / 100), 12);
    }
  },

  drawBanner: function (ctx, text, sub) {
    var W = LK.CANVAS_W;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 250, W, 110);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, W / 2, 295);
    if (sub) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(sub, W / 2, 340);
    }
  },

  drawTitle: function (ctx) {
    var W = LK.CANVAS_W;
    ctx.fillStyle = 'rgba(6,20,12,0.72)';
    ctx.fillRect(0, 0, W, LK.CANVAS_H);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 72px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LIGA KAMPUNG', W / 2, 250);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('PS Kampung Baru  vs  FC Sawah Hijau', W / 2, 320);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#cfe3d4';
    ctx.fillText('Sepak bola kampung 5 lawan 5 — bawa bola ke gawang lawan, jaga staminamu.', W / 2, 360);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Tekan tombol apa saja / klik untuk mulai', W / 2, 430);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#9db8a6';
    ctx.fillText('WASD gerak  •  J umpan  •  K tembak  •  klik mouse tembak ke arah kursor  •  Shift lari', W / 2, 470);
  },

  drawFulltime: function (ctx) {
    var W = LK.CANVAS_W;
    var m = LK.match;
    ctx.fillStyle = 'rgba(6,20,12,0.78)';
    ctx.fillRect(0, 0, W, LK.CANVAS_H);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 56px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PELUIT PANJANG', W / 2, 210);
    var winner =
      m.score[0] > m.score[1] ? 'PS Kampung Baru menang!' : m.score[0] < m.score[1] ? 'FC Sawah Hijau menang!' : 'Hasil imbang!';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(LK.TEAMS[0].name + '  ' + m.score[0] + ' - ' + m.score[1] + '  ' + LK.TEAMS[1].name, W / 2, 300);
    ctx.font = '22px sans-serif';
    ctx.fillText(winner, W / 2, 350);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#cfe3d4';
    ctx.fillText(
      'Umpan ' + LK.matchStats.passes + '   •   Tembakan ' + LK.matchStats.shots + '   •   Tekel ' + LK.matchStats.tackles,
      W / 2,
      400
    );
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Tekan R untuk main lagi', W / 2, 460);
  },

  draw: function (ctx, time) {
    var m = LK.match;
    ctx.fillStyle = '#0c1f14';
    ctx.fillRect(0, 0, LK.CANVAS_W, LK.CANVAS_H);
    this.drawCrowd(ctx, time);
    this.drawPitch(ctx);
    this.drawGoals(ctx);
    this.drawPlayers(ctx);
    this.drawBall(ctx);
    this.drawBoard(ctx);
    if (m.state === 'play' || m.state === 'countdown' || m.state === 'goal') this.drawHints(ctx);
    if (m.state === 'title') this.drawTitle(ctx);
    if (m.state === 'countdown') {
      var n = Math.max(1, m.countdown);
      this.drawBanner(ctx, String(n), 'Siap-siap...');
    }
    if (m.state === 'goal') {
      var sc = LK.TEAMS[m.scorer].name;
      this.drawBanner(ctx, m.goalMessage, sc + '  ' + m.score[0] + ' - ' + m.score[1]);
    }
    if (m.state === 'fulltime') this.drawFulltime(ctx);
  },
};
