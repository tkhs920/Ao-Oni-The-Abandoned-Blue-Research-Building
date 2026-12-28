// === 1. 高精細テクスチャ自動生成（壁・床・シンボル） ===
function createWallTex(floorNum) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const baseColors = ['#2e2c24', '#333028', '#2c221b', '#20222e', '#1a1521'];
  const lowColors  = ['#14120e', '#171510', '#140d09', '#0e0f17', '#0b090f'];
  ctx.fillStyle = baseColors[floorNum] || '#2e2c24';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = Math.random() > 0.4 ? 'rgba(5,4,3,0.34)' : 'rgba(90,88,75,0.06)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, Math.random() * 18 + 2, Math.random() * 18 + 2);
  }
  for (let x = 0; x < 256; x += 20) {
    ctx.fillStyle = 'rgba(5,4,3,0.48)';
    ctx.fillRect(x, 0, 3 + Math.random() * 10, 60 + Math.random() * 180);
  }
  if (Math.random() < 0.75) {
    ctx.fillStyle = 'rgba(75,8,8,0.42)';
    const bx = 40 + Math.random() * 170;
    ctx.beginPath(); ctx.arc(bx, 110 + Math.random() * 60, 18 + Math.random() * 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(bx - 4, 120, 8, 90);
  }
  ctx.strokeStyle = 'rgba(2,2,2,0.85)';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(30, 10); ctx.lineTo(52, 60); ctx.lineTo(38, 105); ctx.lineTo(75, 165);
  ctx.stroke();

  ctx.fillStyle = lowColors[floorNum] || '#14120e';
  ctx.fillRect(0, 196, 256, 60);
  ctx.fillStyle = '#080706';
  ctx.fillRect(0, 192, 256, 6);
  ctx.fillRect(0, 0, 256, 12);
  return new THREE.CanvasTexture(c);
}

function createFloorTex(floorNum) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = ['#171510', '#1c1812', '#21150e', '#13131c', '#100c17'][floorNum] || '#171510';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.lineWidth = 5;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
  }
  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 12, 12);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  return tex;
}

function createSymbolTex(symbol, bg = '#4f555c', fg = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#1f2226';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 120, 120);
  ctx.fillStyle = fg;
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, 64, 66);
  return new THREE.CanvasTexture(c);
}
let audioCtx = null, bgmTimer = null, bgmStep = 0, lastBeatTime = 0, droneStarted = false;
function initAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  if (!droneStarted && audioCtx) {
    droneStarted = true;
    const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(38, audioCtx.currentTime);
    const filter = audioCtx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.setValueAtTime(95, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
    osc.connect(filter); filter.connect(gain); gain.connect(audioCtx.destination);
    osc.start();
  }
}
function playHeartbeat() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const t = audioCtx.currentTime;
  [0, 0.16].forEach((offset, i) => {
    const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(i === 0 ? 58 : 48, t + offset);
    osc.frequency.exponentialRampToValueAtTime(22, t + offset + 0.12);
    g.gain.setValueAtTime(0.28, t + offset);
    g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.14);
    osc.connect(g); g.connect(audioCtx.destination);
    osc.start(t + offset); osc.stop(t + offset + 0.15);
  });
}
function playLockerBang() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const t = audioCtx.currentTime;
  const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
  osc.type = 'square'; osc.frequency.setValueAtTime(140, t);
  osc.frequency.exponentialRampToValueAtTime(32, t + 0.18);
  g.gain.setValueAtTime(0.32, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
  osc.connect(g); g.connect(audioCtx.destination);
  osc.start(t); osc.stop(t + 0.21);
}
function playSpotSound() {
  if (!audioCtx) return;
  [110, 116.5, 220, 233].forEach(f => {
    const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(f, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.11, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.6);
    osc.connect(gain); gain.connect(audioCtx.destination); osc.start(); osc.stop(audioCtx.currentTime + 0.6);
  });
}
function playJumpScareSound() {
  if (!audioCtx) return;
  [85, 120, 185, 310, 440].forEach(f => {
    const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(f, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(f * 0.38, audioCtx.currentTime + 0.9);
    gain.gain.setValueAtTime(0.18, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.95);
    osc.connect(gain); gain.connect(audioCtx.destination); osc.start(); osc.stop(audioCtx.currentTime + 0.95);
  });
}
function startChaseBGM() {
  if (bgmTimer || !audioCtx) return;
  const notes = [110, 116.5, 103.8, 123.5];
  bgmTimer = setInterval(() => {
    if (audioCtx.state !== 'running') return;
    const t = audioCtx.currentTime;
    const kick = audioCtx.createOscillator(), kg = audioCtx.createGain();
    kick.type = 'sine'; kick.frequency.setValueAtTime(92, t); kick.frequency.exponentialRampToValueAtTime(28, t + 0.15);
    kg.gain.setValueAtTime(0.3, t); kg.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    kick.connect(kg); kg.connect(audioCtx.destination); kick.start(t); kick.stop(t + 0.19);
    const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = 'triangle'; osc.frequency.setValueAtTime(notes[bgmStep % notes.length] * (bgmStep % 2 === 0 ? 1 : 2), t);
    gain.gain.setValueAtTime(0.09, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(gain); gain.connect(audioCtx.destination); osc.start(t); osc.stop(t + 0.24);
    bgmStep++;
  }, 220);
}
function stopChaseBGM() { if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; } }

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0c0e14);
scene.fog = new THREE.FogExp2(0x0c0e14, 0.036);
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 100);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
scene.add(new THREE.AmbientLight(0x6e7280, 1.35));
const flashlight = new THREE.SpotLight(0xfff4dd, 8.2, 42, Math.PI / 3.4, 0.45, 0.9);
camera.add(flashlight); camera.add(flashlight.target); flashlight.target.position.set(0, 0, -1); scene.add(camera);
let flashlightOn = true;
const tileSize = 4;
const floorsData = [
  {
    goal: 'B2F：「◆」のスイッチを押して、上り階段からB1Fへ',
    memoText: '【廃棄記録 01】<br>まずは「◆」のスイッチを探して階段を開け。<br>※ヤツは背中を向けている時は気づかない。',
    spawn: { x: 1, z: 9 }, oniSpawn: { x: 9, z: 3 }, oniSpeed: 0.068,
    map: [
      [1,1,1,1,1,1,1,1,1,1,1],[1,6,0,0,4,0,0,0,0,3,1],[1,1,1,1,1,0,1,1,1,0,1],
      [1,2,0,0,0,0,0,0,0,0,1],[1,0,1,1,0,1,1,0,1,0,1],[1,0,0,8,0,0,0,0,1,2,1],
      [1,0,1,1,1,0,1,1,1,0,1],[1,0,0,0,0,0,0,8,0,0,1],[1,0,1,1,0,1,1,0,1,0,1],
      [1,0,0,0,0,0,0,0,1,5,1],[1,1,1,1,1,1,1,1,1,1,1]
    ]
  },
  {
    goal: 'B1F：「▲」と「●」のスイッチを押して、1Fへ上がれ',
    memoText: '【研究員メモ No.04】<br>隔壁ロックは「▲」と「●」の2か所。<br>両方押せば1Fへの階段が開く。',
    spawn: { x: 1, z: 9 }, oniSpawn: { x: 9, z: 5 }, oniSpeed: 0.074,
    map: [
      [1,1,1,1,1,1,1,1,1,1,1],[1,7,0,0,1,6,0,0,4,0,1],[1,0,1,0,1,1,1,1,1,0,1],
      [1,0,1,0,0,0,0,0,0,0,1],[1,2,1,1,0,1,1,0,1,2,1],[1,0,0,0,0,8,0,0,0,0,1],
      [1,0,1,5,1,0,1,1,1,0,1],[1,0,1,0,0,0,0,3,1,0,1],[1,0,1,1,1,0,1,1,1,0,1],
      [1,0,0,0,0,0,0,0,0,5,1],[1,1,1,1,1,1,1,1,1,1,1]
    ]
  },
  {
    goal: '1F：メモから4桁の暗号を探し、端末に入力して2Fへ',
    memoText: '【保安日誌 10/14】<br>今年のコードはランダムに変わる。<br>北の端末に入力してロックを解除しろ。',
    spawn: { x: 1, z: 9 }, oniSpawn: { x: 9, z: 7 }, oniSpeed: 0.080,
    map: [
      [1,1,1,1,1,1,1,1,1,1,1],[1,7,0,0,0,1,4,0,4,11,1],[1,0,1,1,0,1,1,1,1,0,1],
      [1,0,0,0,0,0,0,0,0,0,1],[1,2,1,1,0,1,1,0,1,2,1],[1,0,0,8,0,0,0,0,8,0,1],
      [1,0,1,1,0,1,1,0,1,0,1],[1,0,0,0,0,3,0,0,0,0,1],[1,0,1,1,0,1,1,0,1,0,1],
      [1,0,0,0,0,0,0,0,0,0,1],[1,1,1,1,1,1,1,1,1,1,1]
    ]
  },
  {
    goal: '2F：「◆」「▲」「●」の3つのスイッチを押して3Fへ',
    memoText: '【警告メモ】<br>最上階（3F）は警備システムが生きている。<br>3つのスイッチをすべて解除しろ。',
    spawn: { x: 1, z: 9 }, oniSpawn: { x: 9, z: 1 }, oniSpeed: 0.088,
    map: [
      [1,1,1,1,1,1,1,1,1,1,1],[1,7,0,0,0,0,0,0,0,5,1],[1,0,1,1,1,4,1,1,1,0,1],
      [1,0,0,2,0,0,0,2,0,0,1],[1,0,1,1,0,1,0,1,1,0,1],[1,5,1,8,0,4,0,8,1,5,1],
      [1,0,1,1,0,1,0,1,1,0,1],[1,0,0,0,0,3,0,0,0,0,1],[1,0,1,1,0,1,0,1,1,0,1],
      [1,0,0,0,0,0,0,0,0,0,1],[1,1,1,1,1,1,1,1,1,1,1]
    ]
  },
  {
    goal: '3F：「黄金の鍵」＋端末コードで非常口から脱出せよ！',
    memoText: '【最終プロトコル】<br>① 北東の「黄金の鍵」を取れ。<br>② 端末にコードを入力しろ。<br>③ 非常警報が鳴る。暴走するヤツを振り切り非常口へ走れ！',
    spawn: { x: 1, z: 9 }, oniSpawn: { x: 9, z: 3 }, oniSpeed: 0.096,
    map: [
      [1,1,1,1,1,9,1,1,1,1,1],[1,11,0,0,0,0,0,0,0,10,1],[1,1,1,0,1,4,1,0,1,1,1],
      [1,0,0,0,0,0,0,0,0,0,1],[1,2,1,1,0,1,0,1,1,2,1],[1,0,0,8,0,0,0,8,0,0,1],
      [1,0,1,1,0,1,0,1,1,0,1],[1,0,0,0,0,3,0,0,0,0,1],[1,7,1,1,0,1,0,1,1,0,1],
      [1,0,0,0,0,0,0,0,0,0,1],[1,1,1,1,1,1,1,1,1,1,1]
    ]
  }
];

let currentFloor = 0, floorGroup = new THREE.Group(); scene.add(floorGroup);
let walls = [], wallMeshes = [], lockers = [], switches = [], gates = [], flickerLights = [];
let memoObj = null, keyObj = null, doorObj = null, stairsUp = null, stairsDown = null, termObj = null;

const floorProgress = {};
function initFloorProgress() {
  for (let i = 0; i < floorsData.length; i++) {
    let pw = null, hint = '';
    if (i === 2 || i === 4) {
      pw = String(Math.floor(1000 + Math.random() * 9000));
      hint = `4桁のパスコードを入力（今年のコードは『${pw}』）`;
    }
    floorProgress[i] = { sw: [], gateOpen: false, pwOpen: false, hasKey: false, password: pw, passwordHint: hint };
  }
}
initFloorProgress();
const oniGroup = new THREE.Group();
const oniSkin = new THREE.MeshStandardMaterial({ color: 0x4d3a9c, roughness: 0.14, metalness: 0.25 });
const oniDark = new THREE.MeshBasicMaterial({ color: 0x010103 });
const oniBrowMat = new THREE.MeshStandardMaterial({ color: 0x160f30, roughness: 0.5 });
const oniEyeGlow = new THREE.MeshBasicMaterial({ color: 0xe6e6ff });
const oniTeethMat = new THREE.MeshBasicMaterial({ color: 0xddd6c4 });

const oniHead = new THREE.Mesh(new THREE.SphereGeometry(0.98, 28, 24), oniSkin);
oniHead.scale.set(1.02, 1.24, 0.96); oniHead.position.set(0, 2.75, 0.1);
const socketGeo = new THREE.SphereGeometry(0.41, 16, 16);
const socketL = new THREE.Mesh(socketGeo, oniDark); socketL.scale.set(1.08, 0.92, 0.45); socketL.position.set(-0.35, 2.86, 0.85);
const socketR = socketL.clone(); socketR.position.x = 0.35;
const pupilL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), oniEyeGlow); pupilL.position.set(-0.35, 2.86, 1.03);
const pupilR = pupilL.clone(); pupilR.position.x = 0.35;
const browL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.24), oniBrowMat); browL.position.set(-0.36, 3.22, 0.89); browL.rotation.z = -0.22;
const browR = browL.clone(); browR.position.x = 0.36; browR.rotation.z = 0.22;
const nose = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), oniSkin); nose.scale.set(1.15, 0.92, 1.05); nose.position.set(0, 2.5, 1.02);
const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.18, 0.24), oniDark); mouth.position.set(0, 2.12, 0.92);
const teethTop = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.05, 0.05), oniTeethMat); teethTop.position.set(0, 2.18, 1.02);
const oniBody = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.36, 1.4, 14), oniSkin); oniBody.position.set(0, 1.45, 0.05); oniBody.rotation.x = 0.2;
const armGeo = new THREE.CylinderGeometry(0.13, 0.09, 1.38, 8), legGeo = new THREE.CylinderGeometry(0.14, 0.11, 0.98, 8);
const armL = new THREE.Mesh(armGeo, oniSkin); armL.position.set(-0.56, 1.38, 0.14);
const armR = new THREE.Mesh(armGeo, oniSkin); armR.position.set(0.56, 1.38, 0.14);
const legL = new THREE.Mesh(legGeo, oniSkin); legL.position.set(-0.22, 0.48, 0);
const legR = new THREE.Mesh(legGeo, oniSkin); legR.position.set(0.22, 0.48, 0);
oniGroup.add(oniHead, socketL, socketR, pupilL, pupilR, browL, browR, nose, mouth, teethTop, oniBody, armL, armR, legL, legR);
scene.add(oniGroup);

function createStairsMesh(isUp) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: isUp ? 0x6e624a : 0x3b444f, roughness: 0.72 });
  for (let i = 0; i < 6; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.35, 0.55), mat);
    step.position.set(0, isUp ? i * 0.35 + 0.18 : 1.8 - i * 0.35, 1.2 - i * 0.45); g.add(step);
  }
  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.65, 0.12), new THREE.MeshBasicMaterial({ map: createSymbolTex(isUp ? '▲UP' : '▼DN', isUp ? '#2e5c2b' : '#2b3f5c', '#fff') }));
  sign.position.set(0, 3.0, 0); g.add(sign); return g;
}
function createSwitchPanel(symbol, isOn) {
  const g = new THREE.Group();
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.65, 0.52), new THREE.MeshStandardMaterial({ color: 0x34383d })); stand.position.y = 0.825;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.12), new THREE.MeshBasicMaterial({ map: createSymbolTex(symbol, isOn ? '#2a6b38' : '#6b2a2a', '#fff') })); plate.position.set(0, 1.28, 0.28);
  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 12), new THREE.MeshStandardMaterial({ color: isOn ? 0x33ff66 : 0xff3333, emissive: isOn ? 0x11aa33 : 0xaa1111 })); btn.position.set(0, 0.85, 0.31);
  g.add(stand, plate, btn); return { group: g, btn, plate };
}
function createTerminal(isOn) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 0.7), new THREE.MeshStandardMaterial({ color: 0x22262b })); body.position.y = 0.95;
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 0.08), new THREE.MeshBasicMaterial({ map: createSymbolTex(isOn ? 'OK!' : 'KEY', isOn ? '#1e6b36' : '#1e426b', '#fff') })); screen.position.set(0, 1.45, 0.36);
  g.add(body, screen); return { group: g, screen };
}
function createGate(symbol, isOpen) {
  const g = new THREE.Group(), barMat = new THREE.MeshStandardMaterial({ color: 0x201d1b, metalness: 0.9, roughness: 0.35 });
  for (const offset of [-1.6, -0.8, 0, 0.8, 1.6]) {
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4, 8), barMat); b1.position.set(offset, 2, -1.6);
    const b2 = b1.clone(); b2.position.z = 1.6; g.add(b1, b2);
  }
  for (const offset of [-0.8, 0, 0.8]) {
    const b3 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4, 8), barMat); b3.position.set(-1.6, 2, offset);
    const b4 = b3.clone(); b4.position.x = 1.6; g.add(b3, b4);
  }
  const plate = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), new THREE.MeshBasicMaterial({ map: createSymbolTex(symbol, '#4d2222', '#fff') }));
  plate.position.set(0, 2.0, 0); g.add(plate);
  if (isOpen) g.position.y = 3.9;
  return g;
}
function createBarrelObstacle() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.85, 18), new THREE.MeshStandardMaterial({ color: 0x262a2e })); body.position.y = 0.925;
  g.add(body); return { group: g, mesh: body };
}
function createLocker() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.25, 1.15), new THREE.MeshStandardMaterial({ color: 0x3b3222 })); body.position.y = 1.625;
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.1), new THREE.MeshStandardMaterial({ color: 0xc2a862 })); handle.position.set(0.52, 1.55, 0.62);
  g.add(body, handle); return g;
}

function findSafeSpawnNearCell(floorIdx, targetCellType) {
  const map = floorsData[floorIdx].map;
  for (let z = 0; z < map.length; z++) {
    for (let x = 0; x < map[z].length; x++) {
      if (map[z][x] === targetCellType) {
        for (const [dx, dz] of [[0,1],[1,0],[-1,0],[0,-1]]) {
          const nx = x + dx, nz = z + dz;
          if (map[nz] && map[nz][nx] === 0) return { x: nx, z: nz };
        }
        return { x, z };
      }
    }
  }
  return floorsData[floorIdx].spawn;
}

let isJumpscaring = false, scareTime = 0, scareMsg = '捕まった…', isFinalEscape = false, patrolTarget = null;
let isPryingLocker = false, pryTime = 0, savedPlayerPos = null, currentLockerPos = null;

function loadFloor(idx, customSpawn) {
  currentFloor = idx; isJumpscaring = false; scareTime = 0; isFinalEscape = false; patrolTarget = null;
  isPryingLocker = false; pryTime = 0; isChasing = false; loseSightTimer = 0; seenEnteringLocker = false;
  document.getElementById('locker-overlay').classList.remove('pried');
  document.getElementById('locker-overlay').style.display = 'none';
  scene.background = new THREE.Color(0x0c0e14); scene.fog.color = new THREE.Color(0x0c0e14); scene.fog.density = 0.036;
  stopChaseBGM(); scene.remove(floorGroup); floorGroup = new THREE.Group(); scene.add(floorGroup);
  walls = []; wallMeshes = []; lockers = []; switches = []; gates = [], flickerLights = [];
  memoObj = null; keyObj = null; doorObj = null; stairsUp = null; stairsDown = null; termObj = null;
  const data = floorsData[idx], map = data.map, mapCenter = ((map.length - 1) * tileSize) / 2;
  const fm = new THREE.Mesh(new THREE.PlaneGeometry(76, 76), new THREE.MeshStandardMaterial({ map: createFloorTex(idx) }));
  fm.rotation.x = -Math.PI / 2; fm.position.set(mapCenter, 0, mapCenter); floorGroup.add(fm);
  const cm = new THREE.Mesh(new THREE.PlaneGeometry(76, 76), new THREE.MeshStandardMaterial({ color: 0x0d0c0f }));
  cm.rotation.x = Math.PI / 2; cm.position.set(mapCenter, 4, mapCenter); floorGroup.add(cm);
  const wallMat = new THREE.MeshStandardMaterial({ map: createWallTex(idx) });
  
  const emptyCells = [];
  for (let z = 0; z < map.length; z++) {
    for (let x = 0; x < map[z].length; x++) {
      if (map[z][x] === 0) emptyCells.push({ x, z });
    }
  }
  emptyCells.sort(() => Math.random() - 0.5);
  let cellIndex = 0;
  const symbols = ['◆', '▲', '●']; let swCount = 0;
  const prog = floorProgress[idx];
  if (!prog.sw || prog.sw.length === 0) {
    let targetSwCount = 0;
    if (idx === 0) targetSwCount = 1; else if (idx === 1) targetSwCount = 2; else if (idx === 3) targetSwCount = 3;
    prog.sw = new Array(targetSwCount).fill(false);
  }

  for (let z = 0; z < map.length; z++) {
    for (let x = 0; x < map[z].length; x++) {
      const px = x * tileSize, pz = z * tileSize, cell = map[z][x];
      if (cell === 1) { const w = new THREE.Mesh(new THREE.BoxGeometry(tileSize, 4, tileSize), wallMat); w.position.set(px, 2, pz); floorGroup.add(w); walls.push(new THREE.Box3().setFromObject(w)); wallMeshes.push(w); }
      else if (cell === 2) { const l = createLocker(); l.position.set(px, 0, pz); floorGroup.add(l); lockers.push(l); }
      else if (cell === 3) { const d = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 1.1), new THREE.MeshStandardMaterial({ color: 0x3b2c1e })); d.position.set(px, 0.425, pz); memoObj = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.05, 1.0), new THREE.MeshStandardMaterial({ color: 0xfffdf2, emissive: 0x444233 })); memoObj.position.set(px, 0.88, pz); floorGroup.add(d, memoObj); }
      else if (cell === 4) {
        const isOpen = prog.gateOpen, gObj = createGate('LOCK', isOpen);
        gObj.position.set(px, isOpen ? 3.9 : 0, pz); floorGroup.add(gObj);
        gates.push({ mesh: gObj, box: new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(px, 2, pz), new THREE.Vector3(tileSize, 4, tileSize)), open: isOpen });
      }
      else if (cell === 5) {
        let spPos = { x: px, z: pz };
        if (emptyCells[cellIndex]) { spPos = { x: emptyCells[cellIndex].x * tileSize, z: emptyCells[cellIndex].z * tileSize }; cellIndex++; }
        const sIdx = swCount++, isOn = prog.sw[sIdx], sw = createSwitchPanel(symbols[sIdx % 3], isOn);
        sw.group.position.set(spPos.x, 0, spPos.z); floorGroup.add(sw.group); switches.push({ ...sw, sIdx, symbol: symbols[sIdx % 3] });
      }
      else if (cell === 6) { stairsUp = createStairsMesh(true); stairsUp.position.set(px, 0, pz); floorGroup.add(stairsUp); }
      else if (cell === 7) { stairsDown = createStairsMesh(false); stairsDown.position.set(px, 0, pz); floorGroup.add(stairsDown); }
      else if (cell === 8) { const b = createBarrelObstacle(); b.group.position.set(px, 0, pz); floorGroup.add(b.group); walls.push(new THREE.Box3().setFromObject(b.group)); wallMeshes.push(b.mesh); }
      else if (cell === 9) { doorObj = new THREE.Mesh(new THREE.BoxGeometry(tileSize, 4, tileSize), new THREE.MeshStandardMaterial({ color: 0x8a2424, emissive: 0x260808 })); doorObj.position.set(px, 2, pz); floorGroup.add(doorObj); walls.push(new THREE.Box3().setFromObject(doorObj)); wallMeshes.push(doorObj); }
      else if (cell === 10 && !prog.hasKey) {
        let kPos = { x: px, z: pz };
        if (emptyCells[cellIndex]) { kPos = { x: emptyCells[cellIndex].x * tileSize, z: emptyCells[cellIndex].z * tileSize }; cellIndex++; }
        keyObj = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 8, 16), new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0xaa8800, metalness: 0.9 }));
        keyObj.position.set(kPos.x, 1.2, kPos.z); floorGroup.add(keyObj);
      }
      else if (cell === 11) { termObj = createTerminal(!!prog.pwOpen); termObj.group.position.set(px, 0, pz); floorGroup.add(termObj.group); }
    }
  }
  for (const [lx, lz] of [[8, 12], [28, 12], [20, 24], [12, 32]]) {
    const pl = new THREE.PointLight(0xd9e0c8, 0.55, 16); pl.position.set(lx, 3.5, lz); floorGroup.add(pl); flickerLights.push(pl);
  }
  const sp = customSpawn || data.spawn;
  camera.position.set(sp.x * tileSize, 1.8, sp.z * tileSize);
  oniGroup.position.set(data.oniSpawn.x * tileSize, 0, data.oniSpawn.z * tileSize);
  mouth.scale.set(1, 1, 1);
  document.getElementById('objective').textContent = data.goal;
  
  const memoP = document.querySelector('#memo-modal p');
  if (memoP) {
    if (prog.password) {
      if (idx === 2) {
        memoP.innerHTML = `【保安日誌 10/14】<br>管理室のパスコードは毎回変わる。<br>今回のコードは『<b>${prog.password}</b>』。<br>北の端末に入力してロックを解除しろ。`;
      } else if (idx === 4) {
        memoP.innerHTML = `【最終プロトコル】<br>① 北東にある「黄金の鍵」を取れ。<br>② 端末に緊急開放コード『<b>${prog.password}</b>』を入力しろ。<br>③ 非常警報が鳴ったら非常口へ走れ！`;
      }
    } else {
      memoP.innerHTML = data.memoText;
    }
  }
}
function startFinalEscape() {
  if (isFinalEscape) return;
  isFinalEscape = true; isChasing = true; loseSightTimer = 999999; playSpotSound(); startChaseBGM();
  scene.background = new THREE.Color(0x1f0303); scene.fog.color = new THREE.Color(0x1f0303); scene.fog.density = 0.048;
  document.getElementById('objective').textContent = '【緊急】警報作動！暴走する青鬼を振り切り非常口へ走れ！！';
  showToast('非常警報作動！ロッカーは封鎖された！走れ！', 3500);
}

function startPryLockerScare() {
  if (isPryingLocker || isJumpscaring || isGameOver) return;
  isPryingLocker = true; pryTime = 0;
  playLockerBang();
}

function triggerJumpScare(msg = '捕まった…') {
  if (isJumpscaring || isGameOver) return;
  isPryingLocker = false; isJumpscaring = true; scareTime = 0; scareMsg = msg;
  stopChaseBGM(); playJumpScareSound();
  const overlay = document.getElementById('locker-overlay');
  overlay.classList.remove('pried'); overlay.style.display = 'none';
  document.getElementById('mobile-controls').style.display = 'none';
  if (!isMobileMode && document.exitPointerLock) document.exitPointerLock();

  // 青鬼の顔の正面にプレイヤーの視点を強制的に向ける処理
  const oniPos = oniGroup.position.clone();
  const camPos = camera.position.clone();
  const angleToOni = Math.atan2(oniPos.x - camPos.x, oniPos.z - camPos.z);
  yaw = angleToOni + Math.PI; // 青鬼の顔の方を向かせる

  const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
  oniGroup.position.set(camera.position.x + forward.x * 1.9, -0.85, camera.position.z + forward.z * 1.9);
  oniGroup.lookAt(camera.position.x, camera.position.y, camera.position.z);
}

function isCellWalkable(gx, gz) {
  const map = floorsData[currentFloor].map;
  if (gz < 0 || gz >= map.length || gx < 0 || gx >= map[0].length) return false;
  const c = map[gz][gx];
  if (c === 1 || c === 8 || c === 9) return false;
  if (c === 4 && !floorProgress[currentFloor].gateOpen) return false;
  return true;
}

function getNextStepBFS(sxW, szW, txW, tzW) {
  const sx = Math.round(sxW / tileSize), sz = Math.round(szW / tileSize), tx = Math.round(txW / tileSize), tz = Math.round(tzW / tileSize);
  if (sx === tx && sz === tz) return { x: txW, z: tzW };
  const queue = [{ x: sx, z: sz, path: [] }], visited = new Set([`${sx},${sz}`]);
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = cur.x + dx, nz = cur.z + dz, key = `${nx},${nz}`;
      if (!visited.has(key) && isCellWalkable(nx, nz)) {
        const np = [...cur.path, { x: nx, z: nz }];
        if (nx === tx && nz === tz) return { x: np[0].x * tileSize, z: np[0].z * tileSize };
        visited.add(key); queue.push({ x: nx, z: nz, path: np });
      }
    }
  }
  return null;
}

const raycaster = new THREE.Raycaster();
function canOniSeePlayer() {
  const from = new THREE.Vector3(oniGroup.position.x, 1.8, oniGroup.position.z), to = new THREE.Vector3(camera.position.x, 1.8, camera.position.z);
  const dist = from.distanceTo(to); if (dist > 16) return false;
  const dir = to.clone().sub(from).normalize(), fwd = new THREE.Vector3();
  oniGroup.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
  if (fwd.dot(dir) < 0.45 && dist > 2.6) return false;
  const closedGateMeshes = gates.filter(g => !g.open).map(g => g.mesh);
  raycaster.set(from, dir);
  const hits = raycaster.intersectObjects([...wallMeshes, ...closedGateMeshes], true);
  return !(hits.length > 0 && hits[0].distance < dist);
}

let yaw = 0, lookBack = false, started = false, isHiding = false, isGameOver = false, isCleared = false;
let modalOpen = false, isChasing = false, loseSightTimer = 0, seenEnteringLocker = false, walkAnim = 0, isMobileMode = false;
const keys = {};
loadFloor(0);

document.getElementById('start-pc-btn').addEventListener('click', () => {
  initAudio(); isMobileMode = false; document.getElementById('intro').style.display = 'none'; started = true;
  if (document.body.requestPointerLock) document.body.requestPointerLock();
});
document.getElementById('start-mobile-btn').addEventListener('click', () => {
  initAudio(); isMobileMode = true; document.getElementById('intro').style.display = 'none';
  document.getElementById('mobile-controls').style.display = 'block';
  document.getElementById('info').textContent = '左十字キー: 移動 / 画面スワイプ: 視点'; started = true;
});
document.addEventListener('click', (e) => {
  if (!isMobileMode && started && !isGameOver && !isCleared && !modalOpen && e.target.tagName !== 'BUTTON') {
    if (document.body.requestPointerLock) document.body.requestPointerLock();
  }
});
document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement === document.body && !isHiding && !modalOpen && !isGameOver && !isCleared) yaw -= e.movementX * 0.0022;
});

document.querySelectorAll('.dpad-btn').forEach(btn => {
  const code = btn.dataset.key;
  btn.addEventListener('touchstart', (e) => { e.preventDefault(); keys[code] = true; });
  btn.addEventListener('touchend', (e) => { e.preventDefault(); keys[code] = false; });
  btn.addEventListener('touchcancel', (e) => { e.preventDefault(); keys[code] = false; });
});

const turnBtn = document.getElementById('btn-turn');
turnBtn.addEventListener('touchstart', (e) => { e.preventDefault(); if (!modalOpen && !isHiding && !isGameOver && !isCleared) lookBack = true; });
turnBtn.addEventListener('touchend', (e) => { e.preventDefault(); lookBack = false; });
turnBtn.addEventListener('touchcancel', (e) => { e.preventDefault(); lookBack = false; });
document.getElementById('btn-sprint').addEventListener('touchstart', (e) => { e.preventDefault(); keys['ShiftLeft'] = true; });
document.getElementById('btn-sprint').addEventListener('touchend', (e) => { e.preventDefault(); keys['ShiftLeft'] = false; });
document.getElementById('btn-light').addEventListener('touchstart', (e) => { e.preventDefault(); flashlightOn = !flashlightOn; flashlight.intensity = flashlightOn ? 8.2 : 0; });
document.getElementById('btn-interact').addEventListener('touchstart', (e) => { e.preventDefault(); if (modalOpen) closeModals(); else handleInteract(); });

let cameraTouchId = null, lastTouchX = null;
document.addEventListener('touchstart', (e) => {
  if (!isMobileMode || !started || isHiding || modalOpen || isGameOver || isCleared) return;
  for (const touch of e.changedTouches) {
    if (touch.target.closest('button')) continue;
    if (cameraTouchId === null) { cameraTouchId = touch.identifier; lastTouchX = touch.clientX; }
  }
});
document.addEventListener('touchmove', (e) => {
  if (!isMobileMode || cameraTouchId === null || !started || isHiding || modalOpen) return;
  for (const touch of e.changedTouches) {
    if (touch.identifier === cameraTouchId) { yaw -= (touch.clientX - lastTouchX) * 0.005; lastTouchX = touch.clientX; }
  }
});
function endCameraTouch(e) {
  for (const touch of e.changedTouches) { if (touch.identifier === cameraTouchId) { cameraTouchId = null; lastTouchX = null; } }
}
document.addEventListener('touchend', endCameraTouch);
document.addEventListener('touchcancel', endCameraTouch);

document.addEventListener('keydown', (e) => {
  keys[e.code] = true; if (!started || isGameOver || isCleared) return;
  if (e.code === 'KeyF' && !modalOpen) { flashlightOn = !flashlightOn; flashlight.intensity = flashlightOn ? 8.2 : 0; }
  if (e.code === 'KeyQ' && !modalOpen && !isHiding) { lookBack = true; }
  if (e.code === 'KeyE') { if (modalOpen) closeModals(); else handleInteract(); }
});
document.addEventListener('keyup', (e) => {
  keys[e.code] = false;
  if (e.code === 'KeyQ') lookBack = false;
});

let pwInput = '';
function updatePwDisplay() { document.getElementById('pw-display').textContent = pwInput.padEnd(4, '-'); }
function openPwModal() {
  modalOpen = true; pwInput = '';
  document.getElementById('pw-hint').textContent = floorsData[currentFloor].passwordHint || '4桁のコードを入力';
  document.getElementById('pw-error').textContent = ''; updatePwDisplay();
  if (!isMobileMode && document.exitPointerLock) document.exitPointerLock();
  document.getElementById('pw-modal').style.display = 'flex';
}
function closeModals() {
  modalOpen = false;
  document.getElementById('memo-modal').style.display = 'none';
  document.getElementById('pw-modal').style.display = 'none';
  if (!isMobileMode && document.body.requestPointerLock) document.body.requestPointerLock();
}
document.getElementById('close-memo').addEventListener('click', closeModals);
document.getElementById('close-pw').addEventListener('click', closeModals);
document.querySelectorAll('.key-btn[data-num]').forEach(btn => {
  btn.addEventListener('click', () => { if (pwInput.length < 4) { pwInput += btn.dataset.num; updatePwDisplay(); } });
});
document.getElementById('pw-clear').addEventListener('click', () => { pwInput = ''; document.getElementById('pw-error').textContent = ''; updatePwDisplay(); });
document.getElementById('pw-submit').addEventListener('click', () => {
  if (pwInput === floorsData[currentFloor].password) {
    floorProgress[currentFloor].pwOpen = true; floorProgress[currentFloor].gateOpen = true;
    gates.forEach(g => g.open = true);
    if (termObj) termObj.screen.material.map = createSymbolTex('OK!', '#1e6b36', '#fff');
    closeModals(); showToast('ロック解除！ゲートが開いた！');
    if (currentFloor === 4 && floorProgress[4].hasKey) startFinalEscape();
  } else { document.getElementById('pw-error').textContent = 'コードが違います'; pwInput = ''; updatePwDisplay(); }
});

function handleInteract() {
  if (isPryingLocker || isJumpscaring) return;
  if (isHiding) {
    isHiding = false; seenEnteringLocker = false;
    const overlay = document.getElementById('locker-overlay');
    overlay.classList.remove('pried'); overlay.style.display = 'none';
    if (savedPlayerPos) { camera.position.copy(savedPlayerPos); savedPlayerPos = null; }
    return;
  }
  if (stairsUp && stairsUp.position.distanceTo(camera.position) < 3.0) { const nextIdx = currentFloor + 1; loadFloor(nextIdx, findSafeSpawnNearCell(nextIdx, 7)); return; }
  if (stairsDown && stairsDown.position.distanceTo(camera.position) < 3.0) { const prevIdx = currentFloor - 1; loadFloor(prevIdx, findSafeSpawnNearCell(prevIdx, 6)); return; }
  if (termObj && !floorProgress[currentFloor].pwOpen && termObj.group.position.distanceTo(camera.position) < 3.2) { openPwModal(); return; }
  for (const sw of switches) {
    if (!floorProgress[currentFloor].sw[sw.sIdx] && sw.group.position.distanceTo(camera.position) < 3.2) {
      floorProgress[currentFloor].sw[sw.sIdx] = true; sw.btn.material.color.setHex(0x33ff66); sw.btn.material.emissive.setHex(0x11aa33);
      sw.plate.material.map = createSymbolTex(sw.symbol, '#2a6b38', '#fff');
      if (floorProgress[currentFloor].sw.every(Boolean)) { floorProgress[currentFloor].gateOpen = true; gates.forEach(g => g.open = true); showToast('すべてのスイッチ解除！ゲートが開いた！'); }
      else showToast(`スイッチ「${sw.symbol}」を押した！`);
      return;
    }
  }
  if (keyObj && !floorProgress[4].hasKey && keyObj.position.distanceTo(camera.position) < 3.0) {
    floorProgress[4].hasKey = true; floorGroup.remove(keyObj); keyObj = null;
    if (floorProgress[4].pwOpen) startFinalEscape();
    else { showToast('黄金の鍵を手に入れた！端末コードを入力しろ！'); document.getElementById('objective').textContent = '目標：鍵を手に入れた！端末コードを入力しろ！'; }
    return;
  }
  if (memoObj && memoObj.position.distanceTo(camera.position) < 3.2) { modalOpen = true; if (!isMobileMode && document.exitPointerLock) document.exitPointerLock(); document.getElementById('memo-modal').style.display = 'flex'; return; }
  if (doorObj && doorObj.position.distanceTo(camera.position) < 3.8) {
    if (floorProgress[4].hasKey && floorProgress[4].pwOpen) { isCleared = true; stopChaseBGM(); document.getElementById('mobile-controls').style.display = 'none'; if (!isMobileMode && document.exitPointerLock) document.exitPointerLock(); document.getElementById('gameclear').style.display = 'flex'; }
    else showToast('脱出には「黄金の鍵」と「端末コード解除」が必要だ！');
    return;
  }
  const nearLocker = lockers.find(l => l.position.distanceTo(camera.position) < 3.2);
  if (nearLocker) {
    if (isFinalEscape) { showToast('非常警報中はロッカーが開かない！走れ！'); return; }
    isHiding = true;
    savedPlayerPos = camera.position.clone();
    currentLockerPos = nearLocker.position.clone();
    const dx = savedPlayerPos.x - currentLockerPos.x;
    const dz = savedPlayerPos.z - currentLockerPos.z;
    yaw = Math.atan2(-dx, -dz);
    const dirOut = new THREE.Vector3(dx, 0, dz).normalize();
    camera.position.set(currentLockerPos.x + dirOut.x * 0.85, 1.75, currentLockerPos.z + dirOut.z * 0.85);

    const overlay = document.getElementById('locker-overlay');
    overlay.classList.remove('pried'); overlay.style.display = 'flex';

    const dist = Math.hypot(oniGroup.position.x - camera.position.x, oniGroup.position.z - camera.position.z);
    if (isChasing && (dist < 11 || canOniSeePlayer())) seenEnteringLocker = true;
    else { seenEnteringLocker = false; isChasing = false; loseSightTimer = 0; stopChaseBGM(); }
  }
}
function checkWallCollision(pos) {
  const box = new THREE.Box3().setFromCenterAndSize(pos, new THREE.Vector3(0.65, 1.8, 0.65));
  return walls.some(w => w.intersectsBox(box)) || gates.some(g => !g.open && g.box.intersectsBox(box));
}

function animate() {
  requestAnimationFrame(animate);
  if (!started || isGameOver || isCleared) { renderer.render(scene, camera); return; }

  flickerLights.forEach(pl => {
    if (Math.random() < 0.035) pl.intensity = Math.random() < 0.55 ? 0.08 : 0.7;
  });

  if (isPryingLocker) {
    pryTime++;
    const overlay = document.getElementById('locker-overlay');
    const fwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const shakeX = (Math.random() - 0.5) * 26;
    const shakeY = (Math.random() - 0.5) * 18;
    overlay.style.transform = `translate(${shakeX}px, ${shakeY}px)`;
    camera.rotation.y = yaw + (Math.random() - 0.5) * 0.08;
    camera.rotation.x = (Math.random() - 0.5) * 0.06;

    oniGroup.position.set(camera.position.x + fwd.x * 2.1, -0.4, camera.position.z + fwd.z * 2.1);
    oniGroup.lookAt(camera.position.x, camera.position.y, camera.position.z);
    armL.rotation.x = -1.2 + Math.sin(pryTime * 0.7) * 0.6;
    armR.rotation.x = -1.2 - Math.sin(pryTime * 0.7) * 0.6;

    if (pryTime === 20 || pryTime === 42) playLockerBang();
    if (pryTime === 42) overlay.classList.add('pried');
    if (pryTime > 65) { overlay.style.transform = ''; triggerJumpScare('見つけたぞ…'); }
    renderer.render(scene, camera); return;
  }

  if (isJumpscaring) {
    scareTime++; const fwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), shake = Math.max(0, 1 - scareTime / 70) * 0.16;
    camera.rotation.y = yaw + (Math.random() - 0.5) * shake; camera.rotation.x = (Math.random() - 0.5) * shake;
    if (scareTime < 35) { const d = 1.85 - (scareTime / 35) * 0.75; oniGroup.position.set(camera.position.x + fwd.x * d, -0.85, camera.position.z + fwd.z * d); mouth.scale.set(1.2, 1 + (scareTime / 35) * 3.0, 1.4); }
    else if (scareTime < 65) { const t = (scareTime - 35) / 30, d = 1.1 - t * 1.05; oniGroup.position.set(camera.position.x + fwd.x * d, -0.85 - t * 0.15, camera.position.z + fwd.z * d); mouth.scale.set(1.4, 4.0 + t * 5.8, 1.9); }
    else { isJumpscaring = false; isGameOver = true; document.getElementById('gameover').style.display = 'flex'; document.querySelector('#gameover h1').textContent = scareMsg; }
    renderer.render(scene, camera); return;
  }

  gates.forEach(g => { if (g.open && g.mesh.position.y < 3.9) g.mesh.position.y += 0.08; });
  if (keyObj) keyObj.rotation.y += 0.04;
  camera.rotation.y = yaw + (lookBack ? Math.PI : 0); camera.rotation.x = 0;

  if (!isHiding && !modalOpen) {
    const speed = keys['ShiftLeft'] ? 0.165 : 0.105, dir = new THREE.Vector3();
    const fwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    if (keys['KeyW']) dir.add(fwd); if (keys['KeyS']) dir.sub(fwd); if (keys['KeyD']) dir.add(right); if (keys['KeyA']) dir.sub(right);
    if (dir.length() > 0) {
      dir.normalize().multiplyScalar(speed);
      const nx = camera.position.clone().add(new THREE.Vector3(dir.x, 0, 0)); if (!checkWallCollision(nx)) camera.position.x = nx.x;
      const nz = camera.position.clone().add(new THREE.Vector3(0, 0, dir.z)); if (!checkWallCollision(nz)) camera.position.z = nz.z;
    }
  }

  const msgEl = document.getElementById('interact-msg');
  if (isHiding) msgEl.textContent = '【隠れ中】E / 調べる で外に出る';
  else if (stairsUp && stairsUp.position.distanceTo(camera.position) < 3.0) msgEl.textContent = 'E / 調べる：上の階へ上がる';
  else if (stairsDown && stairsDown.position.distanceTo(camera.position) < 3.0) msgEl.textContent = 'E / 調べる：下の階へ降りる';
  else if (termObj && !floorProgress[currentFloor].pwOpen && termObj.group.position.distanceTo(camera.position) < 3.2) msgEl.textContent = 'E / 調べる：パスワードを入力';
  else if (switches.find(sw => !floorProgress[currentFloor].sw[sw.sIdx] && sw.group.position.distanceTo(camera.position) < 3.2)) msgEl.textContent = 'E / 調べる：スイッチを押す';
  else if (keyObj && keyObj.position.distanceTo(camera.position) < 3.0) msgEl.textContent = 'E / 調べる：黄金の鍵を取る！';
  else if (memoObj && memoObj.position.distanceTo(camera.position) < 3.2) msgEl.textContent = 'E / 調べる：メモを読む';
  else if (doorObj && doorObj.position.distanceTo(camera.position) < 3.8) msgEl.textContent = (floorProgress[4].hasKey && floorProgress[4].pwOpen) ? 'E / 調べる：脱出する！' : '非常口（鍵とコードが必要）';
  else if (lockers.find(l => l.position.distanceTo(camera.position) < 3.2)) msgEl.textContent = isFinalEscape ? '【ロック中】逃げろ！' : 'E / 調べる：ロッカーに隠れる';
  else msgEl.textContent = '';

  const dist = Math.hypot(oniGroup.position.x - camera.position.x, oniGroup.position.z - camera.position.z);
  const statusEl = document.getElementById('status');

  if (dist < 11) {
    const now = Date.now();
    const interval = Math.max(360, dist * 85);
    if (now - lastBeatTime > interval) { playHeartbeat(); lastBeatTime = now; }
    if (flashlightOn && Math.random() < 0.09) flashlight.intensity = 1.8 + Math.random() * 2.5;
    else if (flashlightOn) flashlight.intensity = 8.2;
    if (!isHiding) camera.rotation.x = Math.sin(now * 0.026) * (isChasing ? 0.02 : 0.007);
  } else if (flashlightOn) {
    flashlight.intensity = 8.2;
  }

  if (!modalOpen) {
    if (isHiding && seenEnteringLocker) {
      const next = getNextStepBFS(oniGroup.position.x, oniGroup.position.z, camera.position.x, camera.position.z);
      if (next) { const m = new THREE.Vector3(next.x - oniGroup.position.x, 0, next.z - oniGroup.position.z); if (m.length() > 0.05) { m.normalize(); oniGroup.lookAt(next.x, 0, next.z); oniGroup.position.addScaledVector(m, 0.075); } }
      statusEl.style.color = '#ff2222'; statusEl.textContent = '…隠れるところを見られた！！';
      if (dist < 2.8) startPryLockerScare();
      renderer.render(scene, camera); return;
    }
    const canSee = !isHiding && canOniSeePlayer();
    if (canSee) { if (!isChasing) { playSpotSound(); startChaseBGM(); } isChasing = true; loseSightTimer = 180; }
    else if (isChasing && !isFinalEscape) { loseSightTimer--; if (loseSightTimer <= 0 || isHiding) { isChasing = false; stopChaseBGM(); } }
    walkAnim += isChasing ? 0.36 : 0.15;
    armL.rotation.x = Math.sin(walkAnim) * 0.65 - 0.15; armR.rotation.x = -Math.sin(walkAnim) * 0.65 - 0.15;
    legL.rotation.x = -Math.sin(walkAnim) * 0.55; legR.rotation.x = Math.sin(walkAnim) * 0.55;
    const curSpeed = isFinalEscape ? 0.118 : (floorsData[currentFloor].oniSpeed || 0.080);
    if (isFinalEscape) { isChasing = true; const p = 0.14 + Math.sin(Date.now() * 0.012) * 0.08; scene.background.setRGB(p, 0.01, 0.01); scene.fog.color.setRGB(p, 0.01, 0.01); }
    if (isChasing) {
      const next = getNextStepBFS(oniGroup.position.x, oniGroup.position.z, camera.position.x, camera.position.z);
      if (next) { const m = new THREE.Vector3(next.x - oniGroup.position.x, 0, next.z - oniGroup.position.z); if (m.length() > 0.05) { m.normalize(); oniGroup.lookAt(next.x, 0, next.z); oniGroup.position.addScaledVector(m, curSpeed); } }
      statusEl.style.color = '#ff4444'; statusEl.textContent = isFinalEscape ? '！ 暴走中！非常口へ走れ！' : '！ 見つかった！逃げろ！';
    } else {
      if (!patrolTarget) {
        const map = floorsData[currentFloor].map, w = [];
        for (let z = 0; z < map.length; z++) for (let x = 0; x < map[z].length; x++) if (isCellWalkable(x, z)) w.push({ x, z });
        if (w.length > 0) patrolTarget = w[Math.floor(Math.random() * w.length)];
      }
      if (patrolTarget) {
        const tx = patrolTarget.x * tileSize, tz = patrolTarget.z * tileSize;
        if (Math.hypot(tx - oniGroup.position.x, tz - oniGroup.position.z) < 1.2) patrolTarget = null;
        else {
          const next = getNextStepBFS(oniGroup.position.x, oniGroup.position.z, tx, tz);
          if (next) { const m = new THREE.Vector3(next.x - oniGroup.position.x, 0, next.z - oniGroup.position.z); if (m.length() > 0.05) { m.normalize(); oniGroup.lookAt(next.x, 0, next.z); oniGroup.position.addScaledVector(m, 0.046); } }
          else patrolTarget = null;
        }
      }
      statusEl.textContent = isHiding ? '息をひそめている…' : (dist < 9 ? '近くで足音がする…' : '');
    }
    if (!isHiding && dist < 1.9) triggerJumpScare('捕まった…');
  }
  renderer.render(scene, camera);
}
animate();
window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });
