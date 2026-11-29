/*
 * Mantıksal grafik (GRASSMARLIN "Logical Graph" benzeri): düğümler IP'ler, kümeler /24 ağlar.
 * Tek parmak: kaydır · iki parmak: yakınlaştır · dokun: seç · çift dokun: sığdır.
 */
(function (root) {
  'use strict';

  var ROLE_COLOR = { 'ics-dev': '#ff2d4a', 'ics-ctl': '#ffc857', 'ics-both': '#ff8a3d', it: '#6ea8ff' };
  var GROUP_COLORS = ['#00e5c3', '#ffc857', '#ff6b8a', '#8fa8ff', '#7dffa8', '#ff9f43', '#c792ea', '#4fc3ff'];

  function build(data, maxNodes) {
    var hosts = data.hosts.slice(0, maxNodes || 180);
    var idx = {};
    var nodes = hosts.map(function (h, i) {
      idx[h.ip] = i;
      return { h: h, id: h.ip, x: 0, y: 0, vx: 0, vy: 0, r: 7 + Math.min(10, Math.log(1 + h.bytes) / Math.log(10) * 1.6), g: h.group, deg: 0 };
    });
    var em = {};
    data.conns.forEach(function (c) {
      if (c.group) return;
      var a = idx[c.client], b = idx[c.server];
      if (a === undefined || b === undefined || a === b) return;
      var k = a < b ? a + '-' + b : b + '-' + a;
      var e = em[k];
      if (!e) e = em[k] = { a: a, b: b, bytes: 0, ics: false, labels: {} };
      e.bytes += c.bytes;
      if (c.ics) e.ics = true;
      e.labels[c.detail || c.label] = (e.labels[c.detail || c.label] || 0) + c.bytes;
    });
    var edges = Object.keys(em).map(function (k) {
      var e = em[k];
      e.label = Object.keys(e.labels).sort(function (x, y) { return e.labels[y] - e.labels[x]; })[0];
      nodes[e.a].deg++; nodes[e.b].deg++;
      return e;
    });
    var groups = {}, gl = [];
    nodes.forEach(function (n) {
      if (!groups[n.g]) { groups[n.g] = { name: n.g, nodes: [], color: GROUP_COLORS[gl.length % GROUP_COLORS.length] }; gl.push(groups[n.g]); }
      groups[n.g].nodes.push(n);
    });
    return { nodes: nodes, edges: edges, groups: gl, gmap: groups, hidden: data.hosts.length - hosts.length };
  }

  function layout(G) {
    var gl = G.groups, N = G.nodes, R = 70 + gl.length * 32 + Math.sqrt(N.length) * 8;
    gl.forEach(function (g, i) {
      var a = (i / gl.length) * Math.PI * 2;
      g.cx = gl.length > 1 ? Math.cos(a) * R : 0;
      g.cy = gl.length > 1 ? Math.sin(a) * R : 0;
      g.nodes.forEach(function (n, j) {
        var b = (j / g.nodes.length) * Math.PI * 2, rr = 30 + Math.sqrt(g.nodes.length) * 18;
        n.x = g.cx + Math.cos(b) * rr + (Math.random() - 0.5) * 4;
        n.y = g.cy + Math.sin(b) * rr + (Math.random() - 0.5) * 4;
      });
    });
    var it, i, j, n, m, dx, dy, d2, d, f;
    for (it = 0; it < 320; it++) {
      var t = 1 - it / 320;
      gl.forEach(function (g) {
        var sx = 0, sy = 0;
        g.nodes.forEach(function (q) { sx += q.x; sy += q.y; });
        g.cx = sx / g.nodes.length; g.cy = sy / g.nodes.length;
      });
      for (i = 0; i < N.length; i++) {
        n = N[i];
        for (j = i + 1; j < N.length; j++) {
          m = N[j];
          dx = n.x - m.x; dy = n.y - m.y; d2 = dx * dx + dy * dy + 0.01;
          var same = n.g === m.g;
          if (!same && d2 > 250000) continue;
          f = (same ? 900 : 1700) / d2;
          n.vx += dx * f; n.vy += dy * f; m.vx -= dx * f; m.vy -= dy * f;
        }
      }
      G.edges.forEach(function (e) {
        var a = N[e.a], b = N[e.b];
        dx = b.x - a.x; dy = b.y - a.y; d = Math.sqrt(dx * dx + dy * dy) + 0.01;
        var L = a.g === b.g ? 70 : 140;
        f = (d - L) * 0.012;
        a.vx += dx / d * f; a.vy += dy / d * f; b.vx -= dx / d * f; b.vy -= dy / d * f;
      });
      for (i = 0; i < N.length; i++) {
        n = N[i];
        var g = G.gmap[n.g];
        n.vx += (g.cx - n.x) * 0.02 - n.x * 0.0015;
        n.vy += (g.cy - n.y) * 0.02 - n.y * 0.0015;
        var sp = Math.sqrt(n.vx * n.vx + n.vy * n.vy), mx = 30 * t + 1;
        if (sp > mx) { n.vx *= mx / sp; n.vy *= mx / sp; }
        n.x += n.vx; n.y += n.vy;
        n.vx *= 0.55; n.vy *= 0.55;
      }
    }
    gl.forEach(function (g) {
      var sx = 0, sy = 0, r = 0;
      g.nodes.forEach(function (q) { sx += q.x; sy += q.y; });
      g.cx = sx / g.nodes.length; g.cy = sy / g.nodes.length;
      g.nodes.forEach(function (q) { r = Math.max(r, Math.sqrt((q.x - g.cx) * (q.x - g.cx) + (q.y - g.cy) * (q.y - g.cy)) + q.r); });
      g.r = r + 26;
    });
  }

  function create(canvas, data, opts) {
    opts = opts || {};
    var G = build(data, opts.maxNodes);
    layout(G);
    var ctx = canvas.getContext('2d');
    var dpr = Math.max(1, Math.min(3, root.devicePixelRatio || 1));
    var view = { x: 0, y: 0, k: 1 }, sel = -1, raf = 0, W = 0, H = 0;
    var nb = {};

    function resize() {
      var r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      draw();
    }
    function fit() {
      if (!G.nodes.length) return;
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      G.groups.forEach(function (g) {
        x0 = Math.min(x0, g.cx - g.r); y0 = Math.min(y0, g.cy - g.r - 16);
        x1 = Math.max(x1, g.cx + g.r); y1 = Math.max(y1, g.cy + g.r);
      });
      var r = canvas.getBoundingClientRect();
      var k = Math.min(r.width / (x1 - x0 + 20), r.height / (y1 - y0 + 20));
      view.k = Math.max(0.15, Math.min(2.5, k));
      view.x = r.width / 2 - (x0 + x1) / 2 * view.k;
      view.y = r.height / 2 - (y0 + y1) / 2 * view.k;
      draw();
    }
    function draw() {
      if (raf) return;
      raf = requestAnimationFrame(paint);
    }
    function label(n) { return n.h.name ? n.h.name : n.id; }

    function paint() {
      raf = 0;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.translate(view.x, view.y);
      ctx.scale(view.k, view.k);
      var k = view.k;
      var showLabels = k > 0.45 || (G.nodes.length <= 60 && k > 0.2);

      G.groups.forEach(function (g) {
        ctx.beginPath();
        ctx.arc(g.cx, g.cy, g.r, 0, Math.PI * 2);
        ctx.fillStyle = g.color + '14';
        ctx.fill();
        ctx.lineWidth = 1.4 / k;
        ctx.setLineDash([6 / k, 5 / k]);
        ctx.strokeStyle = g.color + '99';
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '700 ' + (11 / k) + 'px monospace';
        ctx.fillStyle = g.color;
        ctx.textAlign = 'center';
        ctx.fillText(g.name + ' · ' + g.nodes.length, g.cx, g.cy - g.r - 5 / k);
      });

      G.edges.forEach(function (e) {
        var a = G.nodes[e.a], b = G.nodes[e.b];
        var on = sel < 0 || e.a === sel || e.b === sel;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineWidth = Math.max(0.8, Math.min(5, Math.log(1 + e.bytes) / 3)) / Math.sqrt(k);
        ctx.strokeStyle = e.ics ? (on ? 'rgba(0,229,195,.85)' : 'rgba(0,229,195,.12)') : (on ? 'rgba(170,195,225,.5)' : 'rgba(170,195,225,.08)');
        ctx.stroke();
        if (sel >= 0 && on) {
          ctx.font = (9.5 / k) + 'px monospace';
          ctx.fillStyle = e.ics ? '#7dfce8' : '#c8d6e8';
          ctx.textAlign = 'center';
          ctx.fillText(e.label, (a.x + b.x) / 2, (a.y + b.y) / 2 - 3 / k);
        }
      });

      G.nodes.forEach(function (n, i) {
        var on = sel < 0 || i === sel || nb[i];
        var col = ROLE_COLOR[n.h.role] || '#9ab';
        ctx.globalAlpha = on ? 1 : 0.25;
        if (i === sel) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r + 7, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(0,229,195,.25)';
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = '#05100d';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = col;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * 0.45, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        if (showLabels || i === sel || nb[i]) {
          var fs = 10.5 / Math.max(k, 0.25);
          ctx.font = (i === sel ? '700 ' : '') + fs + 'px monospace';
          ctx.textAlign = 'center';
          ctx.lineWidth = 3 / k;
          ctx.strokeStyle = 'rgba(0,0,0,.85)';
          var t = label(n);
          if (t.length > 22) t = t.slice(0, 21) + '…';
          ctx.strokeText(t, n.x, n.y + n.r + fs * 1.15);
          ctx.fillStyle = i === sel ? '#ffffff' : '#d9fff4';
          ctx.fillText(t, n.x, n.y + n.r + fs * 1.15);
          if (n.h.name && (i === sel || k > 0.9)) {
            ctx.font = (fs * 0.9) + 'px monospace';
            ctx.fillStyle = '#8fb5a8';
            ctx.strokeText(n.id, n.x, n.y + n.r + fs * 2.2);
            ctx.fillText(n.id, n.x, n.y + n.r + fs * 2.2);
          }
        }
        ctx.globalAlpha = 1;
      });
      ctx.restore();
    }

    function select(i) {
      sel = i;
      nb = {};
      if (i >= 0) G.edges.forEach(function (e) { if (e.a === i) nb[e.b] = 1; if (e.b === i) nb[e.a] = 1; });
      draw();
      if (opts.onSelect) opts.onSelect(i >= 0 ? G.nodes[i].h : null);
    }
    function hit(px, py) {
      var x = (px - view.x) / view.k, y = (py - view.y) / view.k, best = -1, bd = 1e9;
      G.nodes.forEach(function (n, i) {
        var d = (n.x - x) * (n.x - x) + (n.y - y) * (n.y - y), rr = n.r + 14 / view.k;
        if (d < rr * rr && d < bd) { bd = d; best = i; }
      });
      return best;
    }

    // ---- dokunma
    var ptrs = {}, start = null, pinch = null, lastTap = 0;
    function pos(e) { var r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function onDown(e) {
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      ptrs[e.pointerId] = pos(e);
      var ids = Object.keys(ptrs);
      if (ids.length === 1) start = { p: pos(e), v: { x: view.x, y: view.y }, t: Date.now(), moved: false };
      else if (ids.length === 2) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), k: view.k, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, v: { x: view.x, y: view.y } };
        if (start) start.moved = true;
      }
      e.preventDefault();
    }
    function onMove(e) {
      if (!ptrs[e.pointerId]) return;
      ptrs[e.pointerId] = pos(e);
      var ids = Object.keys(ptrs);
      if (ids.length >= 2 && pinch) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]];
        var d = Math.hypot(a.x - b.x, a.y - b.y);
        var k = Math.max(0.12, Math.min(5, pinch.k * d / pinch.d));
        var cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
        var wx = (pinch.cx - pinch.v.x) / pinch.k, wy = (pinch.cy - pinch.v.y) / pinch.k;
        view.k = k; view.x = cx - wx * k; view.y = cy - wy * k;
        draw();
      } else if (ids.length === 1 && start) {
        var p = ptrs[ids[0]];
        var dx = p.x - start.p.x, dy = p.y - start.p.y;
        if (Math.abs(dx) + Math.abs(dy) > 8) start.moved = true;
        if (start.moved) { view.x = start.v.x + dx; view.y = start.v.y + dy; draw(); }
      }
      e.preventDefault();
    }
    function onUp(e) {
      var p = ptrs[e.pointerId];
      delete ptrs[e.pointerId];
      var left = Object.keys(ptrs).length;
      if (left < 2) pinch = null;
      if (left === 1) {
        var q = ptrs[Object.keys(ptrs)[0]];
        start = { p: q, v: { x: view.x, y: view.y }, t: Date.now(), moved: true };
        return;
      }
      if (left === 0 && start && !start.moved && p && Date.now() - start.t < 400) {
        var now = Date.now();
        var h = hit(p.x, p.y);
        if (h < 0 && now - lastTap < 320) fit();
        else select(h);
        lastTap = now;
      }
      if (left === 0) start = null;
    }
    function onWheel(e) {
      var p = pos(e), k = Math.max(0.12, Math.min(5, view.k * (e.deltaY < 0 ? 1.15 : 1 / 1.15)));
      var wx = (p.x - view.x) / view.k, wy = (p.y - view.y) / view.k;
      view.k = k; view.x = p.x - wx * k; view.y = p.y - wy * k;
      draw();
      e.preventDefault();
    }
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    root.addEventListener('resize', resize);

    resize();
    fit();

    return {
      fit: fit,
      focus: function (ip) {
        var i = -1;
        G.nodes.forEach(function (n, j) { if (n.id === ip) i = j; });
        if (i < 0) return false;
        var r = canvas.getBoundingClientRect();
        view.k = Math.max(view.k, 1.2);
        view.x = r.width / 2 - G.nodes[i].x * view.k;
        view.y = r.height / 2 - G.nodes[i].y * view.k;
        select(i);
        return true;
      },
      clear: function () { select(-1); },
      hidden: G.hidden,
      stats: { nodes: G.nodes.length, edges: G.edges.length, groups: G.groups.length },
      png: function () { return canvas.toDataURL('image/png'); },
      destroy: function () {
        root.removeEventListener('resize', resize);
        if (raf) cancelAnimationFrame(raf);
      }
    };
  }

  root.GMGraph = { create: create, ROLE_COLOR: ROLE_COLOR };
})(typeof window !== 'undefined' ? window : globalThis);
