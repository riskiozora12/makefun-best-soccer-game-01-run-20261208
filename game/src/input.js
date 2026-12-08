// Liga Kampung — input: keyboard and mouse, with edge detection.
// The game reads keys() for held movement and pressed() for one-shot
// actions (pass, shoot, sprint start), so a held key never double-fires.
var LK = window.LK || (window.LK = {});

LK.input = {
  keys: {},
  pressedKeys: {},
  mouse: { x: 0, y: 0, clicked: false, down: false },

  init: function (canvas) {
    var self = this;
    window.addEventListener('keydown', function (e) {
      var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].indexOf(e.key) >= 0) e.preventDefault();
      if (!self.keys[k]) self.pressedKeys[k] = true;
      self.keys[k] = true;
      LK.audio.unlock();
    });
    window.addEventListener('keyup', function (e) {
      var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      self.keys[k] = false;
    });
    canvas.addEventListener('mousemove', function (e) {
      var r = canvas.getBoundingClientRect();
      self.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      self.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener('mousedown', function (e) {
      var r = canvas.getBoundingClientRect();
      self.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      self.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
      self.mouse.down = true;
      self.mouse.clicked = true;
      LK.audio.unlock();
    });
    window.addEventListener('mouseup', function () {
      self.mouse.down = false;
    });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  },

  // Movement vector from WASD or the arrow keys, normalised.
  moveVector: function () {
    var x = 0;
    var y = 0;
    if (this.keys['a'] || this.keys['ArrowLeft']) x -= 1;
    if (this.keys['d'] || this.keys['ArrowRight']) x += 1;
    if (this.keys['w'] || this.keys['ArrowUp']) y -= 1;
    if (this.keys['s'] || this.keys['ArrowDown']) y += 1;
    if (x !== 0 && y !== 0) {
      x *= 0.7071;
      y *= 0.7071;
    }
    return { x: x, y: y };
  },

  sprinting: function () {
    return !!(this.keys['shift'] || this.keys['l']);
  },

  // True once, on the frame the key went down. Cleared every frame by main.
  pressed: function (name) {
    return !!this.pressedKeys[name];
  },

  passPressed: function () {
    return this.pressed('j') || this.pressed('x');
  },

  shootPressed: function () {
    return this.pressed('k') || this.pressed('z') || this.mouse.clicked;
  },

  anyKey: function () {
    for (var k in this.pressedKeys) if (this.pressedKeys[k]) return true;
    return this.mouse.clicked;
  },

  endFrame: function () {
    this.pressedKeys = {};
    this.mouse.clicked = false;
  },
};
