import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  BLACK,
  BackgammonGame,
  PlayerColor,
  WHITE,
  getPointLayout,
} from '../models/BackgammonModel';
import type { BoardClickMove } from '../models/GameSessionTypes';
import {
  createCheckerTexture,
  createContactShadowTexture,
  createPointInlayTexture,
  createWalnutTexture,
} from './PersianTextures';

interface Tween {
  mesh: THREE.Object3D;
  from: THREE.Vector3;
  to: THREE.Vector3;
  t0: number;
  dur: number;
  lift: number;
  remove: boolean;
}

interface LastMeshes {
  points: Record<number, THREE.Object3D[]>;
  bar: Record<PlayerColor, THREE.Object3D[]>;
}

export interface Board3DCallbacks {
  getGame: () => BackgammonGame;
  isInteractionBlocked: () => boolean;
  onMoveSelected: (move: BoardClickMove) => void;
  onContextLostChange?: (lost: boolean) => void;
}

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function pointSlotPos(i: number, j: number, count: number): THREE.Vector3 {
  const { x, sign } = getPointLayout(i);
  const spacing = count > 5 ? Math.min(0.75, 3.4 / (count - 1)) : 0.75;
  return new THREE.Vector3(x, 0.34, sign * (4.0 - j * spacing));
}

function barSlotPos(color: PlayerColor, j: number): THREE.Vector3 {
  const sign = color === WHITE ? 1 : -1;
  return new THREE.Vector3(0, 0.34, sign * (0.8 + j * 0.75));
}

function offSlotPos(color: PlayerColor): THREE.Vector3 {
  return new THREE.Vector3(color === WHITE ? 6.8 : -6.8, 0.34, 0);
}

const _targetCamPos = new THREE.Vector3();
const _targetCamUp = new THREE.Vector3();

export class BackgammonBoard3DView {
  private container: HTMLElement;
  private callbacks: Board3DCallbacks;
  private isSoftwareGl: boolean;

  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private raycaster = new THREE.Raycaster();
  private mouse = new THREE.Vector2();

  private boardGroup = new THREE.Group();
  private checkersGroup = new THREE.Group();
  private highlightsGroup = new THREE.Group();
  private botMarkGroup = new THREE.Group();

  private checkerGeo: THREE.BufferGeometry;
  private whiteCheckerMat: THREE.MeshPhysicalMaterial;
  private blackCheckerMat: THREE.MeshPhysicalMaterial;
  private hintRingGeo: THREE.RingGeometry;
  private hintDiscGeo: THREE.CircleGeometry;
  private hintRingMat: THREE.MeshBasicMaterial;
  private hintDiscMat: THREE.MeshBasicMaterial;

  private lastMeshes: LastMeshes = {
    points: {},
    bar: { [WHITE]: [], [BLACK]: [] },
  };

  private tweens: Tween[] = [];
  private animating = false;
  private animTimer: number | null = null;
  private flipView = false;
  private angledView = false;

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  private disposables: Array<{ dispose: () => void }> = [];

  constructor(container: HTMLElement, callbacks: Board3DCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.scene = new THREE.Scene();
    this.scene.background = null;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 120);

    this.renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(this.renderer.domElement);

    try {
      const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
      const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
      this.scene.environment = envTarget.texture;
      this.disposables.push(envTarget);
      pmremGenerator.dispose();
    } catch {
      // Safe fallback to directional + hemisphere lights
    }

    const hemiLight = new THREE.HemisphereLight(0xdfe6f0, 0x5c361d, 1.15);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffeed2, 1.82);
    keyLight.position.set(5, 19, 6);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 38;
    const d = 12;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffd796, 0.65);
    rimLight.position.set(-7, 10, -8);
    this.scene.add(rimLight);

    this.scene.add(
      this.boardGroup,
      this.checkersGroup,
      this.highlightsGroup,
      this.botMarkGroup
    );

    const maxAniso = this.isSoftwareGl
      ? 1
      : Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    const lathePts = [
      new THREE.Vector2(0.0, -0.075),
      new THREE.Vector2(0.34, -0.075),
      new THREE.Vector2(0.35, -0.055),
      new THREE.Vector2(0.35, 0.045),
      new THREE.Vector2(0.33, 0.072),
      new THREE.Vector2(0.27, 0.075),
      new THREE.Vector2(0.24, 0.058),
      new THREE.Vector2(0.08, 0.058),
      new THREE.Vector2(0.05, 0.068),
      new THREE.Vector2(0.0, 0.068),
    ];
    this.checkerGeo = new THREE.LatheGeometry(lathePts, 36);
    const posAttr = this.checkerGeo.attributes.position;
    const uvAttr = this.checkerGeo.attributes.uv;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      uvAttr.setXY(i, vx / 0.7 + 0.5, vz / 0.7 + 0.5);
    }
    uvAttr.needsUpdate = true;
    this.disposables.push(this.checkerGeo);

    const whiteTex = createCheckerTexture(true, maxAniso);
    const blackTex = createCheckerTexture(false, maxAniso);
    this.disposables.push(whiteTex, blackTex);

    this.whiteCheckerMat = new THREE.MeshPhysicalMaterial({
      map: whiteTex,
      roughness: 0.36,
      metalness: 0.03,
      clearcoat: 0.34,
      clearcoatRoughness: 0.28,
    });
    this.blackCheckerMat = new THREE.MeshPhysicalMaterial({
      map: blackTex,
      roughness: 0.38,
      metalness: 0.04,
      clearcoat: 0.32,
      clearcoatRoughness: 0.3,
    });
    this.disposables.push(this.whiteCheckerMat, this.blackCheckerMat);

    this.hintRingGeo = new THREE.RingGeometry(0.32, 0.43, 36);
    this.hintDiscGeo = new THREE.CircleGeometry(0.32, 36);
    this.hintRingMat = new THREE.MeshBasicMaterial({
      color: 0x38d9c0,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });
    this.hintDiscMat = new THREE.MeshBasicMaterial({
      color: 0x168077,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    });
    this.disposables.push(
      this.hintRingGeo,
      this.hintDiscGeo,
      this.hintRingMat,
      this.hintDiscMat
    );

    this.createBoardMesh(maxAniso);
    this.fitCameraImmediate();
    this.updateBoard3D();

    if (!this.isSoftwareGl) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // Ignore pre-compile errors on constrained drivers
      }
    }

    this.renderer.domElement.addEventListener('click', this.handleCanvasClick);
    this.renderer.domElement.addEventListener(
      'webglcontextlost',
      this.handleContextLost
    );
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.handleContextRestored
    );
    window.addEventListener('resize', this.handleWindowResize);

    this.startLoop();
  }

  private createBoardMesh(maxAniso: number): void {
    const darkWalnutTex = createWalnutTexture('dark', maxAniso);
    const honeyWalnutTex = createWalnutTexture('honey', maxAniso);
    const darkPointTex = createPointInlayTexture('dark', maxAniso);
    const ivoryPointTex = createPointInlayTexture('ivory', maxAniso);
    const shadowTex = createContactShadowTexture();

    this.disposables.push(
      darkWalnutTex,
      honeyWalnutTex,
      darkPointTex,
      ivoryPointTex,
      shadowTex
    );

    const darkWalnutMat = new THREE.MeshStandardMaterial({
      map: darkWalnutTex,
      roughness: 0.46,
      metalness: 0.05,
    });
    const honeyBedMat = new THREE.MeshStandardMaterial({
      map: honeyWalnutTex,
      roughness: 0.44,
      metalness: 0.04,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xc29848,
      metalness: 0.85,
      roughness: 0.28,
    });
    const darkPointMat = new THREE.MeshStandardMaterial({
      map: darkPointTex,
      roughness: 0.44,
      metalness: 0.05,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const ivoryPointMat = new THREE.MeshStandardMaterial({
      map: ivoryPointTex,
      roughness: 0.44,
      metalness: 0.05,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.76,
    });

    this.disposables.push(
      darkWalnutMat,
      honeyBedMat,
      brassMat,
      darkPointMat,
      ivoryPointMat,
      shadowMat
    );

    // Soft contact shadow directly beneath the wooden chest (sits atop the transparent CSS carpet backdrop)
    const contactGeo = new THREE.PlaneGeometry(16.6, 12.2);
    this.disposables.push(contactGeo);
    const contactShadow = new THREE.Mesh(contactGeo, shadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = -0.3;
    this.boardGroup.add(contactShadow);

    // 2. Main Solid Walnut Chest Base
    const baseGeo = new THREE.BoxGeometry(14.2, 0.54, 10.2);
    this.disposables.push(baseGeo);
    const table = new THREE.Mesh(baseGeo, darkWalnutMat);
    table.position.y = -0.02;
    table.castShadow = true;
    table.receiveShadow = true;
    this.boardGroup.add(table);

    // 3. Recessed Golden-Walnut Playing Bed with Symmetric Faravahar Pyrography (y = 0.26)
    const bedGeo = new THREE.PlaneGeometry(13.0, 9.0);
    this.disposables.push(bedGeo);
    const bed = new THREE.Mesh(bedGeo, honeyBedMat);
    bed.rotation.x = -Math.PI / 2;
    bed.position.y = 0.26;
    bed.receiveShadow = true;
    this.boardGroup.add(bed);

    // 4. Clean Natural Walnut Outer Frame Rails (matching reference photo)
    const topBottomRailGeo = new THREE.BoxGeometry(14.2, 0.22, 0.56);
    const leftRightRailGeo = new THREE.BoxGeometry(0.56, 0.22, 9.1);
    this.disposables.push(topBottomRailGeo, leftRightRailGeo);

    [-4.82, 4.82].forEach((zPos) => {
      const rail = new THREE.Mesh(topBottomRailGeo, darkWalnutMat);
      rail.position.set(0, 0.35, zPos);
      rail.castShadow = true;
      rail.receiveShadow = true;
      this.boardGroup.add(rail);
    });

    [-6.82, 6.82].forEach((xPos) => {
      const rail = new THREE.Mesh(leftRightRailGeo, darkWalnutMat);
      rail.position.set(xPos, 0.35, 0);
      rail.castShadow = true;
      rail.receiveShadow = true;
      this.boardGroup.add(rail);
    });

    // 5. Solid Walnut Center Spine / Bar (with subtle seam groove)
    const barGeo = new THREE.BoxGeometry(0.62, 0.08, 9.04);
    const seamGeo = new THREE.BoxGeometry(0.04, 0.085, 9.04);
    this.disposables.push(barGeo, seamGeo);

    const bar = new THREE.Mesh(barGeo, darkWalnutMat);
    bar.position.y = 0.295;
    bar.receiveShadow = true;
    this.boardGroup.add(bar);

    const seamMat = new THREE.MeshStandardMaterial({
      color: 0x1a0e07,
      roughness: 0.8,
    });
    this.disposables.push(seamMat);
    const seam = new THREE.Mesh(seamGeo, seamMat);
    seam.position.y = 0.297;
    this.boardGroup.add(seam);

    // 6. Antique Brass Folding Hinges on Center Spine (top & bottom, matching reference photo)
    const hingePlateGeo = new THREE.BoxGeometry(0.68, 0.03, 0.72);
    const hingeBarrelGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.72, 12);
    const claspGeo = new THREE.BoxGeometry(0.14, 0.14, 0.36);
    this.disposables.push(hingePlateGeo, hingeBarrelGeo, claspGeo);

    [-3.55, 3.55].forEach((zPos) => {
      const plate = new THREE.Mesh(hingePlateGeo, brassMat);
      plate.position.set(0, 0.345, zPos);
      this.boardGroup.add(plate);

      const barrel = new THREE.Mesh(hingeBarrelGeo, brassMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.365, zPos);
      this.boardGroup.add(barrel);
    });

    // Side brass box clasps
    [-7.13, 7.13].forEach((xPos) => {
      const clasp = new THREE.Mesh(claspGeo, brassMat);
      clasp.position.set(xPos, 0.26, 0);
      this.boardGroup.add(clasp);
    });

    // 7. 24 Dark Engraved Floral Points (matching reference photo)
    for (let i = 0; i < 24; i++) {
      const { x, sign, col, isTop } = getPointLayout(i);
      const baseZ = sign * 4.45;
      const apexZ = sign * 0.45;

      const vertices = new Float32Array([
        x - 0.4,
        0.27,
        baseZ,
        x + 0.4,
        0.27,
        baseZ,
        x,
        0.27,
        apexZ,
      ]);
      const normals = new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]);
      const uvs = new Float32Array([0, 0, 1, 0, 0.5, 1]);

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      this.disposables.push(geo);

      const isDarkPoint = (col + (isTop ? 0 : 1)) % 2 === 0;
      const mat = isDarkPoint ? darkPointMat : ivoryPointMat;
      const pointMesh = new THREE.Mesh(geo, mat);
      pointMesh.receiveShadow = true;
      this.boardGroup.add(pointMesh);
    }
  }

  private computeCameraTargets(): { pos: THREE.Vector3; up: THREE.Vector3 } {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const aspect = width / Math.max(1, height);
    const t = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    // Give clean perimeter margin so the Persian carpet background is visible on all sides during gameplay
    const hVertical = 7.45 / t;
    const hHorizontal = 8.9 / (t * aspect);
    const h = Math.max(hVertical, hHorizontal);

    const flipSign = this.flipView ? 1 : -1;
    if (this.angledView) {
      return {
        pos: new THREE.Vector3(0, h * 0.94, -flipSign * h * 0.28),
        up: new THREE.Vector3(0, 0, flipSign),
      };
    }

    return {
      pos: new THREE.Vector3(0, h, 0),
      up: new THREE.Vector3(0, 0, flipSign),
    };
  }

  private fitCameraImmediate(): void {
    const { pos, up } = this.computeCameraTargets();
    this.camera.up.copy(up);
    this.camera.position.copy(pos);
    this.camera.lookAt(0, 0, 0);
  }

  setFlipView(flip: boolean): void {
    this.flipView = flip;
    this.fitCameraImmediate();
  }

  setAngledView(angled: boolean): void {
    this.angledView = angled;
  }

  updateBoard3D(): void {
    const game = this.callbacks.getGame();
    while (this.checkersGroup.children.length > 0) {
      this.checkersGroup.remove(this.checkersGroup.children[0]);
    }
    this.lastMeshes = {
      points: {},
      bar: { [WHITE]: [], [BLACK]: [] },
    };

    game.board.forEach((p, i) => {
      if (!p.color) return;
      const { x, sign } = getPointLayout(i);
      const spacing = p.count > 5 ? Math.min(0.75, 3.4 / (p.count - 1)) : 0.75;

      for (let j = 0; j < p.count; j++) {
        const checker = new THREE.Mesh(
          this.checkerGeo,
          p.color === WHITE ? this.whiteCheckerMat : this.blackCheckerMat
        );
        const z = sign * (4.0 - j * spacing);
        checker.position.set(x, 0.34, z);
        checker.castShadow = !this.isSoftwareGl;
        checker.receiveShadow = true;
        checker.userData = { type: 'point', index: i };
        this.checkersGroup.add(checker);
        if (!this.lastMeshes.points[i]) this.lastMeshes.points[i] = [];
        this.lastMeshes.points[i][j] = checker;
      }
    });

    ([WHITE, BLACK] as PlayerColor[]).forEach((color) => {
      for (let j = 0; j < game.bar[color]; j++) {
        const checker = new THREE.Mesh(
          this.checkerGeo,
          color === WHITE ? this.whiteCheckerMat : this.blackCheckerMat
        );
        const sign = color === WHITE ? 1 : -1;
        checker.position.set(0, 0.34, sign * (0.8 + j * 0.75));
        checker.castShadow = !this.isSoftwareGl;
        checker.receiveShadow = true;
        checker.userData = { type: 'bar', color };
        this.checkersGroup.add(checker);
        this.lastMeshes.bar[color][j] = checker;
      }
    });
  }

  clearHighlights(): void {
    this.highlightsGroup.clear();
  }

  clearBotMarks(): void {
    this.botMarkGroup.clear();
  }

  addBotMark(where: number | 'bar' | 'off', color: PlayerColor, hex: number): void {
    let pos: { x: number; z: number };
    if (where === 'bar') {
      pos = { x: 0, z: (color === WHITE ? 1 : -1) * 0.8 };
    } else if (where === 'off') {
      pos = { x: color === WHITE ? 6.8 : -6.8, z: 0 };
    } else {
      const { x, sign } = getPointLayout(where);
      pos = { x, z: sign * 3.9 };
    }

    const ringGeo = new THREE.RingGeometry(0.4, 0.58, 36);
    const ringMat = new THREE.MeshBasicMaterial({
      color: hex,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, 0.75, pos.z);
    this.botMarkGroup.add(ring);
  }

  showMoveHints(fromIdx: number | 'bar'): void {
    this.highlightsGroup.clear();
    const game = this.callbacks.getGame();
    const validMoves = game.getValidMoves(fromIdx);

    validMoves.forEach((to) => {
      const group = new THREE.Group();
      const ring = new THREE.Mesh(this.hintRingGeo, this.hintRingMat);
      ring.rotation.x = -Math.PI / 2;
      const disc = new THREE.Mesh(this.hintDiscGeo, this.hintDiscMat);
      disc.rotation.x = -Math.PI / 2;

      ring.userData = { target: to, source: fromIdx };
      disc.userData = { target: to, source: fromIdx };
      group.add(ring, disc);

      if (to === 'off') {
        group.position.set(game.turn === WHITE ? 6.8 : -6.8, 0.7, 0);
      } else {
        const { x, sign } = getPointLayout(to);
        group.position.set(x, 0.7, sign * 3.9);
      }
      group.userData = { target: to, source: fromIdx };
      this.highlightsGroup.add(group);
    });
  }

  private addTween(
    mesh: THREE.Object3D,
    from: THREE.Vector3,
    to: THREE.Vector3,
    opts?: { delay?: number; dur?: number; lift?: number; remove?: boolean }
  ): void {
    const o = opts || {};
    const fromPos = from.clone();
    const toPos = to.clone();
    mesh.position.copy(fromPos);
    this.tweens.push({
      mesh,
      from: fromPos,
      to: toPos,
      t0: performance.now() + (o.delay || 0),
      dur: o.dur || 550,
      lift: o.lift === undefined ? 1.3 : o.lift,
      remove: !!o.remove,
    });
  }

  playMove(from: number | 'bar', to: number | 'off', die: number): void {
    const game = this.callbacks.getGame();
    const color = game.turn;

    let startPos: THREE.Vector3;
    if (from === 'bar') {
      startPos = barSlotPos(color, game.bar[color] - 1);
    } else {
      const c = game.board[from].count;
      startPos = pointSlotPos(from, c - 1, c);
    }

    let hitColor: PlayerColor | null = null;
    let hitStart: THREE.Vector3 | null = null;
    if (to !== 'off') {
      const t = game.board[to];
      if (t.color && t.color !== color && t.count === 1) {
        hitColor = t.color;
        hitStart = pointSlotPos(to, 0, 1);
      }
    }

    game.executeMove(from, to, die);
    this.highlightsGroup.clear();
    this.updateBoard3D();

    const hasHit = !!hitColor;
    if (to === 'off') {
      const mesh = new THREE.Mesh(
        this.checkerGeo,
        color === WHITE ? this.whiteCheckerMat : this.blackCheckerMat
      );
      this.checkersGroup.add(mesh);
      this.addTween(mesh, startPos, offSlotPos(color), { remove: true });
    } else {
      const stack = this.lastMeshes.points[to];
      const mesh = stack && stack[game.board[to].count - 1];
      if (mesh) {
        this.addTween(mesh, startPos, mesh.position, {
          delay: hasHit ? 200 : 0,
        });
      }
    }

    if (hasHit && hitColor && hitStart) {
      const bm = this.lastMeshes.bar[hitColor][game.bar[hitColor] - 1];
      if (bm) {
        this.addTween(bm, hitStart, bm.position, { dur: 650, lift: 1.8 });
      }
    }

    this.animating = true;
    if (this.animTimer) window.clearTimeout(this.animTimer);
    this.animTimer = window.setTimeout(
      () => {
        this.animating = false;
      },
      hasHit ? 800 : 600
    );
  }

  private updateTweens(): void {
    const now = performance.now();
    this.tweens = this.tweens.filter((tw) => {
      if (now < tw.t0) return true;
      const t = Math.min(1, (now - tw.t0) / tw.dur);
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      tw.mesh.position.lerpVectors(tw.from, tw.to, e);
      tw.mesh.position.y =
        0.34 + (tw.to.y - 0.34) * e + Math.sin(Math.PI * t) * tw.lift;
      if (t >= 1) {
        tw.mesh.position.copy(tw.to);
        if (tw.remove) this.checkersGroup.remove(tw.mesh);
        return false;
      }
      return true;
    });
  }

  private handleCanvasClick = (event: MouseEvent): void => {
    if (this.callbacks.isInteractionBlocked() || this.animating) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.mouse, this.camera);

    const game = this.callbacks.getGame();

    const hintIntersects = this.raycaster.intersectObjects(
      this.highlightsGroup.children,
      true
    );
    if (hintIntersects.length > 0) {
      const hitObj = hintIntersects[0].object;
      const source = hitObj.userData.source as number | 'bar';
      const target = hitObj.userData.target as number | 'off';

      const legalMatch = game
        .getMovesFrom(source)
        .find((m) => m.to === target);
      const diff =
        legalMatch?.die ??
        (() => {
          if (source === 'bar') {
            const startPos = game.turn === WHITE ? -1 : 24;
            return Math.abs((target as number) - startPos);
          }
          if (target === 'off') {
            const dist = game.turn === WHITE ? 24 - source : source + 1;
            const sorted = [...game.movesRemaining].sort((a, b) => a - b);
            return sorted.find((d) => d >= dist) || sorted[sorted.length - 1];
          }
          return Math.abs(target - source);
        })();

      this.callbacks.onMoveSelected({ source, target, die: diff });
      return;
    }

    const intersects = this.raycaster.intersectObjects(this.checkersGroup.children);
    if (intersects.length > 0) {
      const data = intersects[0].object.userData;
      if (data.type === 'bar' && data.color === game.turn) {
        this.showMoveHints('bar');
      } else if (
        data.type === 'point' &&
        game.board[data.index as number].color === game.turn
      ) {
        this.showMoveHints(data.index as number);
      }
    } else {
      this.highlightsGroup.clear();
    }
  };

  private handleWindowResize = (): void => {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLostChange?.(true);
  };

  private handleContextRestored = (): void => {
    this.callbacks.onContextLostChange?.(false);
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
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
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const delta = Math.min(0.1, this.clock.getDelta());

      const { pos, up } = this.computeCameraTargets();
      _targetCamPos.copy(pos);
      _targetCamUp.copy(up);

      this.camera.position.x = THREE.MathUtils.damp(
        this.camera.position.x,
        _targetCamPos.x,
        8,
        delta
      );
      this.camera.position.y = THREE.MathUtils.damp(
        this.camera.position.y,
        _targetCamPos.y,
        8,
        delta
      );
      this.camera.position.z = THREE.MathUtils.damp(
        this.camera.position.z,
        _targetCamPos.z,
        8,
        delta
      );
      this.camera.up.lerp(_targetCamUp, 1 - Math.exp(-8 * delta)).normalize();
      this.camera.lookAt(0, 0, 0);

      this.updateTweens();
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    tick();
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    if (this.animTimer) window.clearTimeout(this.animTimer);

    this.renderer.domElement.removeEventListener('click', this.handleCanvasClick);
    this.renderer.domElement.removeEventListener(
      'webglcontextlost',
      this.handleContextLost
    );
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestored
    );
    window.removeEventListener('resize', this.handleWindowResize);

    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
