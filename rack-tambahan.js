/* =====================================================================
   RACK-TAMBAHAN.JS  -  Perbaikan Modul 03 (rack.html)
   ---------------------------------------------------------------------
   1. Hook dikaitkan di BEAM horizontal rack (bukan di tiang)
   2. Setelah dilepas, hook dikaitkan ke tali DADA body harness
      - Rekan   : dada sisi kanan (seperti foto referensi)
      - Operator: dada kanan, terlihat di kanan bawah pandangan
   3. Pijakan grating diganti METAL PLANK berlubang (galvanis)

   CARA PASANG: di rack.html, tepat SEBELUM </body>, SESUDAH lanyard.js:
       <script src="rack-tambahan.js"></script>
   ===================================================================== */
window.RACK_TAMBAHAN = Object.assign({
  tinggiBeam:     2.0,    // tinggi beam tempat hook dikaitkan, dari lantai kerja (m)
  turunHook:      0.21,   // jarak titik tali di hook ke atas beam (sesuaikan dgn ukuran hook)
  zHookRekan:    -1.05,   // posisi hook rekan di sepanjang beam
  zHookOperator: -0.35,   // posisi hook operator di sepanjang beam
  dadaRekan:      1.25,   // tinggi kaitan di dada rekan (m dari kaki)
  waktuPindah:    0.7,    // lama hook berpindah dari beam/tangan ke dada (detik)
  plank: { lebar: 0.25, panjang: 2.8, warna: '#c9ced2' }
}, window.RACK_TAMBAHAN || {});

(function () {
  'use strict';
  var T = window.THREE, C = window.RACK_TAMBAHAN;
  function V(x, y, z) { return new T.Vector3(x, y, z); }
  function sm(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function lapor(t, x) { console.warn('[RACK-TAMBAHAN] ' + t); if (window.showErr) window.showErr(t, x); }

  var siap = typeof F_ANCHOR !== 'undefined' && typeof O_ANCHOR !== 'undefined' &&
             typeof RA !== 'undefined' && typeof H !== 'undefined' && typeof DEPTH !== 'undefined';
  if (!T || !siap) {
    lapor('rack-tambahan.js tidak cocok dengan rack.html ini', 'Pastikan memakai rack.html versi V3 (yang memakai gerakan.js).');
    return;
  }

  /* ---------- 1. titik kait pindah ke beam horizontal ---------- */
  var yKait = H + C.tinggiBeam - C.turunHook + 0.09;   // +0.09 karena rack.html menurunkan hook 0.09
  F_ANCHOR.set(RA.x1, yKait, C.zHookRekan);
  O_ANCHOR.set(RA.x1, yKait, C.zHookOperator);

  /* ---------- 3. tekstur metal plank berlubang ---------- */
  function teksturPlank() {
    var c = document.createElement('canvas'); c.width = 128; c.height = 1024;
    var x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, 128, 0);
    g.addColorStop(0, '#aeb4b8'); g.addColorStop(.12, C.plank.warna); g.addColorStop(.88, C.plank.warna); g.addColorStop(1, '#aeb4b8');
    x.fillStyle = g; x.fillRect(0, 0, 128, 1024);
    for (var n = 0; n < 900; n++) {
      x.fillStyle = 'rgba(255,255,255,' + (Math.random() * .12) + ')';
      x.fillRect(Math.random() * 128, Math.random() * 1024, 3, 3);
    }
    x.strokeStyle = 'rgba(90,96,100,.55)'; x.lineWidth = 3;
    [10, 118].forEach(function (px) { x.beginPath(); x.moveTo(px, 0); x.lineTo(px, 1024); x.stroke(); });
    for (var row = 0, y = 16; y < 1024; y += 32, row++) {
      var cols = row % 2 ? [46, 82] : [28, 64, 100];
      cols.forEach(function (cx) {
        x.globalCompositeOperation = 'source-over';
        x.fillStyle = 'rgba(70,76,80,.75)'; x.beginPath(); x.arc(cx, y, 10, 0, 7); x.fill();
        x.fillStyle = 'rgba(240,243,245,.9)'; x.beginPath(); x.arc(cx - 1, y - 1, 8.5, 0, 7); x.fill();
        x.globalCompositeOperation = 'destination-out';
        x.beginPath(); x.arc(cx, y, 6, 0, 7); x.fill();
      });
    }
    x.globalCompositeOperation = 'source-over';
    var t = new T.CanvasTexture(c); if ('colorSpace' in t) t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
    return t;
  }

  function pasangPlank(c) {
    var W = c.world;
    W.traverse(function (o) {
      var p = o.isMesh && o.geometry && o.geometry.parameters;
      if (p && Math.abs(p.width - DEPTH) < 1e-3 && Math.abs(p.height - 5.6) < 1e-3) o.visible = false;
    });
    var tx = teksturPlank();
    var lebar = C.plank.lebar, pj = C.plank.panjang;
    var flange = new T.MeshStandardMaterial({color: '#9fa6ab', metalness: .7, roughness: .4});
    var g = new T.Group(); W.add(g);
    var z0 = -0.9 - 2.8, zTot = 5.6, nSeg = Math.max(1, Math.round(zTot / pj)), segL = zTot / nSeg;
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
            var f = new T.Mesh(new T.BoxGeometry(.006, .045, segL - .02), flange);
            f.position.set(cx + k * (lebar / 2 - .009), H - .025, cz); g.add(f);
            var e = new T.Mesh(new T.BoxGeometry(lebar - .012, .045, .006), flange);
            e.position.set(cx, H - .025, cz + k * (segL / 2 - .013)); g.add(e);
          });
        }
      }
    });
  }

  /* ---------- 2. hook ke dada harness setelah dilepas ---------- */
  var S = {f: null, o: null};
  var _cp = V(0, 0, 0), _d = V(0, 0, 0);
  function pascaTick(c, dms) {
    var dt = Math.min(dms || 16, 50) / 1000, F = c.friend, R = c.rig && c.rig.object3D;
    if (!F || !R) return;
    var tinggiDR = (typeof A !== 'undefined' && A.pekerja && A.pekerja.tinggiDRing) || 1.32;

    if (!c.fHooked) {
      if (!S.f) S.f = {t: 0, dari: c.fHook.position.clone()};
      S.f.t += dt;
      var yaw = F.rotation.y, fwd = V(Math.sin(yaw), 0, Math.cos(yaw)), kanan = V(-Math.cos(yaw), 0, Math.sin(yaw));
      var dada = F.position.clone().add(V(0, C.dadaRekan, 0)).addScaledVector(fwd, .15).addScaledVector(kanan, .09);
      var pos = S.f.dari.clone().lerp(dada, sm(S.f.t / C.waktuPindah));
      var fDring = F.position.clone().add(V(0, tinggiDR, 0)).addScaledVector(fwd, -.14);
      c.fRope.step(fDring, pos, dt);
      c.placeHook(c.fHook, pos, pos.clone().add(V(0, -.2, 0)), false);
    } else S.f = null;

    var dipegang = c.state === 'opUnhook' && c.flags && c.t - (c.flags.uh || 0) < .8;
    if (!c.oHooked && !dipegang) {
      if (!S.o) S.o = {t: 0, dari: c.oHook.position.clone()};
      S.o.t += dt;
      c.cam.object3D.getWorldPosition(_cp);
      c.cam.object3D.getWorldDirection(_d); _d.negate(); _d.y = 0;
      if (_d.lengthSq() < 1e-6) _d.set(0, 0, -1); _d.normalize();
      var kn = V(-_d.z, 0, _d.x);
      var dadaO = _cp.clone().add(V(0, -.5, 0)).addScaledVector(_d, .24).addScaledVector(kn, .14);
      var posO = S.o.dari.clone().lerp(dadaO, sm(S.o.t / C.waktuPindah));
      var oDring = V(_cp.x, R.position.y + 1.25, _cp.z).add(V(.2, 0, .12));
      c.oRope.step(oDring, posO, dt);
      c.placeHook(c.oHook, posO, posO.clone().add(V(0, -.2, 0)), false);
    } else if (c.oHooked) S.o = null;
  }

  function pasang(c) {
    var hapus = [];
    c.world.traverse(function (o) { var p = o.isMesh && o.geometry && o.geometry.type === 'TorusGeometry' && o.geometry.parameters;
      if (p && Math.abs(p.radius - .07) < 1e-3 && Math.abs(p.tube - .018) < 1e-3) hapus.push(o); });
    hapus.forEach(function (o) { o.parent.remove(o); });
    pasangPlank(c);
    var asli = c.tick;
    c.tick = function (t, d) { asli.call(c, t, d); try { pascaTick(c, d); } catch (e) { console.error(e); } };
    var reset = c.reset;
    c.reset = function () { S.f = S.o = null; return reset.apply(c, arguments); };
    console.log('[RACK-TAMBAHAN] hook di beam, hook ke dada harness, metal plank aktif');
  }

  var coba = 0, tm = setInterval(function () {
    var s = document.querySelector('a-scene'), c = s && s.components && s.components.rackfall;
    if (c && c.world && c.fRope && c.fHook) { clearInterval(tm); setTimeout(function () { pasang(c); }, 100); }
    else if (++coba > 300) { clearInterval(tm); lapor('Komponen rackfall tidak ditemukan', 'rack-tambahan.js harus dipasang di rack.html.'); }
  }, 50);
})();
