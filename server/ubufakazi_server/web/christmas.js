/* Festive season decorations: twinkling string lights along the top, falling snow, and a lit tree
   in the corner that switches it all on and off (the choice is remembered in this browser).
   Shows itself from 1 December to 6 January; add ?xmas=1 to the URL to see it any other time.
   Works under the site's strict CSP: no inline styles in markup, only this file and christmas.css. */
(function () {
  "use strict";

  var now = new Date();
  var m = now.getMonth(), d = now.getDate();
  var inSeason = (m === 11) || (m === 0 && d <= 6);
  var forced = /[?&]xmas=1\b/.test(location.search);
  if (!inSeason && !forced) return;

  var KEY = "ubufakazi.xmas";
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;
  var scriptSrc = (document.currentScript && document.currentScript.src) || "/app/christmas.js";

  function readPref() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function writePref(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode: ignore */ } }

  function ensureCss() {
    if (document.querySelector('link[href$="christmas.css"]')) return;
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = scriptSrc.replace(/christmas\.js(\?.*)?$/, "christmas.css");
    document.head.appendChild(link);
  }

  /* ---------------------------------------------------------------- string lights */
  var SVGNS = "http://www.w3.org/2000/svg";
  var lights, wire;

  function buildLights() {
    if (!lights) {
      lights = document.createElement("div");
      lights.className = "xmas-lights";
      lights.setAttribute("aria-hidden", "true");
      document.body.appendChild(lights);
    }
    lights.textContent = "";
    var w = window.innerWidth;
    var small = w < 640;
    var span = small ? 120 : 170;      // distance between the points the wire hangs from
    var top = 1, sag = small ? 8 : 11;  // how far the wire droops between hooks
    var hooks = Math.ceil(w / span) + 1;

    wire = document.createElementNS(SVGNS, "svg");
    wire.setAttribute("class", "xmas-wire");
    var path = document.createElementNS(SVGNS, "path");
    var dStr = "M -10 " + top;
    var bulbs = [];
    for (var i = 0; i < hooks; i++) {
      var x0 = i * span, x2 = x0 + span, cx = x0 + span / 2, cy = top + sag * 2;
      dStr += " Q " + cx + " " + cy + " " + x2 + " " + top;
      // three bulbs per swag, sitting on the quadratic curve
      [0.22, 0.5, 0.78].forEach(function (t) {
        var x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x2;
        var y = (1 - t) * (1 - t) * top + 2 * (1 - t) * t * cy + t * t * top;
        if (x < w + 10) bulbs.push([x, y]);
      });
    }
    path.setAttribute("d", dStr);
    wire.appendChild(path);
    lights.appendChild(wire);

    bulbs.forEach(function (p, n) {
      var b = document.createElement("span");
      b.className = "xmas-bulb";
      b.style.left = p[0] + "px";
      b.style.top = (p[1] + 1) + "px";
      b.style.transform = "rotate(" + ((n % 2 ? 1 : -1) * (6 + (n * 7) % 10)) + "deg)";
      b.style.animationDelay = (-(n * 0.37) % 1.6).toFixed(2) + "s";
      b.style.animationDuration = (1.2 + ((n * 13) % 9) / 10).toFixed(2) + "s";
      lights.appendChild(b);
    });
  }

  /* ---------------------------------------------------------------- snow */
  var canvas, ctx, flakes = [], raf = 0, dpr = 1, wind = 0, windTarget = 0;

  function makeFlake(randomY) {
    var r = Math.random() * 2.6 + 0.8;
    return {
      x: Math.random() * window.innerWidth,
      y: randomY ? Math.random() * window.innerHeight : -10 - Math.random() * 40,
      r: r,
      vy: 0.35 + r * 0.32 + Math.random() * 0.3,
      sway: Math.random() * Math.PI * 2,
      swaySpeed: 0.008 + Math.random() * 0.018,
      a: 0.45 + Math.random() * 0.5
    };
  }

  function sizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var target = Math.round(Math.min(160, (window.innerWidth * window.innerHeight) / 11000));
    while (flakes.length < target) flakes.push(makeFlake(true));
    if (flakes.length > target) flakes.length = target;
  }

  function tick() {
    var w = window.innerWidth, h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    wind += (windTarget - wind) * 0.01;
    ctx.fillStyle = "#fff";
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.sway += f.swaySpeed;
      f.y += f.vy;
      f.x += Math.sin(f.sway) * 0.45 + wind * (f.r / 2);
      if (f.y > h + 6) { flakes[i] = makeFlake(false); continue; }
      if (f.x > w + 6) f.x = -6; else if (f.x < -6) f.x = w + 6;
      ctx.globalAlpha = f.a;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(tick);
  }

  function startSnow() {
    if (reduceMotion) return;
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.className = "xmas-snow";
      canvas.setAttribute("aria-hidden", "true");
      document.body.appendChild(canvas);
      ctx = canvas.getContext("2d");
      sizeCanvas();
      // a gentle breeze that follows the pointer a little
      window.addEventListener("pointermove", function (e) {
        windTarget = ((e.clientX / window.innerWidth) - 0.5) * 0.8;
      }, { passive: true });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }

  function stopSnow() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (ctx) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }

  /* ---------------------------------------------------------------- tree (also the on/off switch) */
  var TREE_SVG =
    '<svg viewBox="0 0 92 120" aria-hidden="true">' +
      '<rect x="39" y="98" width="14" height="16" rx="2" fill="#6b3f22"/>' +
      '<polygon points="46,16 20,52 32,52 12,78 28,78 6,102 86,102 64,78 80,78 60,52 72,52" fill="#1d6b3f"/>' +
      '<polygon points="46,16 33,34 46,30 59,34" fill="#2a8a52"/>' +
      '<polygon points="46,40 26,62 46,56 66,62" fill="#23804a" opacity=".7"/>' +
      '<polygon points="46,66 18,92 46,84 74,92" fill="#23804a" opacity=".6"/>' +
      '<path d="M24 50 Q46 60 68 48 M18 76 Q46 88 76 74 M12 100 Q46 110 82 98" fill="none" stroke="#F3E3C7" stroke-width="1.2" opacity=".5"/>' +
      '<g>' +
        '<circle class="orn" cx="30" cy="52" r="3.2" fill="#FF6B2C"/>' +
        '<circle class="orn" cx="46" cy="56" r="3.2" fill="#F5B700"/>' +
        '<circle class="orn" cx="62" cy="50" r="3.2" fill="#E8413F"/>' +
        '<circle class="orn" cx="24" cy="78" r="3.2" fill="#7FA8FF"/>' +
        '<circle class="orn" cx="40" cy="83" r="3.2" fill="#E8413F"/>' +
        '<circle class="orn" cx="56" cy="82" r="3.2" fill="#2BC47A"/>' +
        '<circle class="orn" cx="70" cy="76" r="3.2" fill="#F5B700"/>' +
        '<circle class="orn" cx="16" cy="100" r="3.2" fill="#F5B700"/>' +
        '<circle class="orn" cx="34" cy="105" r="3.2" fill="#FF6B2C"/>' +
        '<circle class="orn" cx="52" cy="106" r="3.2" fill="#7FA8FF"/>' +
        '<circle class="orn" cx="74" cy="100" r="3.2" fill="#E8413F"/>' +
        '<circle class="orn" cx="40" cy="38" r="2.6" fill="#2BC47A"/>' +
        '<circle class="orn" cx="54" cy="36" r="2.6" fill="#FF6B2C"/>' +
      '</g>' +
      '<polygon class="star" points="46,2 49,9 57,9 51,14 53,22 46,17 39,22 41,14 35,9 43,9" fill="#F5B700"/>' +
    '</svg>';

  var tree;
  function buildTree() {
    tree = document.createElement("button");
    tree.type = "button";
    tree.className = "xmas-tree";
    tree.innerHTML = TREE_SVG;
    tree.addEventListener("click", function () { setOn(root.classList.contains("xmas-off")); });
    document.body.appendChild(tree);
  }

  function setOn(on) {
    root.classList.toggle("xmas-on", on);
    root.classList.toggle("xmas-off", !on);
    var label = on ? "Turn off Christmas decorations" : "Turn on Christmas decorations";
    tree.setAttribute("aria-label", label);
    tree.title = label;
    tree.setAttribute("aria-pressed", on ? "true" : "false");
    writePref(on ? "on" : "off");
    if (on) startSnow(); else stopSnow();
  }

  function init() {
    ensureCss();
    buildLights();
    buildTree();
    setOn(readPref() !== "off");

    var t = 0;
    window.addEventListener("resize", function () {
      clearTimeout(t);
      t = setTimeout(function () { buildLights(); if (canvas) sizeCanvas(); }, 150);
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stopSnow();
      else if (!root.classList.contains("xmas-off")) startSnow();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
