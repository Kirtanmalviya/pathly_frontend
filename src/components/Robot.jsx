import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const INDIGO = 0x4f46e5;
const NAVY = 0x1b2340;
const SHELL = 0xf3f4ff;
const LAV = 0xc9ccff;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOutBack = (x) => {
  const c1 = 1.7;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Chest badge: the Pathly logo drawn on a canvas, used as a texture
function makeLogoTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#e9ebff";
  roundRect(x, 6, 6, 244, 244, 60);
  x.fill();
  x.strokeStyle = "#4f46e5";
  x.fillStyle = "#4f46e5";
  x.lineWidth = 17;
  x.lineCap = "round";
  const k = 256 / 48;
  x.beginPath();
  x.moveTo(12 * k, 33 * k);
  x.bezierCurveTo(16 * k, 14 * k, 26 * k, 38 * k, 34 * k, 15 * k);
  x.stroke();
  x.beginPath();
  x.arc(12 * k, 33 * k, 4.2 * k, 0, 7);
  x.fill();
  x.beginPath();
  x.arc(35 * k, 14 * k, 4.6 * k, 0, 7);
  x.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Face screen: a 2D canvas used as a texture so the eyes and mouth can change
function makeFace() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 326;
  const x = c.getContext("2d");
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  // blink: 0..1 (eye openness), happy: 0 or 1 (^ ^ eyes + open smile)
  function draw(blink, happy, talk, look) {
    const W = 512;
    const H = 326;
    x.clearRect(0, 0, W, H);
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#242b58");
    g.addColorStop(1, "#12162f");
    x.fillStyle = g;
    roundRect(x, 0, 0, W, H, 92);
    x.fill();
    x.fillStyle = "rgba(255,255,255,0.06)";
    roundRect(x, 20, 14, W - 40, H * 0.36, 70);
    x.fill();
    x.fillStyle = "#e6e8ff";
    x.strokeStyle = "#e6e8ff";
    x.lineWidth = 18;
    x.lineCap = "round";
    [150, 362].forEach((cx) => {
      const lx = cx + look * 14;
      if (happy > 0.5) {
        x.beginPath();
        x.arc(lx, 176, 40, Math.PI * 1.12, Math.PI * 1.88);
        x.stroke();
      } else {
        x.beginPath();
        x.ellipse(lx, 150, 32, Math.max(5, 42 * blink), 0, 0, Math.PI * 2);
        x.fill();
      }
    });
    const mw = 38 + talk * 8 + happy * 26;
    if (happy > 0.5) {
      x.beginPath();
      x.moveTo(256 - mw, 232);
      x.quadraticCurveTo(256, 232 + 36 + 34 * happy, 256 + mw, 232);
      x.closePath();
      x.fill();
    } else {
      x.lineWidth = 14;
      x.beginPath();
      x.arc(256, 214, mw, Math.PI * 0.2, Math.PI * 0.8);
      x.stroke();
    }
    texture.needsUpdate = true;
  }

  return { texture, draw };
}

function makeShadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(27,35,64,.30)");
  g.addColorStop(1, "rgba(27,35,64,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function buildRobot() {
  const mShell = new THREE.MeshPhysicalMaterial({
    color: SHELL,
    roughness: 0.28,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
  });
  const mInd = new THREE.MeshPhysicalMaterial({
    color: INDIGO,
    roughness: 0.35,
    clearcoat: 0.8,
    clearcoatRoughness: 0.2,
  });
  const mNavy = new THREE.MeshStandardMaterial({
    color: NAVY,
    roughness: 0.5,
    metalness: 0.1,
  });
  const mLav = new THREE.MeshPhysicalMaterial({
    color: LAV,
    roughness: 0.3,
    clearcoat: 0.6,
  });

  const root = new THREE.Group();
  const bodyG = new THREE.Group();
  root.add(bodyG);

  // legs + boots
  [-1, 1].forEach((s) => {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.22, 16),
      mNavy,
    );
    leg.position.set(s * 0.26, 0.3, 0);
    root.add(leg);
    const boot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), mInd);
    boot.scale.set(1.15, 0.62, 1.45);
    boot.position.set(s * 0.26, 0.12, 0.08);
    root.add(boot);
  });

  // torso + chest logo
  const torso = new THREE.Mesh(
    new RoundedBoxGeometry(1.0, 0.95, 0.8, 6, 0.3),
    mInd,
  );
  torso.position.y = 0.9;
  bodyG.add(torso);
  const chest = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.42),
    new THREE.MeshStandardMaterial({
      map: makeLogoTexture(),
      transparent: true,
      roughness: 0.4,
    }),
  );
  chest.position.set(0, 0.92, 0.405);
  bodyG.add(chest);

  // neck + head
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.18, 0.14, 20),
    mNavy,
  );
  neck.position.y = 1.4;
  bodyG.add(neck);
  const headG = new THREE.Group();
  headG.position.y = 1.38;
  bodyG.add(headG);
  const head = new THREE.Mesh(
    new RoundedBoxGeometry(1.6, 1.1, 1.0, 8, 0.34),
    mShell,
  );
  head.position.y = 0.62;
  headG.add(head);

  // ear pods
  [-1, 1].forEach((s) => {
    const pod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.14, 28),
      mInd,
    );
    pod.rotation.z = Math.PI / 2;
    pod.position.set(s * 0.84, 0.62, 0);
    headG.add(pod);
    const inner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.16, 24),
      mLav,
    );
    inner.rotation.z = Math.PI / 2;
    inner.position.set(s * 0.84, 0.62, 0);
    headG.add(inner);
  });

  // antenna
  const antG = new THREE.Group();
  antG.position.set(0, 1.17, 0);
  headG.add(antG);
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.3, 12),
    mNavy,
  );
  stem.position.y = 0.15;
  antG.add(stem);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), mInd);
  tip.position.y = 0.34;
  antG.add(tip);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.018, 10, 32),
    mLav,
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.34;
  antG.add(ring);

  // face screen
  const face = makeFace();
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.94, 0.6),
    new THREE.MeshBasicMaterial({ map: face.texture, transparent: true }),
  );
  screen.position.set(0, 0.64, 0.506);
  headG.add(screen);

  // arms (pivot at the shoulder, so rotation.z swings the whole arm)
  const makeArm = (s) => {
    const g = new THREE.Group();
    g.position.set(s * 0.64, 1.1, 0);
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), mShell));
    const arm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.11, 0.3, 8, 16),
      mShell,
    );
    arm.position.y = -0.3;
    g.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 14), mInd);
    hand.scale.set(1, 1.1, 0.9);
    hand.position.y = -0.62;
    g.add(hand);
    bodyG.add(g);
    return g;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // soft ground shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 0.55),
    new THREE.MeshBasicMaterial({
      map: makeShadowTexture(),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.position.set(0, 0.03, 0.3);
  root.add(shadow);

  return { root, bodyG, headG, antG, armL, armR, face };
}

export default function Robot({ wave = true, className = "" }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    // canvas fills the wrapper but never affects the page layout (important on high-DPI screens)
    renderer.domElement.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;display:block";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.6;
    scene.add(new THREE.HemisphereLight(0xffffff, 0xc9ccff, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 1.7);
    key.position.set(-3, 5, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xa5aaff, 1.5);
    rim.position.set(4, 2, -4);
    scene.add(rim);

    const robot = buildRobot();
    scene.add(robot.root);

    function resize() {
      const w = Math.max(mount.clientWidth, 1);
      const h = Math.max(mount.clientHeight, 1);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // on narrow containers move the camera back so the robot never gets cropped
      const dist = Math.max(
        9.5,
        1.8 / (Math.tan(THREE.MathUtils.degToRad(15)) * camera.aspect),
      );
      camera.position.set(0, 1.45, dist);
      camera.lookAt(0, 1.35, 0);
      camera.updateProjectionMatrix();
    }

    function pose(t) {
      const { root, bodyG, headG, antG, armL, armR, face } = robot;
      root.scale.setScalar(Math.max(0.001, easeOutBack(clamp(t / 0.8))));
      root.rotation.y = -0.12 + 0.07 * Math.sin(t * 1.3);
      root.rotation.z = -0.03 * Math.sin(t * 1.7);
      bodyG.position.y = 0.03 * Math.sin(t * 3.1);
      headG.rotation.z = 0.05 * Math.sin(t * 1.7 + 0.6);
      headG.rotation.y = -0.04 + 0.05 * Math.sin(t * 0.9);
      antG.rotation.z = 0.14 * Math.sin(t * 4 + 0.5);
      antG.rotation.x = 0.06 * Math.sin(t * 3);
      armL.rotation.z = -0.22 + 0.05 * Math.sin(t * 2.3);
      armR.rotation.z = wave
        ? 2.15 + 0.38 * Math.sin(t * 8)
        : 0.22 - 0.05 * Math.sin(t * 2.3);
      const m = t % 3.1;
      const blink = m < 0.14 ? 1 - Math.sin((Math.PI * m) / 0.14) : 1;
      face.draw(
        0.1 + 0.9 * blink,
        wave ? 1 : 0,
        0.5 + 0.5 * Math.sin(t * 9),
        -0.2,
      );
    }

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (reduceMotion) {
        pose(1.5);
        renderer.render(scene, camera);
      }
    });
    ro.observe(mount);

    let raf = 0;
    if (reduceMotion) {
      pose(1.5);
      renderer.render(scene, camera);
    } else {
      const clock = new THREE.Clock();
      const tick = () => {
        pose(clock.getElapsedTime());
        renderer.render(scene, camera);
        raf = requestAnimationFrame(tick);
      };
      tick();
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        const mats = Array.isArray(o.material)
          ? o.material
          : o.material
            ? [o.material]
            : [];
        mats.forEach((mat) => {
          if (mat.map) mat.map.dispose();
          mat.dispose();
        });
      });
      scene.environment?.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [wave]);

  return (
    <div
      ref={mountRef}
      className={className}
      style={{ position: "relative", minWidth: 0 }}
      role="img"
      aria-label="Pathly robot waving hello"
    />
  );
}
