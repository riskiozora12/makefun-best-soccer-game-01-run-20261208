// Liga Kampung — match: the state machine, the clock, goals and full time.
// States: title -> countdown -> play -> goal -> play ... -> fulltime.
// A goal is called the moment the ball crosses a goal line inside the
// mouth; the crowd answers, the scoreboard changes, then a fresh kickoff.
var LK = window.LK || (window.LK = {});

LK.matchStats = { passes: 0, shots: 0, tackles: 0 };

LK.match = {
  state: 'title', // title | countdown | play | goal | fulltime
  stateTime: 0,
  timeLeft: LK.MATCH_SECONDS,
  score: [0, 0],
  scorer: -1, // team that scored the last goal, for the banner
  goalMessage: '',
  countdown: 3,
  kickoffTeam: 0,
  crowdCheer: 0, // 0..1, how hard the crowd is celebrating
  crowdWave: 0, // slow Mexican-wave phase, for the title screen

  reset: function () {
    this.state = 'title';
    this.stateTime = 0;
    this.timeLeft = LK.MATCH_SECONDS;
    this.score = [0, 0];
    this.scorer = -1;
    this.goalMessage = '';
    this.kickoffTeam = 0;
    this.crowdCheer = 0;
    LK.matchStats.passes = 0;
    LK.matchStats.shots = 0;
    LK.matchStats.tackles = 0;
  },

  startCountdown: function () {
    this.state = 'countdown';
    this.stateTime = 0;
    this.countdown = LK.COUNTDOWN_SECONDS;
    this.resetKickoff();
  },

  resetKickoff: function () {
    var players = LK.players;
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      p.x = p.homeX;
      p.y = p.homeY;
      p.vx = 0;
      p.vy = 0;
      p.stamina = 100;
      p.tired = false;
      p.faceX = p.team === 0 ? 1 : -1;
      p.faceY = 0;
    }
    // The kickoff team's forward starts on the ball.
    var fw = null;
    for (var j = 0; j < players.length; j++) {
      if (players[j].team === this.kickoffTeam && players[j].role === 'FW') fw = players[j];
    }
    LK.ball.reset(640, 370);
    if (fw) {
      fw.x = 640 - LK.TEAMS[this.kickoffTeam].dir * 24;
      fw.y = 370;
      LK.ball.owner = fw;
      LK.ball.lastTouch = this.kickoffTeam;
    }
    LK.pickControlled(players);
  },

  goalScored: function (team) {
    this.score[team]++;
    this.scorer = team;
    this.state = 'goal';
    this.stateTime = 0;
    this.crowdCheer = 1;
    var names = ['KAMPUNG BARU', 'SAWAH HIJAU'];
    this.goalMessage = 'GOOOL! ' + names[team];
    LK.audio.goalCheer();
    LK.audio.whistle(false);
    // The other team kicks off.
    this.kickoffTeam = 1 - team;
  },

  update: function (dt) {
    this.stateTime += dt;
    if (this.crowdCheer > 0) this.crowdCheer = Math.max(0, this.crowdCheer - dt * 0.35);
    this.crowdWave += dt;

    if (this.state === 'title') {
      if (LK.input.anyKey()) {
        LK.audio.unlock();
        this.startCountdown();
      }
      return;
    }
    if (this.state === 'countdown') {
      this.countdown = LK.COUNTDOWN_SECONDS - Math.floor(this.stateTime);
      if (this.stateTime >= LK.COUNTDOWN_SECONDS) {
        this.state = 'play';
        this.stateTime = 0;
        LK.audio.whistle(false);
      }
      return;
    }
    if (this.state === 'goal') {
      if (this.stateTime >= LK.GOAL_PAUSE) {
        this.resetKickoff();
        this.state = 'countdown';
        this.stateTime = 0;
        this.countdown = LK.COUNTDOWN_SECONDS;
      }
      return;
    }
    if (this.state === 'fulltime') {
      if (LK.input.pressed('r') || LK.input.mouse.clicked) {
        this.reset();
        this.startCountdown();
      }
      return;
    }
    // state === 'play'
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.state = 'fulltime';
      this.stateTime = 0;
      LK.audio.whistle(true);
      return;
    }
    // Goal check: ball fully past a goal line, inside the mouth, low enough.
    var P = LK.PITCH;
    var midY = P.y + P.h / 2;
    var b = LK.ball;
    var inMouth = Math.abs(b.y - midY) < LK.GOAL_MOUTH / 2 - 4;
    if (inMouth && b.z < 40) {
      if (b.x - LK.BALL_R <= P.x - 2) this.goalScored(1); // into the left goal: away scores
      else if (b.x + LK.BALL_R >= P.x + P.w + 2) this.goalScored(0);
    }
  },
};
