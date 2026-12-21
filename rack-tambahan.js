/* =====================================================================
   RACK-TAMBAHAN.JS  -  Perbaikan Modul 03 (rack.html) - VERSI REVISI
   ---------------------------------------------------------------------
   Pembaruan Visual Webbing Sling & Hook Body Harness (Sesuai Referensi):
   1. Sling Webbing Kuning: 
      - Lilitan Girth Hitch kotak presisi mengikuti penampang beam,
        bukan bentuk elips, lengkap dengan simpul jerat (choke knot).
      - Tekstur weave nilon kuning dengan pola jahitan bar-tack hitam
        silang (box-X stitch), jahitan penguat ganda, dan label inspeksi.
      - Loop bawah diperkuat tempat hook menggantung.
   2. Hook Body Harness:
      - Desain Scaffold Hook / Snap Hook baja galvanis besar (double-action)
        dengan tuas pengunci di punggung, gerendel pegas, dan pin poros.
      - Sambungan lanyard tali anyaman putih dengan selongsong jahitan (whipping).
   3. Pijakan grating diganti METAL PLANK berlubang (galvanis).

   CARA PASANG: di rack.html, tepat SEBELUM </body>, SESUDAH lanyard.js:
       <script src="rack-tambahan.js"></script>
   ===================================================================== */
window.RACK_TAMBAHAN = Object.assign({
  tinggiBeam:     2.0,    // tinggi beam tempat sling dililit, dari lantai kerja (m)
  panjangSling:   0.38,   // panjang sling kuning dari beam ke loop bawah (m)
  panjangHook:    0.24,   // panjang hook dari mata (atas) ke ujung tali (bawah) (m)
  zHookRekan:    -1.05,   // posisi sling rekan di sepanjang beam
  zHookOperator: -0.35,   // posisi sling operator di sepanjang beam
  dadaRekan:      1.25,   // tinggi kaitan di dada rekan (m dari kaki)
  waktuPindah:    0.7,    // lama hook berpindah ke dada (detik)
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

  /* ---------- 1. titik kait: di bawah sling pada beam ---------- */
  var yKait = H + C.tinggiBeam - C.panjangSling - C.panjangHook + 0.09;
  F_ANCHOR.set(RA.x1, yKait, C.zHookRekan);
  O_ANCHOR.set(RA.x1, yKait, C.zHookOperator);

  /* ---------- 1b. tekstur webbing sling nilon kuning ---------- */
  function teksturSling() {
    var c = document.createElement('canvas'); c.width = 128; c.height = 512;
    var x = c.getContext('2d');
    
    // Warna dasar kuning cerah polyester webbing
    x.fillStyle = '#eec217'; x.fillRect(0, 0, 128, 512);
    
    // Serat tenun nilon vertikal halus
    for (var i = 0; i < 128; i += 3) {
      x.fillStyle = (i % 6 === 0) ? 'rgba(140,105,0,0.18)' : 'rgba(255,235,100,0.14)';
      x.fillRect(i, 0, 1.5, 512);
    }
    
    // Garis tepi tenunan nilon (border webbing)
    x.fillStyle = '#b89004';
    x.fillRect(0, 0, 8, 512); x.fillRect(120, 0, 8, 512);
    x.fillStyle = '#222222';
    x.fillRect(7, 0, 2, 512); x.fillRect(119, 0, 2, 512);
    
    // Pola jahitan bar-tack penguat hitam (heavy-duty zig-zag & cross box)
    x.fillStyle = '#181818';
    x.strokeStyle = '#181818';
    x.lineWidth = 2.5;

    // Jahitan zig-zag penguat pada strip
    for (var y = 20; y < 490; y += 14) {
      x.beginPath();
      x.moveTo(22, y); x.lineTo(106, y + 6);
      x.lineTo(22, y + 12); x.stroke();
    }
    
    // Area jahitan bar-tack hitam tebal (box stitching) di zona sambungan
    for (var b = 60; b <= 380; b += 110) {
      x.fillStyle = 'rgba(15,15,15,0.92)';
      x.fillRect(20, b, 88, 38);
      // Detail benang silang bar-tack
      x.strokeStyle = '#ddcc33'; x.lineWidth = 2;
      x.beginPath();
      x.moveTo(22, b + 2); x.lineTo(106, b + 36);
      x.moveTo(106, b + 2); x.lineTo(22, b + 36);
      x.stroke();
    }

    // Label Inspeksi Keselamatan (Safety Inspection Tag)
    x.fillStyle = '#ffffff'; x.fillRect(14, 210, 100, 65);
    x.strokeStyle = '#1a3a68'; x.lineWidth = 1.5; x.strokeRect(15, 211, 98, 63);
    x.fillStyle = '#1a3a68'; x.fillRect(15, 211, 98, 14);
    
    x.fillStyle = '#ffffff'; x.font = 'bold 8px Arial'; x.fillText('WEBBING SLING', 22, 221);
    x.fillStyle = '#181818'; x.font = '6px Arial';
    x.fillText('EN 354 / CE 0120', 20, 236);
    x.fillText('CAP: 22 kN / 100 kg', 20, 246);
    x.fillText('DATE: 2025 - INSP OK', 20, 256);
    x.fillText('SERIAL: WS-24089', 20, 266);

    var t = new T.CanvasTexture(c);
    if ('colorSpace' in t) t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  }

  var MSL = null;

  /* ---------- 1c. pembuatan webbing sling (girth hitch) ---------- */
  function buatSling(W, z) {
    if (!MSL) MSL = new T.MeshStandardMaterial({map: teksturSling(), roughness: .82, metalness: 0.05, side: T.DoubleSide});
    var g = new T.Group(), L = C.panjangSling;
    g.position.set(RA.x1, H + C.tinggiBeam, z); W.add(g);

    // 1. Lilitan pembungkus beam persegi (penampang balok beam rack)
    // Dimensi beam: lebar ~0.11m, tinggi ~0.16m
    var bW = 0.125, bH = 0.165, rCorner = 0.015, tebal = 0.007, lebarStrap = 0.048;
    
    var sh = new T.Shape();
    sh.moveTo(-bW/2 + rCorner, bH/2);
    sh.lineTo(bW/2 - rCorner, bH/2);
    sh.quadraticCurveTo(bW/2, bH/2, bW/2, bH/2 - rCorner);
    sh.lineTo(bW/2, -bH/2 + rCorner);
    sh.quadraticCurveTo(bW/2, -bH/2, bW/2 - rCorner, -bH/2);
    sh.lineTo(-bW/2 + rCorner, -bH/2);
    sh.quadraticCurveTo(-bW/2, -bH/2, -bW/2, -bH/2 + rCorner);
    sh.lineTo(-bW/2, bH/2 - rCorner);
    sh.quadraticCurveTo(-bW/2, bH/2, -bW/2 + rCorner, bH/2);

    var hole = new T.Path();
    var iW = bW - tebal*2, iH = bH - tebal*2, ir = rCorner - tebal*0.5;
    hole.moveTo(-iW/2 + ir, iH/2);
    hole.lineTo(iW/2 - ir, iH/2);
    hole.quadraticCurveTo(iW/2, iH/2, iW/2, iH/2 - ir);
    hole.lineTo(iW/2, -iH/2 + ir);
    hole.quadraticCurveTo(iW/2, -iH/2, iW/2 - ir, -iH/2);
    hole.lineTo(-iW/2 + ir, -iH/2);
    hole.quadraticCurveTo(-iW/2, -iH/2, -iW/2, -iH/2 + ir);
    hole.lineTo(-iW/2, iH/2 - ir);
    hole.quadraticCurveTo(-iW/2, iH/2, -iW/2 + ir, iH/2);
    sh.holes.push(hole);

    // Extrude lilitan ganda pada beam (girth hitch wrap)
    [0, 0.045].forEach(function (dz) {
      var extGeom = new T.ExtrudeGeometry(sh, {depth: lebarStrap, bevelEnabled: false, curveSegments: 24});
      var ring = new T.Mesh(extGeom, MSL);
      ring.position.z = dz - lebarStrap * 0.5;
      g.add(ring);
    });

    // 2. Simpul pengikat / jeratan (girth hitch choke knot) tepat di bawah beam
    var knot = new T.Group();
    var knotBase = new T.Mesh(new T.BoxGeometry(0.085, 0.055, 0.065), MSL);
    knotBase.position.set(0, -bH/2 - 0.015, 0);
    knot.add(knotBase);

    // Overlap strap horizontal lilitan simpul
    var knotWrap = new T.Mesh(new T.BoxGeometry(0.095, 0.03, 0.075), MSL);
    knotWrap.position.set(0, -bH/2 - 0.035, 0);
    knotWrap.rotation.z = 0.12;
    knot.add(knotWrap);
    g.add(knot);

    // 3. Badan strap turun (dobel strap / folded webbing)
    var yStart = -bH/2 - 0.04;
    var yEnd = -L + 0.025;
    var len = Math.abs(yStart - yEnd);

    [-0.011, 0.011].forEach(function (dx, i) {
      var m = MSL.clone(); m.map = MSL.map.clone(); m.map.needsUpdate = true;
      m.map.repeat.set(1, len * 3);
      var strap = new T.Mesh(new T.BoxGeometry(lebarStrap, len, 0.007), m);
      strap.position.set(dx, yStart - len / 2, i ? 0.003 : -0.003);
      strap.rotation.z = i ? 0.015 : -0.015;
      g.add(strap);
    });

    // Jahitan penguat tebal (bar-tack reinforcement)
    var btMat = new T.MeshStandardMaterial({color: '#1a1a1a', roughness: 0.9});
    var bt1 = new T.Mesh(new T.BoxGeometry(lebarStrap * 0.95, 0.05, 0.018), btMat);
    bt1.position.set(0, yStart - 0.035, 0);
    g.add(bt1);

    var bt2 = new T.Mesh(new T.BoxGeometry(lebarStrap * 0.95, 0.04, 0.018), btMat);
    bt2.position.set(0, yStart - len * 0.4, 0);
    g.add(bt2);

    // 4. Label Inspeksi Keamanan (Safety tag)
    var tagMat = new T.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.8,
      metalness: 0.0
    });
    var tag = new T.Mesh(new T.BoxGeometry(0.038, 0.055, 0.012), tagMat);
    tag.position.set(0, yStart - len * 0.65, 0.006);
    g.add(tag);

    // 5. Loop bawah tempat menggantung hook (reinforced eye loop)
    var eyeShape = new T.Shape();
    eyeShape.absellipse(0, 0, 0.028, 0.042, 0, Math.PI * 2);
    var eyeHole = new T.Path();
    eyeHole.absellipse(0, 0, 0.018, 0.028, 0, Math.PI * 2, true);
    eyeShape.holes.push(eyeHole);

    var loopGeom = new T.ExtrudeGeometry(eyeShape, {depth: 0.018, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.001, curveSegments: 20});
    var loop = new T.Mesh(loopGeom, MSL);
    loop.position.set(0, yEnd - 0.015, -0.009);
    g.add(loop);

    g.traverse(function (o) { o.frustumCulled = false; });
    return g;
  }

  /* ---------- 1d. Pembuatan Scaffold Hook Baja Galvanis (Double-Action) ---------- */
  function remodelHook(hookGroup) {
    if (!hookGroup) return;
    // Bersihkan anak mesh lama bawaan rack.html
    while (hookGroup.children.length > 0) {
      hookGroup.remove(hookGroup.children[0]);
    }

    var matSteel = new T.MeshStandardMaterial({
      color: '#b2b8bd',
      metalness: 0.88,
      roughness: 0.24,
      side: T.DoubleSide
    });
    var matLanyard = new T.MeshStandardMaterial({
      color: '#eaeaea',
      roughness: 0.85,
      metalness: 0.05
    });
    var matStitch = new T.MeshStandardMaterial({
      color: '#2a2a2a',
      roughness: 0.9
    });

    // 1. Badan & Lengkungan Scaffold Hook
    var hShape = new T.Shape();
    hShape.moveTo(0, 0);
    hShape.quadraticCurveTo(0.04, 0.01, 0.052, 0.04);   // lengkung bawah dekat mata
    hShape.quadraticCurveTo(0.065, 0.11, 0.058, 0.17);  // punggung (spine) bawah
    hShape.quadraticCurveTo(0.045, 0.25, 0.01, 0.285);  // puncak lengkungan atas
    hShape.quadraticCurveTo(-0.03, 0.295, -0.055, 0.24); // hidung kait (nose tip)
    hShape.lineTo(-0.062, 0.20);                        // ujung hidung
    hShape.lineTo(-0.042, 0.185);                       // dalam hidung
    hShape.quadraticCurveTo(-0.022, 0.245, 0.008, 0.235);
    hShape.quadraticCurveTo(0.032, 0.19, 0.03, 0.12);   // dalam punggung
    hShape.quadraticCurveTo(0.028, 0.05, 0.012, 0.02);
    hShape.lineTo(0, 0);

    var hookMesh = new T.Mesh(
      new T.ExtrudeGeometry(hShape, {depth: 0.022, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, curveSegments: 24}),
      matSteel
    );
    hookMesh.position.set(-0.014, -0.05, -0.011);
    hookGroup.add(hookMesh);

    // 2. Mata kait (eyelet) bagian bawah
    var eye = new T.Mesh(new T.TorusGeometry(0.018, 0.007, 12, 24), matSteel);
    eye.position.set(-0.014, -0.05, 0);
    eye.rotation.x = Math.PI / 2;
    hookGroup.add(eye);

    // Pin pivot mata kait
    var pin = new T.Mesh(new T.CylinderGeometry(0.005, 0.005, 0.026, 12), matSteel);
    pin.position.set(-0.014, -0.05, 0);
    pin.rotation.x = Math.PI / 2;
    hookGroup.add(pin);

    // 3. Tuas pengunci punggung & Gerendel Depan (Double-Action Gate)
    var gate = new T.Group();
    var gateBody = new T.Mesh(new T.BoxGeometry(0.012, 0.135, 0.014), matSteel);
    gateBody.position.set(-0.036, 0.11, 0);
    gateBody.rotation.z = -0.34;
    gate.add(gateBody);

    // Mekanisme engsel gerendel
    var hinge = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 0.018, 12), matSteel);
    hinge.position.set(-0.02, 0.045, 0);
    hinge.rotation.x = Math.PI / 2;
    gate.add(hinge);
    hookGroup.add(gate);

    // Tuas rilis belakang di punggung (back locking lever)
    var lever = new T.Mesh(new T.BoxGeometry(0.011, 0.145, 0.016), matSteel);
    lever.position.set(0.043, 0.095, 0);
    lever.rotation.z = 0.11;
    hookGroup.add(lever);

    // 4. Selongsong anyaman putih (whipped protective sleeve) di bawah mata hook
    var sleeve = new T.Mesh(new T.CylinderGeometry(0.013, 0.013, 0.065, 16), matLanyard);
    sleeve.position.set(-0.014, -0.085, 0);
    hookGroup.add(sleeve);

    // Jahitan hitam/warna penguat pada selongsong pelindung
    [-0.012, 0.0, 0.012].forEach(function (dy) {
      var ring = new T.Mesh(new T.TorusGeometry(0.0135, 0.002, 8, 16), matStitch);
      ring.position.set(-0.014, -0.085 + dy, 0);
      ring.rotation.x = Math.PI / 2;
      hookGroup.add(ring);
    });

    // 5. Tali Lanyard anyaman putih yang tersambung ke bawah
    var ropeGeom = new T.CylinderGeometry(0.009, 0.009, 0.18, 12);
    var rope = new T.Mesh(ropeGeom, matLanyard);
    rope.position.set(-0.014, -0.19, 0);
    hookGroup.add(rope);

    hookGroup.traverse(function (o) { o.frustumCulled = false; });
  }

  /* ---------- 3. metal plank ---------- */
  function teksturPlank() {
    var c = document.createElement('canvas'); c.width = 128; c.height = 1024;
    var x = c.getContext('2d');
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
    var t = new T.CanvasTexture(c); if ('colorSpace' in t) t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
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

  /* ---------- 2. hook menggantung lurus di sling / pindah ke dada ---------- */
  var S = {f: null, o: null}, _cp = V(0, 0, 0), _d = V(0, 0, 0);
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
    } else {
      S.f = null;
      c.placeHook(c.fHook, F_ANCHOR.clone().add(V(0, -.09, 0)), F_ANCHOR.clone().add(V(0, -.3, 0)), false);
    }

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
    } else if (c.oHooked) {
      S.o = null;
      var buka = c.state === 'opUnhook' && c.unhookK > .35;
      c.placeHook(c.oHook, O_ANCHOR.clone().add(V(0, -.09, 0)), O_ANCHOR.clone().add(V(0, -.3, 0)), buka);
    }
  }

  function pasang(c) {
    var hapus = [];
    c.world.traverse(function (o) { var p = o.isMesh && o.geometry && o.geometry.type === 'TorusGeometry' && o.geometry.parameters;
      if (p && Math.abs(p.radius - .07) < 1e-3 && Math.abs(p.tube - .018) < 1e-3) hapus.push(o); });
    hapus.forEach(function (o) { o.parent.remove(o); });
    
    pasangPlank(c);
    buatSling(c.world, C.zHookRekan); 
    buatSling(c.world, C.zHookOperator);

    // Tingkatkan visual model hook rekan dan operator ke model Scaffold Hook
    remodelHook(c.fHook);
    remodelHook(c.oHook);

    var asli = c.tick;
    c.tick = function (t, d) { asli.call(c, t, d); try { pascaTick(c, d); } catch (e) { console.error(e); } };
    var reset = c.reset;
    c.reset = function () { S.f = S.o = null; return reset.apply(c, arguments); };
    console.log('[RACK-TAMBAHAN] sling di beam (girth hitch), scaffold hook diperbarui, metal plank aktif');
  }

  var coba = 0, tm = setInterval(function () {
    var s = document.querySelector('a-scene'), c = s && s.components && s.components.rackfall;
    if (c && c.world && c.fRope && c.fHook) { clearInterval(tm); setTimeout(function () { pasang(c); }, 100); }
    else if (++coba > 300) { clearInterval(tm); lapor('Komponen rackfall tidak ditemukan', 'rack-tambahan.js harus dipasang di rack.html.'); }
  }, 50);
})();
