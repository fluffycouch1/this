/* =========================================================
   Generate Your Forever Partner — script.js
   Vanilla JS, no dependencies, no network calls.
   ========================================================= */
(function () {
  "use strict";

  var LADY_COUNT = 8;

  var DEFAULTS = {
    userName: "JOHN",
    partnerName: "JANE",
    activity: "Took a long walk at the park and stared at a street lamp before going home to sleep",
    personality: { ei: 1, sn: 5, tf: 16, jp: 14 }
  };

  // Single source of truth. Reset on every full page load.
  var state = {
    userName: DEFAULTS.userName,
    partnerName: DEFAULTS.partnerName,
    activity: DEFAULTS.activity,
    personality: {
      ei: DEFAULTS.personality.ei,
      sn: DEFAULTS.personality.sn,
      tf: DEFAULTS.personality.tf,
      jp: DEFAULTS.personality.jp
    },
    mbti: "ESFP",
    selectedLady: null,
    userNameTouched: false
  };

  var el = {};

  /* ---------- Helpers ---------- */

  // Split into user-perceived characters (so emoji stay whole).
  function charList(str) { return Array.from(str || ""); }

  // No length limits: only flattens line breaks/tabs so text stays on one logical line.
  function toPlainLine(value) {
    return String(value || "").replace(/[\r\n\t]+/g, " ");
  }

  // Sizes a text input to exactly fit its content so it sits inline in the sentence.
  var measureCtx = null;
  function autosizeInput(input) {
    if (!measureCtx) measureCtx = document.createElement("canvas").getContext("2d");
    var cs = window.getComputedStyle(input);
    measureCtx.font = cs.fontStyle + " " + cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
    var text = input.value.length ? input.value : " ";
    var w = measureCtx.measureText(text).width;
    input.style.width = Math.ceil(w + 2) + "px";
  }

  /* ---------- Title fit ----------
     The title should end where it does in the reference (~x 905 of 1332).
     If a fallback font renders it wider, condense it a touch instead of
     letting it slide behind her. Cossette Titre normally needs no change. */
  function fitTitle() {
    var title = el.title;
    title.style.setProperty("--title-fit", "1");
    if (window.getComputedStyle(title).whiteSpace !== "nowrap") return;
    var u = Math.min(window.innerWidth / 1332, window.innerHeight / 798);
    var maxWidth = 840 * u;
    var natural = title.scrollWidth;
    if (natural > maxWidth) title.style.setProperty("--title-fit", String(Math.max(0.7, maxWidth / natural)));
  }

  /* ---------- Random lady (once per load) ---------- */

  function selectRandomLady() {
    var randomNumber = Math.floor(Math.random() * LADY_COUNT) + 1;
    var ladyImage = document.getElementById("lady-image");
    state.selectedLady = randomNumber;

    ladyImage.addEventListener("load", function () {
      ladyImage.classList.add("is-loaded");
    }, { once: true });
    ladyImage.addEventListener("error", function () {
      console.warn("Missing asset: lady" + randomNumber + ".png");
    }, { once: true });

    ladyImage.src = "./lady" + randomNumber + ".png";
    if (ladyImage.complete && ladyImage.naturalWidth) ladyImage.classList.add("is-loaded");
  }

  /* ---------- MBTI ---------- */

  function updateMBTI() {
    var p = state.personality;
    var first = Number(p.ei) <= 10 ? "E" : "I";
    var second = Number(p.sn) <= 10 ? "S" : "N";
    var third = Number(p.tf) <= 10 ? "T" : "F";
    var fourth = Number(p.jp) <= 10 ? "J" : "P";

    var mbti = first + second + third + fourth;
    state.mbti = mbti;
    if (el.mbti.textContent !== mbti) el.mbti.textContent = mbti;
    if (el.speech) updateSpeechBubble();
  }

  function describeSlider(input) {
    var v = Number(input.value);
    var side = v <= 10 ? input.dataset.left : input.dataset.right;
    // 1 & 20 are the extremes; 10/11 sit either side of the midpoint.
    var strength = v <= 10 ? 11 - v : v - 10; // 1..10
    var word = strength >= 8 ? "strongly " : strength >= 4 ? "" : "slightly ";
    input.setAttribute("aria-valuetext", v + " of 20, " + word + side.toLowerCase());
  }

  /* ---------- Speech bubble ---------- */

  function formatActivity(raw) {
    var a = String(raw || "").replace(/\s+/g, " ").trim();
    // The prompt already says "TODAY I...." — drop a repeated leading "I ".
    a = a.replace(/^I\s+/, "");
    // Strip trailing punctuation; the template adds its own "?".
    a = a.replace(/[\s.!?,;:…‽~\-–—]+$/u, "").trim();
    if (!a) return "";
    // Lower-case the first letter so it follows "You", unless it looks like an acronym ("NYC").
    var chars = charList(a);
    var first = chars[0];
    var second = chars[1] || "";
    var looksLikeAcronym = second && second === second.toUpperCase() && second !== second.toLowerCase();
    if (!looksLikeAcronym) chars[0] = first.toLowerCase();
    return chars.join("");
  }

  /* Personality-driven speech:
     1st letter  E → opens "Hey!", every "." after it becomes "!~"
                 I → opens "hii...", every "!" after it becomes "."
     2nd letter  S → "Nice to meet you {name}!"
                 N → "It's like fate that we met {name}!"
     3rd letter  T → "I see."    F → "OMG!"
     4th letter  J → "...that's quite insightful."
                 P → "...that's totally understandable."            */
  function updateSpeechBubble() {
    var her = state.partnerName.trim();
    var you = state.userName.trim();
    var type = state.mbti || "ESFP";

    // The reference artwork greets the untouched default as "John".
    if (!state.userNameTouched && you === DEFAULTS.userName) you = "John";

    var activity = formatActivity(state.activity);

    var opener = type[0] === "I" ? "hii..." : "Hey!";

    var intro = her ? " My name is " + her + "." : " My name is… actually, you tell me.";

    var greet;
    if (type[1] === "N") {
      greet = you ? " It's like fate that we met " + you + "!" : " It's like fate that we met, stranger!";
    } else {
      greet = you ? " Nice to meet you " + you + "!" : " Nice to meet you, stranger!";
    }

    var reaction = type[2] === "T" ? "I see." : "OMG!";
    var react = activity
      ? " " + reaction + " You " + activity + "?"
      : " " + reaction + " You did absolutely nothing today?";

    var verdict = type[3] === "J" ? "quite insightful" : "totally understandable";
    var closing = " And honestly?— that's " + verdict + ".";

    // Punctuation mood applies to everything after the opener.
    var rest = intro + greet + react + closing;
    rest = type[0] === "I" ? rest.replace(/!/g, ".") : rest.replace(/\./g, "!~");

    var text = opener + rest + " ✨";
    if (el.speech.textContent !== text) el.speech.textContent = text;
  }

  /* ---------- Activity (contenteditable) ---------- */

  function getActivityText() {
    return (el.activity.textContent || "").replace(/​/g, "");
  }

  function placeCaretAtEnd(node) {
    var range = document.createRange();
    range.selectNodeContents(node);
    range.collapse(false);
    var sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }

  function insertPlainText(text) {
    if (!text) return;
    // execCommand keeps native undo where supported; fall back to Range insertion.
    var ok = false;
    try { ok = document.execCommand("insertText", false, text); } catch (e) { ok = false; }
    if (!ok) {
      var sel = window.getSelection();
      if (!sel.rangeCount) return;
      var r = sel.getRangeAt(0);
      r.deleteContents();
      var node = document.createTextNode(text);
      r.insertNode(node);
      r.setStartAfter(node);
      r.collapse(true);
      sel.removeAllRanges();
      sel.addRange(r);
      syncActivity();
    }
  }

  // Normalise the field to a single plain text node.
  function syncActivity() {
    var raw = getActivityText();
    var clean = toPlainLine(raw);
    var needsRewrite = clean !== raw || el.activity.children.length > 0;
    if (needsRewrite) {
      el.activity.textContent = clean;
      placeCaretAtEnd(el.activity);
    }
    state.activity = clean;
    updateSpeechBubble();
  }

  /* ---------- Events ---------- */

  function initializeEventListeners() {
    // Names
    [
      { input: el.userName, key: "userName" },
      { input: el.partnerName, key: "partnerName" }
    ].forEach(function (f) {
      f.input.addEventListener("input", function () {
        var v = toPlainLine(f.input.value);
        if (v !== f.input.value) f.input.value = v;
        state[f.key] = v;
        if (f.key === "userName") state.userNameTouched = true;
        autosizeInput(f.input);
        updateSpeechBubble();
      });
      f.input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); f.input.blur(); }
      });
    });

    // Sliders: `input` fires continuously while dragging.
    el.sliders.forEach(function (s) {
      s.addEventListener("input", function () {
        state.personality[s.dataset.key] = Number(s.value);
        describeSlider(s);
        updateMBTI();
      });
    });

    // Activity: block line breaks and rich content (no length limit).
    el.activity.addEventListener("beforeinput", function (e) {
      var t = e.inputType || "";
      if (t === "insertParagraph" || t === "insertLineBreak") { e.preventDefault(); return; }
      if (/^format/.test(t) || t === "insertHorizontalRule" || t === "insertOrderedList" ||
          t === "insertUnorderedList" || t === "insertLink") { e.preventDefault(); return; }

      if (t === "insertFromDrop" || t === "insertFromPaste") {
        var incoming = e.dataTransfer ? e.dataTransfer.getData("text/plain") : null;
        if (incoming == null) return; // let `input` clean up
        e.preventDefault();
        insertPlainText(toPlainLine(incoming));
      }
    });

    el.activity.addEventListener("paste", function (e) {
      // Always paste as plain text (covers browsers without beforeinput dataTransfer).
      e.preventDefault();
      var text = (e.clipboardData || window.clipboardData).getData("text") || "";
      insertPlainText(toPlainLine(text));
    });

    el.activity.addEventListener("drop", function (e) { e.preventDefault(); });

    el.activity.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); el.activity.blur(); }
      // Block bold/italic/underline shortcuts.
      if ((e.ctrlKey || e.metaKey) && /^[biu]$/i.test(e.key)) e.preventDefault();
    });

    el.activity.addEventListener("input", syncActivity);

    // Clean up after IME composition ends.
    el.activity.addEventListener("compositionend", syncActivity);

    // Re-measure name inputs when fonts finish loading or the viewport changes.
    var resizeTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        autosizeInput(el.userName);
        autosizeInput(el.partnerName);
        fitTitle();
      }, 60);
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        autosizeInput(el.userName);
        autosizeInput(el.partnerName);
        fitTitle();
      });
    }
  }

  /* ---------- Start screen ----------
     The page sits blurred behind a yellow "click anywhere to begin".
     The first click, tap or key press removes it; audio.js hears the
     same interaction and starts the music. */
  function initializeStartScreen() {
    var screen = document.getElementById("start-screen");
    var stage = document.getElementById("stage");
    if (!screen) { if (stage) stage.removeAttribute("inert"); return; }

    var started = false;
    function begin(e) {
      if (started) return;
      if (e && e.type === "keydown" && (e.key === "Tab" || e.key === "Shift")) return;
      started = true;
      if (e && e.type === "keydown") e.preventDefault();

      stage.removeAttribute("inert");
      screen.classList.add("is-leaving");
      screen.setAttribute("aria-hidden", "true");
      document.removeEventListener("keydown", begin);

      var removed = false;
      function remove() {
        if (removed) return;
        removed = true;
        if (screen.parentNode) screen.parentNode.removeChild(screen);
      }
      screen.addEventListener("transitionend", function (ev) {
        if (ev.target === screen && ev.propertyName === "opacity") remove();
      });
      setTimeout(remove, 1500); // fallback if transitionend never fires
    }

    screen.addEventListener("click", begin);
    document.addEventListener("keydown", begin);
    try { screen.focus({ preventScroll: true }); } catch (err) { screen.focus(); }
  }

  /* ---------- Init ---------- */

  function initializeWebsite() {
    el.title = document.querySelector(".title");
    el.userName = document.getElementById("user-name");
    el.partnerName = document.getElementById("partner-name");
    el.speech = document.getElementById("speech");
    el.mbti = document.getElementById("mbti");
    el.activity = document.getElementById("activity");
    el.sliders = Array.prototype.slice.call(document.querySelectorAll(".trait"));

    // Prefer the plain-text-only editing mode where the browser supports it.
    try {
      el.activity.setAttribute("contenteditable", "plaintext-only");
      if (el.activity.contentEditable !== "plaintext-only") el.activity.setAttribute("contenteditable", "true");
    } catch (e) {
      el.activity.setAttribute("contenteditable", "true");
    }

    // Force defaults (browsers may restore form values on back/forward or soft reload).
    el.userName.value = DEFAULTS.userName;
    el.partnerName.value = DEFAULTS.partnerName;
    el.activity.textContent = DEFAULTS.activity;
    el.sliders.forEach(function (s) {
      s.value = String(DEFAULTS.personality[s.dataset.key]);
      describeSlider(s);
    });

    autosizeInput(el.userName);
    autosizeInput(el.partnerName);
    fitTitle();

    initializeStartScreen();
    selectRandomLady();
    updateMBTI();
    updateSpeechBubble();
    initializeEventListeners();
  }

  // Reset if the page is restored from the back/forward cache.
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) window.location.reload();
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeWebsite);
  } else {
    initializeWebsite();
  }
})();
