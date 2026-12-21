/* =====================================================================
   SIMULASI K3 VR - KANTOR : BAHAYA TABRAKAN DI TITIK BUTA (BLIND SPOT)
   Three.js (ES Module) + WebXR (Meta Quest 3) - PT Daifuku Indonesia
   ===================================================================== */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/* ======================= PENGATURAN ======================= */
const CFG = {
  modelPekerja: 'pekerja_daifuku.glb', // taruh sejajar dengan kantor-blindspot.html
  tinggiPekerja: 1.72,                // meter
  putarModel: 0,                      // derajat; isi 180 jika model menghadap ke belakang
  deformasi: !/[?&]deformasi=0/.test(location.search), // ?deformasi=0 = paksa mode gerak seluruh badan
  kecepatanLari: 3.6,                 // m/s (bisa diubah lewat slider)
  waktuTabrak: 4.7,                   // detik
  waktuPanel: 8.5,                    // detik
  jumlahKertas: 38,
  folderSuara: 'suara/kantor/'       // file percakapan & rintihan (.mp3)
};

/* ======================= DIMENSI RUANG (meter) ======================= */
const KOR = { x0: -0.725, x1: 0.725, z0: -3.5, z1: 3.0, h: 2.65 };     // koridor
const PINTU = { zA: -3.38, zB: -2.48, h: 2.1 };                          // pintu kanan (dinding x = KOR.x1)
const PINTU_ZC = (PINTU.zA + PINTU.zB) / 2;
const UJUNG = { xA: -0.45, xB: 0.40, h: 2.1 };                           // pintu ujung (dinding z = KOR.z0)
const KANTOR = { x0: KOR.x1, x1: 11, z0: -9, z1: 5, h: 2.7 };           // ruang kerja open-plan
const VEST = { x0: -2.4, x1: 0.72, z0: -6.2, z1: KOR.z0, h: 2.65 };       // ruang di balik pintu ujung
const LORONG = { x0: -6.2, x1: KOR.x0, zA: -3.45, zB: -2.2, h: 2.65 };       // lorong kiri di ujung koridor
const BELAKANG = { xA: -.45, xB: .45, h: 2.1 };                            // pintu kaca di belakang operator (dinding z = KOR.z1)
const LOBI = { x0: -1.6, x1: 1.6, z0: KOR.z1, z1: 5.6, h: 2.65 };
const T_HIT = CFG.waktuTabrak;
const OP_START = new THREE.Vector3(0, 0, 0.1);
const OP_TURN = new THREE.Vector3(0, 0, PINTU_ZC);
const OP_HIT = new THREE.Vector3(0.26, 0, PINTU_ZC);

/* ======================= UTIL ======================= */
const clamp01 = v => Math.max(0, Math.min(1, v));
const sstep = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeIO = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const lerp = (a, b, k) => a + (b - a) * k;
const rand = (a, b) => a + Math.random() * (b - a);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function cv(w, h){ const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function ctex(c, rx, ry, srgb = true){
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx || 1, ry || 1); t.anisotropy = 8; return t;
}
function noiseFill(x, w, h, base, amp, seedDots){
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  const id = x.getImageData(0, 0, w, h), d = id.data;
  for (let i = 0; i < d.length; i += 4){ const n = (Math.random() - .5) * amp; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  x.putImageData(id, 0, 0);
  if (seedDots){ for (let i = 0; i < seedDots.n; i++){ x.fillStyle = seedDots.c; x.globalAlpha = Math.random() * .5 + .2;
    x.beginPath(); x.arc(Math.random() * w, Math.random() * h, Math.random() * seedDots.r + .4, 0, 7); x.fill(); } x.globalAlpha = 1; }
}
function rr(x, a, b, w, h, r){ x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
function wrapText(x, s, px, py, mw, lh){ let l = '', y = py; s.split(' ').forEach(w => { const t = l + w + ' '; if (x.measureText(t).width > mw && l){ x.fillText(l, px, y); l = w + ' '; y += lh; } else l = t; }); x.fillText(l, px, y); return y + lh; }

/* ======================= TEKSTUR PROSEDURAL ======================= */
const TEX = {};
function buatTekstur(){
  // karpet biru navy polos (1 tekstur = 1 m)
  let c = cv(512, 512), x = c.getContext('2d');
  noiseFill(x, 512, 512, '#1f2d52', 26);
  x.globalAlpha = .07; for (let i = 0; i < 9000; i++){ x.strokeStyle = Math.random() < .5 ? '#5a6d9a' : '#0c1530';
    const a = Math.random() * 512, b = Math.random() * 512, r = Math.random() * 6.3; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(r) * 3, b + Math.sin(r) * 3); x.stroke(); } x.globalAlpha = 1;
  TEX.navy = ctex(c); TEX.navyBump = ctex(c, 1, 1, false);

  // karpet tile 50x50 cm bergaris gradasi biru (1 tekstur = 2 m = 4x4 tile)
  c = cv(1024, 1024); x = c.getContext('2d');
  const pal = [['#26375a', '#3d5578', '#5c7699'], ['#4a6386', '#6e88a8', '#93a9c3'], ['#33486c', '#57708f', '#8299b5']];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++){
    const px = i * 256, py = j * 256, p = pal[(i * 3 + j * 2 + (i * j) % 2) % 3], vert = (i + j) % 2 === 0, flip = (i * 7 + j * 3) % 2 === 0;
    for (let k = 0; k < 256; k += 2){
      const f = k / 256, band = f < .33 ? 0 : f < .66 ? 1 : 2, col = p[flip ? 2 - band : band];
      x.fillStyle = col; x.globalAlpha = 1;
      if (vert) x.fillRect(px + k, py, 2, 256); else x.fillRect(px, py + k, 256, 2);
      if (k % 6 === 0){ x.fillStyle = k % 12 === 0 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,20,.16)';
        if (vert) x.fillRect(px + k, py, 1, 256); else x.fillRect(px, py + k, 256, 1); }
    }
    x.strokeStyle = 'rgba(10,18,35,.55)'; x.lineWidth = 2; x.strokeRect(px + 1, py + 1, 254, 254);
  }
  const id = x.getImageData(0, 0, 1024, 1024), d = id.data; for (let i = 0; i < d.length; i += 4){ const n = (Math.random() - .5) * 18; d[i] += n; d[i + 1] += n; d[i + 2] += n; } x.putImageData(id, 0, 0);
  TEX.tile = ctex(c);

  // plafon akustik 60x60 (1 tekstur = 1.2 m)
  c = cv(512, 512); x = c.getContext('2d');
  noiseFill(x, 512, 512, '#ecebe6', 10, {n: 2600, c: '#8d8a82', r: 1.1});
  x.fillStyle = '#fbfbf9'; [0, 256].forEach(v => { x.fillRect(v, 0, 7, 512); x.fillRect(0, v, 512, 7); });
  x.fillStyle = 'rgba(0,0,0,.18)'; [0, 256].forEach(v => { x.fillRect(v + 7, 0, 2, 512); x.fillRect(0, v + 7, 512, 2); });
  TEX.plafon = ctex(c);

  // dinding putih gading
  c = cv(256, 256); x = c.getContext('2d'); noiseFill(x, 256, 256, '#e4ded4', 7); TEX.dinding = ctex(c);
  c = cv(256, 256); x = c.getContext('2d'); noiseFill(x, 256, 256, '#eceff1', 6); TEX.dindingKantor = ctex(c);

  // kertas laporan
  c = cv(128, 180); x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 180);
  x.fillStyle = '#2b4c8c'; x.fillRect(12, 12, 60, 8); x.fillStyle = '#b9bec6';
  for (let y = 30; y < 168; y += 9) x.fillRect(12, y, 104 - (y % 27 === 3 ? 40 : Math.random() * 20), 3);
  x.strokeStyle = '#c8ccd2'; x.strokeRect(70, 110, 46, 40);
  TEX.kertas = ctex(c);

  // layar mesin biometrik
  c = cv(64, 96); x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 96); g.addColorStop(0, '#0e3c66'); g.addColorStop(1, '#05182b');
  x.fillStyle = g; x.fillRect(0, 0, 64, 96); x.strokeStyle = '#4fd2ff'; x.lineWidth = 2; x.beginPath(); x.ellipse(32, 40, 14, 18, 0, 0, 7); x.stroke();
  x.fillStyle = '#4fd2ff'; x.fillRect(14, 74, 36, 4); x.fillStyle = '#ff3b30'; x.fillRect(10, 8, 6, 6);
  TEX.bio = ctex(c);

  // stiker kuning peringatan
  c = cv(128, 160); x = c.getContext('2d'); x.fillStyle = '#ffd400'; x.fillRect(0, 0, 128, 160);
  x.fillStyle = '#111'; x.font = 'bold 18px Arial'; x.textAlign = 'center'; x.fillText('PERHATIAN', 64, 26);
  x.beginPath(); x.moveTo(64, 40); x.lineTo(100, 104); x.lineTo(28, 104); x.closePath(); x.lineWidth = 6; x.strokeStyle = '#111'; x.stroke();
  x.fillRect(61, 58, 6, 26); x.fillRect(61, 90, 6, 6); x.font = 'bold 13px Arial'; x.fillText('MATIKAN LAMPU', 64, 128); x.fillText('SAAT KELUAR', 64, 146);
  TEX.stiker = ctex(c);

  // stiker sandblast pintu kaca (pita buram setinggi dada)
  c = cv(64, 256); x = c.getContext('2d'); x.clearRect(0, 0, 64, 256);
  x.fillStyle = 'rgba(235,245,243,.18)'; x.fillRect(0, 0, 64, 256);
  x.fillStyle = 'rgba(240,248,246,.9)'; x.fillRect(0, 70, 64, 150);
  TEX.sandblast = ctex(c, 1, 1);

  // jendela luar (pepohonan) di balik roller blind
  c = cv(128, 64); x = c.getContext('2d'); const g2 = x.createLinearGradient(0, 0, 0, 64); g2.addColorStop(0, '#cfe3ee'); g2.addColorStop(1, '#9fbfa0');
  x.fillStyle = g2; x.fillRect(0, 0, 128, 64); for (let i = 0; i < 60; i++){ x.fillStyle = `rgba(${40 + Math.random() * 40},${90 + Math.random() * 60},${40},.8)`; x.beginPath(); x.arc(Math.random() * 128, 30 + Math.random() * 34, 4 + Math.random() * 8, 0, 7); x.fill(); }
  TEX.luar = ctex(c);
}

/* ======================= RENDERER & SCENE ======================= */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .9;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
document.body.appendChild(renderer.domElement);
try { renderer.xr.setFoveation(1); } catch(e){}

const scene = new THREE.Scene();
scene.background = new THREE.Color('#1a2230');
const pmrem = new THREE.PMREMGenerator(renderer);
const ENV = pmrem.fromScene(new RoomEnvironment(renderer), .04).texture;

/* ---- operator: dolly (cerita) -> fxPivot (goyang/jatuh, poros di kepala) -> fxInner -> kamera ---- */
const dolly = new THREE.Group(); scene.add(dolly);
const PIVOT_Y = 1.5;
const fxPivot = new THREE.Group(); fxPivot.position.y = PIVOT_Y; dolly.add(fxPivot);
const fxInner = new THREE.Group(); fxInner.position.y = -PIVOT_Y; fxPivot.add(fxInner);
const camera = new THREE.PerspectiveCamera(80, innerWidth / innerHeight, .03, 80);
camera.position.set(0, 1.65, 0); fxInner.add(camera);
const viewCam = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, .03, 80); scene.add(viewCam);
const orbit = new OrbitControls(viewCam, renderer.domElement); orbit.enabled = false; orbit.target.set(.4, 1, -2.9);

/* ======================= MATERIAL ======================= */
let MAT;
function buatMaterial(){
  const S = (o) => new THREE.MeshStandardMaterial(o);
  MAT = {
    navy: S({ map: TEX.navy, bumpMap: TEX.navyBump, bumpScale: 1.2, roughness: .92, metalness: 0 }),
    tile: S({ map: TEX.tile, roughness: .9, metalness: 0 }),
    plafon: S({ map: TEX.plafon, roughness: .95 }),
    dinding: S({ map: TEX.dinding, roughness: .9 }),
    dindingK: S({ map: TEX.dindingKantor, roughness: .88 }),
    plint: S({ color: '#5a2418', roughness: .55 }),
    putih: S({ color: '#f1f1ee', roughness: .5 }),
    kusen: S({ color: '#f4f4f2', roughness: .4, emissive: '#3c3c3a' }),
    buram: S({ color: '#d4e8e3', roughness: .3, metalness: 0, transparent: true, opacity: .97, envMap: ENV, envMapIntensity: .8 }),
    kaca: S({ color: '#bfe3dc', roughness: .04, metalness: 0, transparent: true, opacity: .16, envMap: ENV, envMapIntensity: 1.3, depthWrite: false }),
    sandblast: S({ map: TEX.sandblast, transparent: true, roughness: .3, envMap: ENV, envMapIntensity: 1.0, depthWrite: false, side: THREE.DoubleSide }),
    stainless: S({ color: '#d7dbe0', roughness: .18, metalness: 1, envMap: ENV, envMapIntensity: 1.2 }),
    hitam: S({ color: '#17181a', roughness: .45 }),
    hitamDop: S({ color: '#222326', roughness: .8 }),
    oranye: S({ color: '#ff7a12', roughness: .7, emissive: '#3a1400' }),
    lampuHangat: new THREE.MeshBasicMaterial({ color: '#fff1d6', toneMapped: false }),
    lampuDingin: new THREE.MeshBasicMaterial({ color: '#f4fbff', toneMapped: false }),
    meja: S({ color: '#f3f3f1', roughness: .35 }),
    layar: S({ color: '#0d1016', roughness: .2, metalness: .3, envMap: ENV, envMapIntensity: .6 }),
    blind: S({ color: '#d8cfa6', roughness: .85, emissive: '#3a3420' }),
    kuning: S({ color: '#f2c200', roughness: .6 }),
    kayu: S({ color: '#a67a4c', roughness: .6 }),
    daun: S({ color: '#2f6b35', roughness: .8 }),
    pot: S({ color: '#ececec', roughness: .5 }),
    bio: new THREE.MeshBasicMaterial({ map: TEX.bio, toneMapped: false }),
    stiker: S({ map: TEX.stiker, roughness: .6 }),
    luar: new THREE.MeshBasicMaterial({ map: TEX.luar, toneMapped: false })
  };
}
function box(w, h, d, m, x, y, z, p, shadow){ const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); (p || scene).add(b); if (shadow){ b.castShadow = true; b.receiveShadow = true; } return b; }
function plane(w, h, m, x, y, z, rx, ry, p){ const g = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); g.position.set(x, y, z); g.rotation.set(rx || 0, ry || 0, 0); (p || scene).add(g); return g; }
function texPlane(w, h, mBase, rx, ry){ const m = mBase.clone(); m.map = mBase.map.clone(); m.map.repeat.set(rx, ry); m.map.needsUpdate = true; if (m.bumpMap){ m.bumpMap = mBase.bumpMap.clone(); m.bumpMap.repeat.set(rx, ry); m.bumpMap.needsUpdate = true; } return m; }

/* ======================= DINDING DENGAN BUKAAN ======================= */
// dinding sepanjang sumbu (dir 'z' = dinding di x tetap, 'x' = dinding di z tetap), dengan lubang [a,b] x [0,hh]
function dinding(dir, tetap, a, b, H, lubang, mat, sisi){
  const segs = []; let cur = a; (lubang || []).sort((p, q) => p.a - q.a).forEach(L => { segs.push({a: cur, b: L.a, y0: 0, y1: H}); if (L.y0 > 0) segs.push({a: L.a, b: L.b, y0: 0, y1: L.y0}); segs.push({a: L.a, b: L.b, y0: L.y1, y1: H}); cur = L.b; });
  segs.push({a: cur, b: b, y0: 0, y1: H});
  segs.forEach(s => { const L = s.b - s.a, h = s.y1 - s.y0; if (L <= .001 || h <= .001) return;
    const m = texPlane(L, h, mat, L, h); const g = new THREE.Mesh(new THREE.PlaneGeometry(L, h), m); g.receiveShadow = true;
    const c = (s.a + s.b) / 2, y = (s.y0 + s.y1) / 2;
    if (dir === 'z'){ g.position.set(tetap, y, c); g.rotation.y = sisi > 0 ? Math.PI / 2 : -Math.PI / 2; }
    else { g.position.set(c, y, tetap); g.rotation.y = sisi > 0 ? 0 : Math.PI; }
    scene.add(g); });
}
function plint(dir, tetap, a, b, sisi, lubang){
  const segs = []; let cur = a; (lubang || []).forEach(L => { segs.push([cur, L.a]); cur = L.b; }); segs.push([cur, b]);
  segs.forEach(([p, q]) => { const L = q - p; if (L < .01) return;
    if (dir === 'z') box(.012, .1, L, MAT.plint, tetap + sisi * .006, .05, (p + q) / 2);
    else box(L, .1, .012, MAT.plint, (p + q) / 2, .05, tetap + sisi * .006); });
}
function lantai(x0, x1, z0, z1, mat, rep, y){
  const w = x1 - x0, d = z1 - z0, m = texPlane(w, d, mat, w / rep, d / rep);
  const g = plane(w, d, m, (x0 + x1) / 2, y || 0, (z0 + z1) / 2, -Math.PI / 2); g.receiveShadow = true; return g;
}
function plafon(x0, x1, z0, z1, h){
  const w = x1 - x0, d = z1 - z0, m = texPlane(w, d, MAT.plafon, w / 1.2, d / 1.2);
  return plane(w, d, m, (x0 + x1) / 2, h, (z0 + z1) / 2, Math.PI / 2);
}

/* ======================= BANGUN KORIDOR ======================= */
function bangunKoridor(){
  lantai(KOR.x0, KOR.x1, KOR.z0, KOR.z1, MAT.navy, 1);
  plafon(KOR.x0, KOR.x1, KOR.z0, KOR.z1, KOR.h);
  // dinding kiri (dalam koridor menghadap +x)
  dinding('z', KOR.x0, KOR.z0, KOR.z1, KOR.h, [{a: LORONG.zA, b: LORONG.zB, y0: 0, y1: 2.25}], MAT.dinding, 1);
  plint('z', KOR.x0, KOR.z0, KOR.z1, 1, [{a: LORONG.zA, b: LORONG.zB}]);
  // dinding kanan: pintu kanan + jendela kaca buram
  const JEN = { a: -1.95, b: 1.7, y0: .95, y1: 2.12 };
  dinding('z', KOR.x1, KOR.z0, KOR.z1, KOR.h, [{a: PINTU.zA, b: PINTU.zB, y0: 0, y1: PINTU.h}, JEN], MAT.dinding, -1);
  plint('z', KOR.x1, KOR.z0, KOR.z1, -1, [{a: PINTU.zA, b: PINTU.zB}]);
  // sisi ruang kerja dari dinding yang sama
  dinding('z', KOR.x1 + .1, KANTOR.z0, KANTOR.z1, KANTOR.h, [{a: PINTU.zA, b: PINTU.zB, y0: 0, y1: PINTU.h}, JEN], MAT.dindingK, 1);
  // tebal dinding (kusen dalam) & tepi atas pintu
  box(.1, KOR.h - PINTU.h, PINTU.zB - PINTU.zA, MAT.dinding, KOR.x1 + .05, (KOR.h + PINTU.h) / 2, PINTU_ZC);
  // kusen putih pintu kanan
  const kz = [PINTU.zA - .025, PINTU.zB + .025];
  kz.forEach(z => box(.12, PINTU.h, .05, MAT.kusen, KOR.x1 + .05, PINTU.h / 2, z, null, true));
  box(.13, .06, PINTU.zB - PINTU.zA + .1, MAT.kusen, KOR.x1 + .05, PINTU.h + .02, PINTU_ZC);
  // jendela kaca buram berbingkai putih
  const jw = JEN.b - JEN.a, jh = JEN.y1 - JEN.y0, jc = (JEN.a + JEN.b) / 2, jy = (JEN.y0 + JEN.y1) / 2;
  box(.03, jh, jw, MAT.buram, KOR.x1 + .05, jy, jc);
  [[jw + .12, .06, JEN.y0 - .03], [jw + .12, .06, JEN.y1 + .03]].forEach(([w, h, y]) => box(.14, h, w, MAT.kusen, KOR.x1 + .03, y, jc));
  [JEN.a - .03, JEN.b + .03].forEach(z => box(.14, jh, .06, MAT.kusen, KOR.x1 + .03, jy, z));
  // dinding belakang
  dinding('x', KOR.z1, KOR.x0, KOR.x1, KOR.h, [{a: BELAKANG.xA, b: BELAKANG.xB, y0: 0, y1: BELAKANG.h}], MAT.dinding, -1);
  plint('x', KOR.z1, KOR.x0, KOR.x1, -1, [{a: BELAKANG.xA, b: BELAKANG.xB}]);
  // dinding ujung dengan pintu kaca
  dinding('x', KOR.z0, KOR.x0, KOR.x1, KOR.h, [{a: UJUNG.xA, b: UJUNG.xB, y0: 0, y1: UJUNG.h}], MAT.dinding, 1);
  plint('x', KOR.z0, KOR.x0, KOR.x1, 1, [{a: UJUNG.xA, b: UJUNG.xB}]);
  [UJUNG.xA - .025, UJUNG.xB + .025].forEach(x => box(.05, UJUNG.h, .12, MAT.kusen, x, UJUNG.h / 2, KOR.z0 - .05, null, true));
  box(UJUNG.xB - UJUNG.xA + .1, .06, .13, MAT.kusen, (UJUNG.xA + UJUNG.xB) / 2, UJUNG.h + .02, KOR.z0 - .05);
  box(UJUNG.xB - UJUNG.xA, KOR.h - UJUNG.h, .1, MAT.dinding, (UJUNG.xA + UJUNG.xB) / 2, (KOR.h + UJUNG.h) / 2, KOR.z0 - .05);
  // stopkontak dinding kiri
  box(.012, .08, .08, MAT.putih, KOR.x0 + .006, .32, -1.1); box(.014, .03, .012, MAT.hitamDop, KOR.x0 + .01, .32, -1.115); box(.014, .03, .012, MAT.hitamDop, KOR.x0 + .01, .32, -1.085);
  bangunLorongKiri(); bangunPintuBelakang();
  // list plafon putih (cornice)
  box(.03, .03, KOR.z1 - KOR.z0, MAT.putih, KOR.x0 + .015, KOR.h - .015, (KOR.z0 + KOR.z1) / 2);
  box(.03, .03, KOR.z1 - KOR.z0, MAT.putih, KOR.x1 - .015, KOR.h - .015, (KOR.z0 + KOR.z1) / 2);
  // lampu panel persegi warm white
  [-1.25, 1.35].forEach(z => { box(.3, .02, .3, MAT.lampuHangat, 0, KOR.h - .01, z); box(.34, .015, .34, MAT.putih, 0, KOR.h - .006, z); });
  // sprinkler & detektor asap
  sprinkler(0.32, KOR.h, -1.95); sprinkler(-.2, KOR.h, .8);
  const sd = new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, .04, 20), MAT.putih); sd.position.set(-.25, KOR.h - .02, -2.2); scene.add(sd);
  // CCTV dome hitam dekat pintu ujung
  [[-.12, -3.25], [.42, -3.25]].forEach(([x, z]) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .025, 20), MAT.putih); b.position.set(x, KOR.h - .012, z); scene.add(b);
    const d = new THREE.Mesh(new THREE.SphereGeometry(.05, 18, 10, 0, 6.3, Math.PI / 2, Math.PI / 2), MAT.layar); d.position.set(x, KOR.h - .025, z); scene.add(d); });
}
/* ---- lorong kiri di ujung koridor (jalur datang karyawan) ---- */
function bangunLorongKiri(){
  const L = LORONG;
  lantai(L.x0, L.x1, L.zA, L.zB, MAT.navy, 1);
  plafon(L.x0, L.x1, L.zA, L.zB, L.h);
  dinding('x', L.zA, L.x0, L.x1, L.h, [], MAT.dinding, 1); plint('x', L.zA, L.x0, L.x1, 1);
  dinding('x', L.zB, L.x0, L.x1, L.h, [], MAT.dinding, -1); plint('x', L.zB, L.x0, L.x1, -1);
  dinding('z', L.x0, L.zA, L.zB, L.h, [], MAT.dinding, 1);
  box(.02, L.h - 2.25, L.zB - L.zA, MAT.dinding, L.x1 - .01, (L.h + 2.25) / 2, (L.zA + L.zB) / 2);
  box(.06, .04, L.zB - L.zA, MAT.putih, L.x1, 2.23, (L.zA + L.zB) / 2);
  [-2.2, -4.6].forEach(x => { box(.3, .02, .3, MAT.lampuHangat, x, L.h - .01, (L.zA + L.zB) / 2); box(.34, .015, .34, MAT.putih, x, L.h - .006, (L.zA + L.zB) / 2); });
  const Lp = new THREE.PointLight('#ffd7a8', 3.2, 5, 1.6); Lp.position.set(-3.2, L.h - .15, (L.zA + L.zB) / 2); scene.add(Lp);
  // pintu kayu & papan informasi di ujung lorong kiri
  box(.04, 2.05, .9, MAT.kayu, L.x0 + .02, 1.025, (L.zA + L.zB) / 2); box(.05, .03, .14, MAT.stainless, L.x0 + .05, 1.0, (L.zA + L.zB) / 2 + .32);
  box(.9, .6, .02, MAT.putih, -3.4, 1.45, L.zA + .012); box(.86, .56, .01, MAT.kuning, -3.4, 1.45, L.zA + .02);
}
/* ---- pintu kaca di belakang operator + lobi kecil di baliknya ---- */
function bangunPintuBelakang(){
  const B = BELAKANG, W = B.xB - B.xA, P = LOBI;
  [B.xA - .025, B.xB + .025].forEach(x => box(.05, B.h, .12, MAT.kusen, x, B.h / 2, KOR.z1 + .05, null, true));
  box(W + .1, .06, .13, MAT.kusen, 0, B.h + .02, KOR.z1 + .05);
  box(W, KOR.h - B.h, .1, MAT.dinding, 0, (KOR.h + B.h) / 2, KOR.z1 + .05);
  const g = new THREE.Group(); g.position.set(0, 0, KOR.z1 + .05); scene.add(g);
  const kaca = new THREE.Mesh(new THREE.PlaneGeometry(W - .02, B.h - .03), MAT.sandblast); kaca.position.y = B.h / 2; kaca.rotation.y = Math.PI; kaca.renderOrder = 2; g.add(kaca);
  [-1, 1].forEach(sz => { const h = new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, .7, 12), MAT.stainless); h.position.set(B.xB - .1, 1.0, sz * .06); g.add(h);
    box(.018, .018, .06, MAT.stainless, B.xB - .1, 1.3, sz * .03, g); box(.018, .018, .06, MAT.stainless, B.xB - .1, .7, sz * .03, g); });
  box(.16, .06, .03, MAT.stainless, B.xA + .09, .04, 0, g); box(.16, .06, .03, MAT.stainless, B.xA + .09, B.h - .04, 0, g);
  box(.1, .012, .3, MAT.stainless, B.xA + .08, .006, KOR.z1 + .05);
  // lobi di balik pintu
  lantai(P.x0, P.x1, P.z0 + .1, P.z1, MAT.tile, 2, .001); plafon(P.x0, P.x1, P.z0 + .1, P.z1, P.h);
  dinding('x', P.z1, P.x0, P.x1, P.h, [], MAT.dindingK, -1);
  dinding('z', P.x0, P.z0, P.z1, P.h, [], MAT.dindingK, 1); dinding('z', P.x1, P.z0, P.z1, P.h, [], MAT.dindingK, -1);
  box(.3, .02, .3, MAT.lampuDingin, 0, P.h - .01, 4.4);
  const Lb = new THREE.PointLight('#eef6ff', 3, 4, 1.6); Lb.position.set(0, P.h - .2, 4.4); scene.add(Lb);
}
function sprinkler(x, h, z){
  const p = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .05, 8), MAT.stainless); p.position.set(x, h - .025, z); scene.add(p);
  const d = new THREE.Mesh(new THREE.CylinderGeometry(.035, .02, .01, 12), MAT.stainless); d.position.set(x, h - .055, z); scene.add(d);
}

/* ======================= PINTU-PINTU KACA ======================= */
let pintuUjung;
function bangunPintu(){
  // pintu kanan: kaca frameless terbuka ke dalam (engsel lantai di sisi zA)
  const W = PINTU.zB - PINTU.zA - .02, Hd = PINTU.h - .03;
  const eng = new THREE.Group(); eng.position.set(KOR.x1 + .09, 0, PINTU.zA + .01); scene.add(eng);
  eng.rotation.y = Math.PI * .47; // terbuka ke arah ruang kerja
  const kaca = box(.012, Hd, W, MAT.kaca, 0, Hd / 2 + .01, W / 2, eng); kaca.renderOrder = 2;
  box(.03, .07, .16, MAT.stainless, 0, .045, .08, eng); // patch fitting bawah
  box(.03, .07, .16, MAT.stainless, 0, Hd - .02, .08, eng); // patch fitting atas
  [-1, 1].forEach(s => { box(.08 , .018, .018, MAT.stainless, s * .045, 1.05, W - .1, eng); box(.08, .018, .018, MAT.stainless, s * .045, .45, W - .1, eng);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, .72, 12), MAT.stainless); h.position.set(s * .085, .75, W - .1); eng.add(h); });
  box(.3, .012, .1, MAT.stainless, KOR.x1 + .12, .006, PINTU.zA + .06); // floor hinge
  box(.08, .04, .14, MAT.stainless, KOR.x1 + .09, PINTU.h - .02, PINTU.zA + .07);     // patch atas kusen

  // mesin biometrik, saklar, stiker kuning (di kanan kusen bila dilihat dari koridor = sisi +z)
  const bz = PINTU.zB + .22;
  box(.028, .17, .075, MAT.hitam, KOR.x1 - .014, 1.36, bz);
  plane(.05, .075, MAT.bio, KOR.x1 - .029, 1.39, bz, 0, -Math.PI / 2);
  box(.014, .09, .09, MAT.putih, KOR.x1 - .007, 1.4, bz + .21); box(.016, .04, .03, MAT.kusen, KOR.x1 - .016, 1.4, bz + .21);
  plane(.07, .09, MAT.stiker, KOR.x1 - .001, 1.29, bz + .21, 0, -Math.PI / 2);

  // pintu ujung: kaca dengan sandblast setinggi dada, terbuka ke ruang di baliknya
  pintuUjung = new THREE.Group(); pintuUjung.position.set(UJUNG.xA + .01, 0, KOR.z0 - .1); scene.add(pintuUjung);
  pintuUjung.rotation.y = Math.PI * .5 * .82;
  const w2 = UJUNG.xB - UJUNG.xA - .02;
  const k2 = new THREE.Mesh(new THREE.PlaneGeometry(w2, UJUNG.h - .03), MAT.sandblast); k2.position.set(w2 / 2, UJUNG.h / 2, 0); pintuUjung.add(k2);
  const h2 = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .6, 12), MAT.stainless); h2.position.set(w2 - .08, 1.0, .05); pintuUjung.add(h2);
  box(.15, .06, .03, MAT.stainless, .08, .04, 0, pintuUjung); box(.15, .06, .03, MAT.stainless, .08, UJUNG.h - .04, 0, pintuUjung);
}

/* ======================= RUANG DI BALIK PINTU UJUNG ======================= */
function bangunVestibul(){
  lantai(VEST.x0, VEST.x1, VEST.z0, VEST.z1 - .1, MAT.tile, 2, .001);
  plafon(VEST.x0, VEST.x1, VEST.z0, VEST.z1 - .1, VEST.h);
  dinding('x', VEST.z0, VEST.x0, VEST.x1, VEST.h, [], MAT.dindingK, 1);
  dinding('z', VEST.x0, VEST.z0, VEST.z1, VEST.h, [], MAT.dindingK, 1);
  dinding('z', VEST.x1, VEST.z0, VEST.z1, VEST.h, [], MAT.dindingK, -1);
  dinding('x', VEST.z1 - .1, VEST.x0, VEST.x1, VEST.h, [{a: UJUNG.xA, b: UJUNG.xB, y0: 0, y1: UJUNG.h}], MAT.dindingK, -1);
  // partisi kaca buram yang menyembunyikan karyawan
  const pg = plane(1.1, 1.9, MAT.sandblast, .15, 1.0, -4.55, 0, 0); pg.renderOrder = 2;
  box(1.1, .04, .04, MAT.stainless, .15, 1.95, -4.55); box(.04, 1.95, .04, MAT.stainless, -.4, .975, -4.55);
  // marka lantai kuning
  box(.06, .004, .9, MAT.kuning, UJUNG.xB + .1, .003, -3.98); box(1.6, .004, .06, MAT.kuning, -.4, .003, -3.72);
  box(.3, .02, .3, MAT.lampuDingin, 0, VEST.h - .01, -4.9);
  meja(-1.6, -3.95, Math.PI); kursi(-1.6, -4.55, 0);
}

/* ======================= RUANG KERJA OPEN-PLAN ======================= */
function kursi(x, z, ry){
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  for (let i = 0; i < 5; i++){ const a = i / 5 * Math.PI * 2, l = box(.3, .025, .04, MAT.hitam, Math.cos(a) * .14, .07, Math.sin(a) * .14, g); l.rotation.y = -a; }
  const tiang = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .34, 10), MAT.hitam); tiang.position.y = .25; g.add(tiang);
  box(.5, .08, .48, MAT.hitamDop, 0, .46, 0, g, true);
  box(.46, .6, .03, MAT.hitam, 0, .86, -.25, g, true);
  box(.38, .5, .01, MAT.oranye, 0, .88, -.23, g);
  [-1, 1].forEach(s => box(.04, .2, .3, MAT.hitam, s * .25, .58, -.02, g));
  return g;
}
function meja(x, z, ry, lengkap){
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  box(1.4, .03, .72, MAT.meja, 0, .74, 0, g, true);
  box(.42, .7, .6, MAT.meja, .45, .36, 0, g, true);
  [.18, .36, .54].forEach(y => box(.3, .004, .01, MAT.stainless, .45, y, .302, g));
  box(.03, .72, .66, MAT.meja, -.67, .36, 0, g);
  if (lengkap !== false){
    box(.55, .33, .025, MAT.layar, -.1, 1.0, -.22, g, true); box(.04, .2, .04, MAT.hitam, -.1, .84, -.24, g); box(.2, .01, .15, MAT.hitam, -.1, .755, -.24, g);
    const lt = box(.32, .012, .22, MAT.layar, .35, .76, .08, g); lt.rotation.y = .3;
    box(.22, .03, .3, MAT.putih, -.45, .77, .1, g);
  }
  return g;
}
function bangunKantor(){
  lantai(KANTOR.x0 + .1, KANTOR.x1, KANTOR.z0, KANTOR.z1, MAT.tile, 2, .001);
  lantai(KOR.x1 - .01, KOR.x1 + .1, PINTU.zA, PINTU.zB, MAT.tile, 2, .0015); // ambang pintu
  plafon(KANTOR.x0 + .1, KANTOR.x1, KANTOR.z0, KANTOR.z1, KANTOR.h);
  dinding('x', KANTOR.z0, KANTOR.x0, KANTOR.x1, KANTOR.h, [], MAT.dindingK, 1);
  dinding('x', KANTOR.z1, KANTOR.x0, KANTOR.x1, KANTOR.h, [], MAT.dindingK, -1);
  // dinding jauh dengan jendela + roller blind krem
  const jendela = [];
  for (let z = -7.6; z <= 3.6; z += 2.2) jendela.push({a: z - .55, b: z + .55, y0: .9, y1: 2.3});
  dinding('z', KANTOR.x1, KANTOR.z0, KANTOR.z1, KANTOR.h, jendela, MAT.dindingK, -1);
  jendela.forEach(j => { const c = (j.a + j.b) / 2;
    plane(1.1, 1.4, MAT.luar, KANTOR.x1 + .05, 1.6, c, 0, -Math.PI / 2);
    box(.02, 1.05, 1.08, MAT.blind, KANTOR.x1 - .04, 1.77, c); box(.03, .04, 1.1, MAT.putih, KANTOR.x1 - .04, 1.25, c);
    box(.08, 1.44, .04, MAT.kusen, KANTOR.x1 - .02, 1.6, j.a); box(.08, 1.44, .04, MAT.kusen, KANTOR.x1 - .02, 1.6, j.b); });
  // kolom putih
  [-5.8, -1.4, 3.0].forEach(z => box(.5, KANTOR.h, .5, MAT.dindingK, KANTOR.x1 - .25, KANTOR.h / 2, z, null, true));
  // lampu persegi panjang cool white
  for (let x = 2.0; x < KANTOR.x1 - .5; x += 2.4) for (let z = -7.5; z < 4.5; z += 2.4){
    box(1.2, .02, .3, MAT.lampuDingin, x, KANTOR.h - .01, z); }
  for (let x = 3.2; x < KANTOR.x1; x += 2.4) for (let z = -6.3; z < 4.5; z += 3.6) sprinkler(x, KANTOR.h, z);
  // gugusan meja kerja (jauh dari ambang pintu)
  const kluster = (cx, cz) => { [-1, 1].forEach(s => [0, 1, 2].forEach(i => {
    const z = cz + (i - 1) * 1.45; meja(cx + s * .37, z, s > 0 ? Math.PI / 2 : -Math.PI / 2);
    kursi(cx + s * 1.15, z + rand(-.15, .15), (s > 0 ? -Math.PI / 2 : Math.PI / 2) + rand(-.4, .4)); }));
    box(.02, .35, 4.3, MAT.putih, cx, .92, cz); };
  kluster(3.4, -4.6); kluster(3.4, .4); kluster(7.4, -4.6); kluster(7.4, .4);
  // tas beroda hitam & tanaman
  const koper = box(.36, .55, .22, MAT.hitam, 2.0, .3, -1.75, null, true); koper.rotation.y = .4;
  box(.02, .3, .02, MAT.stainless, 2.0, .7, -1.75);
  [[10.2, 4.3], [1.4, 4.4]].forEach(([x, z]) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.2, .15, .42, 16), MAT.pot); p.position.set(x, .21, z); scene.add(p);
    for (let i = 0; i < 7; i++){ const d = new THREE.Mesh(new THREE.SphereGeometry(rand(.14, .22), 10, 8), MAT.daun); d.position.set(x + rand(-.16, .16), .55 + rand(0, .55), z + rand(-.16, .16)); d.scale.y = 1.4; scene.add(d); } });
}

/* ======================= PENCAHAYAAN ======================= */
let lampuKantor;
function bangunCahaya(){
  scene.add(new THREE.HemisphereLight('#fff3e2', '#6a6e7c', .42));
  [[-1.25, 4.2], [1.35, 3.6]].forEach(([z, i]) => { const L = new THREE.PointLight('#ffd7a8', i, 6, 1.6); L.position.set(0, KOR.h - .12, z); scene.add(L); });
  const Lv = new THREE.PointLight('#eef6ff', 5, 5, 1.6); Lv.position.set(0, VEST.h - .2, -4.9); scene.add(Lv);
  [[3.0, -2.9], [6.5, -5.0], [6.5, 1.0], [9.5, -2.0]].forEach(([x, z]) => { const L = new THREE.PointLight('#eaf4ff', 9, 9, 1.4); L.position.set(x, KANTOR.h - .25, z); scene.add(L); });
  // spot dingin dari ruang kerja menyorot ambang pintu (bayangan lembut)
  lampuKantor = new THREE.SpotLight('#eef6ff', 40, 9, Math.PI / 4.2, .65, 1.3);
  lampuKantor.position.set(3.2, KANTOR.h - .15, -2.6); lampuKantor.target.position.set(.2, 0, PINTU_ZC);
  lampuKantor.castShadow = true; lampuKantor.shadow.mapSize.set(1024, 1024); lampuKantor.shadow.bias = -.0004; lampuKantor.shadow.radius = 4;
  lampuKantor.shadow.camera.near = .5; lampuKantor.shadow.camera.far = 9;
  scene.add(lampuKantor, lampuKantor.target);
  const kor = new THREE.SpotLight('#ffd7a8', 10, 6, Math.PI / 3, .8, 1.5);
  kor.position.set(0, KOR.h - .1, -1.25); kor.target.position.set(0, 0, -2.6); kor.castShadow = true; kor.shadow.mapSize.set(512, 512); kor.shadow.radius = 5; kor.shadow.bias = -.0005;
  scene.add(kor, kor.target);
}

/* =====================================================================
   PEKERJA (MESH STATIS TANPA RIG) + DEFORMASI VERTEX PROSEDURAL (SHADER)
   ===================================================================== */
const WU = {   // uniform bersama untuk semua material pekerja
  uPh: { value: 0 }, uRun: { value: 0 }, uLie: { value: 0 }, uHug: { value: 1 }, uSit: { value: 0 }, uSwing: { value: 0 },
  uHipY: { value: .92 }, uShY: { value: 1.41 }, uShX: { value: .18 }, uNeckY: { value: 1.5 },
  uHeadP: { value: 0 }, uHeadY: { value: 0 }, uTwist: { value: 0 },
  uHandL: { value: V3(.57, 1.0, 0) }, uHandR: { value: V3(-.57, 1.0, 0) }
};
const GLSL_DEF = /* glsl */`
uniform float uPh, uRun, uLie, uHug, uSit, uSwing, uHipY, uShY, uShX, uNeckY, uHeadP, uHeadY, uTwist;
uniform vec3 uHandL, uHandR;
mat3 dRX(float a){ float c = cos(a), s = sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
mat3 dRY(float a){ float c = cos(a), s = sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
mat3 dRZ(float a){ float c = cos(a), s = sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }
mat3 dRA(vec3 k, float a){ float c = cos(a), s = sin(a), t = 1. - c;
  return mat3(t*k.x*k.x + c, t*k.x*k.y + s*k.z, t*k.x*k.z - s*k.y,
              t*k.x*k.y - s*k.z, t*k.y*k.y + c, t*k.y*k.z + s*k.x,
              t*k.x*k.z + s*k.y, t*k.y*k.z - s*k.x, t*k.z*k.z + c); }
void dfm(inout vec3 p, inout vec3 n){
  vec3 p0 = p;
  // ---- KAKI: ayunan pinggul + tekukan lutut ----
  if (p0.y < uHipY + .12){
    float side = p0.x >= 0. ? 1. : -1.;
    float wl = smoothstep(uHipY + .10, uHipY - .10, p0.y) * smoothstep(0., .06, abs(p0.x));
    float sw = side * sin(uPh);
    float hipA = mix(mix(-.62 * uRun * sw, -1.38, uSit), -1.05 + side * .12 * sin(uPh * .4), uLie);
    float kneeA = mix(mix(uRun * (.18 + .85 * max(0., side * cos(uPh))), .1, uSit), 1.75, uLie);
    float kneeY = uHipY * .5;
    float wk = smoothstep(kneeY + .05, kneeY - .05, p0.y);
    mat3 K = dRX(kneeA * wk);
    vec3 kp = vec3(p0.x, kneeY, .02);
    vec3 q = K * (p0 - kp) + kp; vec3 m = K * n;
    mat3 Hm = dRX(hipA);
    vec3 hp = vec3(0., uHipY, 0.);
    q = Hm * (q - hp) + hp; m = Hm * m;
    p = mix(p, q, wl); n = normalize(mix(n, m, wl));
  }
  // ---- LENGAN: turunkan dari A-pose, peluk dokumen di dada, ayun saat lari ----
  for (int i = 0; i < 2; i++){
    float side = i == 0 ? 1. : -1.;
    vec3 S = vec3(side * uShX, uShY, 0.);
    vec3 Hn = i == 0 ? uHandL : uHandR;
    vec3 d0 = normalize(Hn - S);
    vec3 r = p0 - S; float s = dot(r, d0); float perp = length(r - d0 * s);
    float wa = smoothstep(-.03, .07, s) * smoothstep(.17, .11, perp) * step(0., side * p0.x);
    if (wa > 0.){
      vec3 kax = normalize(cross(d0, vec3(0., 0., 1.)));
      float wf = smoothstep(.24, .33, s);
      vec3 E = S + d0 * .29;
      mat3 F = dRA(kax, (1.7 * uHug + .25) * wf);
      vec3 q = F * (p0 - E) + E; vec3 m = F * n;
      float down = acos(clamp(dot(d0, vec3(0., -1., 0.)), -1., 1.)) - .10;
      float flex = mix(.45 * uHug + side * uSwing, -.5, uSit);
      mat3 U = dRY(-side * .5 * uHug) * dRX(-flex) * dRZ(-side * down);
      q = U * (q - S) + S; m = U * m;
      p = mix(p, q, wa); n = normalize(mix(n, m, wa));
    }
  }
  // ---- KEPALA: menunduk / menoleh ----
  float wh = smoothstep(uNeckY - .05, uNeckY + .03, p0.y);
  if (wh > 0.){ vec3 N = vec3(0., uNeckY, -.02); mat3 R = dRY(uHeadY * wh) * dRX(uHeadP * wh); p = R * (p - N) + N; n = R * n; }
  // ---- PUTARAN BAHU ----
  float wt = smoothstep(uHipY + .05, uShY, p0.y);
  if (wt > 0.){ vec3 C = vec3(0., uHipY, 0.); mat3 R = dRY(uTwist * wt); p = R * (p - C) + C; n = R * n; }
}
`;
function pasangDeformasi(mat, depth){
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, WU);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + GLSL_DEF)
      .replace('void main() {', 'void main() {\n  vec3 dfP = position; vec3 dfN = normal; dfm(dfP, dfN);')
      .replace('#include <begin_vertex>', 'vec3 transformed = dfP;');
    if (!depth) sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>',
      'vec3 objectNormal = dfN;\n#ifdef USE_TANGENT\n vec3 objectTangent = vec3( tangent.xyz );\n#endif');
  };
  mat.customProgramCacheKey = () => 'pekerjaDeform' + (depth ? 'D' : '');
  return mat;
}

const worker = {
  root: new THREE.Group(),   // di lantai, posisi & arah lari
  pelvis: new THREE.Group(), // poros pinggul untuk condong / jatuh
  body: new THREE.Group(),   // mesh pekerja (kaki di y = 0)
  docs: null, proxy: false, deform: false, hipY: .92
};
worker.root.add(worker.pelvis); worker.pelvis.add(worker.body); scene.add(worker.root);

function terapkanMeshPekerja(geos, mats){
  // geos sudah dalam meter, kaki di y=0, pinggul di (0, hipY, 0), menghadap +Z
  worker.body.clear();
  let n = 0; geos.forEach(g => n += g.attributes.position.count);
  worker.deform = CFG.deformasi && n < 600000;
  geos.forEach((g, i) => {
    if (!g.attributes.normal) g.computeVertexNormals();
    let m = mats[i]; m = Array.isArray(m) ? m.map(x => x.clone()) : m.clone();
    (Array.isArray(m) ? m : [m]).forEach(x => {
      if ('roughness' in x) x.roughness = Math.max(x.roughness ?? 1, .55);
      if ('metalness' in x) x.metalness = Math.min(x.metalness ?? 0, .05);
      if (worker.deform) pasangDeformasi(x, false);
    });
    const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
    if (worker.deform){ mesh.customDepthMaterial = pasangDeformasi(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), true); }
    worker.body.add(mesh);
  });
  // ukur titik tangan (ujung terjauh kiri / kanan di atas pinggul)
  const hip = worker.hipY; let L = V3(.57, 1.0, 0), R = V3(-.57, 1.0, 0), mx = -1, mn = 1; const v = new THREE.Vector3();
  geos.forEach(g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++){ v.fromBufferAttribute(p, i); if (v.y < hip - .25) continue;
    if (v.x > mx){ mx = v.x; L.copy(v); } if (v.x < mn){ mn = v.x; R.copy(v); } } });
  WU.uHandL.value.copy(L); WU.uHandR.value.copy(R);
  const k = CFG.tinggiPekerja / 1.72;
  WU.uHipY.value = hip; WU.uShY.value = 1.41 * k; WU.uShX.value = .18 * k; WU.uNeckY.value = 1.5 * k;
  worker.pelvis.position.y = hip; worker.body.position.y = -hip;
  buatDokumen();
}

function muatPekerja(){
  return new Promise(res => {
    new GLTFLoader().load(encodeURI(CFG.modelPekerja), gltf => {
      try {
        const sc = gltf.scene; sc.updateMatrixWorld(true);
        const geos = [], mats = []; const box3 = new THREE.Box3();
        sc.traverse(o => { if (o.isMesh && o.geometry && o.geometry.attributes.position){
          const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld);
          ['skinIndex', 'skinWeight'].forEach(a => g.deleteAttribute(a));
          if (CFG.putarModel) g.rotateY(THREE.MathUtils.degToRad(CFG.putarModel));
          g.computeBoundingBox(); box3.union(g.boundingBox); geos.push(g); mats.push(o.material); } });
        if (!geos.length) throw new Error('GLB tidak berisi mesh');
        const size = box3.getSize(new THREE.Vector3()), s = CFG.tinggiPekerja / size.y;
        // origin = pelvis. Bila origin jauh dari tengah badan, pakai tengah kotak sebagai poros.
        const c = box3.getCenter(new THREE.Vector3());
        const ox = Math.abs(c.x) > size.x * .25 ? c.x : 0, oz = Math.abs(c.z) > size.z * .4 ? c.z : 0;
        let hip = -box3.min.y * s; if (hip < .6 || hip > 1.15) hip = .535 * CFG.tinggiPekerja;
        geos.forEach(g => { g.translate(-ox, 0, -oz); g.scale(s, s, s); g.translate(0, -box3.min.y * s, 0); });
        worker.hipY = hip; worker.proxy = false;
        terapkanMeshPekerja(geos, mats);
        setStat(`Model <b>${CFG.modelPekerja}</b> dimuat (${geos.reduce((a, g) => a + g.attributes.position.count, 0).toLocaleString('id-ID')} vertex). Gerak lari: ${worker.deform ? 'deformasi vertex' : 'gerak seluruh badan'}.`);
      } catch(e){ console.error(e); buatProxy(); }
      res();
    }, ev => { if (ev.total) setLoad(.3 + .6 * ev.loaded / ev.total, 'Memuat model pekerja…'); }, () => { buatProxy(); res(); });
  });
}

// ---- proxy humanoid berseragam biru-abu (bila GLB belum ada) ----
function buatProxy(){
  const parts = [];
  const add = (geo, col, pos, quat) => { geo = geo.toNonIndexed(); if (quat) geo.applyQuaternion(quat); geo.translate(pos.x, pos.y, pos.z);
    const c = new THREE.Color(col), n = geo.attributes.position.count, arr = new Float32Array(n * 3); for (let i = 0; i < n; i++){ arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(arr, 3)); if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); parts.push(geo); };
  const seg = (a, b, r, col) => { const d = b.clone().sub(a), L = d.length(); const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize());
    add(new THREE.CapsuleGeometry(r, Math.max(.01, L - 2 * r), 6, 12), col, a.clone().add(b).multiplyScalar(.5), q); };
  const BIRU = '#2f4fc4', ARANG = '#34363b', CELANA = '#3e4045', KULIT = '#d2a27c';
  [-1, 1].forEach(s => {
    seg(V3(s * .1, .9, 0), V3(s * .11, .48, 0), .075, CELANA); seg(V3(s * .11, .48, 0), V3(s * .12, .1, 0), .06, CELANA);
    add(new THREE.BoxGeometry(.11, .08, .27), '#1d1e22', V3(s * .12, .04, .04)); add(new THREE.BoxGeometry(.112, .025, .1), '#2f8cff', V3(s * .12, .012, -.06));
    const S = V3(s * .18, 1.41, 0), E = V3(s * .38, 1.2, 0), Hh = V3(s * .55, 1.02, 0);
    seg(S, E, .055, BIRU); seg(E, Hh, .045, ARANG); add(new THREE.SphereGeometry(.045, 10, 8), KULIT, V3(s * .58, 1.0, 0));
    if (s > 0) add(new THREE.BoxGeometry(.03, .06, .07), '#ffcc00', V3(.27, 1.33, 0));
  });
  add(new THREE.CapsuleGeometry(.17, .38, 6, 16), ARANG, V3(0, 1.17, 0));
  add(new THREE.BoxGeometry(.44, .14, .25), BIRU, V3(0, 1.4, 0));
  add(new THREE.CapsuleGeometry(.15, .05, 4, 12), CELANA, V3(0, .93, 0));
  add(new THREE.SphereGeometry(.105, 16, 12), KULIT, V3(0, 1.6, .01));
  add(new THREE.SphereGeometry(.112, 16, 8, 0, 6.3, 0, 1.5), '#202226', V3(0, 1.63, 0));
  add(new THREE.BoxGeometry(.2, .02, .1), '#202226', V3(0, 1.64, .12));
  add(new THREE.CylinderGeometry(.006, .006, .3, 6), '#111', V3(0, 1.35, .17));
  const geo = mergeGeometries(parts.map(g => { const k = new THREE.BufferGeometry(); ['position', 'normal', 'uv', 'color'].forEach(a => k.setAttribute(a, g.attributes[a])); return k; }));
  worker.hipY = .92; worker.proxy = true;
  terapkanMeshPekerja([geo], [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 })]);
  setStat(`<b>${CFG.modelPekerja}</b> belum ditemukan. Simulasi memakai <b>proxy siluet</b>. Taruh file GLB sejajar dengan kantor-blindspot.html lalu muat ulang.`, true);
}

// ---- tumpukan dokumen di depan dada ----
function buatDokumen(){
  if (worker.docs) worker.docs.parent.remove(worker.docs);
  const g = new THREE.Group();
  const S = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .7 }, o));
  const lap = [[.30, .22, .05, S({ color: '#fbfbf8' })], [.32, .24, .012, S({ color: '#1f5bd1' })], [.31, .235, .01, S({ color: '#9c6b3c' })], [.32, .245, .028, S({ color: '#1c1d21' })], [.3, .22, .015, S({ color: '#f5f5f0' })]];
  let z = 0; lap.forEach(([h, w, d, m], i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set((i % 2 ? .01 : -.008), (i - 2) * .006, z + d / 2); b.rotation.z = (i - 2) * .03; b.castShadow = true; g.add(b); z += d; });
  g.position.set(0, (1.17 - worker.hipY) * CFG.tinggiPekerja / 1.72, .19); g.rotation.x = -.18;
  worker.pelvis.add(g); worker.docs = g;
}

/* ======================= AVATAR OPERATOR (untuk kamera CCTV / samping) ======================= */
const opAv = { root: new THREE.Group(), pel: new THREE.Group(), legs: [] };
function buatAvatarOperator(){
  const S = c => new THREE.MeshStandardMaterial({ color: c, roughness: .7 });
  const kemeja = S('#e9edf2'), celana = S('#2b2f3a'), kulit = S('#c99a74'), sepatu = S('#18191c');
  opAv.root.add(opAv.pel); opAv.pel.position.y = .92; scene.add(opAv.root);
  const cap = (r, l, m, x, y, z, p) => { const c = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 10), m); c.position.set(x, y, z); c.castShadow = true; p.add(c); return c; };
  cap(.17, .36, kemeja, 0, .26, 0, opAv.pel); const head = new THREE.Mesh(new THREE.SphereGeometry(.105, 16, 12), kulit); head.position.y = .7; head.castShadow = true; opAv.pel.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(.11, 16, 8, 0, 6.3, 0, 1.3), S('#1b1612')); hair.position.y = .72; opAv.pel.add(hair);
  [-1, 1].forEach(s => { cap(.045, .5, kemeja, s * .23, .2, 0, opAv.pel).rotation.z = s * .08;
    const L = new THREE.Group(); L.position.set(s * .1, 0, 0); opAv.pel.add(L); cap(.065, .72, celana, 0, -.45, 0, L);
    const sh = new THREE.Mesh(new THREE.BoxGeometry(.1, .07, .26), sepatu); sh.position.set(0, -.88, .05); L.add(sh); opAv.legs.push(L); });
}

/* ======================= KERTAS BERTERBANGAN (InstancedMesh) ======================= */
const kertas = { mesh: null, list: [], aktif: false };
function buatKertas(){
  const n = CFG.jumlahKertas;
  const m = new THREE.MeshStandardMaterial({ map: TEX.kertas, roughness: .85, side: THREE.DoubleSide });
  kertas.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .0015, 1), m, n);
  kertas.mesh.castShadow = true; kertas.mesh.frustumCulled = false; scene.add(kertas.mesh);
  const warna = ['#ffffff', '#ffffff', '#ffffff', '#ffffff', '#f6f3ea', '#1f5bd1', '#9c6b3c', '#ffe680', '#ffc9d4', '#cfe8ff'];
  for (let i = 0; i < n; i++){
    const tipe = i % 10, sz = tipe === 5 || tipe === 6 ? V3(.235, 1, .315) : V3(.21, 1, .297);
    kertas.mesh.setColorAt(i, new THREE.Color(warna[tipe]));
    kertas.list.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), s: sz, landed: false, f: rand(2.5, 5), ph: rand(0, 6.3), lift: rand(.6, 1.3), y0: .002 + i * .00035 });
  }
  kertas.mesh.instanceColor.needsUpdate = true; sembunyikanKertas();
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _e = new THREE.Euler();
function sembunyikanKertas(){ kertas.aktif = false; for (let i = 0; i < kertas.list.length; i++){ _m4.makeScale(0, 0, 0); kertas.mesh.setMatrixAt(i, _m4); } kertas.mesh.instanceMatrix.needsUpdate = true; }
function lemparKertas(asal, arahLari){
  kertas.aktif = true;
  kertas.list.forEach((k, i) => {
    k.p.copy(asal).add(V3(rand(-.12, .12), rand(-.12, .15), rand(-.06, .06)));
    k.v.copy(arahLari).multiplyScalar(rand(.2, .9)).add(V3(rand(-1.1, 1.3), rand(1.6, 3.4), rand(-1.2, 1.2)));
    k.q.setFromEuler(_e.set(rand(-1.5, 1.5), rand(0, 6.3), rand(-1.5, 1.5)));
    k.w.set(rand(-12, 12), rand(-8, 8), rand(-12, 12)); k.landed = false;
  });
}
function updateKertas(dt, ts){
  if (!kertas.aktif) return;
  kertas.list.forEach((k, i) => {
    if (!k.landed){
      k.v.y -= 9.8 * dt;
      const nrm = _v.set(0, 1, 0).applyQuaternion(k.q), vn = k.v.dot(nrm);
      k.v.addScaledVector(nrm, -vn * (1 - Math.exp(-dt * 9 * k.lift)));          // hambatan tegak lurus bidang kertas
      k.v.multiplyScalar(Math.exp(-dt * .7));                                     // hambatan udara umum
      const tan = _v2.set(1, 0, 0).applyQuaternion(k.q);
      k.v.addScaledVector(tan, Math.sin(ts * k.f + k.ph) * 2.2 * dt);             // flutter bolak-balik
      if (k.v.y < -1.1) k.v.y = lerp(k.v.y, -1.1, 1 - Math.exp(-dt * 4));
      k.w.multiplyScalar(Math.exp(-dt * .9));
      k.w.x += Math.sin(ts * k.f * 1.3 + k.ph) * 6 * dt;
      k.p.addScaledVector(k.v, dt);
      const wl = k.w.length(); if (wl > 1e-4){ _q.setFromAxisAngle(_v.copy(k.w).divideScalar(wl), wl * dt); k.q.premultiply(_q); }
      // tumbukan dengan dinding
      const diKantor = k.p.x > KOR.x1 + .05, diPintu = k.p.z > PINTU.zA && k.p.z < PINTU.zB, diUjung = k.p.x > UJUNG.xA && k.p.x < UJUNG.xB;
      if (!diKantor){
        if (k.p.x < KOR.x0 + .06 && !(k.p.z > LORONG.zA && k.p.z < LORONG.zB)){ k.p.x = KOR.x0 + .06; k.v.x = Math.abs(k.v.x) * .3; }
        if (k.p.x > KOR.x1 - .06 && !diPintu){ k.p.x = KOR.x1 - .06; k.v.x = -Math.abs(k.v.x) * .3; }
        if (k.p.z < KOR.z0 + .06 && !diUjung && k.p.z > KOR.z0 - .1){ k.p.z = KOR.z0 + .06; k.v.z = Math.abs(k.v.z) * .3; }
      }
      if (k.p.y > KOR.h - .05){ k.p.y = KOR.h - .05; k.v.y = -Math.abs(k.v.y) * .2; }
      if (k.p.y <= k.y0){ k.p.y = k.y0; k.landed = true; _e.setFromQuaternion(k.q, 'YXZ'); k.q.setFromEuler(_e.set(0, _e.y, 0)); }
    }
    _m4.compose(k.p, k.q, k.s); kertas.mesh.setMatrixAt(i, _m4);
  });
  kertas.mesh.instanceMatrix.needsUpdate = true;
}

/* ======================= INDIKATOR BAHAYA K3 ======================= */
const indikator = new THREE.Group(); indikator.visible = false; scene.add(indikator);
function buatIndikator(){
  const zona = new THREE.Mesh(new THREE.PlaneGeometry(KOR.x1 - KOR.x0 + 1.2, 1.15), new THREE.MeshBasicMaterial({ color: '#ff2a2a', transparent: true, opacity: .28, depthWrite: false }));
  zona.rotation.x = -Math.PI / 2; zona.position.set(.6, .006, PINTU_ZC); indikator.add(zona);
  const tepi = new THREE.Mesh(new THREE.PlaneGeometry(KOR.x1 - KOR.x0, .9), new THREE.MeshBasicMaterial({ color: '#ffcc00', transparent: true, opacity: .22, depthWrite: false }));
  tepi.rotation.x = -Math.PI / 2; tepi.position.set(0, .005, PINTU_ZC + 1.05); indikator.add(tepi);
  const panah = (pts, warna) => { const cur = new THREE.CatmullRomCurve3(pts.map(p => V3(p[0], .02, p[1])));
    indikator.add(new THREE.Mesh(new THREE.TubeGeometry(cur, 40, .025, 6), new THREE.MeshBasicMaterial({ color: warna })));
    const end = cur.getPoint(1), dir = cur.getTangent(1); const c = new THREE.Mesh(new THREE.ConeGeometry(.08, .2, 12), new THREE.MeshBasicMaterial({ color: warna }));
    c.position.copy(end); c.quaternion.setFromUnitVectors(V3(0, 1, 0), dir); indikator.add(c); };
  panah([[-3.6, -2.83], [-1.4, -2.85], [0, -2.9], [.9, -2.95], [1.7, -2.6], [2.35, -1.95]], '#ffb020');
  panah([[2.4, -1.85], [1.6, -2.55], [1.0, -2.88], [.62, -2.93]], '#ff3030');
  panah([[0, .1], [0, -1.6], [.03, -2.8], [.26, -2.93]], '#33c4ff');
  const c = cv(512, 128), x = c.getContext('2d'); x.fillStyle = 'rgba(200,20,20,.9)'; rr(x, 4, 4, 504, 120, 24); x.fill();
  x.fillStyle = '#fff'; x.font = 'bold 54px Segoe UI, Arial'; x.textAlign = 'center'; x.fillText('⚠ BLIND SPOT', 256, 84);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex(c), depthTest: false })); sp.scale.set(.56, .14, 1); sp.position.set(.2, 2.0, PINTU_ZC + .6); sp.renderOrder = 50; indikator.add(sp);
}

/* ======================= OVERLAY KAMERA (vignette / flash) ======================= */
let vigM, flashM, vigR = 0, vigB = 0, flashK = 0;
function buatOverlay(){
  const c = cv(256, 256), x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 30, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.55, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,1)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  vigM = new THREE.MeshBasicMaterial({ map: ctex(c, 1, 1), color: '#000', transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false });
  const v = new THREE.Mesh(new THREE.PlaneGeometry(.62, .62), vigM); v.position.z = -.2; v.renderOrder = 990; camera.add(v);
  flashM = new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false });
  const f = new THREE.Mesh(new THREE.PlaneGeometry(.8, .8), flashM); f.position.z = -.19; f.renderOrder = 991; camera.add(f);
}
function updateOverlay(dt){
  vigR = Math.max(0, vigR - dt * 1.6); flashK = Math.max(0, flashK - dt * 9);
  const r = clamp01(vigR), b = clamp01(vigB);
  if (r > b){ vigM.color.setRGB(.55, 0, 0); vigM.opacity = r * .85; } else { vigM.color.setRGB(0, 0, 0); vigM.opacity = b * .9; }
  flashM.opacity = flashK * .55;
  vigM.visible = vigM.opacity > .01; flashM.visible = flashM.opacity > .01;
}

/* =====================================================================
   AUDIO PROSEDURAL (Web Audio API, tanpa file mp3)
   ===================================================================== */
const SUARA_KANTOR = ['obrolan-kantor', 'permisi', 'rekan-panggil', 'pekerja-jawab', 'teriak', 'rintih1', 'rintih2', 'rintih3', 'rintih4', 'rekan-kaget', 'rekan-tenang', 'p3k'];
const AU = {
  ac: null, out: null, lp: null, hum: [], raw: {}, buf2: {}, aktif: [], obrolan: null,
  init(){
    if (this.ac){ if (this.ac.state !== 'running') this.ac.resume(); return true; }
    try { this.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){ return false; }
    this.lp = this.ac.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 20000;
    this.out = this.ac.createGain(); this.out.gain.value = .9; this.out.connect(this.lp).connect(this.ac.destination);
    this.decodeSemua();
    return true;
  },
  // ---- file percakapan & rintihan (folder suara/kantor/) ----
  ambilFile(){
    SUARA_KANTOR.forEach(n => fetch(CFG.folderSuara + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : null)
      .then(b => { if (b){ this.raw[n] = b; if (this.ac) this.decodeSatu(n); } }).catch(() => {}));
  },
  decodeSatu(n){ const b = this.raw[n]; if (!b || this.buf2[n]) return; this.raw[n] = null;
    this.ac.decodeAudioData(b, d => { this.buf2[n] = d; }, () => console.warn('[SUARA] gagal decode', n)); },
  decodeSemua(){ Object.keys(this.raw).forEach(n => this.decodeSatu(n)); },
  ada(n){ return !!this.buf2[n]; },
  putar(n, pan, gain, loop){
    const C = this.ac, b = this.buf2[n]; if (!C || !b) return null;
    const src = C.createBufferSource(), g = C.createGain(); src.buffer = b; src.loop = !!loop; g.gain.value = gain;
    let node = src.connect(g); let p = null;
    if (C.createStereoPanner){ p = C.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan || 0)); node = node.connect(p); }
    node.connect(this.out); src.start();
    const o = { src, g, p }; this.aktif.push(o); src.onended = () => { this.aktif = this.aktif.filter(x => x !== o); };
    return o;
  },
  stopSuara(){ this.aktif.forEach(o => { try { o.src.stop(); } catch(e){} }); this.aktif = []; this.obrolan = null; },
  buf(sec, brown){ const C = this.ac, b = C.createBuffer(1, Math.floor(C.sampleRate * sec), C.sampleRate), d = b.getChannelData(0); let last = 0;
    for (let i = 0; i < d.length; i++){ const w = Math.random() * 2 - 1; if (brown){ last = (last + .02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; } return b; },
  noise(sec, type, f, q, gain, t0, att, dec, pan){
    const C = this.ac; if (!C) return; t0 = t0 || C.currentTime;
    const s = C.createBufferSource(), fl = C.createBiquadFilter(), g = C.createGain(); s.buffer = this._nb || (this._nb = this.buf(2));
    fl.type = type; fl.frequency.value = f; fl.Q.value = q || .7;
    g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + (att || .005)); g.gain.exponentialRampToValueAtTime(.0001, t0 + (att || .005) + dec);
    let node = s.connect(fl).connect(g);
    if (pan !== undefined && C.createStereoPanner){ const p = C.createStereoPanner(); p.pan.value = pan; node = node.connect(p); }
    node.connect(this.out); s.start(t0, Math.random() * 1.5); s.stop(t0 + (att || .005) + dec + .05); return fl;
  },
  tone(f0, f1, gain, dur, type, t0, pan){
    const C = this.ac; if (!C) return; t0 = t0 || C.currentTime;
    const o = C.createOscillator(), g = C.createGain(); o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + .008); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    let node = o.connect(g); if (pan !== undefined && C.createStereoPanner){ const p = C.createStereoPanner(); p.pan.value = pan; node = node.connect(p); }
    node.connect(this.out); o.start(t0); o.stop(t0 + dur + .02);
  },
  mulaiAmbience(){
    if (!this.ac || this.hum.length) return; const C = this.ac;
    const s = C.createBufferSource(); s.buffer = this.buf(4, true); s.loop = true;
    const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260; const g = C.createGain(); g.gain.value = .22;
    s.connect(f).connect(g).connect(this.out); s.start();
    const s2 = C.createBufferSource(); s2.buffer = this.buf(3); s2.loop = true; const f2 = C.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1800; f2.Q.value = .5;
    const g2 = C.createGain(); g2.gain.value = .012; s2.connect(f2).connect(g2).connect(this.out); s2.start();
    const o = C.createOscillator(); o.frequency.value = 100; const g3 = C.createGain(); g3.gain.value = .006; o.connect(g3).connect(this.out); o.start();
    this.hum = [s, s2, o];
  },
  stopAmbience(){ this.hum.forEach(n => { try { n.stop(); } catch(e){} }); this.hum = []; },
  langkahOperator(){ this.noise(.12, 'lowpass', 320, .8, .16, 0, .006, .09); this.tone(85, 55, .08, .08); },
  langkahLari(pan, vol){ this.noise(.1, 'lowpass', 900, .9, .55 * vol, 0, .004, .08, pan); this.tone(110, 60, .35 * vol, .07, 'sine', 0, pan); },
  napas(pan, vol){ this.noise(.3, 'bandpass', 1300, 1.2, .07 * vol, 0, .08, .22, pan); },
  benturan(){
    const C = this.ac; if (!C) return; const t = C.currentTime;
    this.tone(120, 34, 1.0, .55, 'sine', t); this.tone(70, 30, .6, .7, 'triangle', t);
    this.noise(.5, 'lowpass', 700, .8, .9, t, .003, .35);
    const w = this.noise(.5, 'bandpass', 500, 1.4, .35, t, .03, .35); if (w) w.frequency.exponentialRampToValueAtTime(2600, t + .3);
    for (let i = 0; i < 46; i++){ const tt = t + .03 + Math.pow(Math.random(), 1.6) * 1.8; this.noise(.06, 'highpass', 2500 + Math.random() * 3000, .7, .05 + Math.random() * .12, tt, .002, .025 + Math.random() * .05, rand(-.8, .8)); }
  },
  rintih(pan){ const C = this.ac; if (!C) return; const t = C.currentTime, f0 = rand(180, 230);
    this.tone(f0, f0 * .7, .05, .6, 'sawtooth', t, pan); this.noise(.6, 'bandpass', 900, 2, .05, t, .1, .45, pan); },
  jatuhBadan(){ this.tone(90, 40, .7, .35, 'sine'); this.noise(.3, 'lowpass', 450, .8, .45, 0, .004, .2); },
  detak(){ const t = this.ac ? this.ac.currentTime : 0; this.tone(58, 42, .8, .18, 'sine', t); this.tone(52, 40, .6, .2, 'sine', t + .22); },
  redam(on){ if (!this.lp) return; const t = this.ac.currentTime; this.lp.frequency.cancelScheduledValues(t); this.lp.frequency.setTargetAtTime(on ? 380 : 20000, t, on ? .03 : .25); }
};

/* =====================================================================
   PANEL WORLD-SPACE (intro & edukasi K3) - bisa diklik mouse / laser VR
   ===================================================================== */
const PANEL = { mesh: null, cv: null, tex: null, btn: [], tipe: '' };
function buatPanel(){
  PANEL.cv = cv(1024, 1100); PANEL.tex = ctex(PANEL.cv, 1, 1); PANEL.tex.wrapS = PANEL.tex.wrapT = THREE.ClampToEdgeWrapping;
  PANEL.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: PANEL.tex, transparent: true, depthTest: false, toneMapped: false }));
  PANEL.mesh.renderOrder = 980; PANEL.mesh.visible = false; scene.add(PANEL.mesh);
}
function gambarPanel(d, hover){
  const c = PANEL.cv, x = c.getContext('2d'), w = c.width; const h = d.h;
  if (c.height !== h){ c.height = h; PANEL.tex.dispose(); PANEL.tex = ctex(c, 1, 1); PANEL.tex.wrapS = PANEL.tex.wrapT = THREE.ClampToEdgeWrapping; PANEL.mesh.material.map = PANEL.tex; PANEL.mesh.material.needsUpdate = true; }
  x.clearRect(0, 0, w, h);
  x.fillStyle = 'rgba(12,22,34,.93)'; rr(x, 0, 0, w, h, 36); x.fill();
  x.font = 'bold 40px Segoe UI, Arial';
  const baris = []; { let l = ''; d.judul.split(' ').forEach(wd => { const tt = l + wd + ' '; if (x.measureText(tt).width > w - 96 && l){ baris.push(l); l = wd + ' '; } else l = tt; }); baris.push(l); }
  const band = 76 + baris.length * 46;
  x.save(); rr(x, 0, 0, w, h, 36); x.clip(); x.fillStyle = d.aksen; x.fillRect(0, 0, w, band);
  x.fillStyle = 'rgba(0,0,0,.12)'; for (let i = -10; i < 40; i++){ x.beginPath(); x.moveTo(i * 40, band); x.lineTo(i * 40 + 20, band); x.lineTo(i * 40 + 60, 0); x.lineTo(i * 40 + 40, 0); x.fill(); }
  x.restore();
  x.fillStyle = '#0d1a28'; x.font = 'bold 24px Segoe UI, Arial'; x.fillText(d.tag, 48, 42);
  x.font = 'bold 40px Segoe UI, Arial'; baris.forEach((l, i) => x.fillText(l, 48, 92 + i * 46));
  let y = band + 60;
  d.blok.forEach(b => {
    x.fillStyle = b.warna; x.font = 'bold 30px Segoe UI, Arial'; x.fillText(b.kepala, 48, y); y += 46;
    b.baris.forEach(l => { x.fillStyle = b.warna; x.beginPath(); x.arc(62, y - 10, 7, 0, 7); x.fill(); x.fillStyle = '#e8eef4'; x.font = '27px Segoe UI, Arial'; y = wrapText(x, l, 84, y, w - 140, 37) + 4; });
    y += 18;
  });
  const perlu = Math.ceil(y + 150);
  if (Math.abs(perlu - d.h) > 4){ d.h = perlu; return gambarPanel(d, hover); }
  PANEL.btn = [];
  const n = d.tombol.length, bw = 400, gap = 36, tot = n * bw + (n - 1) * gap;
  d.tombol.forEach((t, i) => { const bx = (w - tot) / 2 + i * (bw + gap), by = h - 130;
    x.fillStyle = hover === i ? '#ffd060' : '#ffb020'; rr(x, bx, by, bw, 90, 45); x.fill();
    x.fillStyle = '#16202b'; x.font = 'bold 34px Segoe UI, Arial'; x.textAlign = 'center'; x.fillText(t.label, bx + bw / 2, by + 57); x.textAlign = 'left';
    PANEL.btn.push({ x: bx, y: by, w: bw, h: 90, aksi: t.aksi }); });
  PANEL.tex.needsUpdate = true;
  const lebar = 1.15; PANEL.mesh.scale.set(lebar, lebar * h / w, 1);
}
const DATA_INTRO = { h: 860, aksen: '#4fa3e0', tag: 'SIMULASI K3 VR • KANTOR DAIFUKU', judul: 'Bahaya Tabrakan di Titik Buta Koridor',
  blok: [
    { kepala: 'SKENARIO', warna: '#7cc4ff', baris: ['Anda berjalan di koridor menuju pintu kaca ruang kerja di sebelah kanan.', 'Perhatikan rekan yang lalu-lalang, sudut buta di ambang pintu, dan suara di sekitar Anda.'] },
    { kepala: 'PERHATIAN', warna: '#ff6a5f', baris: ['Berisi adegan tabrakan & jatuh. Disarankan posisi duduk. Lepas headset bila pusing.'] }
  ], tombol: [{ label: 'MULAI SIMULASI', aksi: 'mulai' }] };
const DATA_EDU = { h: 1100, aksen: '#ffb020', tag: 'EDUKASI K3 • PT DAIFUKU INDONESIA', judul: 'Bahaya Tabrakan di Titik Buta (Blind Spot) Kantor',
  blok: [
    { kepala: 'PENYEBAB', warna: '#ff6a5f', baris: ['Karyawan tergesa-gesa / berlari keluar-masuk ruang kerja.', 'Tumpukan dokumen di depan dada menghalangi jarak pandang.', 'Ambang pintu adalah titik buta: orang di dalam & di koridor tidak saling melihat, dan tidak ada yang berhenti sebelum melintas.'] },
    { kepala: 'PENCEGAHAN K3', warna: '#3ccf7a', baris: ['Dilarang berlari di area kantor, berjalanlah di sisi koridor.', 'Kurangi tumpukan dokumen; bawa dengan troli / bertahap agar pandangan tidak tertutup.', 'Berhenti sejenak & konfirmasi arah (Koe-kake) sebelum keluar-masuk pintu.', 'Pasang convex mirror di persimpangan pintu kaca & titik buta koridor.'] }
  ], tombol: [{ label: 'ULANGI SIMULASI', aksi: 'ulang' }] };
function tampilPanel(data, pos, lihat){
  PANEL.data = data; gambarPanel(data, -1); PANEL.mesh.position.copy(pos); PANEL.mesh.lookAt(lihat); PANEL.mesh.visible = true;
}
const ray = new THREE.Raycaster();
function klikPanel(origin, dir, hoverOnly){
  if (!PANEL.mesh.visible) return false;
  ray.set(origin, dir); const hit = ray.intersectObject(PANEL.mesh)[0]; if (!hit || !hit.uv) { if (hoverOnly && PANEL.hover !== -1){ PANEL.hover = -1; gambarPanel(PANEL.data, -1); } return false; }
  const px = hit.uv.x * PANEL.cv.width, py = (1 - hit.uv.y) * PANEL.cv.height;
  const i = PANEL.btn.findIndex(b => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);
  if (hoverOnly){ if (i !== PANEL.hover){ PANEL.hover = i; gambarPanel(PANEL.data, i); } return i >= 0; }
  if (i >= 0){ const a = PANEL.btn[i].aksi; if (a === 'mulai' || a === 'ulang') mulai(); return true; }
  return false;
}

/* =====================================================================
   CERITA & KOREOGRAFI
   ===================================================================== */
const S = { mode: 'idle', t: 0, hitStop: 0, slow: false, kec: CFG.kecepatanLari, kamera: 'fpv', lookYaw: 0, lookPitch: 0,
  dipukul: false, jatuhBunyi: false, nextOpStep: 0, nextRunStep: 0, nextNapas: 0, phase: 0, prevStepIdx: 0, detak: 0, hitDir: V3(0, 0, 1), hitPos: V3() };
// jalur lari karyawan: dari balik partisi kaca buram -> keluar pintu ujung -> menuju ambang pintu kanan
const JALUR_A = new THREE.CatmullRomCurve3([V3(-4.6, 0, -2.82), V3(-2.0, 0, -2.84), V3(-.2, 0, -2.88), V3(.9, 0, -2.95), V3(1.7, 0, -2.6), V3(2.4, 0, -1.9)]);
const JALUR_B = new THREE.CatmullRomCurve3([V3(2.4, 0, -1.9), V3(1.6, 0, -2.55), V3(1.0, 0, -2.88), V3(.6, 0, -2.93)]);
const JALUR_AL = JALUR_A.getLength(), JALUR_BL = JALUR_B.getLength();
const A_MULAI = .55;                 // detik karyawan mulai muncul dari lorong kiri
const W_REBAH = V3(.98, 0, -2.93);   // posisi pinggul saat terlentang di ambang pintu

function resetCerita(){
  S.t = 0; S.ev = new Set(); S.nextRintih = 0; S.iRintih = 0; AU.stopSuara(); S.hitStop = 0; S.dipukul = false; S.jatuhBunyi = false; S.nextOpStep = .35; S.nextRunStep = 1.0; S.nextNapas = 1.4; S.phase = 0; S.detak = 0;
  dolly.position.copy(OP_START); dolly.rotation.set(0, 0, 0); fxPivot.position.set(0, PIVOT_Y, 0); fxPivot.rotation.set(0, 0, 0);
  S.lookYaw = 0; S.lookPitch = 0;
  worker.root.position.copy(JALUR_A.getPointAt(0)); WU.uLie.value = 0; S.sebelum = null; worker.root.rotation.set(0, 0, 0); worker.pelvis.rotation.set(0, 0, 0); worker.root.visible = false;
  if (worker.docs) worker.docs.visible = true;
  Object.assign(WU, {}); WU.uRun.value = 0; WU.uHug.value = 1; WU.uSit.value = 0; WU.uSwing.value = 0; WU.uTwist.value = 0; WU.uHeadP.value = .3; WU.uHeadY.value = 0;
  sembunyikanKertas(); vigR = 0; vigB = 0; flashK = 0; AU.redam(false);
  PANEL.mesh.visible = false;
}
function mulai(){
  AU.init(); AU.mulaiAmbience(); resetCerita(); S.mode = 'run';
  document.getElementById('btnMulai').innerHTML = '&#8635; ULANGI KEJADIAN';
}
function tampilIntro(){
  resetCerita(); S.mode = 'idle';
  tampilPanel(DATA_INTRO, V3(0, 1.45, OP_START.z - 1.25), V3(0, 1.5, OP_START.z));
}

function updateOperator(t, dt){
  const P = dolly.position; let yaw = 0, bob = 0;
  if (t < 3.5){ const k = t / 3.5; P.set(0, 0, lerp(OP_START.z, OP_TURN.z, k * k * (3 - 2 * k) * .9 + k * .1)); bob = Math.sin(t * 9.4) * .006 * Math.min(1, t * 3); }
  else if (t < T_HIT){ const k1 = easeIO(clamp01((t - 3.5) / .6)), k2 = clamp01((t - 4.0) / (T_HIT - 4.0));
    yaw = -Math.PI / 2 * k1; P.set(OP_HIT.x * k2, 0, PINTU_ZC); bob = Math.sin(t * 9.4) * .004; }
  else {
    const h = t - T_HIT; yaw = -Math.PI / 2;
    const recoil = .15 * sstep(0, .12, h), dorong = sstep(.12, .8, h);
    P.set(OP_HIT.x - recoil - .32 * dorong, 0, PINTU_ZC + .1 * dorong);
    // goyangan kamera (mereda 0.35 dtk)
    const A = h < .45 ? Math.exp(-h / .11) : 0;
    const sx = Math.sin(h * 83) * .03 * A, sy = Math.sin(h * 67 + 1) * .025 * A, rz = Math.sin(h * 71 + 2) * .05 * A, rx = Math.sin(h * 59) * .04 * A;
    // terjatuh: turun ke posisi duduk, kepala miring ke kanan & menengadah sedikit
    const kj = clamp01((h - .15) / .55), turun = kj * kj, pantul = h > .7 ? Math.sin(Math.PI * clamp01((h - .7) / .3)) * .05 : 0;
    const bell = sstep(.15, .55, h) * (1 - sstep(.7, 1.3, h));
    const napas = h > 1.3 ? Math.sin(h * 2.4) * .006 : 0;
    fxPivot.position.set(sx, PIVOT_Y - .85 * turun + pantul + napas, sy);
    fxPivot.rotation.set(rx + .42 * bell + .06 * sstep(.7, 1.4, h), 0, rz - .12 * bell - .04 * sstep(.7, 1.4, h));
    vigB = .55 * bell + .12 * sstep(.7, 1.4, h);
    if (h > .7 && !S.jatuhBunyi){ S.jatuhBunyi = true; AU.jatuhBadan(); vigR = Math.max(vigR, .6); }
  }
  if (t < T_HIT){ fxPivot.position.set(0, PIVOT_Y + bob, 0); fxPivot.rotation.set(0, 0, 0); }
  dolly.rotation.y = yaw;
  if (t < 4.2 && t >= S.nextOpStep){ S.nextOpStep += t < 3.5 ? .58 : .7; AU.langkahOperator(); }
  // avatar operator (untuk kamera CCTV / samping)
  opAv.root.position.copy(P); opAv.root.rotation.y = yaw + Math.PI;
  const h = t - T_HIT, sit = h > 0 ? sstep(.15, .7, h) : 0, walk = t < 4.2 ? 1 : 0;
  opAv.pel.position.y = .92 - .72 * sit; opAv.pel.rotation.set(-.45 * sit, 0, (h > 0 ? .18 * sit : 0));
  opAv.legs.forEach((L, i) => { L.rotation.x = lerp(Math.sin(t * 4.7 + i * Math.PI) * .35 * walk, -1.4, sit); });
}

function poseLari(t, dt, p, tg){
  const R = worker.root, Pv = worker.pelvis;
  const langkahPerDtk = 2.6 + S.kec * .14; S.phase += dt * Math.PI * langkahPerDtk;
  R.position.set(p.x, .045 * Math.abs(Math.sin(S.phase)), p.z); R.rotation.y = Math.atan2(tg.x, tg.z);
  Pv.rotation.set(.29, 0, .06 * Math.sin(S.phase));
  WU.uRun.value = 1; WU.uHug.value = 1; WU.uSit.value = 0; WU.uLie.value = 0;
  WU.uPh.value = S.phase; WU.uSwing.value = .22 * Math.sin(S.phase); WU.uTwist.value = .14 * Math.sin(S.phase);
  WU.uHeadP.value = .34 + .04 * Math.sin(S.phase * 2); WU.uHeadY.value = .18 * Math.sin(t * 3.1);
  if (!worker.deform){ Pv.rotation.x = .29 + .05 * Math.sin(S.phase * 2); Pv.rotation.y = .1 * Math.sin(S.phase); }
  // langkah kaki mengikuti posisi karyawan relatif terhadap operator (kiri/kanan & jarak)
  const idx = Math.floor(S.phase / Math.PI);
  if (idx !== S.prevStepIdx){ S.prevStepIdx = idx; const pan = panKe(p), d = p.distanceTo(dolly.position); AU.langkahLari(pan, Math.min(1, 1.6 / (1 + d * .55))); }
  if (t >= S.nextNapas){ S.nextNapas = t + .45; AU.napas(panKe(p), Math.min(1, 1.4 / (1 + p.distanceTo(dolly.position) * .5))); }
}
function panKe(p){
  const kanan = V3(Math.cos(dolly.rotation.y), 0, -Math.sin(dolly.rotation.y));
  const d = p.clone().sub(dolly.position); d.y = 0; const L = d.length() || 1;
  return Math.max(-1, Math.min(1, d.dot(kanan) / L));
}
function updatePekerja(t, dt){
  const R = worker.root, Pv = worker.pelvis;
  const kA = S.kec * .92, aSelesai = A_MULAI + JALUR_AL / kA, bMulai = T_HIT - JALUR_BL / S.kec;
  // FASE A: dari lorong kiri, tergesa-gesa membawa dokumen menuju ruang kerja (masuk pintu kanan)
  if (t < A_MULAI){ R.visible = false; return; }
  if (t < aSelesai){
    R.visible = true; const u = clamp01((t - A_MULAI) * kA / JALUR_AL);
    poseLari(t, dt * .92, JALUR_A.getPointAt(u), JALUR_A.getTangentAt(u)); return;
  }
  // di dalam ruang kerja (tidak terlihat), lalu FASE B: keluar lagi lewat pintu kanan
  if (t < bMulai){ R.visible = false; return; }
  if (t < T_HIT){
    R.visible = true; const u = clamp01((t - bMulai) * S.kec / JALUR_BL);
    const p = JALUR_B.getPointAt(u), tg = JALUR_B.getTangentAt(u);
    poseLari(t, dt, p, tg); S.hitDir.set(tg.x, 0, tg.z).normalize(); S.hitPos.copy(p); return;
  }
  // ---- setelah tabrakan: terdorong ke belakang, jatuh TERLENTANG, menahan sakit ----
  R.visible = true;
  const h = t - T_HIT, k = 1 - Math.pow(1 - clamp01(h / .6), 3);
  R.position.set(lerp(S.hitPos.x, W_REBAH.x, k), 0, lerp(S.hitPos.z, W_REBAH.z, k));
  R.rotation.y = Math.atan2(S.hitDir.x, S.hitDir.z) + .12 * k;
  const jatuh = h < .12 ? lerp(.29, -.25, h / .12) : lerp(-.25, -Math.PI / 2, Math.pow(clamp01((h - .12) / .45), 1.7));
  const landing = h > .57 && h < .8 ? Math.sin(Math.PI * (h - .57) / .23) * .05 : 0;
  const geliat = h > 1.0 ? Math.sin(h * 1.7) : 0, napas = h > 1.0 ? Math.sin(h * 7.2) : 0;
  Pv.rotation.set(jatuh + landing * .6 + napas * .015, 0, .1 * geliat * sstep(1, 1.6, h));
  R.position.y = -(worker.hipY - .14) * sstep(.05, .57, h) + landing;
  WU.uRun.value = Math.max(0, 1 - h * 6); WU.uSit.value = 0; WU.uSwing.value = 0;
  WU.uLie.value = sstep(.55, 1.1, h);                       // lutut terangkat seperti menahan sakit
  WU.uPh.value = h * 2.2;                                    // lutut bergoyang pelan
  WU.uHug.value = lerp(1, .75, sstep(0, .3, h));              // tangan memegangi dada / perut
  WU.uTwist.value = .1 * geliat;
  WU.uHeadP.value = h < .6 ? lerp(.34, -.4, sstep(0, .3, h)) : .25 + .06 * napas;   // kepala terangkat sedikit, meringis
  WU.uHeadY.value = h > 1.0 ? .4 * Math.sin(h * 1.3) : 0;    // menoleh kiri-kanan menahan sakit
}

const POS_REKAN = V3(2.9, 1.5, -3.6), POS_P3K = V3(6.5, 1.5, -.8), POS_PINTU = V3(1.6, 1.5, PINTU_ZC);
function bicara(n, pos, gain){
  const d = pos.distanceTo(dolly.position.clone().setY(pos.y));
  return AU.putar(n, panKe(pos), (gain || 1) * Math.min(1.1, 1.6 / (1 + d * .35)));
}
function jadwalSuara(t){
  const sekali = (id, w, fn) => { if (t >= w && !S.ev.has(id)){ S.ev.add(id); fn(); } };
  const H = T_HIT, wp = worker.root.position.clone().setY(1.5);
  // obrolan kantor di latar (makin jelas saat mendekati pintu, berhenti setelah tabrakan)
  sekali('obrolan', 0, () => { AU.obrolan = AU.putar('obrolan-kantor', .6, 0, true); });
  if (AU.obrolan){
    const d = POS_PINTU.distanceTo(dolly.position.clone().setY(1.5)), diam = t > H ? clamp01(1 - (t - H) / .4) : 1;
    AU.obrolan.g.gain.value = (.25 + .9 * clamp01(1 - d / 6)) * diam;
    if (AU.obrolan.p) AU.obrolan.p.pan.value = panKe(POS_PINTU) * .8;
  }
  sekali('permisi', A_MULAI + .1, () => bicara('permisi', wp, 1.1));
  sekali('panggil', 2.95, () => bicara('rekan-panggil', POS_REKAN, .9));
  sekali('jawab', 3.65, () => bicara('pekerja-jawab', V3(2.4, 1.5, -1.9), 1.0));
  sekali('teriak', H, () => bicara('teriak', wp, 1.4));
  sekali('kaget', H + 1.45, () => bicara('rekan-kaget', POS_REKAN, 1.1));
  sekali('tenang', H + 3.7, () => bicara('rekan-tenang', POS_REKAN, 1.0));
  sekali('p3k', H + 5.4, () => bicara('p3k', POS_P3K, .8));
  // rintihan berulang (bergantian 4 variasi) sampai panel edukasi tampil beberapa saat
  if (t > H + .95 && t < CFG.waktuPanel + 9 && t >= S.nextRintih){
    const n = 'rintih' + (S.iRintih % 4 + 1); S.iRintih++;
    if (AU.ada(n)){ const o = bicara(n, wp, 1.2); S.nextRintih = t + (o ? o.src.buffer.duration : 3) + rand(.5, 1.2); }
    else { AU.rintih(panKe(wp)); S.nextRintih = t + rand(1.4, 2.2); }
  }
}
function updateCerita(dt){
  const t0 = S.t; S.t += dt; const t = S.t;
  updateOperator(t, dt); updatePekerja(t, dt); jadwalSuara(t);
  // klimaks tabrakan
  if (t0 < T_HIT && t >= T_HIT && !S.dipukul){
    S.dipukul = true; S.hitStop = .35; flashK = 1; vigR = 1;
    AU.benturan(); AU.redam(true); AU.detak();
    const asal = new THREE.Vector3(); if (worker.docs){ worker.docs.getWorldPosition(asal); worker.docs.visible = false; } else asal.set(.6, 1.2, PINTU_ZC);
    lemparKertas(asal, S.hitDir.clone().multiplyScalar(S.kec * .6));
  }
  // rintihan / napas berat setelah jatuh
  if (t > T_HIT + .8 && t < CFG.waktuPanel + 4 && t >= S.nextNapas){ S.nextNapas = t + .55; AU.napas(panKe(worker.root.position), .8); }
  if (t > T_HIT + .6 && S.detak < 2 && t > T_HIT + .6 + S.detak * .9){ S.detak++; AU.detak(); }
  // panel edukasi
  if (S.mode === 'run' && t >= CFG.waktuPanel){
    S.mode = 'edu';
    const cp = new THREE.Vector3(); camera.getWorldPosition(cp);
    const q = new THREE.Quaternion(); camera.getWorldQuaternion(q); _e.setFromQuaternion(q, 'YXZ');
    const fwd = V3(-Math.sin(_e.y), 0, -Math.cos(_e.y)), kanan = V3(Math.cos(_e.y), 0, -Math.sin(_e.y));
    const pos = cp.clone().addScaledVector(fwd, 1.2).addScaledVector(kanan, -.35); pos.y = Math.max(cp.y + .25, 1.1);
    tampilPanel(DATA_EDU, pos, cp);
  }
}

/* =====================================================================
   KAMERA, INPUT, VR
   ===================================================================== */
function setKamera(m){
  S.kamera = m; orbit.enabled = m === 'orbit';
  document.querySelectorAll('[data-cam]').forEach(b => b.classList.toggle('on', b.dataset.cam === m));
  document.getElementById('cctv').style.display = m === 'cctv' ? 'block' : 'none';
  if (m === 'cctv'){ viewCam.fov = 100; viewCam.position.set(-.12, KOR.h - .07, -3.25); viewCam.lookAt(.2, .1, -1.75); }
  if (m === 'side'){ viewCam.fov = 62; viewCam.position.set(2.7, 1.75, -1.45); viewCam.lookAt(.35, .95, -3.0); }
  if (m === 'orbit'){ viewCam.fov = 60; viewCam.position.set(2.4, 2.3, .6); orbit.target.set(.3, .8, -2.9); orbit.update(); }
  viewCam.updateProjectionMatrix(); opAv.root.visible = m !== 'fpv';
}
function aksiUI(){
  document.getElementById('btnMulai').onclick = () => mulai();
  document.querySelectorAll('[data-cam]').forEach(b => b.onclick = () => setKamera(b.dataset.cam));
  const bs = document.getElementById('btnSlow'); bs.onclick = () => { S.slow = !S.slow; bs.classList.toggle('on', S.slow); };
  const bi = document.getElementById('btnInd'); bi.onclick = () => { indikator.visible = !indikator.visible; bi.classList.toggle('on', indikator.visible); };
  const sp = document.getElementById('spd'); sp.oninput = () => { S.kec = +sp.value; document.getElementById('spdVal').textContent = S.kec.toFixed(1); };
  const tutup = () => { document.getElementById('ui').classList.add('tutup'); document.getElementById('buka').style.display = 'block'; };
  const buka = () => { document.getElementById('ui').classList.remove('tutup'); document.getElementById('buka').style.display = 'none'; };
  document.getElementById('btnTutup').onclick = tutup; document.getElementById('btnBuka').onclick = buka;
  addEventListener('keydown', e => {
    if (e.code === 'Space'){ e.preventDefault(); mulai(); }
    if (e.key === 'h' || e.key === 'H'){ document.getElementById('ui').classList.contains('tutup') ? buka() : tutup(); }
    if (e.key === 's' || e.key === 'S') bs.onclick();
    if (e.key === 'i' || e.key === 'I') bi.onclick();
    const cams = { '1': 'fpv', '2': 'cctv', '3': 'side', '4': 'orbit' }; if (cams[e.key]) setKamera(cams[e.key]);
  });
  // mouse: klik panel + drag untuk melihat (mode FPV)
  const el = renderer.domElement; let drag = null;
  const ndc = e => { const r = el.getBoundingClientRect(); return new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); };
  const kam = () => S.kamera === 'fpv' ? camera : viewCam;
  el.addEventListener('pointerdown', e => { AU.init(); ray.setFromCamera(ndc(e), kam()); if (klikPanel(ray.ray.origin.clone(), ray.ray.direction.clone(), false)) return; drag = { x: e.clientX, y: e.clientY }; });
  el.addEventListener('pointermove', e => {
    ray.setFromCamera(ndc(e), kam()); el.style.cursor = klikPanel(ray.ray.origin.clone(), ray.ray.direction.clone(), true) ? 'pointer' : (S.kamera === 'fpv' ? 'grab' : 'default');
    if (drag && S.kamera === 'fpv'){ S.lookYaw -= (e.clientX - drag.x) * .004; S.lookPitch = Math.max(-1.2, Math.min(1.2, S.lookPitch - (e.clientY - drag.y) * .004)); drag = { x: e.clientX, y: e.clientY }; }
  });
  addEventListener('pointerup', () => drag = null);
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); [camera, viewCam].forEach(c => { c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); }); });
}
const kontroler = [];
function siapkanVR(){
  try {
    const btn = VRButton.createButton(renderer); document.body.appendChild(btn);
  } catch(e){ console.warn('VRButton tidak tersedia', e); }
  const lineGeo = new THREE.BufferGeometry().setFromPoints([V3(0, 0, 0), V3(0, 0, -1)]);
  for (let i = 0; i < 2; i++){
    const c = renderer.xr.getController(i); fxInner.add(c); kontroler.push(c);
    const l = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: '#4fa3e0' })); l.scale.z = 4; c.add(l);
    c.addEventListener('selectstart', () => { AU.init(); const o = new THREE.Vector3(), d = new THREE.Vector3(0, 0, -1); c.getWorldPosition(o); d.applyQuaternion(c.getWorldQuaternion(new THREE.Quaternion())); klikPanel(o, d, false); });
  }
  renderer.xr.addEventListener('sessionstart', () => { AU.init(); setKamera('fpv'); });
}

/* =====================================================================
   LOOP
   ===================================================================== */
const clock = new THREE.Clock();
function loop(){
  const real = Math.min(clock.getDelta(), .05);
  const xr = renderer.xr.isPresenting;
  let scale = S.slow ? .25 : 1;
  if (S.hitStop > 0){ S.hitStop -= real; scale *= .2; if (S.hitStop <= 0) AU.redam(false); }
  const dt = real * scale;
  if (S.mode === 'run' || S.mode === 'edu') updateCerita(dt);
  updateKertas(dt, S.t);
  updateOverlay(real);
  kontroler.forEach(c => c.visible = xr);
  if (xr){ const o = new THREE.Vector3(), d = new THREE.Vector3(0, 0, -1); const c = kontroler[1] || kontroler[0];
    if (c){ c.getWorldPosition(o); d.applyQuaternion(c.getWorldQuaternion(new THREE.Quaternion())); klikPanel(o, d, true); } }
  opAv.root.visible = !xr && S.kamera !== 'fpv';
  if (!xr){ camera.position.set(0, 1.65, 0); camera.rotation.set(S.lookPitch, S.lookYaw, 0, 'YXZ'); }
  if (S.kamera === 'cctv') document.getElementById('cctvTime').textContent = new Date().toLocaleString('id-ID');
  if (S.kamera === 'orbit') orbit.update();
  renderer.render(scene, xr || S.kamera === 'fpv' ? camera : viewCam);
}

/* ======================= STATUS & LOADING ======================= */
function setStat(html, warn){ const s = document.getElementById('stat'); s.innerHTML = html; s.classList.toggle('warn', !!warn); }
function setLoad(k, txt){ const b = document.getElementById('ldBar'); if (b) b.style.width = Math.round(k * 100) + '%'; if (txt) document.getElementById('ldTxt').textContent = txt; }

async function init(){
  setLoad(.05, 'Membuat tekstur kantor…'); buatTekstur(); buatMaterial();
  setLoad(.15, 'Membangun koridor & ruang kerja…');
  bangunKoridor(); bangunPintu(); bangunVestibul(); bangunKantor(); bangunCahaya();
  buatAvatarOperator(); buatKertas(); buatIndikator(); buatOverlay(); buatPanel();
  aksiUI(); siapkanVR(); setKamera('fpv'); AU.ambilFile();
  await muatPekerja();
  setLoad(1, 'Siap');
  tampilIntro();
  renderer.setAnimationLoop(loop);
  setTimeout(() => { const l = document.getElementById('loading'); l.classList.add('hide'); setTimeout(() => l.remove(), 700); }, 300);
  window.SIM = { AU, PANEL, klikPanel, updateKertas, updateOverlay, S, mulai, setKamera, worker, WU, renderer, scene, camera, viewCam, updateCerita, kertas };
}
init().catch(e => { console.error(e); setStat('Terjadi error: ' + e.message, true); });
