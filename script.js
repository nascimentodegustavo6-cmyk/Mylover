import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// =====================================================================
// PERSONALIZE AQUI
// =====================================================================
const FRASES = [
  "EU TE AMO",
  "MINHA COELHINHA",
  "VOCÊ É TUDO PRA MIM",
  "FELIZ ANIVERSÁRIO!",
  "AMOR DA MINHA VIDA",
  "EU TE DOU O MUNDO.",
  "PARA SEMPRE",
  "MEU UNIVERSO"
];

const MEMORIAS = [
  {
    titulo: "Amor da minha Vida",
    texto: "Eu admiro cada detalhe seu, voce e tudo para mim.",
    emoji: "❤️‍🩹",
    imagem: ""
  },
  {
    titulo: "Para ti",
    texto: "Você faz o meu coração bater de uma forma única. Em cada lembrança e em cada batida, está você.",
    emoji: "🌹",
    imagem: ""
  },
  {
    titulo: "Para Sempre",
    texto: "Não importa quantas vidas eu tenha para viver, em todas elas eu escolheria você. Para sempre.",
    emoji: "✨",
    imagem: ""
  },
  {
    titulo: "Meu Universo",
    texto: "Entre bilhões de estrelas no céu, a minha favorita sempre vai ser VOCE.",
    emoji: "💫",
    imagem: ""
  }
];

// =====================================================================
// CENA, CÂMERA, RENDERER E PÓS-PROCESSAMENTO
// =====================================================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x050008, 0.013);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 320);
camera.position.set(0, 12, 48);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
container.appendChild(renderer.domElement);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.72, // intensidade
  0.55, // raio
  0.22  // threshold
);
composer.addPass(bloomPass);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 12;
controls.maxDistance = 60;
controls.target.set(0, 2, 0);

// =====================================================================
// TRILHA SONORA AMBIENTE (WEB AUDIO API + ANALYSER)
// =====================================================================
let audioCtx = null;
let analyser = null;
let audioData = null;
let masterGain = null;
let arpTimer = null;
let isPlayingAudio = false;

const audioToggleBtn = document.getElementById('audio-toggle');

function initAmbientAudio() {
  if (audioCtx) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  audioCtx = new AudioContextClass();

  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.0001;

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1400;

  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 128;
  audioData = new Uint8Array(analyser.frequencyBinCount);

  masterGain.connect(filter);
  filter.connect(analyser);
  analyser.connect(audioCtx.destination);

  // Pad suave (acorde Fmaj7 / Em7 / Dm9 / Cmaj7)
  const padFreqs = [130.81, 196.0, 246.94, 329.63];
  padFreqs.forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = i % 2 === 0 ? 'sine' : 'triangle';
    osc.frequency.value = freq;
    g.gain.value = 0.045;
    osc.connect(g);
    g.connect(masterGain);
    osc.start();
  });

  // Arpeggio espacial leve
  const notes = [261.63, 329.63, 392.0, 493.88, 587.33, 493.88, 392.0, 329.63];
  let step = 0;

  arpTimer = setInterval(() => {
    if (!isPlayingAudio || !audioCtx || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const env = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(notes[step % notes.length], now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.08, now + 0.08);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);

    osc.connect(env);
    env.connect(masterGain);
    osc.start(now);
    osc.stop(now + 1.15);
    step++;
  }, 460);
}

async function setAudioPlaying(play) {
  initAmbientAudio();
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }
  const now = audioCtx.currentTime;
  masterGain.gain.cancelScheduledValues(now);
  masterGain.gain.setTargetAtTime(play ? 0.35 : 0.0001, now, 0.25);
  isPlayingAudio = play;
  audioToggleBtn.classList.toggle('playing', play);
  audioToggleBtn.textContent = play ? '♫' : '♪';
}

audioToggleBtn.addEventListener('click', () => {
  setAudioPlaying(!isPlayingAudio);
});

// =====================================================================
// 1. ESTRELAS DE FUNDO
// =====================================================================
const starGeo = new THREE.BufferGeometry();
const starCount = 2600;
const starPositions = new Float32Array(starCount * 3);
const starColors = new Float32Array(starCount * 3);
const palette = [
  new THREE.Color('#ffffff'),
  new THREE.Color('#ff7eb6'),
  new THREE.Color('#ff2e88'),
  new THREE.Color('#d8b4fe')
];

for (let i = 0; i < starCount; i++) {
  const r = 35 + Math.random() * 95;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
  starPositions[i * 3 + 2] = r * Math.cos(phi);

  const c = palette[Math.floor(Math.random() * palette.length)];
  starColors[i * 3] = c.r;
  starColors[i * 3 + 1] = c.g;
  starColors[i * 3 + 2] = c.b;
}

starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
const starMat = new THREE.PointsMaterial({
  size: 0.45,
  vertexColors: true,
  transparent: true,
  opacity: 0.85,
  blending: THREE.AdditiveBlending
});
const stars = new THREE.Points(starGeo, starMat);
scene.add(stars);

// =====================================================================
// 2. EFEITO DE TÚNEL (WARP) NA ENTRADA
// =====================================================================
const warpCount = 320;
const warpLines = [];
const warpGroup = new THREE.Group();
warpGroup.visible = false;
scene.add(warpGroup);

const warpMat = new THREE.LineBasicMaterial({
  color: 0xff85c2,
  transparent: true,
  opacity: 0.0,
  blending: THREE.AdditiveBlending
});

for (let i = 0; i < warpCount; i++) {
  const angle = Math.random() * Math.PI * 2;
  const radius = 3 + Math.random() * 28;
  const x = Math.cos(angle) * radius;
  const y = Math.sin(angle) * radius;
  const z = -10 - Math.random() * 90;

  const geo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(x, y, z),
    new THREE.Vector3(x, y, z - 6)
  ]);
  const line = new THREE.Line(geo, warpMat);
  line.userData = { speed: 1.6 + Math.random() * 2.2, length: 4 + Math.random() * 10 };
  warpLines.push(line);
  warpGroup.add(line);
}

// =====================================================================
// 3. BURACO NEGRO + GALÁXIA ESPIRAL + POEIRA CÓSMICA
// =====================================================================
const galaxyGroup = new THREE.Group();
scene.add(galaxyGroup);

const blackHole = new THREE.Mesh(
  new THREE.SphereGeometry(2.2, 32, 32),
  new THREE.MeshBasicMaterial({ color: 0x000000 })
);
galaxyGroup.add(blackHole);

const ring = new THREE.Mesh(
  new THREE.TorusGeometry(2.45, 0.22, 16, 100),
  new THREE.MeshBasicMaterial({
    color: 0xff9ad5,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending
  })
);
ring.rotation.x = Math.PI / 2.1;
galaxyGroup.add(ring);

const galCount = 4600;
const galGeo = new THREE.BufferGeometry();
const galPos = new Float32Array(galCount * 3);
const galCol = new Float32Array(galCount * 3);
const innerColor = new THREE.Color('#ffd6ec');
const outerColor = new THREE.Color('#c80064');

for (let i = 0; i < galCount; i++) {
  const i3 = i * 3;
  const radius = 2.4 + Math.pow(Math.random(), 1.4) * 20;
  const spinAngle = radius * 1.15;
  const branchAngle = ((i % 4) / 4) * Math.PI * 2;
  const randomness = (Math.random() - 0.5) * 0.9 * (radius * 0.18);

  galPos[i3] = Math.cos(branchAngle + spinAngle) * radius + randomness;
  galPos[i3 + 1] = (Math.random() - 0.5) * (0.4 + radius * 0.04);
  galPos[i3 + 2] = Math.sin(branchAngle + spinAngle) * radius + randomness;

  const mixedColor = innerColor.clone().lerp(outerColor, radius / 22);
  galCol[i3] = mixedColor.r;
  galCol[i3 + 1] = mixedColor.g;
  galCol[i3 + 2] = mixedColor.b;
}

galGeo.setAttribute('position', new THREE.BufferAttribute(galPos, 3));
galGeo.setAttribute('color', new THREE.BufferAttribute(galCol, 3));
const galaxyPoints = new THREE.Points(
  galGeo,
  new THREE.PointsMaterial({
    size: 0.25,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  })
);
galaxyGroup.add(galaxyPoints);

// Poeira cósmica sutil ao redor do plano
const dustCount = 1800;
const dustGeo = new THREE.BufferGeometry();
const dustPos = new Float32Array(dustCount * 3);
for (let i = 0; i < dustCount; i++) {
  const r = 6 + Math.random() * 34;
  const a = Math.random() * Math.PI * 2;
  dustPos[i * 3] = Math.cos(a) * r;
  dustPos[i * 3 + 1] = (Math.random() - 0.5) * 14;
  dustPos[i * 3 + 2] = Math.sin(a) * r;
}
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dustPoints = new THREE.Points(
  dustGeo,
  new THREE.PointsMaterial({
    color: 0xffb3d9,
    size: 0.14,
    transparent: true,
    opacity: 0.35,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  })
);
scene.add(dustPoints);

// =====================================================================
// 4. COMETAS CRUZANDO O ESPAÇO
// =====================================================================
const comets = [];
const cometGroup = new THREE.Group();
scene.add(cometGroup);

function createComet() {
  const tailLen = 14;
  const positions = new Float32Array(2 * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.LineBasicMaterial({
    color: 0xffe4f2,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending
  });
  const line = new THREE.Line(geo, mat);
  cometGroup.add(line);

  const comet = {
    line,
    tailLen,
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    life: 0,
    maxLife: 1
  };
  resetComet(comet);
  return comet;
}

function resetComet(comet) {
  const side = Math.random() > 0.5 ? 1 : -1;
  comet.pos.set(
    side * (35 + Math.random() * 25),
    12 + Math.random() * 22,
    -20 - Math.random() * 45
  );
  comet.vel.set(
    -side * (0.45 + Math.random() * 0.35),
    -(0.18 + Math.random() * 0.2),
    0.25 + Math.random() * 0.35
  );
  comet.life = 0;
  comet.maxLife = 160 + Math.random() * 140;
}

for (let i = 0; i < 4; i++) {
  const c = createComet();
  c.life = Math.random() * c.maxLife;
  comets.push(c);
}

// =====================================================================
// 5. CORAÇÃO 3D DE PARTÍCULAS
// =====================================================================
const heartGroup = new THREE.Group();
heartGroup.position.set(0, 6.2, 0);
scene.add(heartGroup);

const heartCount = 3200;
const heartGeo = new THREE.BufferGeometry();
const heartPos = new Float32Array(heartCount * 3);
const heartCol = new Float32Array(heartCount * 3);

for (let i = 0; i < heartCount; i++) {
  const t = Math.random() * Math.PI * 2;
  const x = 16 * Math.pow(Math.sin(t), 3);
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  const scale = 0.27 + (Math.random() - 0.5) * 0.05;
  const depth = (Math.random() - 0.5) * 1.4;

  heartPos[i * 3] = x * scale;
  heartPos[i * 3 + 1] = y * scale;
  heartPos[i * 3 + 2] = depth;

  const c = new THREE.Color().setHSL(0.92 + Math.random() * 0.06, 1, 0.58 + Math.random() * 0.25);
  heartCol[i * 3] = c.r;
  heartCol[i * 3 + 1] = c.g;
  heartCol[i * 3 + 2] = c.b;
}

heartGeo.setAttribute('position', new THREE.BufferAttribute(heartPos, 3));
heartGeo.setAttribute('color', new THREE.BufferAttribute(heartCol, 3));
const heartPoints = new THREE.Points(
  heartGeo,
  new THREE.PointsMaterial({
    size: 0.24,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  })
);
heartGroup.add(heartPoints);

// =====================================================================
// 6. FRASES E CARDS EM ÓRBITA
// =====================================================================
function createTextSprite(text) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = 512;
  canvas.height = 96;
  ctx.font = 'bold 40px Poppins, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#ff2e88';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffe6f2';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false
    })
  );
  sprite.scale.set(7.5, 1.4, 1);
  return sprite;
}

const textSprites = FRASES.map((frase, idx) => {
  const sprite = createTextSprite(frase);
  sprite.userData = {
    angle: (idx / FRASES.length) * Math.PI * 2,
    radius: 12 + (idx % 2) * 3.5,
    speed: 0.0022,
    yOffset: idx % 2 === 0 ? 1.2 : 2.8
  };
  scene.add(sprite);
  return sprite;
});

function createCardSprite(memoria) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = 220;
  canvas.height = 220;

  ctx.fillStyle = 'rgba(40, 8, 30, 0.85)';
  ctx.strokeStyle = '#ff69b4';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(14, 14, 192, 192, 28);
  ctx.fill();
  ctx.stroke();

  ctx.font = '96px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(memoria.emoji, 110, 114);

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true })
  );
  sprite.scale.set(2.6, 2.6, 1);
  return sprite;
}

const cardSprites = MEMORIAS.map((mem, idx) => {
  const card = createCardSprite(mem);
  card.userData = {
    memoria: mem,
    angle: (idx / MEMORIAS.length) * Math.PI * 2 + 0.4,
    radius: 9.5 + (idx % 2) * 2.2,
    speed: 0.0028,
    yBase: 2.2 + (idx % 2) * 1.4
  };
  scene.add(card);
  return card;
});

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

window.addEventListener('click', (e) => {
  if (!entered || modal.classList.contains('open') || e.target === audioToggleBtn) return;
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(cardSprites);
  if (hits.length > 0) openModal(hits[0].object.userData.memoria);
});

// =====================================================================
// INTERFACE: TELA INICIAL E MODAL
// =====================================================================
const introScreen = document.getElementById('intro-screen');
const enterBtn = document.getElementById('enter-btn');
const hint = document.getElementById('hint');
const modal = document.getElementById('memory-modal');
const closeModalBtn = document.getElementById('close-modal');
const modalMedia = document.getElementById('modal-media');
const modalTitle = document.getElementById('modal-title');
const modalText = document.getElementById('modal-text');

let entered = false;
let warpTimer = 0;

enterBtn.addEventListener('click', async () => {
  entered = true;
  warpTimer = 1.15; // segundos de túnel warp
  warpGroup.visible = true;
  introScreen.classList.add('hidden');
  setAudioPlaying(true);

  setTimeout(() => {
    hint.classList.add('visible');
    audioToggleBtn.classList.add('visible');
  }, 1100);
});

function openModal(mem) {
  modalTitle.textContent = mem.titulo;
  modalText.textContent = mem.texto;
  if (mem.imagem) {
    modalMedia.innerHTML = `<img src="${mem.imagem}" alt="${mem.titulo}" style="width:100%;height:100%;object-fit:cover;border-radius:14px;">`;
  } else {
    modalMedia.textContent = mem.emoji;
  }
  modal.classList.add('open');
}

closeModalBtn.addEventListener('click', () => modal.classList.remove('open'));
modal.addEventListener('click', (e) => {
  if (e.target === modal) modal.classList.remove('open');
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  bloomPass.setSize(window.innerWidth, window.innerHeight);
});

// =====================================================================
// LOOP DE ANIMAÇÃO
// =====================================================================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  // Energia do áudio para pulso reativo
  let audioEnergy = 0;
  if (analyser && audioData && isPlayingAudio) {
    analyser.getByteFrequencyData(audioData);
    let sum = 0;
    for (let i = 0; i < 16; i++) sum += audioData[i];
    audioEnergy = sum / (16 * 255);
  }

  // Túnel warp na entrada
  if (warpTimer > 0) {
    warpTimer -= delta;
    const progress = Math.max(0, warpTimer / 1.15);
    warpMat.opacity = Math.sin(progress * Math.PI) * 0.75;

    warpLines.forEach((line) => {
      const attr = line.geometry.getAttribute('position');
      const z0 = attr.getZ(0) + line.userData.speed * 2.2;
      const len = line.userData.length * (0.6 + progress * 1.4);
      if (z0 > 35) {
        attr.setZ(0, -90 - Math.random() * 30);
      } else {
        attr.setZ(0, z0);
      }
      attr.setZ(1, attr.getZ(0) - len);
      attr.needsUpdate = true;
    });

    if (warpTimer <= 0) warpGroup.visible = false;
  }

  // Zoom suave até a órbita
  if (entered) {
    camera.position.z += (24 - camera.position.z) * 0.032;
    camera.position.y += (8.5 - camera.position.y) * 0.032;
  }

  // Rotação da galáxia e poeira
  galaxyPoints.rotation.y += 0.0025;
  dustPoints.rotation.y -= 0.0007;
  stars.rotation.y += 0.0003;
  ring.scale.setScalar(1 + audioEnergy * 0.16);

  // Cometas
  comets.forEach((c) => {
    c.life++;
    c.pos.add(c.vel);
    const attr = c.line.geometry.getAttribute('position');
    attr.setXYZ(0, c.pos.x, c.pos.y, c.pos.z);
    attr.setXYZ(
      1,
      c.pos.x - c.vel.x * c.tailLen,
      c.pos.y - c.vel.y * c.tailLen,
      c.pos.z - c.vel.z * c.tailLen
    );
    attr.needsUpdate = true;

    const fade = Math.sin((c.life / c.maxLife) * Math.PI);
    c.line.material.opacity = Math.max(0, fade * 0.85);
    if (c.life >= c.maxLife) resetComet(c);
  });

  // Coração pulsando com tempo + áudio
  const pulse = 1 + Math.sin(elapsed * 2.5) * 0.05 + audioEnergy * 0.14;
  heartGroup.scale.set(pulse, pulse, pulse);
  heartGroup.rotation.y = Math.sin(elapsed * 0.6) * 0.35;

  // Órbitas
  textSprites.forEach((s) => {
    s.userData.angle += s.userData.speed;
    s.position.x = Math.cos(s.userData.angle) * s.userData.radius;
    s.position.z = Math.sin(s.userData.angle) * s.userData.radius;
    s.position.y = s.userData.yOffset + Math.sin(elapsed + s.userData.angle) * 0.35;
  });

  cardSprites.forEach((c) => {
    c.userData.angle += c.userData.speed;
    c.position.x = Math.cos(c.userData.angle) * c.userData.radius;
    c.position.z = Math.sin(c.userData.angle) * c.userData.radius;
    c.position.y = c.userData.yBase + Math.sin(elapsed * 1.4 + c.userData.angle) * 0.4;
  });

  controls.update();
  composer.render();
}

animate();
