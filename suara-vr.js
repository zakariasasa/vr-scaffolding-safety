/* =====================================================================
   suara-vr.js  -  Perbaikan suara untuk SEMUA modul VR K3
   Pasang di <head>, TEPAT SETELAH baris aframe.min.js:
     <script src="suara-vr.js"></script>
   Tidak perlu mengubah kode SND / SND.say di modul.
   ===================================================================== */
(function(){
  'use strict';
  var CFG = Object.assign({
    folder: 'suara/',     // folder file rekaman .mp3 (opsional)
    pakaiMp3: true,       // true = cari file mp3 dulu, baru suara otomatis
    lang: 'id-ID',
    volumeMp3: 1.0
  }, window.SUARA || {});

  /* ---------- 1. Semua AudioContext dicatat agar bisa dibangunkan ---------- */
  var daftarAC = [];
  var Asli = window.AudioContext || window.webkitAudioContext;
  if (Asli && !Asli.__suaraVR){
    var Bungkus = function(opt){ var c = opt ? new Asli(opt) : new Asli(); daftarAC.push(c); if (sudahBuka) bangunkan(c); return c; };
    Bungkus.prototype = Asli.prototype; Bungkus.__suaraVR = true;
    window.AudioContext = Bungkus; window.webkitAudioContext = Bungkus;
  }
  var acSendiri = null;
  function ac(){ if (!acSendiri && Asli){ try { acSendiri = new window.AudioContext(); } catch(e){} } return acSendiri; }
  function bangunkan(c){
    try {
      if (c.state !== 'running') c.resume();
      var b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0);
    } catch(e){}
  }

  /* ---------- 2. Buka kunci suara pada aksi nyata pengguna ---------- */
  var sudahBuka = false, ss = window.speechSynthesis;
  function buka(){
    ac(); daftarAC.forEach(bangunkan);
    if (!sudahBuka){
      sudahBuka = true;
      try { if (ss){ var u = new SpeechSynthesisUtterance(' '); u.volume = 0; asliSpeak.call(ss, u); } } catch(e){}
      console.log('[SUARA] audio dibuka. Status:', daftarAC.map(function(c){ return c.state; }).join(', '));
    }
  }
  ['pointerdown', 'touchstart', 'mousedown', 'keydown', 'click'].forEach(function(ev){ document.addEventListener(ev, buka, true); });
  // tombol / trigger controller di dalam VR (event 'select' WebXR dihitung sebagai aksi pengguna)
  function pasangXR(){
    var sc = document.querySelector('a-scene'); if (!sc) return;
    sc.addEventListener('enter-vr', function(){
      buka();
      try { var se = sc.renderer.xr.getSession(); if (se){ ['selectstart', 'select', 'squeezestart'].forEach(function(e){ se.addEventListener(e, buka); }); } } catch(e){}
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pasangXR); else pasangXR();
  document.addEventListener('visibilitychange', function(){ if (!document.hidden) daftarAC.forEach(function(c){ try { c.resume(); } catch(e){} }); });

  /* ---------- 3. Ucapan: file mp3 dulu, lalu suara otomatis ---------- */
  function slug(t){ return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60); }
  window.namaFileSuara = function(t){ return CFG.folder + slug(t) + '.mp3'; };

  var cache = {}, sumberAktif = null, urut = 0;
  function muatMp3(t){
    var url = window.namaFileSuara(t);
    if (cache[url] !== undefined) return Promise.resolve(cache[url]);
    var c = ac(); if (!c || !window.fetch) return Promise.resolve(null);
    return fetch(url).then(function(r){ if (!r.ok) throw 0; return r.arrayBuffer(); })
      .then(function(buf){ return new Promise(function(ok, no){ c.decodeAudioData(buf, ok, no); }); })
      .then(function(b){ cache[url] = b; return b; }, function(){ cache[url] = null; return null; });
  }
  function stopMp3(){ if (sumberAktif){ try { sumberAktif.stop(); } catch(e){} sumberAktif = null; } }

  var suaraID = null, cekSuara = false;
  function pilihSuara(){
    if (!ss) return null;
    var v = ss.getVoices() || [];
    suaraID = v.find(function(x){ return /^id/i.test(x.lang); }) || v.find(function(x){ return /indonesia/i.test(x.name); }) || null;
    if (!cekSuara && v.length){ cekSuara = true; console.log('[SUARA] suara otomatis tersedia:', v.length, '| bahasa Indonesia:', suaraID ? suaraID.name : 'TIDAK ADA'); }
    return suaraID;
  }
  if (ss){ pilihSuara(); try { ss.addEventListener('voiceschanged', pilihSuara); } catch(e){} }

  var asliSpeak = ss ? ss.speak : null, asliCancel = ss ? ss.cancel : null;
  function bicaraTTS(u){
    if (!ss) return;
    var v = pilihSuara(); if (v){ u.voice = v; u.lang = v.lang; } else u.lang = u.lang || CFG.lang;
    try { if (ss.paused) ss.resume(); asliSpeak.call(ss, u); } catch(e){ console.warn('[SUARA] suara otomatis gagal', e); }
  }
  function bicara(u){
    var t = (u && u.text || '').trim(); if (!t) return;
    var id = ++urut;
    if (!CFG.pakaiMp3){ bicaraTTS(u); return; }
    muatMp3(t).then(function(b){
      if (id !== urut) return;                // sudah dibatalkan / diganti ucapan lain
      if (!b){ bicaraTTS(u); return; }
      var c = ac(); bangunkan(c); stopMp3();
      var s = c.createBufferSource(), g = c.createGain(); g.gain.value = CFG.volumeMp3;
      s.buffer = b; s.connect(g).connect(c.destination); s.start(); sumberAktif = s;
    });
  }
  if (ss){
    ss.speak = function(u){ bicara(u); };
    ss.cancel = function(){ urut++; stopMp3(); try { asliCancel.call(ss); } catch(e){} };
  } else {
    // browser tanpa speechSynthesis: tetap bisa memutar mp3
    window.SpeechSynthesisUtterance = window.SpeechSynthesisUtterance || function(t){ this.text = t; };
    window.speechSynthesis = { speak: function(u){ bicara(u); }, cancel: function(){ urut++; stopMp3(); }, getVoices: function(){ return []; } };
  }

  /* ---------- 4. Alat cek: buka modul dengan ?cekSuara di akhir alamat ---------- */
  window.cekSuara = function(){
    buka();
    var c = ac(); if (c){ var o = c.createOscillator(), g = c.createGain(); o.frequency.value = 660; g.gain.value = .2; o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + .4); }
    window.speechSynthesis.speak(new SpeechSynthesisUtterance('Tes suara. Satu, dua, tiga.'));
    return { audio: daftarAC.map(function(x){ return x.state; }), suaraIndonesia: suaraID ? suaraID.name : null, jumlahSuaraOtomatis: ss ? ss.getVoices().length : 0 };
  };
  if (/[?&]cekSuara/i.test(location.search)) document.addEventListener('click', function f(){ document.removeEventListener('click', f); alert(JSON.stringify(window.cekSuara(), null, 1)); });
})();
