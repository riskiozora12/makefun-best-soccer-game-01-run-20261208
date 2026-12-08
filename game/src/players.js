// Liga Kampung — players: movement, stamina, control and tackling.
// The human controls one outfield player at a time (nearest to the ball,
// ringed in white); the rest of their team runs on simple support logic.
var LK = window.LK || (window.LK = {});

LK.makePlayer = function (team, role, x, y, number) {
  return {
    team: team,
    role: role,
    number: number,
    x: x,
    y: y,
    vx: 0,
    vy: 0,
    faceX: team === 0 ? 1 : -1,
    faceY: 0,
    stamina: 100,
    tired: false,
    tackleTimer: 0,
    homeX: x,
    homeY: y,
    targetX: x,
    targetY: y,
    controlled: false,
  };
};

LK.buildTeams = function () {
  var players = [];
  for (var t = 0; t < 2; t++) {
    for (var i = 0; i < LK.FORMATION.length; i++) {
      var f = LK.FORMATION[i];
      var x = t === 0 ? f.x : LK.PITCH.x + LK.PITCH.w - (f.x - LK.PITCH.x);
      var y = f.y;
      players.push(LK.makePlayer(t, f.role, x, y, i + 1));
    }
  }
  return players;
};

// The controlled player: nearest outfield player of team 0 to the ball.
LK.pickControlled = function (players) {
  var best = null;
  var bestD = 1e9;
  for (var i = 0; i < players.length; i++) {
    var p = players[i];
    if (p.team !== 0 || p.role === 'GK') continue;
    var dx = LK.ball.x - p.x;
    var dy = LK.ball.y - p.y;
    var d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  for (var j = 0; j < players.length; j++) players[j].controlled = false;
  if (best) best.controlled = true;
  return best;
};

LK.controlledPlayer = function (players) {
  for (var i = 0; i < players.length; i++) if (players[i].controlled) return players[i];
  return LK.pickControlled(players);
};

// Move a player toward (tx, ty) at up to `speed`, facing the way it moves.
LK.steerPlayer = function (p, tx, ty, speed, dt) {
  var dx = tx - p.x;
  var dy = ty - p.y;
  var d = Math.sqrt(dx * dx + dy * dy);
  if (d < 2) {
    p.vx = 0;
    p.vy = 0;
    return;
  }
  var step = Math.min(d, speed * dt);
  p.x += (dx / d) * step;
  p.y += (dy / d) * step;
  p.faceX = dx / d;
  p.faceY = dy / d;
  p.vx = (dx / d) * speed;
  p.vy = (dy / d) * speed;
};

// The human's movement: WASD/arrows, Shift to sprint (drains stamina).
LK.updateControlled = function (p, dt) {
  var mv = LK.input.moveVector();
  var sprinting = LK.input.sprinting() && p.stamina > 5 && (mv.x !== 0 || mv.y !== 0);
  var speed = LK.WALK_SPEED;
  if (p.stamina < 20) speed = LK.TIRED_SPEED;
  else if (sprinting) speed = LK.SPRINT_SPEED;
  p.x += mv.x * speed * dt;
  p.y += mv.y * speed * dt;
  if (mv.x !== 0 || mv.y !== 0) {
    p.faceX = mv.x;
    p.faceY = mv.y;
    var len = Math.sqrt(mv.x * mv.x + mv.y * mv.y);
    p.faceX /= len;
    p.faceY /= len;
  }
  if (sprinting) p.stamina = Math.max(0, p.stamina - 24 * dt);
  else p.stamina = Math.min(100, p.stamina + (mv.x !== 0 || mv.y !== 0 ? 8 : 15) * dt);
  p.tired = p.stamina < 20;
  var P = LK.PITCH;
  p.x = Math.max(P.x + LK.PLAYER_R, Math.min(P.x + P.w - LK.PLAYER_R, p.x));
  p.y = Math.max(P.y + LK.PLAYER_R, Math.min(P.y + P.h - LK.PLAYER_R, p.y));
  if (p.tackleTimer > 0) p.tackleTimer -= dt;
};

// A defender standing on the carrier steals — but only after pressing
// for a moment, so the carrier gets a chance to pass or turn away.
LK.updateTackles = function (players, dt) {
  var b = LK.ball;
  if (!b.owner) return;
  for (var i = 0; i < players.length; i++) {
    var p = players[i];
    if (p.team === b.owner.team || p.role === 'GK') continue;
    if (p.tackleTimer > 0) {
      p.tackleTimer -= dt;
      p.pressTime = 0;
      continue;
    }
    var dx = b.x - p.x;
    var dy = b.y - p.y;
    if (Math.sqrt(dx * dx + dy * dy) < LK.TACKLE_RANGE) {
      p.pressTime = (p.pressTime || 0) + dt;
      if (p.pressTime < 0.35) continue;
      var ang = Math.atan2(dy, dx) + (Math.random() - 0.5) * 1.2;
      b.kick(Math.cos(ang) * 260, Math.sin(ang) * 260, 60);
      b.lastTouch = p.team;
      b.looseTimer = 0.35;
      p.tackleTimer = LK.TACKLE_COOLDOWN;
      p.pressTime = 0;
      LK.matchStats.tackles++;
      LK.audio.kick(false);
      return;
    }
    p.pressTime = 0;
  }
};

// Pick the best pass target: a teammate ahead of the carrier, in the
// direction the carrier faces (or moves), preferring the open one.
LK.bestPassTarget = function (carrier, players) {
  var best = null;
  var bestScore = -1e9;
  for (var i = 0; i < players.length; i++) {
    var p = players[i];
    if (p.team !== carrier.team || p === carrier) continue;
    var dx = p.x - carrier.x;
    var dy = p.y - carrier.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d < 40) continue;
    var dot = (dx * carrier.faceX + dy * carrier.faceY) / Math.max(1, d);
    var ahead = (p.x - 640) * LK.TEAMS[carrier.team].dir; // progress upfield
    var score = dot * 2 + ahead / 400 - d / 900;
    if (score > bestScore) {
      bestScore = score;
      best = p;
    }
  }
  return best;
};

LK.passBall = function (carrier, players) {
  var target = LK.bestPassTarget(carrier, players);
  if (!target) return false;
  var dx = target.x - carrier.x;
  var dy = target.y - carrier.y;
  var d = Math.sqrt(dx * dx + dy * dy);
  var lead = 0.28; // lead the receiver a little, so the pass travels
  var tx = target.x + target.vx * lead;
  var ty = target.y + target.vy * lead;
  var tdx = tx - carrier.x;
  var tdy = ty - carrier.y;
  var td = Math.sqrt(tdx * tdx + tdy * tdy) || 1;
  LK.ball.kick((tdx / td) * LK.PASS_SPEED, (tdy / td) * LK.PASS_SPEED, 70);
  LK.ball.lastTouch = carrier.team;
  LK.matchStats.passes++;
  LK.audio.pass();
  return true;
};

LK.shootBall = function (carrier, tx, ty) {
  var dx = tx - carrier.x;
  var dy = ty - carrier.y;
  var d = Math.sqrt(dx * dx + dy * dy) || 1;
  // A shot rises: give it lift so the ball climbs off the grass.
  LK.ball.kick((dx / d) * LK.SHOT_SPEED, (dy / d) * LK.SHOT_SPEED, 260);
  LK.ball.lastTouch = carrier.team;
  LK.matchStats.shots++;
  LK.audio.kick(true);
};
