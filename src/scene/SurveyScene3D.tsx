import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  SURVEY_BOUNDS,
  SURVEY_PLANS,
  SURVEY_POINTS,
  formatLengthShort,
  type PlanVersion,
  type ThemeMode,
  type UnitMode,
} from '../data/surveyMath';
import { createSurveyProps, surveyToWorld, WORLD_SCALE } from './props';
import { createProceduralTextures } from './textures';

export type CameraPreset = 'isometric' | 'plan' | 'road' | 'focus';

interface SurveyScene3DProps {
  planVersion: PlanVersion;
  selectedRegionId: string | null;
  hoveredRegionId: string | null;
  unit: UnitMode;
  theme: ThemeMode;
  cameraPreset: CameraPreset;
  cameraTrigger: number;
  reliefScale: number;
  inspectorOpen: boolean;
  onSelectRegion: (id: string | null) => void;
  onHoverRegion: (id: string | null) => void;
}

interface SlabEntry {
  version: PlanVersion;
  regionId: string;
  pieceIndex: number;
  group: THREE.Group;
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  borderLine: THREE.LineLoop;
  borderMat: THREE.LineBasicMaterial;
  baseDepth: number;
  currentLift: number;
  currentOpacity: number;
  centroidWorld: THREE.Vector3;
}

// Pre-allocated scratch math helpers (zero GC inside render loop)
const _projVec = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _tmpColor = new THREE.Color();
const _dimColor = new THREE.Color();
const _pointerNdc = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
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

export const SurveyScene3D: React.FC<SurveyScene3DProps> = ({
  planVersion,
  selectedRegionId,
  hoveredRegionId,
  unit,
  theme,
  cameraPreset,
  cameraTrigger,
  reliefScale,
  inspectorOpen,
  onSelectRegion,
  onHoverRegion,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Refs for direct zero-React-rerender DOM label positioning
  const parcelLabelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const vertexLabelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const edgeLabelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const roadLabelRef = useRef<HTMLDivElement | null>(null);

  const activePlan = SURVEY_PLANS[planVersion];

  const stateRef = useRef({
    planVersion,
    selectedRegionId,
    hoveredRegionId,
    unit,
    theme,
    reliefScale,
    inspectorOpen,
    onSelectRegion,
    onHoverRegion,
  });

  stateRef.current = {
    planVersion,
    selectedRegionId,
    hoveredRegionId,
    unit,
    theme,
    reliefScale,
    inspectorOpen,
    onSelectRegion,
    onHoverRegion,
  };

  const sceneApiRef = useRef<{
    requestRender: () => void;
    applyTheme: (dark: boolean) => void;
    setPlanVersion: (version: PlanVersion) => void;
    setCameraPreset: (
      preset: CameraPreset,
      regionId: string | null,
      version: PlanVersion,
      inspectorOpen: boolean,
    ) => void;
    setReliefScale: (scale: number) => void;
  } | null>(null);

  // Parcel center label descriptors for active plan
  const parcelLabelItems = useMemo(() => {
    const items: {
      key: string;
      regionId: string;
      pieceIndex: number;
      text: string;
      sub?: string;
      locked: boolean;
      worldPos: THREE.Vector3;
    }[] = [];
    for (const r of activePlan.surfaceRegions) {
      r.pieces.forEach((p, idx) => {
        const text =
          r.id === 'mutual-road'
            ? 'Mutual Road (EHJI)'
            : r.id === 'plot-defg'
              ? 'Plot DEFG'
              : r.name;
        const sub = r.pieces.length > 1 ? p.zone : r.category === 'partition' ? p.zone : undefined;
        items.push({
          key: `${planVersion}-${r.id}-${idx}`,
          regionId: r.id,
          pieceIndex: idx,
          text,
          sub,
          locked: r.lockedInVersion,
          worldPos: surveyToWorld(p.centroid.x, p.centroid.y, r.baseElevation),
        });
      });
    }
    return items;
  }, [activePlan, planVersion]);

  const parcelLabelItemsRef = useRef(parcelLabelItems);
  parcelLabelItemsRef.current = parcelLabelItems;

  // Active vertices to display on the map
  const visibleVertices = useMemo(() => {
    const ids = new Set<string>(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']);
    if (selectedRegionId && activePlan.regionById[selectedRegionId]) {
      for (const v of activePlan.regionById[selectedRegionId].uniqueVertices) {
        ids.add(v.id);
      }
    }
    return Array.from(ids)
      .map((id) => activePlan.points[id])
      .filter(Boolean);
  }, [activePlan, selectedRegionId]);

  // Active edge-length callouts for the currently selected region
  const activeEdges = useMemo(() => {
    if (!selectedRegionId || !activePlan.regionById[selectedRegionId]) return [];
    const region = activePlan.regionById[selectedRegionId];
    const edges: {
      key: string;
      label: string;
      lengthKadi: number;
      worldPos: THREE.Vector3;
    }[] = [];
    region.pieces.forEach((piece, pIdx) => {
      piece.edges.forEach((e, eIdx) => {
        edges.push({
          key: `${planVersion}-${region.id}-${pIdx}-${eIdx}-${e.from}-${e.to}`,
          label: e.label,
          lengthKadi: e.lengthKadi,
          worldPos: surveyToWorld(e.midpoint.x, e.midpoint.y, region.baseElevation),
        });
      });
    });
    return edges;
  }, [activePlan, planVersion, selectedRegionId]);

  const activeEdgesRef = useRef(activeEdges);
  activeEdgesRef.current = activeEdges;
  const visibleVerticesRef = useRef(visibleVertices);
  visibleVerticesRef.current = visibleVertices;

  // Mount Three.js scene once (builds both V1 and V2 parcel slab groups for instant switching)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is unavailable on this device. Use "Export HTML" for the 2D SVG map.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.setAttribute('aria-label', 'Interactive 3D land survey model of plot ABCD');
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('WebGL rendering context paused. Refresh or export the 2D HTML survey map.');
    };
    const onContextRestored = () => {
      setWebglError(null);
      requestRender();
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    // Scene & Studio IBL (RoomEnvironment on every device)
    const scene = new THREE.Scene();
    const lightBgHex = 0xf5efe4;
    const darkBgHex = 0x141716;
    const initialDark = stateRef.current.theme === 'dark';
    scene.background = new THREE.Color(initialDark ? darkBgHex : lightBgHex);
    scene.fog = new THREE.FogExp2(initialDark ? darkBgHex : lightBgHex, 0.0115);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.55;
    pmremGenerator.dispose();

    // Camera (adapts FOV on narrow/portrait mobile screens so the full survey plot fits horizontally)
    const computeResponsiveFov = (asp: number): number => {
      if (asp >= 1.15) return 36;
      const halfTan =
        Math.tan(THREE.MathUtils.degToRad(18)) * (1.15 / Math.max(0.42, asp));
      return Math.min(64, THREE.MathUtils.radToDeg(2 * Math.atan(halfTan)));
    };
    const aspect =
      (container.clientWidth || window.innerWidth) /
      Math.max(1, container.clientHeight || window.innerHeight);
    const camera = new THREE.PerspectiveCamera(
      computeResponsiveFov(aspect),
      aspect,
      0.2,
      180,
    );
    camera.position.set(-10.5, 16.5, 17.5);

    // OrbitControls
    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = !isSoftwareGl && !prefersReducedMotion;
    controls.dampingFactor = 0.075;
    controls.minDistance = 6.5;
    controls.maxDistance = 42;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.minPolarAngle = 0.04;
    controls.target.set(0.8, 0.2, 0.35);
    controls.update();

    // Balanced 3-Point Warm/Cool Studio Rig (1 Shadow Caster)
    const hemiLight = new THREE.HemisphereLight(
      initialDark ? 0x9cb8d4 : 0xdce8f2,
      initialDark ? 0x2e2a24 : 0x8f7a60,
      initialDark ? 0.68 : 0.76,
    );
    hemiLight.position.set(0, 30, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, initialDark ? 1.5 : 1.65);
    keyLight.position.set(13, 22, 14);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 55;
    const d = 14.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc4d7eb, initialDark ? 0.72 : 0.55);
    rimLight.position.set(-15, 11, -14);
    scene.add(rimLight);

    // Procedural Textures & Composite Props
    const textures = createProceduralTextures(renderer);
    const propsController = createSurveyProps(textures, !isSoftwareGl);
    scene.add(propsController.root);

    // Build extruded beveled parcel slab groups for BOTH V1 and V2
    const versionGroups: Record<PlanVersion, THREE.Group> = {
      v1: new THREE.Group(),
      v2: new THREE.Group(),
    };
    const versionSlabs: Record<PlanVersion, SlabEntry[]> = { v1: [], v2: [] };
    const versionPickables: Record<PlanVersion, THREE.Mesh[]> = { v1: [], v2: [] };
    const slabDisposables: { dispose: () => void }[] = [];

    (['v1', 'v2'] as const).forEach((ver) => {
      const plan = SURVEY_PLANS[ver];
      const vGroup = versionGroups[ver];
      scene.add(vGroup);

      for (const region of plan.surfaceRegions) {
        region.pieces.forEach((piece, pieceIndex) => {
          const shape = new THREE.Shape();
          piece.points.forEach((pt, idx) => {
            const sx = (pt.x - SURVEY_BOUNDS.centerX) * WORLD_SCALE;
            const sy = (pt.y - SURVEY_BOUNDS.centerY) * WORLD_SCALE;
            if (idx === 0) shape.moveTo(sx, sy);
            else shape.lineTo(sx, sy);
          });
          shape.closePath();

          const depth = region.baseElevation;
          const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
            steps: 1,
            depth,
            bevelEnabled: true,
            bevelThickness: 0.022,
            bevelSize: 0.018,
            bevelSegments: 2,
          });
          extrudeGeo.rotateX(-Math.PI / 2);
          extrudeGeo.computeVertexNormals();
          slabDisposables.push(extrudeGeo);

          const palette = initialDark ? region.colors.dark : region.colors.light;
          const mat = new THREE.MeshStandardMaterial({
            color: new THREE.Color(palette.fill),
            map: textures.paperGrain,
            roughnessMap: textures.paperRoughness,
            roughness: region.lockedInVersion ? 0.9 : region.category === 'mutual-road' ? 0.88 : 0.78,
            metalness: region.lockedInVersion ? 0.02 : region.category === 'inner-plot' ? 0.08 : 0.04,
            transparent: true,
            opacity: 1,
          });
          slabDisposables.push(mat);

          const group = new THREE.Group();
          const mesh = new THREE.Mesh(extrudeGeo, mat);
          mesh.castShadow = !isSoftwareGl;
          mesh.receiveShadow = true;
          mesh.userData.regionId = region.id;
          mesh.layers.enable(1);
          group.add(mesh);

          // Crisp ink perimeter outline on top face
          const borderPts = piece.points.map((pt) =>
            surveyToWorld(pt.x, pt.y, depth + 0.028),
          );
          const borderGeo = new THREE.BufferGeometry().setFromPoints(borderPts);
          slabDisposables.push(borderGeo);
          const borderMat = new THREE.LineBasicMaterial({
            color: new THREE.Color(palette.stroke),
            transparent: true,
            opacity: 0.9,
          });
          slabDisposables.push(borderMat);
          const borderLine = new THREE.LineLoop(borderGeo, borderMat);
          group.add(borderLine);

          vGroup.add(group);
          versionPickables[ver].push(mesh);

          versionSlabs[ver].push({
            version: ver,
            regionId: region.id,
            pieceIndex,
            group,
            mesh,
            material: mat,
            borderLine,
            borderMat,
            baseDepth: depth,
            currentLift: 0,
            currentOpacity: 1,
            centroidWorld: surveyToWorld(piece.centroid.x, piece.centroid.y, depth),
          });
        });
      }
    });

    // Outer Whole Land ABCD perimeter frame
    const abcdPts = ['A', 'B', 'C', 'D'].map((id) =>
      surveyToWorld(SURVEY_POINTS[id].x, SURVEY_POINTS[id].y, 0.42),
    );
    const abcdGeo = new THREE.BufferGeometry().setFromPoints(abcdPts);
    const abcdMat = new THREE.LineBasicMaterial({
      color: initialDark ? 0xede7dc : 0x2a241c,
      transparent: true,
      opacity: 0.78,
    });
    const abcdLoop = new THREE.LineLoop(abcdGeo, abcdMat);
    scene.add(abcdLoop);

    // On-demand render scheduler state (declared before helpers to avoid TDZ)
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    const applyVersionVisibility = (ver: PlanVersion) => {
      versionGroups.v1.visible = ver === 'v1';
      versionGroups.v2.visible = ver === 'v2';
      propsController.setPlanVersion(ver);
    };

    const setPlanVersion = (ver: PlanVersion) => {
      applyVersionVisibility(ver);
      requestRender();
    };

    // Apply initial visibility, theme, and relief scale
    applyVersionVisibility(stateRef.current.planVersion);
    propsController.applyTheme(initialDark);
    propsController.setReliefScale(stateRef.current.reliefScale);

    // Pre-warm shaders on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Camera transition state
    let camTransitionActive = false;
    _targetCamPos.copy(camera.position);
    _targetLookAt.copy(controls.target);

    const setCameraPreset = (
      preset: CameraPreset,
      regionId: string | null,
      ver: PlanVersion,
      inspectorOpenNow: boolean,
    ) => {
      const desktopShiftX = window.innerWidth >= 1024 && inspectorOpenNow ? 2.3 : 0;
      const plan = SURVEY_PLANS[ver];

      if (preset === 'plan') {
        _targetLookAt.set(desktopShiftX * 0.85, 0, 0.25);
        _targetCamPos.set(desktopShiftX * 0.85, 25.5, 0.9);
      } else if (preset === 'road') {
        _targetLookAt.set(desktopShiftX * 0.65, 0.2, 2.2);
        _targetCamPos.set(2.2 + desktopShiftX * 0.65, 6.2, 17.8);
      } else if (preset === 'focus' && regionId && plan.regionById[regionId]) {
        const r = plan.regionById[regionId];
        const fc = surveyToWorld(r.focusCenter.x, r.focusCenter.y, 0.3);
        _targetLookAt.set(fc.x + desktopShiftX * 0.45, 0.3, fc.z);
        _targetCamPos.set(fc.x - 4.2 + desktopShiftX * 0.45, 11.4, fc.z + 10.2);
      } else {
        _targetLookAt.set(desktopShiftX * 0.6, 0.2, 0.45);
        _targetCamPos.set(-9.8 + desktopShiftX * 0.6, 16.0, 17.2);
      }

      if (prefersReducedMotion) {
        camera.position.copy(_targetCamPos);
        controls.target.copy(_targetLookAt);
        controls.update();
        camTransitionActive = false;
      } else {
        camTransitionActive = true;
      }
      requestRender();
    };

    const applyTheme = (dark: boolean) => {
      const bgHex = dark ? darkBgHex : lightBgHex;
      scene.background = new THREE.Color(bgHex);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.setHex(bgHex);
      }
      hemiLight.color.setHex(dark ? 0x9cb8d4 : 0xdce8f2);
      hemiLight.groundColor.setHex(dark ? 0x2e2a24 : 0x8f7a60);
      hemiLight.intensity = dark ? 0.68 : 0.76;
      keyLight.intensity = dark ? 1.5 : 1.65;
      rimLight.intensity = dark ? 0.72 : 0.55;
      propsController.applyTheme(dark);
      requestRender();
    };

    const setReliefScale = (scale: number) => {
      propsController.setReliefScale(scale);
      (['v1', 'v2'] as const).forEach((ver) => {
        for (const entry of versionSlabs[ver]) {
          entry.mesh.scale.y = scale;
          entry.borderLine.position.y = entry.baseDepth * (scale - 1);
        }
      });
      abcdLoop.position.y = (scale - 1) * 0.36;
      requestRender();
    };

    // Projection helper for semantic DOM overlay labels
    const updateProjectedLabels = () => {
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;
      const {
        planVersion: ver,
        selectedRegionId: selId,
        reliefScale: rScale,
      } = stateRef.current;
      const activeSlabs = versionSlabs[ver];

      // 1. Parcel labels
      for (const item of parcelLabelItemsRef.current) {
        const el = parcelLabelRefs.current[item.key];
        if (!el) continue;
        const slab = activeSlabs.find(
          (s) => s.regionId === item.regionId && s.pieceIndex === item.pieceIndex,
        );
        const lift = slab ? slab.currentLift : 0;
        const topY = (slab ? slab.baseDepth * rScale : 0.3) + lift + 0.08;
        _projVec.set(item.worldPos.x, topY, item.worldPos.z).project(camera);

        if (_projVec.z > 1) {
          el.style.opacity = '0';
          continue;
        }
        const x = ((_projVec.x + 1) / 2) * width;
        const y = ((-_projVec.y + 1) / 2) * height;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
        const isDim = selId && selId !== 'whole-land' && selId !== item.regionId;
        el.style.opacity = isDim ? '0.28' : item.locked && !selId ? '0.78' : '1';
      }

      // 2. Road label along tilted AB
      if (roadLabelRef.current) {
        const ptA = SURVEY_POINTS.A;
        const ptB = SURVEY_POINTS.B;
        const abDx = ptB.x - ptA.x;
        const abDy = ptB.y - ptA.y;
        const abLen = Math.hypot(abDx, abDy);
        const nx = abDy / abLen;
        const ny = -abDx / abLen;
        const midX = (ptA.x + ptB.x) / 2 + nx * 19.5;
        const midY = (ptA.y + ptB.y) / 2 + ny * 19.5;
        const roadMid = surveyToWorld(midX, midY, 0.14);
        _projVec.copy(roadMid).project(camera);
        if (_projVec.z <= 1) {
          const x = ((_projVec.x + 1) / 2) * width;
          const y = ((-_projVec.y + 1) / 2) * height;
          roadLabelRef.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
          roadLabelRef.current.style.opacity = '0.92';
        } else {
          roadLabelRef.current.style.opacity = '0';
        }
      }

      // 3. Vertex markers
      for (const pt of visibleVerticesRef.current) {
        const el = vertexLabelRefs.current[`${ver}-${pt.id}`];
        if (!el) continue;
        const elev = (['D', 'E', 'F', 'G'].includes(pt.id) ? 0.44 : 0.34) * rScale + 0.36;
        const wp = surveyToWorld(pt.x, pt.y, elev);
        _projVec.copy(wp).project(camera);
        if (_projVec.z > 1) {
          el.style.opacity = '0';
          continue;
        }
        const x = ((_projVec.x + 1) / 2) * width;
        const y = ((-_projVec.y + 1) / 2) * height;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
        el.style.opacity = '1';
      }

      // 4. Selected edge-length callouts
      for (const edge of activeEdgesRef.current) {
        const el = edgeLabelRefs.current[edge.key];
        if (!el) continue;
        const isWhole = selId === 'whole-land';
        const topY = (isWhole ? 0.42 : edge.worldPos.y) * rScale + (isWhole ? 0.14 : 0.48);
        _projVec.set(edge.worldPos.x, topY, edge.worldPos.z).project(camera);
        if (_projVec.z > 1) {
          el.style.opacity = '0';
          continue;
        }
        const x = ((_projVec.x + 1) / 2) * width;
        const y = ((-_projVec.y + 1) / 2) * height;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
        el.style.opacity = '1';
      }
    };

    // On-demand render scheduler with software-WebGL afterDraw pacing
    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function stepAndRender() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      let needsAnotherFrame = false;
      const {
        planVersion: ver,
        selectedRegionId: selId,
        hoveredRegionId: hovId,
        theme: currentTheme,
      } = stateRef.current;
      const dark = currentTheme === 'dark';
      const plan = SURVEY_PLANS[ver];
      const activeSlabs = versionSlabs[ver];
      _dimColor.set(dark ? '#222624' : '#ded6c7');

      // Smoothly damp camera transitions
      if (camTransitionActive) {
        const alpha = 1 - Math.exp(-6.5 * dt);
        camera.position.lerp(_targetCamPos, alpha);
        controls.target.lerp(_targetLookAt, alpha);
        if (
          camera.position.distanceToSquared(_targetCamPos) < 0.0015 &&
          controls.target.distanceToSquared(_targetLookAt) < 0.0015
        ) {
          camera.position.copy(_targetCamPos);
          controls.target.copy(_targetLookAt);
          camTransitionActive = false;
        } else {
          needsAnotherFrame = true;
        }
      }

      const controlsMoved = controls.update();
      if (controlsMoved && controls.enableDamping) {
        needsAnotherFrame = true;
      }

      const hasSpecificSelection = Boolean(selId && selId !== 'whole-land');
      const dampFactor = prefersReducedMotion ? 1 : 1 - Math.exp(-9.5 * dt);

      for (const entry of activeSlabs) {
        const region = plan.regionById[entry.regionId];
        if (!region) continue;
        const pal = dark ? region.colors.dark : region.colors.light;
        const isSelected = selId === entry.regionId;
        const isHovered = hovId === entry.regionId;
        const isDimmed = hasSpecificSelection && !isSelected;

        const targetLift = isSelected ? 0.34 : isHovered ? 0.1 : 0;
        const targetOpacity = isDimmed ? 0.28 : 1.0;

        entry.currentLift += (targetLift - entry.currentLift) * dampFactor;
        entry.currentOpacity += (targetOpacity - entry.currentOpacity) * dampFactor;

        if (
          Math.abs(targetLift - entry.currentLift) > 0.002 ||
          Math.abs(targetOpacity - entry.currentOpacity) > 0.005
        ) {
          needsAnotherFrame = true;
        } else {
          entry.currentLift = targetLift;
          entry.currentOpacity = targetOpacity;
        }

        entry.group.position.y = entry.currentLift;
        entry.material.opacity = entry.currentOpacity;

        _tmpColor.set(pal.fill);
        if (isDimmed) {
          _tmpColor.lerp(_dimColor, 0.55);
        } else if (isSelected) {
          _tmpColor.offsetHSL(0, 0.04, dark ? 0.06 : 0.03);
        } else if (isHovered) {
          _tmpColor.offsetHSL(0, 0.02, dark ? 0.035 : 0.02);
        }
        entry.material.color.copy(_tmpColor);
        entry.material.emissive.set(isSelected ? pal.accent : '#000000');
        entry.material.emissiveIntensity = isSelected ? (dark ? 0.24 : 0.12) : 0;

        entry.borderMat.color.set(isSelected ? pal.accent : pal.stroke);
        entry.borderMat.opacity = isDimmed ? 0.2 : isSelected ? 1 : 0.85;
      }

      abcdMat.color.set(
        selId === 'whole-land'
          ? dark
            ? '#d49b54'
            : '#9a632c'
          : dark
            ? '#ede7dc'
            : '#2a241c',
      );
      abcdMat.opacity = selId === 'whole-land' ? 1 : hasSpecificSelection ? 0.35 : 0.72;

      renderer.render(scene, camera);
      updateProjectedLabels();

      const done = () => {
        renderBusy = false;
        if (renderDirty || needsAnotherFrame) {
          requestRender();
        }
      };

      if (isSoftwareGl) {
        afterDraw(done);
      } else {
        done();
      }
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      renderDirty = false;
      frameId = requestAnimationFrame(stepAndRender);
    }

    const onControlsStart = () => {
      camTransitionActive = false;
    };
    const onControlsChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('change', onControlsChange);

    // Raycasting on layer 1 against active version's parcel slabs
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);

    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastHoverCheck = 0;

    const pickRegionAt = (clientX: number, clientY: number): string | null => {
      const rect = canvas.getBoundingClientRect();
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointerNdc, camera);
      const pickables = versionPickables[stateRef.current.planVersion];
      const hits = raycaster.intersectObjects(pickables, false);
      if (hits.length > 0) {
        return (hits[0].object.userData.regionId as string) || null;
      }
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 35) return;
      lastHoverCheck = now;
      const hitId = pickRegionAt(e.clientX, e.clientY);
      canvas.style.cursor = hitId ? 'pointer' : 'grab';
      if (hitId !== stateRef.current.hoveredRegionId) {
        stateRef.current.onHoverRegion(hitId);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (dist > 6) return;
      const hitId = pickRegionAt(e.clientX, e.clientY);
      if (hitId) {
        const nextId = stateRef.current.selectedRegionId === hitId ? null : hitId;
        stateRef.current.onSelectRegion(nextId);
      } else if (stateRef.current.selectedRegionId !== null) {
        stateRef.current.onSelectRegion(null);
      }
    };

    const onPointerLeave = () => {
      if (stateRef.current.hoveredRegionId !== null) {
        stateRef.current.onHoverRegion(null);
      }
    };

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointerleave', onPointerLeave);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.fov = computeResponsiveFov(camera.aspect);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      requestRender();
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    sceneApiRef.current = {
      requestRender,
      applyTheme,
      setPlanVersion,
      setCameraPreset,
      setReliefScale,
    };

    setCameraPreset('isometric', null, stateRef.current.planVersion, stateRef.current.inspectorOpen);
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('change', onControlsChange);
      controls.dispose();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      propsController.dispose();
      textures.dispose();
      abcdGeo.dispose();
      abcdMat.dispose();
      envTarget.dispose();
      for (const dItem of slabDisposables) {
        dItem.dispose();
      }
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
      sceneApiRef.current = null;
    };
  }, []);

  // React to theme changes
  useEffect(() => {
    sceneApiRef.current?.applyTheme(theme === 'dark');
  }, [theme]);

  // React to V1/V2 version switches
  useEffect(() => {
    sceneApiRef.current?.setPlanVersion(planVersion);
  }, [planVersion]);

  // React to selection / hover / unit changes
  useEffect(() => {
    sceneApiRef.current?.requestRender();
  }, [selectedRegionId, hoveredRegionId, unit, planVersion]);

  // React to relief scale changes
  useEffect(() => {
    sceneApiRef.current?.setReliefScale(reliefScale);
  }, [reliefScale]);

  // React to explicit camera preset triggers
  useEffect(() => {
    if (cameraTrigger === 0) return;
    sceneApiRef.current?.setCameraPreset(
      cameraPreset,
      selectedRegionId,
      planVersion,
      inspectorOpen,
    );
  }, [cameraPreset, cameraTrigger, selectedRegionId, planVersion, inspectorOpen]);

  return (
    <div className="relative h-full w-full overflow-hidden select-none">
      {/* Isolated WebGL canvas mount */}
      <div ref={mountRef} className="absolute inset-0" />

      {webglError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#f5efe4] p-6 text-center dark:bg-[#141716]">
          <div className="max-w-md rounded-xl border border-[#ddd3c1] bg-[#fcf9f2] p-6 dark:border-[#2f3632] dark:bg-[#1d211f]">
            <h2 className="font-display text-lg font-semibold text-[#1f2421] dark:text-[#ede7dc]">
              3D Viewport Paused
            </h2>
            <p className="mt-2 text-sm text-[#5d625c] dark:text-[#9fa69e]">{webglError}</p>
          </div>
        </div>
      )}

      {/* Projected Semantic DOM Labels Overlay */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {/* Approach Road Label */}
        <div
          ref={roadLabelRef}
          className="absolute top-0 left-0 whitespace-nowrap rounded px-2 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-[#f5efe4] uppercase"
          style={{
            backgroundColor: theme === 'dark' ? 'rgba(32, 36, 34, 0.88)' : 'rgba(60, 57, 52, 0.86)',
            opacity: 0,
          }}
        >
          Approach Road · Edge AB
        </div>

        {/* Parcel Name Labels */}
        {parcelLabelItems.map((item) => {
          const isSelected = selectedRegionId === item.regionId;
          return (
            <div
              key={item.key}
              ref={(el) => {
                parcelLabelRefs.current[item.key] = el;
              }}
              className={`absolute top-0 left-0 whitespace-nowrap text-center transition-opacity duration-150 ${
                isSelected
                  ? 'text-[#1f2421] dark:text-[#f8f3ea]'
                  : item.locked
                    ? 'text-[#55514b] dark:text-[#a2a9a4]'
                    : 'text-[#2b2a26] dark:text-[#e6dfd2]'
              }`}
              style={{ opacity: 0 }}
            >
              <div
                className={`rounded px-1.5 py-0.5 text-[11px] leading-tight font-semibold ${
                  isSelected
                    ? 'border border-[#9a632c] bg-[#fcf9f2] dark:border-[#d49b54] dark:bg-[#1d211f]'
                    : 'bg-[#fcf9f2]/85 dark:bg-[#1d211f]/85'
                }`}
              >
                {item.text}
                {item.sub && (
                  <span className="ml-1 text-[9.5px] font-normal text-[#5d625c] dark:text-[#9fa69e]">
                    {item.sub}
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {/* Survey Vertex Labels */}
        {visibleVertices.map((pt) => (
          <div
            key={`${planVersion}-${pt.id}`}
            ref={(el) => {
              vertexLabelRefs.current[`${planVersion}-${pt.id}`] = el;
            }}
            className="font-mono-tabular absolute top-0 left-0 whitespace-nowrap rounded border border-[#c7bba6] bg-[#fcf9f2] px-1 py-0.5 text-[10px] leading-none font-semibold text-[#1f2421] dark:border-[#3e4641] dark:bg-[#1d211f] dark:text-[#ede7dc]"
            style={{ opacity: 0 }}
          >
            {pt.id}
          </div>
        ))}

        {/* Dynamic Edge-Length Callouts for Selected Region */}
        {activeEdges.map((edge) => (
          <div
            key={edge.key}
            ref={(el) => {
              edgeLabelRefs.current[edge.key] = el;
            }}
            className="font-mono-tabular absolute top-0 left-0 whitespace-nowrap rounded border border-[#9a632c] bg-[#fcf9f2] px-1.5 py-0.5 text-[11px] leading-tight font-semibold text-[#1f2421] shadow-sm dark:border-[#d49b54] dark:bg-[#1a1e1c] dark:text-[#f5efe4]"
            style={{ opacity: 0 }}
          >
            <span className="mr-1 text-[10px] font-normal text-[#5d625c] dark:text-[#a8afa7]">
              {edge.label}
            </span>
            {formatLengthShort(edge.lengthKadi, unit)}
          </div>
        ))}
      </div>
    </div>
  );
};
