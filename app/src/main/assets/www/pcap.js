/*
 * İskorpit GrassMarlin — pasif PCAP/PCAPNG çözümleyici (tarayıcı + Node).
 * GRASSMARLIN'in mantığıyla: hiçbir paket gönderilmez, yalnızca kayıt dosyası okunur.
 * Port eşlemeleri GRASSMARLIN 3.2 parmak izlerinden gelir (gmdata.js, LGPL-3.0).
 */
(function (root) {
  'use strict';

  // ------------------------------------------------------------------ tablolar
  var ICS_NAMES = {
    102: 'S7comm / ISO-TSAP', 502: 'Modbus/TCP', 789: 'Red Lion Crimson', 1089: 'FF HSE', 1090: 'FF HSE',
    1091: 'FF HSE', 1200: 'CODESYS', 1883: 'MQTT', 1911: 'Niagara Fox', 1962: 'PCWorx', 2222: 'EtherNet/IP G/Ç',
    2404: 'IEC 60870-5-104', 2455: 'CODESYS', 4840: 'OPC UA', 4911: 'Niagara Fox TLS', 5006: 'MELSEC',
    5007: 'MELSEC', 5094: 'HART-IP', 8883: 'MQTT/TLS', 9600: 'Omron FINS', 18245: 'GE SRTP',
    18246: 'GE EGD', 20000: 'DNP3', 20547: 'ProConOS', 34962: 'PROFINET', 34963: 'PROFINET',
    34964: 'PROFINET CM', 34980: 'EtherCAT (UDP)', 44818: 'EtherNet/IP (CIP)', 47808: 'BACnet/IP',
    48898: 'Beckhoff ADS'
  };
  var IT_NAMES = {
    20: 'FTP-veri', 21: 'FTP', 22: 'SSH', 23: 'Telnet', 25: 'SMTP', 53: 'DNS', 67: 'DHCP', 68: 'DHCP',
    69: 'TFTP', 80: 'HTTP', 88: 'Kerberos', 110: 'POP3', 123: 'NTP', 135: 'MS-RPC', 137: 'NetBIOS-NS',
    138: 'NetBIOS-DGM', 139: 'NetBIOS-SSN', 143: 'IMAP', 161: 'SNMP', 162: 'SNMP-trap', 389: 'LDAP',
    443: 'HTTPS', 445: 'SMB', 514: 'Syslog', 546: 'DHCPv6', 547: 'DHCPv6', 636: 'LDAPS', 993: 'IMAPS',
    995: 'POP3S', 1433: 'MSSQL', 1900: 'SSDP', 3306: 'MySQL', 3389: 'RDP', 5353: 'mDNS', 5355: 'LLMNR',
    5900: 'VNC', 5985: 'WinRM', 8080: 'HTTP-alt', 8443: 'HTTPS-alt'
  };
  var ETHERTYPES = {
    0x0800: 'IPv4', 0x86dd: 'IPv6', 0x0806: 'ARP', 0x8035: 'RARP', 0x88cc: 'LLDP', 0x8892: 'PROFINET RT',
    0x88a4: 'EtherCAT', 0x88b8: 'IEC 61850 GOOSE', 0x88ba: 'IEC 61850 SV', 0x88e3: 'MRP', 0x88f7: 'PTP',
    0x88ab: 'POWERLINK', 0x888e: '802.1X', 0x88e5: 'MACsec', 0x8899: 'Realtek RRCP', 0x9000: 'Loopback'
  };
  var ICS_ETHER = { 0x8892: 1, 0x88a4: 1, 0x88b8: 1, 0x88ba: 1, 0x88e3: 1, 0x88ab: 1 };

  var MODBUS_FC = {
    1: 'Read Coils', 2: 'Read Discrete Inputs', 3: 'Read Holding Registers', 4: 'Read Input Registers',
    5: 'Write Single Coil', 6: 'Write Single Register', 7: 'Read Exception Status', 8: 'Diagnostics',
    11: 'Get Comm Event Counter', 15: 'Write Multiple Coils', 16: 'Write Multiple Registers',
    17: 'Report Server ID', 20: 'Read File Record', 21: 'Write File Record', 22: 'Mask Write Register',
    23: 'Read/Write Multiple Registers', 24: 'Read FIFO Queue', 43: 'Encapsulated (Device ID)', 90: 'UMAS (Schneider)'
  };
  var MODBUS_WRITE = { 5: 1, 6: 1, 15: 1, 16: 1, 21: 1, 22: 1, 23: 1 };
  var S7_FC = {
    0x00: 'CPU Services', 0x04: 'Read Var', 0x05: 'Write Var', 0xf0: 'Setup Communication',
    0x1a: 'Request Download', 0x1b: 'Download Block', 0x1c: 'Download Ended', 0x1d: 'Start Upload',
    0x1e: 'Upload', 0x1f: 'End Upload', 0x28: 'PI-Service (PLC kontrol)', 0x29: 'PLC Stop'
  };
  var DNP3_FC = {
    0: 'Confirm', 1: 'Read', 2: 'Write', 3: 'Select', 4: 'Operate', 5: 'Direct Operate',
    6: 'Direct Operate No Ack', 7: 'Immediate Freeze', 9: 'Freeze Clear', 13: 'Cold Restart',
    14: 'Warm Restart', 16: 'Initialize Application', 17: 'Start Application', 18: 'Stop Application',
    20: 'Enable Unsolicited', 21: 'Disable Unsolicited', 23: 'Delay Measure', 24: 'Record Current Time',
    129: 'Response', 130: 'Unsolicited Response'
  };
  var DNP3_ALERT = { 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 13: 1, 14: 1, 16: 1, 17: 1, 18: 1, 21: 1 };
  var ENIP_CMD = {
    0x0004: 'ListServices', 0x0063: 'ListIdentity', 0x0064: 'ListInterfaces', 0x0065: 'RegisterSession',
    0x0066: 'UnRegisterSession', 0x006f: 'SendRRData', 0x0070: 'SendUnitData'
  };
  var BACNET_CONF = {
    0: 'AcknowledgeAlarm', 5: 'SubscribeCOV', 6: 'AtomicReadFile', 7: 'AtomicWriteFile', 8: 'AddListElement',
    10: 'CreateObject', 11: 'DeleteObject', 12: 'ReadProperty', 14: 'ReadPropertyMultiple',
    15: 'WriteProperty', 16: 'WritePropertyMultiple', 17: 'DeviceCommunicationControl',
    18: 'ConfirmedPrivateTransfer', 20: 'ReinitializeDevice', 26: 'ReadRange'
  };
  var BACNET_UNCONF = {
    0: 'I-Am', 1: 'I-Have', 2: 'UnconfirmedCOVNotification', 3: 'UnconfirmedEventNotification',
    4: 'UnconfirmedPrivateTransfer', 6: 'TimeSynchronization', 7: 'Who-Has', 8: 'Who-Is', 9: 'UTCTimeSynchronization'
  };
  var BACNET_ALERT = { 7: 1, 10: 1, 11: 1, 15: 1, 16: 1, 17: 1, 20: 1 };
  var IEC104_TYPE = {
    1: 'M_SP_NA_1 tek nokta', 3: 'M_DP_NA_1 çift nokta', 9: 'M_ME_NA_1 ölçüm', 13: 'M_ME_NC_1 ölçüm (float)',
    30: 'M_SP_TB_1 tek nokta+zaman', 36: 'M_ME_TF_1 ölçüm+zaman', 45: 'C_SC_NA_1 tek komut',
    46: 'C_DC_NA_1 çift komut', 47: 'C_RC_NA_1 kademe komutu', 48: 'C_SE_NA_1 set-point',
    49: 'C_SE_NB_1 set-point', 50: 'C_SE_NC_1 set-point (float)', 58: 'C_SC_TA_1 tek komut+zaman',
    59: 'C_DC_TA_1 çift komut+zaman', 63: 'C_SE_TC_1 set-point+zaman', 100: 'C_IC_NA_1 genel sorgu',
    101: 'C_CI_NA_1 sayaç sorgusu', 103: 'C_CS_NA_1 saat eşitleme', 105: 'C_RP_NA_1 süreç sıfırlama'
  };

  function portInfo(p) {
    var gm = root.GM_PORTS ? root.GM_PORTS[p] : null;
    if (ICS_NAMES[p]) return { name: ICS_NAMES[p], ics: true, gm: gm || null };
    if (IT_NAMES[p]) return { name: IT_NAMES[p], ics: false, gm: gm || null };
    if (gm) return { name: gm[0], ics: !!gm[3], gm: gm };
    return null;
  }

  // ------------------------------------------------------------------ bayt yardımcıları
  function u16(u, o) { return (u[o] << 8) | u[o + 1]; }
  function u16le(u, o) { return u[o] | (u[o + 1] << 8); }
  function u32(u, o) { return ((u[o] << 24) | (u[o + 1] << 16) | (u[o + 2] << 8) | u[o + 3]) >>> 0; }
  function u32le(u, o) { return (u[o] | (u[o + 1] << 8) | (u[o + 2] << 16) | (u[o + 3] << 24)) >>> 0; }
  function hx(n, w) { var s = n.toString(16); while (s.length < w) s = '0' + s; return s; }
  function mac(u, o) {
    return hx(u[o], 2) + ':' + hx(u[o + 1], 2) + ':' + hx(u[o + 2], 2) + ':' + hx(u[o + 3], 2) + ':' + hx(u[o + 4], 2) + ':' + hx(u[o + 5], 2);
  }
  function ip4(u, o) { return u[o] + '.' + u[o + 1] + '.' + u[o + 2] + '.' + u[o + 3]; }
  function ip6(u, o) {
    var w = [], i;
    for (i = 0; i < 8; i++) w.push(u16(u, o + i * 2));
    var bs = -1, bl = 0, cs = -1, cl = 0;
    for (i = 0; i < 8; i++) {
      if (w[i] === 0) { if (cs < 0) { cs = i; cl = 0; } cl++; if (cl > bl) { bl = cl; bs = cs; } } else cs = -1;
    }
    var p = w.map(function (x) { return x.toString(16); });
    if (bl >= 2) {
      var head = p.slice(0, bs).join(':'), tail = p.slice(bs + bl).join(':');
      return head + '::' + tail;
    }
    return p.join(':');
  }
  function str(u, o, n) {
    var s = '';
    for (var i = 0; i < n && o + i < u.length; i++) {
      var c = u[o + i];
      if (c === 0) break;
      s += (c >= 32 && c < 127) ? String.fromCharCode(c) : (c >= 160 ? String.fromCharCode(c) : '.');
    }
    return s.trim();
  }
  function isGroup4(ip) {
    if (ip === '255.255.255.255' || ip === '0.0.0.0') return true;
    var a = parseInt(ip, 10);
    if (a >= 224 && a <= 239) return true;
    return /\.255$/.test(ip);
  }
  function isGroup6(ip) { return /^ff/i.test(ip) || ip === '::'; }

  // ------------------------------------------------------------------ çözümleme durumu
  function Analysis() {
    this.meta = { format: '', links: {}, packets: 0, bytes: 0, start: 0, end: 0, nonIp: 0, truncated: false, notes: [] };
    this.hosts = {};
    this.macs = {};
    this.conns = {};
    this.protos = {};
    this.flows = {};
    this.alerts = {};
  }
  var AP = Analysis.prototype;

  AP.host = function (ip, ts, v6) {
    var h = this.hosts[ip];
    if (!h) {
      h = this.hosts[ip] = {
        ip: ip, v6: !!v6, macs: {}, pkOut: 0, pkIn: 0, byOut: 0, byIn: 0, ttl: 0, first: ts, last: ts,
        srv: {}, cli: {}, info: {}, name: '', peers: {}
      };
    }
    if (ts < h.first) h.first = ts;
    if (ts > h.last) h.last = ts;
    return h;
  };
  AP.macEntry = function (m, ts) {
    var e = this.macs[m];
    if (!e) e = this.macs[m] = { mac: m, ips: {}, frames: 0, bytes: 0, types: {}, vlans: {}, info: {}, first: ts, last: ts };
    if (ts > e.last) e.last = ts;
    return e;
  };
  AP.proto = function (label, ics, bytes) {
    var p = this.protos[label];
    if (!p) p = this.protos[label] = { name: label, ics: !!ics, packets: 0, bytes: 0, pairs: {} };
    p.packets++;
    p.bytes += bytes;
    return p;
  };
  AP.alert = function (level, proto, text, a, b, ts) {
    var k = level + '|' + proto + '|' + text + '|' + a + '|' + b;
    var x = this.alerts[k];
    if (!x) x = this.alerts[k] = { level: level, proto: proto, text: text, src: a, dst: b, count: 0, first: ts, last: ts };
    x.count++;
    if (ts > x.last) x.last = ts;
  };
  function info(h, key, val) {
    if (!h || val === '' || val === undefined || val === null) return;
    var s = h.info[key] || (h.info[key] = []);
    val = String(val);
    if (s.indexOf(val) === -1 && s.length < 12) s.push(val);
  }
  function setName(h, n) { if (h && n && !h.name) h.name = n; }

  // ------------------------------------------------------------------ katman 2
  AP.frame = function (link, ts, u, o, end, wire) {
    this.meta.packets++;
    this.meta.bytes += wire;
    if (!this.meta.start || ts < this.meta.start) this.meta.start = ts;
    if (ts > this.meta.end) this.meta.end = ts;
    this.meta.links[link] = (this.meta.links[link] || 0) + 1;
    switch (link) {
      case 1: return this.eth(ts, u, o, end, wire);
      case 101: case 12: case 14: return this.rawIp(ts, u, o, end, wire, null);
      case 228: return this.ipv4(ts, u, o, end, wire, null);
      case 229: return this.ipv6(ts, u, o, end, wire, null);
      case 0: case 108: // BSD loopback
        if (end - o < 4) return;
        return this.rawIp(ts, u, o + 4, end, wire, null);
      case 113: // Linux SLL
        if (end - o < 16) return;
        return this.etype(ts, u16(u, o + 14), u, o + 16, end, wire, null, null);
      case 276: // Linux SLL2
        if (end - o < 20) return;
        return this.etype(ts, u16(u, o), u, o + 20, end, wire, null, null);
      default:
        this.meta.nonIp++;
        this.proto('Bilinmeyen bağlantı tipi ' + link, false, wire);
    }
  };

  AP.rawIp = function (ts, u, o, end, wire, smac) {
    if (end <= o) return;
    var v = u[o] >> 4;
    if (v === 4) return this.ipv4(ts, u, o, end, wire, smac);
    if (v === 6) return this.ipv6(ts, u, o, end, wire, smac);
    this.meta.nonIp++;
  };

  AP.eth = function (ts, u, o, end, wire) {
    if (end - o < 14) return;
    var dst = mac(u, o), src = mac(u, o + 6), type = u16(u, o + 12), vlan = -1;
    o += 14;
    while ((type === 0x8100 || type === 0x88a8 || type === 0x9100) && end - o >= 4) {
      vlan = u16(u, o) & 0x0fff;
      type = u16(u, o + 2);
      o += 4;
    }
    var m = this.macEntry(src, ts);
    m.frames++;
    m.bytes += wire;
    if (vlan >= 0) m.vlans[vlan] = 1;
    if (type <= 1500) {
      if (end - o >= 8 && u[o] === 0xaa && u[o + 1] === 0xaa && u[o + 2] === 0x03) {
        var oui = (u[o + 3] << 16) | (u[o + 4] << 8) | u[o + 5];
        type = u16(u, o + 6);
        o += 8;
        if (oui === 0x00000c && type === 0x2000) { this.l2(m, 'CDP (Cisco)', wire, false); return this.cdp(m, u, o, end); }
        if (oui !== 0) { this.l2(m, 'SNAP ' + hx(oui, 6) + '/' + hx(type, 4), wire, false); return; }
      } else {
        this.l2(m, (end > o && u[o] === 0x42) ? 'STP' : '802.3 LLC', wire, false);
        return;
      }
    }
    return this.etype(ts, type, u, o, end, wire, m, dst);
  };

  AP.l2 = function (m, label, wire, ics) {
    this.meta.nonIp++;
    if (m) m.types[label] = (m.types[label] || 0) + 1;
    this.proto(label, ics, wire);
  };

  AP.etype = function (ts, type, u, o, end, wire, m, dst) {
    if (m) { var tl = ETHERTYPES[type] || ('0x' + hx(type, 4)); m.types[tl] = (m.types[tl] || 0) + 1; }
    switch (type) {
      case 0x0800: return this.ipv4(ts, u, o, end, wire, m);
      case 0x86dd: return this.ipv6(ts, u, o, end, wire, m);
      case 0x0806: return this.arp(ts, u, o, end, wire, m);
      case 0x88cc: this.meta.nonIp++; this.proto('LLDP', false, wire); return this.lldp(m, u, o, end);
      case 0x8892: this.meta.nonIp++; this.proto('PROFINET RT/DCP', true, wire); return this.profinet(m, u, o, end, ts);
      case 0x88b8: this.meta.nonIp++; this.proto('IEC 61850 GOOSE', true, wire); return this.goose(m, u, o, end);
      default:
        this.meta.nonIp++;
        this.proto(ETHERTYPES[type] || ('EtherType 0x' + hx(type, 4)), !!ICS_ETHER[type], wire);
    }
  };

  AP.arp = function (ts, u, o, end, wire, m) {
    this.meta.nonIp++;
    this.proto('ARP', false, wire);
    if (end - o < 28 || u16(u, o) !== 1 || u16(u, o + 2) !== 0x0800) return;
    var sha = mac(u, o + 8), spa = ip4(u, o + 14);
    if (spa === '0.0.0.0' || isGroup4(spa)) return;
    var h = this.host(spa, ts, false);
    h.macs[sha] = 1;
    this.macEntry(sha, ts).ips[spa] = 1;
  };

  AP.lldp = function (m, u, o, end) {
    if (!m) return;
    while (end - o >= 2) {
      var t = u[o] >> 1, len = ((u[o] & 1) << 8) | u[o + 1];
      o += 2;
      if (t === 0 || o + len > end) break;
      if (t === 2 && len > 1) m.info['LLDP port'] = str(u, o + 1, len - 1);
      else if (t === 4) m.info['LLDP port açıklaması'] = str(u, o, len);
      else if (t === 5) m.info['LLDP sistem adı'] = str(u, o, len);
      else if (t === 6) m.info['LLDP sistem'] = str(u, o, Math.min(len, 120));
      else if (t === 8 && len >= 7 && u[o + 1] === 1) m.info['LLDP yönetim IP'] = ip4(u, o + 2);
      o += len;
    }
  };

  AP.cdp = function (m, u, o, end) {
    // CDP: sürüm(1) ttl(1) checksum(2) sonra TLV (tip 2B, uzunluk 2B dahil)
    if (!m || end - o < 4) return;
    o += 4;
    while (end - o >= 4) {
      var t = u16(u, o), len = u16(u, o + 2);
      if (len < 4 || o + len > end) break;
      if (t === 1) m.info['CDP cihaz'] = str(u, o + 4, len - 4);
      else if (t === 3) m.info['CDP port'] = str(u, o + 4, len - 4);
      else if (t === 6) m.info['CDP platform'] = str(u, o + 4, len - 4);
      o += len;
    }
  };

  AP.profinet = function (m, u, o, end, ts) {
    if (!m || end - o < 12) return;
    var fid = u16(u, o);
    if (fid < 0xfefc || fid > 0xfeff) { m.info['PROFINET RT'] = 'çevrimsel G/Ç verisi (frame 0x' + hx(fid, 4) + ')'; return; }
    var dlen = u16(u, o + 10), p = o + 12, stop = Math.min(end, p + dlen);
    var isResp = fid === 0xfeff || (u[o + 3] & 1) === 1;
    while (stop - p >= 4) {
      var opt = u[p], sub = u[p + 1], bl = u16(u, p + 2), d = p + 4, dl = bl;
      if (isResp && fid === 0xfeff) { d += 2; dl -= 2; }
      if (p + 4 + bl > stop) break;
      if (opt === 2 && sub === 2 && dl > 0) m.info['PROFINET istasyon adı'] = str(u, d, dl);
      else if (opt === 2 && sub === 1 && dl > 0) m.info['PROFINET cihaz tipi'] = str(u, d, dl);
      else if (opt === 2 && sub === 3 && dl >= 4) m.info['PROFINET üretici/cihaz ID'] = '0x' + hx(u16(u, d), 4) + '/0x' + hx(u16(u, d + 2), 4);
      else if (opt === 1 && sub === 2 && dl >= 12) {
        var ip = ip4(u, d);
        if (ip !== '0.0.0.0') { m.info['PROFINET IP'] = ip; m.ips[ip] = 1; this.host(ip, ts, false).macs[m.mac] = 1; }
      }
      p += 4 + bl + (bl & 1);
    }
  };

  AP.goose = function (m, u, o, end) {
    if (!m || end - o < 10) return;
    m.info['GOOSE APPID'] = '0x' + hx(u16(u, o), 4);
    var p = o + 8;
    if (u[p] !== 0x61) return;
    p++;
    if (u[p] & 0x80) p += 1 + (u[p] & 0x7f); else p++;
    if (u[p] === 0x80) {
      var l = u[p + 1];
      m.info['GOOSE gocbRef'] = str(u, p + 2, l);
    }
  };

  // ------------------------------------------------------------------ katman 3
  AP.ipv4 = function (ts, u, o, end, wire, m) {
    if (end - o < 20 || (u[o] >> 4) !== 4) return;
    var ihl = (u[o] & 15) * 4, tot = u16(u, o + 2);
    if (ihl < 20) return;
    var stop = tot >= ihl ? Math.min(end, o + tot) : end;
    var frag = (u16(u, o + 6) & 0x1fff) !== 0;
    return this.l4(ts, u, o + ihl, stop, wire, ip4(u, o + 12), ip4(u, o + 16), u[o + 9], u[o + 8], frag, m, false);
  };

  AP.ipv6 = function (ts, u, o, end, wire, m) {
    if (end - o < 40 || (u[o] >> 4) !== 6) return;
    var nh = u[o + 6], hl = u[o + 7], src = ip6(u, o + 8), dst = ip6(u, o + 24), p = o + 40, frag = false;
    var stop = Math.min(end, p + u16(u, o + 4));
    var guard = 0;
    while ((nh === 0 || nh === 43 || nh === 60 || nh === 44 || nh === 51) && stop - p >= 8 && guard++ < 8) {
      if (nh === 44) { frag = (u16(u, p + 2) & 0xfff8) !== 0; nh = u[p]; p += 8; continue; }
      var len = nh === 51 ? (u[p + 1] + 2) * 4 : (u[p + 1] + 1) * 8;
      nh = u[p];
      p += len;
    }
    return this.l4(ts, u, p, stop, wire, src, dst, nh, hl, frag, m, true);
  };

  function score(p) {
    var s = 0;
    if (ICS_NAMES[p] || IT_NAMES[p]) s += 3;
    else if (root.GM_PORTS && root.GM_PORTS[p]) s += 2;
    if (p < 1024) s += 1;
    if (p >= 49152) s -= 3;
    return s;
  }

  AP.l4 = function (ts, u, o, end, wire, src, dst, proto, ttl, frag, m, v6) {
    var grpS = v6 ? isGroup6(src) : isGroup4(src);
    var grpD = v6 ? isGroup6(dst) : isGroup4(dst);
    var hs = grpS ? null : this.host(src, ts, v6);
    var hd = grpD ? null : this.host(dst, ts, v6);
    if (hs) {
      hs.pkOut++; hs.byOut += wire;
      if (ttl > hs.ttl) hs.ttl = ttl;
      if (m) { hs.macs[m.mac] = 1; m.ips[src] = 1; }
    }
    if (hd) { hd.pkIn++; hd.byIn += wire; }

    var sp = 0, dp = 0, flags = -1, po = end, l4n;
    if (proto === 6 && !frag && end - o >= 20) {
      sp = u16(u, o); dp = u16(u, o + 2); flags = u[o + 13];
      po = o + (u[o + 12] >> 4) * 4; l4n = 'tcp';
    } else if (proto === 17 && !frag && end - o >= 8) {
      sp = u16(u, o); dp = u16(u, o + 2); po = o + 8; l4n = 'udp';
    } else {
      l4n = proto === 1 ? 'icmp' : proto === 58 ? 'icmpv6' : proto === 6 ? 'tcp' : proto === 17 ? 'udp' :
        proto === 2 ? 'igmp' : proto === 47 ? 'gre' : proto === 50 ? 'esp' : proto === 89 ? 'ospf' : 'ip-' + proto;
    }

    var server, port, client, fromClient;
    if (!sp && !dp) {
      server = dst; client = src; port = 0; fromClient = true;
    } else {
      var a = src + '#' + sp, b = dst + '#' + dp;
      var fk = (a < b ? a + '|' + b : b + '|' + a) + '|' + l4n;
      var f = this.flows[fk];
      if (!f) {
        if (l4n === 'tcp' && (flags & 0x12) === 0x02) f = { s: dst, p: dp };
        else if (l4n === 'tcp' && (flags & 0x12) === 0x12) f = { s: src, p: sp };
        else {
          var ss = score(sp), sd = score(dp);
          if (grpD) f = { s: dst, p: dp };
          else if (sd > ss || (sd === ss && dp <= sp)) f = { s: dst, p: dp };
          else f = { s: src, p: sp };
        }
        this.flows[fk] = f;
      }
      server = f.s; port = f.p;
      fromClient = !(src === server && sp === port);
      client = fromClient ? src : dst;
    }

    var pi = port ? portInfo(port) : null;
    var label = pi ? pi.name : (port ? l4n.toUpperCase() + '/' + port : l4n.toUpperCase());
    var ics = !!(pi && pi.ics);
    var ck = client + '>' + server + '|' + l4n + '|' + port;
    var c = this.conns[ck];
    if (!c) {
      c = this.conns[ck] = {
        client: client, server: server, l4: l4n, port: port, label: label, ics: ics, gm: pi && pi.gm ? pi.gm : null,
        packets: 0, bytes: 0, pkC: 0, pkS: 0, first: ts, last: ts, ops: {}, group: (v6 ? isGroup6(server) : isGroup4(server))
      };
    }
    c.packets++; c.bytes += wire;
    if (fromClient) c.pkC++; else c.pkS++;
    if (ts > c.last) c.last = ts;

    var hc = fromClient ? hs : hd, hsv = fromClient ? hd : hs;
    if (hc && hsv) { hc.peers[server] = 1; hsv.peers[client] = 1; }
    if (port && !c.group) {
      if (hsv) hsv.srv[label] = (hsv.srv[label] || 0) + 1;
      if (hc) hc.cli[label] = (hc.cli[label] || 0) + 1;
    }

    if (po < end && port) this.app(c, fromClient, u, po, end, hs, hd, hc, hsv, ts);
    var p = this.proto(c.label, c.ics, wire);
    if (Object.keys(p.pairs).length < 400) p.pairs[client + '>' + server] = 1;
  };

  // ------------------------------------------------------------------ uygulama katmanı (ICS)
  AP.app = function (c, fromClient, u, o, end, hs, hd, hc, hsv, ts) {
    var p = c.port;
    if (c.l4 === 'tcp' && p === 502) return this.modbus(c, fromClient, u, o, end, hc, hsv, ts);
    if (c.l4 === 'tcp' && p === 102) return this.s7(c, fromClient, u, o, end, hc, hsv, ts);
    if (p === 20000) return this.dnp3(c, u, o, end, hs, hd, ts);
    if (c.l4 === 'tcp' && p === 2404) return this.iec104(c, fromClient, u, o, end, hc, hsv, ts);
    if (p === 44818) return this.enip(c, fromClient, u, o, end, hs, ts);
    if (c.l4 === 'udp' && p === 47808) return this.bacnet(c, u, o, end, hs, hd, ts);
    if (c.l4 === 'tcp' && p === 4840) return this.opcua(c, fromClient, u, o, end, hsv);
  };

  function op(c, name) { c.ops[name] = (c.ops[name] || 0) + 1; }

  AP.modbus = function (c, fromClient, u, o, end, hc, hsv, ts) {
    var guard = 0;
    while (end - o >= 8 && guard++ < 16) {
      if (u16(u, o + 2) !== 0) return;
      var len = u16(u, o + 4), unit = u[o + 6], fc = u[o + 7];
      if (len < 2 || len > 260) return;
      var base = fc & 0x7f, name = (MODBUS_FC[base] || ('FC ' + base));
      info(hsv, 'Modbus birim ID', unit);
      if (fc & 0x80) {
        op(c, 'İstisna: ' + name);
        if (!fromClient) this.alert('bilgi', 'Modbus', 'İstisna yanıtı (' + name + ', kod ' + u[o + 8] + ')', c.server, c.client, ts);
      } else {
        op(c, base + ' ' + name);
        if (fromClient && MODBUS_WRITE[base]) this.alert('uyari', 'Modbus', 'Yazma: FC' + base + ' ' + name + ' (birim ' + unit + ')', c.client, c.server, ts);
        if (fromClient && base === 8) this.alert('bilgi', 'Modbus', 'Diagnostics (FC8) isteği', c.client, c.server, ts);
        if (fromClient && base === 90) this.alert('uyari', 'Modbus', 'Schneider UMAS (FC90) — programlama/yönetim trafiği', c.client, c.server, ts);
        if (!fromClient && base === 43 && u[o + 8] === 0x0e && end - o >= 15) {
          var n = u[o + 13], q = o + 14, parts = [];
          for (var i = 0; i < n && end - q >= 2; i++) {
            var id = u[q], l = u[q + 1];
            if (id <= 2) parts.push(str(u, q + 2, l));
            q += 2 + l;
          }
          if (parts.length) { var d = parts.join(' '); info(hsv, 'Modbus cihaz kimliği', d); setName(hsv, d); }
        }
      }
      o += 6 + len;
    }
  };

  AP.s7 = function (c, fromClient, u, o, end, hc, hsv, ts) {
    if (end - o < 7 || u[o] !== 3 || u[o + 1] !== 0) return;
    var li = u[o + 4], pdu = u[o + 5] & 0xf0;
    if (pdu === 0xe0) {
      op(c, 'COTP bağlantı isteği');
      if (li >= 6) {
        // TSAP parametreleri: 0xc1 (kaynak) 0xc2 (hedef)
        var q = o + 4 + 7, stop = Math.min(end, o + 5 + li);
        while (stop - q >= 2) {
          var code = u[q], l = u[q + 1];
          if (code === 0xc2 && l === 2) {
            var rack = (u[q + 3] >> 5) & 7, slot = u[q + 3] & 31;
            info(hsv, 'S7 hedef TSAP', '0x' + hx(u16(u, q + 2), 4) + ' (rack ' + rack + ', slot ' + slot + ')');
          }
          q += 2 + l;
        }
      }
      return;
    }
    if (pdu !== 0xf0) return;
    var s = o + 5 + li;
    if (s >= end) return;
    if (u[s] === 0x72) { c.detail = 'S7comm-plus'; op(c, 'S7comm-plus'); info(hsv, 'Protokol', 'S7comm-plus (S7-1200/1500)'); return; }
    if (u[s] !== 0x32) {
      if (!c.detail) c.detail = 'ISO-on-TCP (MMS?)';
      op(c, 'ISO/MMS verisi');
      return;
    }
    c.detail = 'S7comm';
    var ros = u[s + 1], hl = (ros === 2 || ros === 3) ? 12 : 10;
    if (s + hl >= end) return;
    if (ros === 7) { op(c, 'UserData (SZL/blok bilgisi)'); info(hsv, 'S7', 'S7-300/400 ailesi (S7comm)'); return; }
    var fc = u[s + hl], name = S7_FC[fc] || ('0x' + hx(fc, 2));
    op(c, (ros === 1 ? 'Job: ' : 'Yanıt: ') + name);
    info(hsv, 'S7', 'S7comm sunucusu (PLC)');
    if (ros === 1) {
      if (fc === 0x05) this.alert('uyari', 'S7comm', 'Write Var (PLC belleğine yazma)', c.client, c.server, ts);
      else if (fc === 0x1a || fc === 0x1b || fc === 0x1c) this.alert('kritik', 'S7comm', 'Program indirme (' + name + ')', c.client, c.server, ts);
      else if (fc >= 0x1d && fc <= 0x1f) this.alert('uyari', 'S7comm', 'Program yükleme/okuma (' + name + ')', c.client, c.server, ts);
      else if (fc === 0x29) this.alert('kritik', 'S7comm', 'PLC STOP komutu', c.client, c.server, ts);
      else if (fc === 0x28) this.alert('kritik', 'S7comm', 'PI-Service (PLC başlat/kontrol)', c.client, c.server, ts);
    }
  };

  AP.dnp3 = function (c, u, o, end, hs, hd, ts) {
    if (end - o < 10 || u[o] !== 0x05 || u[o + 1] !== 0x64) return;
    var ctrl = u[o + 3], dst = u16le(u, o + 4), src = u16le(u, o + 6);
    var fromMaster = (ctrl & 0x80) !== 0;
    info(hs, 'DNP3 adresi', src);
    info(hd, 'DNP3 adresi', dst);
    info(hs, 'DNP3 rolü', fromMaster ? 'Master' : 'Outstation');
    info(hd, 'DNP3 rolü', fromMaster ? 'Outstation' : 'Master');
    if (end - o >= 13 && u[o + 2] >= 8 && (u[o + 10] & 0x40)) {
      var fc = u[o + 12], name = DNP3_FC[fc] || ('FC ' + fc);
      op(c, fc + ' ' + name);
      if (fromMaster && DNP3_ALERT[fc]) {
        this.alert(fc === 13 || fc === 14 || fc === 18 ? 'kritik' : 'uyari', 'DNP3', name + ' (' + src + '→' + dst + ')', hs ? hs.ip : '', hd ? hd.ip : '', ts);
      }
    } else op(c, 'Bağlantı katmanı');
  };

  AP.iec104 = function (c, fromClient, u, o, end, hc, hsv, ts) {
    var guard = 0;
    while (end - o >= 6 && u[o] === 0x68 && guard++ < 16) {
      var len = u[o + 1], cf = u[o + 2];
      if ((cf & 1) === 0 && len >= 10 && end - o >= 12) {
        var t = u[o + 6], cot = u[o + 8] & 0x3f, ca = u16le(u, o + 10), name = IEC104_TYPE[t] || ('Tip ' + t);
        op(c, 'I: ' + name);
        info(hsv, 'IEC 104 ortak adres', ca);
        if (t >= 45 && t <= 69 && cot === 6) this.alert('uyari', 'IEC 104', 'Komut: ' + name + ' (adres ' + ca + ')', fromClient ? c.client : c.server, fromClient ? c.server : c.client, ts);
        if (t === 105) this.alert('kritik', 'IEC 104', 'Süreç sıfırlama komutu (C_RP_NA_1)', c.client, c.server, ts);
      } else if ((cf & 3) === 1) op(c, 'S-çerçeve (onay)');
      else if ((cf & 3) === 3) {
        op(c, cf & 0x04 ? 'U: STARTDT act' : cf & 0x08 ? 'U: STARTDT con' : cf & 0x10 ? 'U: STOPDT act' :
          cf & 0x20 ? 'U: STOPDT con' : cf & 0x40 ? 'U: TESTFR act' : 'U: TESTFR con');
      }
      o += 2 + len;
    }
  };

  AP.enip = function (c, fromClient, u, o, end, hs, ts) {
    if (end - o < 24) return;
    var cmd = u16le(u, o), len = u16le(u, o + 2), name = ENIP_CMD[cmd] || ('0x' + hx(cmd, 4));
    op(c, name + (fromClient ? '' : ' (yanıt)'));
    if (cmd === 0x0063 && len > 0 && end - o >= 63) {
      var p = o + 24, items = u16le(u, p);
      if (items < 1 || u16le(u, p + 2) !== 0x0c) return;
      var q = p + 6;
      var vendor = u16le(u, q + 18), dtype = u16le(u, q + 20), pcode = u16le(u, q + 22);
      var rev = u[q + 24] + '.' + u[q + 25], serial = u32le(u, q + 28), nlen = u[q + 32];
      var pname = str(u, q + 33, nlen);
      var vname = (root.GM_ENIP_VENDORS && root.GM_ENIP_VENDORS[vendor]) || ('Üretici #' + vendor);
      var dname = (root.GM_ENIP_DEVICES && root.GM_ENIP_DEVICES[dtype]) || ('Tip #' + dtype);
      if (hs) {
        info(hs, 'EtherNet/IP ürün', pname + ' · rev ' + rev);
        info(hs, 'EtherNet/IP üretici', vname);
        info(hs, 'EtherNet/IP cihaz tipi', dname + ' · ürün kodu ' + pcode);
        info(hs, 'Seri no', '0x' + hx(serial, 8));
        setName(hs, pname);
      }
    }
  };

  function bacnetVals(u, p, end, n) {
    var out = [];
    while (out.length < n && p < end) {
      var b = u[p], tag = b >> 4, l = b & 7;
      p++;
      if (l === 5) { l = u[p]; p++; }
      var v = 0;
      for (var i = 0; i < l && i < 4; i++) v = v * 256 + u[p + i];
      out.push({ tag: tag, len: l, v: v });
      p += l;
    }
    return out;
  }

  AP.bacnet = function (c, u, o, end, hs, hd, ts) {
    if (end - o < 6 || u[o] !== 0x81) return;
    var fn = u[o + 1], n = o + 4;
    if (fn === 0x04) n = o + 10;
    else if (fn !== 0x0a && fn !== 0x0b) { op(c, 'BVLC 0x' + hx(fn, 2)); return; }
    if (end - n < 2 || u[n] !== 1) return;
    var ctl = u[n + 1], p = n + 2;
    if (ctl & 0x20) { p += 3 + u[p + 2]; }
    if (ctl & 0x08) { p += 3 + u[p + 2]; }
    if (ctl & 0x20) p += 1;
    if (ctl & 0x80) { op(c, 'Ağ katmanı mesajı'); return; }
    if (p >= end) return;
    var type = u[p] >> 4;
    if (type === 1) {
      var svc = u[p + 1], sname = BACNET_UNCONF[svc] || ('Unconfirmed ' + svc);
      op(c, sname);
      if (svc === 0 && u[p + 2] === 0xc4 && end - p >= 7) {
        var oid = u32(u, p + 3), inst = oid & 0x3fffff;
        var vals = bacnetVals(u, p + 7, end, 3);
        var vend = vals.length === 3 ? vals[2].v : -1;
        var vname = vend >= 0 ? ((root.GM_BACNET_VENDORS && root.GM_BACNET_VENDORS[vend]) || ('Üretici #' + vend)) : '?';
        if (hs) {
          info(hs, 'BACnet cihaz', 'instance ' + inst);
          info(hs, 'BACnet üretici', vname);
          setName(hs, 'BACnet ' + inst);
        }
      }
    } else if (type === 0 && end - p >= 4) {
      var cs = u[p + ((u[p] & 0x08) ? 5 : 3)], cname = BACNET_CONF[cs] || ('Confirmed ' + cs);
      op(c, cname);
      if (BACNET_ALERT[cs]) this.alert(cs === 20 || cs === 17 ? 'kritik' : 'uyari', 'BACnet', cname, hs ? hs.ip : '', hd ? hd.ip : '', ts);
    } else op(c, ['Confirmed', 'Unconfirmed', 'SimpleACK', 'ComplexACK', 'SegmentACK', 'Error', 'Reject', 'Abort'][type] || 'APDU');
  };

  AP.opcua = function (c, fromClient, u, o, end, hsv) {
    if (end - o < 8) return;
    var t = String.fromCharCode(u[o], u[o + 1], u[o + 2]);
    if (!/^(HEL|ACK|OPN|MSG|CLO|ERR|RHE)$/.test(t)) return;
    op(c, t);
    if (t === 'HEL' && end - o >= 32) {
      var l = u32le(u, o + 28);
      if (l > 0 && l < 512) info(hsv, 'OPC UA uç noktası', str(u, o + 32, l));
    }
  };

  // ------------------------------------------------------------------ dosya okuyucu
  function Reader(buf) {
    this.u = new Uint8Array(buf);
    this.o = 0;
    this.done = false;
    this.A = new Analysis();
    var u = this.u;
    if (u.length < 24) throw new Error('Dosya çok küçük — PCAP değil.');
    var m = u32(u, 0);
    if (m === 0xa1b2c3d4 || m === 0xa1b23c4d) { this.kind = 'pcap'; this.le = false; this.ns = m === 0xa1b23c4d; }
    else if (m === 0xd4c3b2a1 || m === 0x4d3cb2a1) { this.kind = 'pcap'; this.le = true; this.ns = m === 0x4d3cb2a1; }
    else if (m === 0x0a0d0d0a) { this.kind = 'pcapng'; }
    else throw new Error('Tanınmayan biçim. PCAP (.pcap) veya PCAPNG (.pcapng) dosyası seç.');
    this.A.meta.format = this.kind === 'pcap' ? ('pcap' + (this.ns ? ' (ns)' : '')) : 'pcapng';
    if (this.kind === 'pcap') {
      this.link = this.r32(20) & 0x0fffffff;
      this.o = 24;
    } else {
      this.ifs = [];
    }
  }
  Reader.prototype.r16 = function (o) { return this.le ? u16le(this.u, o) : u16(this.u, o); };
  Reader.prototype.r32 = function (o) { return this.le ? u32le(this.u, o) : u32(this.u, o); };

  Reader.prototype.step = function (max) {
    var u = this.u, A = this.A, n = 0;
    if (this.kind === 'pcap') {
      while (n < max) {
        if (u.length - this.o < 16) { this.done = true; break; }
        var sec = this.r32(this.o), frac = this.r32(this.o + 4), cap = this.r32(this.o + 8), orig = this.r32(this.o + 12);
        var start = this.o + 16;
        if (cap > 0x4000000 || start + cap > u.length) { A.meta.truncated = start + cap > u.length; this.done = true; break; }
        A.frame(this.link, sec + frac / (this.ns ? 1e9 : 1e6), u, start, start + cap, orig || cap);
        this.o = start + cap;
        n++;
      }
    } else {
      while (n < max) {
        if (u.length - this.o < 12) { this.done = true; break; }
        var o = this.o, type, tl;
        if (u32(u, o) === 0x0a0d0d0a) {
          var bom = u32(u, o + 8);
          if (bom === 0x1a2b3c4d) this.le = false;
          else if (bom === 0x4d3c2b1a) this.le = true;
          else { this.done = true; break; }
          this.ifs = [];
        }
        type = this.r32(o);
        tl = this.r32(o + 4);
        if (tl < 12 || o + tl > u.length) { A.meta.truncated = o + tl > u.length; this.done = true; break; }
        if (type === 1) {
          var res = 1e-6, q = o + 16, ob = o + tl - 4;
          while (ob - q >= 4) {
            var code = this.r16(q), ol = this.r16(q + 2);
            if (code === 0) break;
            if (code === 9 && ol >= 1) { var v = u[q + 4]; res = (v & 0x80) ? Math.pow(2, -(v & 0x7f)) : Math.pow(10, -v); }
            q += 4 + ((ol + 3) & ~3);
          }
          this.ifs.push({ link: this.r16(o + 8), res: res });
        } else if (type === 6 || type === 2) {
          var iid = type === 6 ? this.r32(o + 8) : this.r16(o + 8);
          var hi = this.r32(o + 12), lo = this.r32(o + 16), clen = this.r32(o + 20), olen = this.r32(o + 24);
          var itf = this.ifs[iid] || { link: 1, res: 1e-6 };
          var ds = o + 28;
          if (ds + clen <= o + tl) { A.frame(itf.link, (hi * 4294967296 + lo) * itf.res, u, ds, ds + clen, olen || clen); n++; }
        } else if (type === 3) {
          var ol2 = this.r32(o + 8), cl = Math.min(ol2, tl - 16), it0 = this.ifs[0] || { link: 1 };
          A.frame(it0.link, A.meta.end || 0, u, o + 12, o + 12 + cl, ol2);
          n++;
        }
        this.o = o + tl;
      }
    }
    return !this.done;
  };
  Reader.prototype.progress = function () { return this.u.length ? this.o / this.u.length : 1; };

  // ------------------------------------------------------------------ sonuçlandırma
  function groupOf(h) {
    if (h.v6) {
      var p = h.ip.split(':');
      return p.slice(0, 4).join(':') + '::/64';
    }
    var a = h.ip.split('.');
    return a[0] + '.' + a[1] + '.' + a[2] + '.0/24';
  }
  function osGuess(ttl) {
    if (!ttl) return '';
    if (ttl <= 64) return 'TTL≤64 · Linux/gömülü/RTOS';
    if (ttl <= 128) return 'TTL≤128 · Windows';
    return 'TTL≤255 · ağ cihazı / PLC / Unix';
  }

  function finalize(A) {
    var hosts = [], conns = [], macs = [], alerts = [], protos = [];
    Object.keys(A.macs).forEach(function (k) {
      var m = A.macs[k];
      m.ipList = Object.keys(m.ips);
      m.vlanList = Object.keys(m.vlans).map(Number);
      m.gateway = m.ipList.length > 3;
      macs.push(m);
    });
    Object.keys(A.hosts).forEach(function (k) {
      var h = A.hosts[k];
      h.macList = Object.keys(h.macs);
      h.group = groupOf(h);
      h.os = osGuess(h.ttl);
      var srv = Object.keys(h.srv), cli = Object.keys(h.cli);
      var icsSrv = srv.filter(function (x) { return isIcsLabel(x); }), icsCli = cli.filter(function (x) { return isIcsLabel(x); });
      var hasInfo = Object.keys(h.info).some(function (x) { return /EtherNet\/IP|BACnet cihaz|Modbus cihaz|S7$|PROFINET/.test(x); });
      if (icsSrv.length && icsCli.length) h.role = 'ics-both';
      else if (icsSrv.length || hasInfo) h.role = 'ics-dev';
      else if (icsCli.length) h.role = 'ics-ctl';
      else h.role = 'it';
      if (h.info['DNP3 rolü']) {
        var r = h.info['DNP3 rolü'];
        if (r.indexOf('Outstation') !== -1 && r.indexOf('Master') === -1) h.role = h.role === 'ics-ctl' ? 'ics-both' : 'ics-dev';
        if (r.indexOf('Master') !== -1 && r.indexOf('Outstation') === -1 && h.role === 'it') h.role = 'ics-ctl';
      }
      h.icsProtos = icsSrv.concat(icsCli).filter(function (x, i, a) { return a.indexOf(x) === i; });
      h.srvList = srv;
      h.cliList = cli;
      h.peerCount = Object.keys(h.peers).length;
      h.bytes = h.byOut + h.byIn;
      h.packets = h.pkOut + h.pkIn;
      h.macList.forEach(function (mm) {
        var m = A.macs[mm];
        if (!m) return;
        if (m.gateway) h.behindGateway = true;
        if (m.ipList.length === 1) {
          ['PROFINET istasyon adı', 'LLDP sistem adı', 'CDP cihaz'].forEach(function (key) { if (m.info[key]) setName(h, m.info[key]); });
          Object.keys(m.info).forEach(function (key) { info(h, key, m.info[key]); });
          if (m.info['PROFINET istasyon adı'] && h.role === 'it') h.role = 'ics-dev';
        }
      });
      if (!h.name && h.info['Modbus birim ID'] && h.role !== 'it') h.name = 'Modbus birim ' + h.info['Modbus birim ID'][0];
      hosts.push(h);
    });
    var byIp = A.hosts;
    Object.keys(A.conns).forEach(function (k) {
      var c = A.conns[k];
      c.opList = Object.keys(c.ops).map(function (n) { return [n, c.ops[n]]; }).sort(function (a, b) { return b[1] - a[1]; });
      c.gClient = byIp[c.client] ? byIp[c.client].group : '';
      c.gServer = byIp[c.server] ? byIp[c.server].group : '';
      conns.push(c);
    });
    Object.keys(A.alerts).forEach(function (k) { alerts.push(A.alerts[k]); });
    var lv = { kritik: 0, uyari: 1, bilgi: 2 };
    alerts.sort(function (a, b) { return (lv[a.level] - lv[b.level]) || (b.count - a.count); });
    Object.keys(A.protos).forEach(function (k) { var p = A.protos[k]; p.pairCount = Object.keys(p.pairs).length; delete p.pairs; protos.push(p); });
    protos.sort(function (a, b) { return b.packets - a.packets; });
    hosts.sort(function (a, b) { return b.bytes - a.bytes; });
    conns.sort(function (a, b) { return b.bytes - a.bytes; });
    macs.sort(function (a, b) { return b.frames - a.frames; });

    // gruplar arası bağlantılar (GRASSMARLIN "Inter-Group Connections" raporu)
    var ig = {};
    conns.forEach(function (c) {
      if (!c.gClient || !c.gServer || c.gClient === c.gServer) return;
      var key = c.gClient + ' → ' + c.gServer;
      var x = ig[key] || (ig[key] = { from: c.gClient, to: c.gServer, conns: 0, packets: 0, bytes: 0, protos: {} });
      x.conns++; x.packets += c.packets; x.bytes += c.bytes; x.protos[c.label] = 1;
    });
    var inter = Object.keys(ig).map(function (k) { var x = ig[k]; x.protoList = Object.keys(x.protos); delete x.protos; return x; })
      .sort(function (a, b) { return b.bytes - a.bytes; });
    var groups = {};
    hosts.forEach(function (h) { (groups[h.group] = groups[h.group] || []).push(h.ip); });

    return {
      meta: A.meta, hosts: hosts, conns: conns, macs: macs, alerts: alerts, protos: protos, inter: inter, groups: groups,
      icsCount: hosts.filter(function (h) { return h.role !== 'it'; }).length,
      icsProtoCount: protos.filter(function (p) { return p.ics; }).length
    };
  }

  function isIcsLabel(label) {
    if (/^(S7comm|Modbus|DNP3|IEC 60870|EtherNet\/IP|BACnet|OPC UA|PROFINET|S7comm-plus)/.test(label)) return true;
    for (var k in ICS_NAMES) if (ICS_NAMES[k] === label) return true;
    if (root.GM_PORTS) for (var p in root.GM_PORTS) if (root.GM_PORTS[p][0] === label && root.GM_PORTS[p][3]) return true;
    return false;
  }

  // ------------------------------------------------------------------ dış arayüz
  function parse(buf, onProgress, onDone, chunk) {
    var r;
    try { r = new Reader(buf); } catch (e) { onDone(e, null); return; }
    chunk = chunk || 4000;
    var tick = function () {
      var more;
      try { more = r.step(chunk); } catch (e) { onDone(e, null); return; }
      if (onProgress) onProgress(r.progress(), r.A.meta.packets);
      if (more) setTimeout(tick, 0);
      else onDone(null, finalize(r.A));
    };
    setTimeout(tick, 0);
  }
  function parseSync(buf) {
    var r = new Reader(buf);
    while (r.step(100000)) { /* devam */ }
    return finalize(r.A);
  }

  root.GMPcap = { parse: parse, parseSync: parseSync, portInfo: portInfo, ICS_NAMES: ICS_NAMES, IT_NAMES: IT_NAMES, isIcsLabel: isIcsLabel };
})(typeof window !== 'undefined' ? window : globalThis);
