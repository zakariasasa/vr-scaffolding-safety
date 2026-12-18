/* =====================================================================
   GERAKAN.JS  -  Perpustakaan gerakan pekerja (dipakai semua modul VR)
   ---------------------------------------------------------------------
   - Gerakan dibuat dari KEYFRAME (pose kunci) lalu dihaluskan otomatis.
   - Tidak butuh Mixamo / Blender. Cukup model pekerja yang punya tulang.
   - Edit gerakan dengan  editor-gerakan.html  lalu tekan "Download
     gerakan.js" dan unggah ulang ke GitHub.

   CARA PASANG di modul (rack.html, scaffolding.html):
       <script src="gerakan.js"></script>      <- tepat sebelum </body>

   Arti nilai pose (derajat, kecuali "turun" = cm, "jari" = %):
     lkiAngkat / lkaAngkat : lengan kiri/kanan diangkat (0 = turun, 90 = mendatar, 180 = ke atas)
     lkiDepan  / lkaDepan  : arah lengan (0 = ke samping, 90 = ke depan, negatif = ke belakang)
     lkiTekuk  / lkaTekuk  : tekukan siku
     kkiAngkat / kkaAngkat : paha kiri/kanan diangkat ke depan
     kkiTekuk  / kkaTekuk  : tekukan lutut
     badanCondong / badanPutar / badanMiring, kepalaAngguk / kepalaToleh
     turun : badan turun (jongkok) dalam cm,  jari : genggaman 0-100
   ===================================================================== */
(function () {
  'use strict';
  var T = window.THREE;
  if (!T) { console.warn('[GERAKAN] THREE belum dimuat'); return; }

/*KLIP-MULAI*/
var KLIP = {
  "diam": { "durasi": 4, "ulang": true, "keterangan": "Berdiri santai", "kunci": [
    {"t":0},
    {"t":2,"lkaDepan":18,"lkiDepan":5,"kepalaToleh":8},
    {"t":4}
  ]},
  "periksa": { "durasi": 2.4, "ulang": true, "keterangan": "Memeriksa baut di atas kepala", "kunci": [
    {"t":0,"lkiAngkat":150,"lkiDepan":45,"lkiTekuk":55,"lkaAngkat":145,"lkaDepan":45,"lkaTekuk":40,"kepalaAngguk":-28,"jari":65},
    {"t":1.2,"lkiAngkat":145,"lkiDepan":45,"lkiTekuk":35,"lkaAngkat":150,"lkaDepan":45,"lkaTekuk":65,"kepalaAngguk":-32,"kepalaToleh":6,"jari":75},
    {"t":2.4,"lkiAngkat":150,"lkiDepan":45,"lkiTekuk":55,"lkaAngkat":145,"lkaDepan":45,"lkaTekuk":40,"kepalaAngguk":-28,"jari":65}
  ]},
  "bicara": { "durasi": 3.2, "ulang": true, "keterangan": "Mengobrol, tangan kanan memberi isyarat", "kunci": [
    {"t":0,"lkaAngkat":30,"lkaDepan":75,"lkaTekuk":75,"lkiAngkat":12,"jari":30},
    {"t":0.8,"lkaAngkat":42,"lkaDepan":60,"lkaTekuk":55,"kepalaAngguk":6,"badanPutar":-4,"jari":20},
    {"t":1.6,"lkaAngkat":28,"lkaDepan":80,"lkaTekuk":80,"lkiAngkat":20,"lkiDepan":40,"lkiTekuk":40,"kepalaToleh":-5},
    {"t":2.4,"lkaAngkat":40,"lkaDepan":65,"lkaTekuk":60,"kepalaAngguk":-3,"badanPutar":3},
    {"t":3.2,"lkaAngkat":30,"lkaDepan":75,"lkaTekuk":75,"lkiAngkat":12,"jari":30}
  ]},
  "ajak": { "durasi": 4, "ulang": true, "keterangan": "Mengajak sambil menunjuk ke samping kiri (celah / Rack B)", "kunci": [
    {"t":0,"lkaAngkat":32,"lkaDepan":75,"lkaTekuk":70,"jari":25},
    {"t":0.9,"lkaAngkat":40,"lkaDepan":60,"lkaTekuk":50,"kepalaAngguk":5},
    {"t":1.6,"lkiAngkat":85,"lkiDepan":25,"lkiTekuk":5,"lkaAngkat":20,"lkaDepan":40,"lkaTekuk":30,"kepalaToleh":35,"badanPutar":12,"jari":60},
    {"t":2.6,"lkiAngkat":88,"lkiDepan":22,"lkiTekuk":8,"lkaAngkat":20,"lkaDepan":40,"lkaTekuk":30,"kepalaToleh":30,"badanPutar":10,"jari":60},
    {"t":3.3,"lkaAngkat":38,"lkaDepan":65,"lkaTekuk":60,"kepalaAngguk":4},
    {"t":4,"lkaAngkat":32,"lkaDepan":75,"lkaTekuk":70,"jari":25}
  ]},
  "lepasHook": { "durasi": 2.2, "ulang": false, "keterangan": "Meraih hook di tiang, membuka, lalu menurunkan", "kunci": [
    {"t":0},
    {"t":0.5,"lkaAngkat":150,"lkaDepan":55,"lkaTekuk":20,"kepalaAngguk":-25,"badanCondong":-4,"jari":10},
    {"t":0.8,"lkaAngkat":152,"lkaDepan":55,"lkaTekuk":25,"kepalaAngguk":-25,"jari":85},
    {"t":1.2,"lkaAngkat":125,"lkaDepan":55,"lkaTekuk":60,"kepalaAngguk":-15,"jari":85},
    {"t":1.7,"lkaAngkat":45,"lkaDepan":55,"lkaTekuk":45,"kepalaAngguk":5,"jari":70},
    {"t":2.2,"lkaAngkat":15,"lkaDepan":20,"lkaTekuk":15,"jari":40}
  ]},
  "lompat": { "durasi": 2.2, "ulang": false, "keterangan": "Ancang-ancang, melompat, mendarat (posisi diatur modul)", "kunci": [
    {"t":0},
    {"t":0.45,"kkiAngkat":55,"kkiTekuk":95,"kkaAngkat":55,"kkaTekuk":95,"turun":24,"badanCondong":28,"lkiAngkat":35,"lkiDepan":-45,"lkaAngkat":35,"lkaDepan":-45,"kepalaAngguk":-10},
    {"t":0.58,"kkiAngkat":10,"kkiTekuk":10,"kkaAngkat":-5,"kkaTekuk":20,"turun":0,"badanCondong":12,"lkiAngkat":140,"lkiDepan":75,"lkiTekuk":20,"lkaAngkat":140,"lkaDepan":75,"lkaTekuk":20},
    {"t":0.95,"kkiAngkat":75,"kkiTekuk":85,"kkaAngkat":35,"kkaTekuk":55,"badanCondong":15,"lkiAngkat":105,"lkiDepan":30,"lkiTekuk":15,"lkaAngkat":105,"lkaDepan":30,"lkaTekuk":15},
    {"t":1.25,"kkiAngkat":35,"kkiTekuk":20,"kkaAngkat":30,"kkaTekuk":20,"badanCondong":10,"lkiAngkat":90,"lkiDepan":20,"lkaAngkat":90,"lkaDepan":20},
    {"t":1.42,"kkiAngkat":50,"kkiTekuk":85,"kkaAngkat":50,"kkaTekuk":85,"turun":20,"badanCondong":25,"lkiAngkat":60,"lkiDepan":60,"lkiTekuk":30,"lkaAngkat":60,"lkaDepan":60,"lkaTekuk":30},
    {"t":2.2}
  ]},
  "panik": { "durasi": 0.8, "ulang": true, "keterangan": "Panik / kaget", "kunci": [
    {"t":0,"lkiAngkat":120,"lkiDepan":60,"lkiTekuk":75,"lkaAngkat":110,"lkaDepan":60,"lkaTekuk":70,"badanCondong":-8,"kepalaAngguk":8,"jari":10},
    {"t":0.4,"lkiAngkat":110,"lkiDepan":55,"lkiTekuk":65,"lkaAngkat":125,"lkaDepan":65,"lkaTekuk":80,"badanCondong":-10,"kepalaAngguk":10,"kepalaToleh":-6,"jari":10},
    {"t":0.8,"lkiAngkat":120,"lkiDepan":60,"lkiTekuk":75,"lkaAngkat":110,"lkaDepan":60,"lkaTekuk":70,"badanCondong":-8,"kepalaAngguk":8,"jari":10}
  ]}
};
/*KLIP-SELESAI*/

  /* mode lama di modul -> nama gerakan */
  var PETA = { idle: 'diam', inspect: 'periksa', repair: 'periksa', command: 'ajak',
               talk: 'bicara', reach: 'lepasHook', spread: 'lompat', panic: 'panik' };

  var PARAM = [
    {k: 'lkiAngkat', grup: 'Lengan kiri', label: 'Angkat', min: -40, max: 180},
    {k: 'lkiDepan', grup: 'Lengan kiri', label: 'Depan / belakang', min: -90, max: 120},
    {k: 'lkiTekuk', grup: 'Lengan kiri', label: 'Tekuk siku', min: 0, max: 150},
    {k: 'lkaAngkat', grup: 'Lengan kanan', label: 'Angkat', min: -40, max: 180},
    {k: 'lkaDepan', grup: 'Lengan kanan', label: 'Depan / belakang', min: -90, max: 120},
    {k: 'lkaTekuk', grup: 'Lengan kanan', label: 'Tekuk siku', min: 0, max: 150},
    {k: 'kkiAngkat', grup: 'Kaki kiri', label: 'Angkat paha', min: -40, max: 120},
    {k: 'kkiTekuk', grup: 'Kaki kiri', label: 'Tekuk lutut', min: 0, max: 150},
    {k: 'kkaAngkat', grup: 'Kaki kanan', label: 'Angkat paha', min: -40, max: 120},
    {k: 'kkaTekuk', grup: 'Kaki kanan', label: 'Tekuk lutut', min: 0, max: 150},
    {k: 'badanCondong', grup: 'Badan', label: 'Condong (+ depan)', min: -40, max: 70},
    {k: 'badanPutar', grup: 'Badan', label: 'Putar (+ kiri)', min: -60, max: 60},
    {k: 'badanMiring', grup: 'Badan', label: 'Miring', min: -30, max: 30},
    {k: 'turun', grup: 'Badan', label: 'Turun / jongkok (cm)', min: 0, max: 60},
    {k: 'kepalaAngguk', grup: 'Kepala', label: 'Angguk (+ bawah)', min: -50, max: 50},
    {k: 'kepalaToleh', grup: 'Kepala', label: 'Toleh (+ kiri)', min: -70, max: 70},
    {k: 'jari', grup: 'Tangan', label: 'Genggam (%)', min: 0, max: 100}
  ];
  var DEF = {};
  PARAM.forEach(function (p) { DEF[p.k] = 0; });
  DEF.lkiAngkat = 10; DEF.lkaAngkat = 10; DEF.lkiDepan = 8; DEF.lkaDepan = 8;
  DEF.lkiTekuk = 12; DEF.lkaTekuk = 12; DEF.jari = 25;

  var D2R = Math.PI / 180;
  var V = T.Vector3, Q = T.Quaternion;
  var _a = new V(), _b = new V(), _q1 = new Q(), _q2 = new Q(), _q3 = new Q(), _qh = new Q();
  function sm(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

  /* ---------------- sampel pose dari klip ---------------- */
  function gabung(k) { var o = {}; for (var n in DEF) o[n] = (k && k[n] !== undefined) ? k[n] : DEF[n]; return o; }
  function campur(a, b, w) { var o = {}; for (var n in DEF) o[n] = a[n] + (b[n] - a[n]) * w; return o; }

  function sampel(nama, t, data) {
    var c = (data || KLIP)[nama];
    if (!c || !c.kunci || !c.kunci.length) return gabung(null);
    var ks = c.kunci.slice().sort(function (x, y) { return x.t - y.t; });
    var dur = Math.max(.01, c.durasi || ks[ks.length - 1].t || 1);
    var tt = c.ulang ? ((t % dur) + dur) % dur : Math.max(0, Math.min(dur, t));
    if (ks.length === 1 || tt <= ks[0].t) return gabung(ks[0]);
    for (var i = 0; i < ks.length - 1; i++) {
      if (tt >= ks[i].t && tt <= ks[i + 1].t) {
        var w = (tt - ks[i].t) / Math.max(1e-4, ks[i + 1].t - ks[i].t);
        return campur(gabung(ks[i]), gabung(ks[i + 1]), sm(w));
      }
    }
    var last = ks[ks.length - 1];
    if (c.ulang) {
      var w2 = (tt - last.t) / Math.max(1e-4, dur - last.t + ks[0].t);
      return campur(gabung(last), gabung(ks[0]), sm(w2));
    }
    return gabung(last);
  }

  /* ---------------- tulang ---------------- */
  function norm(n) { return (n || '').toLowerCase().replace(/mixamorig\d*/g, '').replace(/[^a-z0-9]/g, ''); }
  function anak(b) { return b ? (b.children.find(function (c) { return c.isBone; }) || null) : null; }
  function cari(bones, list, excl) {
    for (var i = 0; i < list.length; i++) {
      var b = bones.find(function (x) { var n = norm(x.name); return n.endsWith(list[i]) && !excl.some(function (e) { return n.indexOf(e) >= 0; }); });
      if (b) return b;
    }
    return null;
  }
  function buatRig(root) {
    var bones = []; root.traverse(function (o) { if (o.isBone) bones.push(o); });
    if (!bones.length) return null;
    return {root: root, bones: bones, rest: bones.map(function (b) { return b.quaternion.clone(); })};
  }
  function lengkapi(r) {
    if (r._lengkap) return r._lengkap;
    var B = r.bones, exA = ['fore', 'lower', 'twist', 'hand', 'shoulder', 'clav'], exH = ['index', 'thumb', 'middle', 'ring', 'pinky', 'finger'];
    var L = {
      armR: r.armR || cari(B, ['rightarm', 'rightupperarm', 'upperarmr', 'uparmr', 'rupperarm', 'armr'], exA),
      armL: r.armL || cari(B, ['leftarm', 'leftupperarm', 'upperarml', 'uparml', 'lupperarm', 'arml'], exA),
      foreR: r.foreR || cari(B, ['rightforearm', 'rightlowerarm', 'forearmr', 'lowerarmr', 'lowarmr', 'elbowr'], ['twist']),
      foreL: r.foreL || cari(B, ['leftforearm', 'leftlowerarm', 'forearml', 'lowerarml', 'lowarml', 'elbowl'], ['twist']),
      handR: r.handR || cari(B, ['righthand', 'handr', 'rhand', 'wristr'], exH),
      handL: r.handL || cari(B, ['lefthand', 'handl', 'lhand', 'wristl'], exH),
      head: r.head || cari(B, ['head'], ['end', 'top']),
      legR: cari(B, ['rightupleg', 'rightthigh', 'thighr', 'upperlegr', 'uplegr', 'rthigh'], ['twist']),
      legL: cari(B, ['leftupleg', 'leftthigh', 'thighl', 'upperlegl', 'uplegl', 'lthigh'], ['twist'])
    };
    L.foreR = L.foreR || anak(L.armR); L.foreL = L.foreL || anak(L.armL);
    L.handR = L.handR || anak(L.foreR); L.handL = L.handL || anak(L.foreL);
    L.shinR = anak(L.legR); L.shinL = anak(L.legL); L.footR = anak(L.shinR); L.footL = anak(L.shinL);
    L.spines = ['spine', 'spine1', 'spine2', 'chest', 'upperchest'].map(function (n) {
      return B.find(function (b) { return norm(b.name) === n; });
    }).filter(Boolean);
    if (!L.spines.length && r.spine) L.spines = [r.spine];
    // poros tekuk jari (dihitung saat pose diam)
    L.jari = [];
    r.bones.forEach(function (b, i) { b.quaternion.copy(r.rest[i]); });
    var holder = r.root.parent;
    if (holder) {
      holder.updateWorldMatrix(true, true); holder.getWorldQuaternion(_qh);
      var palm = new V(0, -1, 0).applyQuaternion(_qh);
      [L.handL, L.handR].forEach(function (H) {
        if (!H) return;
        H.traverse(function (b) {
          if (!b.isBone || b === H) return;
          var c = anak(b); if (!c) return;
          var d = c.getWorldPosition(new V()).sub(b.getWorldPosition(new V())); if (d.lengthSq() < 1e-12) return; d.normalize();
          var ax = new V().crossVectors(d, palm); if (ax.lengthSq() < 1e-6) return; ax.normalize();
          ax.applyQuaternion(b.getWorldQuaternion(new Q()).invert());
          L.jari.push({b: b, ax: ax, jempol: norm(b.name).indexOf('thumb') >= 0});
        });
      });
    }
    r._lengkap = L;
    return L;
  }
  function arahkan(bone, child, dirW) {
    if (!bone || !child || !bone.parent) return;
    bone.updateWorldMatrix(true, true); bone.getWorldPosition(_a); child.getWorldPosition(_b);
    _b.sub(_a); if (_b.lengthSq() < 1e-12) return; _b.normalize();
    _q1.setFromUnitVectors(_b, dirW); bone.parent.getWorldQuaternion(_q2);
    _q3.copy(_q2).invert().multiply(_q1).multiply(_q2); bone.quaternion.premultiply(_q3); bone.updateWorldMatrix(false, true);
  }
  function putar(bone, axisW, ang) {
    if (!bone || !bone.parent || !ang) return;
    bone.updateWorldMatrix(true, false); _q1.setFromAxisAngle(axisW, ang); bone.parent.getWorldQuaternion(_q2);
    _q3.copy(_q2).invert().multiply(_q1).multiply(_q2); bone.quaternion.premultiply(_q3); bone.updateWorldMatrix(false, true);
  }

  /* ---------------- terapkan pose ke rig ---------------- */
  function terapkanPose(r, p) {
    var L = lengkapi(r);
    r.bones.forEach(function (b, i) { b.quaternion.copy(r.rest[i]); });
    var holder = r.root.parent; if (!holder) return;
    holder.updateWorldMatrix(true, true); holder.getWorldQuaternion(_qh);
    function Mv(x, y, z) { return new V(x, y, z).applyQuaternion(_qh).normalize(); }
    var side = Mv(1, 0, 0), up = Mv(0, 1, 0), fwd = Mv(0, 0, 1);

    if (r._baseY === undefined) r._baseY = r.root.position.y;
    r.root.position.y = r._baseY - (p.turun || 0) / 100;

    var n = Math.max(1, L.spines.length);
    L.spines.forEach(function (b) {
      putar(b, side, p.badanCondong * D2R / n);
      putar(b, up, p.badanPutar * D2R / n);
      putar(b, fwd, p.badanMiring * D2R / n);
    });
    putar(L.head, side, p.kepalaAngguk * D2R);
    putar(L.head, up, p.kepalaToleh * D2R);

    [[1, 'lki', L.armL, L.foreL, L.handL], [-1, 'lka', L.armR, L.foreR, L.handR]].forEach(function (s) {
      var g = s[0], a = p[s[1] + 'Angkat'] * D2R, sw = p[s[1] + 'Depan'] * D2R, tk = p[s[1] + 'Tekuk'] * D2R;
      var u = Mv(g * Math.sin(a) * Math.cos(sw), -Math.cos(a), Math.sin(a) * Math.sin(sw));
      var pp = fwd.clone().addScaledVector(u, -fwd.dot(u));
      if (pp.lengthSq() < .02) pp = up.clone().addScaledVector(u, -up.dot(u));
      pp.normalize();
      var f = u.clone().multiplyScalar(Math.cos(tk)).addScaledVector(pp, Math.sin(tk)).normalize();
      arahkan(s[2], s[3], u); arahkan(s[3], s[4], f);
    });
    [[1, 'kki', L.legL, L.shinL, L.footL], [-1, 'kka', L.legR, L.shinR, L.footR]].forEach(function (s) {
      var g = s[0], fa = p[s[1] + 'Angkat'] * D2R, kn = p[s[1] + 'Tekuk'] * D2R, o = 4 * D2R;
      arahkan(s[2], s[3], Mv(g * Math.sin(o), -Math.cos(fa), Math.sin(fa)));
      arahkan(s[3], s[4], Mv(g * Math.sin(o), -Math.cos(fa - kn), Math.sin(fa - kn)));
    });
    var gg = (p.jari || 0) / 100 * 1.35;
    L.jari.forEach(function (j) { j.b.quaternion.multiply(_q1.setFromAxisAngle(j.ax, j.jempol ? gg * .45 : gg)); });
  }

  /* ---------------- mainkan gerakan (dengan transisi halus) ---------------- */
  var TRANSISI = 0.45;
  function mainkan(r, nama, t, data) {
    var G = r._gerak;
    if (!G || G.nama !== nama) { G = r._gerak = {nama: nama, mulai: t, dari: G ? G.akhir : null}; }
    var lok = t - G.mulai;
    var p = sampel(nama, lok, data);
    p.badanCondong += 1.2 * Math.sin(t * 1.7);           // napas halus
    if (G.dari && lok < TRANSISI) p = campur(G.dari, p, sm(lok / TRANSISI));
    G.akhir = p;
    terapkanPose(r, p);
    return p;
  }

  window.GERAKAN = {KLIP: KLIP, PETA: PETA, PARAM: PARAM, DEF: DEF,
                    sampel: sampel, terapkanPose: terapkanPose, mainkan: mainkan, buatRig: buatRig, lengkapi: lengkapi};

  /* ---------------- sambungkan otomatis ke modul ---------------- */
  if (typeof window.animateRig === 'function') {
    window.animateRig = function (r, mode, t) { mainkan(r, PETA[mode] || mode || 'diam', t); };
    console.log('[GERAKAN] aktif: gerakan pekerja memakai gerakan.js (' + Object.keys(KLIP).join(', ') + ')');
  }
  // modul rack: abaikan klip animasi dari file GLB agar semua gerakan memakai gerakan.js
  setInterval(function () {
    var s = document.querySelector('a-scene'); if (!s || !s.components) return;
    var c = s.components.rackfall; if (!c || !c.friend) return;
    var F = c.friend;
    if (F.acts && Object.keys(F.acts).length) {
      Object.keys(F.acts).forEach(function (k) { try { F.acts[k].stop(); } catch (e) {} });
      F.acts = {}; F.curAct = null;
      console.log('[GERAKAN] klip animasi GLB diabaikan, memakai gerakan.js');
    }
  }, 500);
})();
