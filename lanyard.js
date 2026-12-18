/* =====================================================================
   LANYARD.JS  -  Double lanyard + energy absorber + scaffold hook
   ---------------------------------------------------------------------
   Meniru lanyard asli:
     - Tali tambang putih terpilin dengan garis biru (3 strand)
     - 2 kaki tali (double lanyard / Y), ujung dibungkus sleeve merah
     - 2 scaffold hook baja besar (rebar hook) dengan tuas pengunci
     - Energy absorber (pack merah) di dekat badan
     - Karabiner screw-lock di D-ring punggung harness

   CARA PASANG di rack.html: tambahkan tepat sebelum </body>
       <script src="lanyard.js"></script>
   ===================================================================== */
window.LANYARD = Object.assign({
  panjangTali:   1.2,    // panjang tiap kaki tali (meter)
  tebalTali:     0.013,  // jari-jari tali (meter)
  ukuranHook:    1.0,    // skala scaffold hook (1 = ukuran asli ~24 cm)
  panjangAbsorber: 0.24  // panjang pack energy absorber (meter)
}, window.LANYARD || {});

(function () {
  'use strict';
  var T = window.THREE;
  if (!T) return;
  var CFG = window.LANYARD;
  var V = function (x, y, z) { return new T.Vector3(x, y, z); };

  /* ---------------- tekstur ---------------- */
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c) { var t = new T.CanvasTexture(c); if ('colorSpace' in t) t.colorSpace = T.SRGBColorSpace; return t; }

  // tali tambang putih 3-strand dengan garis biru
  function teksturTali() {
    var c = cv(256, 64), x = c.getContext('2d');
    x.fillStyle = '#eef0f2'; x.fillRect(0, 0, 256, 64);
    for (var i = -64; i < 320; i += 21) {                       // pilinan diagonal
      var g = x.createLinearGradient(i, 0, i + 21, 64);
      g.addColorStop(0, 'rgba(120,130,140,.45)'); g.addColorStop(.35, 'rgba(255,255,255,0)');
      g.addColorStop(.7, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(120,130,140,.45)');
      x.fillStyle = g; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 21, 0); x.lineTo(i + 21 + 32, 64); x.lineTo(i + 32, 64); x.fill();
    }
    x.fillStyle = '#1f36c9';                                    // garis biru (tracer)
    for (var j = 0; j < 256; j += 42) { x.beginPath(); x.moveTo(j, 18); x.lineTo(j + 9, 18); x.lineTo(j + 20, 40); x.lineTo(j + 11, 40); x.fill(); }
    var t = tex(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  }
  // label energy absorber
  function teksturAbsorber() {
    var c = cv(128, 256), x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, 128, 0);
    g.addColorStop(0, '#c9333c'); g.addColorStop(.5, '#f0646a'); g.addColorStop(1, '#c9333c');
    x.fillStyle = g; x.fillRect(0, 0, 128, 256);
    x.fillStyle = 'rgba(255,255,255,.88)'; x.fillRect(22, 40, 84, 170);
    x.fillStyle = '#b3141b'; x.fillRect(22, 40, 84, 14);
    x.save(); x.translate(64, 125); x.rotate(-Math.PI / 2);
    x.fillStyle = '#1b1b1b'; x.font = 'bold 15px Arial'; x.textAlign = 'center';
    x.fillText('ENERGY ABSORBER', 0, 5); x.restore();
    x.fillStyle = '#555'; for (var i = 0; i < 6; i++) x.fillRect(30, 62 + i * 22, 20, 2);
    x.fillStyle = '#d61f26'; x.fillRect(30, 188, 68, 14);
    return tex(c);
  }

  var MAT = {
    tali: new T.MeshStandardMaterial({map: teksturTali(), roughness: .85, metalness: 0}),
    baja: new T.MeshStandardMaterial({color: '#9aa0a6', metalness: .9, roughness: .32}),
    bajaGelap: new T.MeshStandardMaterial({color: '#5f656b', metalness: .9, roughness: .4}),
    merah: new T.MeshStandardMaterial({color: '#d0222a', roughness: .7}),
    absorber: new T.MeshStandardMaterial({map: teksturAbsorber(), roughness: .6}),
    perak: new T.MeshStandardMaterial({color: '#d7dbde', metalness: .95, roughness: .2})
  };

  /* ---------------- scaffold hook (rebar hook) ----------------
     Titik (0,0,0) = ujung yang tersambung ke tali; hook mengarah ke +Y */
  function buatHook() {
    var s = CFG.ukuranHook, g = new T.Group(), inner = new T.Group(); g.add(inner); inner.scale.setScalar(s);
    // badan hook: bentuk "J" besar
    var sh = new T.Shape();
    sh.moveTo(-.022, 0); sh.lineTo(.022, 0); sh.lineTo(.026, .14);
    sh.absarc(-.028, .17, .054, -.6, Math.PI * 1.02, false);
    sh.lineTo(-.096, .12); sh.lineTo(-.072, .12);
    sh.absarc(-.028, .17, .03, Math.PI * 1.02, -.6, true);
    sh.lineTo(.004, .14); sh.lineTo(-.008, .03); sh.lineTo(-.022, .03); sh.closePath();
    var geo = new T.ExtrudeGeometry(sh, {depth: .012, bevelEnabled: true, bevelThickness: .003, bevelSize: .003, bevelSegments: 2, curveSegments: 20});
    geo.translate(0, 0, -.006);
    var body = new T.Mesh(geo, MAT.baja); inner.add(body);
    // tuas pengunci (gate) - berputar membuka
    var gate = new T.Group(); gate.position.set(-.084, .118, 0); inner.add(gate);
    var lev = new T.Mesh(new T.BoxGeometry(.012, .105, .014), MAT.bajaGelap); lev.position.set(.04, -.045, 0); lev.rotation.z = -.72; gate.add(lev);
    // tuas pengaman belakang + paku keling
    var bl = new T.Mesh(new T.BoxGeometry(.014, .08, .016), MAT.bajaGelap); bl.position.set(-.004, .07, -.004); inner.add(bl);
    [[0, .03], [-.004, .1], [-.084, .118]].forEach(function (p) {
      var r = new T.Mesh(new T.CylinderGeometry(.005, .005, .024, 10), MAT.perak); r.rotation.x = Math.PI / 2; r.position.set(p[0], p[1], 0); inner.add(r);
    });
    // mata hook + sleeve merah tempat tali
    var eye = new T.Mesh(new T.TorusGeometry(.016, .006, 8, 16), MAT.baja); eye.position.y = -.008; inner.add(eye);
    var sl = new T.Mesh(new T.CylinderGeometry(.019, .016, .07, 12), MAT.merah); sl.position.y = -.055; inner.add(sl);
    g.gate = gate;
    g.traverse(function (o) { o.frustumCulled = false; });
    return g;
  }

  /* karabiner screw-lock di D-ring */
  function buatKarabiner() {
    var g = new T.Group();
    var k = new T.Mesh(new T.TorusGeometry(.03, .0055, 8, 22), MAT.perak); k.scale.set(.75, 1.25, 1); g.add(k);
    var sc = new T.Mesh(new T.CylinderGeometry(.009, .009, .028, 10), MAT.baja); sc.position.set(.022, 0, 0); g.add(sc);
    return g;
  }

  /* ---------------- satu kaki tali (verlet) ---------------- */
  function Kaki(scene, n, len) {
    this.n = n; this.seg = len / (n - 1); this.init = false;
    this.p = []; this.o = [];
    for (var i = 0; i < n; i++) { this.p.push(V(0, -i * .05, 0)); this.o.push(V(0, -i * .05, 0)); }
    this.mat = MAT.tali.clone(); this.mat.map = MAT.tali.map.clone(); this.mat.map.needsUpdate = true;
    this.mat.map.repeat.set(len * 22, 1);
    this.geo = null; this.mesh = new T.Mesh(new T.BufferGeometry(), this.mat); this.mesh.frustumCulled = false; scene.add(this.mesh);
    this.sleeve = new T.Mesh(new T.CylinderGeometry(.02, .02, .06, 12), MAT.merah); this.sleeve.frustumCulled = false; scene.add(this.sleeve);
  }
  Kaki.prototype.reset = function (a, b) {
    for (var i = 0; i < this.n; i++) { var k = i / (this.n - 1); this.p[i].lerpVectors(a, b, k); this.p[i].y -= Math.sin(Math.PI * k) * .25; this.o[i].copy(this.p[i]); }
    this.init = true;
  };
  Kaki.prototype.step = function (a, b, dt) {
    if (!this.init) this.reset(a, b || a.clone().add(V(.05, -this.seg * (this.n - 1) * .8, .05)));
    var g = -9.8 * dt * dt, i, it;
    for (i = 0; i < this.n; i++) {
      var p = this.p[i], o = this.o[i], vx = (p.x - o.x) * .95, vy = (p.y - o.y) * .95, vz = (p.z - o.z) * .95;
      o.copy(p); p.x += vx; p.y += vy + g; p.z += vz;
    }
    for (it = 0; it < 14; it++) {
      this.p[0].copy(a); if (b) this.p[this.n - 1].copy(b);
      for (i = 0; i < this.n - 1; i++) {
        var p1 = this.p[i], p2 = this.p[i + 1], d = p2.clone().sub(p1), L = d.length() || 1e-6, diff = (L - this.seg) / L * .5;
        var fix1 = i === 0, fix2 = (i + 1 === this.n - 1) && b;
        if (!fix1) p1.addScaledVector(d, diff * (fix2 ? 2 : 1));
        if (!fix2) p2.addScaledVector(d, -diff * (fix1 ? 2 : 1));
      }
    }
    this.p[0].copy(a); if (b) this.p[this.n - 1].copy(b);
    var old = this.geo;
    this.geo = new T.TubeGeometry(new T.CatmullRomCurve3(this.p), this.n * 3, CFG.tebalTali, 7, false);
    this.mesh.geometry = this.geo; if (old) old.dispose();
    // sleeve merah di pangkal kaki (dekat absorber)
    var d0 = this.p[1].clone().sub(this.p[0]).normalize();
    this.sleeve.position.copy(this.p[0]).addScaledVector(d0, .035);
    this.sleeve.quaternion.setFromUnitVectors(V(0, 1, 0), d0);
  };
  Kaki.prototype.tampil = function (v) { this.mesh.visible = this.sleeve.visible = v; };

  /* ---------------- double lanyard (pengganti Rope di rack.html) ---------------- */
  function DoubleLanyard(scene) {
    this.scene = scene;
    var n = 14, len = CFG.panjangTali;
    this.kaki1 = new Kaki(scene, n, len);              // kaki utama (dikaitkan ke anchor)
    this.kaki2 = new Kaki(scene, n, len);              // kaki cadangan (menggantung)
    this.hook2 = buatHook(); scene.add(this.hook2);
    this.karabiner = buatKarabiner(); scene.add(this.karabiner);
    this.abs = new T.Mesh(new T.BoxGeometry(.06, CFG.panjangAbsorber, .028), MAT.absorber); this.abs.frustumCulled = false; scene.add(this.abs);
    this.webA = new T.Mesh(new T.BoxGeometry(.04, .05, .012), MAT.merah); scene.add(this.webA);
    this.webB = new T.Mesh(new T.BoxGeometry(.04, .05, .012), MAT.merah); scene.add(this.webB);
    this.absVel = V(0, 0, 0); this.absBot = null;
    // kompatibel dengan Rope lama
    this.p = this.kaki1.p; this.n = this.kaki1.n;
    this.mesh = {set visible(v) { this._v = v; }, get visible() { return this._v !== false; }};
    this._init = false;
    var self = this;
    Object.defineProperty(this, 'init', {get: function () { return self._init; }, set: function (v) {
      self._init = v; if (!v) { self.kaki1.init = false; self.kaki2.init = false; self.absBot = null; } }});
  }
  DoubleLanyard.prototype.step = function (dring, b, dt) {
    // energy absorber menggantung dari D-ring (sedikit berayun)
    var arahB = b ? b.clone().sub(dring) : V(0, -1, 0);
    var turun = V(0, -1, 0).lerp(arahB.normalize(), b ? .35 : 0).normalize();
    var target = dring.clone().addScaledVector(turun, CFG.panjangAbsorber + .06);
    if (!this.absBot) this.absBot = target.clone();
    this.absBot.lerp(target, 1 - Math.exp(-dt * 10));
    var ax = this.absBot.clone().sub(dring), L = ax.length() || 1e-6; ax.divideScalar(L);
    var q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), ax.clone().negate());
    this.karabiner.position.copy(dring).addScaledVector(ax, .02); this.karabiner.quaternion.copy(q);
    this.webA.position.copy(dring).addScaledVector(ax, .06); this.webA.quaternion.copy(q);
    this.abs.position.copy(dring).addScaledVector(ax, .06 + CFG.panjangAbsorber / 2 + .02); this.abs.quaternion.copy(q);
    this.webB.position.copy(this.absBot).addScaledVector(ax, -.02); this.webB.quaternion.copy(q);
    var pangkal1 = this.absBot.clone().add(V(.018, 0, 0)), pangkal2 = this.absBot.clone().add(V(-.018, 0, 0));
    this.kaki1.step(pangkal1, b, dt);
    // hook cadangan dikaitkan di loop dada harness (seperti pemakaian asli)
    var parkir = dring.clone().add(V(0, .02, 0)).addScaledVector(this.sisi || V(1, 0, 0), .12);
    this.kaki2.step(pangkal2, this.parkir === false ? null : parkir, dt);
    // hook cadangan di ujung kaki 2
    var e = this.kaki2.p[this.kaki2.n - 1], e2 = this.kaki2.p[this.kaki2.n - 2];
    this.hook2.position.copy(e);
    this.hook2.quaternion.setFromUnitVectors(V(0, 1, 0), this.parkir === false ? e.clone().sub(e2).normalize() : V(0, 1, 0));
    this._init = true;
    var vis = this.mesh.visible;
    this.kaki1.tampil(vis); this.kaki2.tampil(vis);
    this.hook2.visible = this.karabiner.visible = this.abs.visible = this.webA.visible = this.webB.visible = vis;
  };
  DoubleLanyard.prototype.end = function () { return this.kaki1.p[this.kaki1.n - 1]; };
  Object.defineProperty(DoubleLanyard.prototype, 'p', {get: function () { return this.kaki1.p; }, set: function () {}});
  Object.defineProperty(DoubleLanyard.prototype, 'n', {get: function () { return this.kaki1.n; }, set: function () {}});

  window.LANYARD_API = {buatHook: buatHook, buatKarabiner: buatKarabiner, DoubleLanyard: DoubleLanyard};

  /* ---------------- pasang ke modul rack.html ---------------- */
  function pasang(c) {
    var W = c.world;
    [c.fRope, c.oRope].forEach(function (r) { if (r && r.mesh && r.mesh.parent) r.mesh.parent.remove(r.mesh); });
    [c.fHook, c.oHook].forEach(function (h) { if (h && h.parent) h.parent.remove(h); });
    c.fRope = new DoubleLanyard(W); c.oRope = new DoubleLanyard(W);
    c.fHook = buatHook(); c.oHook = buatHook(); W.add(c.fHook); W.add(c.oHook);
    // hook utama: arahkan dengan pangkal (sleeve merah) ke tali
    c.placeHook = function (h, pos, dirTo, open) {
      h.position.copy(pos);
      var d = dirTo ? pos.clone().sub(dirTo) : V(0, 1, 0);
      if (d.lengthSq() < 1e-8) d.set(0, 1, 0);
      h.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
      h.gate.rotation.z = open ? -.55 : 0;
    };
    console.log('[LANYARD] double lanyard + scaffold hook aktif');
  }
  var coba = 0, tm = setInterval(function () {
    var s = document.querySelector('a-scene'), c = s && s.components && s.components.rackfall;
    if (c && c.world && c.fRope) { clearInterval(tm); pasang(c); }
    else if (++coba > 200) clearInterval(tm);
  }, 50);
})();
