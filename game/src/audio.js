// Liga Kampung — audio: tiny synthesised sounds, no audio files.
// Everything is a WebAudio oscillator or filtered noise, built at run time,
// so the game ships no sound assets and works fully offline.
var LK = window.LK || (window.LK = {});

LK.audio = {
  ctx: null,
  enabled: true,

  // Call from the first user gesture (keyboard / mouse). Browsers block
  // audio before a gesture, so a null context is normal until then.
  unlock: function () {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch (e) {
      this.ctx = null;
    }
  },

  tone: function (freq, dur, type, vol, slideTo) {
    if (!this.ctx || !this.enabled) return;
    try {
      var t = this.ctx.currentTime;
      var osc = this.ctx.createOscillator();
      var gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      gain.gain.setValueAtTime(vol || 0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (e) {}
  },

  noise: function (dur, vol, lowpass) {
    if (!this.ctx || !this.enabled) return;
    try {
      var t = this.ctx.currentTime;
      var len = Math.floor(this.ctx.sampleRate * dur);
      var buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = this.ctx.createBufferSource();
      src.buffer = buf;
      var filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass || 1200;
      var gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(t);
    } catch (e) {}
  },

  kick: function (hard) {
    this.tone(hard ? 150 : 110, 0.09, 'sine', hard ? 0.22 : 0.13, 55);
  },

  pass: function () {
    this.tone(340, 0.07, 'triangle', 0.08, 520);
  },

  whistle: function (long) {
    var self = this;
    this.tone(2200, 0.16, 'square', 0.05);
    setTimeout(function () { self.tone(2200, long ? 0.7 : 0.16, 'square', 0.05); }, 200);
    if (long) setTimeout(function () { self.tone(2200, 0.7, 'square', 0.05); }, 950);
  },

  goalCheer: function () {
    this.noise(1.8, 0.28, 1600);
    this.tone(523, 0.25, 'triangle', 0.1, 784);
    var self = this;
    setTimeout(function () { self.tone(659, 0.3, 'triangle', 0.1, 880); }, 120);
  },
};
