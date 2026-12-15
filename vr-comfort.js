/* =====================================================================
   VR-COMFORT.JS  -  tambahan untuk semua modul VR Safety
   1. Pergerakan halus (kecepatan & percepatan dibatasi) -> kurangi pusing
   2. Vignette / tunnel vision otomatis setiap kali operator bergerak
   3. Tombol HOME (layar laptop & di dalam VR) untuk modul yang belum punya

   CARA PASANG: tambahkan SATU baris ini tepat sebelum </body>
   di scaffolding.html dan loto.html:
       <script src="vr-comfort.js"></script>
   ===================================================================== */
window.KENYAMANAN = Object.assign({
  kecepatanMaks: 0.7,   // m/detik  (jalan santai 0.6 - 0.9)
  akselerasi:    0.5,   // m/detik2 (makin kecil makin halus saat mulai/berhenti)
  vignette:      0.85,  // kegelapan tepi maksimum 0 - 1 (0 = mati)
  tombolHome:    true
}, window.KENYAMANAN || {});

(function () {
  const K = window.KENYAMANAN;
  const T = window.THREE;

  function start(scene) {
    const comp = scene.components.sim || scene.components.loto;
    const rigEl = document.getElementById('rig');
    const camEl = document.getElementById('cam') || scene.querySelector('[camera]');
    if (!comp || !rigEl || !camEl) { console.warn('[KENYAMANAN] komponen simulasi tidak ditemukan'); return; }
    const R = rigEl.object3D;

    /* ---------- VIGNETTE ---------- */
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const x = c.getContext('2d'), g = x.createRadialGradient(256, 256, 0, 256, 256, 256);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.32, 'rgba(0,0,0,0)');
    g.addColorStop(.55, 'rgba(0,0,0,.75)'); g.addColorStop(.72, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,1)');
    x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    const tex = new T.CanvasTexture(c);
    const vMat = new T.MeshBasicMaterial({map: tex, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false});
    const vig = new T.Mesh(new T.PlaneGeometry(1.4, 1.4), vMat);
    vig.position.z = -.3; vig.renderOrder = 990; vig.frustumCulled = false; vig.visible = false;
    camEl.object3D.add(vig);

    /* ---------- PERGERAKAN HALUS ---------- */
    const logical = R.position.clone(), disp = R.position.clone(), vel = new T.Vector3();
    let lastState = null, first = true, vigK = 0;
    const lastRot = R.quaternion.clone();
    const origTick = comp.tick.bind(comp);
    const origHands = comp.updateHands ? comp.updateHands.bind(comp) : null;
    let handArgs = null, defer = false;
    if (origHands) comp.updateHands = function (dt, ts) { if (defer) { handArgs = [dt, ts]; return; } return origHands(dt, ts); };

    comp.tick = function (time, dms) {
      const dt = Math.min(dms || 16, 50) / 1000;
      R.position.copy(logical);                       // logika simulasi tetap memakai posisi asli
      defer = true; handArgs = null;
      origTick(time, dms);
      defer = false;
      logical.copy(R.position);

      const st = comp.state;
      const snap = first || (st !== lastState && (st === 'intro' || st === 'eval')) ||
                   Math.hypot(logical.x - disp.x, logical.z - disp.z) > 8;
      lastState = st; first = false;
      const prevY = disp.y;
      if (snap) { disp.copy(logical); vel.set(0, 0, 0); }
      else {
        const dx = logical.x - disp.x, dz = logical.z - disp.z, dist = Math.hypot(dx, dz);
        const want = Math.min(K.kecepatanMaks, dist * 1.6);
        const tvx = dist > 1e-5 ? dx / dist * want : 0, tvz = dist > 1e-5 ? dz / dist * want : 0;
        const ax = tvx - vel.x, az = tvz - vel.z, a = Math.hypot(ax, az), lim = K.akselerasi * dt;
        const f = a > lim ? lim / a : 1;
        vel.x += ax * f; vel.z += az * f;
        disp.x += vel.x * dt; disp.z += vel.z * dt;
        if (dist < .003 && Math.hypot(vel.x, vel.z) < .02) { disp.x = logical.x; disp.z = logical.z; vel.set(0, 0, 0); }
        disp.y = logical.y;
      }
      R.position.copy(disp);
      if (handArgs && origHands) origHands(handArgs[0], handArgs[1]);   // tangan ikut posisi halus

      /* intensitas vignette: gerak maju, naik-turun, dan putaran badan */
      const sp = Math.hypot(vel.x, vel.z) + (snap ? 0 : Math.abs(disp.y - prevY) / Math.max(dt, 1e-3));
      const rot = lastRot.angleTo(R.quaternion) / Math.max(dt, 1e-3); lastRot.copy(R.quaternion);
      const target = Math.min(1, Math.max(0, (sp - .05) / .45) + (snap ? 0 : rot * .6)) * K.vignette;
      vigK += (target - vigK) * (1 - Math.exp(-dt * (target > vigK ? 7 : 2.5)));
      vMat.opacity = vigK; vig.visible = vigK > .01;
    };

    /* ---------- TOMBOL HOME ---------- */
    if (K.tombolHome && !document.getElementById('home')) {
      const a = document.createElement('a'); a.id = 'home'; a.href = 'index.html'; a.textContent = '\u2190 Home';
      a.style.cssText = 'position:fixed;left:14px;bottom:14px;z-index:40;background:rgba(13,26,40,.85);color:#fff;text-decoration:none;font:13px Segoe UI,Arial,sans-serif;padding:9px 14px;border-radius:10px;border:1px solid #2c4058';
      document.body.appendChild(a);
    }
    const panelEl = document.getElementById('panel');
    if (K.tombolHome && panelEl && !scene.components.loto) {           // modul LOTO sudah punya tombol HOME
      const bc = document.createElement('canvas'); bc.width = 512; bc.height = 110;
      const bx = bc.getContext('2d');
      const drawBtn = hov => {
        bx.clearRect(0, 0, 512, 110); bx.fillStyle = hov ? '#3d5876' : '#2b3f55';
        bx.beginPath(); bx.moveTo(55, 5); bx.arcTo(507, 5, 507, 105, 50); bx.arcTo(507, 105, 5, 105, 50); bx.arcTo(5, 105, 5, 5, 50); bx.arcTo(5, 5, 507, 5, 50); bx.fill();
        bx.fillStyle = '#fff'; bx.font = 'bold 44px Segoe UI, Arial'; bx.textAlign = 'center'; bx.fillText('\u2190  HOME', 256, 70);
        bTex.needsUpdate = true;
      };
      const bTex = new T.CanvasTexture(bc);
      const btn = document.createElement('a-plane');
      btn.setAttribute('width', .36); btn.setAttribute('height', .077);
      panelEl.appendChild(btn);
      btn.addEventListener('loaded', () => {
        btn.getObject3D('mesh').material = new T.MeshBasicMaterial({map: bTex, transparent: true, toneMapped: false});
        drawBtn(false); btn.object3D.visible = false;
      });
      btn.addEventListener('click', () => { if (btn.object3D.visible) location.href = 'index.html'; });
      btn.addEventListener('mouseenter', () => drawBtn(true));
      btn.addEventListener('mouseleave', () => drawBtn(false));
      let shown = null;
      const prevTick = comp.tick;
      comp.tick = function (t, d) {
        prevTick(t, d);
        const show = panelEl.object3D.visible && (comp.state === 'intro' || comp.state === 'eval');
        if (comp.panelMesh) btn.object3D.position.set(0, -comp.panelMesh.scale.y / 2 - .07, .005);
        if (show !== shown) {
          shown = show; btn.object3D.visible = show;
          if (show) btn.classList.add('clickable'); else btn.classList.remove('clickable');
          document.querySelectorAll('[raycaster]').forEach(e => { const r = e.components.raycaster; if (r) r.refreshObjects(); });
        }
      };
    }
    console.log('[KENYAMANAN] aktif: kecepatan maks ' + K.kecepatanMaks + ' m/s, vignette ' + K.vignette);
  }

  function boot() {
    const scene = document.querySelector('a-scene');
    if (!scene) return;
    const go = () => setTimeout(() => { try { start(scene); } catch (e) { console.error('[KENYAMANAN]', e); } }, 0);
    if (scene.hasLoaded) go(); else scene.addEventListener('loaded', go);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
