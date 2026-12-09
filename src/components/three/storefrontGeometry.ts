import * as THREE from "three";
import { CATEGORY_META } from "@/lib/client/constants";
import type { BusinessCategory } from "@/lib/scoring/types";

/**
 * Builds a lightweight (< 400 triangles) procedural Mercury-styled architectural
 * storefront miniature for one of the 8 canonical business categories.
 */
export function buildStorefrontGroup(category: BusinessCategory): THREE.Group {
  const accentHex = CATEGORY_META[category].color;
  const group = new THREE.Group();

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.85,
    metalness: 0.05,
  });
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0xededf3,
    roughness: 0.9,
    metalness: 0.02,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xdddde5,
    roughness: 0.8,
    metalness: 0.05,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x272735,
    roughness: 0.25,
    metalness: 0.3,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    roughness: 0.55,
    metalness: 0.1,
  });

  // Soft flat shadow disc (zero real-time shadow maps for mobile stability)
  const shadowGeo = new THREE.CircleGeometry(1.15, 24);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x1c1c23,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.01;
  group.add(shadowMesh);

  // Plinth base
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 1.4), baseMat);
  plinth.position.y = 0.07;
  group.add(plinth);

  // Main body
  const bodyHeight = category === "minimarket" || category === "apotek" ? 1.05 : 0.92;
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.36, bodyHeight, 1.12), wallMat);
  body.position.y = 0.14 + bodyHeight / 2;
  group.add(body);

  // Roof parapet
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.12, 1.2), trimMat);
  roof.position.y = 0.14 + bodyHeight + 0.06;
  group.add(roof);

  // Front storefront window
  const windowMesh = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.42, 0.05), glassMat);
  windowMesh.position.set(0, 0.46, 0.56);
  group.add(windowMesh);

  // Accent signboard / awning band
  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.16, 0.28), accentMat);
  awning.position.set(0, 0.82, 0.62);
  awning.rotation.x = 0.2;
  group.add(awning);

  // Category-specific rooftop accent silhouette
  if (category === "kafe" || category === "angkringan" || category === "minuman_kekinian") {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.3, 14), accentMat);
    cup.position.set(0.32, 0.14 + bodyHeight + 0.25, 0);
    group.add(cup);
  } else if (category === "apotek") {
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.12), accentMat);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.12), accentMat);
    crossH.position.set(0, 0.14 + bodyHeight + 0.32, 0.25);
    crossV.position.set(0, 0.14 + bodyHeight + 0.32, 0.25);
    group.add(crossH, crossV);
  } else if (category === "laundry" || category === "cuci_kendaraan" || category === "depot_air") {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 16), accentMat);
    drum.rotation.x = Math.PI / 2;
    drum.position.set(0, 0.14 + bodyHeight + 0.28, 0.22);
    group.add(drum);
  } else if (category === "barbershop" || category === "klinik_kecantikan") {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.46, 12), accentMat);
    pole.position.set(0.56, 0.56, 0.62);
    group.add(pole);
  } else if (category === "bengkel" || category === "bengkel_mobil") {
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 0.52), accentMat);
    canopy.position.set(0, 0.96, 0.72);
    group.add(canopy);
  } else {
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 0.1), accentMat);
    sign.position.set(0, 0.14 + bodyHeight + 0.22, 0.28);
    group.add(sign);
  }

  return group;
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
      obj.geometry.dispose();
      const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of materials) {
        mat.dispose();
      }
    }
  });
}
