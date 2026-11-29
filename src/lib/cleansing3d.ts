import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface CleansingStageMeta {
  stage: number;
  title: string;
  thDesc: string;
  badge: string;
}

export const CLEANSING_STAGES: CleansingStageMeta[] = [
  {
    stage: 1,
    title: '1. Object Detection & Boundary Extraction',
    thDesc: 'ตรวจจับขอบเขตเอกสารที่เอียงและมีคราบเปื้อนด้วยกรอบเลเซอร์ 4 มุม',
    badge: 'Boundary Lock',
  },
  {
    stage: 2,
    title: '2. Auto-Deskew & Rotation (4.2°)',
    thDesc: 'หมุนปรับระนาบเอกสาร 3 มิติจากมุมเอียงให้ตั้งตรงตามแนวแกนอ้างอิง',
    badge: 'Deskew 0.0°',
  },
  {
    stage: 3,
    title: '3. Adaptive Denoising',
    thDesc: 'สแกนกวาดลบคราบเปื้อน จุดรบกวน และรอยพับกระดาษออกจากพื้นผิว',
    badge: 'Noise Removed',
  },
  {
    stage: 4,
    title: '4. Dynamic Contrast & Shadow Equalization',
    thDesc: 'ปรับสมดุลแสงและเพิ่มความคมชัดของตัวอักษรภาษาไทยและตัวเลข',
    badge: 'Contrast Boost',
  },
  {
    stage: 5,
    title: '5. Automated PII Masking',
    thDesc: 'วางแถบคาดดำอัตโนมัติทับข้อมูลส่วนบุคคล เลขบัญชี และเลขโฉนดที่ดิน',
    badge: 'PII Protected',
  },
  {
    stage: 6,
    title: '6. Layer Separation (3-Layer Stack)',
    thDesc: 'แยกชั้นข้อมูล 3 มิติ: กระดาษพื้นหลัง / ตราครุฑและลายน้ำ / ข้อความ OCR',
    badge: '3 Layers Split',
  },
];

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createDocumentTexture(mode: 'noisy' | 'denoised' | 'enhanced'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  // Base paper color
  if (mode === 'noisy') {
    ctx.fillStyle = '#e7e1d5';
  } else if (mode === 'denoised') {
    ctx.fillStyle = '#f5f4ef';
  } else {
    ctx.fillStyle = '#ffffff';
  }
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle uneven shadow & fold crease in noisy mode
  if (mode === 'noisy') {
    const shadowGrad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    shadowGrad.addColorStop(0, 'rgba(100, 90, 75, 0.24)');
    shadowGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0.0)');
    shadowGrad.addColorStop(1, 'rgba(90, 80, 70, 0.30)');
    ctx.fillStyle = shadowGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Fold crease line
    ctx.strokeStyle = 'rgba(110, 98, 82, 0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 345);
    ctx.lineTo(canvas.width, 330);
    ctx.stroke();

    // Coffee / dust spots
    ctx.fillStyle = 'rgba(120, 92, 60, 0.18)';
    ctx.beginPath();
    ctx.arc(385, 165, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(115, 510, 28, 0, Math.PI * 2);
    ctx.fill();

    // Noise speckles
    ctx.fillStyle = 'rgba(70, 65, 60, 0.22)';
    for (let i = 0; i < 160; i++) {
      const x = ((i * 73) % 490) + 11;
      const y = ((i * 137) % 650) + 15;
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Document border & header lines
  ctx.strokeStyle = mode === 'enhanced' ? '#cbd5e1' : '#94a3b8';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

  // Title block
  const inkMain = mode === 'noisy' ? '#475569' : mode === 'denoised' ? '#1e293b' : '#020617';
  const inkSub = mode === 'noisy' ? '#64748b' : '#334155';

  ctx.fillStyle = inkMain;
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('คำสั่งสำนักงาน ปปง. ที่ ย. 842/2567', canvas.width / 2, 118);

  ctx.fillStyle = inkSub;
  ctx.font = '14px sans-serif';
  ctx.fillText('คดีดำเลขที่ AML-2567-0089 (เครือข่ายฟอกเงิน 3 กลุ่ม)', canvas.width / 2, 146);

  // Horizontal divider
  ctx.strokeStyle = mode === 'enhanced' ? '#10b981' : '#94a3b8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(48, 166);
  ctx.lineTo(canvas.width - 48, 166);
  ctx.stroke();

  // Simulated text paragraphs & key highlight zones (aligned with 3D PII bars)
  ctx.textAlign = 'left';
  const lines = [
    { y: 204, w: 390, label: 'ผู้ต้องสงสัยหลัก: ผู้ต้องหานิรนาม A (นามสมมุติ)', pii: true },
    { y: 234, w: 410, label: 'ร่วมกับ น.ส. นิรนาม B และ นายนิรนาม C (เครือญาติ)', pii: false },
    { y: 274, w: 360, label: 'บัญชีม้า KBANK: 123-4-56789-0 (45,000,000 บาท)', pii: true },
    { y: 304, w: 395, label: 'บัญชีม้า SCB: 408-2-91044-1 โอนเข้า บ.สยามโกลด์ฯ', pii: false },
    { y: 344, w: 370, label: 'นายหน้าทรัพย์สิน: นายนิรนาม H (ซื้อรถหรูและที่ดิน)', pii: false },
    { y: 384, w: 350, label: 'รถยนต์หรู Porsche 911 ทะเบียน ขก 9999 กทม', pii: false },
    { y: 414, w: 380, label: 'โฉนดที่ดินเลขที่ 54321 อ.เมือง จ.เชียงใหม่ (25 ลบ.)', pii: true },
    { y: 454, w: 400, label: 'สินทรัพย์ดิจิทัล Cold Wallet (USDT/BTC 15 ลบ.)', pii: false },
  ];

  lines.forEach((line) => {
    ctx.fillStyle = inkMain;
    ctx.font = mode === 'enhanced' ? 'bold 13px sans-serif' : '13px sans-serif';
    ctx.fillText(line.label, 52, line.y);

    // Subtle secondary line bar below text for visual density
    ctx.fillStyle = mode === 'noisy' ? 'rgba(100,116,139,0.28)' : 'rgba(148,163,184,0.35)';
    ctx.fillRect(52, line.y + 8, line.w * 0.72, 4);
  });

  // Bottom signature block
  ctx.fillStyle = inkSub;
  ctx.font = '12px sans-serif';
  ctx.fillText('ลงนามอิเล็กทรอนิกส์ (e-Sign): ผู้อำนวยการกองกฎหมาย (นามสมมุติ)', 52, 575);
  ctx.fillStyle = mode === 'enhanced' ? '#059669' : '#64748b';
  ctx.fillRect(52, 592, 180, 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createWatermarkLayerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Subtle translucent plate border
  ctx.fillStyle = 'rgba(254, 243, 199, 0.18)';
  ctx.fillRect(14, 14, canvas.width - 28, canvas.height - 28);
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.65)';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, canvas.width - 28, canvas.height - 28);

  // Official emblem badge at top center (Garuda-inspired geometric crest)
  ctx.save();
  ctx.translate(canvas.width / 2, 66);
  ctx.fillStyle = 'rgba(185, 28, 28, 0.88)';
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.95)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ปปง.', 0, 1);
  ctx.restore();

  // Diagonal watermark stamp
  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(-Math.PI / 6);
  ctx.strokeStyle = 'rgba(220, 38, 38, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(-145, -36, 290, 72);
  ctx.fillStyle = 'rgba(220, 38, 38, 0.38)';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ลับ · สำนักงาน ปปง.', 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createOcrVectorLayerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(236, 253, 245, 0.25)';
  ctx.fillRect(10, 10, canvas.width - 20, canvas.height - 20);
  ctx.strokeStyle = 'rgba(5, 150, 105, 0.78)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  // Bounding boxes representing extracted structured OCR nodes
  const boxes = [
    { x: 42, y: 184, w: 420, h: 28, tag: 'NODE: Suspect A' },
    { x: 42, y: 254, w: 420, h: 28, tag: 'PII: 123-4-56789-0' },
    { x: 42, y: 286, w: 420, h: 28, tag: 'ENTITY: SiamGold Co.' },
    { x: 42, y: 364, w: 420, h: 28, tag: 'ASSET: Porsche 911' },
    { x: 42, y: 396, w: 420, h: 28, tag: 'PII: Deed 54321' },
    { x: 42, y: 434, w: 420, h: 28, tag: 'CRYPTO: Cold Wallet' },
  ];

  boxes.forEach((b) => {
    ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(b.x, b.y, b.w, b.h);

    ctx.fillStyle = '#047857';
    ctx.fillRect(b.x + b.w - 122, b.y - 12, 122, 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(b.tag, b.x + b.w - 61, b.y - 2);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createScannerBedGridTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(16, 185, 129, 0.24)';
  ctx.lineWidth = 1.5;
  for (let i = 32; i < 512; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Calibration crosshairs
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 32, 416, 448);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.42)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.16)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Cleansing3DPipeline {
  private container: HTMLElement;
  private isSoftwareGl: boolean;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private pmremEnv: THREE.Texture | null = null;

  // Meshes & Groups
  private docRig!: THREE.Group;
  private paperMesh!: THREE.Mesh;
  private paperMat!: THREE.MeshStandardMaterial;
  private watermarkMesh!: THREE.Mesh;
  private ocrVectorMesh!: THREE.Mesh;
  private piiBarsGroup!: THREE.Group;
  private bracketsGroup!: THREE.Group;
  private scannerGantry!: THREE.Group;
  private scannerBeamMat!: THREE.MeshBasicMaterial;
  private bedGridMat!: THREE.MeshStandardMaterial;

  // Procedural textures
  private texNoisy!: THREE.CanvasTexture;
  private texDenoised!: THREE.CanvasTexture;
  private texEnhanced!: THREE.CanvasTexture;
  private texWatermark!: THREE.CanvasTexture;
  private texOcrVector!: THREE.CanvasTexture;
  private texBedGrid!: THREE.CanvasTexture;
  private texShadow!: THREE.CanvasTexture;

  // State & animation
  private currentStage = 1;
  private isPlaying = false;
  private sequenceTimer: number | null = null;
  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private userYaw = 0;
  private userPitch = 0;
  private targetYaw = 0;
  private targetPitch = 0;
  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private activeSettleTimer = 0;

  // Animated targets
  private targetTiltZ = 0.085;
  private targetDocY = 0.42;
  private targetWatermarkSep = 0.018;
  private targetOcrSep = 0.032;
  private targetPiiScale = 0.001;
  private targetBracketSpread = 0.16;
  private scannerSweepPhase = 0;
  private scannerActive = false;

  private onStageChange?: (stage: number) => void;
  private onSequenceComplete?: () => void;

  // Scratch vectors (zero GC in loop)
  private readonly _camTarget = new THREE.Vector3(0, 0.65, 0);

  constructor(
    container: HTMLElement,
    callbacks?: {
      onStageChange?: (stage: number) => void;
      onSequenceComplete?: () => void;
    }
  ) {
    this.container = container;
    this.onStageChange = callbacks?.onStageChange;
    this.onSequenceComplete = callbacks?.onSequenceComplete;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.initScene();
    this.bindEvents();
    this.setStage(1, true);
    this.startLoop(1.6);
  }

  private initScene(): void {
    const width = Math.max(this.container.clientWidth || 640, 300);
    const height = Math.max(this.container.clientHeight || 340, 260);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.innerHTML = '';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.cursor = 'grab';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf1f5f9);
    this.scene.fog = new THREE.Fog(0xf1f5f9, 8.5, 20);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmremEnv = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.pmremEnv;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 40);
    this.camera.position.set(0, 3.3, 4.7);
    this.camera.lookAt(this._camTarget);

    // Three-point warm/cool studio lighting
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0xcbd5e1, 0.9);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
    keyLight.position.set(3.2, 5.5, 3.8);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -3;
    keyLight.shadow.camera.right = 3;
    keyLight.shadow.camera.top = 3;
    keyLight.shadow.camera.bottom = -3;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x6ee7b7, 0.65);
    rimLight.position.set(-3.5, 2.5, -3.2);
    this.scene.add(rimLight);

    // Procedural Textures
    this.texNoisy = createDocumentTexture('noisy');
    this.texDenoised = createDocumentTexture('denoised');
    this.texEnhanced = createDocumentTexture('enhanced');
    this.texWatermark = createWatermarkLayerTexture();
    this.texOcrVector = createOcrVectorLayerTexture();
    this.texBedGrid = createScannerBedGridTexture();
    this.texShadow = createContactShadowTexture();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    [this.texNoisy, this.texDenoised, this.texEnhanced, this.texWatermark, this.texOcrVector, this.texBedGrid].forEach(
      (t) => {
        t.anisotropy = maxAniso;
      }
    );

    // Ground Lab Floor
    const floorGeo = new THREE.PlaneGeometry(26, 26);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.85,
      metalness: 0.05,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.05;
    floor.receiveShadow = !this.isSoftwareGl;
    this.scene.add(floor);

    // Composite Scanner Plinth Group (multi-part)
    const plinthGroup = new THREE.Group();
    const chassisMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.65 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.25, metalness: 0.55 });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 3.9), chassisMat);
    chassis.position.y = 0.02;
    chassis.receiveShadow = !this.isSoftwareGl;
    plinthGroup.add(chassis);

    this.bedGridMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.texBedGrid,
      roughness: 0.5,
      metalness: 0.2,
    });
    const bedDeck = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.03, 3.45), this.bedGridMat);
    bedDeck.position.y = 0.1;
    bedDeck.receiveShadow = !this.isSoftwareGl;
    plinthGroup.add(bedDeck);

    // Side metallic rails
    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 3.7), railMat);
    leftRail.position.set(-1.52, 0.12, 0);
    const rightRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 3.7), railMat);
    rightRail.position.set(1.52, 0.12, 0);
    plinthGroup.add(leftRail, rightRail);
    this.scene.add(plinthGroup);

    // Contact Shadow Disc beneath document
    const shadowDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(2.9, 3.6),
      new THREE.MeshBasicMaterial({ map: this.texShadow, transparent: true, opacity: 0.65, depthWrite: false })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.135;
    this.scene.add(shadowDisc);

    // Composite Document Assembly Group
    this.docRig = new THREE.Group();
    this.docRig.position.set(0, 0.42, 0);
    this.scene.add(this.docRig);

    // Layer 1: Paper Base Mesh
    const paperGeo = new THREE.BoxGeometry(2.15, 0.035, 2.85);
    this.paperMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.texNoisy,
      roughness: 0.78,
      metalness: 0.02,
    });
    this.paperMesh = new THREE.Mesh(paperGeo, this.paperMat);
    this.paperMesh.castShadow = !this.isSoftwareGl;
    this.docRig.add(this.paperMesh);

    // Layer 2: Garuda Emblem & Watermark Layer
    const layerGeo = new THREE.PlaneGeometry(2.15, 2.85);
    const watermarkMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.texWatermark,
      transparent: true,
      opacity: 0.92,
      roughness: 0.35,
      metalness: 0.1,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.watermarkMesh = new THREE.Mesh(layerGeo, watermarkMat);
    this.watermarkMesh.rotation.x = -Math.PI / 2;
    this.watermarkMesh.position.y = 0.022;
    this.docRig.add(this.watermarkMesh);

    // Layer 3: Extracted Vector OCR Layer
    const ocrMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.texOcrVector,
      transparent: true,
      opacity: 0.0,
      roughness: 0.25,
      metalness: 0.15,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.ocrVectorMesh = new THREE.Mesh(layerGeo, ocrMat);
    this.ocrVectorMesh.rotation.x = -Math.PI / 2;
    this.ocrVectorMesh.position.y = 0.04;
    this.docRig.add(this.ocrVectorMesh);

    // 3D PII Masking Redaction Bars (sit over sensitive rows)
    this.piiBarsGroup = new THREE.Group();
    const piiBarMat = new THREE.MeshStandardMaterial({
      color: 0x3b0764,
      emissive: 0x581c87,
      emissiveIntensity: 0.25,
      roughness: 0.2,
      metalness: 0.35,
    });
    const barPositionsZ = [-0.57, -0.28, 0.32];
    const barWidths = [1.45, 1.38, 1.28];
    barPositionsZ.forEach((zPos, i) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(barWidths[i], 0.028, 0.11), piiBarMat);
      bar.position.set(0.08, 0.036, zPos);
      this.piiBarsGroup.add(bar);
    });
    this.piiBarsGroup.scale.set(1, 0.001, 1);
    this.piiBarsGroup.visible = false;
    this.docRig.add(this.piiBarsGroup);

    // 4 Emerald Corner Detection Brackets
    this.bracketsGroup = new THREE.Group();
    const bracketMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.5,
    });
    const corners = [
      { sx: -1, sz: -1 },
      { sx: 1, sz: -1 },
      { sx: -1, sz: 1 },
      { sx: 1, sz: 1 },
    ];
    corners.forEach((c) => {
      const cornerGroup = new THREE.Group();
      const armH = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.055), bracketMat);
      armH.position.set(-c.sx * 0.14, 0, 0);
      const armV = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.035, 0.32), bracketMat);
      armV.position.set(0, 0, -c.sz * 0.14);
      cornerGroup.add(armH, armV);
      cornerGroup.userData = { sx: c.sx, sz: c.sz };
      cornerGroup.position.set(c.sx * 1.15, 0.05, c.sz * 1.5);
      this.bracketsGroup.add(cornerGroup);
    });
    this.docRig.add(this.bracketsGroup);

    // 3D Optical Scanner Gantry Bar
    this.scannerGantry = new THREE.Group();
    const gantryBar = new THREE.Mesh(
      new THREE.BoxGeometry(3.1, 0.08, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.8 })
    );
    gantryBar.position.y = 0.65;
    this.scannerBeamMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beamPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.62), this.scannerBeamMat);
    beamPlane.position.y = 0.34;
    this.scannerGantry.add(gantryBar, beamPlane);
    this.scannerGantry.position.set(0, 0.12, -1.5);
    this.scene.add(this.scannerGantry);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    const onPointerDown = (e: PointerEvent) => {
      this.isDragging = true;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      dom.style.cursor = 'grabbing';
      this.startLoop(1.4);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.targetYaw = THREE.MathUtils.clamp(this.targetYaw + dx * 0.008, -0.95, 0.95);
      this.targetPitch = THREE.MathUtils.clamp(this.targetPitch + dy * 0.006, -0.4, 0.45);
      this.activeSettleTimer = Math.max(this.activeSettleTimer, 1.2);
    };

    const onPointerUp = () => {
      this.isDragging = false;
      dom.style.cursor = 'grab';
    };

    const onResize = () => {
      if (this.disposed) return;
      const w = Math.max(this.container.clientWidth || 640, 300);
      const h = Math.max(this.container.clientHeight || 340, 260);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.startLoop(0.3);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      this.stopLoop();
    };

    const onContextRestored = () => {
      this.startLoop(0.6);
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('resize', onResize);
    dom.addEventListener('webglcontextlost', onContextLost);
    dom.addEventListener('webglcontextrestored', onContextRestored);

    this.cleanupListeners = () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      dom.removeEventListener('webglcontextlost', onContextLost);
      dom.removeEventListener('webglcontextrestored', onContextRestored);
    };
  }

  private cleanupListeners: (() => void) | null = null;

  public resize(): void {
    if (this.disposed) return;
    const w = Math.max(this.container.clientWidth || 640, 300);
    const h = Math.max(this.container.clientHeight || 340, 260);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.startLoop(0.5);
  }

  public resetView(): void {
    this.targetYaw = 0;
    this.targetPitch = 0;
    this.startLoop(1.0);
  }

  public setStage(stage: number, instant = false): void {
    this.currentStage = THREE.MathUtils.clamp(stage, 1, 6);
    this.onStageChange?.(this.currentStage);

    // Configure targets per stage
    if (this.currentStage === 1) {
      this.paperMat.map = this.texNoisy;
      this.paperMat.needsUpdate = true;
      this.targetTiltZ = 0.14;
      this.targetDocY = 0.44;
      this.targetWatermarkSep = 0.022;
      this.targetOcrSep = 0.038;
      this.targetPiiScale = 0.001;
      this.targetBracketSpread = 0.06;
      this.scannerActive = false;
      (this.ocrVectorMesh.material as THREE.MeshStandardMaterial).opacity = 0.0;
    } else if (this.currentStage === 2) {
      this.paperMat.map = this.texNoisy;
      this.paperMat.needsUpdate = true;
      this.targetTiltZ = 0.0;
      this.targetDocY = 0.36;
      this.targetWatermarkSep = 0.022;
      this.targetOcrSep = 0.038;
      this.targetPiiScale = 0.001;
      this.targetBracketSpread = 0.0;
      this.scannerActive = false;
      (this.ocrVectorMesh.material as THREE.MeshStandardMaterial).opacity = 0.0;
    } else if (this.currentStage === 3) {
      this.paperMat.map = this.texDenoised;
      this.paperMat.needsUpdate = true;
      this.targetTiltZ = 0.0;
      this.targetDocY = 0.36;
      this.targetWatermarkSep = 0.022;
      this.targetOcrSep = 0.038;
      this.targetPiiScale = 0.001;
      this.targetBracketSpread = 0.0;
      this.scannerActive = true;
      this.scannerBeamMat.color.setHex(0x10b981);
      (this.ocrVectorMesh.material as THREE.MeshStandardMaterial).opacity = 0.0;
    } else if (this.currentStage === 4) {
      this.paperMat.map = this.texEnhanced;
      this.paperMat.needsUpdate = true;
      this.targetTiltZ = 0.0;
      this.targetDocY = 0.36;
      this.targetWatermarkSep = 0.022;
      this.targetOcrSep = 0.038;
      this.targetPiiScale = 0.001;
      this.targetBracketSpread = 0.0;
      this.scannerActive = true;
      this.scannerBeamMat.color.setHex(0x38bdf8);
      (this.ocrVectorMesh.material as THREE.MeshStandardMaterial).opacity = 0.0;
    } else if (this.currentStage === 5) {
      this.paperMat.map = this.texEnhanced;
      this.paperMat.needsUpdate = true;
      this.targetTiltZ = 0.0;
      this.targetDocY = 0.38;
      this.targetWatermarkSep = 0.024;
      this.targetOcrSep = 0.04;
      this.targetPiiScale = 1.0;
      this.targetBracketSpread = 0.0;
      this.scannerActive = false;
      this.piiBarsGroup.visible = true;
      (this.ocrVectorMesh.material as THREE.MeshStandardMaterial).opacity = 0.15;
    } else if (this.currentStage === 6) {
      this.paperMat.map = this.texEnhanced;
      this.paperMat.needsUpdate = true;
      this.targetTiltZ = 0.0;
      this.targetDocY = 0.28;
      this.targetWatermarkSep = 0.48;
      this.targetOcrSep = 0.96;
      this.targetPiiScale = 1.0;
      this.targetBracketSpread = 0.02;
      this.scannerActive = false;
      this.piiBarsGroup.visible = true;
      (this.ocrVectorMesh.material as THREE.MeshStandardMaterial).opacity = 0.95;
      if (!this.isDragging) {
        this.targetYaw = 0.26;
        this.targetPitch = 0.08;
      }
    }

    if (instant) {
      this.docRig.rotation.y = this.targetTiltZ;
      this.docRig.position.y = this.targetDocY;
      this.watermarkMesh.position.y = this.targetWatermarkSep;
      this.ocrVectorMesh.position.y = this.targetOcrSep;
    }

    this.startLoop(1.6);
  }

  public getStage(): number {
    return this.currentStage;
  }

  public playSequence(): void {
    this.stopSequence();
    this.isPlaying = true;
    this.targetYaw = 0;
    this.targetPitch = 0;
    let step = 1;
    this.setStage(1);

    const advance = () => {
      if (!this.isPlaying || this.disposed) return;
      step += 1;
      if (step <= 6) {
        this.setStage(step);
        this.sequenceTimer = window.setTimeout(advance, 950);
      } else {
        this.isPlaying = false;
        this.onSequenceComplete?.();
      }
    };

    this.sequenceTimer = window.setTimeout(advance, 950);
  }

  public pauseSequence(): void {
    this.isPlaying = false;
    if (this.sequenceTimer !== null) {
      clearTimeout(this.sequenceTimer);
      this.sequenceTimer = null;
    }
  }

  public stopSequence(): void {
    this.pauseSequence();
  }

  private startLoop(durationSec: number): void {
    this.activeSettleTimer = Math.max(this.activeSettleTimer, durationSec);
    if (this.frameId !== 0) return;
    this.lastTime = performance.now();
    this.tick();
  }

  private stopLoop(): void {
    if (this.frameId !== 0) {
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
      this.frameId = 0;
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;

    // Exponential damping for silky motion
    this.docRig.rotation.y = THREE.MathUtils.damp(this.docRig.rotation.y, this.targetTiltZ, 6, dt);
    this.docRig.position.y = THREE.MathUtils.damp(this.docRig.position.y, this.targetDocY, 6, dt);
    this.watermarkMesh.position.y = THREE.MathUtils.damp(
      this.watermarkMesh.position.y,
      this.targetWatermarkSep,
      6,
      dt
    );
    this.ocrVectorMesh.position.y = THREE.MathUtils.damp(this.ocrVectorMesh.position.y, this.targetOcrSep, 6, dt);

    const nextPiiY = THREE.MathUtils.damp(this.piiBarsGroup.scale.y, this.targetPiiScale, 9, dt);
    this.piiBarsGroup.scale.set(1, nextPiiY, 1);
    if (nextPiiY < 0.02 && this.targetPiiScale < 0.05) {
      this.piiBarsGroup.visible = false;
    }

    // Brackets position damping
    this.bracketsGroup.children.forEach((child) => {
      const sx = child.userData.sx as number;
      const sz = child.userData.sz as number;
      const tx = sx * (1.09 + this.targetBracketSpread);
      const tz = sz * (1.44 + this.targetBracketSpread);
      child.position.x = THREE.MathUtils.damp(child.position.x, tx, 8, dt);
      child.position.z = THREE.MathUtils.damp(child.position.z, tz, 8, dt);
    });

    // Scanner bar sweep
    if (this.scannerActive) {
      this.scannerSweepPhase += dt * 3.4;
      this.scannerGantry.position.z = Math.sin(this.scannerSweepPhase) * 1.45;
      this.scannerBeamMat.opacity = THREE.MathUtils.damp(this.scannerBeamMat.opacity, 0.45, 8, dt);
      this.activeSettleTimer = Math.max(this.activeSettleTimer, 0.5);
    } else {
      this.scannerGantry.position.z = THREE.MathUtils.damp(this.scannerGantry.position.z, -1.65, 5, dt);
      this.scannerBeamMat.opacity = THREE.MathUtils.damp(this.scannerBeamMat.opacity, 0.0, 8, dt);
    }

    // Smooth camera orbit damping
    this.userYaw = THREE.MathUtils.damp(this.userYaw, this.targetYaw, 7, dt);
    this.userPitch = THREE.MathUtils.damp(this.userPitch, this.targetPitch, 7, dt);

    const radius = 5.4;
    const basePitch = 0.62 + this.userPitch;
    this.camera.position.x = Math.sin(this.userYaw) * radius * Math.cos(basePitch * 0.4);
    this.camera.position.y = 1.15 + Math.sin(basePitch) * 3.6;
    this.camera.position.z = Math.cos(this.userYaw) * radius * Math.cos(basePitch * 0.4);
    this.camera.lookAt(this._camTarget);

    this.renderer.render(this.scene, this.camera);

    this.activeSettleTimer -= dt;
    if (this.activeSettleTimer > 0 || this.isPlaying || this.isDragging || this.scannerActive) {
      if (this.isSoftwareGl) {
        this.afterDraw(this.tick);
      } else {
        this.frameId = requestAnimationFrame(this.tick);
      }
    } else {
      this.frameId = 0;
    }
  };

  public dispose(): void {
    this.disposed = true;
    this.stopSequence();
    this.stopLoop();
    this.cleanupListeners?.();

    [
      this.texNoisy,
      this.texDenoised,
      this.texEnhanced,
      this.texWatermark,
      this.texOcrVector,
      this.texBedGrid,
      this.texShadow,
      this.pmremEnv,
    ].forEach((t) => t?.dispose());

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });

    this.renderer.dispose();
  }
}
