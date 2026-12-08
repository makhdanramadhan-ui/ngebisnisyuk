"use client";

import { MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { buildStorefrontGroup, disposeObject3D } from "./storefrontGeometry";

const CLOTH_COLORS = [
  0x5266eb, 0x188554, 0x007f95, 0xc45000, 0xd03275, 0x8971b8, 0x77c599, 0xa38131,
];

type Walker = {
  obj: THREE.Object3D;
  legL: THREE.Object3D;
  legR: THREE.Object3D;
  armL: THREE.Object3D;
  armR: THREE.Object3D;
  cx: number;
  cz: number;
  ax: number;
  az: number;
  sx: number;
  sz: number;
  phase: number;
  stride: number;
};

type Person = {
  group: THREE.Group;
  legL: THREE.Object3D;
  legR: THREE.Object3D;
  armL: THREE.Object3D;
  armR: THREE.Object3D;
};

type Car = {
  group: THREE.Group;
  axis: "x" | "z";
  base: number;
  range: number;
  speed: number;
  phase: number;
};

function makeWindowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#181822";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const cols = 4;
    const rows = 6;
    const cw = canvas.width / cols;
    const ch = canvas.height / rows;
    const warm = ["#ffd27a", "#ffb45e", "#fff0b8", "#9cc0ff", "#ffe6a0", "#ff8a5c"];
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const lit = Math.random() > 0.4;
        ctx.fillStyle = lit ? warm[Math.floor(Math.random() * warm.length)] : "#242432";
        ctx.fillRect(x * cw + 3, y * ch + 3, cw - 6, ch - 6);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePerson(seed: number): Person {
  const group = new THREE.Group();
  const shirt = new THREE.MeshStandardMaterial({
    color: CLOTH_COLORS[seed % CLOTH_COLORS.length],
    roughness: 0.75,
    metalness: 0.05,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf2c9a0, roughness: 0.7 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2b2b3a, roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x2b2233, roughness: 0.9 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.28, 4, 10), shirt);
  torso.position.y = 0.5;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), skinMat);
  head.position.y = 0.74;
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairMat,
  );
  hair.position.y = 0.74;

  // Limbs are pivot groups so they can swing around the hip / shoulder
  const legGeo = new THREE.CapsuleGeometry(0.045, 0.26, 3, 6);
  const hipY = 0.34;
  const legL = new THREE.Group();
  legL.position.set(-0.06, hipY, 0);
  const legLMesh = new THREE.Mesh(legGeo, pantsMat);
  legLMesh.position.y = -0.13;
  legL.add(legLMesh);
  const legR = new THREE.Group();
  legR.position.set(0.06, hipY, 0);
  const legRMesh = new THREE.Mesh(legGeo, pantsMat);
  legRMesh.position.y = -0.13;
  legR.add(legRMesh);

  const armGeo = new THREE.CapsuleGeometry(0.035, 0.24, 3, 6);
  const shoulderY = 0.6;
  const armL = new THREE.Group();
  armL.position.set(-0.145, shoulderY, 0);
  const armLMesh = new THREE.Mesh(armGeo, shirt);
  armLMesh.position.y = -0.12;
  armL.add(armLMesh);
  const armR = new THREE.Group();
  armR.position.set(0.145, shoulderY, 0);
  const armRMesh = new THREE.Mesh(armGeo, shirt);
  armRMesh.position.y = -0.12;
  armR.add(armRMesh);

  group.add(torso, head, hair, legL, legR, armL, armR);
  return { group, legL, legR, armL, armR };
}

function makeSeatedPerson(seed: number): THREE.Group {
  const group = new THREE.Group();
  const shirt = new THREE.MeshStandardMaterial({
    color: CLOTH_COLORS[seed % CLOTH_COLORS.length],
    roughness: 0.75,
    metalness: 0.05,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf2c9a0, roughness: 0.7 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2b2b3a, roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x2b2233, roughness: 0.9 });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.18), pantsMat);
  seat.position.set(0, 0.18, -0.02);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.04), pantsMat);
  back.position.set(0, 0.31, -0.1);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.22, 4, 10), shirt);
  torso.position.y = 0.42;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), skinMat);
  head.position.y = 0.62;
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairMat,
  );
  hair.position.y = 0.62;

  // Thighs (horizontal) + shins (vertical) bent into a sitting pose
  const thighGeo = new THREE.CapsuleGeometry(0.05, 0.14, 3, 6);
  const shinGeo = new THREE.CapsuleGeometry(0.045, 0.16, 3, 6);
  // Arms reaching forward toward the table
  const armGeo = new THREE.CapsuleGeometry(0.035, 0.2, 3, 6);
  for (const side of [-1, 1]) {
    const thigh = new THREE.Mesh(thighGeo, pantsMat);
    thigh.rotation.x = Math.PI / 2;
    thigh.position.set(side * 0.055, 0.22, 0.11);
    const shin = new THREE.Mesh(shinGeo, pantsMat);
    shin.position.set(side * 0.055, 0.1, 0.2);
    const arm = new THREE.Mesh(armGeo, shirt);
    arm.rotation.x = Math.PI / 2.4;
    arm.position.set(side * 0.11, 0.44, 0.12);
    group.add(thigh, shin, arm);
  }

  group.add(seat, back, torso, head, hair);
  return group;
}

function makeDiningSet(seedA: number, seedB: number): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4a35, roughness: 0.7 });
  const topMat = new THREE.MeshStandardMaterial({ color: 0x8a6a4f, roughness: 0.6 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xe8e8f0, roughness: 0.5 });
  const foodMat = new THREE.MeshStandardMaterial({ color: 0xd98a4a, roughness: 0.6 });

  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 8), woodMat);
  leg.position.y = 0.1;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 16), topMat);
  top.position.y = 0.21;
  group.add(leg, top);

  for (const side of [-1, 1]) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 14), plateMat);
    plate.position.set(side * 0.06, 0.23, side * 0.02);
    const food = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), foodMat);
    food.position.set(side * 0.06, 0.245, side * 0.02);
    group.add(plate, food);
  }

  const dinerA = makeSeatedPerson(seedA);
  dinerA.position.set(0, 0, -0.18);
  const dinerB = makeSeatedPerson(seedB);
  dinerB.position.set(0, 0, 0.18);
  dinerB.rotation.y = Math.PI;
  group.add(dinerA, dinerB);

  return group;
}

export function LocationScoutDiorama() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      });
    } catch {
      const id = window.requestAnimationFrame(() => setWebglFallback(true));
      return () => window.cancelAnimationFrame(id);
    }

    // Mobile stability guardrails (design.md §10.7)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = false;
    renderer.setClearColor(0x000000, 0);

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 320;
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(4.4, 3.9, 5.2);
    camera.lookAt(0, 1.1, -0.2);

    // Night-city lighting: dim, cool moonlit base so lamps & windows glow
    const ambient = new THREE.AmbientLight(0x9aa6d6, 0.6);
    const keyLight = new THREE.DirectionalLight(0xf4f5f9, 0.75);
    keyLight.position.set(5, 8, 4);
    const fillLight = new THREE.DirectionalLight(0x5a6cae, 0.4);
    fillLight.position.set(-6, 4, -4);
    scene.add(ambient, keyLight, fillLight);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const walkers: Walker[] = [];

    // Ground plate (night asphalt)
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 3.4, 0.18, 56),
      new THREE.MeshStandardMaterial({ color: 0x171720, roughness: 0.95 }),
    );
    ground.position.y = -0.09;
    worldGroup.add(ground);

    // Starfield for the night sky
    const starCount = 160;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i += 1) {
      starPositions[i * 3] = (Math.random() - 0.5) * 16;
      starPositions[i * 3 + 1] = 2.6 + Math.random() * 5;
      starPositions[i * 3 + 2] = -1.5 - Math.random() * 8;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xe6ecff,
      size: 0.07,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      sizeAttenuation: true,
    });
    worldGroup.add(new THREE.Points(starGeo, starMat));

    // Main avenue leading to the storefront, with sidewalks & lane markings
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x2a2833, roughness: 0.9 });
    const avenue = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.04, 2.5), roadMat);
    avenue.position.set(0, 0.02, 2.0);
    worldGroup.add(avenue);

    const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x3a3a48, roughness: 0.9 });
    for (const sx of [-0.98, 0.98]) {
      const walk = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 2.5), sidewalkMat);
      walk.position.set(sx, 0.035, 2.0);
      worldGroup.add(walk);
    }

    const laneMat = new THREE.MeshStandardMaterial({
      color: 0xe8e8f0,
      emissive: 0xb9bccd,
      emissiveIntensity: 0.35,
      roughness: 0.6,
    });
    for (let z = 1.15; z <= 3.0; z += 0.42) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 0.22), laneMat);
      dash.position.set(0, 0.045, z);
      worldGroup.add(dash);
    }

    // Center plaza + target highlight disc
    const plaza = new THREE.Mesh(
      new THREE.CircleGeometry(1.05, 40),
      new THREE.MeshStandardMaterial({ color: 0x20202b, roughness: 0.9 }),
    );
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.y = 0.03;
    worldGroup.add(plaza);

    const targetDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.8, 40),
      new THREE.MeshBasicMaterial({
        color: 0x5266eb,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }),
    );
    targetDisc.rotation.x = -Math.PI / 2;
    targetDisc.position.y = 0.035;
    worldGroup.add(targetDisc);

    // Surrounding neighborhood blocks — lit windows for a night-city skyline
    const windowTex = makeWindowTexture();
    const windowMat = new THREE.MeshStandardMaterial({
      color: 0x54546e,
      roughness: 0.85,
      metalness: 0.02,
      emissive: 0xffffff,
      emissiveMap: windowTex,
      emissiveIntensity: 0.95,
    });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x60607a, roughness: 0.9 });
    const blockMats: THREE.Material[] = [
      windowMat,
      windowMat,
      roofMat,
      roofMat,
      windowMat,
      windowMat,
    ];
    const blockData: Array<[number, number, number, number]> = [
      // Left-side buildings (tall)
      [-1.95, 1.5, 0.72, 1.6],
      [-2.5, 0.2, 0.62, 2.0],
      [-2.0, -1.2, 0.72, 1.75],
      // Skyline behind the store (tall, does not block it)
      [-0.7, -2.3, 0.85, 2.2],
      [0.6, -2.5, 0.72, 1.95],
      [1.8, -2.2, 0.7, 1.7],
      // Right-side buildings (tall)
      [2.05, -0.9, 0.7, 1.85],
      [2.6, 0.7, 0.6, 1.45],
      // Far front corners kept short so they never hide the store
      [2.7, 2.2, 0.55, 0.7],
      [-2.7, 2.3, 0.55, 0.8],
    ];
    for (const [x, z, w, h] of blockData) {
      const block = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), blockMats);
      block.position.set(x, h / 2, z);
      worldGroup.add(block);
    }

    // Center target storefront (minimarket uses indigo accent = "your business")
    const storefront = buildStorefrontGroup("minimarket");
    worldGroup.add(storefront);

    // Two customers eating at a little table beside our store
    const diningSet = makeDiningSet(7, 4);
    diningSet.position.set(1.22, 0, 0.3);
    worldGroup.add(diningSet);

    // Rising coins ("uang bertambah")
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf5c451,
      emissive: 0x8a5a12,
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.6,
    });
    const coinGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.03, 20);

    const floatCoins: Array<{ mesh: THREE.Mesh; x: number; phase: number; speed: number }> = [];
    for (let i = 0; i < 6; i += 1) {
      const mesh = new THREE.Mesh(coinGeo, goldMat);
      const angle = (i / 6) * Math.PI * 2 + 0.4;
      const radius = 0.55 + (i % 2) * 0.3;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius * 0.7 + 0.35;
      mesh.position.set(x, 0.4, z);
      mesh.rotation.x = Math.PI / 2;
      worldGroup.add(mesh);
      floatCoins.push({ mesh, x, phase: i * 1.1, speed: 0.55 + (i % 3) * 0.12 });
    }

    // Street lamps along the sidewalks (glowing night lights)
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x2a2a36, roughness: 0.8 });
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xffe6a0,
      emissive: 0xffca6a,
      emissiveIntensity: 1.7,
      roughness: 0.4,
    });
    const lampPositions: Array<[number, number]> = [
      [1.05, 0.72],
      [-1.05, 0.72],
      [1.05, -0.72],
      [-1.05, -0.72],
      [2.45, 0.72],
      [-2.45, -0.72],
      [0.72, 2.45],
      [-0.72, -2.45],
    ];
    for (const [lx, lz] of lampPositions) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 6), poleMat);
      pole.position.set(lx, 0.36, lz);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), lampMat);
      bulb.position.set(lx, 0.74, lz);
      worldGroup.add(pole, bulb);
    }

    // A couple of cars with headlights driving on the outer road segments
    const cars: Car[] = [];
    function addCar(
      bodyColor: number,
      axis: "x" | "z",
      lane: number,
      base: number,
      speed: number,
      phase: number,
    ): void {
      const group = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.13, 0.2),
        new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.5, metalness: 0.4 }),
      );
      body.position.y = 0.13;
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.1, 0.17),
        new THREE.MeshStandardMaterial({ color: 0x1a1a24, roughness: 0.3, metalness: 0.5 }),
      );
      cabin.position.set(-0.02, 0.24, 0);
      const headMat = new THREE.MeshStandardMaterial({
        color: 0xfff2c4,
        emissive: 0xfff0b8,
        emissiveIntensity: 1.7,
        roughness: 0.3,
      });
      const tailMat = new THREE.MeshStandardMaterial({
        color: 0xff5a5a,
        emissive: 0xff3b3b,
        emissiveIntensity: 1.5,
        roughness: 0.3,
      });
      const headL = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), headMat);
      headL.position.set(0.17, 0.13, 0.06);
      const headR = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), headMat);
      headR.position.set(0.17, 0.13, -0.06);
      const tailL = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), tailMat);
      tailL.position.set(-0.17, 0.13, 0.06);
      const tailR = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), tailMat);
      tailR.position.set(-0.17, 0.13, -0.06);
      group.add(body, cabin, headL, headR, tailL, tailR);

      if (axis === "x") {
        group.position.set(base, 0, lane);
      } else {
        group.position.set(lane, 0, base);
      }
      worldGroup.add(group);
      cars.push({ group, axis, base, range: 0.7, speed, phase });
    }
    addCar(0x8a93b8, "z", -0.45, 2.1, 0.5, 0);
    addCar(0xb87f6a, "z", 0.45, 1.8, 0.42, 2.4);

    // Pedestrians with a walking gait, following varied organic paths
    function addWalker(
      seed: number,
      cx: number,
      cz: number,
      ax: number,
      az: number,
      sx: number,
      sz: number,
      phase: number,
      stride: number,
    ): void {
      const person = makePerson(seed);
      worldGroup.add(person.group);
      walkers.push({
        obj: person.group,
        legL: person.legL,
        legR: person.legR,
        armL: person.armL,
        armR: person.armR,
        cx,
        cz,
        ax,
        az,
        sx,
        sz,
        phase,
        stride,
      });
    }

    // Strolling along the avenue sidewalks (kept off the roadway)
    addWalker(1, -1.0, 2.0, 0, 0.82, 0, 0.5, 0, 8);
    addWalker(3, 1.0, 2.1, 0, 0.72, 0, 0.42, 1.7, 7);
    // Circling the storefront plaza (never stepping onto the roadway)
    addWalker(5, -1.02, 0.0, 0.06, 0.5, 0.4, 0.5, 0.6, 6);
    addWalker(0, 0.0, -0.92, 0.55, 0.06, 0.35, 0.5, 2.4, 6.5);
    addWalker(6, -0.95, 0.45, 0.05, 0.2, 0.4, 0.6, 3.1, 6);

    // Idle customers near the storefront
    const idleFigures: Array<{ person: Person; phase: number }> = [];
    const idleLayout: Array<[number, number, number]> = [
      [0.85, 0.5, 2],
      [-0.85, 0.5, 4],
      [0.0, 0.6, 6],
    ];
    for (const [x, z, seed] of idleLayout) {
      const person = makePerson(seed);
      person.group.position.set(x, 0, z);
      person.group.rotation.y = Math.atan2(-x, -z);
      worldGroup.add(person.group);
      idleFigures.push({ person, phase: seed * 0.6 });
    }

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId: number | null = null;
    let isVisible = true;
    let isTabActive = !document.hidden;
    let elapsed = 0;
    let lastTime = performance.now();

    const renderFrame = () => {
      if (!renderer) return;
      renderer.render(scene, camera);
    };

    const tick = (now: number) => {
      if (!isVisible || !isTabActive || prefersReducedMotion) {
        rafId = null;
        return;
      }
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      for (const walker of walkers) {
        const tx = walker.sx * elapsed + walker.phase;
        const tz = walker.sz * elapsed + walker.phase;
        walker.obj.position.x = walker.cx + Math.sin(tx) * walker.ax;
        walker.obj.position.z = walker.cz + Math.sin(tz) * walker.az;

        const vx = Math.cos(tx) * walker.ax * walker.sx;
        const vz = Math.cos(tz) * walker.az * walker.sz;
        const speed = Math.hypot(vx, vz);
        if (speed > 0.001) {
          walker.obj.rotation.y = Math.atan2(vx, vz);
        }

        const gait = elapsed * walker.stride + walker.phase;
        const swing = Math.sin(gait) * Math.min(0.85, 0.25 + speed * 3);
        walker.legL.rotation.x = swing;
        walker.legR.rotation.x = -swing;
        walker.armL.rotation.x = -swing * 0.8;
        walker.armR.rotation.x = swing * 0.8;
        walker.obj.position.y = Math.abs(Math.sin(gait)) * 0.02;
      }

      for (const figure of idleFigures) {
        const bob = elapsed * 1.1 + figure.phase;
        figure.person.group.position.y = Math.sin(bob) * 0.008;
        figure.person.group.rotation.z = Math.sin(bob * 0.7) * 0.03;
        figure.person.armL.rotation.x = Math.sin(bob * 0.9) * 0.08;
        figure.person.armR.rotation.x = Math.sin(bob * 0.9 + 1) * 0.08;
      }

      // Night ambiance: twinkling stars, flickering windows & lamps
      starMat.opacity = 0.6 + Math.sin(elapsed * 1.3) * 0.2;
      windowMat.emissiveIntensity = 0.9 + Math.sin(elapsed * 0.8) * 0.12;
      lampMat.emissiveIntensity = 1.55 + Math.sin(elapsed * 1.7) * 0.2;

      for (const car of cars) {
        const t = elapsed * car.speed + car.phase;
        const offset = Math.sin(t) * car.range;
        const velocity = Math.cos(t);
        if (car.axis === "x") {
          car.group.position.x = car.base + offset;
          car.group.rotation.y = velocity >= 0 ? 0 : Math.PI;
        } else {
          car.group.position.z = car.base + offset;
          car.group.rotation.y = velocity >= 0 ? -Math.PI / 2 : Math.PI / 2;
        }
      }

      // Rising coins (uang bertambah)
      for (const fc of floatCoins) {
        const life = ((elapsed * fc.speed + fc.phase) % 2.2) / 2.2;
        fc.mesh.position.y = 0.35 + life * 1.6;
        fc.mesh.position.x = fc.x + Math.sin(elapsed * 0.8 + fc.phase) * 0.05;
        fc.mesh.rotation.x = Math.PI / 2 + Math.sin(elapsed * 1.5 + fc.phase) * 0.5;
        fc.mesh.rotation.y = elapsed * 3 + fc.phase;
        fc.mesh.scale.setScalar(0.35 + Math.sin(life * Math.PI) * 0.75);
      }

      worldGroup.rotation.y = Math.sin(elapsed * 0.2) * 0.08;

      renderFrame();
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (prefersReducedMotion) {
        renderFrame();
        return;
      }
      if (rafId === null && isVisible && isTabActive) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        if (isVisible) {
          startLoop();
        } else if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      },
      { threshold: 0.05 },
    );
    observer.observe(container);

    const handleVisibility = () => {
      isTabActive = !document.hidden;
      if (isTabActive) {
        startLoop();
      } else if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    const handleResize = () => {
      if (!renderer || !container) return;
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 320;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderFrame();
    };
    window.addEventListener("resize", handleResize);

    renderFrame();
    startLoop();

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("resize", handleResize);
      disposeObject3D(worldGroup);
      starGeo.dispose();
      starMat.dispose();
      windowTex.dispose();
      renderer?.dispose();
      if (container) container.innerHTML = "";
    };
  }, []);

  return (
    <div className="mercury-card relative overflow-hidden rounded-3xl bg-gradient-to-b from-[#232334] to-[#1A1A26] p-4">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-6 top-6 z-10 h-9 w-9 rounded-full shadow-[0_0_36px_10px_rgba(244,240,216,0.22)]"
        style={{
          background: "radial-gradient(circle at 34% 32%, #fdf8e3 0%, #ece5c6 55%, #d3cba9 100%)",
        }}
      />
      {webglFallback ? (
        <div className="flex h-[280px] flex-col items-center justify-center gap-3 text-center sm:h-[340px] lg:h-[420px]">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#5266EB]/15 text-[#9CB4E8]">
            <MapPin className="h-8 w-8" aria-hidden="true" />
          </span>
          <p className="text-xs text-[#C3C3CC]">Ilustrasi peta potensi & kompetitor di sekitar lokasi</p>
        </div>
      ) : (
        <div
          ref={containerRef}
          aria-label="Diorama 3D peta potensi lokasi dan kompetitor di sekitar calon tempat usaha"
          className="h-[280px] w-full sm:h-[340px] lg:h-[420px]"
        />
      )}
    </div>
  );
}
