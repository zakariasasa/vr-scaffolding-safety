/* =====================================================================
   RACK-TAMBAHAN.JS  -  Perbaikan Modul 03 (rack.html)   V4
   ---------------------------------------------------------------------
   1. Sling webbing kuning (girth hitch) di beam + scaffold hook baja
   2. Setelah dilepas, hook dikaitkan ke tali DADA body harness rekan,
      menempel pada tulang dada sehingga ikut setiap gerakan pekerja
   3. Pijakan grating diganti METAL PLANK berlubang (galvanis)
   4. Lanyard operator (hook, absorber merah) tidak tampil di depan kamera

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
  majuDada:       0.12,   // jarak hook ke depan dari tengah badan (m)
  lebarDada:      0.08,   // jarak hook ke kiri/kanan dari tengah dada (m)
  waktuPindah:    0.7,    // lama hook berpindah ke dada (detik)
  sembunyikanLanyardOperator: true,  // hook & absorber operator tidak tampil di depan kamera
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
  var E = 0.11;
  var HOOK_KE_LOOP = E + 0.155 - 0.028;
  var MH = {
    alu:   new T.MeshStandardMaterial({color: '#8e959b', metalness: .85, roughness: .33}),
    gelap: new T.MeshStandardMaterial({color: '#5d6369', metalness: .85, roughness: .4}),
    rivet: new T.MeshStandardMaterial({color: '#d5d9dc', metalness: .95, roughness: .2})
  };
  (function () {
    var c = cv(64, 128), x = c.getContext('2d'); x.fillStyle = '#bba57f'; x.fillRect(0, 0, 64, 128);
    for (var y = 0; y < 128; y += 4) { x.fillStyle = 'rgba(90,70,40,.35)'; x.fillRect(0, y, 64, 1); }
    MH.sleeve = new T.MeshStandardMaterial({map: tex(c), roughness: .9});
  })();
  function ext(shape, mat, d) {
    var g = new T.ExtrudeGeometry(shape, {depth: d, bevelEnabled: true, bevelThickness: .003, bevelSize: .003, bevelSegments: 2, curveSegments: 28});
    g.translate(0, 0, -d / 2); return new T.Mesh(g, mat);
  }
  function buatHook() {
    var g = new T.Group(), inner = new T.Group(); g.add(inner);
    inner.rotation.y = Math.PI / 2;
    inner.scale.setScalar(C.ukuranHook);
    var cy = E + .155;
    var s = new T.Shape();
    s.moveTo(-.024, E + .03); s.lineTo(-.046, cy - .01);
    s.absarc(0, cy, .046, Math.PI, -.45, true);
    s.absarc(0, cy, .028, -.45, Math.PI, false);
    s.lineTo(-.028, cy - .01); s.lineTo(-.006, E + .04); s.closePath();
    inner.add(ext(s, MH.alu, .012));
    var h = new T.Shape();
    h.moveTo(-.026, E); h.lineTo(.018, E); h.lineTo(.02, E + .06); h.quadraticCurveTo(.0, E + .075, -.024, E + .05); h.closePath();
    inner.add(ext(h, MH.alu, .016));
    var lv = new T.Mesh(new T.BoxGeometry(.012, .085, .02), MH.gelap); lv.position.set(-.038, E + .095, 0); lv.rotation.z = -.2; inner.add(lv);
    var gate = new T.Group(); gate.position.set(.014, E + .058, 0); inner.add(gate);
    var tip = V(.028 * Math.cos(-.45), cy + .028 * Math.sin(-.45), 0), d = tip.sub(gate.position), L = d.length();
    var gb = new T.Mesh(new T.BoxGeometry(.014, L, .015), MH.gelap);
    gb.position.set(d.x / 2, d.y / 2, 0); gb.rotation.z = Math.atan2(-d.x, d.y); gate.add(gb);
    for (var i = 0; i < 4; i++) {
      var r = new T.Mesh(new T.BoxGeometry(.017, .004, .017), MH.alu);
      r.position.set(d.x * (.2 + i * .12), d.y * (.2 + i * .12), 0); r.rotation.z = gb.rotation.z; gate.add(r);
    }
    [[-.008, E + .02], [.014, E + .058], [-.034, E + .12]].forEach(function (p) {
      var rv = new T.Mesh(new T.CylinderGeometry(.0045, .0045, .026, 12), MH.rivet); rv.rotation.x = Math.PI / 2; rv.position.set(p[0], p[1], 0); inner.add(rv);
    });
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
    [-.024, .024].forEach(function (dz, i) {
      var r = i ? 1.0 : 1.06;
      g.add(pita([V(.018, -.15, dz), V(.044 * r, -.095, dz), V(.043 * r, .0, dz), V(.036 * r, .086 * r, dz), V(0, .094 * r, dz),
                  V(-.036 * r, .086 * r, dz), V(-.043 * r, .0, dz), V(-.044 * r, -.095, dz), V(-.018, -.15, dz)], w, th, Z));
    });
    [0, 1].forEach(function (k) {
      var y0 = -.15 - k * .028, pts = [];
      for (var a = 0; a < 14; a++) { var t = a / 14 * Math.PI * 2; pts.push(V(Math.cos(t) * .028, y0 + Math.sin(t * 2) * .004, Math.sin(t) * .05)); }
      g.add(pita(pts, .032, th, Y, true));
    });
    var yTop = -.19, yU = -L + .03;
    var pts = [V(-.006, yTop, 0), V(-.007, (yTop + yU) / 2, .003), V(-.009, yU + .02, 0), V(-.016, yU, 0),
               V(-.01, yU - .02, 0), V(0, yU - .026, 0), V(.01, yU - .02, 0), V(.016, yU, 0), V(.009, yU + .02, 0), V(.007, (yTop + yU) / 2, -.003), V(.006, yTop, 0)];
    g.add(pita(pts, w * .92, th, Z));
    var lc = cv(64, 128), lx = lc.getContext('2d'); lx.fillStyle = '#1e1f21'; lx.fillRect(0, 0, 64, 128);
    lx.fillStyle = '#9aa0a6'; for (var r2 = 14; r2 < 118; r2 += 10) lx.fillRect(10, r2, 30 + (r2 % 3) * 7, 3);
    var hitam = new T.MeshStandardMaterial({color: '#1e1f21'});
    var lab = new T.Mesh(new T.BoxGeometry(.006, .075, .042), [hitam, new T.MeshStandardMaterial({map: tex(lc), roughness: .7}), hitam, hitam, hitam, hitam]);
    lab.position.set(-.011, yTop - .07, 0); g.add(lab);
    g.traverse(function (o) { o.frustumCulled = false; });
    return g;
  }

  var yLoop = H + C.tinggiBeam - C.panjangSling + .006;
  var yKait = yLoop - HOOK_KE_LOOP * C.ukuranHook + 0.09;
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

  /* ================= TITIK KAIT DI DADA (menempel tulang dada) ================= */
  var DADA = null, _q = new T.Quaternion(), _qb = new T.Quaternion();
  function tulangDada(F) {
    if (!F.rig || !window.GERAKAN) return null;
    var L = GERAKAN.lengkapi(F.rig);
    return (L.spines && L.spines.length) ? L.spines[L.spines.length - 1] : (L.head && L.head.parent) || null;
  }
  function siapkanDada(F) {
    if (DADA && DADA.model === F.model) return DADA;
    var bone = tulangDada(F); if (!bone) return null;
    var R = F.rig, simpan = R.bones.map(function (b) { return b.quaternion.clone(); }), y0 = R.root.position.y;
    R.bones.forEach(function (b, i) { b.quaternion.copy(R.rest[i]); });
    if (R._baseY !== undefined) R.root.position.y = R._baseY;
    F.updateMatrixWorld(true);
    var yaw = F.rotation.y, fwd = V(Math.sin(yaw), 0, Math.cos(yaw)), kanan = V(-Math.cos(yaw), 0, Math.sin(yaw));
    var qHook = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw + Math.PI / 2);   // bidang hook menghadap depan pekerja
    bone.getWorldQuaternion(_qb);
    var rel = _qb.clone().invert().multiply(qHook);
    var buat = function (k) {
      var p = F.position.clone().add(V(0, C.dadaRekan - HOOK_KE_LOOP * C.ukuranHook, 0)).addScaledVector(fwd, C.majuDada).addScaledVector(kanan, k * C.lebarDada);
      return {lokal: bone.worldToLocal(p), rel: rel};
    };
    DADA = {model: F.model, bone: bone, kanan: buat(1), kiri: buat(-1)};
    R.bones.forEach(function (b, i) { b.quaternion.copy(simpan[i]); });
    R.root.position.y = y0; F.updateMatrixWorld(true);
    return DADA;
  }
  function titikDada(F, sisi) {
    var D = siapkanDada(F);
    if (!D) {   // cadangan tanpa tulang
      var yaw = F.rotation.y, fwd = V(Math.sin(yaw), 0, Math.cos(yaw)), kn = V(-Math.cos(yaw), 0, Math.sin(yaw));
      return {pos: F.position.clone().add(V(0, C.dadaRekan - HOOK_KE_LOOP * C.ukuranHook, 0)).addScaledVector(fwd, C.majuDada).addScaledVector(kn, (sisi === 'kanan' ? 1 : -1) * C.lebarDada),
              quat: new T.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw + Math.PI / 2)};
    }
    D.bone.updateWorldMatrix(true, false);
    var t = D[sisi];
    return {pos: D.bone.localToWorld(t.lokal.clone()), quat: D.bone.getWorldQuaternion(new T.Quaternion()).multiply(t.rel)};
  }

  /* ================= HOOK: di sling / pindah ke dada ================= */
  var S = {f: null}, _cp = V(0, 0, 0);
  function tegak(c, h, pos, buka) { c.placeHook(h, pos, pos.clone().add(V(0, -.3, 0)), buka); h.quaternion.identity(); }
  function sembunyikanOperator(c) {
    var r = c.oRope; if (!r) return;
    ['abs', 'karabiner', 'webA', 'webB', 'hook2'].forEach(function (k) { if (r[k]) r[k].visible = false; });
    if (r.kaki2) r.kaki2.tampil(false);
    if (!c.oHooked) { c.oHook.visible = false; if (r.kaki1) r.kaki1.tampil(false); else if (r.mesh && r.mesh.isObject3D) r.mesh.visible = false; }
  }
  function pascaTick(c, dms) {
    var dt = Math.min(dms || 16, 50) / 1000, F = c.friend, R = c.rig && c.rig.object3D;
    if (!F || !R) return;
    var tinggiDR = (typeof A !== 'undefined' && A.pekerja && A.pekerja.tinggiDRing) || 1.32;
    var yaw = F.rotation.y, fwd = V(Math.sin(yaw), 0, Math.cos(yaw));
    var fDring = F.position.clone().add(V(0, tinggiDR, 0)).addScaledVector(fwd, -.14);

    // ----- hook utama rekan -----
    if (!c.fHooked) {
      if (!S.f) S.f = {t: 0, dari: c.fHook.position.clone(), qDari: c.fHook.quaternion.clone()};
      S.f.t += dt;
      var tk = titikDada(F, 'kanan'), k = sm(S.f.t / C.waktuPindah);
      var pos = S.f.dari.clone().lerp(tk.pos, k);
      c.fRope.step(fDring, pos, dt);
      c.fHook.position.copy(pos); c.fHook.quaternion.copy(S.f.qDari).slerp(tk.quat, k);
    } else { S.f = null; tegak(c, c.fHook, F_ANCHOR.clone().add(V(0, -.09, 0)), false); }

    // ----- hook ke-2 rekan (double lanyard) selalu di dada kiri -----
    var r2 = c.fRope;
    if (r2 && r2.kaki2 && r2.hook2) {
      var tk2 = titikDada(F, 'kiri');
      r2.parkir = false;
      r2.kaki2.step(r2.kaki2.p[0].clone(), tk2.pos, dt);
      r2.hook2.position.copy(tk2.pos); r2.hook2.quaternion.copy(tk2.quat);
    }

    // ----- operator -----
    if (c.oHooked) tegak(c, c.oHook, O_ANCHOR.clone().add(V(0, -.09, 0)), c.state === 'opUnhook' && c.unhookK > .35);
    if (C.sembunyikanLanyardOperator) {
      var dipegang = c.state === 'opUnhook' && c.flags && c.t - (c.flags.uh || 0) < .8;
      sembunyikanOperator(c);
      if (dipegang && !c.oHooked) c.oHook.visible = true;     // tetap terlihat saat masih di tangan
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
    [c.fRope, c.oRope].forEach(function (r) { if (r && r.hook2) r.hook2 = gantiHook(r.hook2); });
    var asli = c.tick;
    c.tick = function (t, d) { asli.call(c, t, d); try { pascaTick(c, d); } catch (e) { console.error(e); } };
    var reset = c.reset;
    c.reset = function () { S.f = null; return reset.apply(c, arguments); };
    console.log('[RACK-TAMBAHAN] V4: hook menempel di dada (ikut tulang), lanyard operator disembunyikan, metal plank aktif');
  }

  window.RACK_TAMBAHAN_API = {buatHook: buatHook, buatSling: buatSling};
  var coba = 0, tm = setInterval(function () {
    var s = document.querySelector('a-scene'), c = s && s.components && s.components.rackfall;
    if (c && c.world && c.fRope && c.fHook) { clearInterval(tm); setTimeout(function () { pasang(c); }, 300); }
    else if (++coba > 300) { clearInterval(tm); lapor('Komponen rackfall tidak ditemukan', 'rack-tambahan.js harus dipasang di rack.html.'); }
  }, 50);
})();
