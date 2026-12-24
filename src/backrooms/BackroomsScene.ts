import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { ProjectItem } from '../constants';
import {
  loadExternalModel,
  loadExternalPbrMaps,
  loadExternalSingleTexture,
} from './assets';
import type { BackroomsAudio } from './audio';
import {
  L37_BASIN_FLOOR_Y,
  L37_WALKWAY_HEIGHT,
  L37_WATER_Y,
  LANDMARK_POSITIONS,
  LEVEL2_LANDMARKS,
  LEVEL37_LANDMARKS,
  LEVELS,
  PILLAR_HALF_SIZE,
  PROJECT_ANCHORS,
  getLevel37FloorInfo,
  getTileInLevel,
  isDeadEndInLevel,
  resolveLevelCollision,
} from './levels';
import type { LevelDefinition } from './levels';
import {
  applyBoxWorldUvs,
  createBackroomsTextures,
  createPortalTexture,
  createRetroTvScreenTexture,
  createTapeLabelTexture,
  createTerminalPlaqueTexture,
  createWayfindingTexture,
  drawRetroTvScreen,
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
  onToggleRadio: () => void;
  onPoseChange: (pose: PlayerPose) => void;
  onContextLost: () => void;
}

const EYE_HEIGHT = 1.65;
const WALK_SPEED = 4.2;
const SPRINT_SPEED = 6.5;
const INTERACT_RANGE = 4.6;

interface SteamPlume {
  points: THREE.Points;
  origin: THREE.Vector3;
  dir: THREE.Vector3;
  phases: Float32Array;
}

export class BackroomsScene {
  private container: HTMLElement;
  private projects: readonly ProjectItem[];
  private audio: BackroomsAudio;
  private callbacks: SceneCallbacks;
  private reduceMotion: boolean;

  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private textures: TextureBundle;
  private raycaster: THREE.Raycaster;
  private centerNdc: THREE.Vector2;

  private levelGroup: THREE.Group;
  private currentLevel: LevelDefinition = LEVELS.level0;
  private collectedTapes: Set<string>;
  private camcorderMode: CamcorderMode = 'vhs';
  private lightsStabilized: boolean = false;
  private loadEpoch: number = 0;

  private hemiLight: THREE.HemisphereLight | null = null;
  private flashlight: THREE.SpotLight | null = null;
  private flashlightOn: boolean = true;
  private dustPoints: THREE.Points | null = null;
  private waterMaterial: THREE.MeshStandardMaterial | null = null;
  private waterNormalTex: THREE.Texture | null = null;
  private poolFloatProp: THREE.Group | null = null;
  private level2AccentLights: THREE.PointLight[] = [];
  private level2BulkheadEmissives: THREE.MeshBasicMaterial[] = [];
  private level37SunLight: THREE.DirectionalLight | null = null;
  private level37SunbeamMats: THREE.MeshBasicMaterial[] = [];
  private steamPlumes: SteamPlume[] = [];
  private retroTvScreenCanvas: HTMLCanvasElement | null = null;
  private retroTvScreenTex: THREE.CanvasTexture | null = null;
  private activeMusicMeta: { channel: string; title: string; artist: string; isPlaying: boolean } = {
    channel: 'CH 01',
    title: 'Handprint',
    artist: 'Kane Parsons',
    isPlaying: false,
  };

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
  private currentFloorY: number = 0;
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
    this.camera = new THREE.PerspectiveCamera(68, width / height, 0.1, 60);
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
    this.renderer.toneMappingExposure = 1.04;
    container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    this.envRenderTarget = envRT;
    this.scene.environment = envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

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
    this.loadEpoch += 1;
    this.levelGroup.clear();
    this.occluderMeshes = [];
    this.interactiveMeshes = [];
    this.flickerLights = [];
    this.serverLeds = [];
    this.level2AccentLights = [];
    this.level2BulkheadEmissives = [];
    this.level37SunLight = null;
    this.level37SunbeamMats = [];
    this.steamPlumes = [];
    this.retroTvScreenCanvas = null;
    this.retroTvScreenTex = null;
    this.tapeMeshes.clear();
    this.dustPoints = null;
    this.waterMaterial = null;
    this.waterNormalTex = null;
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

    const epoch = this.loadEpoch;
    const isEpochValid = () => !this.disposed && this.loadEpoch === epoch;

    const level = LEVELS[levelId];
    this.currentLevel = level;
    this.posX = level.spawn.x;
    this.posZ = level.spawn.z;
    this.currentFloorY =
      level.id === 'level37' ? getLevel37FloorInfo(this.posX, this.posZ).floorY : 0;
    this.yaw = level.spawn.yaw;
    this.pitch = -0.03;
    this.dropOffset = this.reduceMotion ? 0 : 0.45;
    this.inDeadEnd = false;
    this.callbacks.onDeadEndChange(false);

    this.audio.setEnvironment(level.audioMode);
    const baseY = level.id === 'level37' ? L37_WALKWAY_HEIGHT : 0;

    this.buildShellGeometry(level, isEpochValid);
    this.buildPortals(level, baseY);
    this.buildTapes(level, baseY);
    this.buildArcades(level, baseY);

    if (level.id === 'level0') {
      this.buildLevel0Landmarks(level, isEpochValid);
      this.buildDust(level, '#f7e6a1');
    } else if (level.id === 'level2') {
      this.buildLevel2Landmarks(level, isEpochValid);
      this.buildDust(level, '#9da6a8');
    } else {
      this.buildLevel37Landmarks(level, isEpochValid);
    }

    this.applySceneAtmosphere();

    this.lastReportedX = this.posX;
    this.lastReportedZ = this.posZ;
    this.lastReportedYaw = this.yaw;
    this.callbacks.onPoseChange({ x: this.posX, z: this.posZ, yaw: this.yaw });
  }

  private applySceneAtmosphere(): void {
    const level = this.currentLevel;
    const isAlt = this.camcorderMode === 'async';

    if (level.id === 'level0') {
      this.scene.environmentIntensity = isAlt ? 0.3 : 0.24;
      if (isAlt) {
        this.scene.background = new THREE.Color('#0c1715');
        this.scene.fog = new THREE.FogExp2('#0e1b18', 0.062);
        this.hemiLight?.color.set('#b4ede2');
        this.hemiLight?.groundColor.set('#1b332d');
      } else {
        this.scene.background = new THREE.Color(level.bgHex);
        this.scene.fog = new THREE.FogExp2(level.fogHex, level.fogDensity);
        this.hemiLight?.color.set(level.hemiSkyHex);
        this.hemiLight?.groundColor.set(level.hemiGroundHex);
      }
      return;
    }

    if (level.id === 'level2') {
      this.scene.environmentIntensity = 0.56;
      if (isAlt) {
        this.scene.background = new THREE.Color('#190808');
        this.scene.fog = new THREE.FogExp2('#200a0a', 0.076);
        this.hemiLight?.color.set('#ff8066');
        this.hemiLight?.groundColor.set('#260c0c');
        for (const pt of this.level2AccentLights) pt.color.set('#ff3528');
        for (const em of this.level2BulkheadEmissives) em.color.set('#ff3f2e');
      } else {
        this.scene.background = new THREE.Color(level.bgHex);
        this.scene.fog = new THREE.FogExp2(level.fogHex, level.fogDensity);
        this.hemiLight?.color.set(level.hemiSkyHex);
        this.hemiLight?.groundColor.set(level.hemiGroundHex);
        for (const pt of this.level2AccentLights) pt.color.set('#ff9e44');
        for (const em of this.level2BulkheadEmissives) em.color.set('#ffb86c');
      }
      return;
    }

    this.scene.environmentIntensity = isAlt ? 0.78 : 0.85;
    if (isAlt) {
      this.scene.background = new THREE.Color('#b697bd');
      this.scene.fog = new THREE.FogExp2('#c8a7c7', 0.032);
      this.hemiLight?.color.set('#ffe2ef');
      this.hemiLight?.groundColor.set('#4e778d');
      this.level37SunLight?.color.set('#ffd0b8');
      for (const mat of this.level37SunbeamMats) mat.color.set('#ffcce6');
    } else {
      this.scene.background = new THREE.Color(level.bgHex);
      this.scene.fog = new THREE.FogExp2(level.fogHex, level.fogDensity);
      this.hemiLight?.color.set(level.hemiSkyHex);
      this.hemiLight?.groundColor.set(level.hemiGroundHex);
      this.level37SunLight?.color.set('#f5feff');
      for (const mat of this.level37SunbeamMats) mat.color.set('#dcfaff');
    }
  }

  private applyPbrUpgrade(
    mat: THREE.MeshStandardMaterial,
    prefix: string,
    repeatX: number,
    repeatY: number,
    tintHex: string | null,
    normalScale: number,
    roughnessVal: number,
    isEpochValid: () => boolean
  ): void {
    void loadExternalPbrMaps(prefix, repeatX, repeatY, isEpochValid).then((maps) => {
      if (!maps) return;
      this.trackLevelTexture(maps.diff);
      this.trackLevelTexture(maps.nor);
      this.trackLevelTexture(maps.rough);
      mat.map = maps.diff;
      mat.normalMap = maps.nor;
      mat.normalScale.set(normalScale, normalScale);
      mat.roughnessMap = maps.rough;
      mat.roughness = roughnessVal;
      mat.bumpMap = null;
      if (tintHex) {
        mat.color.set(tintHex);
      }
      mat.needsUpdate = true;
    });
  }

  private buildShellGeometry(level: LevelDefinition, isEpochValid: () => boolean): void {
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

    if (level.id !== 'level37') {
      const floorMap = level.id === 'level2' ? this.textures.concrete : this.textures.carpet;
      const floorBump =
        level.id === 'level2' ? this.textures.concreteBump : this.textures.carpetBump;

      const floorGeo = this.trackGeometry(new THREE.PlaneGeometry(worldW, worldD));
      const floorMat = this.trackMaterial(
        new THREE.MeshStandardMaterial({
          map: floorMap,
          bumpMap: floorBump,
          bumpScale: 0.03,
          roughness: level.id === 'level2' ? 0.62 : 0.92,
          metalness: level.id === 'level2' ? 0.1 : 0.03,
        })
      );
      if (level.id === 'level2') {
        this.applyPbrUpgrade(floorMat, 'concrete', 14, 7, '#7c8285', 0.85, 0.72, isEpochValid);
      } else {
        this.applyPbrUpgrade(floorMat, 'carpet', 20, 18, '#cbb05e', 0.75, 0.95, isEpochValid);
      }

      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(worldW / 2, 0, worldD / 2);
      this.levelGroup.add(floor);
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
        roughness: level.id === 'level37' ? 0.28 : 0.85,
      })
    );
    if (level.id === 'level2') {
      this.applyPbrUpgrade(ceilingMat, 'concrete', 14, 7, '#6b7073', 0.75, 0.9, isEpochValid);
    } else if (level.id === 'level37') {
      this.applyPbrUpgrade(ceilingMat, 'pool', 18, 18, '#eef9fa', 0.45, 0.3, isEpochValid);
    }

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
          if (
            level.id === 'level0' &&
            (tile === '?' || (row % 2 === 0 && col % 2 === 0 && tile === '.'))
          ) {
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
        roughness: level.id === 'level37' ? 0.24 : 0.86,
        metalness: level.id === 'level37' ? 0.06 : 0.02,
      })
    );
    if (level.id === 'level2') {
      this.applyPbrUpgrade(wallMat, 'concrete', 1, 1, '#9aa1a4', 0.9, 0.9, isEpochValid);
    } else if (level.id === 'level37') {
      this.applyPbrUpgrade(wallMat, 'pool', 1, 1, '#f4fcfd', 0.55, 0.24, isEpochValid);
    } else {
      this.applyPbrUpgrade(wallMat, 'wall', 1, 1, '#d8c064', 0.65, 0.9, isEpochValid);
    }

    const wallGeo = new THREE.BoxGeometry(t, h, t);
    if (level.id === 'level37') {
      applyBoxWorldUvs(wallGeo, 0.85);
    } else if (level.id === 'level2') {
      applyBoxWorldUvs(wallGeo, 2.2);
    }
    this.trackGeometry(wallGeo);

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

    if (pillarCoords.length > 0 && level.id !== 'level37') {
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
      const panelGeo = this.trackGeometry(new THREE.BoxGeometry(1.3, 0.06, 0.65));
      const panelMat = this.trackMaterial(
        new THREE.MeshBasicMaterial({ map: this.textures.fluorescent })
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

  private buildPortals(level: LevelDefinition, baseY: number): void {
    const frameMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({ color: '#1b1d1e', roughness: 0.5, metalness: 0.5 })
    );
    const frameGeo = this.trackGeometry(new THREE.BoxGeometry(1.48, 2.38, 0.14));
    const doorGeo = this.trackGeometry(new THREE.PlaneGeometry(1.22, 2.18));

    for (const portal of level.portals) {
      const group = new THREE.Group();
      group.position.set(portal.x, baseY + 1.19, portal.z);
      group.rotation.y = portal.yaw;

      const frame = new THREE.Mesh(frameGeo, frameMat);
      group.add(frame);

      const labelTex = this.trackLevelTexture(
        createPortalTexture(portal.targetLevel.toUpperCase(), 'ENTER THRESHOLD', portal.accentHex)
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

  private buildTapes(level: LevelDefinition, baseY: number): void {
    const bodyGeo = this.trackGeometry(new THREE.BoxGeometry(0.42, 0.08, 0.28));
    const labelGeo = this.trackGeometry(new THREE.PlaneGeometry(0.36, 0.18));

    for (const tape of level.tapes) {
      if (this.collectedTapes.has(tape.id)) continue;

      const group = new THREE.Group();
      group.position.set(tape.x, baseY + 0.32, tape.z);
      group.rotation.y = tape.yaw;
      group.userData.baseY = baseY + 0.34;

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

  private buildLevel0Landmarks(level: LevelDefinition, isEpochValid: () => boolean): void {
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
      { label: 'TV // LORE', arrow: '->', x: 5 * t - 0.03, y: 1.78, z: 10.5 * t, yaw: -Math.PI / 2 },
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

    // 1. About Workstation (with progressive CC0 desk + articulated lamp upgrade)
    const deskGroup = new THREE.Group();
    deskGroup.position.set(LANDMARK_POSITIONS.aboutDesk.x, 0, LANDMARK_POSITIONS.aboutDesk.z);
    deskGroup.rotation.y = LANDMARK_POSITIONS.aboutDesk.yaw;

    const deskPlaceholderParts: THREE.Object3D[] = [];
    const deskTop = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(1.7, 0.07, 0.88)),
      woodMat
    );
    deskTop.position.y = 0.76;
    deskGroup.add(deskTop);
    deskPlaceholderParts.push(deskTop);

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
      deskPlaceholderParts.push(leg);
    }

    const drawerBox = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(0.46, 0.58, 0.74)),
      this.trackMaterial(new THREE.MeshStandardMaterial({ color: '#453520', roughness: 0.8 }))
    );
    drawerBox.position.set(-0.52, 0.44, 0);
    deskGroup.add(drawerBox);
    deskPlaceholderParts.push(drawerBox);

    // Desktop items sit on `deskSurfaceGroup` so scaling `metal_office_desk` snaps flush with zero air gap
    const deskSurfaceGroup = new THREE.Group();
    deskSurfaceGroup.position.y = 0.795;
    deskGroup.add(deskSurfaceGroup);

    const monitorStand = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(0.48, 0.08, 0.42)),
      beigePlasticMat
    );
    monitorStand.position.set(0.04, 0.04, -0.14);
    deskSurfaceGroup.add(monitorStand);

    const monitorCase = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(0.96, 0.64, 0.36)),
      beigePlasticMat
    );
    monitorCase.position.set(0.04, 0.39, -0.14);
    deskSurfaceGroup.add(monitorCase);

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
    monitorScreen.position.set(0.04, 0.39, 0.045);
    deskSurfaceGroup.add(monitorScreen);

    const keyboard = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(0.54, 0.03, 0.2)),
      beigePlasticMat
    );
    keyboard.position.set(0.04, 0.015, 0.21);
    keyboard.rotation.x = 0.08;
    deskSurfaceGroup.add(keyboard);

    const folderMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({ color: '#d4b450', roughness: 0.85 })
    );
    const folderA = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(0.28, 0.02, 0.36)),
      folderMat
    );
    folderA.position.set(-0.56, 0.01, 0.14);
    folderA.rotation.y = 0.22;
    deskSurfaceGroup.add(folderA);

    const lampShade = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(0.22, 0.09, 0.14)),
      this.trackMaterial(new THREE.MeshBasicMaterial({ color: '#4AF626' }))
    );
    lampShade.position.set(0.58, 0.36, -0.12);
    deskSurfaceGroup.add(lampShade);

    const deskLampLight = new THREE.PointLight('#9eff8f', 2.4, 4.5, 1.8);
    deskLampLight.position.set(0.55, 0.29, 0.05);
    deskSurfaceGroup.add(deskLampLight);

    this.levelGroup.add(deskGroup);
    this.tagInteractive(deskGroup, { kind: 'about' });

    void loadExternalModel(
      'metal_office_desk',
      { targetScale: 0.965 },
      isEpochValid,
      (g) => this.trackGeometry(g),
      (m) => this.trackMaterial(m),
      (tx) => this.trackLevelTexture(tx)
    ).then((loaded) => {
      if (!loaded) return;
      deskPlaceholderParts.forEach((p) => {
        p.visible = false;
      });
      deskSurfaceGroup.position.y = loaded.box.max.y;
      deskGroup.add(loaded.group);
      this.tagInteractive(loaded.group, { kind: 'about' });
    });

    void loadExternalModel(
      'desk_lamp_arm_01',
      { targetMaxDim: 0.54, rotY: Math.PI - 0.52 },
      isEpochValid,
      (g) => this.trackGeometry(g),
      (m) => this.trackMaterial(m),
      (tx) => this.trackLevelTexture(tx)
    ).then((lampLoaded) => {
      if (!lampLoaded) return;
      lampLoaded.group.position.set(0.62, 0, -0.14);
      lampShade.visible = false;
      deskSurfaceGroup.add(lampLoaded.group);
      this.tagInteractive(lampLoaded.group, { kind: 'about' });
    });

    // 2. ASYNC Server & Breaker Rack
    const rackGroup = new THREE.Group();
    rackGroup.position.set(LANDMARK_POSITIONS.skillsRack.x, 0, LANDMARK_POSITIONS.skillsRack.z);
    rackGroup.rotation.y = LANDMARK_POSITIONS.skillsRack.yaw;

    const rackCabinet = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(1.18, 2.28, 0.72)),
      this.trackMaterial(
        new THREE.MeshStandardMaterial({ color: '#17191a', roughness: 0.52, metalness: 0.48 })
      )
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
      this.trackMaterial(
        new THREE.MeshStandardMaterial({ map: this.textures.hazardTape, roughness: 0.85 })
      )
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
          if (!isEpochValid()) {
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

    certGroup.add(
      new THREE.Mesh(this.trackGeometry(new THREE.BoxGeometry(2.44, 1.52, 0.08)), woodMat)
    );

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

    // 4B. 1990s Rolling AV Cart + Retro CRT TV Jukebox (South-West Lounge)
    const tvGroup = new THREE.Group();
    tvGroup.position.set(LANDMARK_POSITIONS.retroTv.x, 0, LANDMARK_POSITIONS.retroTv.z);
    tvGroup.rotation.y = LANDMARK_POSITIONS.retroTv.yaw;

    const cartDeckGeo = this.trackGeometry(new THREE.BoxGeometry(0.76, 0.05, 0.54));
    const cartTop = new THREE.Mesh(cartDeckGeo, darkMetalMat);
    cartTop.position.y = 0.78;
    tvGroup.add(cartTop);

    const cartShelf = new THREE.Mesh(cartDeckGeo, darkMetalMat);
    cartShelf.position.y = 0.24;
    tvGroup.add(cartShelf);

    const cartPostGeo = this.trackGeometry(new THREE.BoxGeometry(0.05, 0.76, 0.05));
    for (const [px, pz] of [
      [-0.34, -0.23],
      [0.34, -0.23],
      [-0.34, 0.23],
      [0.34, 0.23],
    ]) {
      const post = new THREE.Mesh(cartPostGeo, darkMetalMat);
      post.position.set(px, 0.39, pz);
      tvGroup.add(post);
    }

    const vhsDeck = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(0.54, 0.11, 0.34)),
      this.trackMaterial(new THREE.MeshStandardMaterial({ color: '#141618', roughness: 0.45 }))
    );
    vhsDeck.position.set(0, 0.32, 0.02);
    tvGroup.add(vhsDeck);

    const tvFallbackBox = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(0.64, 0.5, 0.46)),
      this.trackMaterial(new THREE.MeshStandardMaterial({ color: '#2b2824', roughness: 0.6 }))
    );
    tvFallbackBox.position.set(0, 1.05, 0);
    tvGroup.add(tvFallbackBox);

    const { canvas: tvCanvas, texture: tvTex } = createRetroTvScreenTexture();
    this.retroTvScreenCanvas = tvCanvas;
    this.retroTvScreenTex = this.trackLevelTexture(tvTex);
    drawRetroTvScreen(
      tvCanvas,
      this.activeMusicMeta.channel,
      this.activeMusicMeta.title,
      this.activeMusicMeta.artist,
      this.activeMusicMeta.isPlaying
    );
    tvTex.needsUpdate = true;

    const tvScreenMesh = new THREE.Mesh(
      this.trackGeometry(new THREE.PlaneGeometry(0.42, 0.3)),
      this.trackMaterial(new THREE.MeshBasicMaterial({ map: tvTex }))
    );
    tvScreenMesh.position.set(-0.04, 1.06, 0.236);
    tvGroup.add(tvScreenMesh);

    const tvLight = new THREE.PointLight('#66ff55', 2.4, 5.5, 1.8);
    tvLight.position.set(0, 1.12, 0.65);
    tvGroup.add(tvLight);

    this.levelGroup.add(tvGroup);
    this.tagInteractive(tvGroup, { kind: 'retroTv' });

    void loadExternalModel(
      'Television_01',
      { targetMaxDim: 0.72, yOffset: 0.805 },
      isEpochValid,
      (g) => this.trackGeometry(g),
      (m) => this.trackMaterial(m),
      (tx) => this.trackLevelTexture(tx)
    ).then((tvLoaded) => {
      if (!tvLoaded) return;
      tvFallbackBox.visible = false;
      tvGroup.add(tvLoaded.group);
      tvScreenMesh.position.set(-0.04, 0.805 + tvLoaded.size.y * 0.54, tvLoaded.box.max.z + 0.008);
      this.tagInteractive(tvLoaded.group, { kind: 'retroTv' });
    });

    // 4C. Backrooms & Kane Pixels Lore Shrine (North Wall of South-West Lounge)
    const loreGroup = new THREE.Group();
    loreGroup.position.set(LANDMARK_POSITIONS.loreWall.x, 1.66, LANDMARK_POSITIONS.loreWall.z);
    loreGroup.rotation.y = LANDMARK_POSITIONS.loreWall.yaw;

    loreGroup.add(
      new THREE.Mesh(this.trackGeometry(new THREE.BoxGeometry(2.58, 1.56, 0.09)), woodMat)
    );
    const loreBacking = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(2.38, 1.38, 0.03)),
      this.trackMaterial(new THREE.MeshStandardMaterial({ color: '#1b221e', roughness: 0.88 }))
    );
    loreBacking.position.z = 0.035;
    loreGroup.add(loreBacking);

    const loreTex = this.trackLevelTexture(
      createTerminalPlaqueTexture(
        'ARCHIVE // KANE PIXELS & KV31',
        'THE BACKROOMS LORE',
        [
          '2019 : 4chan /x/ Liminal HobbyTown Origin',
          '2022 : Kane Parsons Found Footage & A-Sync',
          'MUSIC: Kane Parsons OST & The Caretaker',
          '[E / CLICK] READ TRIBUTE & KV31 TIMELINE',
        ],
        '#FFB000'
      )
    );
    const lorePlaque = new THREE.Mesh(
      this.trackGeometry(new THREE.PlaneGeometry(2.12, 1.18)),
      this.trackMaterial(new THREE.MeshBasicMaterial({ map: loreTex }))
    );
    lorePlaque.position.z = 0.056;
    loreGroup.add(lorePlaque);

    const loreSpot = new THREE.PointLight('#ffdca8', 4.2, 6.5, 1.6);
    loreSpot.position.set(0, 0.85, 0.72);
    loreGroup.add(loreSpot);

    this.levelGroup.add(loreGroup);
    this.tagInteractive(loreGroup, { kind: 'loreWall' });

    // 5. EXIT Door
    this.buildExitDoor(
      LANDMARK_POSITIONS.exitDoor.x,
      LANDMARK_POSITIONS.exitDoor.z,
      LANDMARK_POSITIONS.exitDoor.yaw,
      0
    );
  }

  private buildArcades(level: LevelDefinition, baseY: number): void {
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
      group.position.set(arcade.x, baseY, arcade.z);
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

  private buildLevel2Steam(level: LevelDefinition): void {
    if (this.reduceMotion) return;
    const t = level.tileSize;
    const vents = [
      { origin: new THREE.Vector3(4.5 * t, 2.15, 3.22), dir: new THREE.Vector3(0, -0.5, 1) },
      { origin: new THREE.Vector3(12.2 * t, 1.85, 17.78), dir: new THREE.Vector3(0, 0.4, -1) },
      { origin: new THREE.Vector3(7.0 * t, 2.4, 9.24), dir: new THREE.Vector3(0, -0.6, 1) },
    ];

    const mat = this.trackMaterial(
      new THREE.PointsMaterial({
        color: '#dce4e6',
        size: 0.14,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      })
    );

    for (const v of vents) {
      const count = 26;
      const positions = new Float32Array(count * 3);
      const phases = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        phases[i] = Math.random();
        positions[i * 3] = v.origin.x;
        positions[i * 3 + 1] = v.origin.y;
        positions[i * 3 + 2] = v.origin.z;
      }
      const geo = this.trackGeometry(new THREE.BufferGeometry());
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const pts = new THREE.Points(geo, mat);
      this.levelGroup.add(pts);
      this.steamPlumes.push({ points: pts, origin: v.origin, dir: v.dir, phases });
    }
  }

  private buildLevel2Landmarks(level: LevelDefinition, isEpochValid: () => boolean): void {
    const t = level.tileSize;
    const h = level.wallHeight;
    const worldW = level.cols * t;

    const rustedMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({ color: '#6b4f41', roughness: 0.58, metalness: 0.65 })
    );
    this.applyPbrUpgrade(rustedMat, 'metal', 4, 1, '#b8a89d', 0.85, 0.68, isEpochValid);

    const insulatedMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({ color: '#b4ad99', roughness: 0.78, metalness: 0.12 })
    );
    const steelMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({ color: '#3b4247', roughness: 0.42, metalness: 0.82 })
    );
    const copperMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({ color: '#a8693e', roughness: 0.3, metalness: 0.88 })
    );
    const valveRedMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({ color: '#b52a22', roughness: 0.45, metalness: 0.4 })
    );

    const dummy = new THREE.Object3D();

    // 1. Long wall-hugging multi-tier pipe racks along Row 1 North & Row 5 South + segmented divider walls
    interface PipeRun {
      x: number;
      z: number;
      len: number;
      wallNormalZ: number;
    }
    const wallRuns: PipeRun[] = [
      { x: worldW / 2, z: t + 0.18, len: worldW - t * 2, wallNormalZ: 1 },
      { x: worldW / 2, z: 6 * t - 0.18, len: worldW - t * 2, wallNormalZ: -1 },
    ];
    // Add segmented racks on divider walls [2..3], [5..6], [10..11], [13..14] facing Row 1 and Row 5
    for (const [cStart, cEnd] of [
      [2, 4],
      [5, 7],
      [10, 12],
      [13, 15],
    ]) {
      const segLen = (cEnd - cStart) * t;
      const segMidX = ((cStart + cEnd) / 2) * t;
      wallRuns.push({ x: segMidX, z: 2 * t - 0.18, len: segLen, wallNormalZ: -1 });
      wallRuns.push({ x: segMidX, z: 4 * t - 0.18, len: segLen, wallNormalZ: -1 });
      wallRuns.push({ x: segMidX, z: 5 * t + 0.18, len: segLen, wallNormalZ: 1 });
    }

    const tiers = [
      { y: 2.38, r: 0.16, mat: insulatedMat, offsetZ: 0.04 },
      { y: 1.92, r: 0.105, mat: rustedMat, offsetZ: 0.02 },
      { y: 1.44, r: 0.08, mat: steelMat, offsetZ: 0.01 },
      { y: 0.98, r: 0.042, mat: copperMat, offsetZ: 0 },
    ];

    for (const tier of tiers) {
      const unitPipeGeo = this.trackGeometry(new THREE.CylinderGeometry(tier.r, tier.r, 1, 12));
      const inst = new THREE.InstancedMesh(unitPipeGeo, tier.mat, wallRuns.length);
      wallRuns.forEach((run, idx) => {
        dummy.position.set(
          run.x,
          tier.y,
          run.z + run.wallNormalZ * tier.offsetZ
        );
        dummy.rotation.set(0, 0, Math.PI / 2);
        dummy.scale.set(1, run.len, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      this.levelGroup.add(inst);
    }

    // Center-aisle overhead pipe trunks (never clip # walls)
    const overheadGeo = this.trackGeometry(new THREE.CylinderGeometry(0.11, 0.11, worldW - t * 2, 12));
    const overheadPositions: { y: number; z: number; mat: THREE.Material }[] = [
      { y: h - 0.24, z: 1.38 * t, mat: rustedMat },
      { y: h - 0.28, z: 1.62 * t, mat: steelMat },
      { y: h - 0.24, z: 3.38 * t, mat: insulatedMat },
      { y: h - 0.28, z: 3.62 * t, mat: rustedMat },
      { y: h - 0.24, z: 5.38 * t, mat: steelMat },
      { y: h - 0.28, z: 5.62 * t, mat: copperMat },
    ];
    for (const op of overheadPositions) {
      const mesh = new THREE.Mesh(overheadGeo, op.mat);
      mesh.rotation.z = Math.PI / 2;
      mesh.position.set(worldW / 2, op.y, op.z);
      this.levelGroup.add(mesh);
    }

    // 2. Bolted pipe flanges, U-clamps, vertical risers & red handwheel valves (InstancedMesh)
    const flangePositions: { x: number; y: number; z: number }[] = [];
    const valvePositions: { x: number; y: number; z: number; nz: number }[] = [];
    const riserPositions: { x: number; z: number }[] = [];

    for (let cx = 2; cx <= 14; cx += 2) {
      const x = (cx + 0.5) * t;
      flangePositions.push({ x, y: 2.38, z: t + 0.22 }, { x, y: 1.92, z: t + 0.2 });
      flangePositions.push({ x, y: 2.38, z: 6 * t - 0.22 }, { x, y: 1.92, z: 6 * t - 0.2 });
      riserPositions.push({ x, z: t + 0.16 }, { x, z: 6 * t - 0.16 });
      if (cx % 4 === 2) {
        valvePositions.push({ x, y: 1.44, z: t + 0.34, nz: 1 });
        valvePositions.push({ x, y: 1.44, z: 6 * t - 0.34, nz: -1 });
      }
    }

    const flangeGeo = this.trackGeometry(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 12));
    const flangeInst = new THREE.InstancedMesh(flangeGeo, steelMat, flangePositions.length);
    flangePositions.forEach((fp, idx) => {
      dummy.position.set(fp.x, fp.y, fp.z);
      dummy.rotation.set(0, 0, Math.PI / 2);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      flangeInst.setMatrixAt(idx, dummy.matrix);
    });
    flangeInst.instanceMatrix.needsUpdate = true;
    this.levelGroup.add(flangeInst);

    const riserGeo = this.trackGeometry(new THREE.CylinderGeometry(0.065, 0.065, h - 0.4, 8));
    const riserInst = new THREE.InstancedMesh(riserGeo, rustedMat, riserPositions.length);
    riserPositions.forEach((rp, idx) => {
      dummy.position.set(rp.x, h / 2, rp.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      riserInst.setMatrixAt(idx, dummy.matrix);
    });
    riserInst.instanceMatrix.needsUpdate = true;
    this.levelGroup.add(riserInst);

    const valveWheelGeo = this.trackGeometry(new THREE.TorusGeometry(0.15, 0.025, 8, 16));
    const valveInst = new THREE.InstancedMesh(valveWheelGeo, valveRedMat, valvePositions.length);
    valvePositions.forEach((vp, idx) => {
      dummy.position.set(vp.x, vp.y, vp.z);
      dummy.rotation.set(0, vp.nz > 0 ? 0 : Math.PI, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      valveInst.setMatrixAt(idx, dummy.matrix);
    });
    valveInst.instanceMatrix.needsUpdate = true;
    this.levelGroup.add(valveInst);

    // Analog pressure dials + 90-degree pipe elbows connecting wall mains into risers
    const elbowGeo = this.trackGeometry(new THREE.TorusGeometry(0.2, 0.075, 8, 12, Math.PI / 2));
    const elbowInst = new THREE.InstancedMesh(elbowGeo, steelMat, riserPositions.length);
    riserPositions.forEach((rp, idx) => {
      const isNorth = rp.z < 3 * t;
      dummy.position.set(rp.x, 2.52, rp.z + (isNorth ? 0.2 : -0.2));
      dummy.rotation.set(0, isNorth ? Math.PI / 2 : -Math.PI / 2, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      elbowInst.setMatrixAt(idx, dummy.matrix);
    });
    elbowInst.instanceMatrix.needsUpdate = true;
    this.levelGroup.add(elbowInst);

    const gaugeGeo = this.trackGeometry(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 14));
    const gaugeMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({ color: '#d9d4be', roughness: 0.35, metalness: 0.2 })
    );
    const gaugeInst = new THREE.InstancedMesh(gaugeGeo, gaugeMat, valvePositions.length);
    valvePositions.forEach((vp, idx) => {
      dummy.position.set(vp.x + 0.45, vp.y + 0.24, vp.z - vp.nz * 0.08);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      gaugeInst.setMatrixAt(idx, dummy.matrix);
    });
    gaugeInst.instanceMatrix.needsUpdate = true;
    this.levelGroup.add(gaugeInst);

    // 3. Structural Steel Tunnel Ribs + Recessed Floor Drainage Grates + Wet Puddles
    const ribMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({ color: '#24282b', roughness: 0.6, metalness: 0.7 })
    );
    const ribColGeo = this.trackGeometry(new THREE.BoxGeometry(0.24, h, 0.24));
    const ribBeamGeo = this.trackGeometry(new THREE.BoxGeometry(0.24, 0.22, t));
    const ribCols = [3, 5, 7, 9, 11, 13];
    const ribRows = [1, 3, 5];

    const ribBeamInst = new THREE.InstancedMesh(
      ribBeamGeo,
      ribMat,
      ribCols.length * ribRows.length
    );
    let rIdx = 0;
    for (const rc of ribCols) {
      for (const rr of ribRows) {
        dummy.position.set(rc * t, h - 0.11, (rr + 0.5) * t);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        ribBeamInst.setMatrixAt(rIdx++, dummy.matrix);
      }
    }
    ribBeamInst.instanceMatrix.needsUpdate = true;
    this.levelGroup.add(ribBeamInst);

    const grateGeo = this.trackGeometry(new THREE.PlaneGeometry(0.85, 2.2));
    const grateMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: '#202629',
        roughness: 0.28,
        metalness: 0.85,
      })
    );
    const puddleGeo = this.trackGeometry(new THREE.CircleGeometry(1.05, 16));
    const puddleMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: '#1b2629',
        roughness: 0.06,
        metalness: 0.3,
        transparent: true,
        opacity: 0.68,
      })
    );

    for (const gx of [3.5 * t, 8.5 * t, 13.5 * t]) {
      for (const gz of [1.5 * t, 3.5 * t, 5.5 * t]) {
        const grate = new THREE.Mesh(grateGeo, grateMat);
        grate.rotation.x = -Math.PI / 2;
        grate.rotation.z = Math.PI / 2;
        grate.position.set(gx, 0.008, gz);
        this.levelGroup.add(grate);
      }
    }
    for (const [px, pz] of [
      [5.2 * t, 1.5 * t],
      [10.2 * t, 3.5 * t],
      [6.4 * t, 5.5 * t],
      [12.4 * t, 1.5 * t],
    ]) {
      const puddle = new THREE.Mesh(puddleGeo, puddleMat);
      puddle.rotation.x = -Math.PI / 2;
      puddle.position.set(px, 0.005, pz);
      this.levelGroup.add(puddle);
    }
    // Unused helper geometry kept clean? Remove unused ribColGeo if not needed
    ribColGeo.dispose();

    // 4. Caged Bulkhead Sconces (Amber / Crimson via [V]) + Single-Node GLB Upgrade
    const sconceAnchors = [
      { x: 3.5 * t, z: t + 0.02, yaw: 0 },
      { x: 9.5 * t, z: t + 0.02, yaw: 0 },
      { x: 14.5 * t, z: t + 0.02, yaw: 0 },
      { x: 2.5 * t, z: 3 * t + 0.02, yaw: 0 },
      { x: 6.5 * t, z: 4 * t - 0.02, yaw: Math.PI },
      { x: 13.5 * t, z: 4 * t - 0.02, yaw: Math.PI },
      { x: 5.5 * t, z: 6 * t - 0.02, yaw: Math.PI },
      { x: 11.5 * t, z: 6 * t - 0.02, yaw: Math.PI },
    ];
    const sconceCageGeo = this.trackGeometry(new THREE.BoxGeometry(0.24, 0.34, 0.16));
    const sconceBulbGeo = this.trackGeometry(new THREE.SphereGeometry(0.075, 10, 10));
    const sconceGroups: THREE.Group[] = [];
    const sconcePlaceholders: THREE.Mesh[] = [];

    for (const sa of sconceAnchors) {
      const g = new THREE.Group();
      g.position.set(sa.x, 2.28, sa.z);
      g.rotation.y = sa.yaw;

      const cage = new THREE.Mesh(sconceCageGeo, steelMat);
      cage.position.z = 0.08;
      g.add(cage);
      sconcePlaceholders.push(cage);

      const bulbMat = this.trackMaterial(new THREE.MeshBasicMaterial({ color: '#ffb86c' }));
      this.level2BulkheadEmissives.push(bulbMat);
      const bulb = new THREE.Mesh(sconceBulbGeo, bulbMat);
      bulb.position.z = 0.14;
      g.add(bulb);
      sconcePlaceholders.push(bulb);

      const pt = new THREE.PointLight('#ff9e44', 9.5, 13, 1.65);
      pt.position.set(0, -0.1, 0.55);
      g.add(pt);
      this.level2AccentLights.push(pt);

      this.levelGroup.add(g);
      sconceGroups.push(g);
    }

    // Extract only single assembled sconce node (`industrial_caged_sconce_a`) with backplate flush at z=0
    void loadExternalModel(
      'industrial_caged_sconce',
      { subNodeName: 'industrial_caged_sconce_a', targetMaxDim: 0.44, alignBackZ: true, yOffset: -0.2 },
      isEpochValid,
      (g) => this.trackGeometry(g),
      (m) => this.trackMaterial(m),
      (tx) => this.trackLevelTexture(tx)
    ).then((sconceProto) => {
      if (!sconceProto) return;
      sconcePlaceholders.forEach((p) => {
        p.visible = false;
      });
      sconceGroups.forEach((sg, idx) => {
        const clone = idx === 0 ? sconceProto.group : sconceProto.group.clone();
        sg.add(clone);
      });
    });

    // 5. SRE Telemetry Console
    const consoleGroup = new THREE.Group();
    consoleGroup.position.set(LEVEL2_LANDMARKS.sreConsole.x, 0, LEVEL2_LANDMARKS.sreConsole.z);
    consoleGroup.rotation.y = LEVEL2_LANDMARKS.sreConsole.yaw;

    const cabinet = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(1.1, 1.45, 0.52)),
      this.trackMaterial(
        new THREE.MeshStandardMaterial({ color: '#1b2022', roughness: 0.5, metalness: 0.55 })
      )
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

    // 6. Standalone Breaker Sync Station (utility_box_02 oriented rotY: 0, face snapped to box.max.z)
    const breakerGroup = new THREE.Group();
    breakerGroup.position.set(
      LEVEL2_LANDMARKS.breakerPanel.x,
      0,
      3.0 * t + 0.06
    );
    breakerGroup.rotation.y = LEVEL2_LANDMARKS.breakerPanel.yaw;

    const breakerBox = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(0.92, 1.56, 0.48)),
      this.trackMaterial(
        new THREE.MeshStandardMaterial({ color: '#2b2d26', roughness: 0.6, metalness: 0.5 })
      )
    );
    breakerBox.position.set(0, 0.78, 0.24);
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
      this.trackGeometry(new THREE.PlaneGeometry(0.76, 0.5)),
      this.trackMaterial(
        new THREE.MeshBasicMaterial({
          map: breakerTex,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    breakerFace.position.set(0, 1.16, 0.5);
    breakerGroup.add(breakerFace);

    const switchGeo = this.trackGeometry(new THREE.BoxGeometry(0.1, 0.15, 0.06));
    const switchMat = this.trackMaterial(new THREE.MeshBasicMaterial({ color: '#FFB000' }));
    const switches: THREE.Mesh[] = [];
    for (const sx of [-0.22, 0, 0.22]) {
      const sw = new THREE.Mesh(switchGeo, switchMat);
      sw.position.set(sx, 0.74, 0.5);
      breakerGroup.add(sw);
      switches.push(sw);
    }

    this.levelGroup.add(breakerGroup);
    this.tagInteractive(breakerGroup, { kind: 'breaker' });

    void loadExternalModel(
      'utility_box_02',
      { targetMaxDim: 1.52, rotY: 0, alignBackZ: true },
      isEpochValid,
      (g) => this.trackGeometry(g),
      (m) => this.trackMaterial(m),
      (tx) => this.trackLevelTexture(tx)
    ).then((boxLoaded) => {
      if (!boxLoaded) return;
      breakerBox.visible = false;
      const frontZ = boxLoaded.box.max.z + 0.016;
      breakerFace.position.set(0, boxLoaded.size.y * 0.72, frontZ);
      for (const sw of switches) {
        sw.position.z = frontZ + 0.01;
        sw.position.y = boxLoaded.size.y * 0.42;
      }
      breakerGroup.add(boxLoaded.group);
      this.tagInteractive(boxLoaded.group, { kind: 'breaker' });
    });

    this.buildLevel2Steam(level);
  }

  private createArchSpandrelGeometry(span: number, totalHeight: number, depth: number): THREE.ExtrudeGeometry {
    const halfW = span / 2;
    const archRadius = Math.min(halfW - 0.18, totalHeight - 0.22);
    const springY = totalHeight - archRadius - 0.22;

    const shape = new THREE.Shape();
    shape.moveTo(-halfW, 0);
    shape.lineTo(-halfW, totalHeight);
    shape.lineTo(halfW, totalHeight);
    shape.lineTo(halfW, 0);
    shape.lineTo(archRadius, 0);
    shape.absarc(0, Math.max(0.05, springY), archRadius, 0, Math.PI, false);
    shape.lineTo(-halfW, 0);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: false,
      curveSegments: 20,
    });
    geo.translate(0, 0, -depth / 2);

    const pos = geo.getAttribute('position');
    const uv = geo.getAttribute('uv');
    const norm = geo.getAttribute('normal');
    if (pos && uv && norm) {
      const inv = 1 / 0.85;
      for (let i = 0; i < pos.count; i++) {
        const nx = Math.abs(norm.getX(i));
        const ny = Math.abs(norm.getY(i));
        if (ny > 0.5) {
          uv.setXY(i, pos.getX(i) * inv, pos.getZ(i) * inv);
        } else if (nx > 0.5) {
          uv.setXY(i, pos.getZ(i) * inv, pos.getY(i) * inv);
        } else {
          uv.setXY(i, pos.getX(i) * inv, pos.getY(i) * inv);
        }
      }
      uv.needsUpdate = true;
    }

    return geo;
  }

  private buildPoolSunbeams(level: LevelDefinition): void {
    if (this.reduceMotion) return;
    const t = level.tileSize;
    const h = level.wallHeight;
    const beamGeo = this.trackGeometry(new THREE.PlaneGeometry(2.4, 5.4));
    const beamPositions = [
      [4.4 * t, 4.5 * t],
      [8.6 * t, 4.5 * t],
      [4.4 * t, 8.5 * t],
      [8.6 * t, 8.5 * t],
    ];

    for (const [bx, bz] of beamPositions) {
      const mat = this.trackMaterial(
        new THREE.MeshBasicMaterial({
          color: '#dcfaff',
          transparent: true,
          opacity: 0.09,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      this.level37SunbeamMats.push(mat);

      const p1 = new THREE.Mesh(beamGeo, mat);
      p1.position.set(bx, h * 0.55, bz);
      p1.rotation.set(0.18, 0.35, -0.24);
      this.levelGroup.add(p1);

      const p2 = new THREE.Mesh(beamGeo, mat);
      p2.position.set(bx, h * 0.55, bz);
      p2.rotation.set(0.18, 0.35 + Math.PI / 2, -0.24);
      this.levelGroup.add(p2);
    }
  }

  private buildLevel37Landmarks(level: LevelDefinition, isEpochValid: () => boolean): void {
    const t = level.tileSize;
    const h = level.wallHeight;
    const worldW = level.cols * t;
    const worldD = level.rows * t;

    const tileMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        map: this.textures.poolTile,
        bumpMap: this.textures.poolTileBump,
        bumpScale: 0.025,
        roughness: 0.24,
        metalness: 0.06,
      })
    );
    this.applyPbrUpgrade(tileMat, 'pool', 1, 1, '#f4fcfd', 0.55, 0.24, isEpochValid);

    const copingMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: '#1b6d7c',
        roughness: 0.18,
        metalness: 0.1,
      })
    );
    const chromeMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({ color: '#e2ebed', roughness: 0.16, metalness: 0.88 })
    );

    // 1. Sunken Pool Basin Floor (y = -0.12) + Multi-Elevation Raised Dry Walkways (y = 0.34)
    const basinDepth = L37_WALKWAY_HEIGHT - L37_BASIN_FLOOR_Y;
    const basinFloorGeo = this.trackGeometry(
      applyBoxWorldUvs(new THREE.BoxGeometry(worldW, 0.2, worldD), 0.85)
    );
    const basinFloor = new THREE.Mesh(basinFloorGeo, tileMat);
    basinFloor.position.set(worldW / 2, L37_BASIN_FLOOR_Y - 0.1, worldD / 2);
    this.levelGroup.add(basinFloor);

    // Dual-layer Turquoise Water Surface (y = 0.18) with scrolling caustics + seamless normal ripples
    const waterGeo = this.trackGeometry(new THREE.PlaneGeometry(worldW - t * 2, worldD - t * 2));
    const waterMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        map: this.textures.waterCaustics,
        color: '#72ecf5',
        transparent: true,
        opacity: 0.62,
        roughness: 0.08,
        metalness: 0.22,
      })
    );
    this.waterMaterial = waterMat;
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(worldW / 2, L37_WATER_Y, worldD / 2);
    this.levelGroup.add(water);

    void loadExternalSingleTexture('textures/water_nor.png', 10, 10, false, isEpochValid).then(
      (norTex) => {
        if (!norTex || !this.waterMaterial) return;
        this.trackLevelTexture(norTex);
        this.waterNormalTex = norTex;
        this.waterMaterial.normalMap = norTex;
        this.waterMaterial.normalScale.set(0.42, 0.42);
        this.waterMaterial.needsUpdate = true;
      }
    );

    // Helper to place raised dry walkway slabs (top flush at L37_WALKWAY_HEIGHT = 0.34)
    const addWalkwaySlab = (minCol: number, maxCol: number, minRow: number, maxRow: number) => {
      const w = (maxCol - minCol) * t;
      const d = (maxRow - minRow) * t;
      const cx = ((minCol + maxCol) / 2) * t;
      const cz = ((minRow + maxRow) / 2) * t;
      const geo = this.trackGeometry(
        applyBoxWorldUvs(new THREE.BoxGeometry(w, basinDepth, d), 0.85)
      );
      const slab = new THREE.Mesh(geo, tileMat);
      slab.position.set(cx, L37_BASIN_FLOOR_Y + basinDepth / 2, cz);
      this.levelGroup.add(slab);
    };

    // Perimeter promenade (aligned to 3.58/9.42 so columns sit on dry deck) + Cross-Causeways
    addWalkwaySlab(1, 3.58, 1, 12); // West promenade (Spawn + Portal)
    addWalkwaySlab(9.42, 12, 1, 12); // East promenade (Exit door)
    addWalkwaySlab(3.58, 9.42, 1, 3.58); // North alcoves (Pool Breakout arcade + Tape-04)
    addWalkwaySlab(3.58, 9.42, 9.42, 12); // South alcoves
    addWalkwaySlab(3.58, 9.42, 5.55, 7.45); // East-West dry bridge + Central island
    addWalkwaySlab(5.55, 7.45, 3.58, 5.55); // North bridge
    addWalkwaySlab(5.55, 7.45, 7.45, 9.42); // South bridge

    // Dark Cobalt-Teal Bullnose Coping Curb framing the 4 sunken pool quadrants
    const addCopingBar = (cx: number, cz: number, w: number, d: number) => {
      const bar = new THREE.Mesh(
        this.trackGeometry(new THREE.BoxGeometry(w, 0.06, d)),
        copingMat
      );
      bar.position.set(cx, L37_WALKWAY_HEIGHT + 0.01, cz);
      this.levelGroup.add(bar);
    };
    const quadCols: [number, number][] = [
      [3.58, 5.55],
      [7.45, 9.42],
    ];
    const quadRows: [number, number][] = [
      [3.58, 5.55],
      [7.45, 9.42],
    ];
    for (const [c0, c1] of quadCols) {
      for (const [r0, r1] of quadRows) {
        const w = (c1 - c0) * t;
        const d = (r1 - r0) * t;
        const midX = ((c0 + c1) / 2) * t;
        const midZ = ((r0 + r1) / 2) * t;
        addCopingBar(midX, r0 * t, w + 0.14, 0.16);
        addCopingBar(midX, r1 * t, w + 0.14, 0.16);
        addCopingBar(c0 * t, midZ, 0.16, d);
        addCopingBar(c1 * t, midZ, 0.16, d);
      }
    }

    // Solid Contiguous 3-Step Submerged Tiled Staircases (meter-unit 0.38m treads anchored to basin floor)
    const treadDepth = 0.38;
    const stairWidth = 2.4;
    const stepTops = [0.2, 0.08, -0.03];
    for (let s = 0; s < stepTops.length; s++) {
      const stepH = stepTops[s] - L37_BASIN_FLOOR_Y;
      const stepY = L37_BASIN_FLOOR_Y + stepH / 2;
      const stepGeo = this.trackGeometry(
        applyBoxWorldUvs(new THREE.BoxGeometry(treadDepth, stepH, stairWidth), 0.85)
      );
      const nosingGeo = this.trackGeometry(new THREE.BoxGeometry(0.05, 0.03, stairWidth));

      const stepNW = new THREE.Mesh(stepGeo, tileMat);
      const nwX = 5.55 * t - treadDepth * (s + 0.5);
      stepNW.position.set(nwX, stepY, 4.55 * t);
      this.levelGroup.add(stepNW);
      const noseNW = new THREE.Mesh(nosingGeo, copingMat);
      noseNW.position.set(nwX - treadDepth / 2 + 0.025, stepTops[s] + 0.005, 4.55 * t);
      this.levelGroup.add(noseNW);

      const stepSE = new THREE.Mesh(stepGeo, tileMat);
      const seX = 7.45 * t + treadDepth * (s + 0.5);
      stepSE.position.set(seX, stepY, 8.45 * t);
      this.levelGroup.add(stepSE);
      const noseSE = new THREE.Mesh(nosingGeo, copingMat);
      noseSE.position.set(seX + treadDepth / 2 - 0.025, stepTops[s] + 0.005, 8.45 * t);
      this.levelGroup.add(noseSE);
    }

    // 2. Round Tiled Columns (InstancedMesh replacing square Level 0 pillars)
    const pillarCenters: { x: number; z: number }[] = [];
    for (let row = 0; row < level.rows; row++) {
      for (let col = 0; col < level.cols; col++) {
        if (getTileInLevel(level, col, row) === 'P') {
          pillarCenters.push({ x: (col + 0.5) * t, z: (row + 0.5) * t });
        }
      }
    }

    const dummy = new THREE.Object3D();
    const colGeo = this.trackGeometry(
      new THREE.CylinderGeometry(0.44, 0.44, h - L37_BASIN_FLOOR_Y, 24)
    );
    const colInst = new THREE.InstancedMesh(colGeo, tileMat, pillarCenters.length);
    const plinthGeo = this.trackGeometry(
      applyBoxWorldUvs(new THREE.BoxGeometry(1.04, 0.36, 1.04), 0.85)
    );
    const plinthInst = new THREE.InstancedMesh(plinthGeo, tileMat, pillarCenters.length);
    const capGeo = this.trackGeometry(
      applyBoxWorldUvs(new THREE.BoxGeometry(1.04, 0.28, 1.04), 0.85)
    );
    const capInst = new THREE.InstancedMesh(capGeo, tileMat, pillarCenters.length);

    pillarCenters.forEach((p, idx) => {
      dummy.position.set(p.x, (h + L37_BASIN_FLOOR_Y) / 2, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      colInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, L37_WALKWAY_HEIGHT + 0.08, p.z);
      dummy.updateMatrix();
      plinthInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, h - 0.14, p.z);
      dummy.updateMatrix();
      capInst.setMatrixAt(idx, dummy.matrix);
    });
    colInst.instanceMatrix.needsUpdate = true;
    plinthInst.instanceMatrix.needsUpdate = true;
    capInst.instanceMatrix.needsUpdate = true;
    this.levelGroup.add(colInst, plinthInst, capInst);
    this.occluderMeshes.push(colInst);

    // 3. Vaulted Semicircular Tiled Archways (Colonnades + Alcove Portals)
    const archColonadeGeo = this.trackGeometry(
      this.createArchSpandrelGeometry(2 * t - 0.84, 1.65, 0.68)
    );
    for (const colLine of [3.5, 9.5]) {
      for (const midRow of [4.5, 6.5, 8.5]) {
        const arch = new THREE.Mesh(archColonadeGeo, tileMat);
        arch.position.set(colLine * t, h - 1.65, midRow * t);
        arch.rotation.y = Math.PI / 2;
        this.levelGroup.add(arch);
        this.occluderMeshes.push(arch);
      }
    }

    const alcoveArchGeo = this.trackGeometry(
      this.createArchSpandrelGeometry(t, 1.55, 0.72)
    );
    for (const ac of [1.5, 6.5, 11.5]) {
      for (const ar of [2.5, 10.5]) {
        const arch = new THREE.Mesh(alcoveArchGeo, tileMat);
        arch.position.set(ac * t, h - 1.55, ar * t);
        this.levelGroup.add(arch);
        this.occluderMeshes.push(arch);
      }
    }

    // 4. Coffered Recessed Skylight Wells + Directional Sunlight + Sunbeams
    const beamXGeo = this.trackGeometry(
      applyBoxWorldUvs(new THREE.BoxGeometry(worldW - t * 2, 0.68, 0.46), 0.85)
    );
    for (const rowLine of [3.5, 5.5, 7.5, 9.5]) {
      const beam = new THREE.Mesh(beamXGeo, tileMat);
      beam.position.set(worldW / 2, h - 0.34, rowLine * t);
      this.levelGroup.add(beam);
    }
    const beamZGeo = this.trackGeometry(
      applyBoxWorldUvs(new THREE.BoxGeometry(0.46, 0.68, worldD - t * 2), 0.85)
    );
    for (const colLine of [3.5, 5.5, 7.5, 9.5]) {
      const beam = new THREE.Mesh(beamZGeo, tileMat);
      beam.position.set(colLine * t, h - 0.34, worldD / 2);
      this.levelGroup.add(beam);
    }

    const skyWellGeo = this.trackGeometry(new THREE.PlaneGeometry(2.3, 2.3));
    const skyWellMat = this.trackMaterial(new THREE.MeshBasicMaterial({ color: '#f3feff' }));
    for (const [sx, sz] of [
      [4.5, 4.5],
      [8.5, 4.5],
      [6.5, 6.5],
      [4.5, 8.5],
      [8.5, 8.5],
    ]) {
      const well = new THREE.Mesh(skyWellGeo, skyWellMat);
      well.rotation.x = Math.PI / 2;
      well.position.set(sx * t, h - 0.02, sz * t);
      this.levelGroup.add(well);
    }

    const sun = new THREE.DirectionalLight('#f5feff', 1.35);
    sun.position.set(18, 24, 14);
    this.levelGroup.add(sun);
    this.level37SunLight = sun;

    for (const [cx, cz] of [
      [4.5, 4.5],
      [8.5, 4.5],
      [6.5, 6.5],
      [4.5, 8.5],
      [8.5, 8.5],
      [2.0, 2.0],
      [11.0, 2.0],
      [2.0, 11.0],
      [11.0, 11.0],
    ]) {
      const pt = new THREE.PointLight('#dffbff', 12.5, 17, 1.2);
      pt.position.set(cx * t, h - 0.45, cz * t);
      this.levelGroup.add(pt);
    }

    this.buildPoolSunbeams(level);

    // 5. Brushed Stainless Steel Pool Ladders hanging cleanly into water from cobalt coping edges
    const railGeo = this.trackGeometry(new THREE.CylinderGeometry(0.032, 0.032, 1.15, 10));
    const rungGeo = this.trackGeometry(new THREE.CylinderGeometry(0.024, 0.024, 0.56, 8));
    const addPoolLadder = (lx: number, lz: number, yaw: number) => {
      const lg = new THREE.Group();
      lg.position.set(lx, 0, lz);
      lg.rotation.y = yaw;
      for (const rx of [-0.28, 0.28]) {
        const rail = new THREE.Mesh(railGeo, chromeMat);
        rail.position.set(rx, 0.42, 0);
        lg.add(rail);
      }
      for (const ry of [0.02, 0.28, 0.54]) {
        const rung = new THREE.Mesh(rungGeo, chromeMat);
        rung.rotation.z = Math.PI / 2;
        rung.position.set(0, ry, 0);
        lg.add(rung);
      }
      this.levelGroup.add(lg);
    };
    addPoolLadder(4.55 * t, 5.55 * t - 0.08, 0);
    addPoolLadder(8.45 * t, 7.45 * t + 0.08, Math.PI);

    // 6. Floating Lifebuoy Ring (rotX: -Math.PI/2 so it lies flat on water)
    const buoyGroup = new THREE.Group();
    buoyGroup.position.set(4.55 * t, L37_WATER_Y + 0.02, 4.55 * t);
    const buoyRing = new THREE.Mesh(
      this.trackGeometry(new THREE.TorusGeometry(0.42, 0.12, 12, 24)),
      this.trackMaterial(new THREE.MeshStandardMaterial({ color: '#ff6a33', roughness: 0.45 }))
    );
    buoyRing.rotation.x = Math.PI / 2;
    buoyGroup.add(buoyRing);
    this.levelGroup.add(buoyGroup);
    this.poolFloatProp = buoyGroup;

    void loadExternalModel(
      'lifebuoy',
      { targetMaxDim: 0.95, rotX: -Math.PI / 2, yOffset: -0.04 },
      isEpochValid,
      (g) => this.trackGeometry(g),
      (m) => this.trackMaterial(m),
      (tx) => this.trackLevelTexture(tx)
    ).then((buoyLoaded) => {
      if (!buoyLoaded) return;
      buoyRing.visible = false;
      buoyGroup.add(buoyLoaded.group);
    });

    // 7. Central Poolside Archive Pedestal (360-degree solid dual-sided 3D terminal kiosk)
    const pedGroup = new THREE.Group();
    pedGroup.position.set(
      LEVEL37_LANDMARKS.pedestal.x,
      L37_WALKWAY_HEIGHT,
      LEVEL37_LANDMARKS.pedestal.z
    );
    pedGroup.rotation.y = LEVEL37_LANDMARKS.pedestal.yaw;

    const base = new THREE.Mesh(
      this.trackGeometry(applyBoxWorldUvs(new THREE.BoxGeometry(0.84, 1.12, 0.84), 0.85)),
      tileMat
    );
    base.position.y = 0.56;
    pedGroup.add(base);

    const kioskPostGeo = this.trackGeometry(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 8));
    for (const px of [-0.26, 0.26]) {
      const post = new THREE.Mesh(kioskPostGeo, chromeMat);
      post.position.set(px, 1.24, 0);
      pedGroup.add(post);
    }

    const kioskCase = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(0.88, 0.58, 0.22)),
      this.trackMaterial(
        new THREE.MeshStandardMaterial({ color: '#1b2224', roughness: 0.42, metalness: 0.65 })
      )
    );
    kioskCase.position.set(0, 1.54, 0);
    pedGroup.add(kioskCase);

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
    const pedScreenGeo = this.trackGeometry(new THREE.PlaneGeometry(0.76, 0.48));
    const pedScreenMat = this.trackMaterial(new THREE.MeshBasicMaterial({ map: pedTex }));
    const pedFront = new THREE.Mesh(pedScreenGeo, pedScreenMat);
    pedFront.position.set(0, 1.54, 0.115);
    pedGroup.add(pedFront);

    const pedBack = new THREE.Mesh(pedScreenGeo, pedScreenMat);
    pedBack.position.set(0, 1.54, -0.115);
    pedBack.rotation.y = Math.PI;
    pedGroup.add(pedBack);

    this.levelGroup.add(pedGroup);
    this.tagInteractive(pedGroup, { kind: 'poolPedestal' });

    // 7B. Poolside Echo Boombox (synced to Retro CRT TV music channels)
    const boomGroup = new THREE.Group();
    boomGroup.position.set(
      LEVEL37_LANDMARKS.poolRadio.x,
      L37_WALKWAY_HEIGHT,
      LEVEL37_LANDMARKS.poolRadio.z
    );
    boomGroup.rotation.y = LEVEL37_LANDMARKS.poolRadio.yaw;

    const boomPlinth = new THREE.Mesh(
      this.trackGeometry(applyBoxWorldUvs(new THREE.BoxGeometry(0.78, 0.24, 0.36), 0.85)),
      tileMat
    );
    boomPlinth.position.y = 0.12;
    boomGroup.add(boomPlinth);

    const boomFallback = new THREE.Mesh(
      this.trackGeometry(new THREE.BoxGeometry(0.56, 0.26, 0.2)),
      this.trackMaterial(new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.45 }))
    );
    boomFallback.position.y = 0.37;
    boomGroup.add(boomFallback);

    this.levelGroup.add(boomGroup);
    this.tagInteractive(boomGroup, { kind: 'retroTv' });

    void loadExternalModel(
      'boombox',
      { targetMaxDim: 0.64, yOffset: 0.24 },
      isEpochValid,
      (g) => this.trackGeometry(g),
      (m) => this.trackMaterial(m),
      (tx) => this.trackLevelTexture(tx)
    ).then((boomLoaded) => {
      if (!boomLoaded) return;
      boomFallback.visible = false;
      boomGroup.add(boomLoaded.group);
      this.tagInteractive(boomLoaded.group, { kind: 'retroTv' });
    });

    this.buildExitDoor(
      LEVEL37_LANDMARKS.exitDoor.x,
      LEVEL37_LANDMARKS.exitDoor.z,
      LEVEL37_LANDMARKS.exitDoor.yaw,
      L37_WALKWAY_HEIGHT
    );
  }

  private buildExitDoor(x: number, z: number, yaw: number, baseY: number): void {
    const exitGroup = new THREE.Group();
    exitGroup.position.set(x, baseY, z);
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
      this.trackMaterial(
        new THREE.MeshStandardMaterial({ color: '#c4c9c2', roughness: 0.3, metalness: 0.7 })
      )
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

  setMusicDisplay(channel: string, title: string, artist: string, isPlaying: boolean): void {
    this.activeMusicMeta = { channel, title, artist, isPlaying };
    if (this.retroTvScreenCanvas && this.retroTvScreenTex) {
      drawRetroTvScreen(this.retroTvScreenCanvas, channel, title, artist, isPlaying);
      this.retroTvScreenTex.needsUpdate = true;
    }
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
    if (e.code === 'KeyR') {
      this.callbacks.onToggleRadio();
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

    const floorInfo =
      this.currentLevel.id === 'level37'
        ? getLevel37FloorInfo(this.posX, this.posZ)
        : { floorY: 0, inWater: false };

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
        this.audio.playFootstep(floorInfo.inWater);
      }
      this.lastStepSign = stepSin;
    }

    const targetFloorY =
      this.currentLevel.id === 'level37'
        ? getLevel37FloorInfo(this.posX, this.posZ).floorY
        : 0;
    this.currentFloorY += (targetFloorY - this.currentFloorY) * Math.min(1, dt * 10);

    if (this.dropOffset > 0) {
      this.dropOffset = Math.max(0, this.dropOffset - dt * 1.9);
    }

    const bobY = this.reduceMotion || !isMoving ? 0 : Math.sin(this.bobPhase) * 0.038;
    this.camera.position.set(
      this.posX,
      this.currentFloorY + EYE_HEIGHT + this.dropOffset + bobY,
      this.posZ
    );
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
      const baseY = (group.userData.baseY as number | undefined) ?? 0.34;
      group.rotation.y += dt * 1.4;
      group.position.y = baseY + Math.sin(nowSec * 2.4 + idxKey.length) * 0.04;
    });

    if (this.waterMaterial) {
      this.waterMaterial.opacity = 0.58 + Math.sin(nowSec * 1.5) * 0.05;
      this.textures.waterCaustics.offset.x = (this.textures.waterCaustics.offset.x + dt * 0.032) % 1;
      this.textures.waterCaustics.offset.y = (this.textures.waterCaustics.offset.y + dt * 0.02) % 1;
      if (this.waterNormalTex) {
        this.waterNormalTex.offset.x = (this.waterNormalTex.offset.x - dt * 0.026) % 1;
        this.waterNormalTex.offset.y = (this.waterNormalTex.offset.y + dt * 0.018) % 1;
      }
    }

    if (this.poolFloatProp) {
      this.poolFloatProp.position.y = L37_WATER_Y + 0.02 + Math.sin(nowSec * 1.8) * 0.025;
      this.poolFloatProp.rotation.y += dt * 0.25;
      this.poolFloatProp.rotation.z = Math.sin(nowSec * 1.3) * 0.04;
    }

    for (const plume of this.steamPlumes) {
      const posAttr = plume.points.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < plume.phases.length; i++) {
        let p = plume.phases[i] + dt * 0.95;
        if (p > 1) p -= 1;
        plume.phases[i] = p;
        const spread = p * 0.35;
        posAttr.setXYZ(
          i,
          plume.origin.x + plume.dir.x * p * 1.1 + Math.sin(i * 1.7 + p * 6) * spread,
          plume.origin.y + plume.dir.y * p * 1.1 + p * 0.45,
          plume.origin.z + plume.dir.z * p * 1.1 + Math.cos(i * 2.1 + p * 6) * spread
        );
      }
      posAttr.needsUpdate = true;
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
    this.envRenderTarget?.dispose();
    this.envRenderTarget = null;
    this.scene.environment = null;
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
