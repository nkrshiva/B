import * as THREE from 'three';

export interface ProceduralTextureSet {
  draftingMatLight: THREE.CanvasTexture;
  draftingMatDark: THREE.CanvasTexture;
  paperGrain: THREE.CanvasTexture;
  paperRoughness: THREE.CanvasTexture;
  roadAlbedoLight: THREE.CanvasTexture;
  roadAlbedoDark: THREE.CanvasTexture;
  compassDialLight: THREE.CanvasTexture;
  compassDialDark: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeDraftingMatTexture(dark: boolean, maxAniso: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Base archival vellum or charcoal slate
  ctx.fillStyle = dark ? '#1a1e1c' : '#efe7d8';
  ctx.fillRect(0, 0, size, size);

  // Subtle cotton-rag fiber speckles
  const speckCount = 6500;
  for (let i = 0; i < speckCount; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * size;
    const py = Math.abs(y) * size;
    const alpha = dark ? 0.035 : 0.045;
    ctx.fillStyle =
      i % 2 === 0
        ? dark
          ? `rgba(235, 226, 210, ${alpha})`
          : `rgba(110, 92, 68, ${alpha})`
        : dark
          ? `rgba(10, 12, 11, ${alpha * 1.3})`
          : `rgba(255, 252, 245, ${alpha * 1.4})`;
    ctx.fillRect(px, py, 1.5, 1.5);
  }

  // Minor cadastral grid (32px intervals)
  ctx.strokeStyle = dark ? 'rgba(218, 206, 186, 0.055)' : 'rgba(92, 77, 58, 0.075)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let p = 0; p <= size; p += 32) {
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
  }
  ctx.stroke();

  // Major survey grid (128px intervals)
  ctx.strokeStyle = dark ? 'rgba(218, 206, 186, 0.12)' : 'rgba(92, 77, 58, 0.145)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  for (let p = 0; p <= size; p += 128) {
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
  }
  ctx.stroke();

  // Crosshair survey registration ticks at major intersections
  ctx.strokeStyle = dark ? 'rgba(212, 155, 84, 0.25)' : 'rgba(138, 92, 46, 0.24)';
  ctx.lineWidth = 1.2;
  for (let gx = 128; gx < size; gx += 128) {
    for (let gy = 128; gy < size; gy += 128) {
      ctx.beginPath();
      ctx.moveTo(gx - 6, gy);
      ctx.lineTo(gx + 6, gy);
      ctx.moveTo(gx, gy - 6);
      ctx.lineTo(gx, gy + 6);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function makePaperGrainTextures(maxAniso: number): {
  albedo: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Neutral near-white base so material color tints it faithfully
  aCtx.fillStyle = '#fbfaf7';
  aCtx.fillRect(0, 0, size, size);

  // Mid-high matte paper roughness base (0.78 -> ~200)
  rCtx.fillStyle = 'rgb(206, 206, 206)';
  rCtx.fillRect(0, 0, size, size);

  // Fine archival stipple + gentle diagonal drafting grain
  for (let i = 0; i < 4200; i++) {
    const px = Math.abs((Math.sin(i * 19.13) * 43758.5453) % 1) * size;
    const py = Math.abs((Math.sin(i * 91.71) * 43758.5453) % 1) * size;
    const shade = i % 2 === 0 ? 236 : 255;
    aCtx.fillStyle = `rgba(${shade}, ${shade - 2}, ${shade - 5}, 0.22)`;
    aCtx.fillRect(px, py, 2, 2);

    const rVal = i % 2 === 0 ? 186 : 226;
    rCtx.fillStyle = `rgba(${rVal}, ${rVal}, ${rVal}, 0.35)`;
    rCtx.fillRect(px, py, 2.5, 2.5);
  }

  // Subtle architectural parallel drafting lines
  aCtx.strokeStyle = 'rgba(120, 108, 92, 0.055)';
  aCtx.lineWidth = 1;
  aCtx.beginPath();
  for (let p = 0; p < size; p += 16) {
    aCtx.moveTo(0, p);
    aCtx.lineTo(size, p);
  }
  aCtx.stroke();

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(0.18, 0.18);
  albedo.anisotropy = maxAniso;

  const roughness = new THREE.CanvasTexture(roughCanvas);
  // Linear data texture -> leave default NoColorSpace
  roughness.wrapS = THREE.RepeatWrapping;
  roughness.wrapT = THREE.RepeatWrapping;
  roughness.repeat.set(0.18, 0.18);
  roughness.anisotropy = maxAniso;

  return { albedo, roughness };
}

function makeRoadTexture(dark: boolean, maxAniso: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = dark ? '#2a2d2b' : '#585651';
  ctx.fillRect(0, 0, w, h);

  // Subtle aggregate asphalt noise
  for (let i = 0; i < 4500; i++) {
    const px = Math.abs((Math.sin(i * 31.17) * 43758.5453) % 1) * w;
    const py = Math.abs((Math.sin(i * 63.41) * 43758.5453) % 1) * h;
    ctx.fillStyle =
      i % 2 === 0
        ? dark
          ? 'rgba(220, 215, 205, 0.06)'
          : 'rgba(245, 240, 232, 0.08)'
        : 'rgba(18, 18, 16, 0.12)';
    ctx.fillRect(px, py, 2, 2);
  }

  // Subtle edge shoulder lines
  ctx.strokeStyle = dark ? 'rgba(232, 224, 210, 0.32)' : 'rgba(248, 243, 232, 0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 26);
  ctx.lineTo(w, 26);
  ctx.moveTo(0, h - 26);
  ctx.lineTo(w, h - 26);
  ctx.stroke();

  // Dashed center marking
  ctx.strokeStyle = dark ? 'rgba(226, 184, 114, 0.65)' : 'rgba(249, 241, 224, 0.85)';
  ctx.lineWidth = 6;
  ctx.setLineDash([44, 34]);
  ctx.beginPath();
  ctx.moveTo(20, h / 2);
  ctx.lineTo(w - 20, h / 2);
  ctx.stroke();
  ctx.setLineDash([]);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  tex.anisotropy = maxAniso;
  return tex;
}

function makeCompassDialTexture(dark: boolean, maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  ctx.fillStyle = dark ? '#1f2321' : '#f7f1e5';
  ctx.fillRect(0, 0, size, size);

  const ink = dark ? '#e5dccb' : '#2c2720';
  const brass = dark ? '#d49b54' : '#9a632c';

  // Concentric degree rings
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(c, c, 224, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = brass;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c, c, 198, 0, Math.PI * 2);
  ctx.stroke();

  // Degree ticks
  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const isMajor = deg % 45 === 0;
    const isMed = deg % 15 === 0;
    const rOuter = 222;
    const rInner = isMajor ? 184 : isMed ? 200 : 210;
    ctx.strokeStyle = isMajor ? brass : ink;
    ctx.lineWidth = isMajor ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(rad) * rInner, c + Math.sin(rad) * rInner);
    ctx.lineTo(c + Math.cos(rad) * rOuter, c + Math.sin(rad) * rOuter);
    ctx.stroke();
  }

  // Cardinal labels (North = inward -Z, South = Road AB +Z)
  ctx.fillStyle = ink;
  ctx.font = '600 38px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = brass;
  ctx.fillText('N', c, 86);
  ctx.fillStyle = ink;
  ctx.fillText('S', c, size - 86);
  ctx.fillText('E', size - 86, c);
  ctx.fillText('W', 86, c);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.5,
  );
  grad.addColorStop(0, 'rgba(20, 16, 12, 0.55)');
  grad.addColorStop(0.55, 'rgba(20, 16, 12, 0.22)');
  grad.addColorStop(1, 'rgba(20, 16, 12, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTextureSet {
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  const draftingMatLight = makeDraftingMatTexture(false, maxAniso);
  const draftingMatDark = makeDraftingMatTexture(true, maxAniso);
  const { albedo: paperGrain, roughness: paperRoughness } = makePaperGrainTextures(maxAniso);
  const roadAlbedoLight = makeRoadTexture(false, maxAniso);
  const roadAlbedoDark = makeRoadTexture(true, maxAniso);
  const compassDialLight = makeCompassDialTexture(false, maxAniso);
  const compassDialDark = makeCompassDialTexture(true, maxAniso);
  const contactShadow = makeContactShadowTexture();

  return {
    draftingMatLight,
    draftingMatDark,
    paperGrain,
    paperRoughness,
    roadAlbedoLight,
    roadAlbedoDark,
    compassDialLight,
    compassDialDark,
    contactShadow,
    dispose() {
      draftingMatLight.dispose();
      draftingMatDark.dispose();
      paperGrain.dispose();
      paperRoughness.dispose();
      roadAlbedoLight.dispose();
      roadAlbedoDark.dispose();
      compassDialLight.dispose();
      compassDialDark.dispose();
      contactShadow.dispose();
    },
  };
}
