/* =====================================================================
   RACK-TAMBAHAN.JS  -  Perbaikan Modul 03 (rack.html)   V3
   ---------------------------------------------------------------------
   1. Sling webbing kuning (girth hitch) di beam + scaffold hook baja
      digantung di loop sling (sesuai referensi desain)
   2. Setelah dilepas, hook dikaitkan ke tali DADA body harness
   3. Pijakan grating diganti METAL PLANK berlubang (galvanis)

   CARA PASANG: di rack.html, tepat SEBELUM </body>, SESUDAH lanyard.js:
       <script src="rack-tambahan.js"></script>
   ===================================================================== */
window.RACK_TAMBAHAN = Object.assign({
  tinggiBeam:     2.0,    // tinggi beam tempat sling dililit, dari lantai kerja (m)
  panjangSling:   0.34,   // panjang sling dari tengah beam ke ujung loop bawah (m)
  ukuranHook:     1.0,    // skala scaffold hook
  zHookRekan:    -1.05,   // posisi sling rekan di sepanjang beam
  zHookOperator: -0.35,   // posisi sling operator di sepanjang beam
  dadaRekan:      1.33,   // tinggi tali dada (chest strap) harness rekan (m dari kaki)
  sembunyikanHookOperator: true, // hook operator tidak ditampilkan di depan kamera
  waktuPindah:    0.7,    // lama hook berpindah ke dada (detik)
  plank: { lebar: 0.25, panjang: 2.8, warna: '#c9ced2' }
}, window.RACK_TAMBAHAN || {});

(function () {
  'use strict';
  var T = window.THREE, C = window.RACK_TAMBAHAN;
  function V(x, y, z) { return new T.Vector3(x, y, z); }
  function sm(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function lapor(t, x) { console.warn('[RACK-TAMBAHAN] ' + t); if (window.showErr) window.showErr(t, x); }
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c) { var t = new T.CanvasTexture(c); if ('colorSpace' in t) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; }

  var siap = typeof F_ANCHOR !== 'undefined' && typeof O_ANCHOR !== 'undefined' &&
             typeof RA !== 'undefined' && typeof H !== 'undefined' && typeof DEPTH !== 'undefined';
  if (!T || !siap) {
    lapor('rack-tambahan.js tidak cocok dengan rack.html ini', 'Pastikan memakai rack.html versi V3 (yang memakai gerakan.js).');
    return;
  }

  /* ================= SCAFFOLD HOOK ================= */
  var E = 0.11;                         // tinggi mata hook di atas ujung tali (selongsong)
  var HOOK_KE_LOOP = E + 0.155 - 0.028; // jarak ujung tali -> sisi dalam lengkung atas (m, skala 1)
  var MH = {
    alu:   new T.MeshStandardMaterial({color: '#8e959b', metalness: .85, roughness: .33}),
    gelap: new T.MeshStandardMaterial({color: '#5d6369', metalness: .85, roughness: .4}),
    rivet: new T.MeshStandardMaterial({color: '#d5d9dc', metalness: .95, roughness: .2})
  };
  (function () {                        // selongsong tali (lilitan benang krem)
    var c = cv(64, 128), x = c.getContext('2d'); x.fillStyle = '#bba57f'; x.fillRect(0, 0, 64, 128);
    for (var y = 0; y < 128; y += 4) { x.fillStyle = 'rgba(90,70,40,.35)'; x.fillRect(0, y, 64, 1); }
    MH.sleeve = new T.MeshStandardMaterial({map: tex(c), roughness: .9});
  })();
  function ext(shape, mat, d) {
    var g = new T.ExtrudeGeometry(shape, {depth: d, bevelEnabled: true, bevelThickness: .003, bevelSize: .003, bevelSegments: 2, curveSegments: 28});
    g.translate(0, 0, -d / 2); var m = new T.Mesh(g, mat); m.castShadow = true; return m;
  }
  function buatHook() {
    var g = new T.Group(), inner = new T.Group(); g.add(inner);
    inner.rotation.y = Math.PI / 2;     // bidang hook menghadap operator, tegak lurus loop sling
    inner.scale.setScalar(C.ukuranHook);
    var cy = E + .155;
    // badan "C" (punggung + lengkung + ujung)
    var s = new T.Shape();
    s.moveTo(-.024, E + .03); s.lineTo(-.046, cy - .01);
    s.absarc(0, cy, .046, Math.PI, -.45, true);
    s.absarc(0, cy, .028, -.45, Math.PI, false);
    s.lineTo(-.028, cy - .01); s.lineTo(-.006, E + .04); s.closePath();
    inner.add(ext(s, MH.alu, .012));
    // rumah bawah (housing)
    var h = new T.Shape();
    h.moveTo(-.026, E); h.lineTo(.018, E); h.lineTo(.02, E + .06); h.quadraticCurveTo(.0, E + .075, -.024, E + .05); h.closePath();
    inner.add(ext(h, MH.alu, .016));
    // tuas pengaman di punggung
    var lv = new T.Mesh(new T.BoxGeometry(.012, .085, .02), MH.gelap); lv.position.set(-.038, E + .095, 0); lv.rotation.z = -.2; inner.add(lv);
    // gate (tuas pengunci) dari housing ke ujung hook
    var gate = new T.Group(); gate.position.set(.014, E + .058, 0); inner.add(gate);
    var tip = V(.028 * Math.cos(-.45), cy + .028 * Math.sin(-.45), 0), d = tip.sub(gate.position), L = d.length();
    var gb = new T.Mesh(new T.BoxGeometry(.014, L, .015), MH.gelap);
    gb.position.set(d.x / 2, d.y / 2, 0); gb.rotation.z = Math.atan2(-d.x, d.y); gate.add(gb);
    for (var i = 0; i < 4; i++) {        // gerigi pegangan gate
      var r = new T.Mesh(new T.BoxGeometry(.017, .004, .017), MH.alu);
      r.position.set(d.x * (.2 + i * .12), d.y * (.2 + i * .12), 0); r.rotation.z = gb.rotation.z; gate.add(r);
    }
    [[-.008, E + .02], [.014, E + .058], [-.034, E + .12]].forEach(function (p) {
      var rv = new T.Mesh(new T.CylinderGeometry(.0045, .0045, .026, 12), MH.rivet); rv.rotation.x = Math.PI / 2; rv.position.set(p[0], p[1], 0); inner.add(rv);
    });
    // mata swivel + selongsong tali
    var eye = new T.Mesh(new T.TorusGeometry(.011, .0045, 8, 16), MH.alu); eye.position.set(-.004, E - .006, 0); inner.add(eye);
    var sl = new T.Mesh(new T.CylinderGeometry(.013, .015, E - .02, 14), MH.sleeve); sl.position.set(-.004, (E - .02) / 2, 0); inner.add(sl);
    g.gate = gate;
    g.traverse(function (o) { o.frustumCulled = false; });
    return g;
  }

  /* ================= SLING WEBBING ================= */
  function teksturWebbing() {
    var c = cv(64, 256), x = c.getContext('2d');
    x.fillStyle = '#f0c21a'; x.fillRect(0, 0, 64, 256);
    for (var i = 0; i < 64; i += 3) { x.fillStyle = 'rgba(150,105,0,.16)'; x.fillRect(i, 0, 1, 256); }
    for (var y = 0; y < 256; y += 4) { x.fillStyle = 'rgba(255,240,170,.12)'; x.fillRect(0, y, 64, 2); }
    x.fillStyle = 'rgba(120,85,0,.5)'; x.fillRect(0, 0, 3, 256); x.fillRect(61, 0, 3, 256);
    x.fillStyle = '#1d1d1d';
    [11, 53].forEach(function (px) { for (var yy = 0; yy < 256; yy += 14) x.fillRect(px - 1, yy, 3, 8); });
    return tex(c);
  }
  var MW = null;
  /* pita pipih mengikuti kurva: lebar searah fungsi arahLebar(p) */
  function pita(pts, lebar, tebal, arahLebar, tutup) {
    var crv = new T.CatmullRomCurve3(pts, !!tutup), N = Math.max(24, pts.length * 10), Lp = crv.getLength();
    var pos = [], uv = [], idx = [];
    for (var i = 0; i <= N; i++) {
      var t = i / N, p = crv.getPointAt(t), tg = crv.getTangentAt(t);
      var b = arahLebar(p).clone(); b.addScaledVector(tg, -b.dot(tg)); if (b.lengthSq() < 1e-8) b.set(0, 0, 1); b.normalize();
      var n = new T.Vector3().crossVectors(tg, b).normalize(), v = t * Lp / .2;
      [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(function (k) {
        pos.push(p.x + b.x * k[0] * lebar / 2 + n.x * k[1] * tebal / 2, p.y + b.y * k[0] * lebar / 2 + n.y * k[1] * tebal / 2, p.z + b.z * k[0] * lebar / 2 + n.z * k[1] * tebal / 2);
        uv.push(k[0] < 0 ? 0 : 1, v);
      });
      if (i < N) { var a = i * 4, c2 = (i + 1) * 4;
        for (var f = 0; f < 4; f++) { var f2 = (f + 1) % 4; idx.push(a + f, c2 + f, a + f2, a + f2, c2 + f, c2 + f2); } }
    }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    var m = new T.Mesh(g, MW); m.frustumCulled = false; return m;
  }
  function buatSling(W, z) {
    if (!MW) MW = new T.MeshStandardMaterial({map: teksturWebbing(), roughness: .82, side: T.DoubleSide});
    var g = new T.Group(), L = C.panjangSling, w = .046, th = .004;
    g.position.set(RA.x1, H + C.tinggiBeam, z); W.add(g);
    var Z = function () { return V(0, 0, 1); }, Y = function () { return V(0, 1, 0); };
    // lilitan 2 lapis melewati atas beam (beam ±0.035 x ±0.08)
    [-.024, .024].forEach(function (dz, i) {
      var r = i ? 1.0 : 1.06;
      g.add(pita([V(.018, -.15, dz), V(.044 * r, -.095, dz), V(.043 * r, .0, dz), V(.036 * r, .086 * r, dz), V(0, .094 * r, dz),
                  V(-.036 * r, .086 * r, dz), V(-.043 * r, .0, dz), V(-.044 * r, -.095, dz), V(-.018, -.15, dz)], w, th, Z));
    });
    // simpul girth hitch (pita melingkar di bawah beam, 2 lilitan)
    [0, 1].forEach(function (k) {
      var y0 = -.15 - k * .028, pts = [];
      for (var a = 0; a < 14; a++) { var t = a / 14 * Math.PI * 2; pts.push(V(Math.cos(t) * .028, y0 + Math.sin(t * 2) * .004, Math.sin(t) * .05)); }
      g.add(pita(pts, .032, th, Y, true));
    });
    // dua lapis strap turun + loop bawah (U)
    var yTop = -.19, yU = -L + .03;
    var pts = [V(-.006, yTop, 0), V(-.007, (yTop + yU) / 2, .003), V(-.009, yU + .02, 0), V(-.016, yU, 0),
               V(-.01, yU - .02, 0), V(0, yU - .026, 0), V(.01, yU - .02, 0), V(.016, yU, 0), V(.009, yU + .02, 0), V(.007, (yTop + yU) / 2, -.003), V(.006, yTop, 0)];
    g.add(pita(pts, w * .92, th, Z));
    // label hitam
    var lc = cv(64, 128), lx = lc.getContext('2d'); lx.fillStyle = '#1e1f21'; lx.fillRect(0, 0, 64, 128);
    lx.fillStyle = '#9aa0a6'; for (var r2 = 14; r2 < 118; r2 += 10) lx.fillRect(10, r2, 30 + (r2 % 3) * 7, 3);
    var lab = new T.Mesh(new T.BoxGeometry(.006, .075, .042), [new T.MeshStandardMaterial({color: '#1e1f21'}), new T.MeshStandardMaterial({color: '#1e1f21'}),
      new T.MeshStandardMaterial({color: '#1e1f21'}), new T.MeshStandardMaterial({color: '#1e1f21'}), new T.MeshStandardMaterial({color: '#1e1f21'}), new T.MeshStandardMaterial({color: '#1e1f21'})]);
    lab.material[1] = new T.MeshStandardMaterial({map: tex(lc), roughness: .7});
    lab.position.set(-.011, yTop - .07, 0); g.add(lab);
    g.loopBawah = yU - .026 + th / 2;   // sisi dalam bawah loop (lokal)
    return g;
  }

  /* titik kait (ujung tali di bawah hook) dihitung dari sling */
  var yLoop = H + C.tinggiBeam - C.panjangSling + .004 + .002;
  var yKait = yLoop - HOOK_KE_LOOP * C.ukuranHook + 0.09;   // +0.09: rack.html menurunkan hook 0.09
  F_ANCHOR.set(RA.x1, yKait, C.zHookRekan);
  O_ANCHOR.set(RA.x1, yKait, C.zHookOperator);

  /* ================= METAL PLANK ================= */
  function teksturPlank() {
    var c = cv(128, 1024), x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, 128, 0);
    g.addColorStop(0, '#aeb4b8'); g.addColorStop(.12, C.plank.warna); g.addColorStop(.88, C.plank.warna); g.addColorStop(1, '#aeb4b8');
    x.fillStyle = g; x.fillRect(0, 0, 128, 1024);
    for (var n = 0; n < 900; n++) { x.fillStyle = 'rgba(255,255,255,' + (Math.random() * .12) + ')'; x.fillRect(Math.random() * 128, Math.random() * 1024, 3, 3); }
    x.strokeStyle = 'rgba(90,96,100,.55)'; x.lineWidth = 3;
    [10, 118].forEach(function (px) { x.beginPath(); x.moveTo(px, 0); x.lineTo(px, 1024); x.stroke(); });
    for (var row = 0, y = 16; y < 1024; y += 32, row++) {
      (row % 2 ? [46, 82] : [28, 64, 100]).forEach(function (cx) {
        x.globalCompositeOperation = 'source-over';
        x.fillStyle = 'rgba(70,76,80,.75)'; x.beginPath(); x.arc(cx, y, 10, 0, 7); x.fill();
        x.fillStyle = 'rgba(240,243,245,.9)'; x.beginPath(); x.arc(cx - 1, y - 1, 8.5, 0, 7); x.fill();
        x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(cx, y, 6, 0, 7); x.fill();
      });
    }
    x.globalCompositeOperation = 'source-over';
    return tex(c);
  }
  function pasangPlank(c) {
    var W = c.world;
    W.traverse(function (o) { var p = o.isMesh && o.geometry && o.geometry.parameters;
      if (p && Math.abs(p.width - DEPTH) < 1e-3 && Math.abs(p.height - 5.6) < 1e-3) o.visible = false; });
    var tx = teksturPlank(), lebar = C.plank.lebar, pj = C.plank.panjang;
    var flange = new T.MeshStandardMaterial({color: '#9fa6ab', metalness: .7, roughness: .4});
    var g = new T.Group(); W.add(g);
    var z0 = -3.7, zTot = 5.6, nSeg = Math.max(1, Math.round(zTot / pj)), segL = zTot / nSeg;
    var mat = new T.MeshStandardMaterial({map: tx, metalness: .55, roughness: .42, alphaTest: .5, side: T.DoubleSide});
    tx.repeat.set(1, segL / 2);
    [RA, (typeof RB !== 'undefined' ? RB : null)].forEach(function (r) {
      if (!r) return;
      var n = Math.floor(DEPTH / lebar), sisa = (DEPTH - n * lebar) / 2;
      for (var i = 0; i < n; i++) {
        var cx = r.x0 + sisa + lebar * (i + .5);
        for (var s = 0; s < nSeg; s++) {
          var cz = z0 + segL * (s + .5);
          var top = new T.Mesh(new T.PlaneGeometry(lebar - .012, segL - .02), mat);
          top.rotation.x = -Math.PI / 2; top.position.set(cx, H - .002, cz); g.add(top);
          [-1, 1].forEach(function (k) {
            var f = new T.Mesh(new T.BoxGeometry(.006, .045, segL - .02), flange); f.position.set(cx + k * (lebar / 2 - .009), H - .025, cz); g.add(f);
            var e = new T.Mesh(new T.BoxGeometry(lebar - .012, .045, .006), flange); e.position.set(cx, H - .025, cz + k * (segL / 2 - .013)); g.add(e);
          });
        }
      }
    });
  }

  /* ================= HOOK: di sling / pindah ke dada ================= */
  var S = {f: null, o: null}, _cp = V(0, 0, 0), _d = V(0, 0, 0);
  function tegak(c, h, pos, buka) { c.placeHook(h, pos, pos.clone().add(V(0, -.3, 0)), buka); h.quaternion.identity(); }
  function pascaTick(c, dms) {
    var dt = Math.min(dms || 16, 50) / 1000, F = c.friend, R = c.rig && c.rig.object3D;
    if (!F || !R) return;
    var tinggiDR = (typeof A !== 'undefined' && A.pekerja && A.pekerja.tinggiDRing) || 1.32;

    if (!c.fHooked) {
      if (!S.f) S.f = {t: 0, dari: c.fHook.position.clone()};
      S.f.t += dt;
      var yaw = F.rotation.y, fwd = V(Math.sin(yaw), 0, Math.cos(yaw)), kanan = V(-Math.cos(yaw), 0, Math.sin(yaw));
      var dada = F.position.clone().add(V(0, C.dadaRekan - HOOK_KE_LOOP * C.ukuranHook, 0)).addScaledVector(fwd, .16).addScaledVector(kanan, .08);
      var pos = S.f.dari.clone().lerp(dada, sm(S.f.t / C.waktuPindah));
      c.fRope.step(F.position.clone().add(V(0, tinggiDR, 0)).addScaledVector(fwd, -.14), pos, dt);
      tegak(c, c.fHook, pos, false); c.fHook.rotation.y = yaw;
    } else { S.f = null; tegak(c, c.fHook, F_ANCHOR.clone().add(V(0, -.09, 0)), false); }

    // hook ke-2 rekan (double lanyard) dikaitkan di tali dada kiri, bukan di pundak
    var r2 = c.fRope;
    if (r2 && r2.kaki2 && r2.hook2) {
      var yw = F.rotation.y, fw = V(Math.sin(yw), 0, Math.cos(yw)), kr = V(Math.cos(yw), 0, -Math.sin(yw));
      var p2 = F.position.clone().add(V(0, C.dadaRekan - HOOK_KE_LOOP * C.ukuranHook, 0)).addScaledVector(fw, .16).addScaledVector(kr, .08);
      r2.parkir = false;
      r2.kaki2.step(r2.kaki2.p[0].clone(), p2, dt);
      tegak(c, r2.hook2, p2, false); r2.hook2.rotation.y = yw;
    }

    var dipegang = c.state === 'opUnhook' && c.flags && c.t - (c.flags.uh || 0) < .8;
    if (C.sembunyikanHookOperator) {
      var r3 = c.oRope;
      if (r3 && r3.hook2) r3.hook2.visible = false;           // hook ke-2 di depan operator
      if (r3 && r3.kaki2) r3.kaki2.tampil(false);
      if (!c.oHooked && !dipegang) { c.oHook.visible = false; return; }   // setelah dilepas
    }
    if (!c.oHooked && !dipegang) {
      if (!S.o) S.o = {t: 0, dari: c.oHook.position.clone()};
      S.o.t += dt;
      c.cam.object3D.getWorldPosition(_cp);
      c.cam.object3D.getWorldDirection(_d); _d.negate(); _d.y = 0;
      if (_d.lengthSq() < 1e-6) _d.set(0, 0, -1); _d.normalize();
      var kn = V(-_d.z, 0, _d.x);
      var dadaO = _cp.clone().add(V(0, -.68, 0)).addScaledVector(_d, .24).addScaledVector(kn, .14);
      var posO = S.o.dari.clone().lerp(dadaO, sm(S.o.t / C.waktuPindah));
      c.oRope.step(V(_cp.x, R.position.y + 1.25, _cp.z).add(V(.2, 0, .12)), posO, dt);
      tegak(c, c.oHook, posO, false); c.oHook.rotation.y = Math.atan2(_d.x, _d.z) + Math.PI / 2;
    } else if (c.oHooked) {
      S.o = null;
      tegak(c, c.oHook, O_ANCHOR.clone().add(V(0, -.09, 0)), c.state === 'opUnhook' && c.unhookK > .35);
    }
  }

  function gantiHook(lama) {
    var baru = buatHook();
    if (lama && lama.parent) { lama.parent.add(baru); lama.parent.remove(lama); }
    return baru;
  }
  function pasang(c) {
    var hapus = [];
    c.world.traverse(function (o) { var p = o.isMesh && o.geometry && o.geometry.type === 'TorusGeometry' && o.geometry.parameters;
      if (p && Math.abs(p.radius - .07) < 1e-3 && Math.abs(p.tube - .018) < 1e-3) hapus.push(o); });
    hapus.forEach(function (o) { o.parent.remove(o); });
    pasangPlank(c);
    buatSling(c.world, C.zHookRekan); buatSling(c.world, C.zHookOperator);
    c.fHook = gantiHook(c.fHook); c.oHook = gantiHook(c.oHook);
    if (!c.fHook.parent) c.world.add(c.fHook); if (!c.oHook.parent) c.world.add(c.oHook);
    [c.fRope, c.oRope].forEach(function (r) { if (r && r.hook2) r.hook2 = gantiHook(r.hook2); });   // hook ke-2 (lanyard.js)
    var asli = c.tick;
    c.tick = function (t, d) { asli.call(c, t, d); try { pascaTick(c, d); } catch (e) { console.error(e); } };
    var reset = c.reset;
    c.reset = function () { S.f = S.o = null; return reset.apply(c, arguments); };
    console.log('[RACK-TAMBAHAN] sling webbing + scaffold hook, hook ke dada harness, metal plank aktif');
  }

  window.RACK_TAMBAHAN_API = {buatHook: buatHook, buatSling: buatSling};
  var coba = 0, tm = setInterval(function () {
    var s = document.querySelector('a-scene'), c = s && s.components && s.components.rackfall;
    if (c && c.world && c.fRope && c.fHook) { clearInterval(tm); setTimeout(function () { pasang(c); }, 300); }
    else if (++coba > 300) { clearInterval(tm); lapor('Komponen rackfall tidak ditemukan', 'rack-tambahan.js harus dipasang di rack.html.'); }
  }, 50);
})();
