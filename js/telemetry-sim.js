/* ==========================================================================
   SOBEK - telemetry-sim.js
   A simulated pilot telemetry HUD for engineering.html: depth gauge (0-30 m),
   compass heading, per-thruster output and a synthetic camera feed.

   This is a SIMULATION built for illustration. It is not connected to the
   vehicle and shows no recorded flight data. Every panel is labelled as
   simulated in the UI.
   ========================================================================== */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var RAD = Math.PI / 180;

  function polar(cx, cy, r, angleDeg) {
    var a = angleDeg * RAD;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  }

  function arcPath(cx, cy, r, startDeg, endDeg) {
    var s = polar(cx, cy, r, startDeg);
    var e = polar(cx, cy, r, endDeg);
    var large = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
    return 'M ' + s.x.toFixed(2) + ' ' + s.y.toFixed(2) +
      ' A ' + r + ' ' + r + ' 0 ' + large + ' 1 ' + e.x.toFixed(2) + ' ' + e.y.toFixed(2);
  }

  function svgEl(tag, attrs) {
    var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    return el;
  }

  /* ---------------------------------------------------------- depth gauge */
  function buildDepthGauge(host) {
    var svg = svgEl('svg', { viewBox: '0 0 100 100', role: 'img', 'aria-label': 'Simulated depth gauge, 0 to 30 metres' });
    var START = 135, END = 405;
    var r = 40;

    svg.appendChild(svgEl('path', {
      d: arcPath(50, 50, r, START, END), fill: 'none',
      stroke: 'rgba(120,175,220,0.18)', 'stroke-width': 6, 'stroke-linecap': 'round'
    }));

    var fill = svgEl('path', {
      d: arcPath(50, 50, r, START, END), fill: 'none',
      stroke: '#00e5ff', 'stroke-width': 6, 'stroke-linecap': 'round',
      'stroke-dasharray': 300, 'stroke-dashoffset': 300
    });
    svg.appendChild(fill);

    for (var m = 0; m <= 30; m += 5) {
      var a = START + (END - START) * (m / 30);
      var p1 = polar(50, 50, r - 8, a);
      var p2 = polar(50, 50, r - 14, a);
      svg.appendChild(svgEl('line', {
        x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
        stroke: m === 30 ? '#00e5ff' : 'rgba(160,200,230,0.45)', 'stroke-width': 1
      }));
    }

    host.appendChild(svg);
    return fill;
  }

  /* ------------------------------------------------------- compass rose */
  function buildCompass(host) {
    var svg = svgEl('svg', { viewBox: '0 0 100 100', role: 'img', 'aria-label': 'Simulated compass heading' });
    svg.appendChild(svgEl('circle', { cx: 50, cy: 50, r: 40, fill: 'none', stroke: 'rgba(120,175,220,0.18)', 'stroke-width': 1 }));

    var card = svgEl('g', {});
    for (var d = 0; d < 360; d += 15) {
      var major = d % 90 === 0;
      var p1 = polar(50, 50, 37, d - 90);
      var p2 = polar(50, 50, major ? 28 : 32, d - 90);
      card.appendChild(svgEl('line', {
        x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
        stroke: major ? 'rgba(0,229,255,0.7)' : 'rgba(140,180,210,0.35)', 'stroke-width': major ? 1.4 : 1
      }));
    }
    [['N', 0], ['E', 90], ['S', 180], ['W', 270]].forEach(function (pair) {
      var p = polar(50, 50, 20, pair[1] - 90);
      var t = svgEl('text', {
        x: p.x, y: p.y + 3.4, 'text-anchor': 'middle',
        fill: pair[0] === 'N' ? '#00e5ff' : 'rgba(190,215,235,0.8)',
        'font-family': 'JetBrains Mono, monospace', 'font-size': 8, 'letter-spacing': '0.5'
      });
      t.textContent = pair[0];
      card.appendChild(t);
    });
    svg.appendChild(card);

    svg.appendChild(svgEl('path', { d: 'M50 4 L54 12 L46 12 Z', fill: '#00e5ff' }));
    svg.appendChild(svgEl('circle', { cx: 50, cy: 50, r: 2, fill: '#00e5ff' }));
    host.appendChild(svg);
    return card;
  }

  /* --------------------------------------------------------- camera feed */
  function Feed(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.resize();
    this.particles = [];
    for (var i = 0; i < 46; i++) {
      this.particles.push({
        x: Math.random(), y: Math.random(),
        r: 0.4 + Math.random() * 1.6,
        s: 0.02 + Math.random() * 0.07,
        o: 0.15 + Math.random() * 0.5
      });
    }
  }

  Feed.prototype.resize = function () {
    var rect = this.canvas.getBoundingClientRect();
    var w = Math.max(320, Math.round(rect.width || 480));
    var h = Math.max(180, Math.round(rect.height || 270));
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.w = w;
    this.h = h;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  };

  Feed.prototype.draw = function (t, depth, heading) {
    var ctx = this.ctx, w = this.w, h = this.h;
    if (!w || !h) return;

    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#05202c');
    g.addColorStop(0.55, '#04141f');
    g.addColorStop(1, '#020a12');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // sea floor perspective grid
    var horizon = h * 0.46;
    ctx.strokeStyle = 'rgba(0, 180, 210, 0.16)';
    ctx.lineWidth = 1;
    for (var i = -6; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + i * (w / 12), horizon);
      ctx.lineTo(w / 2 + i * (w / 1.4), h);
      ctx.stroke();
    }
    for (var j = 1; j <= 7; j++) {
      var y = horizon + Math.pow(j / 7, 2.1) * (h - horizon);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // drifting particulate
    ctx.save();
    for (var p = 0; p < this.particles.length; p++) {
      var pt = this.particles[p];
      pt.y -= pt.s * 0.016;
      if (pt.y < 0) { pt.y = 1; pt.x = Math.random(); }
      ctx.globalAlpha = pt.o * (0.6 + 0.4 * Math.sin(t * 0.8 + p));
      ctx.fillStyle = '#9fe9ff';
      ctx.beginPath();
      ctx.arc(pt.x * w, pt.y * h, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // target object in the cone of light
    var cx = w * 0.52 + Math.sin(t * 0.35) * w * 0.03;
    var cy = h * 0.63 + Math.cos(t * 0.27) * h * 0.02;
    var rad = Math.min(w, h) * 0.16;
    var lamp = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad * 2.4);
    lamp.addColorStop(0, 'rgba(120, 235, 255, 0.30)');
    lamp.addColorStop(1, 'rgba(120, 235, 255, 0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(180, 240, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(180, 240, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, rad * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    for (var k = 0; k < 4; k++) {
      var a = (k * Math.PI) / 2 + t * 0.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * rad * 1.1, cy + Math.sin(a) * rad * 1.1);
      ctx.lineTo(cx + Math.cos(a) * rad * 1.45, cy + Math.sin(a) * rad * 1.45);
      ctx.stroke();
    }

    // hud overlay
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.75)';
    ctx.lineWidth = 1.2;
    var m = 14, len = 14;
    [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]].forEach(function (c) {
      ctx.beginPath();
      ctx.moveTo(c[0] + c[2] * len, c[1]);
      ctx.lineTo(c[0], c[1]);
      ctx.lineTo(c[0], c[1] + c[3] * len);
      ctx.stroke();
    });

    ctx.strokeStyle = 'rgba(0, 229, 255, 0.5)';
    ctx.beginPath();
    ctx.moveTo(w / 2 - 10, h / 2); ctx.lineTo(w / 2 - 3, h / 2);
    ctx.moveTo(w / 2 + 3, h / 2); ctx.lineTo(w / 2 + 10, h / 2);
    ctx.moveTo(w / 2, h / 2 - 10); ctx.lineTo(w / 2, h / 2 - 3);
    ctx.moveTo(w / 2, h / 2 + 3); ctx.lineTo(w / 2, h / 2 + 10);
    ctx.stroke();

    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(190, 230, 250, 0.85)';
    ctx.textAlign = 'right';
    ctx.fillText('HDG ' + String(Math.round(heading)).padStart(3, '0') + '  DEP ' + depth.toFixed(1) + ' m', w - 18, h - 22);
    ctx.textAlign = 'left';
    ctx.fillText('SIM FEED', 18, h - 22);

    // vignette
    var vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
  };

  /* --------------------------------------------------------------- boot */
  function initTelemetry() {
    var root = document.querySelector('[data-telemetry]');
    if (!root) return;

    var depthHost = root.querySelector('[data-gauge-depth]');
    var compassHost = root.querySelector('[data-gauge-compass]');
    var depthFill = depthHost ? buildDepthGauge(depthHost) : null;
    var compassCard = compassHost ? buildCompass(compassHost) : null;

    var depthNum = root.querySelector('[data-tm-depth]');
    var headingNum = root.querySelector('[data-tm-heading]');
    var headingCard = root.querySelector('[data-tm-heading-card]');
    var bars = Array.prototype.slice.call(root.querySelectorAll('[data-thruster]'));
    var canvas = root.querySelector('[data-feed]');
    var feed = canvas ? new Feed(canvas) : null;
    var toggle = root.querySelector('[data-tm-toggle]');

    var paused = false;
    var visible = true;
    var t = 0;
    var last = 0;
    var running = false;

    var NAMES = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    var arcLen = 0;
    if (depthFill) {
      try { arcLen = depthFill.getTotalLength(); } catch (e) { arcLen = 300; }
      depthFill.setAttribute('stroke-dasharray', String(arcLen));
      depthFill.setAttribute('stroke-dashoffset', String(arcLen));
    }

    function sample(tt) {
      var depth = 15 + 11.5 * Math.sin(tt * 0.22) + 1.8 * Math.sin(tt * 0.61);
      depth = Math.max(0.4, Math.min(30, depth));
      var heading = (tt * 7.5 + 24) % 360;
      var thrust = [];
      for (var i = 0; i < 6; i++) {
        var base = 48 + 34 * Math.sin(tt * 0.9 + i * 1.05);
        thrust.push(Math.max(4, Math.min(100, base)));
      }
      return { depth: depth, heading: heading, thrust: thrust };
    }

    function paint(s) {
      if (depthNum) depthNum.textContent = s.depth.toFixed(1);
      if (depthFill && arcLen) {
        var p = Math.max(0, Math.min(1, s.depth / 30));
        depthFill.setAttribute('stroke-dashoffset', String(arcLen * (1 - p)));
      }
      if (headingNum) headingNum.textContent = String(Math.round(s.heading)).padStart(3, '0');
      if (compassCard) compassCard.setAttribute('transform', 'rotate(' + (-s.heading).toFixed(1) + ' 50 50)');
      if (headingCard) headingCard.textContent = NAMES[Math.round(s.heading / 22.5) % 16];

      bars.forEach(function (bar, i) {
        var fillEl = bar.querySelector('i');
        var val = s.thrust[i] || 0;
        if (fillEl) fillEl.style.height = val.toFixed(0) + '%';
        var out = bar.querySelector('[data-out]');
        if (out) out.textContent = String(Math.round(val)).padStart(2, '0');
      });

      if (feed) feed.draw(t, s.depth, s.heading);
    }

    function tick(now) {
      if (!running) return;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      if (!paused) t += dt;
      paint(sample(t));
      requestAnimationFrame(tick);
    }

    function start() {
      if (running || reduceMotion) return;
      running = true;
      last = 0;
      requestAnimationFrame(tick);
    }

    function stop() { running = false; }

    // first paint (also the only paint when reduced motion is on)
    paint(sample(reduceMotion ? 6.2 : 0));

    if (!reduceMotion) {
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            visible = en.isIntersecting;
            if (visible) start(); else stop();
          });
        }, { threshold: 0.05 }).observe(root);
      } else {
        start();
      }
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) stop(); else if (visible) start();
      });
    }

    if (toggle) {
      toggle.addEventListener('click', function () {
        paused = !paused;
        toggle.setAttribute('aria-pressed', String(paused));
        toggle.textContent = paused ? 'Resume sim' : 'Pause sim';
      });
    }

    window.addEventListener('resize', function () {
      if (feed) {
        feed.resize();
        paint(sample(t));
      }
    });

    window.SOBEK_TELEMETRY = { sample: sample, paint: paint };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTelemetry);
  } else {
    initTelemetry();
  }
})();
