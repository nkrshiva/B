import * as THREE from 'three';
import {
  SURVEY_BOUNDS,
  SURVEY_PLANS,
  SURVEY_POINTS,
  type PlanVersion,
} from '../data/surveyMath';
import type { ProceduralTextureSet } from './textures';

export const WORLD_SCALE = 0.05; // 209.5 kadi -> ~10.48 world units

export function surveyToWorld(x: number, y: number, elev = 0): THREE.Vector3 {
  return new THREE.Vector3(
    (x - SURVEY_BOUNDS.centerX) * WORLD_SCALE,
    elev,
    -(y - SURVEY_BOUNDS.centerY) * WORLD_SCALE,
  );
}

export interface PropsController {
  root: THREE.Group;
  applyTheme: (dark: boolean) => void;
  setReliefScale: (scale: number) => void;
  setPlanVersion: (version: PlanVersion) => void;
  dispose: () => void;
}

/**
 * Builds all composite 3–12 part procedural architectural maquette props:
 * 1. Multi-layer drafting plinth & brass coordinate rule frame
 * 2. Composite Approach Road along AB (macadam deck, kerbs, aprons, mileposts)
 * 3. Composite Brass Survey Boundary Pillars at primary vertices A–J (LatheGeometry + stone footings)
 * 4. Composite 3D Brass Compass Rose Medallion
 * 5. Composite Architectural Scale Trees framing the outer drafting board
 */
export function createSurveyProps(
  textures: ProceduralTextureSet,
  castShadows: boolean,
): PropsController {
  const root = new THREE.Group();
  root.name = 'survey-props-root';

  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Shared PBR materials updated on theme switch
  const matPlinthTop = track(
    new THREE.MeshStandardMaterial({
      map: textures.draftingMatLight,
      roughness: 0.9,
      metalness: 0.02,
    }),
  );
  const matPlinthRim = track(
    new THREE.MeshStandardMaterial({
      color: '#5a4a3a',
      roughness: 0.55,
      metalness: 0.08,
    }),
  );
  const matBrass = track(
    new THREE.MeshPhysicalMaterial({
      color: '#b88642',
      roughness: 0.26,
      metalness: 0.88,
      clearcoat: 0.3,
    }),
  );
  const matStoneBase = track(
    new THREE.MeshStandardMaterial({
      color: '#d8cfc0',
      roughness: 0.85,
      metalness: 0.03,
    }),
  );
  const matRoadDeck = track(
    new THREE.MeshStandardMaterial({
      map: textures.roadAlbedoLight,
      roughness: 0.88,
      metalness: 0.04,
    }),
  );
  const matKerb = track(
    new THREE.MeshStandardMaterial({
      color: '#c9bfb0',
      roughness: 0.78,
      metalness: 0.05,
    }),
  );
  const matCompassDial = track(
    new THREE.MeshStandardMaterial({
      map: textures.compassDialLight,
      roughness: 0.65,
      metalness: 0.1,
    }),
  );
  const matCompassNeedleNorth = track(
    new THREE.MeshStandardMaterial({
      color: '#9c3f2e',
      roughness: 0.32,
      metalness: 0.65,
    }),
  );
  const matCompassNeedleSouth = track(
    new THREE.MeshStandardMaterial({
      color: '#343b39',
      roughness: 0.38,
      metalness: 0.72,
    }),
  );
  const matTreeTrunk = track(
    new THREE.MeshStandardMaterial({
      color: '#7a5d43',
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  const matTreeFoliageA = track(
    new THREE.MeshStandardMaterial({
      color: '#6b8568',
      roughness: 0.82,
      metalness: 0.02,
    }),
  );
  const matTreeFoliageB = track(
    new THREE.MeshStandardMaterial({
      color: '#7d9877',
      roughness: 0.76,
      metalness: 0.02,
    }),
  );

  // =========================================================================
  // 1. MULTI-LAYER ARCHITECTURAL DRAFTING PLINTH (5-part composite base)
  // =========================================================================
  const plinthGroup = new THREE.Group();
  const boardW = 18.6;
  const boardD = 22.4;

  // Lower walnut/ebony architectural plinth base
  const lowerPlinthGeo = track(new THREE.BoxGeometry(boardW + 0.6, 0.46, boardD + 0.6));
  const lowerPlinth = new THREE.Mesh(lowerPlinthGeo, matPlinthRim);
  lowerPlinth.position.set(0, -0.35, 0.35);
  lowerPlinth.receiveShadow = true;
  plinthGroup.add(lowerPlinth);

  // Upper beveled vellum drafting surface sitting flush at y = 0
  const topBoardGeo = track(new THREE.BoxGeometry(boardW, 0.12, boardD));
  const topBoard = new THREE.Mesh(topBoardGeo, matPlinthTop);
  topBoard.position.set(0, -0.06, 0.35);
  topBoard.receiveShadow = true;
  plinthGroup.add(topBoard);

  // Brass inlay rule frame around the drafting sheet (4 beveled bars)
  const frameBarH = 0.03;
  const frameBarT = 0.08;
  const frameW = boardW - 0.85;
  const frameD = boardD - 0.85;
  const hBarGeo = track(new THREE.BoxGeometry(frameW + frameBarT, frameBarH, frameBarT));
  const vBarGeo = track(new THREE.BoxGeometry(frameBarT, frameBarH, frameD));

  const northBar = new THREE.Mesh(hBarGeo, matBrass);
  northBar.position.set(0, frameBarH / 2, 0.35 - frameD / 2);
  const southBar = new THREE.Mesh(hBarGeo, matBrass);
  southBar.position.set(0, frameBarH / 2, 0.35 + frameD / 2);
  const westBar = new THREE.Mesh(vBarGeo, matBrass);
  westBar.position.set(-frameW / 2, frameBarH / 2, 0.35);
  const eastBar = new THREE.Mesh(vBarGeo, matBrass);
  eastBar.position.set(frameW / 2, frameBarH / 2, 0.35);
  plinthGroup.add(northBar, southBar, westBar, eastBar);

  // Soft radial grounding shadow underneath the drafting plinth
  const contactMat = track(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );
  const contactGeo = track(new THREE.PlaneGeometry(boardW * 1.45, boardD * 1.45));
  const contactPlane = new THREE.Mesh(contactGeo, contactMat);
  contactPlane.rotation.x = -Math.PI / 2;
  contactPlane.position.set(0, -0.59, 0.35);
  plinthGroup.add(contactPlane);

  root.add(plinthGroup);

  // =========================================================================
  // 2. APPROACH ROADWAY ALONG TILTED AB (7-part composite road drawn below AB)
  // =========================================================================
  const roadGroup = new THREE.Group();
  const ptA = surveyToWorld(SURVEY_POINTS.A.x, SURVEY_POINTS.A.y, 0);
  const ptB = surveyToWorld(SURVEY_POINTS.B.x, SURVEY_POINTS.B.y, 0);
  const abDx = ptB.x - ptA.x;
  const abDz = ptB.z - ptA.z;
  const abLen = Math.hypot(abDx, abDz);
  const roadAngleY = -Math.atan2(abDz, abDx);
  const roadLen = abLen + 4.4;
  const roadWidth = 1.65;
  const localCenterZ = roadWidth / 2 + 0.16;

  // Position & orient road group along tilted edge AB (local +X along A->B, local +Z outward)
  roadGroup.position.set((ptA.x + ptB.x) / 2, 0, (ptA.z + ptB.z) / 2);
  roadGroup.rotation.y = roadAngleY;

  // Road foundation sub-base
  const roadSubGeo = track(new THREE.BoxGeometry(roadLen, 0.06, roadWidth + 0.44));
  const roadSub = new THREE.Mesh(roadSubGeo, matStoneBase);
  roadSub.position.set(0, 0.03, localCenterZ);
  roadSub.receiveShadow = true;
  roadGroup.add(roadSub);

  // Macadam asphalt road deck
  const roadDeckGeo = track(new THREE.BoxGeometry(roadLen - 0.06, 0.08, roadWidth));
  const roadDeck = new THREE.Mesh(roadDeckGeo, matRoadDeck);
  roadDeck.position.set(0, 0.07, localCenterZ);
  roadDeck.receiveShadow = true;
  roadGroup.add(roadDeck);

  // North & south raised stone kerbstones
  const kerbGeo = track(new THREE.BoxGeometry(roadLen, 0.13, 0.14));
  const northKerb = new THREE.Mesh(kerbGeo, matKerb);
  northKerb.position.set(0, 0.065, localCenterZ - roadWidth / 2 - 0.08);
  northKerb.castShadow = castShadows;
  northKerb.receiveShadow = true;

  const southKerb = new THREE.Mesh(kerbGeo, matKerb);
  southKerb.position.set(0, 0.065, localCenterZ + roadWidth / 2 + 0.08);
  southKerb.castShadow = castShadows;
  southKerb.receiveShadow = true;
  roadGroup.add(northKerb, southKerb);

  // Equal-area road cut alignment brass bollards along tilted AB kerb (K, L, M, N, O)
  const bollardGeo = track(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.055, 0.0),
        new THREE.Vector2(0.055, 0.04),
        new THREE.Vector2(0.038, 0.05),
        new THREE.Vector2(0.035, 0.16),
        new THREE.Vector2(0.046, 0.175),
        new THREE.Vector2(0.02, 0.2),
        new THREE.Vector2(0.0, 0.2),
      ],
      14,
    ),
  );
  const roadCuts = ['K', 'L', 'M', 'N', 'O'];
  const abUnitX = abDx / abLen;
  const abUnitZ = abDz / abLen;

  const buildBollardsForVersion = (version: PlanVersion): THREE.Group => {
    const grp = new THREE.Group();
    grp.name = `road-bollards-${version}`;
    const pts = SURVEY_PLANS[version].points;
    for (const cutId of roadCuts) {
      const wp = surveyToWorld(pts[cutId].x, pts[cutId].y, 0);
      const relX =
        (wp.x - roadGroup.position.x) * abUnitX +
        (wp.z - roadGroup.position.z) * abUnitZ;
      const bollard = new THREE.Mesh(bollardGeo, matBrass);
      bollard.position.set(relX, 0.13, localCenterZ - roadWidth / 2 - 0.08);
      bollard.castShadow = castShadows;
      grp.add(bollard);
    }
    return grp;
  };

  const v1BollardsGroup = buildBollardsForVersion('v1');
  const v2BollardsGroup = buildBollardsForVersion('v2');
  v1BollardsGroup.visible = true;
  v2BollardsGroup.visible = false;
  roadGroup.add(v1BollardsGroup, v2BollardsGroup);

  root.add(roadGroup);

  // =========================================================================
  // 3. COMPOSITE BRASS SURVEY BOUNDARY PILLARS AT A–J (4-part monument each)
  // =========================================================================
  const pillarsGroup = new THREE.Group();
  const pillarBaseGeo = track(new THREE.CylinderGeometry(0.11, 0.135, 0.08, 8));
  const pillarCollarGeo = track(new THREE.CylinderGeometry(0.08, 0.095, 0.06, 12));
  const pillarPinGeo = track(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.052, 0.0),
        new THREE.Vector2(0.042, 0.12),
        new THREE.Vector2(0.062, 0.145),
        new THREE.Vector2(0.058, 0.175),
        new THREE.Vector2(0.015, 0.21),
        new THREE.Vector2(0.0, 0.21),
      ],
      16,
    ),
  );
  const pillarCapRingGeo = track(new THREE.TorusGeometry(0.055, 0.011, 8, 16));
  pillarCapRingGeo.rotateX(Math.PI / 2);

  const primaryCorners = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  const pillarNodes: { group: THREE.Group; baseHeightOffset: number }[] = [];

  for (const id of primaryCorners) {
    const pt = SURVEY_POINTS[id];
    const wp = surveyToWorld(pt.x, pt.y, 0);
    const monument = new THREE.Group();
    monument.position.set(wp.x, 0.36, wp.z);

    const base = new THREE.Mesh(pillarBaseGeo, matStoneBase);
    base.position.y = 0.04;
    base.castShadow = castShadows;
    base.receiveShadow = true;

    const collar = new THREE.Mesh(pillarCollarGeo, matPlinthRim);
    collar.position.y = 0.11;
    collar.castShadow = castShadows;

    const pin = new THREE.Mesh(pillarPinGeo, matBrass);
    pin.position.y = 0.14;
    pin.castShadow = castShadows;

    const ring = new THREE.Mesh(pillarCapRingGeo, matBrass);
    ring.position.y = 0.295;

    monument.add(base, collar, pin, ring);
    pillarsGroup.add(monument);
    // Plot DEFG corners sit slightly higher
    const isInner = ['D', 'E', 'F', 'G'].includes(id);
    pillarNodes.push({ group: monument, baseHeightOffset: isInner ? 0.44 : 0.34 });
  }
  root.add(pillarsGroup);

  // =========================================================================
  // 4. COMPOSITE 3D BRASS COMPASS ROSE MEDALLION (6-part instrument)
  // =========================================================================
  const compassGroup = new THREE.Group();
  compassGroup.position.set(7.15, 0, -7.8);

  const compassPlinthGeo = track(new THREE.CylinderGeometry(1.18, 1.28, 0.14, 32));
  const compassPlinth = new THREE.Mesh(compassPlinthGeo, matPlinthRim);
  compassPlinth.position.y = 0.07;
  compassPlinth.castShadow = castShadows;
  compassPlinth.receiveShadow = true;

  const compassBezelGeo = track(new THREE.TorusGeometry(1.06, 0.07, 14, 48));
  compassBezelGeo.rotateX(Math.PI / 2);
  const compassBezel = new THREE.Mesh(compassBezelGeo, matBrass);
  compassBezel.position.y = 0.16;
  compassBezel.castShadow = castShadows;

  const compassDialGeo = track(new THREE.CylinderGeometry(1.02, 1.02, 0.04, 36));
  const compassDial = new THREE.Mesh(compassDialGeo, matCompassDial);
  compassDial.position.y = 0.15;
  compassDial.receiveShadow = true;

  // Dual-tone sculpted compass needle (pointing North = -Z)
  const northNeedleGeo = track(new THREE.ConeGeometry(0.11, 0.78, 4));
  northNeedleGeo.rotateX(-Math.PI / 2);
  const northNeedle = new THREE.Mesh(northNeedleGeo, matCompassNeedleNorth);
  northNeedle.position.set(0, 0.21, -0.39);
  northNeedle.scale.set(1, 0.32, 1);

  const southNeedleGeo = track(new THREE.ConeGeometry(0.11, 0.78, 4));
  southNeedleGeo.rotateX(Math.PI / 2);
  const southNeedle = new THREE.Mesh(southNeedleGeo, matCompassNeedleSouth);
  southNeedle.position.set(0, 0.21, 0.39);
  southNeedle.scale.set(1, 0.32, 1);

  const centerHubGeo = track(new THREE.CylinderGeometry(0.1, 0.13, 0.09, 16));
  const centerHub = new THREE.Mesh(centerHubGeo, matBrass);
  centerHub.position.y = 0.22;

  compassGroup.add(
    compassPlinth,
    compassBezel,
    compassDial,
    northNeedle,
    southNeedle,
    centerHub,
  );
  root.add(compassGroup);

  // =========================================================================
  // 5. ARCHITECTURAL SCALE MODEL TREES (5-part composite trees framing border)
  // =========================================================================
  const treesGroup = new THREE.Group();
  const treeFootGeo = track(new THREE.CylinderGeometry(0.24, 0.28, 0.05, 12));
  const treeTrunkGeo = track(new THREE.CylinderGeometry(0.055, 0.09, 0.56, 10));
  const canopyLowGeo = track(new THREE.DodecahedronGeometry(0.46, 1));
  const canopyMidGeo = track(new THREE.DodecahedronGeometry(0.36, 1));
  const canopyTopGeo = track(new THREE.DodecahedronGeometry(0.24, 1));

  const treeSpecs = [
    { x: -7.2, z: -6.9, s: 1.05, r: 0.4 },
    { x: -7.5, z: -5.4, s: 0.85, r: 1.7 },
    { x: -6.7, z: -8.3, s: 0.92, r: 2.5 },
    { x: -7.3, z: 3.9, s: 0.96, r: 0.9 },
    { x: -6.9, z: 5.3, s: 0.78, r: 2.1 },
    { x: 7.4, z: -4.2, s: 0.9, r: 1.2 },
    { x: 7.1, z: 4.5, s: 0.86, r: 3.1 },
  ];

  for (const spec of treeSpecs) {
    const t = new THREE.Group();
    t.position.set(spec.x, 0, spec.z);
    t.scale.setScalar(spec.s);
    t.rotation.y = spec.r;

    const foot = new THREE.Mesh(treeFootGeo, matStoneBase);
    foot.position.y = 0.025;
    foot.receiveShadow = true;

    const trunk = new THREE.Mesh(treeTrunkGeo, matTreeTrunk);
    trunk.position.y = 0.31;
    trunk.castShadow = castShadows;

    const low = new THREE.Mesh(canopyLowGeo, matTreeFoliageA);
    low.position.set(0, 0.72, 0);
    low.scale.set(1.05, 0.72, 1.05);
    low.castShadow = castShadows;
    low.receiveShadow = true;

    const mid = new THREE.Mesh(canopyMidGeo, matTreeFoliageB);
    mid.position.set(0.11, 1.0, -0.06);
    mid.scale.set(1.0, 0.78, 1.0);
    mid.castShadow = castShadows;

    const top = new THREE.Mesh(canopyTopGeo, matTreeFoliageA);
    top.position.set(-0.08, 1.24, 0.07);
    top.scale.set(1.0, 0.82, 1.0);
    top.castShadow = castShadows;

    t.add(foot, trunk, low, mid, top);
    treesGroup.add(t);
  }
  root.add(treesGroup);

  return {
    root,
    applyTheme(dark: boolean) {
      matPlinthTop.map = dark ? textures.draftingMatDark : textures.draftingMatLight;
      matPlinthTop.needsUpdate = true;
      matPlinthRim.color.set(dark ? '#232826' : '#5e4e3d');
      matBrass.color.set(dark ? '#d49b54' : '#b4823e');
      matStoneBase.color.set(dark ? '#383e3b' : '#d8cfc0');
      matRoadDeck.map = dark ? textures.roadAlbedoDark : textures.roadAlbedoLight;
      matRoadDeck.needsUpdate = true;
      matKerb.color.set(dark ? '#4c524f' : '#c9bfb0');
      matCompassDial.map = dark ? textures.compassDialDark : textures.compassDialLight;
      matCompassDial.needsUpdate = true;
      matTreeTrunk.color.set(dark ? '#5a4939' : '#7a5d43');
      matTreeFoliageA.color.set(dark ? '#3e5946' : '#6b8568');
      matTreeFoliageB.color.set(dark ? '#4d6c56' : '#7d9877');
    },
    setReliefScale(scale: number) {
      for (const item of pillarNodes) {
        item.group.position.y = item.baseHeightOffset * scale + 0.01;
      }
    },
    setPlanVersion(version: PlanVersion) {
      v1BollardsGroup.visible = version === 'v1';
      v2BollardsGroup.visible = version === 'v2';
    },
    dispose() {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
