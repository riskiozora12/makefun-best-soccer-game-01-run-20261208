// Liga Kampung — physics: the ball, its height, and collisions.
// The ball flies in 3D (x, y, z with a vertical velocity) over a 2D pitch:
// a shot rises, its shadow stays on the grass, and it lands again.
var LK = window.LK || (window.LK = {});

LK.ball = {
  x: 640,
  y: 370,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  trail: [], // recent positions, for the motion streak
  owner: null, // the player dribbling it, or null when loose
  lastTouch: 0, // team id that last touched it
  looseTimer: 0,

  reset: function (x, y) {
    this.x = x;
    this.y = y;
    this.z = 0;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.trail = [];
    this.owner = null;
    this.looseTimer = 0;
  },

  // Give the ball a velocity, optionally with lift (a shot rises).
  kick: function (vx, vy, vz) {
    this.vx = vx;
    this.vy = vy;
    this.vz = vz || 0;
    this.owner = null;
    this.looseTimer = 0.25;
  },

  speed: function () {
    return Math.sqrt(this.vx * this.vx + this.vy * this.vy);
  },

  update: function (dt) {
    var P = LK.PITCH;
    if (this.owner) {
      // Dribbled: the ball rides just ahead of its carrier.
      var o = this.owner;
      var fx = o.faceX;
      var fy = o.faceY;
      this.x = o.x + fx * LK.DRIBBLE_OFFSET;
      this.y = o.y + fy * LK.DRIBBLE_OFFSET;
      this.z = 0;
      this.vx = 0;
      this.vy = 0;
      this.vz = 0;
      this.trail.push({ x: this.x, y: this.y });
      if (this.trail.length > 10) this.trail.shift();
      return;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.z += this.vz * dt;
    if (this.z > 0 || this.vz !== 0) {
      this.vz -= 900 * dt; // gravity pulls a lifted ball back down
      if (this.z <= 0) {
        this.z = 0;
        this.vz = 0;
        this.vx *= 0.85; // a landing ball loses pace
        this.vy *= 0.85;
      }
    }
    // Rolling friction: a loose ball runs out of pace in about two seconds.
    var drag = Math.pow(0.28, dt);
    this.vx *= drag;
    this.vy *= drag;
    if (Math.abs(this.vx) < 4) this.vx = 0;
    if (Math.abs(this.vy) < 4) this.vy = 0;
    if (this.looseTimer > 0) this.looseTimer -= dt;

    // Bounce off the pitch walls, except through the goal mouths.
    var midY = P.y + P.h / 2;
    var inMouth = Math.abs(this.y - midY) < LK.GOAL_MOUTH / 2;
    if (this.x - LK.BALL_R < P.x) {
      if (inMouth && this.z < 40) {
        // through the mouth: a goal is checked by match.js
      } else {
        this.x = P.x + LK.BALL_R;
        this.vx = Math.abs(this.vx) * 0.55;
      }
    }
    if (this.x + LK.BALL_R > P.x + P.w) {
      if (inMouth && this.z < 40) {
        // through the mouth: a goal is checked by match.js
      } else {
        this.x = P.x + P.w - LK.BALL_R;
        this.vx = -Math.abs(this.vx) * 0.55;
      }
    }
    if (this.y - LK.BALL_R < P.y) {
      this.y = P.y + LK.BALL_R;
      this.vy = Math.abs(this.vy) * 0.55;
    }
    if (this.y + LK.BALL_R > P.y + P.h) {
      this.y = P.y + P.h - LK.BALL_R;
      this.vy = -Math.abs(this.vy) * 0.55;
    }

    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 14) this.trail.shift();
  },
};

// Keep two players from standing inside each other.
LK.separatePlayers = function (players) {
  for (var i = 0; i < players.length; i++) {
    for (var j = i + 1; j < players.length; j++) {
      var a = players[i];
      var b = players[j];
      var dx = b.x - a.x;
      var dy = b.y - a.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      var min = LK.PLAYER_R * 2 - 2;
      if (d > 0.01 && d < min) {
        var push = (min - d) / 2;
        var nx = dx / d;
        var ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
};

// A loose ball close to a player is trapped: the player takes possession.
LK.tryTrap = function (players) {
  var b = LK.ball;
  if (b.owner || b.z > 26 || b.looseTimer > 0) return;
  var best = null;
  var bestD = 1e9;
  for (var i = 0; i < players.length; i++) {
    var p = players[i];
    var dx = b.x - p.x;
    var dy = b.y - p.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d < LK.PLAYER_R + LK.BALL_R + 5 && d < bestD) {
      best = p;
      bestD = d;
    }
  }
  if (best) {
    b.owner = best;
    b.lastTouch = best.team;
    best.faceX = b.vx !== 0 || b.vy !== 0 ? b.vx / Math.max(1, b.speed()) : best.faceX;
    best.faceY = b.vx !== 0 || b.vy !== 0 ? b.vy / Math.max(1, b.speed()) : best.faceY;
    b.vx = 0;
    b.vy = 0;
    b.vz = 0;
  }
};
