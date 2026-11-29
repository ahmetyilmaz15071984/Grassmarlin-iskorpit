/*
 * Örnek (sentetik) ICS ağı kaydı üretir — uygulamayı PCAP olmadan denemek için.
 * Tüm adresler, isimler ve trafik uydurmadır; gerçek bir ağa ait değildir.
 */
(function (root) {
  'use strict';

  function B() { this.a = []; }
  B.prototype.u8 = function (v) { this.a.push(v & 255); return this; };
  B.prototype.u16 = function (v) { return this.u8(v >> 8).u8(v); };
  B.prototype.u16le = function (v) { return this.u8(v).u8(v >> 8); };
  B.prototype.u32 = function (v) { return this.u16(v >>> 16).u16(v & 0xffff); };
  B.prototype.u32le = function (v) { return this.u16le(v & 0xffff).u16le(v >>> 16); };
  B.prototype.bytes = function (arr) { for (var i = 0; i < arr.length; i++) this.u8(arr[i]); return this; };
  B.prototype.str = function (s) { for (var i = 0; i < s.length; i++) this.u8(s.charCodeAt(i)); return this; };
  B.prototype.ip = function (s) { return this.bytes(s.split('.').map(Number)); };
  B.prototype.mac = function (s) { return this.bytes(s.split(':').map(function (x) { return parseInt(x, 16); })); };

  function Cap() { this.recs = []; this.t = 1795953600; }
  Cap.prototype.add = function (frame, dt) {
    this.t += dt || 0.05;
    this.recs.push({ t: this.t, d: frame });
  };
  Cap.prototype.build = function () {
    var out = new B();
    out.u32le(0xa1b2c3d4).u16le(2).u16le(4).u32le(0).u32le(0).u32le(65535).u32le(1);
    this.recs.forEach(function (r) {
      var s = Math.floor(r.t), us = Math.round((r.t - s) * 1e6);
      out.u32le(s).u32le(us).u32le(r.d.length).u32le(r.d.length).bytes(r.d);
    });
    return new Uint8Array(out.a).buffer;
  };

  function eth(dst, src, type, payload) { return new B().mac(dst).mac(src).u16(type).bytes(payload).a; }
  function ipv4(src, dst, proto, ttl, payload) {
    return new B().u8(0x45).u8(0).u16(20 + payload.length).u16(0x1234).u16(0x4000).u8(ttl).u8(proto).u16(0)
      .ip(src).ip(dst).bytes(payload).a;
  }
  var seq = 1000;
  function tcp(sp, dp, flags, payload) {
    payload = payload || [];
    seq += payload.length + 1;
    return new B().u16(sp).u16(dp).u32(seq).u32(seq + 7).u8(0x50).u8(flags).u16(64240).u16(0).u16(0).bytes(payload).a;
  }
  function udp(sp, dp, payload) { return new B().u16(sp).u16(dp).u16(8 + payload.length).u16(0).bytes(payload).a; }

  var BC = 'ff:ff:ff:ff:ff:ff';
  var H = {
    hmi: { ip: '10.10.1.10', mac: '00:1b:21:0a:01:10', ttl: 128 },
    ews: { ip: '10.10.1.11', mac: '00:1b:21:0a:01:11', ttl: 128 },
    mb: { ip: '10.10.1.20', mac: '00:80:f4:0a:01:20', ttl: 64 },
    s7: { ip: '10.10.1.30', mac: '00:1b:1b:0a:01:30', ttl: 30 },
    cl: { ip: '10.10.1.40', mac: '00:00:bc:0a:01:40', ttl: 64 },
    ua: { ip: '10.10.1.50', mac: '00:1b:21:0a:01:50', ttl: 64 },
    gw: { ip: '10.10.1.1', mac: '00:00:0c:9f:f0:01', ttl: 255 },
    sw: { mac: '00:00:0c:aa:bb:03' },
    scada: { ip: '10.10.2.5', ttl: 128 },
    rtu: { ip: '10.10.2.50', ttl: 64 },
    rtu104: { ip: '10.10.2.60', ttl: 64 },
    bms: { ip: '10.10.3.10', ttl: 128 },
    ddc: { ip: '10.10.3.60', ttl: 64 },
    dns: { ip: '10.10.0.53', ttl: 64 },
    web: { ip: '10.10.0.20', ttl: 128 },
    ntp: { ip: '10.10.0.123', ttl: 64 }
  };
  function macOf(h) { return h.mac || H.gw.mac; }

  function demo() {
    var C = new Cap();
    var P = function (a, b, proto, l4, dt) {
      C.add(eth(macOf(b), macOf(a), 0x0800, ipv4(a.ip, b.ip, proto, a.ttl, l4)), dt);
    };
    var T = function (a, b, sp, dp, fl, pl, dt) { P(a, b, 6, tcp(sp, dp, fl, pl), dt); };
    var U = function (a, b, sp, dp, pl, dt) { P(a, b, 17, udp(sp, dp, pl), dt); };
    var i, n;

    // LLDP: OT çekirdek anahtarı
    C.add(eth('01:80:c2:00:00:0e', H.sw.mac, 0x88cc, new B()
      .u8(0x02).u8(7).u8(4).mac(H.sw.mac)
      .u8(0x04).u8(8).u8(5).str('Gi1/0/3')
      .u8(0x06).u8(2).u16(120)
      .u8(0x0a).u8(14).str('sw-ot-cekirdek')
      .u8(0x0c).u8(22).str('Endustriyel Anahtar 24')
      .u8(0x10).u8(12).u8(5).u8(1).ip('10.10.1.2').u8(2).u32(3).u8(0)
      .u16(0).a), 0.01);

    // ARP
    C.add(eth(BC, H.hmi.mac, 0x0806, new B().u16(1).u16(0x0800).u8(6).u8(4).u16(1).mac(H.hmi.mac).ip(H.hmi.ip)
      .mac('00:00:00:00:00:00').ip(H.mb.ip).a));
    C.add(eth(H.hmi.mac, H.mb.mac, 0x0806, new B().u16(1).u16(0x0800).u8(6).u8(4).u16(2).mac(H.mb.mac).ip(H.mb.ip)
      .mac(H.hmi.mac).ip(H.hmi.ip).a));

    // PROFINET DCP Identify yanıtı (S7 PLC)
    var blk = function (b, opt, sub, info, data) {
      var len = 2 + data.length;
      b.u8(opt).u8(sub).u16(len).u16(info).bytes(data);
      if (len & 1) b.u8(0);
    };
    var dcp = new B();
    blk(dcp, 2, 1, 0, new B().str('S7-300').a);
    blk(dcp, 2, 2, 0, new B().str('plc-hat1-s7').a);
    blk(dcp, 2, 3, 0, new B().u16(0x002a).u16(0x0101).a);
    blk(dcp, 1, 2, 1, new B().ip(H.s7.ip).ip('255.255.255.0').ip('10.10.1.1').a);
    C.add(eth(H.ews.mac, H.s7.mac, 0x8892, new B().u16(0xfeff).u8(5).u8(1).u32(0x1001).u16(0).u16(dcp.a.length).bytes(dcp.a).a));

    // Modbus/TCP: HMI → PLC (okuma döngüsü, cihaz kimliği, yazma)
    T(H.hmi, H.mb, 50211, 502, 0x02, []);
    T(H.mb, H.hmi, 502, 50211, 0x12, []);
    T(H.hmi, H.mb, 50211, 502, 0x10, []);
    var tid = 1;
    T(H.hmi, H.mb, 50211, 502, 0x18, new B().u16(tid++).u16(0).u16(5).u8(1).u8(0x2b).u8(0x0e).u8(1).u8(0).a);
    var objs = [['Schneider Electric'], ['BMX P34 2020'], ['v3.10']];
    var resp = new B().u8(1).u8(0x2b).u8(0x0e).u8(1).u8(1).u8(0).u8(0).u8(3);
    objs.forEach(function (o, k) { resp.u8(k).u8(o[0].length).str(o[0]); });
    T(H.mb, H.hmi, 502, 50211, 0x18, new B().u16(tid - 1).u16(0).u16(resp.a.length).bytes(resp.a).a);
    for (i = 0; i < 40; i++) {
      T(H.hmi, H.mb, 50211, 502, 0x18, new B().u16(tid).u16(0).u16(6).u8(1).u8(3).u16(100).u16(10).a, 0.5);
      var r = new B().u16(tid++).u16(0).u16(23).u8(1).u8(3).u8(20);
      for (n = 0; n < 10; n++) r.u16(200 + n * 3 + i);
      T(H.mb, H.hmi, 502, 50211, 0x18, r.a, 0.01);
    }
    T(H.hmi, H.mb, 50211, 502, 0x18, new B().u16(tid++).u16(0).u16(11).u8(1).u8(16).u16(400).u16(2).u8(4).u16(1500).u16(1).a, 2);
    T(H.mb, H.hmi, 502, 50211, 0x18, new B().u16(tid - 1).u16(0).u16(6).u8(1).u8(16).u16(400).u16(2).a);
    T(H.hmi, H.mb, 50211, 502, 0x18, new B().u16(tid++).u16(0).u16(6).u8(1).u8(6).u16(410).u16(0).a, 1);
    T(H.mb, H.hmi, 502, 50211, 0x18, new B().u16(tid - 1).u16(0).u16(3).u8(1).u8(0x86).u8(2).a);

    // S7comm: mühendislik istasyonu → Siemens PLC
    var tpkt = function (cotp, s7) { var b = new B().u8(3).u8(0).u16(4 + cotp.length + s7.length).bytes(cotp).bytes(s7); return b.a; };
    T(H.ews, H.s7, 49731, 102, 0x02, [], 3);
    T(H.s7, H.ews, 102, 49731, 0x12, []);
    T(H.ews, H.s7, 49731, 102, 0x18, tpkt([0x11, 0xe0, 0, 0, 0, 1, 0, 0xc0, 1, 0x0a, 0xc1, 2, 1, 0, 0xc2, 2, 1, 2], []));
    T(H.s7, H.ews, 102, 49731, 0x18, tpkt([0x11, 0xd0, 0, 1, 0, 1, 0, 0xc0, 1, 0x0a, 0xc1, 2, 1, 0, 0xc2, 2, 1, 2], []));
    var dt = [0x02, 0xf0, 0x80];
    var s7 = function (ros, ref, params, data) {
      var b = new B().u8(0x32).u8(ros).u16(0).u16(ref).u16(params.length).u16((data || []).length);
      if (ros === 2 || ros === 3) b.u16(0);
      return b.bytes(params).bytes(data || []).a;
    };
    T(H.ews, H.s7, 49731, 102, 0x18, tpkt(dt, s7(1, 1, [0xf0, 0, 0, 1, 0, 1, 1, 0xe0])));
    T(H.s7, H.ews, 102, 49731, 0x18, tpkt(dt, s7(3, 1, [0xf0, 0, 0, 1, 0, 1, 0, 0xf0])));
    for (i = 0; i < 25; i++) {
      T(H.ews, H.s7, 49731, 102, 0x18, tpkt(dt, s7(1, 2 + i, [0x04, 1, 0x12, 0x0a, 0x10, 2, 0, 4, 0, 1, 0x84, 0, 0, 0x50])), 0.7);
      T(H.s7, H.ews, 102, 49731, 0x18, tpkt(dt, s7(3, 2 + i, [0x04, 1], [0xff, 4, 0, 32, 0, 0, 0, i])), 0.02);
    }
    T(H.ews, H.s7, 49731, 102, 0x18, tpkt(dt, s7(1, 40, [0x05, 1, 0x12, 0x0a, 0x10, 2, 0, 2, 0, 1, 0x84, 0, 0, 0x60], [0, 4, 0, 16, 0, 1])), 4);
    T(H.ews, H.s7, 49731, 102, 0x18, tpkt(dt, s7(1, 41, [0x1a, 0, 1, 0, 0, 0, 0, 0, 9, 0x5f, 0x30, 0x38, 0x30, 0x30, 0x30, 0x30, 0x31, 0x50])), 2);
    T(H.ews, H.s7, 49731, 102, 0x18, tpkt(dt, s7(1, 42, [0x1b, 0, 1, 0, 0, 0, 0, 0, 9, 0x5f, 0x30, 0x38, 0x30, 0x30, 0x30, 0x30, 0x31, 0x50])), 0.3);

    // EtherNet/IP: HMI → ControlLogix (ListIdentity + oturum)
    U(H.hmi, { ip: '10.10.1.255', mac: BC, ttl: 128 }, 2222 + 50000, 44818, new B().u16le(0x63).u16le(0).u32le(0).u32le(0).u32(0).u32(0).u32le(0).a, 1);
    var name = '1756-L71/B LOGIX5571';
    var id = new B().u16le(1).u16(2).u16(44818).ip(H.cl.ip).u32(0).u32(0)
      .u16le(1).u16le(14).u16le(54).u8(20).u8(11).u16le(0x30).u32le(0x00c0ffee).u8(name.length).str(name).u8(3);
    var lir = new B().u16le(1).u16le(0x0c).u16le(id.a.length).bytes(id.a);
    U(H.cl, H.hmi, 44818, 52222, new B().u16le(0x63).u16le(lir.a.length).u32le(0).u32le(0).u32(0).u32(0).u32le(0).bytes(lir.a).a);
    T(H.hmi, H.cl, 50300, 44818, 0x02, [], 0.5);
    T(H.cl, H.hmi, 44818, 50300, 0x12, []);
    T(H.hmi, H.cl, 50300, 44818, 0x18, new B().u16le(0x65).u16le(4).u32le(0).u32le(0).u32(0).u32(0).u32le(0).u16le(1).u16le(0).a);
    T(H.cl, H.hmi, 44818, 50300, 0x18, new B().u16le(0x65).u16le(4).u32le(0x11223344).u32le(0).u32(0).u32(0).u32le(0).u16le(1).u16le(0).a);
    for (i = 0; i < 15; i++) {
      T(H.hmi, H.cl, 50300, 44818, 0x18, new B().u16le(0x6f).u16le(16).u32le(0x11223344).u32le(0).u32(0).u32(i).u32le(0)
        .u32le(0).u16le(5).u16le(2).u16le(0).u16le(0).u16le(0xb2).u16le(0).a, 0.6);
      T(H.cl, H.hmi, 44818, 50300, 0x18, new B().u16le(0x6f).u16le(16).u32le(0x11223344).u32le(0).u32(0).u32(i).u32le(0)
        .u32le(0).u16le(5).u16le(2).u16le(0).u16le(0).u16le(0xb2).u16le(0).a, 0.02);
    }

    // OPC UA
    var url = 'opc.tcp://10.10.1.50:4840/UA/Server';
    T(H.hmi, H.ua, 50410, 4840, 0x02, [], 1);
    T(H.ua, H.hmi, 4840, 50410, 0x12, []);
    T(H.hmi, H.ua, 50410, 4840, 0x18, new B().str('HELF').u32le(32 + url.length).u32le(0).u32le(65536).u32le(65536).u32le(0).u32le(0)
      .u32le(url.length).str(url).a);
    T(H.ua, H.hmi, 4840, 50410, 0x18, new B().str('ACKF').u32le(28).u32le(0).u32le(65536).u32le(65536).u32le(0).u32le(0).a);

    // DNP3: SCADA ana istasyonu → RTU (yönlendirici arkasında)
    var dnp = function (ctrl, dst, src, app) {
      var b = new B().u8(5).u8(0x64).u8(5 + app.length).u8(ctrl).u16le(dst).u16le(src).u16(0);
      for (var k = 0; k < app.length; k += 16) b.bytes(app.slice(k, k + 16)).u16(0);
      return b.a;
    };
    T(H.scada, H.rtu, 51000, 20000, 0x02, [], 1);
    T(H.rtu, H.scada, 20000, 51000, 0x12, []);
    for (i = 0; i < 12; i++) {
      T(H.scada, H.rtu, 51000, 20000, 0x18, dnp(0xc4, 10, 1, [0xc0 | (i & 15), 0xc0 | (i & 15), 1, 0x3c, 2, 6, 0x3c, 3, 6, 0x3c, 4, 6]), 2);
      T(H.rtu, H.scada, 20000, 51000, 0x18, dnp(0x44, 1, 10, [0xc0 | (i & 15), 0xc0 | (i & 15), 129, 0, 0]), 0.05);
    }
    T(H.scada, H.rtu, 51000, 20000, 0x18, dnp(0xc4, 10, 1, [0xcf, 0xcf, 5, 0x0c, 1, 0x17, 1, 3, 0x41, 1, 0xf4, 1, 0, 0, 0, 0, 0, 0, 0]), 3);
    T(H.rtu, H.scada, 20000, 51000, 0x18, dnp(0x44, 1, 10, [0xcf, 0xcf, 129, 0, 0]), 0.05);

    // IEC 60870-5-104: SCADA → trafo merkezi RTU
    T(H.scada, H.rtu104, 51100, 2404, 0x02, [], 1);
    T(H.rtu104, H.scada, 2404, 51100, 0x12, []);
    T(H.scada, H.rtu104, 51100, 2404, 0x18, [0x68, 4, 0x07, 0, 0, 0]);
    T(H.rtu104, H.scada, 2404, 51100, 0x18, [0x68, 4, 0x0b, 0, 0, 0]);
    T(H.scada, H.rtu104, 51100, 2404, 0x18, [0x68, 14, 0, 0, 0, 0, 100, 1, 6, 0, 1, 0, 0, 0, 0, 0x14]);
    for (i = 0; i < 10; i++) {
      T(H.rtu104, H.scada, 2404, 51100, 0x18, [0x68, 14, (i * 2) & 255, 0, 2, 0, 1, 1, 20, 0, 1, 0, 0xe8 + i, 3, 0, i & 1], 0.03);
    }
    T(H.scada, H.rtu104, 51100, 2404, 0x18, [0x68, 14, 2, 0, 20, 0, 45, 1, 6, 0, 1, 0, 0xd1, 7, 0, 1], 5);
    T(H.rtu104, H.scada, 2404, 51100, 0x18, [0x68, 14, 20, 0, 4, 0, 45, 1, 7, 0, 1, 0, 0xd1, 7, 0, 1], 0.05);

    // BACnet/IP: bina otomasyonu
    var bv = function (fn, body) { return new B().u8(0x81).u8(fn).u16(4 + body.length).bytes(body).a; };
    U(H.bms, { ip: '10.10.3.255', ttl: 128 }, 47808, 47808, bv(0x0b, [1, 0x20, 0xff, 0xff, 0, 0xff, 0x10, 0x08]), 2);
    U(H.ddc, { ip: '10.10.3.255', ttl: 64 }, 47808, 47808, bv(0x0b, [1, 0x20, 0xff, 0xff, 0, 0xff, 0x10, 0x00, 0xc4, 0x02, 0x00, 0x0b, 0xb9, 0x22, 0x05, 0xc4, 0x91, 0x03, 0x21, 0x05]), 0.1);
    for (i = 0; i < 8; i++) {
      U(H.bms, H.ddc, 47808, 47808, bv(0x0a, [1, 4, 0x00, 0x05, i, 0x0c, 0x0c, 0x00, 0x00, 0x00, 0x01, 0x19, 0x55]), 1.5);
      U(H.ddc, H.bms, 47808, 47808, bv(0x0a, [1, 0, 0x30, i, 0x0c, 0x0c, 0x00, 0x00, 0x00, 0x01, 0x19, 0x55, 0x3e, 0x44, 0x41, 0xb4, 0, 0, 0x3f]), 0.03);
    }
    U(H.bms, H.ddc, 47808, 47808, bv(0x0a, [1, 4, 0x00, 0x05, 9, 0x0f, 0x0c, 0x00, 0x80, 0x00, 0x02, 0x19, 0x55, 0x3e, 0x44, 0x41, 0xa0, 0, 0, 0x3f, 0x49, 8]), 3);

    // IEC 61850 GOOSE
    var gcb = 'IED1LD0/LLN0$GO$gcbTrip';
    var gp = new B().u8(0x61).u8(2 + gcb.length + 4).u8(0x80).u8(gcb.length).str(gcb).u8(0x81).u8(2).u16(2000);
    C.add(eth('01:0c:cd:01:00:01', '00:50:c2:4f:90:11', 0x88b8, new B().u16(1).u16(8 + gp.a.length).u16(0).u16(0).bytes(gp.a).a), 1);

    // BT trafiği: DNS, HTTPS, NTP, RDP (BT → OT)
    for (i = 0; i < 6; i++) {
      U(H.hmi, H.dns, 53000 + i, 53, new B().u16(i).u16(0x0100).u16(1).u16(0).u16(0).u16(0).a, 3);
      U(H.dns, H.hmi, 53, 53000 + i, new B().u16(i).u16(0x8180).u16(1).u16(1).u16(0).u16(0).a, 0.01);
    }
    T(H.ews, H.web, 49800, 443, 0x02, [], 1);
    T(H.web, H.ews, 443, 49800, 0x12, []);
    for (i = 0; i < 10; i++) {
      T(H.ews, H.web, 49800, 443, 0x18, new Array(120).fill(0x17), 0.2);
      T(H.web, H.ews, 443, 49800, 0x18, new Array(900).fill(0x17), 0.02);
    }
    U(H.s7, H.ntp, 123, 123, new Array(48).fill(0).map(function (x, k) { return k ? 0 : 0x23; }), 1);
    U(H.ntp, H.s7, 123, 123, new Array(48).fill(0).map(function (x, k) { return k ? 0 : 0x24; }), 0.01);
    T(H.web, H.hmi, 50999, 3389, 0x02, [], 2);
    T(H.hmi, H.web, 3389, 50999, 0x12, []);
    for (i = 0; i < 20; i++) {
      T(H.web, H.hmi, 50999, 3389, 0x18, new Array(200).fill(3), 0.3);
      T(H.hmi, H.web, 3389, 50999, 0x18, new Array(1200).fill(3), 0.02);
    }
    return C.build();
  }

  root.GMDemo = { build: demo };
})(typeof window !== 'undefined' ? window : globalThis);
