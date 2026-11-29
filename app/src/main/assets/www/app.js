(function () {
  'use strict';

  var A = window.Android || null;
  var CMDS = window.GM_CMDS || [];
  var CMD_COUNT = CMDS.reduce(function (n, c) { return n + c.items.length; }, 0);
  var PORT_COUNT = Object.keys(window.GM_PORTS || {}).length;
  var TERMUX_PREFIX = '/data/data/com.termux/files/usr/bin';

  // ------------------------------------------------------------------ yardımcılar
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var view = $('#view');
  var esc = function (s) {
    return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var lower = function (s) { return String(s).toLocaleLowerCase('tr-TR'); };
  var store = {
    get: function (k, d) {
      try { var v = localStorage.getItem('gm.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set: function (k, v) { try { localStorage.setItem('gm.' + k, JSON.stringify(v)); } catch (e) { /* yok say */ } }
  };
  function fmtB(n) {
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB';
    return (n / 1073741824).toFixed(2) + ' GB';
  }
  function fmtN(n) { return Number(n).toLocaleString('tr-TR'); }
  function fmtT(ts) {
    if (!ts) return '-';
    var d = new Date(ts * 1000);
    var p = function (x) { return (x < 10 ? '0' : '') + x; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }
  function fmtDur(s) {
    s = Math.max(0, Math.round(s));
    if (s < 60) return s + ' sn';
    if (s < 3600) return Math.floor(s / 60) + ' dk ' + (s % 60) + ' sn';
    return Math.floor(s / 3600) + ' sa ' + Math.floor((s % 3600) / 60) + ' dk';
  }

  var ICO = {
    map: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="7" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M8.3 6.4l7.4.4M7.3 8.2l3.6 7.6M16.8 9.2l-3.6 6.6"/>',
    list: '<path d="M4 6h2M10 6h10M4 12h2M10 12h10M4 18h2M10 18h10"/>',
    term: '<rect x="2.5" y="4" width="19" height="16" rx="2.5"/><path d="M6.5 9l3 3-3 3M12 15h5"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
    gear: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    chev: '<path d="M9 5l7 7-7 7"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
    play: '<path d="M7 4.5v15l12-7.5z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v4M12 17.5v.5"/>',
    share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    link: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>',
    fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    save: '<path d="M5 3h11l3 3v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v6h8V3M7 21v-7h10v7"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'
  };
  var svg = function (n) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICO[n] + '</svg>';
  };
  var ENV = { linux: 'LINUX PC', win: 'WINDOWS', termux: 'TERMUX', root: 'ROOT' };
  var ROLE = { 'ics-dev': 'Saha cihazı', 'ics-ctl': 'Kontrol/HMI', 'ics-both': 'Çok rollü ICS', it: 'BT' };
  var ROLE_LONG = {
    'ics-dev': 'ICS sunucusu: PLC / RTU / IED / saha cihazı (sorgulanan taraf)',
    'ics-ctl': 'ICS istemcisi: HMI / SCADA ana istasyonu / mühendislik istasyonu',
    'ics-both': 'Hem ICS sunucusu hem istemcisi (ağ geçidi, veri toplayıcı, OPC sunucusu…)',
    it: 'ICS protokolü gözlenmedi (BT cihazı)'
  };

  // ------------------------------------------------------------------ durum
  var S = {
    tab: 'map', sub: 'graph', cat: null, q: '', res: null, file: '', loading: false, prog: 0, pk: 0,
    hostQ: '', hostF: 'all', connIcs: false, sel: null, err: ''
  };
  var V = {
    IFACE: store.get('v.IFACE', 'eth0'),
    PCAP: store.get('v.PCAP', 'ics_kayit.pcap'),
    DIR: store.get('v.DIR', '~/pcap')
  };
  var DEF = { dim: 0.45, blur: 0, font: 14, boot: true, maxNodes: 180 };
  var cfg = {};
  Object.keys(DEF).forEach(function (k) { cfg[k] = store.get(k, DEF[k]); });
  var reg = [];
  var graph = null;

  function applyCfg() {
    var r = document.documentElement.style;
    r.setProperty('--dim', cfg.dim);
    r.setProperty('--blur', cfg.blur + 'px');
    r.setProperty('--fs', cfg.font + 'px');
  }

  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }
  function copy(text) {
    if (A) A.copy(text);
    else if (navigator.clipboard) navigator.clipboard.writeText(text).catch(function () {});
    toast('Kopyalandı');
  }
  function share(text) { if (A) A.share(text); else copy(text); }
  function saveText(name, mime, text) {
    if (A) A.saveFile(name, mime, text);
    else {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: mime }));
      a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
    }
  }
  function shq(s) { return "'" + String(s).replace(/'/g, "'\\''") + "'"; }
  function runTermux(cmd, env) {
    var full = env === 'root' ? 'su -c ' + shq('export PATH=' + TERMUX_PREFIX + ':$PATH; ' + cmd) : cmd;
    if (A) { A.runInTermux(full); toast("Termux'a gönderildi"); } else { copy(full); }
  }
  function openTermux() { if (A) A.openTermux(); else toast('Termux yalnızca telefonda açılır'); }
  function openUrl(u) { if (A) A.openUrl(u); else window.open(u, '_blank'); }
  function fill(cmd) {
    return String(cmd).split('{IFACE}').join(V.IFACE || 'eth0').split('{PCAP}').join(V.PCAP || 'ics_kayit.pcap').split('{DIR}').join(V.DIR || '~/pcap');
  }
  function devInfo() {
    var d = {};
    try { d = A ? JSON.parse(A.deviceInfo()) : {}; } catch (e) { d = {}; }
    if (!A) d = { model: 'Tarayıcı önizlemesi', android: '-', abi: navigator.platform || '-', kernel: '-', termux: false };
    return d;
  }

  var LEGAL = '<div class="legal">' + svg('warn') + '<div>GrassMarlin ve bu uygulama <b>pasiftir</b>: yalnızca kayıt dosyası okur, ağa paket göndermez. Kaydı yalnızca <b>yetkili olduğun</b> ağlarda al; endüstriyel (OT) ağlarda aktif tarama üretimi durdurabilir. İzinsiz dinleme ve erişim suçtur (TCK 243–245).</div></div>';

  // ================================================================== HARİTA
  function analyze(buf, name) {
    if (graph) { graph.destroy(); graph = null; }
    S.loading = true; S.prog = 0; S.pk = 0; S.file = name; S.err = ''; S.res = null; S.sel = null;
    if (S.tab !== 'map') S.tab = 'map';
    render();
    var t0 = Date.now();
    window.GMPcap.parse(buf, function (p, n) {
      S.prog = p; S.pk = n;
      var bar = $('#pbar'), lbl = $('#plbl');
      if (bar) bar.style.width = Math.round(p * 100) + '%';
      if (lbl) lbl.textContent = fmtN(n) + ' paket · %' + Math.round(p * 100);
    }, function (err, res) {
      S.loading = false;
      if (err) { S.err = err.message || String(err); toast('Okunamadı'); render(); return; }
      res.meta.fileName = name;
      res.meta.fileSize = buf.byteLength;
      res.meta.ms = Date.now() - t0;
      S.res = res;
      S.sub = 'graph';
      render();
      toast(fmtN(res.hosts.length) + ' cihaz, ' + fmtN(res.conns.length) + ' bağlantı');
    });
  }

  function openFile(f) {
    if (!f) return;
    if (f.size > 400 * 1048576) { toast('Dosya çok büyük (>400 MB). Önce editcap ile böl.'); return; }
    if (f.size > 150 * 1048576) toast('Büyük dosya — biraz sürebilir');
    var r = new FileReader();
    r.onload = function () { analyze(r.result, f.name); };
    r.onerror = function () { S.err = 'Dosya okunamadı'; render(); };
    r.readAsArrayBuffer(f);
  }

  var incomingBusy = false;
  window.gmIncoming = function (name) {
    if (incomingBusy) return;
    incomingBusy = true;
    S.file = name || 'paylaşılan kayıt';
    fetch('/incoming?t=' + Date.now()).then(function (r) {
      if (!r.ok) throw new Error('Dosya alınamadı');
      return r.arrayBuffer();
    }).then(function (b) {
      if (A) A.clearIncoming();
      incomingBusy = false;
      analyze(b, name || 'paylaşılan kayıt');
    }).catch(function (e) { incomingBusy = false; S.err = e.message; render(); });
  };

  function tile(n, label, cls) { return '<div class="tile ' + (cls || '') + '"><b>' + fmtN(n) + '</b><span>' + label + '</span></div>'; }

  function renderMap() {
    var R = S.res;
    var h = '';
    if (!R) {
      h += '<div class="hero"><span class="tag">GRASSMARLIN 3.2.1 · ' + PORT_COUNT + ' parmak izi portu</span>' +
        '<h1><b>İskorpit</b> GrassMarlin</h1><p>ICS/SCADA ağlarını pasif olarak haritala: kayıt dosyasını aç, cihazları, rolleri ve endüstriyel protokolleri gör.</p></div>';
    }
    h += '<section class="panel"><div class="neo-title"><b>iskorpit</b>@<span>grassmarlin</span>:~$ harita</div>' +
      '<div class="actions">' +
      '<button class="btn" data-act="pick">' + svg('file') + 'PCAP / PCAPNG aç</button>' +
      '<button class="btn gold" data-act="demo">' + svg('spark') + 'Örnek ICS ağı</button></div>';
    if (S.loading) {
      h += '<div class="fileline">okunuyor: <b>' + esc(S.file) + '</b></div><div class="prog"><i id="pbar" style="width:' + Math.round(S.prog * 100) + '%"></i></div>' +
        '<div class="fileline" id="plbl">' + fmtN(S.pk) + ' paket</div>';
    } else if (S.err) {
      h += '<div class="legal" style="margin-top:10px">' + svg('warn') + '<div>' + esc(S.err) + '</div></div>';
    } else if (R) {
      var m = R.meta;
      h += '<div class="fileline"><b>' + esc(m.fileName) + '</b> · ' + esc(m.format) + ' · ' + fmtB(m.fileSize || 0) + '<br>' +
        fmtN(m.packets) + ' paket · ' + fmtB(m.bytes) + ' · ' + fmtDur(m.end - m.start) + ' · ' + fmtT(m.start) +
        (m.truncated ? '<br><span style="color:var(--y)">! Dosya sonu kesik — okunabilen kısım çözümlendi</span>' : '') + '</div>';
    } else {
      h += '<p class="hint">Wireshark/tcpdump/dumpcap kaydı (.pcap, .pcapng) seç ya da dosya yöneticisinde kayda uzun basıp <b>Paylaş → GrassMarlin</b> de. Hiçbir veri telefondan dışarı çıkmaz.</p>';
    }
    h += '</section>';

    if (!R) {
      if (!S.loading) h += '<section class="panel empty-map">Kaydın yok mu? <b>Örnek ICS ağı</b> ile Modbus, S7, DNP3, IEC 104, EtherNet/IP, BACnet ve OPC UA içeren sentetik bir ağı dene.<br><br>Kayıt almak için: <b>Komutlar → 05 PCAP yakalama</b></section>';
      view.innerHTML = h + LEGAL;
      return;
    }

    h += '<div class="tiles">' + tile(R.hosts.length, 'cihaz (IP)') + tile(R.icsCount, 'ICS cihazı', 'r') + tile(R.conns.length, 'bağlantı') +
      tile(R.icsProtoCount, 'ICS protokolü') + tile(Object.keys(R.groups).length, 'ağ (/24)') + tile(R.alerts.length, 'gözlem', 'y') + '</div>';
    var subs = [['graph', 'Grafik', ''], ['hosts', 'Cihazlar', R.hosts.length], ['conns', 'Bağlantılar', R.conns.length],
      ['protos', 'Protokoller', R.protos.length], ['phys', 'Fiziksel', R.macs.length], ['alerts', 'Gözlemler', R.alerts.length], ['reports', 'Raporlar', '']];
    h += '<div class="seg">' + subs.map(function (s) {
      return '<button data-sub="' + s[0] + '"' + (S.sub === s[0] ? ' class="on"' : '') + '>' + s[1] + (s[2] !== '' ? '<span class="n">' + s[2] + '</span>' : '') + '</button>';
    }).join('') + '</div>';
    h += '<div id="subview"></div>';
    view.innerHTML = h;
    renderSub();
  }

  function renderSub() {
    var box = $('#subview');
    if (!box || !S.res) return;
    if (graph && S.sub !== 'graph') { graph.destroy(); graph = null; }
    var f = { graph: subGraph, hosts: subHosts, conns: subConns, protos: subProtos, phys: subPhys, alerts: subAlerts, reports: subReports }[S.sub];
    f(box);
  }

  // ---- grafik
  function subGraph(box) {
    var R = S.res, C = window.GMGraph.ROLE_COLOR;
    box.innerHTML = '<section class="panel gwrap"><canvas id="gcan"></canvas>' +
      '<div class="gtools"><button class="btn sm ghost" data-act="gfit">' + svg('fit') + 'Sığdır</button></div>' +
      '<div class="legend"><span><i style="border-color:' + C['ics-dev'] + '"></i>Saha cihazı</span><span><i style="border-color:' + C['ics-ctl'] + '"></i>Kontrol/HMI</span>' +
      '<span><i style="border-color:' + C['ics-both'] + '"></i>Çok rollü</span><span><i style="border-color:' + C.it + '"></i>BT</span>' +
      '<span><i class="e" style="background:#00e5c3"></i>ICS bağlantısı</span><span><i class="e" style="background:#8fa3bb"></i>BT bağlantısı</span></div></section>' +
      '<div class="filters"><input id="gq" class="inp" placeholder="IP veya ad bul…" autocapitalize="off" autocomplete="off" spellcheck="false"><button class="btn sm" data-act="gfind">' + svg('search') + '</button></div>' +
      '<div id="gsel"></div>';
    graph = window.GMGraph.create($('#gcan'), R, {
      maxNodes: cfg.maxNodes,
      onSelect: function (hst) {
        S.sel = hst ? hst.ip : null;
        var d = $('#gsel');
        if (d) d.innerHTML = hst ? hostCard(hst, true) : '<p class="hint" style="padding:0 4px">Bir düğüme dokun: ayrıntıları burada görünür. Çift dokunuş: sığdır.</p>';
      }
    });
    if (graph.hidden > 0) toast('Grafikte en yoğun ' + cfg.maxNodes + ' cihaz gösteriliyor (+' + graph.hidden + ')');
    if (S.sel && !graph.focus(S.sel)) S.sel = null;
    if (!S.sel) $('#gsel').innerHTML = '<p class="hint" style="padding:0 4px">Bir düğüme dokun: ayrıntıları burada görünür. Tek parmak kaydır, iki parmak yakınlaştır, çift dokun sığdır.</p>';
    var q = $('#gq');
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); gFind(); } });
  }
  function gFind() {
    var q = lower(($('#gq') || {}).value || '').trim();
    if (!q || !graph) return;
    var hit = S.res.hosts.filter(function (h) { return lower(h.ip + ' ' + h.name).indexOf(q) !== -1; })[0];
    if (!hit || !graph.focus(hit.ip)) toast('Grafikte bulunamadı');
  }

  // ---- cihaz kartı
  function hostCard(h, inGraph) {
    var x = '<article class="panel host"><header><h3>' + esc(h.name || h.ip) + (h.name ? '<small>' + esc(h.ip) + '</small>' : '<small>' + esc(h.group) + '</small>') + '</h3>' +
      '<span class="role ' + h.role + '">' + ROLE[h.role] + '</span></header>';
    x += '<div class="cmd-d" style="margin:4px 0 0">' + esc(ROLE_LONG[h.role]) + '</div>';
    var pills = '';
    h.srvList.forEach(function (p) { pills += '<span class="pill' + (window.GMPcap.isIcsLabel(p) ? ' ics' : '') + '">⇠ ' + esc(p) + '</span>'; });
    h.cliList.forEach(function (p) { pills += '<span class="pill' + (window.GMPcap.isIcsLabel(p) ? ' ics' : '') + '">⇢ ' + esc(p) + '</span>'; });
    if (pills) x += '<div class="pills">' + pills + '</div>';
    x += '<div class="kv">';
    x += '<span class="k">Ağ</span><span class="v">' + esc(h.group) + '</span>';
    if (h.macList.length) x += '<span class="k">MAC</span><span class="v">' + esc(h.macList.slice(0, 4).join(', ')) + (h.behindGateway ? ' <span style="color:var(--y)">(yönlendirici MAC\'i olabilir)</span>' : '') + '</span>';
    if (h.os) x += '<span class="k">TTL</span><span class="v">' + h.ttl + ' · ' + esc(h.os) + '</span>';
    x += '<span class="k">Trafik</span><span class="v">↑' + fmtN(h.pkOut) + ' pk ' + fmtB(h.byOut) + ' · ↓' + fmtN(h.pkIn) + ' pk ' + fmtB(h.byIn) + '</span>';
    x += '<span class="k">Komşu</span><span class="v">' + h.peerCount + ' cihaz</span>';
    x += '<span class="k">Görülme</span><span class="v">' + fmtT(h.first) + ' → ' + fmtT(h.last).slice(11) + '</span>';
    Object.keys(h.info).forEach(function (k) {
      x += '<span class="k">' + esc(k) + '</span><span class="v">' + esc(h.info[k].join(' · ')) + '</span>';
    });
    x += '</div>';
    var gm = gmFor(h);
    if (gm) x += '<div class="cmd-d" style="margin-top:6px">GrassMarlin parmak izi: ' + esc(gm) + '</div>';
    x += '<div class="card-b">' + (inGraph ? '' : '<button class="btn sm" data-act="ingraph" data-ip="' + esc(h.ip) + '">' + svg('map') + 'Grafikte</button>') +
      '<button class="btn sm ghost" data-act="hconns" data-ip="' + esc(h.ip) + '">' + svg('list') + 'Bağlantıları</button>' +
      '<button class="btn sm ghost" data-act="copytxt" data-t="' + esc(h.ip) + '">' + svg('copy') + 'IP</button></div>';
    return x + '</article>';
  }
  function gmFor(h) {
    var out = [];
    S.res.conns.forEach(function (c) {
      if (c.server === h.ip && c.gm && c.gm[1] && out.length < 3) {
        var t = c.port + ' → ' + c.gm[1] + (c.gm[2] ? ' (' + c.gm[2] + ')' : '');
        if (out.indexOf(t) === -1) out.push(t);
      }
    });
    return out.join(' · ');
  }

  // ---- cihazlar
  function subHosts(box) {
    var f = [['all', 'Tümü'], ['ics', 'ICS'], ['ics-dev', 'Saha'], ['ics-ctl', 'Kontrol'], ['it', 'BT']];
    box.innerHTML = '<div class="filters"><input id="hq" class="inp" placeholder="IP, ad, protokol, MAC…" value="' + esc(S.hostQ) + '" autocapitalize="off" autocomplete="off" spellcheck="false"></div>' +
      '<div class="chips" style="padding:0 0 10px">' + f.map(function (x) { return '<button class="chip' + (S.hostF === x[0] ? ' on' : '') + '" data-hf="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<div id="hlist"></div>';
    var q = $('#hq');
    q.addEventListener('input', function () { S.hostQ = q.value; hostList(); });
    hostList();
  }
  function hostList() {
    var q = lower(S.hostQ.trim()), F = S.hostF;
    var L = S.res.hosts.filter(function (h) {
      if (F === 'ics' && h.role === 'it') return false;
      if (F !== 'all' && F !== 'ics' && h.role !== F && !(F === 'ics-dev' && h.role === 'ics-both')) return false;
      if (!q) return true;
      var hay = lower([h.ip, h.name, h.group, h.macList.join(' '), h.srvList.join(' '), h.cliList.join(' '),
        Object.keys(h.info).map(function (k) { return k + ' ' + h.info[k].join(' '); }).join(' ')].join(' '));
      return hay.indexOf(q) !== -1;
    });
    var ord = { 'ics-dev': 0, 'ics-both': 1, 'ics-ctl': 2, it: 3 };
    L.sort(function (a, b) { return (ord[a.role] - ord[b.role]) || (b.bytes - a.bytes); });
    var shown = L.slice(0, 150);
    $('#hlist').innerHTML = (shown.map(function (h) { return hostCard(h, false); }).join('') ||
      '<div class="empty">// eşleşen cihaz yok</div>') + (L.length > shown.length ? '<div class="more">+' + (L.length - shown.length) + ' cihaz daha — aramayı daralt</div>' : '');
  }

  // ---- bağlantılar
  function connRow(c) {
    var nm = function (ip) { var h = S.res.hosts.filter(function (x) { return x.ip === ip; })[0]; return h && h.name ? ip + ' (' + h.name + ')' : ip; };
    var ops = c.opList.slice(0, 8).map(function (o) { return '<span>' + esc(o[0]) + ' ×' + o[1] + '</span>'; }).join('');
    return '<div class="conn"><div class="ln">' + esc(nm(c.client)) + '<span class="ar">→</span>' + esc(nm(c.server)) + '</div>' +
      '<div class="meta"><b style="color:' + (c.ics ? 'var(--g)' : '#8fb8ff') + '">' + esc(c.detail || c.label) + '</b> · ' + c.l4 + (c.port ? '/' + c.port : '') +
      ' · ' + fmtN(c.packets) + ' pk · ' + fmtB(c.bytes) + ' · ↑' + c.pkC + ' ↓' + c.pkS + (c.group ? ' · yayın/çoklu yayın' : '') + '</div>' +
      (ops ? '<div class="ops">' + ops + '</div>' : '') + '</div>';
  }
  function subConns(box) {
    var filterIp = S.connIp || '';
    var L = S.res.conns.filter(function (c) {
      if (S.connIcs && !c.ics) return false;
      if (filterIp && c.client !== filterIp && c.server !== filterIp) return false;
      return true;
    });
    var shown = L.slice(0, 200);
    box.innerHTML = '<div class="chips" style="padding:0 0 10px"><button class="chip' + (!S.connIcs ? ' on' : '') + '" data-ci="0">Tümü</button>' +
      '<button class="chip' + (S.connIcs ? ' on' : '') + '" data-ci="1">Yalnız ICS</button>' +
      (filterIp ? '<button class="chip on" data-act="clrip">' + esc(filterIp) + ' ✕</button>' : '') + '</div>' +
      '<section class="panel">' + (shown.map(connRow).join('') || '<div class="empty">// bağlantı yok</div>') +
      (L.length > shown.length ? '<div class="more">+' + (L.length - shown.length) + ' bağlantı daha (Raporlar → CSV)</div>' : '') + '</section>';
  }

  // ---- protokoller
  function subProtos(box) {
    var P = S.res.protos, max = P.length ? P[0].packets : 1;
    box.innerHTML = '<section class="panel"><h2>// protokol dağılımı (paket)</h2>' + P.map(function (p) {
      return '<div class="prow"><div class="t"><span style="color:' + (p.ics ? 'var(--g)' : 'var(--tx)') + '">' + esc(p.name) + (p.ics ? ' ⚙' : '') + '</span>' +
        '<span>' + fmtN(p.packets) + ' pk · ' + fmtB(p.bytes) + (p.pairCount ? ' · ' + p.pairCount + ' çift' : '') + '</span></div>' +
        '<div class="bar"><i class="' + (p.ics ? 'ics' : '') + '" style="width:' + Math.max(1, p.packets / max * 100).toFixed(1) + '%"></i></div></div>';
    }).join('') + '<p class="hint">⚙ = endüstriyel protokol. Port tabanlı adlar GrassMarlin parmak izi tablosundan gelir; Modbus, S7, DNP3, IEC 104, EtherNet/IP, BACnet ve OPC UA ayrıca içerik düzeyinde çözülür.</p></section>';
  }

  // ---- fiziksel (MAC)
  function subPhys(box) {
    var M = S.res.macs.slice(0, 200);
    box.innerHTML = '<p class="hint" style="padding:0 4px 8px">GrassMarlin\'in fiziksel grafiği anahtar/yönlendirici yapılandırmasından çizilir; burada kayıttan çıkan katman-2 bilgisi var: MAC adresleri, VLAN\'lar, LLDP/CDP komşuları, PROFINET istasyon adları ve GOOSE yayıncıları.</p>' +
      M.map(function (m) {
        var types = Object.keys(m.types).map(function (t) { return '<span class="pill' + (/PROFINET|GOOSE|EtherCAT|SV|MRP|POWERLINK/.test(t) ? ' ics' : '') + '">' + esc(t) + ' ×' + m.types[t] + '</span>'; }).join('');
        var kv = Object.keys(m.info).map(function (k) { return '<span class="k">' + esc(k) + '</span><span class="v">' + esc(m.info[k]) + '</span>'; }).join('');
        return '<article class="panel host"><header><h3>' + esc(m.mac) + '<small>' + (m.ipList.length ? esc(m.ipList.slice(0, 6).join(', ')) + (m.ipList.length > 6 ? ' +' + (m.ipList.length - 6) : '') : 'IP yok (katman-2)') + '</small></h3>' +
          (m.gateway ? '<span class="role ics-ctl">yönlendirici?</span>' : (m.info['LLDP sistem adı'] || m.info['CDP cihaz'] ? '<span class="role it">anahtar</span>' : '')) + '</header>' +
          '<div class="pills">' + types + '</div><div class="kv"><span class="k">Çerçeve</span><span class="v">' + fmtN(m.frames) + ' · ' + fmtB(m.bytes) + '</span>' +
          (m.vlanList.length ? '<span class="k">VLAN</span><span class="v">' + m.vlanList.join(', ') + '</span>' : '') + kv + '</div>' +
          (m.gateway ? '<div class="cmd-d" style="margin-top:6px">Bu MAC çok sayıda IP için görüldü: büyük olasılıkla yönlendirici/katman-3 anahtar; arkasındaki cihazların gerçek MAC\'leri bu kayıtta yok.</div>' : '') +
          '</article>';
      }).join('');
  }

  // ---- gözlemler
  function subAlerts(box) {
    var L = S.res.alerts;
    box.innerHTML = '<section class="panel"><h2>// dikkat çeken işlemler</h2>' +
      '<p class="hint" style="margin:0 0 8px">Bunlar saldırı tespiti değil, gözlemdir: yazma, komut, program indirme, yeniden başlatma gibi süreci etkileyebilecek işlemler. Beklenen (yetkili) trafik olup olmadığını sen değerlendir.</p>' +
      (L.length ? L.map(function (a) {
        return '<div class="alert"><span class="lv ' + a.level + '">' + (a.level === 'uyari' ? 'uyarı' : a.level) + '</span><div class="tx"><b>' + esc(a.proto) + '</b> · ' + esc(a.text) +
          '<small>' + esc(a.src) + ' → ' + esc(a.dst) + ' · ' + a.count + ' kez · ' + fmtT(a.first) + '</small></div></div>';
      }).join('') : '<div class="empty">// süreci etkileyen işlem gözlenmedi</div>') + '</section>';
  }

  // ---- raporlar (GrassMarlin: Logical Nodes, Logical Connections, Inter-Group Connections)
  function csv(rows) {
    return '﻿' + rows.map(function (r) {
      return r.map(function (v) { v = String(v === undefined || v === null ? '' : v); return /[",;\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',');
    }).join('\n');
  }
  function repNodes() {
    var rows = [['IP', 'Ad', 'Rol', 'Ağ', 'MAC', 'TTL', 'İşletim sistemi tahmini', 'Sunduğu', 'Kullandığı', 'Gönderilen paket', 'Alınan paket', 'Bayt', 'İlk', 'Son', 'Bilgi']];
    S.res.hosts.forEach(function (h) {
      rows.push([h.ip, h.name, ROLE[h.role], h.group, h.macList.join(' '), h.ttl, h.os, h.srvList.join(' | '), h.cliList.join(' | '),
        h.pkOut, h.pkIn, h.bytes, fmtT(h.first), fmtT(h.last), Object.keys(h.info).map(function (k) { return k + ': ' + h.info[k].join(' / '); }).join(' ; ')]);
    });
    return rows;
  }
  function repConns() {
    var rows = [['İstemci', 'Sunucu', 'L4', 'Port', 'Protokol', 'ICS', 'Paket', 'Bayt', 'İstemciden', 'Sunucudan', 'İlk', 'Son', 'İşlemler']];
    S.res.conns.forEach(function (c) {
      rows.push([c.client, c.server, c.l4, c.port, c.detail || c.label, c.ics ? 'evet' : '', c.packets, c.bytes, c.pkC, c.pkS, fmtT(c.first), fmtT(c.last),
        c.opList.map(function (o) { return o[0] + ' x' + o[1]; }).join(' | ')]);
    });
    return rows;
  }
  function repInter() {
    var rows = [['Kaynak ağ', 'Hedef ağ', 'Bağlantı', 'Paket', 'Bayt', 'Protokoller']];
    S.res.inter.forEach(function (x) { rows.push([x.from, x.to, x.conns, x.packets, x.bytes, x.protoList.join(' | ')]); });
    return rows;
  }
  function summaryText() {
    var R = S.res, m = R.meta, t = [];
    t.push('İskorpit GrassMarlin — pasif ağ haritası özeti');
    t.push('Dosya: ' + m.fileName + ' (' + m.format + ', ' + fmtN(m.packets) + ' paket, ' + fmtDur(m.end - m.start) + ', ' + fmtT(m.start) + ')');
    t.push('Cihaz: ' + R.hosts.length + ' · ICS cihazı: ' + R.icsCount + ' · Bağlantı: ' + R.conns.length + ' · Ağ: ' + Object.keys(R.groups).join(', '));
    t.push('');
    t.push('ICS cihazları:');
    R.hosts.filter(function (h) { return h.role !== 'it'; }).forEach(function (h) {
      t.push('  ' + h.ip + (h.name ? ' (' + h.name + ')' : '') + ' — ' + ROLE[h.role] + ' — ' + h.icsProtos.join(', '));
    });
    t.push('');
    t.push('Protokoller: ' + R.protos.slice(0, 15).map(function (p) { return p.name + ' ' + p.packets; }).join(', '));
    if (R.inter.length) {
      t.push('');
      t.push('Ağlar arası bağlantılar:');
      R.inter.forEach(function (x) { t.push('  ' + x.from + ' → ' + x.to + ': ' + x.protoList.join(', ')); });
    }
    if (R.alerts.length) {
      t.push('');
      t.push('Gözlemler:');
      R.alerts.forEach(function (a) { t.push('  [' + a.level + '] ' + a.proto + ': ' + a.text + ' (' + a.src + ' → ' + a.dst + ', ' + a.count + ' kez)'); });
    }
    return t.join('\n');
  }
  function preview(rows, n) {
    return '<div class="tscroll"><table class="tbl nw"><tr>' + rows[0].slice(0, 6).map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr>' +
      rows.slice(1, n + 1).map(function (r) { return '<tr>' + r.slice(0, 6).map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div>' +
      (rows.length - 1 > n ? '<div class="more">önizleme: ' + n + ' / ' + (rows.length - 1) + ' satır</div>' : '');
  }
  function subReports(box) {
    var base = (S.res.meta.fileName || 'kayit').replace(/\.[^.]+$/, '');
    var blk = function (id, title, desc, rows) {
      return '<section class="panel"><h2>// ' + title + '</h2><p class="hint" style="margin:0 0 8px">' + desc + '</p>' + preview(rows, 8) +
        '<div class="card-b"><button class="btn sm ghost" data-act="rshare" data-r="' + id + '">' + svg('share') + 'Paylaş</button>' +
        '<button class="btn sm" data-act="rsave" data-r="' + id + '" data-n="' + esc(base + '_' + id + '.csv') + '">' + svg('save') + 'CSV kaydet</button></div></section>';
    };
    box.innerHTML = blk('nodes', 'Mantıksal düğümler', 'GrassMarlin "Logical Nodes" raporu: her IP, rolü, protokolleri ve kimlik bilgileri.', repNodes()) +
      blk('conns', 'Mantıksal bağlantılar', 'GrassMarlin "Logical Connections": istemci → sunucu, port, protokol ve görülen işlemler.', repConns()) +
      blk('inter', 'Gruplar arası bağlantılar', 'GrassMarlin "Inter-Group Connections": /24 ağlar arasında geçen trafik (BT ↔ OT geçişlerini burada ara).', repInter()) +
      '<section class="panel"><h2>// özet ve tam veri</h2><div class="actions">' +
      '<button class="btn sm ghost" data-act="sumshare">' + svg('share') + 'Özet metni paylaş</button>' +
      '<button class="btn sm" data-act="jsonsave" data-n="' + esc(base + '_grassmarlin.json') + '">' + svg('save') + 'JSON kaydet</button></div></section>';
  }
  function reportRows(id) { return id === 'nodes' ? repNodes() : id === 'conns' ? repConns() : repInter(); }
  function jsonExport() {
    var R = S.res;
    return JSON.stringify({
      generator: 'İskorpit GrassMarlin 1.0 (GRASSMARLIN 3.2 parmak izi portları)', meta: R.meta,
      hosts: R.hosts.map(function (h) {
        return { ip: h.ip, name: h.name, role: h.role, group: h.group, macs: h.macList, ttl: h.ttl, os: h.os, serves: h.srvList, uses: h.cliList, packetsOut: h.pkOut, packetsIn: h.pkIn, bytes: h.bytes, first: h.first, last: h.last, info: h.info };
      }),
      connections: R.conns.map(function (c) {
        return { client: c.client, server: c.server, l4: c.l4, port: c.port, protocol: c.detail || c.label, ics: c.ics, packets: c.packets, bytes: c.bytes, first: c.first, last: c.last, operations: c.ops };
      }),
      interGroup: R.inter, protocols: R.protos,
      macs: R.macs.map(function (m) { return { mac: m.mac, ips: m.ipList, frames: m.frames, types: m.types, vlans: m.vlanList, info: m.info, likelyRouter: m.gateway }; }),
      observations: R.alerts
    }, null, 1);
  }

  // ================================================================== KOMUTLAR
  function textOf(i) {
    var el = view.querySelector('code[data-i="' + i + '"]');
    return el ? el.textContent.trim() : (reg[i] ? reg[i].cmd : '');
  }
  function cmdBlock(desc, cmd, env, manual) {
    var i = reg.push({ cmd: cmd, env: env }) - 1;
    var act;
    if (env === 'termux' || env === 'root') {
      act = manual
        ? '<button class="btn sm" data-act="copyopen" data-i="' + i + '">' + svg('term') + "Kopyala + Termux'u aç</button>"
        : '<button class="btn sm" data-act="run" data-i="' + i + '">' + svg('play') + 'Termux</button>';
    } else {
      act = '<button class="btn sm" data-act="send" data-i="' + i + '">' + svg('share') + 'Bilgisayara gönder</button>';
    }
    return '<div class="cmd' + (env === 'win' ? ' win' : '') + '">' + (desc ? '<div class="cmd-d">' + esc(desc) + '</div>' : '') +
      '<code contenteditable="true" spellcheck="false" autocapitalize="off" data-i="' + i + '">' + esc(cmd) + '</code>' +
      '<div class="cmd-b"><button class="btn sm ghost" data-act="copy" data-i="' + i + '">' + svg('copy') + 'Kopyala</button>' + act + '</div>' +
      (manual ? '<div class="manual">! İlk seferde izin olmadığı için bu satır Termux\'a elle yapıştırılmalı.</div>' : '') + '</div>';
  }
  function varsPanel() {
    return '<section class="panel"><label class="lbl">Komut değişkenleri</label><div class="vars">' +
      '<div><input id="v-IFACE" class="inp" value="' + esc(V.IFACE) + '" placeholder="arayüz (eth0)" autocapitalize="off" spellcheck="false"></div>' +
      '<div><input id="v-DIR" class="inp" value="' + esc(V.DIR) + '" placeholder="klasör" autocapitalize="off" spellcheck="false"></div>' +
      '<div class="full"><input id="v-PCAP" class="inp" value="' + esc(V.PCAP) + '" placeholder="kayıt dosyası adı" autocapitalize="off" spellcheck="false"></div></div>' +
      '<p class="hint"><span class="mono">{IFACE}</span> dinlenen arayüz · <span class="mono">{PCAP}</span> kayıt dosyası · <span class="mono">{DIR}</span> klasör. Komutlara dokunup düzenleyebilirsin.</p></section>';
  }
  function bindVars(after) {
    ['IFACE', 'PCAP', 'DIR'].forEach(function (k) {
      var el = $('#v-' + k);
      if (!el) return;
      var t;
      el.addEventListener('input', function () {
        V[k] = el.value.trim(); store.set('v.' + k, V[k]);
        clearTimeout(t); t = setTimeout(after, 300);
      });
    });
  }
  function catCard(c) {
    var h = '<article class="panel tool"><header><h3>' + esc(c.name) + '</h3><span class="badge ' + c.env + '">' + ENV[c.env] + '</span></header>';
    if (c.intro) h += '<p class="intro">' + esc(c.intro) + '</p>';
    c.items.forEach(function (it) { h += cmdBlock(it[0], fill(it[1]), c.env, it[2] === 'manual'); });
    return h + '</article>';
  }
  function renderCmds() {
    reg = [];
    if (S.cat) {
      var c = CMDS.filter(function (x) { return x.id === S.cat; })[0];
      if (!c) { S.cat = null; return renderCmds(); }
      view.innerHTML = '<div class="cat-head"><b>' + c.no + '</b><div><h1>' + esc(c.name) + '</h1><small>' + esc(c.en) + '</small></div></div>' +
        varsPanel() + '<div id="catbox">' + catCard(c) + '</div>' + LEGAL;
      bindVars(function () { reg = []; $('#catbox').innerHTML = catCard(c); });
      return;
    }
    view.innerHTML = varsPanel() +
      '<div class="search">' + svg('search') + '<input id="q" class="inp" placeholder="Komut ara: kurulum, modbus, tshark…" value="' + esc(S.q) + '" autocapitalize="off" autocomplete="off" spellcheck="false"></div>' +
      '<div id="results"></div>' + LEGAL;
    var q = $('#q');
    q.addEventListener('input', function () { S.q = q.value; cmdResults(); });
    bindVars(function () { if (S.q) cmdResults(); });
    cmdResults();
  }
  function cmdResults() {
    reg = [];
    var box = $('#results');
    if (!box) return;
    var q = lower(S.q.trim());
    if (!q) {
      box.innerHTML = '<div class="cats">' + CMDS.map(function (c) {
        return '<button class="cat" data-cat="' + c.id + '"><b>' + c.no + '</b><span>' + esc(c.name) + '<small>' + esc(c.en) + ' · ' + c.items.length + ' komut · ' + ENV[c.env] + '</small></span>' + svg('chev') + '</button>';
      }).join('') + '</div>';
      return;
    }
    var h = '';
    CMDS.forEach(function (c) {
      c.items.forEach(function (it) {
        if (lower(c.name + ' ' + it[0] + ' ' + it[1]).indexOf(q) !== -1) {
          h += '<article class="panel tool"><header><h3>' + esc(c.no + ' · ' + c.name) + '</h3><span class="badge ' + c.env + '">' + ENV[c.env] + '</span></header>' +
            cmdBlock(it[0], fill(it[1]), c.env, it[2] === 'manual') + '</article>';
        }
      });
    });
    box.innerHTML = h || '<div class="empty">// sonuç yok: "' + esc(S.q) + '"</div>';
  }

  // ================================================================== TERMİNAL
  var seg = [], segLen = 0, running = null;
  var hist = store.get('hist', []);
  var HELP = 'GrassMarlin yerel terminali\n' +
    '- Komutlar telefonun kendi kabuğunda (Android sh) uygulama izinleriyle çalışır.\n' +
    '- tshark/termshark için "Termux\'ta çalıştır" düğmesini kullan (Komutlar → 08).\n' +
    '- GrassMarlin masaüstü uygulamasının kurulum komutları: Komutlar → 01.\n' +
    '- clear: ekranı temizle · help: bu yardım\n';

  function segHtml() { return seg.map(function (s) { return s.c ? '<span class="' + s.c + '">' + esc(s.t) + '</span>' : esc(s.t); }).join(''); }
  function tw(t, c) {
    seg.push({ t: t, c: c || '' });
    segLen += t.length;
    var trimmed = false;
    while (segLen > 150000 && seg.length > 1) { segLen -= seg.shift().t.length; trimmed = true; }
    var o = $('#out');
    if (!o) return;
    if (trimmed) o.innerHTML = segHtml();
    else if (c) { var sp = document.createElement('span'); sp.className = c; sp.textContent = t; o.appendChild(sp); }
    else o.appendChild(document.createTextNode(t));
    o.scrollTop = o.scrollHeight;
  }
  function clearTerm() { seg = []; segLen = 0; var o = $('#out'); if (o) o.innerHTML = ''; }
  function setRunUI(on) { var r = $('#runBtn'), s = $('#stopBtn'); if (r) r.disabled = on; if (s) s.disabled = !on; }
  function histChips() {
    var b = $('#hist');
    if (!b) return;
    b.innerHTML = hist.length
      ? hist.map(function (x) { return '<button class="chip h" data-q="' + esc(x) + '">' + esc(x.length > 28 ? x.slice(0, 27) + '…' : x) + '</button>'; }).join('')
      : '<span class="hint" style="margin:0">Geçmiş boş</span>';
  }
  function termRun(cmd) {
    cmd = (cmd || '').trim();
    if (!cmd) return;
    if (running) { toast('Önce çalışan komutu durdur'); return; }
    hist = [cmd].concat(hist.filter(function (h) { return h !== cmd; })).slice(0, 12);
    store.set('hist', hist);
    histChips();
    if (cmd === 'clear') { clearTerm(); return; }
    tw('iskorpit@grassmarlin:~$ ', 'p'); tw(cmd + '\n', 'c');
    if (cmd === 'help' || cmd === 'yardim' || cmd === 'yardım') { tw(HELP, 'e'); return; }
    var id = 'r' + Date.now();
    running = id;
    setRunUI(true);
    if (A) A.exec(id, cmd);
    else setTimeout(function () { window.gmOut(id, '(tarayıcı önizlemesi — komutlar telefonda çalışır)\n'); window.gmDone(id, 0); }, 300);
  }
  window.gmOut = function (id, text) { if (id === running) tw(text); };
  window.gmDone = function (id, code) {
    if (id !== running) return;
    running = null;
    if (code !== 0) tw('[çıkış kodu ' + code + ']\n', 'e');
    setRunUI(false);
  };
  function renderTerm() {
    reg = [];
    view.innerHTML = '<section class="panel term">' +
      '<div class="term-head"><i class="d" style="background:#ff5f57"></i><i class="d" style="background:#febc2e"></i><i class="d" style="background:#28c840"></i><b>iskorpit@grassmarlin — yerel kabuk</b></div>' +
      '<pre id="out"></pre>' +
      '<div class="term-in"><span class="ps">$</span><input id="cmd" placeholder="komut yaz… (help)" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="go">' +
      '<button id="runBtn" class="btn sm">' + svg('play') + '</button></div>' +
      '<div class="chips">' + (window.GM_QUICK || []).map(function (x) { return '<button class="chip" data-q="' + esc(x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>' +
      '<div class="chips" id="hist" style="padding-top:0"></div>' +
      '<div class="term-actions">' +
      '<button id="stopBtn" class="btn sm red" disabled>' + svg('stop') + 'Durdur</button>' +
      '<button id="clrBtn" class="btn sm ghost">' + svg('trash') + 'Temizle</button>' +
      '<button id="shrBtn" class="btn sm ghost">' + svg('share') + 'Paylaş</button>' +
      '<button id="txBtn" class="btn sm">' + svg('term') + "Termux'ta çalıştır</button>" +
      '</div></section>' +
      '<p class="hint" style="padding:0 4px">Bu terminal telefonun kendi kabuğudur. tshark, tcpdump, termshark için <b>Termux</b> gerekir; GrassMarlin\'in kendisi Kali/Ubuntu/Windows bilgisayarda çalışır.</p>';
    var o = $('#out');
    if (!seg.length) tw('GrassMarlin terminali hazır. "help" yaz.\n', 'e');
    else { o.innerHTML = segHtml(); o.scrollTop = o.scrollHeight; }
    histChips();
    setRunUI(!!running);
    var inp = $('#cmd');
    var go = function () { var v = inp.value; inp.value = ''; termRun(v); };
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    $('#runBtn').addEventListener('click', go);
    $('#stopBtn').addEventListener('click', function () { if (A) A.kill(); tw('^C\n', 'e'); });
    $('#clrBtn').addEventListener('click', clearTerm);
    $('#shrBtn').addEventListener('click', function () { share(seg.map(function (s) { return s.t; }).join('')); });
    $('#txBtn').addEventListener('click', function () {
      var v = inp.value.trim() || hist[0];
      if (!v) { toast('Önce bir komut yaz'); return; }
      runTermux(v, 'termux');
    });
  }

  // ================================================================== REHBER
  var portQ = '';
  function renderGuide() {
    reg = [];
    var h = '<section class="panel guide"><h2>// GrassMarlin nedir?</h2>' +
      '<p>ABD Ulusal Güvenlik Ajansı (NSA) tarafından geliştirilen açık kaynaklı bir araç. Endüstriyel kontrol sistemleri (ICS) ve SCADA ağlarındaki cihazları <b>pasif</b> olarak keşfeder, sınıflandırır ve ağ topolojisini görsel olarak çizer. Kendisi bir analiz aracı değil; yöneticinin veya denetçinin hızlı karar vermesi için büyük veriyi düzenler.</p>' +
      '<div class="kv"><span class="k">Son sürüm</span><span class="v">3.2.1 (2017)</span>' +
      '<span class="k">Durum</span><span class="v">Depo 14 Nisan 2023\'te arşivlendi (salt okunur)</span>' +
      '<span class="k">Lisans</span><span class="v">LGPL-3.0</span>' +
      '<span class="k">Dil</span><span class="v">Java 8 + JavaFX (masaüstü)</span>' +
      '<span class="k">Platform</span><span class="v">Windows 7/8/10 64-bit, Kali 2.0, Ubuntu 14.04/15.10, Debian 8, CentOS 6/7, Fedora 23</span>' +
      '<span class="k">Girdi</span><span class="v">PCAP/PCAPNG, Bro2Conn (+JSON), Cisco yapılandırması, canlı pasif dinleme</span></div></section>';
    h += '<section class="panel guide"><h2>// özellikler</h2><ul>' +
      '<li><b>Mantıksal grafik:</b> IP düğümleri, ağ grupları, bağlantılar; izleme (watch) pencereleri ve filtreli görünümler.</li>' +
      '<li><b>Fiziksel grafik:</b> Cisco anahtar/yönlendirici yapılandırmalarından portlar, NIC\'ler, cihazlar.</li>' +
      '<li><b>Sniffles:</b> ağ (mesh) görünümü.</li>' +
      '<li><b>Parmak izi yöneticisi:</b> port, protokol ve yük (payload) kurallarıyla cihaz rolü tahmini (PLC, RTU, HMI, MASTER/SLAVE…).</li>' +
      '<li><b>Raporlar:</b> Mantıksal düğümler, mantıksal bağlantılar, gruplar arası bağlantılar.</li>' +
      '<li><b>Eklentiler:</b> yeni içe aktarma türleri; <span class="mono">-noplugins</span> ile kapatılır.</li>' +
      '<li><b>Oturum:</b> .gm3 dosyası (XML belgeleri içeren ZIP).</li></ul></section>';
    h += '<section class="panel guide"><h2>// bu uygulama ne yapar?</h2>' +
      '<p>GrassMarlin bir JavaFX masaüstü programı olduğu için Android\'de doğrudan çalışmaz. Bu uygulama onun yol arkadaşıdır:</p><ul>' +
      '<li><b>Harita:</b> telefondaki PCAP/PCAPNG kaydını GrassMarlin\'in mantığıyla pasif çözümler — cihazlar, roller, ICS protokolleri, mantıksal grafik, fiziksel (MAC/LLDP/PROFINET) bilgi ve GrassMarlin\'deki üç rapor (CSV).</li>' +
      '<li><b>Komutlar:</b> Kali/Ubuntu/Windows kurulumu, çalıştırma, pasif kayıt alma, tshark ile ICS analizi, Termux, doğrulama ve sorun giderme — ' + CMD_COUNT + ' hazır komut.</li>' +
      '<li><b>Terminal:</b> telefonun kabuğu + Termux köprüsü.</li></ul>' +
      '<div class="links">' +
      '<button class="btn sm ghost" data-act="link" data-url="https://github.com/nsacyber/GRASSMARLIN">' + svg('link') + 'GitHub deposu</button>' +
      '<button class="btn sm ghost" data-act="link" data-url="https://github.com/nsacyber/GRASSMARLIN/releases/tag/v3.2.1">' + svg('link') + 'Sürüm 3.2.1 dosyaları</button>' +
      '<button class="btn sm ghost" data-act="link" data-url="https://github.com/nsacyber/GRASSMARLIN/blob/master/GRASSMARLIN%20User%20Guide.pdf">' + svg('link') + 'Kullanım kılavuzu (PDF)</button>' +
      '</div></section>';
    h += '<section class="panel"><h2>// ICS port tablosu (GrassMarlin parmak izleri)</h2>' +
      '<div class="filters"><input id="pq" class="inp" placeholder="port veya ad: 502, siemens, dnp3…" value="' + esc(portQ) + '" autocapitalize="off" spellcheck="false"></div>' +
      '<div id="ptab"></div></section>' + LEGAL;
    view.innerHTML = h;
    var pq = $('#pq');
    pq.addEventListener('input', function () { portQ = pq.value; portTable(); });
    portTable();
  }
  function portTable() {
    var P = window.GM_PORTS || {}, q = lower(portQ.trim()), rows = [];
    Object.keys(P).forEach(function (p) {
      var x = P[p], nm = (window.GMPcap.ICS_NAMES[p] ? window.GMPcap.ICS_NAMES[p] + ' · ' : '') + x[0];
      if (q && lower(p + ' ' + nm + ' ' + x[1] + ' ' + x[2]).indexOf(q) === -1) return;
      rows.push('<tr><td style="color:' + (x[3] ? 'var(--g)' : 'var(--mut)') + '">' + p + '</td><td>' + esc(nm) + '</td><td>' + esc(x[1]) + (x[2] ? '<br><span style="color:var(--mut)">' + esc(x[2]) + '</span>' : '') + '</td></tr>');
    });
    $('#ptab').innerHTML = '<div class="tscroll"><table class="tbl"><tr><th>Port</th><th>Parmak izi</th><th>Kategori / rol</th></tr>' + rows.join('') + '</table></div>' +
      '<div class="more">' + rows.length + ' port · yeşil = ICS · kaynak: GM3/data/fingerprint (119 dosya)</div>';
  }

  // ================================================================== AYARLAR
  function renderSettings() {
    reg = [];
    var d = devInfo();
    var h = '<section class="panel"><h2>// Arka plan</h2>' +
      '<div class="set"><label>Karartma<small>Fotoğrafın üstündeki koyuluk</small></label><input type="range" id="s-dim" min="0" max="0.9" step="0.05" value="' + cfg.dim + '"><output id="o-dim"></output></div>' +
      '<div class="set"><label>Bulanıklık<small>Yazılar daha rahat okunur</small></label><input type="range" id="s-blur" min="0" max="12" step="1" value="' + cfg.blur + '"><output id="o-blur"></output></div>' +
      '</section><section class="panel"><h2>// Görünüm</h2>' +
      '<div class="set"><label>Yazı boyutu</label><input type="range" id="s-font" min="12" max="18" step="1" value="' + cfg.font + '"><output id="o-font"></output></div>' +
      '<div class="set"><label>Grafikte en çok düğüm<small>Kalabalık kayıtlarda hız için</small></label><input type="range" id="s-maxNodes" min="40" max="400" step="20" value="' + cfg.maxNodes + '"><output id="o-maxNodes"></output></div>' +
      '<div class="set"><label>Açılış animasyonu<small>GrassMarlin başlangıç günlüğü</small></label><span class="sw"><input type="checkbox" id="s-boot"' + (cfg.boot ? ' checked' : '') + '><span></span></span></div>' +
      '<div class="set"><label>Ayarları sıfırla</label><button id="s-reset" class="btn sm ghost">Sıfırla</button></div>' +
      '</section><section class="panel"><h2>// Cihaz</h2><div class="neo">' +
      '<span class="k">Cihaz</span><span class="v">' + esc(d.model || '?') + '</span>' +
      '<span class="k">Android</span><span class="v">' + esc(d.android || '?') + ' · ' + esc(d.abi || '?') + '</span>' +
      '<span class="k">Termux</span><span class="v">' + (d.termux ? '<span style="color:var(--g)">yüklü ✓</span>' : '<span style="color:var(--y)">yüklü değil</span>') + '</span></div>' +
      '<div class="card-b"><button class="btn sm" data-act="termux">' + svg('term') + "Termux'u aç</button></div></section>" +
      '<section class="panel about"><h2>// Hakkında</h2>' +
      '<p><b>İskorpit GrassMarlin 1.0</b> — NSA GRASSMARLIN 3.2.1 için Android yol arkadaşı: pasif PCAP haritalayıcı, terminal komutları ve Termux köprüsü.</p>' +
      '<p>Port/rol tablosu ve EtherNet/IP–BACnet üretici listeleri GRASSMARLIN deposundan alınmıştır (LGPL-3.0). Bu uygulama NSA ile ilişkili ya da resmî değildir.</p></section>' + LEGAL;
    view.innerHTML = h;
    var outv = function () {
      $('#o-dim').textContent = Math.round(cfg.dim * 100) + '%';
      $('#o-blur').textContent = cfg.blur + 'px';
      $('#o-font').textContent = cfg.font + 'px';
      $('#o-maxNodes').textContent = cfg.maxNodes;
    };
    outv();
    [['dim', parseFloat], ['blur', parseInt], ['font', parseInt], ['maxNodes', parseInt]].forEach(function (p) {
      $('#s-' + p[0]).addEventListener('input', function (e) {
        cfg[p[0]] = p[1](e.target.value, 10);
        store.set(p[0], cfg[p[0]]);
        applyCfg(); outv();
      });
    });
    $('#s-boot').addEventListener('change', function (e) { cfg.boot = e.target.checked; store.set('boot', cfg.boot); });
    $('#s-reset').addEventListener('click', function () {
      Object.keys(DEF).forEach(function (k) { cfg[k] = DEF[k]; store.set(k, DEF[k]); });
      applyCfg(); renderSettings(); toast('Varsayılan ayarlar');
    });
  }

  // ================================================================== yönlendirici
  var CRUMB = { map: '~/harita', cmds: '~/komutlar', term: '~/terminal', guide: '~/rehber', settings: '~/ayarlar' };
  function render() {
    if (graph && (S.tab !== 'map' || S.sub !== 'graph')) { graph.destroy(); graph = null; }
    var c = S.tab === 'cmds' && S.cat ? CMDS.filter(function (x) { return x.id === S.cat; })[0] : null;
    $('#crumb').textContent = 'iskorpit@grassmarlin:' + CRUMB[S.tab] + (c ? '/' + c.no + '-' + c.id : '') + (S.tab === 'map' && S.res ? '/' + S.sub : '') + '$';
    $('#backBtn').hidden = !(S.tab !== 'map' || S.cat);
    document.querySelectorAll('.tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === S.tab); });
    if (graph) { graph.destroy(); graph = null; }
    if (S.tab === 'map') renderMap();
    else if (S.tab === 'cmds') renderCmds();
    else if (S.tab === 'term') renderTerm();
    else if (S.tab === 'guide') renderGuide();
    else renderSettings();
    view.style.animation = 'none'; void view.offsetWidth; view.style.animation = '';
    window.scrollTo(0, 0);
  }
  function setSub(s) {
    S.sub = s;
    if (s !== 'conns') S.connIp = '';
    document.querySelectorAll('.seg button').forEach(function (b) { b.classList.toggle('on', b.dataset.sub === s); });
    $('#crumb').textContent = 'iskorpit@grassmarlin:~/harita/' + s + '$';
    renderSub();
  }

  window.gmBack = function () {
    if (S.tab === 'cmds' && S.cat) { S.cat = null; render(); return true; }
    if (S.tab !== 'map') { S.tab = 'map'; render(); return true; }
    if (S.res && S.sub !== 'graph') { setSub('graph'); return true; }
    return false;
  };

  // ------------------------------------------------------------------ olaylar
  view.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act],[data-cat],[data-q],[data-sub],[data-hf],[data-ci]');
    if (!b) return;
    if (b.dataset.cat) { S.cat = b.dataset.cat; render(); return; }
    if (b.dataset.sub) { setSub(b.dataset.sub); return; }
    if (b.dataset.hf) { S.hostF = b.dataset.hf; document.querySelectorAll('[data-hf]').forEach(function (x) { x.classList.toggle('on', x === b); }); hostList(); return; }
    if (b.dataset.ci !== undefined) { S.connIcs = b.dataset.ci === '1'; renderSub(); return; }
    if (b.dataset.q !== undefined && !b.dataset.act) { termRun(b.dataset.q); return; }
    var i = b.dataset.i, act = b.dataset.act;
    if (act === 'copy') copy(textOf(i));
    else if (act === 'run') runTermux(textOf(i), reg[i] ? reg[i].env : 'termux');
    else if (act === 'copyopen') { copy(textOf(i)); openTermux(); }
    else if (act === 'send') share(textOf(i));
    else if (act === 'termux') openTermux();
    else if (act === 'link') openUrl(b.dataset.url);
    else if (act === 'pick') { var f = $('#pcapFile'); f.value = ''; f.click(); }
    else if (act === 'demo') analyze(window.GMDemo.build(), 'ornek_ics_agi.pcap (sentetik)');
    else if (act === 'gfit') { if (graph) graph.fit(); }
    else if (act === 'gfind') gFind();
    else if (act === 'ingraph') { S.sel = b.dataset.ip; setSub('graph'); window.scrollTo(0, 0); }
    else if (act === 'hconns') { S.connIp = b.dataset.ip; S.connIcs = false; S.sub = 'conns'; document.querySelectorAll('.seg button').forEach(function (x) { x.classList.toggle('on', x.dataset.sub === 'conns'); }); renderSub(); window.scrollTo(0, 0); }
    else if (act === 'clrip') { S.connIp = ''; renderSub(); }
    else if (act === 'copytxt') copy(b.dataset.t);
    else if (act === 'rshare') share(csv(reportRows(b.dataset.r)).slice(1));
    else if (act === 'rsave') saveText(b.dataset.n, 'text/csv', csv(reportRows(b.dataset.r)));
    else if (act === 'sumshare') share(summaryText());
    else if (act === 'jsonsave') saveText(b.dataset.n, 'application/json', jsonExport());
  });

  $('#pcapFile').addEventListener('change', function (e) { openFile(e.target.files && e.target.files[0]); });
  document.querySelectorAll('.tabs button').forEach(function (b) {
    b.addEventListener('click', function () {
      if (S.tab === b.dataset.tab && S.tab === 'cmds') S.cat = null;
      S.tab = b.dataset.tab;
      render();
    });
  });
  $('#backBtn').addEventListener('click', function () { window.gmBack(); });
  $('#termuxBtn').addEventListener('click', openTermux);
  document.querySelectorAll('[data-ico]').forEach(function (el) { el.innerHTML = svg(el.dataset.ico); });
  $('#backBtn').innerHTML = svg('back');
  $('#termuxBtn').innerHTML = svg('term');

  // ------------------------------------------------------------------ açılış
  function boot() {
    var bx = $('#boot');
    var done = function () { bx.classList.add('out'); setTimeout(function () { bx.hidden = true; }, 400); };
    if (!cfg.boot) { bx.hidden = true; return; }
    var hasT = A ? A.hasTermux() : false;
    var L = [
      '<span class="w">GRASSMARLIN</span> <span class="rd">İskorpit</span> sürümü 1.0 · çekirdek 3.2.1',
      '<span class="ok">[  OK  ]</span> Eklentiler: iadgov.offlinepcap, iadgov.csvimport, iadgov.svgexport',
      '<span class="ok">[  OK  ]</span> Parmak izleri yüklendi: ' + PORT_COUNT + ' port · 119 dosya',
      '<span class="ok">[  OK  ]</span> EtherNet/IP ve BACnet üretici tabloları',
      '<span class="ok">[  OK  ]</span> Canlı yakalama: <span class="w">kapalı</span> (-nopcap · pasif mod)',
      '<span class="ok">[  OK  ]</span> Komut kataloğu: ' + CMD_COUNT + ' komut',
      (hasT ? '<span class="ok">[  OK  ]</span> Termux bulundu' : '<span style="color:var(--y)">[ WARN ]</span> Termux bulunamadı (tshark için gerekli)'),
      '',
      'iskorpit@grassmarlin:~$ <span class="blink">█</span>'
    ];
    var log = $('#bootlog'), n = 0, tmr;
    var step = function () {
      if (n >= L.length) { tmr = setTimeout(done, 450); return; }
      log.innerHTML += (n ? '\n' : '') + L[n++];
      tmr = setTimeout(step, 110 + Math.random() * 90);
    };
    bx.addEventListener('click', function () { clearTimeout(tmr); done(); });
    step();
  }

  applyCfg();
  render();
  boot();
})();
