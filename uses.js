/* Uses section: a short animated scene for each use, which takes the place of
   the item's icon and text on hover (tap on phones), so visitors can see when
   the app helps. Each scene is drawn to the exact shape of its box: 100 units
   tall, as wide as needed, with the sender on the left and the reader's phone
   on the right.
   Lights blink in real Morse timing (dot 1, dash 3, letter gap 3) and the
   phone in the scene fills in each letter once it has been sent. The scenes hold no
   translatable words, so every language version shares this file.
   Flashes stay under 3 per second, the photosensitivity limit. With "reduce
   motion" on, scenes show their finished frame and nothing blinks. */
(function () {
  "use strict";

  var UNIT_MS = 180; // one Morse dot: 2.8 flashes a second at the fastest
  var HOLD_MS = 2200; // pause on the finished message before looping
  var OPEN_DELAY_MS = 250; // sweeping the mouse across the grid opens nothing

  var MIN_WIDTH = 270; // narrowest scene, in units of a hundredth of its height

  var MORSE = {
    A: ".-", B: "-...", C: "-.-.", E: ".", H: "....", I: "..", K: "-.-",
    O: "---", S: "...", Y: "-.--"
  };

  /* ---------- Drawing helpers (scenes are W x 100) ---------- */

  function sky(id, W, top, bottom) {
    return '<defs><linearGradient id="us-sky-' + id + '" x2="0" y2="1"><stop stop-color="' + top +
      '"/><stop offset="1" stop-color="' + bottom + '"/></linearGradient>' +
      '<radialGradient id="us-glow-' + id + '"><stop stop-color="#ffe9c4"/><stop offset=".25" stop-color="#ffcf8a" stop-opacity=".75"/>' +
      '<stop offset="1" stop-color="#ffb45a" stop-opacity="0"/></radialGradient></defs>' +
      '<rect y="-300" width="' + W + '" height="301" fill="' + top + '"/>' + // seen only in tall, narrow boxes
      '<rect width="' + W + '" height="100" fill="url(#us-sky-' + id + ')"/>';
  }

  function stars(W) {
    var out = "";
    for (var i = 0; i * 23 < W; i++) {
      out += '<circle cx="' + (i * 23 + 9) + '" cy="' + (5 + (i * 17) % 31) + '" r="' + (i % 4 ? 0.6 : 0.9) + '"/>';
    }
    return '<g fill="#fff" opacity=".7">' + out + "</g>";
  }

  // A light that is only visible while the signal is on.
  function lamp(id, x, y, r) {
    return '<g class="us-lamp"><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="url(#us-glow-' + id +
      ')"/><circle cx="' + x + '" cy="' + y + '" r="' + r * 0.13 + '" fill="#fffaf0"/></g>';
  }

  // A person about 40 units tall, feet at x,y, holding a phone up in one hand.
  function person(x, y, scale, coat, extra) {
    return '<g transform="translate(' + x + " " + y + ") scale(" + scale + ')">' +
      '<path d="M-3-14L-4 0M3-14L4 0" stroke="#0b1220" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M-7-12L-6-26Q0-31 6-26L7-12Z" fill="' + coat + '"/>' +
      '<path d="M-5-25L-9-14" stroke="' + coat + '" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cy="-34" r="5" fill="#dca87c"/><path d="M-5-35a5 5 0 0 1 10 0z" fill="#2a1c16"/>' +
      '<path d="M5-25L13-33" stroke="' + coat + '" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="11.5" y="-43" width="5.5" height="10" rx="1.2" fill="#05080d" stroke="#e9e4d4" stroke-width=".8"/>' +
      (extra || "") + "</g>";
  }

  // The dots and dashes of one letter, from x. Each lights up as it is sent.
  function marks(letter, index, x, y, u) {
    return MORSE[letter].split("").map(function (m, j) {
      var w = (m === "-" ? 3 : 1) * u;
      var rect = '<rect class="us-mark" data-s="' + index + "-" + j + '" x="' + x + '" y="' + y +
        '" width="' + w + '" height="' + u + '" rx="' + u / 2 + '"/>';
      x += w + u;
      return rect;
    }).join("");
  }

  // The same, centered on cx and only shown while that letter is being sent.
  function code(letter, index, cx, y, u) {
    var width = MORSE[letter].split("").reduce(function (sum, m) { return sum + (m === "-" ? 4 : 2) * u; }, -u);
    return '<g class="us-now" data-l="' + index + '">' + marks(letter, index, cx - width / 2, y, u) + "</g>";
  }

  // The reader's phone, held sideways: target ring on the light, then text.
  function reader(id, W, word) {
    var letters = word.split("");
    return '<g transform="translate(' + (W - 138) + ' 15)">' +
      '<path d="M116 100V46Q116 34 126 34H150V100z" fill="#c98f63"/>' +
      '<rect width="126" height="70" rx="11" fill="#05080d" stroke="#e9e4d4" stroke-width="1.5"/>' +
      '<rect x="4" y="4" width="118" height="62" rx="8" fill="#16253d"/>' +
      '<circle cx="30" cy="35" r="2.2" fill="#6d7f99"/>' + lamp(id, 30, 35, 22) +
      '<circle class="us-ring" cx="30" cy="35" r="15"/>' +
      letters.map(function (l, i) { return code(l, i, 85, 13, 3.6); }).join("") +
      '<rect x="57" y="23" width="56" height="37" rx="5" fill="#f1e7d0"/>' +
      letters.map(function (l, i) {
        var x = 85 + (i - (letters.length - 1) / 2) * 16;
        return '<path d="M' + (x - 5) + ' 54h10" stroke="#7a6b58" stroke-width="1.5"/>' +
          '<text class="us-read" data-r="' + i + '" x="' + x + '" y="49">' + l + "</text>";
      }).join("") +
      '<rect x="112" y="50" width="32" height="14" rx="7" fill="#dca87c"/></g>';
  }

  // Light spreading from a lamp to the reader's phone.
  function beam(x, y, W) {
    return '<polygon class="us-lamp us-beam" points="' + x + "," + y + " " + (W - 138) + ",24 " + (W - 138) + ',76"/>';
  }

  // Trees, peaks or rooftops repeated across the whole width.
  function across(W, gap, draw) {
    var out = "";
    for (var i = 0; i * gap < W + gap; i++) out += draw(i * gap, i);
    return out;
  }

  function pine(x, y, h, fill) {
    var w = h * 0.3;
    return '<path fill="' + fill + '" d="M' + x + " " + (y - h) + "l" + w * 0.6 + " " + h * 0.38 + "h-" + w * 0.25 +
      "l" + w * 0.4 + " " + h * 0.3 + "h-" + w * 0.25 + "l" + w * 0.5 + " " + h * 0.32 + "h-" + w * 2 +
      "l" + w * 0.5 + "-" + h * 0.32 + "h-" + w * 0.25 + "l" + w * 0.4 + "-" + h * 0.3 + "h-" + w * 0.25 + 'z"/>';
  }

  /* ---------- The scenes ---------- */

  var SCENES = {
    // Stranded in the snow: SOS from the ledge, read from across the valley.
    sos: { word: "SOS", draw: function (id, W) {
      var x = Math.max(58, W * 0.2);
      return sky(id, W, "#0d1830", "#48638a") + stars(W) +
        across(W, 118, function (m, i) {
          var t = i % 2 ? 34 : 18;
          return '<path d="M' + (m - 80) + " 100L" + m + " " + t + "L" + (m + 80) + ' 100z" fill="' + (i % 2 ? "#3b5379" : "#33496c") + '"/>' +
            '<path d="M' + m + " " + t + 'l-15 15 8-2 5 6 6-5 11 2z" fill="#dbe6f2"/>';
        }) +
        '<path d="M-2 84Q' + x * 0.6 + " 74 " + (x + 14) + " 80T" + (x + 52) + " 101H-2z" + '" fill="#cfdcea"/>' +
        beam(x + 15, 42, W) + person(x, 84, 1, "#d0522a", '<path d="M-6-37a6 6 0 0 1 12 0z" fill="#d0522a"/>') +
        '<path d="M' + (x - 42) + ' 84q2-13 12-13t12 13z" fill="#7a3014"/><path d="M' + (x - 35) + ' 84v-7h10v7" stroke="#e9b27e" stroke-width="1.5" fill="none"/>' +
        lamp(id, x + 14.5, 42, 32) +
        '<g class="us-snow" fill="#fff" opacity=".8">' + across(W, 19, function (sx, i) {
          var sy = (i * 37) % 100;
          return '<circle cx="' + sx + '" cy="' + sy + '" r="1"/><circle cx="' + sx + '" cy="' + (sy - 100) + '" r="1"/>';
        }) + "</g>" + reader(id, W, "SOS");
    } },

    // Networks down, windows dark: one flat signals another across the street.
    shutdown: { word: "OK", draw: function (id, W) {
      var x = Math.max(50, W * 0.19);
      var mid = (x + 16 + W - 138) / 2;
      return sky(id, W, "#141230", "#4a3a63") + stars(W) +
        across(W, 34, function (b, i) { return '<rect x="' + b + '" y="' + (44 + (i * 13) % 28) + '" width="35" height="70" fill="#2b2446"/>'; }) +
        '<rect x="' + (x - 46) + '" y="12" width="92" height="90" fill="#17142b"/><rect x="' + (x - 50) + '" y="8" width="100" height="6" fill="#39305a"/>' +
        [-38, 26].map(function (w) {
          return [22, 47, 72].map(function (h) { return '<rect x="' + (x + w) + '" y="' + h + '" width="11" height="15" fill="#2a2546"/>'; }).join("");
        }).join("") +
        '<rect x="' + (x - 20) + '" y="24" width="40" height="56" fill="#5a4a3c"/>' +
        '<svg x="' + (x - 20) + '" y="24" width="40" height="56" viewBox="0 0 40 56">' + person(16, 62, 1.15, "#3f7d78") + "</svg>" +
        '<rect x="' + (x - 23) + '" y="79" width="46" height="4" fill="#4a3f70"/>' + beam(x + 13, 38, W) + lamp(id, x + 12.5, 38, 32) +
        // no-signal symbol over the city
        '<g transform="translate(' + mid + ' 21) scale(.72)" fill="none" stroke="#e9e4d4" stroke-width="4" stroke-linecap="round"><path d="M-17-4a25 25 0 0 1 34 0M-10 4a15 15 0 0 1 20 0"/><path d="M0 12v.01" stroke-width="5"/><path d="M-15-14L15 16" stroke="#e8683a"/></g>' +
        reader(id, W, "OK");
    } },

    // Two camps on either side of a lake.
    hiking: { word: "HI", draw: function (id, W) {
      var x = Math.max(88, W * 0.24);
      return sky(id, W, "#0c2233", "#3c6a72") + stars(W) +
        '<circle cx="' + (x + 36) + '" cy="15" r="8" fill="#f1e7d0"/><circle cx="' + (x + 32) + '" cy="13" r="7.5" fill="#12293a"/>' +
        across(W, 90, function (m, i) { return '<path d="M' + (m - 70) + " 74L" + m + " " + (i % 2 ? 40 : 30) + "L" + (m + 70) + ' 74z" fill="#1f4350"/>'; }) +
        across(W, 17, function (t, i) { return pine(t, 74, 20 + (i * 7) % 13, "#12303a"); }) +
        '<rect y="73" width="' + W + '" height="27" fill="#2c5a66"/><path d="M0 73H' + (x + 34) + "Q" + (x + 10) + " 88 " + x * 0.5 + ' 87T0 92z" fill="#0f2a30"/>' +
        '<g stroke="#5f8f98" stroke-width="1.5" stroke-linecap="round" opacity=".6">' + across(W, 46, function (l, i) { return l > x ? '<path d="M' + l + " " + (82 + (i % 3) * 5) + 'h18"/>' : ""; }) + "</g>" +
        '<g transform="translate(' + (x - 66) + ' 83)"><path d="M0 0l22-30 24 30z" fill="#d8773a"/><path d="M22-30l24 30H32z" fill="#a34f20"/><path d="M22-30l-6 30h12z" fill="#1c1410"/></g>' +
        '<g transform="translate(' + (x - 76) + ' 84)"><path class="us-fire" d="M0-14Q7-6 5 0H-5Q-7-6 0-14z" fill="#ffb04a"/><path d="M-7 1L7-1M-7-1L7 1" stroke="#5b3a22" stroke-width="2.5" stroke-linecap="round"/></g>' +
        beam(x + 15, 42, W) + person(x, 84, 1, "#c9a227") + lamp(id, x + 14.5, 42, 32) + reader(id, W, "HI");
    } },

    // A lighthouse that flashes letters out at sea.
    landmarks: { word: "SEA", draw: function (id, W) {
      var x = Math.max(60, W * 0.21);
      return sky(id, W, "#0a1a2c", "#2f6477") + stars(W) +
        '<rect y="76" width="' + W + '" height="24" fill="#123848"/><g class="us-waves" stroke="#4f8798" stroke-width="1.6" stroke-linecap="round" fill="none">' +
        across(W, 44, function (l, i) { return '<path d="M' + (l - 10) + " " + (84 + (i % 3) * 5) + 'q6-4 12 0t12 0"/>'; }) + "</g>" +
        '<path d="M' + (x - 50) + " 88Q" + (x - 34) + " 78 " + (x - 14) + " 79H" + (x + 14) + "Q" + (x + 38) + " 78 " + (x + 48) + " 89 " + x + " 98 " + (x - 50) + ' 88z" fill="#0b2029"/>' +
        '<polygon class="us-lamp us-beam" points="' + x + ",22 -4,2 -4," + 46 + '"/>' + beam(x, 22, W) +
        '<g transform="translate(' + (x - 65) + ' -13.5) scale(.73)"><path d="M76 60H102L108 128H70z" fill="#f1e7d0"/><path d="M92 60h10l6 68H94z" fill="#cdbf9f"/>' +
        '<path d="M74.6 76h28.8l1.4 15H73.2zM72 105h34l1.5 15H70.6z" fill="#b8431c"/>' +
        '<path d="M70 56h38v5H70z" fill="#1b1d17"/><rect x="79" y="40" width="20" height="16" fill="#27465a" stroke="#1b1d17" stroke-width="2"/><path d="M75 40L89 27l14 13z" fill="#b8431c"/><path d="M85 128v-9a4 4 0 0 1 8 0v9z" fill="#1b1d17"/></g>' +
        lamp(id, x, 22, 36) + reader(id, W, "SEA");
    } },

    // The Alert strobe on a dark road: the driver notices and slows down.
    walk: { strobe: true, draw: function (id, W) {
      var x = W * 0.16;
      var stopAt = Math.max(x + 92, W * 0.52);
      return sky(id, W, "#0b0f1e", "#28304d") + stars(W) +
        across(W, 41, function (t, i) { return pine(t + 8, 66, 24 + (i * 11) % 19, "#10152a"); }) +
        '<rect y="65" width="' + W + '" height="8" fill="#1d2b2a"/><rect y="72" width="' + W + '" height="28" fill="#2c303b"/><path d="M0 72H' + W + '" stroke="#e9e4d4" stroke-width="1.2" opacity=".7"/>' +
        '<path d="M6 94H' + W + '" stroke="#e9c46a" stroke-width="2" stroke-dasharray="18 13"/>' +
        '<defs><linearGradient id="us-road-' + id + '" x1="1" x2="0"><stop stop-color="#ffe9b0" stop-opacity=".5"/><stop offset="1" stop-color="#ffe9b0" stop-opacity="0"/></linearGradient></defs>' +
        lamp(id, x + 15.5, 40, 46) +
        '<g transform="translate(' + (x - 65) + ' -41) scale(.9)"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M84 120L95 116" stroke="#e9e4d4" stroke-width="2"/>' +
        '<path d="M95 116H122Q121 133 108 133 97 133 95 116z" fill="#3f7d78"/><path d="M109 116V101a15 15 0 0 1 14 15z" fill="#2f5f5b"/><path d="M101 133l-2 5M116 133l2 5" stroke="#e9e4d4" stroke-width="2"/></g>' +
        '<g fill="#0b0f1e" stroke="#e9e4d4" stroke-width="1.8"><circle cx="99" cy="141" r="4"/><circle cx="118" cy="141" r="4"/></g>' +
        '<g transform="translate(72 144) scale(1.15)"><path d="M-3-14L-8 0M3-14L7 0" stroke="#0b1220" stroke-width="5" stroke-linecap="round"/><path d="M-7-12L-6-26Q0-31 6-26L7-12Z" fill="#c0552c"/><path d="M4-23L12-20" stroke="#8f3b1a" stroke-width="4" stroke-linecap="round"/><path d="M5-26L13-35" stroke="#c0552c" stroke-width="4" stroke-linecap="round"/><circle cy="-34" r="5" fill="#dca87c"/><path d="M-5-33a5 5 0 0 1 9-4q-5 0-5 7z" fill="#2a1c16"/><rect x="11.5" y="-45" width="6" height="10" rx="1.2" fill="#05080d" stroke="#e9e4d4" stroke-width=".8"/></g></g>' +
        '<circle class="us-lamp" cx="' + (x + 15.5) + '" cy="46" r="4.5" fill="#fffaf0"/>' +
        '<g class="us-car" style="--from:' + (W + 80) + "px;--to:" + stopAt + 'px"><g transform="translate(0 -44) scale(.85)"><polygon points="4,151 -74,140 -74,170 4,157" fill="url(#us-road-' + id + ')"/>' +
        '<path d="M2 160V150Q4 143 16 141L30 128Q34 125 42 125H64Q71 125 76 131L85 141 96 144Q99 146 99 151V160z" fill="#5a7ea6"/><path d="M22 141l11-10q2-2 6-2h9v12zM52 129h11q4 0 7 4l6 8H52z" fill="#1b2740"/>' +
        '<path d="M2 154H99V160H2z" fill="#3f5c80"/><rect x="2" y="148" width="7" height="6" rx="2" fill="#fff3cf"/><rect class="us-brake" x="94" y="147" width="5" height="7" rx="1.5" fill="#ff4a2a"/>' +
        '<g fill="#0b0f1e" stroke="#aab4c4" stroke-width="2.5"><circle cx="24" cy="161" r="8"/><circle cx="78" cy="161" r="8"/></g></g></g>';
    } },

    // Practice at home: flash each letter on the chart. The app reads it back,
    // and a check mark shows it was sent correctly.
    learning: { word: "ABC", draw: function (id, W) {
      var chart = Math.max(3, W * 0.08);
      var x = Math.max(109, W * 0.36);
      var win = (x + W - 130) / 2 - 16;
      return sky(id, W, "#1c2547", "#3a4676") +
        '<rect y="84" width="' + W + '" height="16" fill="#141a33"/><path d="M0 84H' + W + '" stroke="#5a689c" stroke-width="1.5"/>' +
        (W > 380 ? '<rect x="' + win + '" y="10" width="44" height="34" fill="#0b1226" stroke="#5a689c" stroke-width="2.5"/><path d="M' + (win + 22) + ' 10v34" stroke="#5a689c" stroke-width="1.5"/><circle cx="' + (win + 33) + '" cy="20" r="4" fill="#f1e7d0"/>' : "") +
        '<rect x="' + chart + '" y="9" width="82" height="69" rx="3" fill="#f1e7d0" stroke="#c98f63" stroke-width="3"/>' +
        "ABC".split("").map(function (l, i) {
          var y = 12 + i * 21;
          return '<rect class="us-now" data-l="' + i + '" x="' + (chart + 3) + '" y="' + y + '" width="76" height="21" rx="2" fill="#f3c48f"/>' +
            '<text class="us-chart" x="' + (chart + 14) + '" y="' + (y + 17) + '">' + l + "</text>" +
            '<g class="us-ink">' + marks(l, i, chart + 25, y + 8.8, 3.3) + "</g>" +
            '<path class="us-tick" data-r="' + i + '" d="M' + (chart + 68) + " " + (y + 11) + 'l2.5 2.5 4.5-6"/>';
        }).join("") +
        beam(x + 15, 42, W) + person(x, 90, 1.12, "#3f7d78") + lamp(id, x + 16, 43, 30) + reader(id, W, "ABC");
    } },

    // A lantern in the woods blinks the clue that opens the chest.
    scouts: { word: "KEY", draw: function (id, W) {
      function scout(x, y, s, coat) {
        return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')"><path d="M-3-14L-4 0M3-14L4 0" stroke="#0b1220" stroke-width="5" stroke-linecap="round"/><path d="M-7-12L-6-26Q0-31 6-26L7-12Z" fill="' + coat +
          '"/><path d="M-4-27L0-20 4-27z" fill="#d0522a"/><path d="M-5-25L-9-14M5-25L10-16" stroke="' + coat + '" stroke-width="4" stroke-linecap="round"/><circle cy="-34" r="5" fill="#dca87c"/><ellipse cy="-37" rx="10" ry="2.2" fill="#8a6a3c"/><path d="M-5-37q1-8 5-8t5 8z" fill="#a5814c"/></g>';
      }
      var x = Math.max(66, W * 0.2);
      var chest = Math.max(100, W * 0.38);
      return sky(id, W, "#0b1c1c", "#2b5145") + stars(W) +
        across(W, 33, function (t, i) { return pine(t, 78, 40 + (i * 13) % 24, "#1a3a33"); }) +
        '<path d="M0 77Q' + W / 2 + " 71 " + W + ' 77V100H0z" fill="#132a22"/>' +
        '<path d="M-4 100Q8 50 2 0V-300H16V0Q14 50 26 100z" fill="#2a1c14"/><path d="M10 10Q' + x * 0.6 + " 3 " + (x + 8) + ' 9" stroke="#2a1c14" stroke-width="5" stroke-linecap="round" fill="none"/>' +
        beam(x, 25, W) + '<g transform="translate(' + (x - 62.4) + ' -21.4) scale(.8)"><path d="M78 36v9" stroke="#c9b58f" stroke-width="1.5"/><path d="M72 48q6-8 12 0z" fill="#c9b58f"/><rect x="71" y="48" width="14" height="19" rx="2" fill="#24403a" stroke="#c9b58f" stroke-width="1.8"/><path d="M69 67h18v4H69z" fill="#c9b58f"/></g>' +
        lamp(id, x, 25, 32) + scout(x - 24, 93, 1, "#6b7a3a") + scout(x + 8, 95, 0.85, "#87904d") +
        '<g transform="translate(' + chest + ' 66) scale(.8)"><g class="us-done"><circle cx="25" cy="14" r="34" fill="url(#us-glow-' + id + ')"/></g><g class="us-lid"><path d="M0 14Q0 0 12 0H38Q50 0 50 14z" fill="#9a6432"/><path d="M9 1v13M41 1v13" stroke="#e9c46a" stroke-width="3"/></g>' +
        '<rect y="14" width="50" height="22" rx="2" fill="#7a4c24"/><path d="M9 14v22M41 14v22M0 15h50" stroke="#e9c46a" stroke-width="3"/><rect x="20" y="12" width="10" height="12" rx="2" fill="#e9c46a"/><circle cx="25" cy="17" r="1.8" fill="#3a2412"/></g>' +
        reader(id, W, "KEY");
    } }
  };

  var count = 0;

  function build(name) {
    var box = document.createElement("div");
    box.className = "use-scene use-scene--" + name;
    box.setAttribute("aria-hidden", "true"); // the text beside it says the same
    box.scene = SCENES[name];
    box.sceneName = name;
    return box;
  }

  // Draw the scene to the box's current shape (it changes with language and
  // screen). A box too narrow for the scene gets extra sky above instead.
  function fit(box) {
    var ratio = box.clientWidth / box.clientHeight;
    var W = Math.max(MIN_WIDTH, Math.round(100 * ratio));
    var H = Math.round(Math.max(100, W / ratio));
    var view = "0 " + (100 - H) + " " + W + " " + H;
    if (box.view === view) return;
    box.view = view;
    box.innerHTML = '<svg viewBox="' + view + '" direction="ltr">' + box.scene.draw(box.sceneName + "-" + count++, W) + "</svg>";
  }

  /* ---------- Playing a scene ---------- */

  function each(box, selector, fn) {
    Array.prototype.forEach.call(box.querySelectorAll(selector), fn);
  }

  function stop(box) {
    clearTimeout(box.timer);
    box.classList.remove("is-playing", "is-lit", "is-done", "is-still");
    each(box, ".is-on", function (el) { el.classList.remove("is-on"); });
  }

  function showLetter(box, index) {
    each(box, "[data-l]", function (el) {
      el.classList.toggle("is-on", el.getAttribute("data-l") === String(index));
    });
  }

  function mark(box, selector) {
    each(box, selector, function (el) { el.classList.add("is-on"); });
  }

  function play(box) {
    stop(box);
    var scene = box.scene;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      box.classList.add("is-still", "is-lit", "is-done");
      showLetter(box, (scene.word || "").length - 1);
      mark(box, "[data-s], [data-r]");
      return;
    }

    void box.offsetWidth; // restart the CSS animations from the beginning
    box.classList.add("is-playing");

    // Each step: wait this long, then do this.
    var steps = [];
    function step(wait, fn) { steps.push([wait, fn]); }
    function light(on) { return function () { box.classList.toggle("is-lit", on); }; }

    if (scene.strobe) {
      for (var n = 0; n < 12; n++) {
        step(250, light(true));
        step(250, light(false));
      }
    } else {
      scene.word.split("").forEach(function (letter, i) {
        step(i ? 0 : 500, function () { showLetter(box, i); });
        MORSE[letter].split("").forEach(function (m, j) {
          step(j ? UNIT_MS : UNIT_MS * 2, function () {
            box.classList.add("is-lit");
            mark(box, '[data-s="' + i + "-" + j + '"]');
          });
          step(UNIT_MS * (m === "-" ? 3 : 1), light(false));
        });
        step(UNIT_MS, function () { mark(box, '[data-r="' + i + '"]'); });
      });
      step(250, function () { box.classList.add("is-done"); });
      step(HOLD_MS, function () {});
    }

    (function next(k) {
      if (k === steps.length) return play(box);
      box.timer = setTimeout(function () {
        steps[k][1]();
        next(k + 1);
      }, steps[k][0]);
    })(0);
  }

  /* ---------- Hover and tap ---------- */

  var open = null;

  function hide() {
    if (!open) return;
    open.classList.remove("is-open");
    stop(open.useScene);
    open = null;
  }

  function show(item) {
    if (open === item) return;
    hide();
    if (!item.useScene) item.appendChild(item.useScene = build(item.getAttribute("data-use")));
    var box = item.useScene;
    fit(box);
    void box.offsetWidth;
    item.classList.add("is-open");
    open = item;
    play(box);
  }

  function init() {
    var items = document.querySelectorAll(".use-item[data-use]");
    Array.prototype.forEach.call(items, function (item) {
      var timer;
      item.addEventListener("pointerenter", function (event) {
        if (event.pointerType !== "mouse") return;
        timer = setTimeout(function () { show(item); }, OPEN_DELAY_MS);
      });
      item.addEventListener("pointerleave", function (event) {
        if (event.pointerType !== "mouse") return;
        clearTimeout(timer);
        if (open === item) hide();
      });
      item.addEventListener("pointerup", function (event) {
        item.wasTouched = event.pointerType !== "mouse";
      });
      item.addEventListener("click", function () {
        if (!item.wasTouched) return;
        if (open === item) hide(); else show(item);
      });
    });
    document.addEventListener("click", function (event) {
      if (open && !open.contains(event.target)) hide();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") hide();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
