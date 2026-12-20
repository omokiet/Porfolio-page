import * as THREE from 'three';
import type { ProjectItem } from '../constants';
import type { BackroomsAudio } from './audio';
import {
  LANDMARK_POSITIONS,
  LEVEL2_LANDMARKS,
  LEVEL37_LANDMARKS,
  LEVELS,
  PILLAR_HALF_SIZE,
  PROJECT_ANCHORS,
  getTileInLevel,
  isDeadEndInLevel,
  resolveLevelCollision,
} from './levels';
import type { LevelDefinition } from './levels';
import {
  createBackroomsTextures,
  createPortalTexture,
  createTapeLabelTexture,
  createTerminalPlaqueTexture,
  createWayfindingTexture,
} from './textures';
import type { TextureBundle } from './textures';
import type { CamcorderMode, InteractTarget, LevelId, MobileInputState, PlayerPose } from './types';

export interface SceneCallbacks {
  onHoverTarget: (target: InteractTarget | null) => void;
  onInteract: (target: InteractTarget) => void;
  onPointerLockChange: (locked: boolean) => void;
  onDeadEndChange: (insideDeadEnd: boolean) => void;
  onToggleMute: () => void;
  onToggleFlashlight: (enabled: boolean) => void;
  onToggleCamcorderMode: () => void;
  onToggleMinimap: () => void;
  onPoseChange: (pose: PlayerPose) => void;
  onContextLost: () => void;
}

const EYE_HEIGHT = 1.65;
const WALK_SPEED = 4.2;
const SPRINT_SPEED = 6.5;
const INTERACT_RANGE = 4.6;

export class BackroomsScene {
  private container: HTMLElement;
  private projects: readonly ProjectItem[];
  private audio: BackroomsAudio;
  private callbacks: SceneCallbacks;
  private reduceMotion: boolean;

  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private textures: TextureBundle;
  private raycaster: THREE.Raycaster;
  private centerNdc: THREE.Vector2;

  private levelGroup: THREE.Group;
  private currentLevel: LevelDefinition = LEVELS.level0;
  private collectedTapes: Set<string>;
  private camcorderMode: CamcorderMode = 'vhs';
  private lightsStabilized: boolean = false;

  private hemiLight: THREE.HemisphereLight | null = null;
  private flashlight: THREE.SpotLight | null = null;
  private flashlightOn: boolean = true;
  private dustPoints: THREE.Points | null = null;
  private waterMaterial: THREE.MeshStandardMaterial | null = null;
  private poolFloatProp: THREE.Group | null = null;

  private levelGeometries: THREE.BufferGeometry[] = [];
  private levelMaterials: THREE.Material[] = [];
  private levelTextures: THREE.Texture[] = [];
  private occluderMeshes: THREE.Object3D[] = [];
  private interactiveMeshes: THREE.Object3D[] = [];
  private flickerLights: { light: THREE.PointLight; base: number; phase: number }[] = [];
  private serverLeds: THREE.MeshBasicMaterial[] = [];
  private tapeMeshes = new Map<string, THREE.Group>();

  private keys = new Set<string>();
  private mobileInput: MobileInputState = { moveX: 0, moveY: 0, sprint: false };
  private posX: number = LEVELS.level0.spawn.x;
  private posZ: number = LEVELS.level0.spawn.z;
  private yaw: number = LEVELS.level0.spawn.yaw;
  private pitch: number = -0.04;
  private dropOffset: number = 0.85;
  private bobPhase: number = 0;
  private lastStepSign: number = 1;

  private lastReportedX: number = 0;
  private lastReportedZ: number = 0;
  private lastReportedYaw: number = 0;

  private paused: boolean = false;
  private pointerLocked: boolean = false;
  private dragging: boolean = false;
  private lastDragX: number = 0;
  private lastDragY: number = 0;
  private dragMovedDist: number = 0;
  private lastLockFailAt: number = 0;

  private currentHover: InteractTarget | null = null;
  private currentHoverKey: string = '';
  private inDeadEnd: boolean = false;

  private rafId: number | null = null;
  private lastFrameAt: number = 0;
  private disposed: boolean = false;

  private boundResize: () => void;
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundPointerLockChange: () => void;
  private boundPointerLockError: () => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundMouseDown: (e: MouseEvent) => void;
  private boundMouseUp: (e: MouseEvent) => void;
  private boundTouchStart: (e: TouchEvent) => void;
  private boundTouchMove: (e: TouchEvent) => void;
  private boundTouchEnd: () => void;
  private boundContextLost: (e: Event) => void;

  constructor(
    container: HTMLElement,
    projects: readonly ProjectItem[],
    audio: BackroomsAudio,
    callbacks: SceneCallbacks,
    reduceMotion: boolean,
    initialCollectedTapes: readonly string[] = []
  ) {
    this.container = container;
    this.projects = projects;
    this.audio = audio;
    this.callbacks = callbacks;
    this.reduceMotion = reduceMotion;
    this.collectedTapes = new Set(initialCollectedTapes);
    if (reduceMotion) {
      this.dropOffset = 0;
    }

    this.scene = new THREE.Scene();
    this.levelGroup = new THREE.Group();
    this.scene.add(this.levelGroup);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(68, width / height, 0.1, 55);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    container.appendChild(this.renderer.domElement);

    this.textures = createBackroomsTextures();
    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = INTERACT_RANGE;
    this.centerNdc = new THREE.Vector2(0, 0);

    this.buildFlashlight();
    this.loadLevel('level0');

    this.boundResize = this.handleResize.bind(this);
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundPointerLockChange = this.handlePointerLockChange.bind(this);
    this.boundPointerLockError = this.handlePointerLockError.bind(this);
    this.boundMouseMove = this.handleMouseMove.bind(this);
    this.boundMouseDown = this.handleMouseDown.bind(this);
    this.boundMouseUp = this.handleMouseUp.bind(this);
    this.boundTouchStart = this.handleTouchStart.bind(this);
    this.boundTouchMove = this.handleTouchMove.bind(this);
    this.boundTouchEnd = this.handleTouchEnd.bind(this);
    this.boundContextLost = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextLost();
    };

    window.addEventListener('resize', this.boundResize);
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    document.addEventListener('pointerlockchange', this.boundPointerLockChange);
    document.addEventListener('pointerlockerror', this.boundPointerLockError);
    window.addEventListener('mousemove', this.boundMouseMove);
    this.renderer.domElement.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('mouseup', this.boundMouseUp);
    this.renderer.domElement.addEventListener('touchstart', this.boundTouchStart, { passive: true });
    this.renderer.domElement.addEventListener('touchmove', this.boundTouchMove, { passive: true });
    this.renderer.domElement.addEventListener('touchend', this.boundTouchEnd);
    this.renderer.domElement.addEventListener('webglcontextlost', this.boundContextLost);

    this.lastFrameAt = performance.now();
    this.loop(this.lastFrameAt);
  }

  private trackGeometry<T extends THREE.BufferGeometry>(geo: T): T {
    this.levelGeometries.push(geo);
    return geo;
  }

  private trackMaterial<T extends THREE.Material>(mat: T): T {
    this.levelMaterials.push(mat);
    return mat;
  }

  private trackLevelTexture<T extends THREE.Texture>(tex: T): T {
    this.levelTextures.push(tex);
    return tex;
  }

  private tagInteractive(root: THREE.Object3D, target: InteractTarget): void {
    root.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.userData.interactTarget = target;
        this.interactiveMeshes.push(child);
      }
    });
  }

  private buildFlashlight(): void {
    const spot = new THREE.SpotLight('#fff6d2', 7.5, 16, 0.46, 0.72, 1.4);
    spot.position.set(0.14, -0.08, 0.05);
    spot.target.position.set(0, -0.05, -6);
    this.camera.add(spot);
    this.camera.add(spot.target);
    this.flashlight = spot;
  }

  private clearLevel(): void {
    this.levelGroup.clear();
    this.occluderMeshes = [];
    this.interactiveMeshes = [];
    this.flickerLights = [];
    this.serverLeds = [];
    this.tapeMeshes.clear();
    this.dustPoints = null;
    this.waterMaterial = null;
    this.poolFloatProp = null;
    this.hemiLight = null;
    this.currentHover = null;
    this.currentHoverKey = '';
    this.callbacks.onHoverTarget(null);

    for (const geo of this.levelGeometries) geo.dispose();
    for (const mat of this.levelMaterials) mat.dispose();
    for (const tex of this.levelTextures) tex.dispose();
    this.levelGeometries = [];
    this.levelMaterials = [];
    this.levelTextures = [];
  }

  loadLevel(levelId: LevelId): void {
    this.clearLevel();

    const level = LEVELS[levelId];
    this.currentLevel = level;
    this.posX = level.spawn.x;
    this.posZ = level.spawn.z;
    this.yaw = level.spawn.yaw;
    this.pitch = -0.03;
    this.dropOffset = this.reduceMotion ? 0 : 0.45;
    this.inDeadEnd = false;
    this.callbacks.onDeadEndChange(false);

    this.audio.setEnvironment(level.audioMode);
    this.applySceneAtmosphere();

    this.buildShellGeometry(level);
    this.buildPortals(level);
    this.buildTapes(level);
    this.buildArcades(level);

    if (level.id === 'level0') {
      this.buildLevel0Landmarks(level);
      this.buildDust(level, '#f7e6a1');
    } else if (level.id === 'level2') {
      this.buildLevel2Landmarks(level);
      this.buildDust(level, '#9da6a8');
    } else {
      this.buildLevel37Landmarks(level);
    }

    this.lastReportedX = this.posX;
    this.lastReportedZ = this.posZ;
    this.lastReportedYaw = this.yaw;
    this.callbacks.onPoseChange({ x: this.posX, z: this.posZ, yaw: this.yaw });
  }

  private applySceneAtmosphere(): void {
    const level = this.currentLevel;
    if (this.camcorderMode === 'async' && level.id === 'level0') {
      this.scene.background = new THREE.Color('#0c1715');
      this.scene.fog = new THREE.FogExp2('#0e1b18', 0.062);
      if (this.hemiLight) {
        this.hemiLight.color.set('#b4ede2');
        this.hemiLight.groundColor.set('#1b332d');
      }
    } else {
      this.scene.background = new THREE.Color(level.bgHex);
      this.scene.fog = new THREE.FogExp2(level.fogHex, level.fogDensity);
      if (this.hemiLight) {
        this.hemiLight.color.set(level.hemiSkyHex);
        this.hemiLight.groundColor.set(level.hemiGroundHex);
      }
    }
  }

  private buildShellGeometry(level: LevelDefinition): void {
    const t = level.tileSize;
    const h = level.wallHeight;
    const worldW = level.cols * t;
    const worldD = level.rows * t;

    const hemi = new THREE.HemisphereLight(
      level.hemiSkyHex,
      level.hemiGroundHex,
      level.hemiIntensity
    );
    this.levelGroup.add(hemi);
    this.hemiLight = hemi;

    const floorMap =
      level.id === 'level2'
        ? this.textures.concrete
        : level.id === 'level37'
        ? this.textures.poolTile
        : this.textures.carpet;
    const floorBump =
      level.id === 'level2'
        ? this.textures.concreteBump
        : level.id === 'level37'
        ? this.textures.poolTileBump
        : this.textures.carpetBump;

    const floorGeo = this.trackGeometry(new THREE.PlaneGeometry(worldW, worldD));
    const floorMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        map: floorMap,
        bumpMap: floorBump,
        bumpScale: 0.03,
        roughness: level.id === 'level37' ? 0.35 : 0.92,
        metalness: 0.03,
      })
    );
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(worldW / 2, 0, worldD / 2);
    this.levelGroup.add(floor);

    if (level.id === 'level37') {
      const waterGeo = this.trackGeometry(new THREE.PlaneGeometry(worldW - t * 2, worldD - t * 2));
      const waterMat = this.trackMaterial(
        new THREE.MeshStandardMaterial({
          map: this.textures.waterCaustics,
          color: '#7ceef5',
          transparent: true,
          opacity: 0.62,
          roughness: 0.12,
          metalness: 0.22,
        })
      );
      this.waterMaterial = waterMat;
      const water = new THREE.Mesh(waterGeo, waterMat);
      water.rotation.x = -Math.PI / 2;
      water.position.set(worldW / 2, 0.08, worldD / 2);
      this.levelGroup.add(water);
    }

    const ceilingMap =
      level.id === 'level2'
        ? this.textures.concrete
        : level.id === 'level37'
        ? this.textures.poolTile
        : this.textures.ceiling;
    const ceilingBump =
      level.id === 'level2'
        ? this.textures.concreteBump
        : level.id === 'level37'
        ? this.textures.poolTileBump
        : this.textures.ceilingBump;

    const ceilingGeo = this.trackGeometry(new THREE.PlaneGeometry(worldW, worldD));
    const ceilingMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        map: ceilingMap,
        bumpMap: ceilingBump,
        bumpScale: 0.035,
        roughness: 0.85,
      })
    );
    const ceiling = new THREE.Mesh(ceilingGeo, ceilingMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(worldW / 2, h, worldD / 2);
    this.levelGroup.add(ceiling);

    const wallCoords: { x: number; z: number }[] = [];
    const pillarCoords: { x: number; z: number }[] = [];
    const lightCoords: { x: number; z: number }[] = [];

    for (let row = 0; row < level.rows; row++) {
      for (let col = 0; col < level.cols; col++) {
        const tile = getTileInLevel(level, col, row);
        const cx = (col + 0.5) * t;
        const cz = (row + 0.5) * t;
        if (tile === '#') {
          wallCoords.push({ x: cx, z: cz });
        } else {
          if (tile === 'P') pillarCoords.push({ x: cx, z: cz });
          if (tile === '?' || (row % 2 === 0 && col % 2 === 0 && tile === '.')) {
            lightCoords.push({ x: cx, z: cz });
          }
        }
      }
    }

    const wallMap =
      level.id === 'level2'
        ? this.textures.concrete
        : level.id === 'level37'
        ? this.textures.poolTile
        : this.textures.wallpaper;
    const wallBump =
      level.id === 'level2'
        ? this.textures.concreteBump
        : level.id === 'level37'
        ? this.textures.poolTileBump
        : this.textures.wallpaperBump;

    const wallMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        map: wallMap,
        bumpMap: wallBump,
        bumpScale: 0.035,
        roughness: level.id === 'level37' ? 0.38 : 0.86,
        metalness: 0.02,
      })
    );

    const wallGeo = this.trackGeometry(new THREE.BoxGeometry(t, h, t));
    const wallInst = new THREE.InstancedMesh(wallGeo, wallMat, wallCoords.length);
    const dummy = new THREE.Object3D();
    wallCoords.forEach((pos, idx) => {
      dummy.position.set(pos.x, h / 2, pos.z);
      dummy.updateMatrix();
      wallInst.setMatrixAt(idx, dummy.matrix);
    });
    wallInst.instanceMatrix.needsUpdate = true;
    wallInst.computeBoundingSphere();
    this.levelGroup.add(wallInst);
    this.occluderMeshes.push(wallInst);

    if (pillarCoords.length > 0) {
      const pillarGeo = this.trackGeometry(
        new THREE.BoxGeometry(PILLAR_HALF_SIZE * 2, h, PILLAR_HALF_SIZE * 2)
      );
      const pillarInst = new THREE.InstancedMesh(pillarGeo, wallMat, pillarCoords.length);
      pillarCoords.forEach((pos, idx) => {
        dummy.position.set(pos.x, h / 2, pos.z);
        dummy.updateMatrix();
        pillarInst.setMatrixAt(idx, dummy.matrix);
      });
      pillarInst.instanceMatrix.needsUpdate = true;
      pillarInst.computeBoundingSphere();
      this.levelGroup.add(pillarInst);
      this.occluderMeshes.push(pillarInst);
    }

    if (lightCoords.length > 0) {
      const panelGeo = this.trackGeometry(
        new THREE.BoxGeometry(level.id === 'level37' ? 2.1 : 1.3, 0.06, level.id === 'level37' ? 2.1 : 0.65)
      );
      const panelMat = this.trackMaterial(
        level.id === 'level37'
          ? new THREE.MeshBasicMaterial({ color: '#ecfcff' })
          : new THREE.MeshBasicMaterial({ map: this.textures.fluorescent })
      );
      const panelInst = new THREE.InstancedMesh(panelGeo, panelMat, lightCoords.length);
      lightCoords.forEach((pos, idx) => {
        dummy.position.set(pos.x, h - 0.03, pos.z);
        dummy.updateMatrix();
        panelInst.setMatrixAt(idx, dummy.matrix);
      });
      panelInst.instanceMatrix.needsUpdate = true;
      this.levelGroup.add(panelInst);
    }
  }

  private buildDust(level: LevelDefinition, colorHex: string): void {
    if (this.reduceMotion) return;
    const count = 140;
    const positions = new Float32Array(count * 3);
    const maxW = (level.cols - 2) * level.tileSize;
    const maxD = (level.rows - 2) * level.tileSize;

    for (let i = 0; i < count; i++) {
      positions[i * 3] = level.tileSize + Math.random() * maxW;
      positions[i * 3 + 1] = 0.25 + Math.random() * (level.wallHeight - 0.5);
      positions[i * 3 + 2] = level.tileSize + Math.random() * maxD;
    }

    const geo = this.trackGeometry(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = this.trackMaterial(
      new THREE.PointsMaterial({
        color: colorHex,
        size: 0.032,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      })
    );

    const points = new THREE.Points(geo, mat);
    this.levelGroup.add(points);
    this.dustPoints = points;
  }

  private buildPortals(level: LevelDefinition): void {
    const frameMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({ color: '#1b1d1e', roughness: 0.5, metalness: 0.5 })
    );
    const frameGeo = this.trackGeometry(new THREE.BoxGeometry(1.48, 2.38, 0.14));
    const doorGeo = this.trackGeometry(new THREE.PlaneGeometry(1.22, 2.18));

    for (const portal of level.portals) {
      const group = new THREE.Group();
      group.position.set(portal.x, 1.19, portal.z);
      group.rotation.y = portal.yaw;

      const frame = new THREE.Mesh(frameGeo, frameMat);
      group.add(frame);

      const labelTex = this.trackLevelTexture(
        createPortalTexture(
          portal.targetLevel.toUpperCase(),
          'ENTER THRESHOLD',
          portal.accentHex
        )
      );
      const plane = new THREE.Mesh(
        doorGeo,
        this.trackMaterial(new THREE.MeshBasicMaterial({ map: labelTex }))
      );
      plane.position.z = 0.08;
      group.add(plane);

      const pt = new THREE.PointLight(portal.accentHex, 4.5, 8, 1.6);
      pt.position.set(0, 0.3, 0.8);
      group.add(pt);

      this.levelGroup.add(group);
      this.tagInteractive(group, {
        kind: 'portal',
        targetLevel: portal.targetLevel,
        labelKey: portal.targetLevel,
      });
    }
  }

  private buildTapes(level: LevelDefinition): void {
    const bodyGeo = this.trackGeometry(new THREE.BoxGeometry(0.42, 0.08, 0.28));
    const labelGeo = this.trackGeometry(new THREE.PlaneGeometry(0.36, 0.18));

    for (const tape of level.tapes) {
      if (this.collectedTapes.has(tape.id)) continue;

      const group = new THREE.Group();
      group.position.set(tape.x, 0.32, tape.z);
      group.rotation.y = tape.yaw;

      const body = new THREE.Mesh(
        bodyGeo,
        this.trackMaterial(new THREE.MeshStandardMaterial({ color: '#1b1b18', roughness: 0.6 }))
      );
      group.add(body);

      const labelTex = this.trackLevelTexture(createTapeLabelTexture(tape.id));
      const label = new THREE.Mesh(
        labelGeo,
        this.trackMaterial(new THREE.MeshBasicMaterial({ map: labelTex }))
      );
      label.rotation.x = -Math.PI / 2;
      label.position.y = 0.042;
      group.add(label);

      const glow = new THREE.PointLight('#FFB000', 2.4, 3.6, 1.8);
      glow.position.y = 0.32;
      group.add(glow);

      this.levelGroup.add(group);
      this.tapeMeshes.set(tape.id, group);
      this.tagInteractive(group, { kind: 'tape', tapeId: tape.id });
    }
  }

  removeTapeMesh(tapeId: string): void {
    this.collectedTapes.add(tapeId);
    const mesh = this.tapeMeshes.get(tapeId);
    if (mesh) {
      this.levelGroup.remove(mesh);
      this.interactiveMeshes = this.interactiveMeshes.filter(
        (m) => m.userData.interactTarget?.tapeId !== tapeId
      );
      this.tapeMeshes.delete(tapeId);
    }
  }

  setLightsStabilized(stabilized: boolean): void {
    this.lightsStabilized = stabilized;
    if (stabilized) {
      for (const entry of this.flickerLights) {
        entry.light.intensity = entry.base;
      }
    }
  }

  private buildLevel0Landmarks(level: LevelDefinition): void {
    const t = level.tileSize;
    const h = level.wallHeight;
    const loader = new THREE.TextureLoader();

    const keyLights = [
      { x: 2.5 * t, z: 2.5 * t, base: 11.5, flicker: false },
      { x: 2.5 * t, z: 7.2 * t, base: 10.5, flicker: false },
      { x: 3.0 * t, z: 10.8 * t, base: 10.0, flicker: false },
      { x: 8.8 * t, z: 2.5 * t, base: 14.5, flicker: true },
      { x: 8.8 * t, z: 6.5 * t, base: 13.5, flicker: false },
      { x: 8.8 * t, z: 10.5 * t, base: 14.5, flicker: false },
      { x: 13.0 * t, z: 2.5 * t, base: 9.0, flicker: true },
      { x: 13.5 * t, z: 8.5 * t, base: 4.0, flicker: true },
    ];
    keyLights.forEach((cfg, idx) => {
      const pt = new THREE.PointLight('#fff0b5', cfg.base, 14, 1.6);
      pt.position.set(cfg.x, h - 0.25, cfg.z);
      this.levelGroup.add(pt);
      if (cfg.flicker) {
        this.flickerLights.push({ light: pt, base: cfg.base, phase: idx * 2.1 });
      }
    });

    const signGeo = this.trackGeometry(new THREE.PlaneGeometry(1.15, 0.43));
    const signs = [
      { label: 'PROJECTS', arrow: '->', x: 5 * t - 0.03, y: 1.78, z: 2.3 * t, yaw: -Math.PI / 2 },
      { label: 'SKILLS', arrow: 'v', x: 3.5 * t, y: 1.78, z: 5 * t - 0.03, yaw: Math.PI },
      { label: 'BREACH', arrow: 'v', x: 13.5 * t, y: 1.85, z: 6 * t + 0.03, yaw: 0 },
    ];
    for (const s of signs) {
      const tex = this.trackLevelTexture(createWayfindingTexture(s.label, s.arrow));
      const mesh = new THREE.Mesh(
        signGeo,
        this.trackMaterial(new THREE.MeshBasicMaterial({ map: tex }))
      );
      mesh.position.set(s.x, s.y, s.z);
      mesh.rotation.y = s.yaw;
      this.levelGroup.add(mesh);
    }

    const woodMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({ color: '#614829', roughness: 0.72 })
    );
    const darkMetalMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({ color: '#242420', roughness: 0.55, metalness: 0.45 })
    );
    const beigePlasticMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({ color: '#b8b093', roughness: 0.65 })
    );

    // 1. About Workstation
    const deskGroup = new THREE.Group();
    deskGroup.position.set(LANDMARK_POSITIONS.aboutDesk.x, 0, LANDMARK_POSITIONS.aboutDesk.z);
    deskGroup.rotation.y = LANDMARK_POSITIONS.aboutDesk.yaw;

    const deskTop = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(1.7, 0.07, 0.88)),
      woodMat
    );
    deskTop.position.y = 0.76;
    deskGroup.add(deskTop);

    const legGeo = this.trackGeometry(new THREE.BoxGeometry(0.06, 0.74, 0.06));
    for (const [lx, lz] of [
      [-0.78, -0.36],
      [-0.78, 0.36],
      [0.78, -0.36],
      [0.78, 0.36],
    ]) {
      const leg = new THREE.Mesh(legGeo, darkMetalMat);
      leg.position.set(lx, 0.37, lz);
      deskGroup.add(leg);
    }

    const drawerBox = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(0.46, 0.58, 0.74)),
      this.trackMaterial(new THREE.MeshStandardMaterial({ color: '#453520', roughness: 0.8 }))
    );
    drawerBox.position.set(-0.52, 0.44, 0);
    deskGroup.add(drawerBox);

    const monitorStand = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(0.48, 0.08, 0.42)),
      beigePlasticMat
    );
    monitorStand.position.set(0.04, 0.83, -0.14);
    deskGroup.add(monitorStand);

    const monitorCase = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(0.96, 0.64, 0.36)),
      beigePlasticMat
    );
    monitorCase.position.set(0.04, 1.18, -0.14);
    deskGroup.add(monitorCase);

    const aboutPlaqueTex = this.trackLevelTexture(
      createTerminalPlaqueTexture(
        'A-SYNC // PERSONNEL DOSSIER',
        'CAO VO TUAN KIET',
        [
          'ROLE   : DevOps / Backend Engineer',
          'SCHOOL : HCMUE (2023 - 2027)',
          'FILES  : cv-devops.pdf | cv-backend.pdf',
          'GAME   : Arcade Cabinet in Main Hall',
        ],
        '#D4B450'
      )
    );
    const monitorScreen = new THREE.Mesh(
      this.trackGeometry(new THREE.PlaneGeometry(0.84, 0.52)),
      this.trackMaterial(new THREE.MeshBasicMaterial({ map: aboutPlaqueTex }))
    );
    monitorScreen.position.set(0.04, 1.18, 0.045);
    deskGroup.add(monitorScreen);

    const keyboard = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(0.54, 0.03, 0.2)),
      beigePlasticMat
    );
    keyboard.position.set(0.04, 0.81, 0.21);
    keyboard.rotation.x = 0.08;
    deskGroup.add(keyboard);

    const folderMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({ color: '#d4b450', roughness: 0.85 })
    );
    const folderA = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(0.28, 0.02, 0.36)),
      folderMat
    );
    folderA.position.set(-0.56, 0.805, 0.14);
    folderA.rotation.y = 0.22;
    deskGroup.add(folderA);

    const lampShade = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(0.22, 0.09, 0.14)),
      this.trackMaterial(new THREE.MeshBasicMaterial({ color: '#4AF626' }))
    );
    lampShade.position.set(0.58, 1.15, -0.12);
    deskGroup.add(lampShade);

    const deskLampLight = new THREE.PointLight('#9eff8f', 2.4, 4.5, 1.8);
    deskLampLight.position.set(0.55, 1.08, 0.05);
    deskGroup.add(deskLampLight);

    this.levelGroup.add(deskGroup);
    this.tagInteractive(deskGroup, { kind: 'about' });

    // 2. ASYNC Server & Breaker Rack
    const rackGroup = new THREE.Group();
    rackGroup.position.set(LANDMARK_POSITIONS.skillsRack.x, 0, LANDMARK_POSITIONS.skillsRack.z);
    rackGroup.rotation.y = LANDMARK_POSITIONS.skillsRack.yaw;

    const rackCabinet = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(1.18, 2.28, 0.72)),
      this.trackMaterial(new THREE.MeshStandardMaterial({ color: '#17191a', roughness: 0.52, metalness: 0.48 }))
    );
    rackCabinet.position.y = 1.14;
    rackGroup.add(rackCabinet);

    const bladeGeo = this.trackGeometry(new THREE.BoxGeometry(0.98, 0.15, 0.06));
    const bladeMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({ color: '#262b2d', roughness: 0.45, metalness: 0.6 })
    );
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(bladeGeo, bladeMat);
      blade.position.set(0, 0.34 + b * 0.21, 0.35);
      rackGroup.add(blade);
    }

    const hazardStrip = new THREE.Mesh(
      this.trackGeometry(new THREE.PlaneGeometry(1.5, 0.28)),
      this.trackMaterial(new THREE.MeshStandardMaterial({ map: this.textures.hazardTape, roughness: 0.85 }))
    );
    hazardStrip.rotation.x = -Math.PI / 2;
    hazardStrip.position.set(0, 0.012, 0.55);
    rackGroup.add(hazardStrip);

    const rackTex = this.trackLevelTexture(
      createTerminalPlaqueTexture(
        'ASYNC // SYS_STACK & BREAKER',
        'SKILLS & TECH RACK',
        [
          'BACKEND : Go · Python · FastAPI · Rust',
          'DEVOPS  : Docker · K8s · Terraform',
          'OBSERVE : Prometheus · Grafana · Loki',
          'PUZZLE  : Sync 3 breakers to fix lights',
        ],
        '#4AF626'
      )
    );
    const rackScreen = new THREE.Mesh(
      this.trackGeometry(new THREE.PlaneGeometry(0.94, 0.6)),
      this.trackMaterial(new THREE.MeshBasicMaterial({ map: rackTex }))
    );
    rackScreen.position.set(0, 1.62, 0.37);
    rackGroup.add(rackScreen);

    const ledGeo = this.trackGeometry(new THREE.BoxGeometry(0.06, 0.04, 0.02));
    for (let i = 0; i < 6; i++) {
      const ledMat = this.trackMaterial(
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#4AF626' : '#FFB000' })
      );
      this.serverLeds.push(ledMat);
      const led = new THREE.Mesh(ledGeo, ledMat);
      led.position.set(-0.32 + i * 0.13, 1.15, 0.37);
      rackGroup.add(led);
    }

    this.levelGroup.add(rackGroup);
    this.tagInteractive(rackGroup, { kind: 'skills' });

    // 3. Project Surveillance Corridor
    const frameGeo = this.trackGeometry(new THREE.BoxGeometry(2.04, 1.36, 0.09));
    const frameMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({ color: '#1b1a14', roughness: 0.55, metalness: 0.35 })
    );
    const screenGeo = this.trackGeometry(new THREE.PlaneGeometry(1.86, 1.18));
    const conduitGeo = this.trackGeometry(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 6));
    const statusDotGeo = this.trackGeometry(new THREE.BoxGeometry(0.09, 0.05, 0.04));

    PROJECT_ANCHORS.forEach((anchor) => {
      const proj = this.projects.find((p) => p.id === anchor.projectId);
      if (!proj) return;

      const projGroup = new THREE.Group();
      projGroup.position.set(anchor.x, 1.65, anchor.z);
      projGroup.rotation.y = anchor.yaw;

      projGroup.add(new THREE.Mesh(frameGeo, frameMat));

      const conduit = new THREE.Mesh(conduitGeo, darkMetalMat);
      conduit.position.set(0, 1.0, 0.01);
      projGroup.add(conduit);

      const statusLed = new THREE.Mesh(
        statusDotGeo,
        this.trackMaterial(
          new THREE.MeshBasicMaterial({
            color: proj.status === 'completed' ? '#4AF626' : '#FFB000',
          })
        )
      );
      statusLed.position.set(0.84, -0.63, 0.04);
      projGroup.add(statusLed);

      const fallbackTex = this.trackLevelTexture(
        createTerminalPlaqueTexture(
          `PROJECT #0${proj.id} // ${proj.category}`,
          proj.title,
          proj.placeholderMeta
            ? proj.placeholderMeta.lines
            : [proj.subtitle, `STACK: ${proj.tags.slice(0, 4).join(' · ')}`],
          proj.status === 'completed' ? '#4AF626' : '#FFB000'
        )
      );

      const screenMat = this.trackMaterial(new THREE.MeshBasicMaterial({ map: fallbackTex }));
      if (proj.image) {
        loader.load(proj.image, (loadedTex) => {
          if (this.disposed || this.currentLevel.id !== 'level0') {
            loadedTex.dispose();
            return;
          }
          loadedTex.colorSpace = THREE.SRGBColorSpace;
          this.trackLevelTexture(loadedTex);
          screenMat.map = loadedTex;
          screenMat.needsUpdate = true;
        });
      }

      const screen = new THREE.Mesh(screenGeo, screenMat);
      screen.position.z = 0.05;
      projGroup.add(screen);

      this.levelGroup.add(projGroup);
      this.tagInteractive(projGroup, { kind: 'project', projectId: proj.id });
    });

    // 4. Certificates Archive Pinboard
    const certGroup = new THREE.Group();
    certGroup.position.set(
      LANDMARK_POSITIONS.certificatesBoard.x,
      1.65,
      LANDMARK_POSITIONS.certificatesBoard.z
    );
    certGroup.rotation.y = LANDMARK_POSITIONS.certificatesBoard.yaw;

    certGroup.add(new THREE.Mesh(this.trackGeometry(new THREE.BoxGeometry(2.44, 1.52, 0.08)), woodMat));

    const corkBoard = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(2.26, 1.34, 0.03)),
      this.trackMaterial(new THREE.MeshStandardMaterial({ color: '#7a5c38', roughness: 0.92 }))
    );
    corkBoard.position.z = 0.035;
    certGroup.add(corkBoard);

    const certTex = this.trackLevelTexture(
      createTerminalPlaqueTexture(
        'ARCHIVE // CREDENTIALS',
        'CERTIFICATES & AWARDS',
        [
          '01. Google Cloud & AI Certifications (2025)',
          '02. AWS DevOps Fundamentals (2025)',
          '03. Gemini Certified Student (2025)',
          '04. Hackathon Open Source Prize (2025)',
        ],
        '#D4B450'
      )
    );
    const certPlane = new THREE.Mesh(
      this.trackGeometry(new THREE.PlaneGeometry(1.75, 1.06)),
      this.trackMaterial(new THREE.MeshBasicMaterial({ map: certTex }))
    );
    certPlane.position.z = 0.058;
    certGroup.add(certPlane);

    this.levelGroup.add(certGroup);
    this.tagInteractive(certGroup, { kind: 'certificates' });

    // 5. EXIT Door
    this.buildExitDoor(LANDMARK_POSITIONS.exitDoor.x, LANDMARK_POSITIONS.exitDoor.z, LANDMARK_POSITIONS.exitDoor.yaw);
  }

  private buildArcades(level: LevelDefinition): void {
    const bodyMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({ color: '#16181c', roughness: 0.48, metalness: 0.35 })
    );
    const deckMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({ color: '#24272d', roughness: 0.55 })
    );
    const bodyGeo = this.trackGeometry(new THREE.BoxGeometry(0.84, 1.12, 0.72));
    const hoodGeo = this.trackGeometry(new THREE.BoxGeometry(0.84, 0.68, 0.52));
    const deckGeo = this.trackGeometry(new THREE.BoxGeometry(0.84, 0.1, 0.34));
    const screenGeo = this.trackGeometry(new THREE.PlaneGeometry(0.66, 0.46));
    const marqueeGeo = this.trackGeometry(new THREE.PlaneGeometry(0.74, 0.18));
    const stickGeo = this.trackGeometry(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 8));
    const btnGeo = this.trackGeometry(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 8));

    for (const arcade of level.arcades) {
      const group = new THREE.Group();
      group.position.set(arcade.x, 0, arcade.z);
      group.rotation.y = arcade.yaw;

      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = 0.56;
      group.add(body);

      const hood = new THREE.Mesh(hoodGeo, bodyMat);
      hood.position.set(0, 1.46, -0.09);
      group.add(hood);

      const deck = new THREE.Mesh(deckGeo, deckMat);
      deck.position.set(0, 1.08, 0.24);
      deck.rotation.x = 0.14;
      group.add(deck);

      const stick = new THREE.Mesh(
        stickGeo,
        this.trackMaterial(new THREE.MeshBasicMaterial({ color: '#FF2A2A' }))
      );
      stick.position.set(-0.18, 1.18, 0.26);
      group.add(stick);

      const btnMat = this.trackMaterial(new THREE.MeshBasicMaterial({ color: arcade.accentHex }));
      const btnA = new THREE.Mesh(btnGeo, btnMat);
      btnA.position.set(0.12, 1.14, 0.28);
      group.add(btnA);
      const btnB = new THREE.Mesh(btnGeo, btnMat);
      btnB.position.set(0.22, 1.14, 0.25);
      group.add(btnB);

      const screenTex = this.trackLevelTexture(
        createTerminalPlaqueTexture(
          arcade.subtitle,
          arcade.title,
          ['ARCADE CABINET ONLINE', 'PRESS [E] OR CLICK TO PLAY', 'HIGH SCORE TRACKED LOCALLY'],
          arcade.accentHex
        )
      );
      const screen = new THREE.Mesh(
        screenGeo,
        this.trackMaterial(new THREE.MeshBasicMaterial({ map: screenTex }))
      );
      screen.position.set(0, 1.38, 0.175);
      screen.rotation.x = -0.14;
      group.add(screen);

      const marquee = new THREE.Mesh(
        marqueeGeo,
        this.trackMaterial(new THREE.MeshBasicMaterial({ color: arcade.accentHex }))
      );
      marquee.position.set(0, 1.72, 0.176);
      group.add(marquee);

      const glow = new THREE.PointLight(arcade.accentHex, 2.8, 5.5, 1.6);
      glow.position.set(0, 1.65, 0.58);
      group.add(glow);

      this.levelGroup.add(group);
      this.tagInteractive(group, { kind: 'arcade', game: arcade.game });
    }
  }

  private buildLevel2Landmarks(level: LevelDefinition): void {
    const t = level.tileSize;
    const h = level.wallHeight;
    const worldW = level.cols * t;

    const pipeMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({ color: '#5c6469', roughness: 0.42, metalness: 0.72 })
    );
    const pipeGeo = this.trackGeometry(new THREE.CylinderGeometry(0.11, 0.11, worldW - t * 2, 10));

    for (const rowCenter of [1.3, 1.7, 3.3, 3.7, 5.3, 5.7]) {
      const pipe = new THREE.Mesh(pipeGeo, pipeMat);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(worldW / 2, h - 0.35, rowCenter * t);
      this.levelGroup.add(pipe);
    }

    for (const col of [2.5, 6.5, 10.5, 14.5]) {
      const pt = new THREE.PointLight('#ffb86c', 9.0, 12, 1.7);
      pt.position.set(col * t, h - 0.4, 3.5 * t);
      this.levelGroup.add(pt);
    }

    // SRE Telemetry Console
    const consoleGroup = new THREE.Group();
    consoleGroup.position.set(LEVEL2_LANDMARKS.sreConsole.x, 0, LEVEL2_LANDMARKS.sreConsole.z);
    consoleGroup.rotation.y = LEVEL2_LANDMARKS.sreConsole.yaw;

    const cabinet = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(1.1, 1.45, 0.52)),
      this.trackMaterial(new THREE.MeshStandardMaterial({ color: '#1b2022', roughness: 0.5, metalness: 0.55 }))
    );
    cabinet.position.y = 0.725;
    consoleGroup.add(cabinet);

    const sreTex = this.trackLevelTexture(
      createTerminalPlaqueTexture(
        'LEVEL 2 // SRE TELEMETRY',
        'PIPE DREAMS CLUSTER',
        [
          'UPTIME_GUARDIAN : 2,510 RPS · 99% COV',
          'HEMIS_DB        : 253 TABLES · -35% LAT',
          'PIPELINE        : Docker · K8s · Prometheus',
          'NEXT_PORTAL     : Head East to Level 37',
        ],
        '#FFB000'
      )
    );
    const screen = new THREE.Mesh(
      this.trackGeometry(new THREE.PlaneGeometry(0.92, 0.58)),
      this.trackMaterial(new THREE.MeshBasicMaterial({ map: sreTex }))
    );
    screen.position.set(0, 1.06, 0.27);
    consoleGroup.add(screen);

    this.levelGroup.add(consoleGroup);
    this.tagInteractive(consoleGroup, { kind: 'sreConsole' });

    // Standalone Breaker Sync Station
    const breakerGroup = new THREE.Group();
    breakerGroup.position.set(
      LEVEL2_LANDMARKS.breakerPanel.x,
      0,
      LEVEL2_LANDMARKS.breakerPanel.z
    );
    breakerGroup.rotation.y = LEVEL2_LANDMARKS.breakerPanel.yaw;

    const breakerBox = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(0.92, 1.65, 0.42)),
      this.trackMaterial(new THREE.MeshStandardMaterial({ color: '#2b2d26', roughness: 0.6, metalness: 0.5 }))
    );
    breakerBox.position.y = 0.825;
    breakerGroup.add(breakerBox);

    const breakerTex = this.trackLevelTexture(
      createTerminalPlaqueTexture(
        'A-SYNC // POWER GRID',
        'BREAKER SYNC STATION',
        ['3-PHASE BUS CONTROLLER', 'SYNC TO FIX LEVEL 0 LIGHTS', '[E / CLICK] OPEN BREAKER'],
        '#FFB000'
      )
    );
    const breakerFace = new THREE.Mesh(
      this.trackGeometry(new THREE.PlaneGeometry(0.76, 0.52)),
      this.trackMaterial(new THREE.MeshBasicMaterial({ map: breakerTex }))
    );
    breakerFace.position.set(0, 1.24, 0.22);
    breakerGroup.add(breakerFace);

    const switchGeo = this.trackGeometry(new THREE.BoxGeometry(0.11, 0.16, 0.08));
    const switchMat = this.trackMaterial(new THREE.MeshBasicMaterial({ color: '#FFB000' }));
    for (const sx of [-0.22, 0, 0.22]) {
      const sw = new THREE.Mesh(switchGeo, switchMat);
      sw.position.set(sx, 0.78, 0.22);
      breakerGroup.add(sw);
    }

    this.levelGroup.add(breakerGroup);
    this.tagInteractive(breakerGroup, { kind: 'breaker' });
  }

  private buildLevel37Landmarks(level: LevelDefinition): void {
    const t = level.tileSize;
    const h = level.wallHeight;
    const worldW = level.cols * t;
    const worldD = level.rows * t;

    for (const [cx, cz] of [
      [3.5, 3.5],
      [9.5, 3.5],
      [6.5, 6.5],
      [3.5, 9.5],
      [9.5, 9.5],
      [2.0, 1.5],
      [10.8, 1.5],
      [2.0, 11.5],
      [10.8, 11.5],
    ]) {
      const pt = new THREE.PointLight('#dffbff', 11.5, 16, 1.25);
      pt.position.set(cx * t, h - 0.35, cz * t);
      this.levelGroup.add(pt);
    }

    const tileMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        map: this.textures.poolTile,
        bumpMap: this.textures.poolTileBump,
        bumpScale: 0.03,
        roughness: 0.36,
      })
    );
    const chromeMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({ color: '#dbe4e6', roughness: 0.2, metalness: 0.85 })
    );

    // Architectural ceiling cross-beams forming coffered skylight bays
    const beamXGeo = this.trackGeometry(new THREE.BoxGeometry(worldW - t * 2, 0.52, 0.42));
    for (const rowLine of [3.5, 5.5, 7.5, 9.5]) {
      const beam = new THREE.Mesh(beamXGeo, tileMat);
      beam.position.set(worldW / 2, h - 0.26, rowLine * t);
      this.levelGroup.add(beam);
    }
    const beamZGeo = this.trackGeometry(new THREE.BoxGeometry(0.42, 0.52, worldD - t * 2));
    for (const colLine of [3.5, 9.5]) {
      const beam = new THREE.Mesh(beamZGeo, tileMat);
      beam.position.set(colLine * t, h - 0.26, worldD / 2);
      this.levelGroup.add(beam);
    }

    // Dry perimeter pool coping curb + central island platform
    const island = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(3.3, 0.2, 3.3)),
      tileMat
    );
    island.position.set(LEVEL37_LANDMARKS.pedestal.x, 0.06, LEVEL37_LANDMARKS.pedestal.z);
    this.levelGroup.add(island);

    const stepGeo = this.trackGeometry(new THREE.BoxGeometry(0.45, 0.12, 1.8));
    const stepW = new THREE.Mesh(stepGeo, tileMat);
    stepW.position.set(LEVEL37_LANDMARKS.pedestal.x - 1.82, 0.03, LEVEL37_LANDMARKS.pedestal.z);
    this.levelGroup.add(stepW);
    const stepE = new THREE.Mesh(stepGeo, tileMat);
    stepE.position.set(LEVEL37_LANDMARKS.pedestal.x + 1.82, 0.03, LEVEL37_LANDMARKS.pedestal.z);
    this.levelGroup.add(stepE);

    // Brushed stainless steel pool ladder on South edge of central island
    const railGeo = this.trackGeometry(new THREE.CylinderGeometry(0.032, 0.032, 1.25, 8));
    for (const rx of [-0.28, 0.28]) {
      const rail = new THREE.Mesh(railGeo, chromeMat);
      rail.position.set(
        LEVEL37_LANDMARKS.pedestal.x + rx,
        0.55,
        LEVEL37_LANDMARKS.pedestal.z + 1.72
      );
      this.levelGroup.add(rail);
    }
    const rungGeo = this.trackGeometry(new THREE.CylinderGeometry(0.024, 0.024, 0.56, 8));
    for (const ry of [0.24, 0.52, 0.8]) {
      const rung = new THREE.Mesh(rungGeo, chromeMat);
      rung.rotation.z = Math.PI / 2;
      rung.position.set(
        LEVEL37_LANDMARKS.pedestal.x,
        ry,
        LEVEL37_LANDMARKS.pedestal.z + 1.74
      );
      this.levelGroup.add(rung);
    }

    // Floating lifebuoy ring bobbing in the shallow pool
    const buoyGroup = new THREE.Group();
    buoyGroup.position.set(4.5 * t, 0.11, 4.4 * t);
    const buoyRing = new THREE.Mesh(
      this.trackGeometry(new THREE.TorusGeometry(0.42, 0.12, 12, 24)),
      this.trackMaterial(new THREE.MeshStandardMaterial({ color: '#ff6a33', roughness: 0.45 }))
    );
    buoyRing.rotation.x = Math.PI / 2;
    buoyGroup.add(buoyRing);
    this.levelGroup.add(buoyGroup);
    this.poolFloatProp = buoyGroup;

    // Central Poolside Archive Pedestal
    const pedGroup = new THREE.Group();
    pedGroup.position.set(LEVEL37_LANDMARKS.pedestal.x, 0.16, LEVEL37_LANDMARKS.pedestal.z);
    pedGroup.rotation.y = LEVEL37_LANDMARKS.pedestal.yaw;

    const base = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(0.84, 1.15, 0.84)),
      tileMat
    );
    base.position.y = 0.575;
    pedGroup.add(base);

    const pedTex = this.trackLevelTexture(
      createTerminalPlaqueTexture(
        'LEVEL 37 // SUBLIMITY',
        'POOLROOMS ARCHIVE',
        [
          'STATUS  : Deepest Sandbox Sector Reached',
          'STACK   : React 19 · Three.js · Web Audio',
          'CONTACT : github.com/omokiet',
          'EXIT    : Green Door on East Wall',
        ],
        '#3DF5C8'
      )
    );
    const pedScreen = new THREE.Mesh(
      this.trackGeometry(new THREE.PlaneGeometry(0.76, 0.48)),
      this.trackMaterial(new THREE.MeshBasicMaterial({ map: pedTex }))
    );
    pedScreen.position.set(0, 1.42, 0);
    pedGroup.add(pedScreen);

    this.levelGroup.add(pedGroup);
    this.tagInteractive(pedGroup, { kind: 'poolPedestal' });

    this.buildExitDoor(
      LEVEL37_LANDMARKS.exitDoor.x,
      LEVEL37_LANDMARKS.exitDoor.z,
      LEVEL37_LANDMARKS.exitDoor.yaw
    );
  }

  private buildExitDoor(x: number, z: number, yaw: number): void {
    const exitGroup = new THREE.Group();
    exitGroup.position.set(x, 0, z);
    exitGroup.rotation.y = yaw;

    const darkMetalMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({ color: '#242420', roughness: 0.55, metalness: 0.45 })
    );

    const doorFrame = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(1.38, 2.36, 0.14)),
      darkMetalMat
    );
    doorFrame.position.y = 1.18;
    exitGroup.add(doorFrame);

    const doorPanel = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(1.18, 2.22, 0.16)),
      this.trackMaterial(new THREE.MeshStandardMaterial({ color: '#273a2c', roughness: 0.58 }))
    );
    doorPanel.position.y = 1.12;
    exitGroup.add(doorPanel);

    const pushBar = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(0.82, 0.08, 0.08)),
      this.trackMaterial(new THREE.MeshStandardMaterial({ color: '#c4c9c2', roughness: 0.3, metalness: 0.7 }))
    );
    pushBar.position.set(0, 1.05, 0.1);
    exitGroup.add(pushBar);

    const signBox = new THREE.Mesh(
      this.trackGeometry(new THREE.PlaneGeometry(0.86, 0.38)),
      this.trackMaterial(new THREE.MeshBasicMaterial({ map: this.textures.exitSign }))
    );
    signBox.position.set(0, 2.58, 0.08);
    exitGroup.add(signBox);

    const exitLight = new THREE.PointLight('#4AF626', 6.5, 10, 1.6);
    exitLight.position.set(0, 2.35, 0.75);
    exitGroup.add(exitLight);

    this.levelGroup.add(exitGroup);
    this.tagInteractive(exitGroup, { kind: 'exit' });
  }

  setCamcorderMode(mode: CamcorderMode): void {
    this.camcorderMode = mode;
    this.applySceneAtmosphere();
  }

  setFlashlight(enabled: boolean): void {
    this.flashlightOn = enabled;
    if (this.flashlight) {
      this.flashlight.intensity = enabled ? 7.5 : 0;
    }
  }

  requestPointerLock(): void {
    if (this.disposed || this.paused) return;
    if (performance.now() - this.lastLockFailAt < 1300) return;
    const canvas = this.renderer.domElement;
    if (typeof canvas.requestPointerLock === 'function') {
      try {
        const res = canvas.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {
            this.lastLockFailAt = performance.now();
          });
        }
      } catch {
        this.lastLockFailAt = performance.now();
      }
    }
  }

  exitPointerLock(): void {
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    this.keys.clear();
    this.dragging = false;
    if (paused) {
      this.exitPointerLock();
    }
  }

  setMobileInput(input: MobileInputState): void {
    this.mobileInput = input;
  }

  triggerCurrentInteract(): void {
    if (this.currentHover && !this.paused) {
      this.callbacks.onInteract(this.currentHover);
    }
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const activeTag = document.activeElement?.tagName;
    if (this.paused || activeTag === 'INPUT' || activeTag === 'TEXTAREA') {
      return;
    }

    if (e.code === 'Tab') {
      e.preventDefault();
      this.callbacks.onToggleMinimap();
      return;
    }
    if (e.code === 'KeyV') {
      this.callbacks.onToggleCamcorderMode();
      return;
    }
    if (e.code === 'KeyF') {
      const next = !this.flashlightOn;
      this.setFlashlight(next);
      this.callbacks.onToggleFlashlight(next);
      return;
    }
    if (e.code === 'KeyM') {
      this.callbacks.onToggleMute();
      return;
    }

    this.audio.start();
    this.audio.resume();

    if (e.code === 'KeyE') {
      this.triggerCurrentInteract();
      return;
    }
    this.keys.add(e.code);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private handlePointerLockChange(): void {
    const locked = document.pointerLockElement === this.renderer.domElement;
    this.pointerLocked = locked;
    if (!locked) {
      this.keys.clear();
    }
    this.callbacks.onPointerLockChange(locked);
  }

  private handlePointerLockError(): void {
    this.lastLockFailAt = performance.now();
  }

  private handleMouseDown(e: MouseEvent): void {
    if (this.paused) return;
    this.audio.start();
    this.audio.resume();

    if (this.pointerLocked) {
      if (e.button === 0) {
        this.triggerCurrentInteract();
      }
      return;
    }

    this.dragging = true;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;
    this.dragMovedDist = 0;
  }

  private handleMouseMove(e: MouseEvent): void {
    if (this.paused) return;
    const sens = 0.0022;

    if (this.pointerLocked) {
      this.yaw -= e.movementX * sens;
      this.pitch = Math.max(-1.25, Math.min(1.25, this.pitch - e.movementY * sens));
    } else if (this.dragging) {
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - this.lastDragY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.dragMovedDist += Math.abs(dx) + Math.abs(dy);
      this.yaw -= dx * sens * 1.3;
      this.pitch = Math.max(-1.25, Math.min(1.25, this.pitch - dy * sens * 1.3));
    }
  }

  private handleMouseUp(e: MouseEvent): void {
    if (!this.dragging) return;
    this.dragging = false;
    if (e.button === 0 && !this.paused && this.dragMovedDist < 6) {
      if (this.currentHover) {
        this.triggerCurrentInteract();
      } else {
        this.requestPointerLock();
      }
    }
  }

  private handleTouchStart(e: TouchEvent): void {
    if (this.paused || e.touches.length === 0) return;
    this.audio.start();
    this.audio.resume();
    const t = e.touches[0];
    this.dragging = true;
    this.lastDragX = t.clientX;
    this.lastDragY = t.clientY;
    this.dragMovedDist = 0;
  }

  private handleTouchMove(e: TouchEvent): void {
    if (this.paused || !this.dragging || e.touches.length === 0) return;
    const t = e.touches[0];
    const dx = t.clientX - this.lastDragX;
    const dy = t.clientY - this.lastDragY;
    this.lastDragX = t.clientX;
    this.lastDragY = t.clientY;
    this.dragMovedDist += Math.abs(dx) + Math.abs(dy);
    this.yaw -= dx * 0.004;
    this.pitch = Math.max(-1.2, Math.min(1.2, this.pitch - dy * 0.004));
  }

  private handleTouchEnd(): void {
    if (!this.dragging) return;
    this.dragging = false;
    if (!this.paused && this.dragMovedDist < 10 && this.currentHover) {
      this.triggerCurrentInteract();
    }
  }

  private updateMovement(dt: number): void {
    let moveForward = 0;
    let moveRight = 0;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveForward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveRight += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveRight -= 1;

    moveForward += this.mobileInput.moveY;
    moveRight += this.mobileInput.moveX;

    const mag = Math.hypot(moveForward, moveRight);
    const isMoving = mag > 0.05;

    if (isMoving) {
      const nf = moveForward / Math.max(1, mag);
      const nr = moveRight / Math.max(1, mag);
      const sprinting =
        this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.mobileInput.sprint;
      const speed = sprinting ? SPRINT_SPEED : WALK_SPEED;

      const fwdX = -Math.sin(this.yaw);
      const fwdZ = -Math.cos(this.yaw);
      const rightX = Math.cos(this.yaw);
      const rightZ = -Math.sin(this.yaw);

      const nextX = this.posX + (fwdX * nf + rightX * nr) * speed * dt;
      const nextZ = this.posZ + (fwdZ * nf + rightZ * nr) * speed * dt;
      const resolved = resolveLevelCollision(this.currentLevel, nextX, nextZ);
      this.posX = resolved.x;
      this.posZ = resolved.z;

      this.bobPhase += dt * (sprinting ? 12.5 : 8.5);
      const stepSin = Math.sin(this.bobPhase);
      if (this.lastStepSign >= 0 && stepSin < 0) {
        this.audio.playFootstep();
      }
      this.lastStepSign = stepSin;
    }

    if (this.dropOffset > 0) {
      this.dropOffset = Math.max(0, this.dropOffset - dt * 1.9);
    }

    const bobY = this.reduceMotion || !isMoving ? 0 : Math.sin(this.bobPhase) * 0.038;
    this.camera.position.set(this.posX, EYE_HEIGHT + this.dropOffset + bobY, this.posZ);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');

    if (
      Math.hypot(this.posX - this.lastReportedX, this.posZ - this.lastReportedZ) > 0.14 ||
      Math.abs(this.yaw - this.lastReportedYaw) > 0.08
    ) {
      this.lastReportedX = this.posX;
      this.lastReportedZ = this.posZ;
      this.lastReportedYaw = this.yaw;
      this.callbacks.onPoseChange({ x: this.posX, z: this.posZ, yaw: this.yaw });
    }

    const nowDeadEnd = isDeadEndInLevel(this.currentLevel, this.posX, this.posZ);
    if (nowDeadEnd !== this.inDeadEnd) {
      this.inDeadEnd = nowDeadEnd;
      if (nowDeadEnd) {
        this.audio.playStaticBlip();
      }
      this.callbacks.onDeadEndChange(nowDeadEnd);
    }
  }

  private updateRaycast(): void {
    this.raycaster.setFromCamera(this.centerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(
      [...this.interactiveMeshes, ...this.occluderMeshes],
      false
    );

    let nextTarget: InteractTarget | null = null;
    if (hits.length > 0) {
      const first = hits[0].object;
      if (first.userData.interactTarget) {
        nextTarget = first.userData.interactTarget as InteractTarget;
      }
    }

    const nextKey = nextTarget ? JSON.stringify(nextTarget) : '';
    if (nextKey !== this.currentHoverKey) {
      this.currentHoverKey = nextKey;
      this.currentHover = nextTarget;
      this.callbacks.onHoverTarget(nextTarget);
    }
  }

  private updateAtmosphere(dt: number, nowSec: number): void {
    if (!this.lightsStabilized) {
      for (const entry of this.flickerLights) {
        const wave = Math.sin(nowSec * 9.5 + entry.phase) * Math.sin(nowSec * 23.0 + entry.phase);
        entry.light.intensity = wave > 0.72 ? entry.base * 0.42 : entry.base;
      }
    }

    this.serverLeds.forEach((mat, idx) => {
      const blink = Math.sin(nowSec * (3.5 + idx * 0.9) + idx) > 0;
      mat.color.set(blink ? (idx % 2 === 0 ? '#4AF626' : '#FFB000') : '#1c2419');
    });

    this.tapeMeshes.forEach((group, idxKey) => {
      group.rotation.y += dt * 1.4;
      group.position.y = 0.34 + Math.sin(nowSec * 2.4 + idxKey.length) * 0.04;
    });

    if (this.waterMaterial) {
      this.waterMaterial.opacity = 0.58 + Math.sin(nowSec * 1.5) * 0.06;
      this.textures.waterCaustics.offset.x = (this.textures.waterCaustics.offset.x + dt * 0.035) % 1;
      this.textures.waterCaustics.offset.y = (this.textures.waterCaustics.offset.y + dt * 0.022) % 1;
    }

    if (this.poolFloatProp) {
      this.poolFloatProp.position.y = 0.11 + Math.sin(nowSec * 1.8) * 0.025;
      this.poolFloatProp.rotation.y += dt * 0.25;
      this.poolFloatProp.rotation.z = Math.sin(nowSec * 1.3) * 0.04;
    }

    if (this.dustPoints) {
      const posAttr = this.dustPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const ceilingLimit = this.currentLevel.wallHeight - 0.2;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) + dt * 0.04;
        if (y > ceilingLimit) y = 0.25;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
    }
  }

  private loop = (now: number): void => {
    if (this.disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameAt) / 1000));
    this.lastFrameAt = now;

    if (!this.paused) {
      this.updateMovement(dt);
      this.updateRaycast();
    }
    this.updateAtmosphere(dt, now / 1000);
    this.renderer.render(this.scene, this.camera);

    this.rafId = requestAnimationFrame(this.loop);
  };

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    this.exitPointerLock();

    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    document.removeEventListener('pointerlockchange', this.boundPointerLockChange);
    document.removeEventListener('pointerlockerror', this.boundPointerLockError);
    window.removeEventListener('mousemove', this.boundMouseMove);
    this.renderer.domElement.removeEventListener('mousedown', this.boundMouseDown);
    window.removeEventListener('mouseup', this.boundMouseUp);
    this.renderer.domElement.removeEventListener('touchstart', this.boundTouchStart);
    this.renderer.domElement.removeEventListener('touchmove', this.boundTouchMove);
    this.renderer.domElement.removeEventListener('touchend', this.boundTouchEnd);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.boundContextLost);

    this.clearLevel();
    this.textures.disposeAll();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
