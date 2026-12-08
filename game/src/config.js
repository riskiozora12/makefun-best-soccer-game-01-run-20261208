// Liga Kampung — config: pitch, teams, physics and match constants.
// Every number the rest of the game uses lives here, so tuning is one file.
var LK = window.LK || (window.LK = {});

LK.CANVAS_W = 1280;
LK.CANVAS_H = 720;
LK.BOARD_H = 54; // scoreboard strip at the top of the canvas
LK.PITCH = { x: 90, y: 80, w: 1100, h: 580 };
LK.GOAL_MOUTH = 150; // height of each goal mouth, centred on the pitch
LK.GOAL_DEPTH = 22; // how far the net sticks out past the goal line
LK.MATCH_SECONDS = 120; // one half, two minutes, then full time
LK.GOAL_PAUSE = 2.4; // seconds the goal celebration lasts
LK.COUNTDOWN_SECONDS = 3;

LK.BALL_R = 7;
LK.PLAYER_R = 13;
LK.WALK_SPEED = 215;
LK.SPRINT_SPEED = 305;
LK.TIRED_SPEED = 165; // max speed while exhausted
LK.PASS_SPEED = 560;
LK.SHOT_SPEED = 820;
LK.DRIBBLE_OFFSET = 20; // ball sits this far ahead of its carrier
LK.TACKLE_RANGE = 26; // defender this close to the carrier steals
LK.TACKLE_COOLDOWN = 0.7;
LK.GK_RUSH_RANGE = 200; // goalkeeper charges a ball this close
LK.SHOOT_RANGE = 300; // AI shoots from inside this distance

// Two invented village clubs. No real club, no commercial game, nothing copied.
LK.TEAMS = [
  {
    id: 0,
    name: 'PS Kampung Baru',
    short: 'KAM',
    color: '#e63946',
    trim: '#ffffff',
    dir: 1, // attacks to the right (+x)
    kit: 'red',
  },
  {
    id: 1,
    name: 'FC Sawah Hijau',
    short: 'SAW',
    color: '#2a9d8f',
    trim: '#f4f1de',
    dir: -1, // attacks to the left (-x)
    kit: 'green',
  },
];

// Kickoff formation spots, in pitch coordinates, for the home team.
// The away team mirrors them across the centre line.
LK.FORMATION = [
  { role: 'GK', x: 128, y: 370 },
  { role: 'DF', x: 330, y: 215 },
  { role: 'DF', x: 330, y: 525 },
  { role: 'MF', x: 560, y: 370 },
  { role: 'FW', x: 760, y: 370 },
];

LK.CROWD_COLORS = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#f78c6b', '#e9ecef', '#ffb703', '#8ecae6'];
