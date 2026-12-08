// Liga Kampung — main: the game loop, the bootstrap, and the staged
// scenes the screenshots use (?scene=kickoff|pass|goal|fulltime).
// The game exposes window.__game so a play-test can read its state.
var LK = window.LK || (window.LK = {});

LK.players = LK.buildTeams();
LK.paused = false;

LK.stageScene = function (scene) {
  var m = LK.match;
  var b = LK.ball;
  if (scene === 'kickoff') {
    m.reset();
    m.state = 'countdown';
    m.stateTime = 2.1; // countdown shows "1" when the shot is taken
    m.countdown = 1;
    m.resetKickoff();
    return;
  }
  if (scene === 'pass') {
    m.reset();
    m.state = 'play';
    m.timeLeft = 72;
    m.score = [1, 0];
    m.resetKickoff();
    // A pass already travelling: from the controlled midfielder to the forward.
    var mf = null;
    var fw = null;
    for (var i = 0; i < LK.players.length; i++) {
      var p = LK.players[i];
      if (p.team === 0 && p.role === 'MF') mf = p;
      if (p.team === 0 && p.role === 'FW') fw = p;
    }
    mf.x = 520;
    mf.y = 300;
    fw.x = 800;
    fw.y = 250;
    b.owner = null;
    b.x = 660;
    b.y = 275;
    b.vx = 480;
    b.vy = -60;
    b.vz = 60;
    b.trail = [];
    for (var t = 0; t < 12; t++) b.trail.push({ x: 660 - t * 12, y: 275 + t * 1.5 });
    LK.pickControlled(LK.players);
    return;
  }
  if (scene === 'goal') {
    m.reset();
    m.state = 'goal';
    m.stateTime = 0.6;
    m.timeLeft = 47;
    m.score = [2, 1];
    m.scorer = 0;
    m.goalMessage = 'GOOOL! KAMPUNG BARU';
    m.crowdCheer = 1;
    m.resetKickoff();
    // The ball is already in the away net, the crowd mid-celebration.
    b.owner = null;
    b.x = 1196;
    b.y = 360;
    b.z = 12;
    b.vx = 0;
    b.vy = 0;
    b.vz = 0;
    b.trail = [];
    for (var t2 = 0; t2 < 12; t2++) b.trail.push({ x: 1196 - t2 * 26, y: 360 + t2 * 1.2 });
    return;
  }
  if (scene === 'fulltime') {
    m.reset();
    m.state = 'fulltime';
    m.stateTime = 0.5;
    m.timeLeft = 0;
    m.score = [2, 1];
    LK.matchStats.passes = 18;
    LK.matchStats.shots = 9;
    LK.matchStats.tackles = 12;
    m.resetKickoff();
    return;
  }
};

LK.frame = function (dt) {
  var m = LK.match;
  if (LK.input.pressed('p') && (m.state === 'play' || m.state === 'countdown')) {
    LK.paused = !LK.paused;
  }
  if (!LK.paused) {
    m.update(dt);
    if (m.state === 'play') {
      var controlled = LK.controlledPlayer(LK.players);
      LK.updateControlled(controlled, dt);
      LK.aiThink(LK.players, dt);
      LK.updateTackles(LK.players, dt);
      // Human actions: pass, or shoot toward the goal / the mouse.
      var carrier = LK.ball.owner;
      if (carrier && carrier.team === 0 && carrier.controlled) {
        if (LK.input.passPressed()) LK.passBall(carrier, LK.players);
        else if (LK.input.shootPressed()) {
          if (LK.input.mouse.clicked) LK.shootBall(carrier, LK.input.mouse.x, LK.input.mouse.y);
          else LK.shootBall(carrier, LK.PITCH.x + LK.PITCH.w, LK.PITCH.y + LK.PITCH.h / 2);
        }
      }
      LK.ball.update(dt);
      LK.tryTrap(LK.players);
      LK.separatePlayers(LK.players);
      LK.pickControlled(LK.players);
    } else if (m.state === 'countdown' || m.state === 'goal') {
      // The ball sits still; the crowd keeps moving.
      LK.ball.update(0);
    }
  }
  LK.input.endFrame();
};

LK.start = function () {
  var canvas = document.getElementById('game');
  canvas.width = LK.CANVAS_W;
  canvas.height = LK.CANVAS_H;
  var ctx = canvas.getContext('2d');
  LK.input.init(canvas);
  LK.render.buildCrowd();
  LK.match.reset();

  var params = new URLSearchParams(window.location.search || '');
  var scene = params.get('scene');
  if (scene) LK.stageScene(scene);

  // For play-tests and the screenshot script: read the live state.
  window.__game = {
    get state() {
      return LK.match.state;
    },
    get score() {
      return LK.match.score.slice();
    },
    get timeLeft() {
      return LK.match.timeLeft;
    },
    get ball() {
      return { x: LK.ball.x, y: LK.ball.y, z: LK.ball.z, owner: LK.ball.owner ? LK.ball.owner.team : null };
    },
    get stats() {
      return { passes: LK.matchStats.passes, shots: LK.matchStats.shots, tackles: LK.matchStats.tackles };
    },
    start: function () {
      LK.match.startCountdown();
    },
    scene: function (name) {
      LK.stageScene(name);
    },
  };

  var last = performance.now();
  var elapsed = 0;
  var loop = function (now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    elapsed += dt;
    LK.frame(dt);
    LK.render.draw(ctx, elapsed);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
};

document.addEventListener('DOMContentLoaded', LK.start);
