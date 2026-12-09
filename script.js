/* =========================================================
   Generate Your Forever Partner — script.js
   Vanilla JS, no dependencies, no network calls.
   ========================================================= */
(function () {
  "use strict";

  var LADY_COUNT = 8;
  var NAME_MAX = 10;
  var ACTIVITY_MAX = 100;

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

  // Count user-perceived characters (so emoji count as one).
  function charList(str) { return Array.from(str || ""); }
  function charCount(str) { return charList(str).length; }
  function truncateChars(str, max) { return charList(str).slice(0, Math.max(0, max)).join(""); }

  function enforceCharacterLimit(value, max) {
    var clean = String(value || "").replace(/[\r\n\t]+/g, " ");
    return charCount(clean) > max ? truncateChars(clean, max) : clean;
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

  function updateSpeechBubble() {
    var her = state.partnerName.trim();
    var you = state.userName.trim();

    // The reference artwork greets the untouched default as "John".
    if (!state.userNameTouched && you === DEFAULTS.userName) you = "John";

    var activity = formatActivity(state.activity);

    var intro = her ? "Hey! My name is " + her + "." : "Hey! My name is… actually, you tell me.";
    var greet = you ? " Nice to meet you " + you + "!" : " Nice to meet you, stranger!";
    var react = activity
      ? " OMG! You " + activity + "?"
      : " OMG! You did absolutely nothing today?";
    var text = intro + greet + react + " And honestly?— that's real. ✨";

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

  // Length of the current selection inside the activity field (what an insert would replace).
  function selectedLengthInActivity() {
    var sel = window.getSelection();
    if (!sel || !sel.rangeCount) return 0;
    var r = sel.getRangeAt(0);
    if (!el.activity.contains(r.commonAncestorContainer)) return 0;
    return charCount(r.toString());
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

  // Normalise the field to a single plain text node within the limit.
  function syncActivity() {
    var raw = getActivityText();
    var clean = enforceCharacterLimit(raw, ACTIVITY_MAX);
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
        var v = enforceCharacterLimit(f.input.value, NAME_MAX);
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

    // Activity: block line breaks and rich content, cap at 100 characters.
    el.activity.addEventListener("beforeinput", function (e) {
      var t = e.inputType || "";
      if (t === "insertParagraph" || t === "insertLineBreak") { e.preventDefault(); return; }
      if (/^format/.test(t) || t === "insertHorizontalRule" || t === "insertOrderedList" ||
          t === "insertUnorderedList" || t === "insertLink") { e.preventDefault(); return; }

      if (t === "insertText" || t === "insertReplacementText" || t === "insertFromDrop" || t === "insertFromPaste") {
        var incoming = e.data;
        if (incoming == null && e.dataTransfer) incoming = e.dataTransfer.getData("text/plain");
        if (incoming == null) return; // let `input` clean up
        incoming = String(incoming).replace(/[\r\n\t]+/g, " ");
        var room = ACTIVITY_MAX - (charCount(getActivityText()) - selectedLengthInActivity());
        if (room <= 0) { e.preventDefault(); return; }
        if (charCount(incoming) > room || t === "insertFromPaste" || t === "insertFromDrop") {
          e.preventDefault();
          insertPlainText(truncateChars(incoming, room));
        }
      }
    });

    el.activity.addEventListener("paste", function (e) {
      // Always paste as plain text (covers browsers without beforeinput dataTransfer).
      e.preventDefault();
      var text = (e.clipboardData || window.clipboardData).getData("text") || "";
      text = text.replace(/[\r\n\t]+/g, " ");
      var room = ACTIVITY_MAX - (charCount(getActivityText()) - selectedLengthInActivity());
      if (room > 0) insertPlainText(truncateChars(text, room));
    });

    el.activity.addEventListener("drop", function (e) { e.preventDefault(); });

    el.activity.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); el.activity.blur(); }
      // Block bold/italic/underline shortcuts.
      if ((e.ctrlKey || e.metaKey) && /^[biu]$/i.test(e.key)) e.preventDefault();
    });

    el.activity.addEventListener("input", syncActivity);

    // IME composition can bypass beforeinput limits — clean up when it ends.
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
