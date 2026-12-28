// === 1. 高精細テクスチャ自動生成（壁・床・シンボル） ===
function createWallTex(floorNum) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const baseColors = ['#4a483c', '#585546', '#4a3d33', '#383a4a', '#2e2938'];
  const lowColors  = ['#2e2c24', '#383429', '#291d16', '#222430', '#1c1824'];
  ctx.fillStyle = baseColors[floorNum] || '#585546';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 700; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(18,16,12,0.18)' : 'rgba(150,148,130,0.1)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, Math.random() * 14 + 2, Math.random() * 14 + 2);
  }
  for (let x = 0; x < 256; x += 24) {
    ctx.fillStyle = 'rgba(20,18,12,0.25)';
    ctx.fillRect(x, 0, 3 + Math.random() * 7, 40 + Math.random() * 140);
  }
  ctx.strokeStyle = 'rgba(15,12,10,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(40, 20); ctx.lineTo(52, 55); ctx.lineTo(44, 88); ctx.lineTo(65, 130);
  ctx.stroke();

  ctx.fillStyle = lowColors[floorNum] || '#383429';
  ctx.fillRect(0, 196, 256, 60);
  ctx.fillStyle = '#1c1914';
  ctx.fillRect(0, 192, 256, 6);
  ctx.fillRect(0, 0, 256, 12);
  return new THREE.CanvasTexture(c);
}

function createFloorTex(floorNum) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const bg = ['#2e2a22', '#3b3328', '#453020', '#292933', '#221d2b'][floorNum] || '#3b3328';
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
  }
  for (let i = 0; i < 450; i++) {
    ctx.fillStyle = 'rgba(15,12,10,0.22)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 8, 8);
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

// === 2. BGM・効果音システム ===
let audioCtx = null;
let bgmTimer = null;
let bgmStep = 0;

function initAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
}

function playSpotSound() {
  if (!audioCtx) return;
  [110, 116.5, 220, 233].forEach(f => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.6);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + 0.6);
  });
}

function playJumpScareSound() {
  if (!audioCtx) return;
  [90, 125, 190, 310].forEach(f => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(f * 0.4, audioCtx.currentTime + 0.8);
    gain.gain.setValueAtTime(0.16, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.85);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + 0.85);
  });
}

function startChaseBGM() {
  if (bgmTimer || !audioCtx) return;
  const notes = [110, 116.5, 103.8, 123.5];
  bgmTimer = setInterval(() => {
    if (audioCtx.state !== 'running') return;
    const t = audioCtx.currentTime;
    const kick = audioCtx.createOscillator();
    const kickGain = audioCtx.createGain();
    kick.type = 'sine';
    kick.frequency.setValueAtTime(90, t);
    kick.frequency.exponentialRampToValueAtTime(30, t + 0.15);
    kickGain.gain.setValueAtTime(0.25, t);
    kickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    kick.connect(kickGain); kickGain.connect(audioCtx.destination);
    kick.start(t); kick.stop(t + 0.19);

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(notes[bgmStep % notes.length] * (bgmStep % 2 === 0 ? 1 : 2), t);
    gain.gain.setValueAtTime(0.07, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(t); osc.stop(t + 0.24);
    bgmStep++;
  }, 260);
}

function stopChaseBGM() {
  if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
}

// === 3. 基本セットアップ（より暗く、ホラー感をアップ） ===
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020204);
scene.fog = new THREE.FogExp2(0x020204, 0.075); // 霧を濃くして暗く不気味に

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 120);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// 環境光を暗く調整
const ambientLight = new THREE.AmbientLight(0x30322c, 0.65);
scene.add(ambientLight);

// 懐中電灯も少し狭く暗くしてホラー度アップ
const flashlight = new THREE.SpotLight(0xfff0d0, 3.2, 26, Math.PI / 4.8, 0.6, 1.0);
camera.add(flashlight);
camera.add(flashlight.target);
flashlight.target.position.set(0, 0, -1);
scene.add(camera);
let flashlightOn = true;

// === 4. 全5階（B2F〜3F）のマップデータ（11×11） ===
const tileSize = 4;
const floorsData = [
  {
    name: 'B2F（深層貯蔵庫）',
    goal: 'B2F：「◆」のスイッチを押して、上り階段からB1Fへ',
    memoText: '【廃棄記録 01】<br>ここは最深部。<br>まずは「◆」のスイッチを探して階段を開け。<br>※ヤツは背中を向けている時は気づかない。背後なら逃げられる。',
    spawn: { x: 1, z: 9 },
    oniSpawn: { x: 9, z: 3 },
    oniSpeed: 0.044,
    map: [
      [1,1,1,1,1,1,1,1,1,1,1],
      [1,6,0,0,4,0,0,0,0,3,1],
      [1,1,1,1,1,0,1,1,1,0,1],
      [1,2,0,0,0,0,0,0,0,0,1],
      [1,0,1,1,0,1,1,0,1,0,1],
      [1,0,0,8,0,0,0,0,1,2,1],
      [1,0,1,1,1,0,1,1,1,0,1],
      [1,0,0,0,0,0,0,8,0,0,1],
      [1,0,1,1,0,1,1,0,1,0,1],
      [1,0,0,0,0,0,0,0,1,5,1],
      [1,1,1,1,1,1,1,1,1,1,1]
    ]
  },
  {
    name: 'B1F（地下実験区画）',
    goal: 'B1F：「▲」と「●」のスイッチを押して、1Fへ上がれ',
    memoText: '【研究員メモ No.04】<br>隔壁ロックは「▲」と「●」の2か所。<br>両方押せば1Fへの階段が開く。<br>角で視線を切ってからロッカーに隠れろ。',
    spawn: { x: 1, z: 9 },
    oniSpawn: { x: 9, z: 5 },
    oniSpeed: 0.047,
    map: [
      [1,1,1,1,1,1,1,1,1,1,1],
      [1,7,0,0,1,6,0,0,4,0,1],
      [1,0,1,0,1,1,1,1,1,0,1],
      [1,0,1,0,0,0,0,0,0,0,1],
      [1,2,1,1,0,1,1,0,1,2,1],
      [1,0,0,0,0,8,0,0,0,0,1],
      [1,0,1,5,1,0,1,1,1,0,1],
      [1,0,1,0,0,0,0,3,1,0,1],
      [1,0,1,1,1,0,1,1,1,0,1],
      [1,0,0,0,0,0,0,0,0,5,1],
      [1,1,1,1,1,1,1,1,1,1,1]
    ]
  },
  {
    name: '1F（管理フロア・暗号ロック）',
    goal: '1F：メモから4桁の暗号を探し、端末に入力して2Fへ',
    memoText: '【保安日誌 10/14】<br>管理室のパスコードは毎回ランダムに変わる。<br>北の端末に入力してロックを解除しろ。',
    spawn: { x: 1, z: 9 },
    oniSpawn: { x: 9, z: 7 },
    oniSpeed: 0.049,
    map: [
      [1,1,1,1,1,1,1,1,1,1,1],
      [1,7,0,0,0,1,4,0,4,11,1], // 2F(インデックス2)の階段(6)の周りを確実に檻(4)で囲むように修正
      [1,0,1,1,0,1,1,1,1,0,1],
      [1,0,0,0,0,0,0,0,0,0,1],
      [1,2,1,1,0,1,1,0,1,2,1],
      [1,0,0,8,0,0,0,0,8,0,1],
      [1,0,1,1,0,1,1,0,1,0,1],
      [1,0,0,0,0,3,0,0,0,0,1],
      [1,0,1,1,0,1,1,0,1,0,1],
      [1,0,0,0,0,0,0,0,0,0,1],
      [1,1,1,1,1,1,1,1,1,1,1]
    ]
  },
  {
    name: '2F（旧研究棟）',
    goal: '2F：「◆」「▲」「●」の3つのスイッチを押して3Fへ',
    memoText: '【警告メモ】<br>最上階（3F）は警備システムが生きている。<br>まずはこの階の3つのスイッチをすべて解除しろ。',
    spawn: { x: 1, z: 9 },
    oniSpawn: { x: 9, z: 1 },
    oniSpeed: 0.052,
    map: [
      [1,1,1,1,1,1,1,1,1,1,1],
      [1,7,0,0,0,0,0,0,0,5,1],
      [1,0,1,1,1,4,1,1,1,0,1],
      [1,0,0,2,0,0,0,2,0,0,1],
      [1,0,1,1,0,1,0,1,1,0,1],
      [1,5,1,8,0,4,0,8,1,5,1], // 階段(6)のすぐ手前を檻(4)に修正して囲み漏れを防止
      [1,0,1,1,0,1,0,1,1,0,1],
      [1,0,0,0,0,3,0,0,0,0,1],
      [1,0,1,1,0,1,0,1,1,0,1],
      [1,0,0,0,0,0,0,0,0,0,1],
      [1,1,1,1,1,1,1,1,1,1,1]
    ]
  },
  {
    name: '3F（最上階・最終脱出）',
    goal: '3F：「黄金の鍵」＋端末コードで非常口から脱出せよ！',
    memoText: '【最終プロトコル】<br>① 北東にある「黄金の鍵」を取れ。<br>② 端末に緊急開放コードを入力しろ。<br>③ 両方そろうと非常警報が鳴る。暴走するヤツを振り切り非常口へ走れ！',
    spawn: { x: 1, z: 9 },
    oniSpawn: { x: 9, z: 3 },
    oniSpeed: 0.055,
    map: [
      [1,1,1,1,1,9,1,1,1,1,1],
      [1,11,0,0,0,0,0,0,0,10,1],
      [1,1,1,0,1,4,1,0,1,1,1],
      [1,0,0,0,0,0,0,0,0,0,1],
      [1,2,1,1,0,1,0,1,1,2,1],
      [1,0,0,8,0,0,0,8,0,0,1],
      [1,0,1,1,0,1,0,1,1,0,1],
      [1,0,0,0,0,3,0,0,0,0,1],
      [1,7,1,1,0,1,0,1,1,0,1],
      [1,0,0,0,0,0,0,0,0,0,1],
      [1,1,1,1,1,1,1,1,1,1,1]
    ]
  }
];

let currentFloor = 0;
let floorGroup = new THREE.Group();
scene.add(floorGroup);

let walls = [], wallMeshes = [], lockers = [], switches = [], gates = [];
let memoObj = null, keyObj = null, doorObj = null, stairsUp = null, stairsDown = null, termObj = null;

// 各階のランダム化されたパスワードや鍵・スイッチの状態を管理
const floorProgress = {};
function initFloorProgress() {
  for (let i = 0; i < floorsData.length; i++) {
    const data = floorsData[i];
    let pw = null;
    let hint = '';
    if (i === 2 || i === 4) {
      // 4桁のパスワードをランダム生成 (例: 1000〜9999)
      pw = String(Math.floor(1000 + Math.random() * 9000));
      hint = `4桁のパスコードを入力（今年のコードは『${pw}』）`;
    }
    floorProgress[i] = {
      sw: [],
      gateOpen: false,
      pwOpen: false,
      hasKey: false,
      password: pw,
      passwordHint: hint
    };
  }
}
initFloorProgress();

// === 5. リアル立体青鬼モデル ===
const oniGroup = new THREE.Group();
const oniSkin = new THREE.MeshStandardMaterial({ color: 0x5a48ab, roughness: 0.2, metalness: 0.16 });
const oniDark = new THREE.MeshBasicMaterial({ color: 0x020105 });
const oniBrowMat = new THREE.MeshStandardMaterial({ color: 0x1d1438, roughness: 0.55 });

const oniHead = new THREE.Mesh(new THREE.SphereGeometry(0.95, 28, 24), oniSkin);
oniHead.scale.set(1.0, 1.18, 0.96);
oniHead.position.set(0, 2.75, 0.1);

const socketGeo = new THREE.SphereGeometry(0.37, 16, 16);
const socketL = new THREE.Mesh(socketGeo, oniDark);
socketL.scale.set(1.08, 0.88, 0.42); socketL.position.set(-0.34, 2.84, 0.85);
const socketR = socketL.clone(); socketR.position.x = 0.34;

const browL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.13, 0.22), oniBrowMat);
browL.position.set(-0.35, 3.16, 0.88); browL.rotation.z = -0.14;
const browR = browL.clone(); browR.position.x = 0.35; browR.rotation.z = 0.14;

const nose = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), oniSkin);
nose.scale.set(1.15, 0.92, 1.05); nose.position.set(0, 2.5, 1.02);
const noseHoleL = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), oniDark);
noseHoleL.position.set(-0.09, 2.38, 1.16);
const noseHoleR = noseHoleL.clone(); noseHoleR.position.x = 0.09;

const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.22), oniDark);
mouth.position.set(0, 2.15, 0.92);

const oniBody = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.36, 1.38, 14), oniSkin);
oniBody.position.set(0, 1.45, 0.05); oniBody.rotation.x = 0.16;
const armGeo = new THREE.CylinderGeometry(0.12, 0.09, 1.3, 8);
const legGeo = new THREE.CylinderGeometry(0.14, 0.11, 0.98, 8);
const armL = new THREE.Mesh(armGeo, oniSkin); armL.position.set(-0.55, 1.38, 0.12);
const armR = new THREE.Mesh(armGeo, oniSkin); armR.position.set(0.55, 1.38, 0.12);
const legL = new THREE.Mesh(legGeo, oniSkin); legL.position.set(-0.22, 0.48, 0);
const legR = new THREE.Mesh(legGeo, oniSkin); legR.position.set(0.22, 0.48, 0);

oniGroup.add(oniHead, socketL, socketR, browL, browR, nose, noseHoleL, noseHoleR, mouth, oniBody, armL, armR, legL, legR);
scene.add(oniGroup);

// === 6. オブジェクト作成関数（階段の向きを正しい進行方向に修正） ===
function createStairsMesh(isUp) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: isUp ? 0x6e624a : 0x3b444f, roughness: 0.72 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x26282b, metalness: 0.85, roughness: 0.35 });
  for (let i = 0; i < 6; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.35, 0.55), mat);
    // 階段の向きが不自然にならないよう座標を補正
    step.position.set(0, isUp ? i * 0.35 + 0.18 : 1.8 - i * 0.35, 1.2 - i * 0.45);
    g.add(step);
  }
  for (const side of [-1.25, 1.25]) {
    const post1 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 8), railMat);
    post1.position.set(side, 0.7, 1.2);
    const post2 = post1.clone(); post2.position.set(side, 2.0, -1.1);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.75, 8), railMat);
    rail.position.set(side, 1.9, 0.05);
    rail.rotation.x = isUp ? -1.08 : 1.08;
    g.add(post1, post2, rail);
  }
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.65, 0.12),
    new THREE.MeshBasicMaterial({ map: createSymbolTex(isUp ? '▲UP' : '▼DN', isUp ? '#2e5c2b' : '#2b3f5c', '#fff') })
  );
  sign.position.set(0, 3.0, 0);
  g.add(sign);
  return g;
}

function createSwitchPanel(symbol, isOn) {
  const g = new THREE.Group();
  const stand = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 1.65, 0.52),
    new THREE.MeshStandardMaterial({ color: 0x34383d, metalness: 0.65, roughness: 0.45 })
  );
  stand.position.y = 0.825;
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.72, 0.12),
    new THREE.MeshBasicMaterial({ map: createSymbolTex(symbol, isOn ? '#2a6b38' : '#6b2a2a', '#fff') })
  );
  plate.position.set(0, 1.28, 0.28);
  const btn = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 12, 12),
    new THREE.MeshStandardMaterial({
      color: isOn ? 0x33ff66 : 0xff3333,
      emissive: isOn ? 0x11aa33 : 0xaa1111
    })
  );
  btn.position.set(0, 0.85, 0.31);
  g.add(stand, plate, btn);
  return { group: g, btn, plate };
}

function createTerminal(isOn) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.9, 0.7),
    new THREE.MeshStandardMaterial({ color: 0x22262b, metalness: 0.7, roughness: 0.4 })
  );
  body.position.y = 0.95;
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.65, 0.08),
    new THREE.MeshBasicMaterial({ map: createSymbolTex(isOn ? 'OK!' : 'KEY', isOn ? '#1e6b36' : '#1e426b', '#fff') })
  );
  screen.position.set(0, 1.45, 0.36);
  g.add(body, screen);
  return { group: g, screen };
}

function createGate(symbol, isOpen) {
  const g = new THREE.Group();
  const barMat = new THREE.MeshStandardMaterial({ color: 0x262220, metalness: 0.85, roughness: 0.4 });
  for (let i = -1.6; i <= 1.6; i += 0.42) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 4, 8), barMat);
    bar.position.set(i, 2, 0);
    g.add(bar);
  }
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(tileSize, 0.18, 0.16), barMat);
  topBar.position.y = 3.85;
  const midBar = new THREE.Mesh(new THREE.BoxGeometry(tileSize, 0.14, 0.14), barMat);
  midBar.position.y = 1.9;
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 1.15, 0.22),
    new THREE.MeshBasicMaterial({ map: createSymbolTex(symbol, '#4d5052', '#fff') })
  );
  plate.position.set(0, 1.9, 0);
  g.add(topBar, midBar, plate);
  if (isOpen) g.position.y = 3.8;
  return g;
}

function createBarrelObstacle() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.65, 1.85, 18),
    new THREE.MeshStandardMaterial({ color: 0x2d3238, metalness: 0.55, roughness: 0.55 })
  );
  body.position.y = 0.925;
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x1a1c1e, metalness: 0.75 });
  const r1 = new THREE.Mesh(new THREE.CylinderGeometry(0.69, 0.69, 0.09, 18), ringMat); r1.position.y = 1.35;
  const r2 = r1.clone(); r2.position.y = 0.5;
  const r3 = r1.clone(); r3.position.y = 1.82;
  g.add(body, r1, r2, r3);
  return g;
}

function createLocker() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 3.25, 1.15),
    new THREE.MeshStandardMaterial({ color: 0x4d4330, roughness: 0.68, metalness: 0.2 })
  );
  body.position.y = 1.625;
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(1.68, 3.3, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x2a241b, roughness: 0.8 })
  );
  frame.position.set(0, 1.65, 0.56);
  const slitMat = new THREE.MeshBasicMaterial({ color: 0x0a0806 });
  for (let i = 0; i < 4; i++) {
    const slit = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.065, 0.06), slitMat);
    slit.position.set(0, 2.55 - i * 0.18, 0.59);
    g.add(slit);
  }
  const handle = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.42, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xc2a862, metalness: 0.85 })
  );
  handle.position.set(0.52, 1.55, 0.62);
  g.add(body, frame, handle);
  return g;
}

// === 7. 階層読み込み（アイテムやスイッチのランダム配置対応） ===
let isJumpscaring = false, scareTime = 0, scareMsg = '捕まった…';
let isFinalEscape = false;
let patrolTarget = null;

function loadFloor(idx, customSpawn) {
  currentFloor = idx;
  isJumpscaring = false; scareTime = 0; isFinalEscape = false; patrolTarget = null;
  scene.background = new THREE.Color(0x020204);
  scene.fog.color = new THREE.Color(0x020204);
  scene.fog.density = 0.075;
  stopChaseBGM();
  scene.remove(floorGroup);
  floorGroup = new THREE.Group();
  scene.add(floorGroup);

  walls = []; wallMeshes = []; lockers = []; switches = []; gates = [];
  memoObj = null; keyObj = null; doorObj = null; stairsUp = null; stairsDown = null; termObj = null;

  const data = floorsData[idx];
  const map = data.map;
  const mapCenter = ((map.length - 1) * tileSize) / 2;

  const floorMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(76, 76),
    new THREE.MeshStandardMaterial({ map: createFloorTex(idx), roughness: 0.9 })
  );
  floorMesh.rotation.x = -Math.PI / 2; floorMesh.position.set(mapCenter, 0, mapCenter);
  floorGroup.add(floorMesh);

  const ceilMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(76, 76),
    new THREE.MeshStandardMaterial({ color: 0x141316, roughness: 1 })
  );
  ceilMesh.rotation.x = Math.PI / 2; ceilMesh.position.set(mapCenter, 4, mapCenter);
  floorGroup.add(ceilMesh);

  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x282622, metalness: 0.65, roughness: 0.45 });
  for (let z = 4; z <= 36; z += 8) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 44, 8), pipeMat);
    pipe.rotation.z = Math.PI / 2; pipe.position.set(mapCenter, 3.74, z);
    floorGroup.add(pipe);
  }

  const wallMat = new THREE.MeshStandardMaterial({ map: createWallTex(idx), roughness: 0.92 });
  
  // マップ上の通路（0のセル）の候補を集めて、スイッチや鍵の配置を毎回ランダムにする
  const emptyCells = [];
  for (let z = 0; z < map.length; z++) {
    for (let x = 0; x < map[z].length; x++) {
      if (map[z][x] === 0) emptyCells.push({ x, z });
    }
  }
  // シャッフル
  emptyCells.sort(() => Math.random() - 0.5);
  let cellIndex = 0;

  const symbols = ['◆', '▲', '●'];
  let swCount = 0;

  // 必要な数だけランダムな位置に割り当てるための準備
  const prog = floorProgress[idx];
  if (!prog.sw || prog.sw.length === 0) {
    // この階に必要なスイッチの数を数える
    let targetSwCount = 0;
    if (idx === 0) targetSwCount = 1;
    else if (idx === 1) targetSwCount = 2;
    else if (idx === 3) targetSwCount = 3;
    prog.sw = new Array(targetSwCount).fill(false);
  }

  for (let z = 0; z < map.length; z++) {
    for (let x = 0; x < map[z].length; x++) {
      const px = x * tileSize, pz = z * tileSize, cell = map[z][x];
      if (cell === 1) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(tileSize, 4, tileSize), wallMat);
        w.position.set(px, 2, pz); floorGroup.add(w);
        walls.push(new THREE.Box3().setFromObject(w)); wallMeshes.push(w);
      } else if (cell === 2) {
        const l = createLocker(); l.position.set(px, 0, pz);
        floorGroup.add(l); lockers.push(l);
      } else if (cell === 3) {
        const desk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 1.1), new THREE.MeshStandardMaterial({ color: 0x3b2c1e, roughness: 0.8 }));
        desk.position.set(px, 0.425, pz);
        memoObj = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.05, 1.0), new THREE.MeshStandardMaterial({ color: 0xfffdf2, emissive: 0x444233 }));
        memoObj.position.set(px, 0.88, pz);
        floorGroup.add(desk, memoObj);
      } else if (cell === 4) {
        const isOpen = prog.gateOpen;
        const gObj = createGate('LOCK', isOpen);
        gObj.position.set(px, isOpen ? 3.8 : 0, pz);
        floorGroup.add(gObj);
        gates.push({ mesh: gObj, box: new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(px, 2, pz), new THREE.Vector3(tileSize, 4, 0.6)), open: isOpen });
      } else if (cell === 5) {
        // スイッチの配置をランダムな通路に変更
        let spPos = { x: px, z: pz };
        if (emptyCells[cellIndex]) {
          spPos = { x: emptyCells[cellIndex].x * tileSize, z: emptyCells[cellIndex].z * tileSize };
          cellIndex++;
        }
        const sIdx = swCount++;
        const isOn = prog.sw[sIdx];
        const sw = createSwitchPanel(symbols[sIdx % 3], isOn);
        sw.group.position.set(spPos.x, 0, spPos.z);
        floorGroup.add(sw.group);
        switches.push({ ...sw, sIdx, symbol: symbols[sIdx % 3] });
      } else if (cell === 6) {
        stairsUp = createStairsMesh(true); stairsUp.position.set(px, 0, pz); floorGroup.add(stairsUp);
      } else if (cell === 7) {
        stairsDown = createStairsMesh(false); stairsDown.position.set(px, 0, pz); floorGroup.add(stairsDown);
      } else if (cell === 8) {
        const b = createBarrelObstacle(); b.position.set(px, 0, pz); floorGroup.add(b);
        walls.push(new THREE.Box3().setFromObject(b));
      } else if (cell === 9) {
        doorObj = new THREE.Mesh(new THREE.BoxGeometry(tileSize, 4, tileSize), new THREE.MeshStandardMaterial({ color: 0x8a2424, emissive: 0x260808 }));
        doorObj.position.set(px, 2, pz); floorGroup.add(doorObj);
        walls.push(new THREE.Box3().setFromObject(doorObj)); wallMeshes.push(doorObj);
      } else if (cell === 10 && !prog.hasKey) {
        // 黄金の鍵の位置もランダムに
        let kPos = { x: px, z: pz };
        if (emptyCells[cellIndex]) {
          kPos = { x: emptyCells[cellIndex].x * tileSize, z: emptyCells[cellIndex].z * tileSize };
          cellIndex++;
        }
        keyObj = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 8, 16), new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0xaa8800, metalness: 0.9 }));
        keyObj.position.set(kPos.x, 1.2, kPos.z); floorGroup.add(keyObj);
      } else if (cell === 11) {
        termObj = createTerminal(!!prog.pwOpen);
        termObj.group.position.set(px, 0, pz);
        floorGroup.add(termObj.group);
      }
    }
  }

  for (const [lx, lz] of [[8, 12], [28, 12], [20, 24], [12, 32]]) {
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.24), new THREE.MeshBasicMaterial({ color: 0xe2ece4 }));
    bulb.position.set(lx, 3.92, lz); floorGroup.add(bulb);
    const pl = new THREE.PointLight(0xd4dbb8, 0.55, 14); // 光量を少し下げてより暗く不気味に
    pl.position.set(lx, 3.5, lz); floorGroup.add(pl);
  }

  const sp = customSpawn || data.spawn;
  camera.position.set(sp.x * tileSize, 1.8, sp.z * tileSize);
  oniGroup.position.set(data.oniSpawn.x * tileSize, 0, data.oniSpawn.z * tileSize);
  mouth.scale.set(1, 1, 1);
  isChasing = false; seenEnteringLocker = false;

  document.getElementById('objective').textContent = data.goal;
  
  // メモのテキストをランダムパスワードに合わせて更新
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

// === 8. ジャンプスケア演出 & 最終脱出アクション ===
function startFinalEscape() {
  if (isFinalEscape) return;
  isFinalEscape = true;
  isChasing = true;
  loseSightTimer = 999999;
  playSpotSound();
  startChaseBGM();
  scene.background = new THREE.Color(0x1a0202);
  scene.fog.color = new THREE.Color(0x1a0202);
  scene.fog.density = 0.055;
  document.getElementById('objective').textContent = '【緊急】警報作動！暴走する青鬼を振り切り非常口へ走れ！！';
}

function triggerJumpScare(msg = '捕まった…') {
  if (isJumpscaring || isGameOver) return;
  isJumpscaring = true; scareTime = 0; scareMsg = msg;
  stopChaseBGM(); playJumpScareSound();
  document.getElementById('locker-overlay').style.display = 'none';
  document.getElementById('mobile-controls').style.display = 'none';
  if (!isMobileMode) document.exitPointerLock();

  const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
  oniGroup.position.set(camera.position.x + forward.x * 1.9, -0.85, camera.position.z + forward.z * 1.9);
  oniGroup.lookAt(camera.position.x, camera.position.y, camera.position.z);
  scene.background = new THREE.Color(0x120000);
  scene.fog.color = new THREE.Color(0x120000);
  scene.fog.density = 0.09;
}

// === 9. BFS経路探索 ＋ 青鬼の「視野角」チェック ===
function isCellWalkable(gx, gz) {
  const map = floorsData[currentFloor].map;
  if (gz < 0 || gz >= map.length || gx < 0 || gx >= map[0].length) return false;
  const c = map[gz][gx];
  if (c === 1 || c === 8 || c === 9) return false;
  if (c === 4 && !floorProgress[currentFloor].gateOpen) return false;
  return true;
}

function getNextStepBFS(startX, startZ, targetX, targetZ) {
  const sx = Math.round(startX / tileSize), sz = Math.round(startZ / tileSize);
  const tx = Math.round(targetX / tileSize), tz = Math.round(targetZ / tileSize);
  if (sx === tx && sz === tz) return { x: targetX, z: targetZ };
  const queue = [{ x: sx, z: sz, path: [] }];
  const visited = new Set([`${sx},${sz}`]);
  const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const [dx, dz] of dirs) {
      const nx = cur.x + dx, nz = cur.z + dz, key = `${nx},${nz}`;
      if (!visited.has(key) && isCellWalkable(nx, nz)) {
        const nextPath = [...cur.path, { x: nx, z: nz }];
        if (nx === tx && nz === tz) return { x: nextPath[0].x * tileSize, z: nextPath[0].z * tileSize };
        visited.add(key); queue.push({ x: nx, z: nz, path: nextPath });
      }
    }
  }
  return null;
}

const raycaster = new THREE.Raycaster();
function canOniSeePlayer() {
  const from = new THREE.Vector3(oniGroup.position.x, 1.8, oniGroup.position.z);
  const to = new THREE.Vector3(camera.position.x, 1.8, camera.position.z);
  const dist = from.distanceTo(to);
  if (dist > 15) return false; // 視界を少しシビアに

  const toPlayerDir = to.clone().sub(from).normalize();
  const oniForward = new THREE.Vector3();
  oniGroup.getWorldDirection(oniForward);
  oniForward.y = 0; oniForward.normalize();
  const dot = oniForward.dot(toPlayerDir);
  if (dot < 0.45 && dist > 2.6) return false;

  raycaster.set(from, toPlayerDir);
  const hits = raycaster.intersectObjects(wallMeshes);
  return !(hits.length > 0 && hits[0].distance < dist);
}

// === 10. 操作とメインループ ===
let yaw = 0, started = false, isHiding = false, isGameOver = false, isCleared = false;
let modalOpen = false, isChasing = false, loseSightTimer = 0, seenEnteringLocker = false, walkAnim = 0;
let isMobileMode = false;
const keys = {};

loadFloor(0);

document.getElementById('start-pc-btn').addEventListener('click', () => {
  initAudio();
  isMobileMode = false;
  document.getElementById('intro').style.display = 'none';
  started = true;
  document.body.requestPointerLock();
});

document.getElementById('start-mobile-btn').addEventListener('click', () => {
  initAudio();
  isMobileMode = true;
  document.getElementById('intro').style.display = 'none';
  document.getElementById('mobile-controls').style.display = 'block';
  document.getElementById('info').textContent = '左十字キー: 移動 / 画面スワイプ: 視点';
  started = true;
});

document.addEventListener('click', (e) => {
  if (!isMobileMode && started && !isGameOver && !isCleared && !modalOpen && e.target.tagName !== 'BUTTON') {
    document.body.requestPointerLock();
  }
});

document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement === document.body && !isHiding && !modalOpen && !isGameOver && !isCleared) {
    yaw -= e.movementX * 0.0022;
  }
});

document.querySelectorAll('.dpad-btn').forEach(btn => {
  const code = btn.dataset.key;
  btn.addEventListener('touchstart', (e) => { e.preventDefault(); keys[code] = true; });
  btn.addEventListener('touchend',   (e) => { e.preventDefault(); keys[code] = false; });
  btn.addEventListener('touchcancel',(e) => { e.preventDefault(); keys[code] = false; });
});

const sprintBtn = document.getElementById('btn-sprint');
sprintBtn.addEventListener('touchstart', (e) => { e.preventDefault(); keys['ShiftLeft'] = true; });
sprintBtn.addEventListener('touchend',   (e) => { e.preventDefault(); keys['ShiftLeft'] = false; });

document.getElementById('btn-light').addEventListener('touchstart', (e) => {
  e.preventDefault();
  flashlightOn = !flashlightOn;
  flashlight.intensity = flashlightOn ? 3.2 : 0;
});

document.getElementById('btn-interact').addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (modalOpen) closeModals();
  else handleInteract();
});

let lastTouchX = null;
document.addEventListener('touchstart', (e) => {
  if (!isMobileMode || !started || isHiding || modalOpen || isGameOver || isCleared) return;
  if (e.target.tagName === 'BUTTON') return;
  lastTouchX = e.touches[0].clientX;
});
document.addEventListener('touchmove', (e) => {
  if (!isMobileMode || lastTouchX === null || !started || isHiding || modalOpen) return;
  const x = e.touches[0].clientX;
  yaw -= (x - lastTouchX) * 0.005;
  lastTouchX = x;
});
document.addEventListener('touchend', () => { lastTouchX = null; });

document.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (!started || isGameOver || isCleared) return;
  if (e.code === 'KeyF' && !modalOpen) {
    flashlightOn = !flashlightOn;
    flashlight.intensity = flashlightOn ? 3.2 : 0;
  }
  if (e.code === 'KeyE') {
    if (modalOpen) closeModals();
    else handleInteract();
  }
});
document.addEventListener('keyup', (e) => keys[e.code] = false);

function closeModals() {
  modalOpen = false;
  document.getElementById('memo-modal').style.display = 'none';
  if (!isMobileMode) document.body.requestPointerLock();
}
document.getElementById('close-memo').addEventListener('click', closeModals);

function handleInteract() {
  if (isHiding) {
    isHiding = false; seenEnteringLocker = false;
    document.getElementById('locker-overlay').style.display = 'none';
    return;
  }
  if (stairsUp && stairsUp.position.distanceTo(camera.position) < 3.0) { loadFloor(currentFloor + 1, { x: 1, z: 9 }); return; }
  if (stairsDown && stairsDown.position.distanceTo(camera.position) < 3.0) { loadFloor(currentFloor - 1, { x: 1, z: 1 }); return; }

  const prog = floorProgress[currentFloor];
  if (termObj && !prog.pwOpen && termObj.group.position.distanceTo(camera.position) < 3.2) {
    if (!isMobileMode) document.exitPointerLock();
    const ans = prompt(prog.passwordHint || '4桁のコードを入力');
    if (ans === prog.password) {
      prog.pwOpen = true;
      prog.gateOpen = true;
      gates.forEach(g => g.open = true);
      termObj.screen.material.map = createSymbolTex('OK!', '#1e6b36', '#fff');
      alert('ロック解除！ゲートが開いた！');
      if (currentFloor === 4 && floorProgress[4].hasKey) startFinalEscape();
    } else if (ans !== null) {
      alert('コードが違う…メモをよく読んでみよう。');
    }
    return;
  }

  for (const sw of switches) {
    if (!prog.sw[sw.sIdx] && sw.group.position.distanceTo(camera.position) < 3.2) {
      prog.sw[sw.sIdx] = true;
      sw.btn.material.color.setHex(0x33ff66);
      sw.btn.material.emissive.setHex(0x11aa33);
      sw.plate.material.map = createSymbolTex(sw.symbol, '#2a6b38', '#fff');
      if (prog.sw.every(Boolean)) {
        prog.gateOpen = true;
        gates.forEach(g => g.open = true);
        alert('すべてのスイッチが押された！ゲートが開いた！');
      }
      return;
    }
  }
  if (keyObj && !floorProgress[4].hasKey && keyObj.position.distanceTo(camera.position) < 3.0) {
    floorProgress[4].hasKey = true; floorGroup.remove(keyObj); keyObj = null;
    if (floorProgress[4].pwOpen) startFinalEscape();
    else document.getElementById('objective').textContent = '目標：鍵を手に入れた！端末コードを入力しろ！';
    return;
  }
  if (memoObj && memoObj.position.distanceTo(camera.position) < 3.2) {
    modalOpen = true;
    if (!isMobileMode) document.exitPointerLock();
    document.getElementById('memo-modal').style.display = 'flex';
    return;
  }
  if (doorObj && doorObj.position.distanceTo(camera.position) < 3.8) {
    if (floorProgress[4].hasKey && floorProgress[4].pwOpen) {
      isCleared = true; stopChaseBGM();
      document.getElementById('mobile-controls').style.display = 'none';
      if (!isMobileMode) document.exitPointerLock();
      document.getElementById('gameclear').style.display = 'flex';
    } else {
      alert('脱出には「黄金の鍵」と「端末コード解除」の両方が必要だ！');
    }
    return;
  }
  const nearLocker = lockers.find(l => l.position.distanceTo(camera.position) < 3.2);
  if (nearLocker) {
    if (isFinalEscape) { alert('非常警報中はロッカーがロックされていて開かない！走れ！'); return; }
    isHiding = true;
    document.getElementById('locker-overlay').style.display = 'flex';
    const dist = Math.hypot(oniGroup.position.x - camera.position.x, oniGroup.position.z - camera.position.z);
    if (isChasing && (dist < 10 || canOniSeePlayer())) seenEnteringLocker = true;
    else { seenEnteringLocker = false; isChasing = false; stopChaseBGM(); }
  }
}

function checkWallCollision(pos) {
  const playerBox = new THREE.Box3().setFromCenterAndSize(pos, new THREE.Vector3(0.65, 1.8, 0.65));
  if (walls.some(w => w.intersectsBox(playerBox))) return true;
  if (gates.some(g => !g.open && g.box.intersectsBox(playerBox))) return true;
  return false;
}

function animate() {
  requestAnimationFrame(animate);
  if (!started || isGameOver || isCleared) {
    renderer.render(scene, camera);
    return;
  }

  if (isJumpscaring) {
    scareTime++;
    const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const shake = Math.max(0, 1 - scareTime / 70) * 0.14;
    camera.rotation.y = yaw + (Math.random() - 0.5) * shake;
    camera.rotation.x = (Math.random() - 0.5) * shake;

    if (scareTime < 35) {
      const dist = 1.85 - (scareTime / 35) * 0.7;
      oniGroup.position.set(camera.position.x + forward.x * dist, -0.85, camera.position.z + forward.z * dist);
      mouth.scale.set(1.1, 1 + (scareTime / 35) * 2.5, 1.3);
    } else if (scareTime < 65) {
      const t = (scareTime - 35) / 30;
      const dist = 1.15 - t * 1.1;
      oniGroup.position.set(camera.position.x + forward.x * dist, -0.85 - t * 0.15, camera.position.z + forward.z * dist);
      mouth.scale.set(1.3, 3.5 + t * 5.5, 1.8);
      scene.background.setRGB(0.2 * (1 - t), 0, 0);
      scene.fog.color.setRGB(0.2 * (1 - t), 0, 0);
    } else {
      isJumpscaring = false; isGameOver = true;
      scene.background = new THREE.Color(0x020000);
      scene.fog.color = new THREE.Color(0x020000);
      document.getElementById('gameover').style.display = 'flex';
      document.querySelector('#gameover h1').textContent = scareMsg;
    }
    renderer.render(scene, camera);
    return;
  }

  gates.forEach(g => { if (g.open && g.mesh.position.y < 3.8) g.mesh.position.y += 0.08; });
  if (keyObj) keyObj.rotation.y += 0.04;
  camera.rotation.y = yaw;
  camera.rotation.x = 0;

  if (!isHiding && !modalOpen) {
    const speed = keys['ShiftLeft'] ? 0.165 : 0.105;
    const dir = new THREE.Vector3();
    const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    if (keys['KeyW']) dir.add(forward);
    if (keys['KeyS']) dir.sub(forward);
    if (keys['KeyD']) dir.add(right);
    if (keys['KeyA']) dir.sub(right);
    if (dir.length() > 0) {
      dir.normalize().multiplyScalar(speed);
      const nextX = camera.position.clone().add(new THREE.Vector3(dir.x, 0, 0));
      if (!checkWallCollision(nextX)) camera.position.x = nextX.x;
      const nextZ = camera.position.clone().add(new THREE.Vector3(0, 0, dir.z));
      if (!checkWallCollision(nextZ)) camera.position.z = nextZ.z;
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

  const distToPlayer = Math.hypot(oniGroup.position.x - camera.position.x, oniGroup.position.z - camera.position.z);
  const statusEl = document.getElementById('status');

  if (flashlightOn && distToPlayer < 12 && Math.random() < 0.04) flashlight.intensity = 1.0 + Math.random() * 1.5;
  else if (flashlightOn) flashlight.intensity = 3.2;

  if (!isHiding && (isChasing || distToPlayer < 8)) {
    const tremor = isChasing ? 0.015 : 0.005;
    camera.rotation.x = Math.sin(Date.now() * 0.02) * tremor;
  }

  if (!modalOpen) {
    if (isHiding && seenEnteringLocker) {
      const next = getNextStepBFS(oniGroup.position.x, oniGroup.position.z, camera.position.x, camera.position.z);
      if (next) {
        const move = new THREE.Vector3(next.x - oniGroup.position.x, 0, next.z - oniGroup.position.z);
        if (move.length() > 0.05) { move.normalize(); oniGroup.lookAt(next.x, 0, next.z); oniGroup.position.addScaledVector(move, 0.052); }
      }
      statusEl.style.color = '#ff2222'; statusEl.textContent = '…隠れるところを見られた！！';
      if (distToPlayer < 2.3) triggerJumpScare('見つけた…');
      renderer.render(scene, camera); return;
    }

    const canSee = !isHiding && canOniSeePlayer();
    if (canSee) {
      if (!isChasing) { playSpotSound(); startChaseBGM(); }
      isChasing = true; loseSightTimer = 180;
    } else if (isChasing && !isFinalEscape) {
      loseSightTimer--;
      if (loseSightTimer <= 0 || isHiding) { isChasing = false; stopChaseBGM(); }
    }

    walkAnim += isChasing ? 0.28 : 0.12;
    armL.rotation.x = Math.sin(walkAnim) * 0.6 - 0.15;
    armR.rotation.x = -Math.sin(walkAnim) * 0.6 - 0.15;
    legL.rotation.x = -Math.sin(walkAnim) * 0.5;
    legR.rotation.x = Math.sin(walkAnim) * 0.5;

    const curSpeed = isFinalEscape ? 0.072 : (floorsData[currentFloor].oniSpeed || 0.048);
    if (isFinalEscape) {
      isChasing = true;
      const pulse = 0.14 + Math.sin(Date.now() * 0.012) * 0.08;
      scene.background.setRGB(pulse, 0.01, 0.01);
      scene.fog.color.setRGB(pulse, 0.01, 0.01);
    }

    if (isChasing) {
      const next = getNextStepBFS(oniGroup.position.x, oniGroup.position.z, camera.position.x, camera.position.z);
      if (next) {
        const move = new THREE.Vector3(next.x - oniGroup.position.x, 0, next.z - oniGroup.position.z);
        if (move.length() > 0.05) { move.normalize(); oniGroup.lookAt(next.x, 0, next.z); oniGroup.position.addScaledVector(move, curSpeed); }
      }
      statusEl.style.color = '#ff4444';
      statusEl.textContent = isFinalEscape ? '！ 暴走中！非常口へ全力で逃げろ！' : '！ 見つかった！逃げろ！';
    } else {
      if (!patrolTarget) {
        const map = floorsData[currentFloor].map;
        const walkable = [];
        for (let z = 0; z < map.length; z++) {
          for (let x = 0; x < map[z].length; x++) {
            if (isCellWalkable(x, z)) walkable.push({ x, z });
          }
        }
        if (walkable.length > 0) {
          patrolTarget = walkable[Math.floor(Math.random() * walkable.length)];
        }
      }

      if (patrolTarget) {
        const tx = patrolTarget.x * tileSize;
        const tz = patrolTarget.z * tileSize;
        const d = Math.hypot(tx - oniGroup.position.x, tz - oniGroup.position.z);
        if (d < 1.2) {
          patrolTarget = null;
        } else {
          const next = getNextStepBFS(oniGroup.position.x, oniGroup.position.z, tx, tz);
          if (next) {
            const move = new THREE.Vector3(next.x - oniGroup.position.x, 0, next.z - oniGroup.position.z);
            if (move.length() > 0.05) {
              move.normalize();
              oniGroup.lookAt(next.x, 0, next.z);
              oniGroup.position.addScaledVector(move, 0.032);
            }
          } else {
            patrolTarget = null;
          }
        }
      }

      if (isHiding) { statusEl.style.color = '#aaccff'; statusEl.textContent = '息をひそめている…'; }
      else if (distToPlayer < 9) { statusEl.style.color = '#ffaa44'; statusEl.textContent = '近くで足音がする…'; }
      else { statusEl.textContent = ''; }
    }

    if (!isHiding && distToPlayer < 1.9) triggerJumpScare('捕まった…');
  }

  renderer.render(scene, camera);
}

animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
