
(function () {
  "use strict";
  var PATH = "./";              
  var MUSIC_COUNT = 6;            
  var VOICES = ["hehe", "oh", "hello", "huh", "sigh", "ya"];
  var VOICE_GAP_MIN = 2000;      
  var VOICE_GAP_MAX = 10000;
  var STOP_AFTER_IDLE = 160;      
  var VOLUME = {
    music: 0.35,
    voice: 0.85,
    type: 0.6,
    slider: 0.6
  };
  function makeAudio(file, volume, loop) {
    var a = new Audio(PATH + file);
    a.preload = "auto";
    a.volume = volume;
    a.loop = !!loop;
    a.addEventListener("error", function () {
      console.warn("Missing audio file: " + file);
    });
    return a;
  }
  function safePlay(a) {
    var p = a.play();
    if (p && typeof p.catch === "function") p.catch(function () { });
  }

  function hardStop(a) {
    a.pause();
    a.currentTime = 0;
  }

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /* sound */
  function activitySound(file, volume) {
    var audio = makeAudio(file, volume, true);
    var idleTimer = null;

    function stop() {
      clearTimeout(idleTimer);
      idleTimer = null;
      hardStop(audio);
    }

    function poke() {
      if (audio.paused) safePlay(audio);
      clearTimeout(idleTimer);
      idleTimer = setTimeout(stop, STOP_AFTER_IDLE);
    }

    return { poke: poke, stop: stop };
  }

  var typeSfx = activitySound("type.mp3", VOLUME.type);
  var sliderSfx = activitySound("slider.mp3", VOLUME.slider);

  /* bgm */
  var musicTrack = randomInt(1, MUSIC_COUNT);
  var music = makeAudio("bg" + musicTrack + ".mp3", VOLUME.music, true);

  /* lady voice */
  var voiceClips = VOICES.map(function (name) {
    return makeAudio(name + ".mp3", VOLUME.voice, false);
  });
  var voiceTimer = null;
  var voicesRunning = false;

  function scheduleNextVoice() {
    clearTimeout(voiceTimer);
    if (!voicesRunning) return;
    voiceTimer = setTimeout(playRandomVoice, randomInt(VOICE_GAP_MIN, VOICE_GAP_MAX));
  }

  function playRandomVoice() {
    if (!voicesRunning) return;
    var clip = voiceClips[randomInt(0, voiceClips.length - 1)];
    clip.currentTime = 0;
    clip.onended = scheduleNextVoice;
    clip.onerror = scheduleNextVoice;
    var p = clip.play();
    if (p && typeof p.catch === "function") p.catch(scheduleNextVoice);
  }

  function startVoices() {
    if (voicesRunning) return;
    voicesRunning = true;
    scheduleNextVoice();
  }

  function stopVoices() {
    voicesRunning = false;
    clearTimeout(voiceTimer);
    voiceClips.forEach(function (c) { c.onended = null; hardStop(c); });
  }
  var unlocked = false;
  function unlock(e) {
    if (unlocked) return;
    if (e && e.type === "keydown" && (e.key === "Tab" || e.key === "Shift")) return;
    unlocked = true;
    safePlay(music);
    startVoices();
    ["pointerdown", "keydown", "touchstart"].forEach(function (ev) {
      document.removeEventListener(ev, unlock, true);
    });
  }
  ["pointerdown", "keydown", "touchstart"].forEach(function (ev) {
    document.addEventListener(ev, unlock, true);
  });

  function init() {
    ["user-name", "partner-name", "activity"].forEach(function (id) {
      var field = document.getElementById(id);
      if (!field) return;
      field.addEventListener("input", typeSfx.poke);
      field.addEventListener("blur", typeSfx.stop);
    });

  /* slider sound */
    Array.prototype.forEach.call(document.querySelectorAll(".trait"), function (s) {
      s.addEventListener("input", sliderSfx.poke);
      s.addEventListener("pointerup", sliderSfx.stop);
      s.addEventListener("touchend", sliderSfx.stop);
      s.addEventListener("blur", sliderSfx.stop);
    });

    document.addEventListener("visibilitychange", function () {
      if (!unlocked) return;
      if (document.hidden) {
        music.pause();
        stopVoices();
        typeSfx.stop();
        sliderSfx.stop();
      } else {
        safePlay(music);
        startVoices();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
