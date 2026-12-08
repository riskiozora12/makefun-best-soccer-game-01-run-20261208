// Liga Kampung — ai: how the other nine players think.
// Attackers dribble, pass when pressed and shoot when close; defenders
// press the carrier and cover; goalkeepers hold their line and charge.
var LK = window.LK || (window.LK = {});

LK.aiThink = function (players, dt) {
  var b = LK.ball;
  var P = LK.PITCH;
  for (var i = 0; i < players.length; i++) {
    var p = players[i];
    if (p.controlled) continue;
    if (p.tackleTimer > 0) p.tackleTimer -= dt;
    p.stamina = Math.min(100, p.stamina + 10 * dt);
    p.tired = p.stamina < 20;

    if (p.role === 'GK') {
      LK.aiGoalkeeper(p, dt);
      continue;
    }
    var hasBall = b.owner === p;
    var myTeamHasBall = b.owner && b.owner.team === p.team;
    var speed = p.tired ? LK.TIRED_SPEED : LK.WALK_SPEED;

    if (hasBall) {
      LK.aiCarrier(p, players, dt);
    } else if (myTeamHasBall) {
      // Support: hold a spot upfield of the ball, spread across the pitch.
      var dir = LK.TEAMS[p.team].dir;
      var tx = p.homeX + dir * 130 + (b.x - 640) * 0.25;
      var ty = p.homeY + (b.y - 370) * 0.3;
      LK.steerPlayer(p, tx, ty, speed * 0.85, dt);
    } else {
      // Defending: the nearest outfield player presses the carrier,
      // the rest drop goal-side between the ball and their own goal.
      var nearest = LK.nearestDefender(p.team, players);
      if (nearest === p) {
        var cx = b.owner ? b.owner.x : b.x;
        var cy = b.owner ? b.owner.y : b.y;
        LK.steerPlayer(p, cx, cy, speed * 0.97, dt);
      } else {
        var goalX = p.team === 0 ? P.x : P.x + P.w;
        var gx = goalX + (b.x - goalX) * 0.45;
        var gy = P.y + P.h / 2 + (b.y - (P.y + P.h / 2)) * 0.45;
        LK.steerPlayer(p, gx, gy, speed * 0.8, dt);
      }
    }
    p.x = Math.max(P.x + LK.PLAYER_R, Math.min(P.x + P.w - LK.PLAYER_R, p.x));
    p.y = Math.max(P.y + LK.PLAYER_R, Math.min(P.y + P.h - LK.PLAYER_R, p.y));
  }
};

LK.nearestDefender = function (team, players) {
  var b = LK.ball;
  var best = null;
  var bestD = 1e18;
  for (var i = 0; i < players.length; i++) {
    var p = players[i];
    if (p.team !== team || p.role === 'GK' || p.controlled) continue;
    var dx = b.x - p.x;
    var dy = b.y - p.y;
    var d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
};

// The carrier: run at the opposing goal, pass if a defender closes in,
// shoot when inside range and the lane is open.
LK.aiCarrier = function (p, players, dt) {
  var P = LK.PITCH;
  var dir = LK.TEAMS[p.team].dir;
  var goalX = dir === 1 ? P.x + P.w : P.x;
  var goalY = P.y + P.h / 2;
  var dx = goalX - p.x;
  var dy = goalY - p.y;
  var distGoal = Math.sqrt(dx * dx + dy * dy);

  // A defender breathing down the carrier's neck: lay it off.
  var presser = LK.nearestOpponent(p, players);
  if (presser && presser.d < 55 && Math.random() < dt * 2.2) {
    if (LK.passBall(p, players)) return;
  }
  if (distGoal < LK.SHOOT_RANGE && Math.random() < dt * 1.4) {
    var aimY = goalY + (Math.random() - 0.5) * 90;
    LK.shootBall(p, goalX, aimY);
    return;
  }
  // Dribble: toward goal, swerving around the nearest defender.
  var tx = p.x + dir * 120;
  var ty = p.y + (goalY - p.y) * 0.25;
  if (presser && presser.d < 90) ty += presser.side * 130;
  var speed = p.tired ? LK.TIRED_SPEED : LK.WALK_SPEED * 0.95;
  LK.steerPlayer(p, tx, ty, speed, dt);
};

LK.nearestOpponent = function (p, players) {
  var best = null;
  var bestD = 1e18;
  for (var i = 0; i < players.length; i++) {
    var q = players[i];
    if (q.team === p.team) continue;
    var dx = q.x - p.x;
    var dy = q.y - p.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d < bestD) {
      bestD = d;
      best = q;
    }
  }
  if (!best) return null;
  return { d: bestD, side: best.y > p.y ? -1 : 1 };
};

// Goalkeeper: shuffle along the goal line tracking the ball, and charge
// out when a loose ball (or a slow shot) comes within range.
LK.aiGoalkeeper = function (p, dt) {
  var P = LK.PITCH;
  var b = LK.ball;
  var goalX = p.team === 0 ? P.x + 14 : P.x + P.w - 14;
  var midY = P.y + P.h / 2;
  var ballClose = Math.abs(b.x - goalX) < LK.GK_RUSH_RANGE && b.z < 60;
  if (ballClose && !b.owner) {
    LK.steerPlayer(p, b.x, b.y, LK.SPRINT_SPEED * 0.92, dt);
  } else {
    var ty = midY + (b.y - midY) * 0.32;
    ty = Math.max(midY - 70, Math.min(midY + 70, ty));
    LK.steerPlayer(p, goalX, ty, LK.WALK_SPEED * 0.9, dt);
  }
  p.x = Math.max(P.x + LK.PLAYER_R, Math.min(P.x + P.w - LK.PLAYER_R, p.x));
  p.y = Math.max(P.y + LK.PLAYER_R, Math.min(P.y + P.h - LK.PLAYER_R, p.y));
};
