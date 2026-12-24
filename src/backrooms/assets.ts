import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * 100x Cut Seam: set to `false` (or delete `public/backrooms/`) to force
 * 100% procedural canvas textures, primitive geometry, and Web Audio fallback.
 */
export const ENABLE_EXTERNAL_ASSETS = true;

export interface ExternalPbrMaps {
  diff: THREE.Texture;
  nor: THREE.Texture;
  rough: THREE.Texture;
}

export interface LoadModelOptions {
  subNodeName?: string;
  targetMaxDim?: number;
  targetScale?: number;
  yOffset?: number;
  rotX?: number;
  rotY?: number;
  alignBackZ?: boolean;
}

export interface LoadedModelResult {
  group: THREE.Group;
  size: THREE.Vector3;
  box: THREE.Box3;
}

const BASE = import.meta.env.BASE_URL || '/';

export function backroomsAssetUrl(relPath: string): string {
  const normalizedBase = BASE.endsWith('/') ? BASE : `${BASE}/`;
  const cleanRel = relPath.startsWith('/') ? relPath.slice(1) : relPath;
  return `${normalizedBase}backrooms/${cleanRel}`;
}

let sharedTextureLoader: THREE.TextureLoader | null = null;
let sharedGltfLoader: GLTFLoader | null = null;

function getTextureLoader(): THREE.TextureLoader {
  if (!sharedTextureLoader) {
    sharedTextureLoader = new THREE.TextureLoader();
  }
  return sharedTextureLoader;
}

function getGltfLoader(): GLTFLoader {
  if (!sharedGltfLoader) {
    sharedGltfLoader = new GLTFLoader();
  }
  return sharedGltfLoader;
}

function loadTextureAsync(url: string, isColor: boolean): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    getTextureLoader().load(
      url,
      (tex) => {
        tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        resolve(tex);
      },
      undefined,
      (err) => reject(err)
    );
  });
}

function disposeObjectResources(root: THREE.Object3D): void {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry?.dispose();
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat) continue;
      const std = mat as THREE.MeshStandardMaterial;
      std.map?.dispose();
      std.normalMap?.dispose();
      std.roughnessMap?.dispose();
      std.metalnessMap?.dispose();
      std.aoMap?.dispose();
      std.emissiveMap?.dispose();
      mat.dispose();
    }
  });
}

export async function loadExternalSingleTexture(
  relPath: string,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
  isStillValid: () => boolean
): Promise<THREE.Texture | null> {
  if (!ENABLE_EXTERNAL_ASSETS || !isStillValid()) return null;
  try {
    const tex = await loadTextureAsync(backroomsAssetUrl(relPath), isColor);
    if (!isStillValid()) {
      tex.dispose();
      return null;
    }
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.needsUpdate = true;
    return tex;
  } catch {
    return null;
  }
}

export async function loadExternalPbrMaps(
  prefix: string,
  repeatX: number,
  repeatY: number,
  isStillValid: () => boolean
): Promise<ExternalPbrMaps | null> {
  if (!ENABLE_EXTERNAL_ASSETS || !isStillValid()) return null;
  try {
    const [diff, nor, rough] = await Promise.all([
      loadTextureAsync(backroomsAssetUrl(`textures/${prefix}_diff.jpg`), true),
      loadTextureAsync(backroomsAssetUrl(`textures/${prefix}_nor.jpg`), false),
      loadTextureAsync(backroomsAssetUrl(`textures/${prefix}_rough.jpg`), false),
    ]);

    if (!isStillValid()) {
      diff.dispose();
      nor.dispose();
      rough.dispose();
      return null;
    }

    for (const tex of [diff, nor, rough]) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
      tex.needsUpdate = true;
    }

    return { diff, nor, rough };
  } catch {
    return null;
  }
}

export async function loadExternalModel(
  slug: string,
  options: LoadModelOptions,
  isStillValid: () => boolean,
  trackGeo: <T extends THREE.BufferGeometry>(geo: T) => T,
  trackMat: <T extends THREE.Material>(mat: T) => T,
  trackTex: <T extends THREE.Texture>(tex: T) => T
): Promise<LoadedModelResult | null> {
  if (!ENABLE_EXTERNAL_ASSETS || !isStillValid()) return null;

  try {
    const url = backroomsAssetUrl(`models/${slug}/${slug}_1k.gltf`);
    const gltf = await getGltfLoader().loadAsync(url);

    if (!isStillValid()) {
      disposeObjectResources(gltf.scene);
      return null;
    }

    let root: THREE.Object3D = gltf.scene;
    if (options.subNodeName) {
      const targetNode = gltf.scene.getObjectByName(options.subNodeName);
      if (targetNode) {
        const extracted = targetNode.clone();
        extracted.position.set(0, 0, 0);
        // Dispose unused sibling palette nodes so only the selected node stays tracked
        gltf.scene.traverse((child) => {
          if (child === targetNode || targetNode.getObjectById(child.id)) return;
          const mesh = child as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.geometry?.dispose();
        });
        root = extracted;
      }
    }

    if (options.rotX) root.rotation.x = options.rotX;
    if (options.rotY) root.rotation.y = options.rotY;
    root.updateMatrixWorld(true);

    const rawBox = new THREE.Box3().setFromObject(root);
    const rawSize = new THREE.Vector3();
    rawBox.getSize(rawSize);

    const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.001);
    const scale =
      options.targetScale ?? (options.targetMaxDim ? options.targetMaxDim / maxDim : 1);
    root.scale.setScalar(scale);
    root.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(root);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);
    root.position.x -= scaledCenter.x;
    root.position.z -= options.alignBackZ ? scaledBox.min.z : scaledCenter.z;
    root.position.y -= scaledBox.min.y - (options.yOffset ?? 0);
    root.updateMatrixWorld(true);

    const finalBox = new THREE.Box3().setFromObject(root);
    const finalSize = new THREE.Vector3();
    finalBox.getSize(finalSize);

    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (mesh.geometry) trackGeo(mesh.geometry);
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        if (!mat) continue;
        trackMat(mat);
        const std = mat as THREE.MeshStandardMaterial;
        for (const t of [
          std.map,
          std.normalMap,
          std.roughnessMap,
          std.metalnessMap,
          std.aoMap,
          std.emissiveMap,
        ]) {
          if (t) trackTex(t);
        }
      }
    });

    const wrapper = new THREE.Group();
    wrapper.add(root);
    return { group: wrapper, size: finalSize, box: finalBox };
  } catch {
    return null;
  }
}
