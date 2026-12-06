import * as THREE from "three";
import { materialImage, materialSpecimens, type MaterialName } from "@/components/diracsim/material-scene-data";

// Coordinates are measured on the source illustrations, in top-left image space.
// The Ethernet housing and jacket have their own stationary layer; only the two
// extracted release tabs rotate. Orange texture color is never used as a rig.
const mechanisms: Record<MaterialName, number> = {
  fold: 0, ribbon: 1, spring: 2, articulation: 3, ethernet: 4,
  wheel: 5, rope: 6, compression: 7, foil: 8, bellows: 9,
  flower: 10, sponge: 11, bear: 12,
};

const vertexShader = `
  uniform float uProgress;
  uniform float uMechanism;
  varying vec2 vUv;

  vec2 rotateAt(vec2 q, vec2 pivot, float angle) {
    vec2 d = q - pivot;
    return pivot + mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * d;
  }

  // A sheet follows a cylindrical arc about its crease. Projecting the depth
  // makes a curl, rather than sliding one patch of the printed texture sideways.
  vec2 curl(vec2 q, vec2 origin, vec2 normal, float curvature, bool oneSide) {
    float d = dot(q - origin, normal);
    if (oneSide && d <= 0.0) return q;
    float k = max(curvature, 0.0001);
    float along = sin(k * d) / k;
    float depth = (1.0 - cos(k * d)) / k;
    return q + normal * (along - d) + vec2(-0.08, -0.25) * depth;
  }

  void main() {
    vUv = uv;
    vec2 q = vec2(uv.x, 1.0 - uv.y);
    float t = uProgress;

    if (uMechanism < 0.5) {
      // Cloth: the diagonal orange ridge is the fold, with both wings curling.
      q = curl(q, vec2(0.515, 0.447), normalize(vec2(0.60, 0.80)), t * 2.4, false);
    } else if (uMechanism < 1.5) {
      // Ribbon: upper end stays put; the lower tail flexes through the bend.
      float flex = smoothstep(0.43, 0.64, q.y);
      q = rotateAt(q, vec2(0.503, 0.53), t * 0.20 * flex);
    } else if (uMechanism < 2.5) {
      // Coil spring: fixed lower end, closer coil spacing, rigid moving end.
      vec2 axis = normalize(vec2(0.70, -0.714));
      float distance = dot(q - vec2(0.20, 0.82), axis);
      q -= axis * t * 0.22 * clamp(distance - 0.12, 0.0, 0.50);
    } else if (uMechanism < 3.5) {
      // Hinge: upper leaf rotates rigidly about the pin; the accordion folds
      // interpolate to the fixed lower leaf. No scaling of either metal leaf.
      float flex = 1.0 - smoothstep(0.50, 0.655, q.y);
      q = rotateAt(q, vec2(0.235, 0.475), t * 0.20 * flex);
    } else if (uMechanism < 4.5) {
      // Stationary Ethernet body. Latches are separate layers below.
    } else if (uMechanism < 5.5) {
      // Tire: compress only the contact patch. The wheel and spokes are fixed.
      float rubber = smoothstep(0.79, 0.87, q.y);
      q.x += (q.x - 0.568) * t * rubber * 0.07;
      q.y -= t * rubber * 0.025;
    } else if (uMechanism < 6.5) {
      // Rope: the free upper limb bends about its marked crown. Its diameter
      // and braid are preserved away from the short flexible transition.
      float limb = smoothstep(0.265, 0.45, q.x) * (1.0 - smoothstep(0.43, 0.60, q.y));
      q = rotateAt(q, vec2(0.30, 0.14), t * 0.16 * limb);
    } else if (uMechanism < 7.5) {
      // Lattice: localized indentation, with the outside boundary supported.
      vec2 d = (q - vec2(0.654, 0.545)) / vec2(0.19, 0.25);
      float contact = exp(-dot(d, d) * 1.8);
      q += vec2(-0.045, 0.022) * t * contact;
    } else if (uMechanism < 8.5) {
      // Foil: the right-hand sheet curls about the orange vertical crease.
      q = curl(q, vec2(0.49, 0.44), normalize(vec2(0.98, 0.19)), t * 3.1, true);
    } else if (uMechanism < 9.5) {
      // Bellows: axial compression between collars; collars translate rigidly.
      vec2 axis = normalize(vec2(0.982, -0.188));
      float distance = dot(q - vec2(0.34, 0.56), axis);
      q -= axis * t * 0.24 * clamp(distance, 0.0, 0.38);
    } else if (uMechanism < 10.5) {
      // Petals cup towards the receptacle while the orange center stays fixed.
      vec2 d = q - vec2(0.50, 0.503);
      float petal = smoothstep(0.12, 0.36, length(d));
      q -= d * t * petal * 0.10;
      q.y -= t * petal * 0.012;
    } else if (uMechanism < 11.5) {
      // Porous foam: vertical compression against a fixed base, slight bulge.
      q.y = 0.80 + (q.y - 0.80) * (1.0 - t * 0.14);
      q.x += (q.x - 0.51) * t * 0.045;
    } else if (uMechanism < 12.5) {
      // Plush: only the right arm gives at its stuffed orange shoulder.
      float arm = smoothstep(0.625, 0.69, q.x) * smoothstep(0.405, 0.455, q.y)
        * (1.0 - smoothstep(0.70, 0.76, q.y));
      q = rotateAt(q, vec2(0.68, 0.435), t * 0.16 * arm);
    } else if (uMechanism < 13.5) {
      // Upper-left release tab presses towards its connector, about its root.
      q = rotateAt(q, vec2(282.0, 475.0) / 1536.0, t * 0.22);
    } else {
      // Opposite-facing connector: same latch action, opposite rotation.
      q = rotateAt(q, vec2(1265.0, 963.0) / 1536.0, -t * 0.23);
    }

    gl_Position = projectionMatrix * modelViewMatrix * vec4(q.x - 0.5, 0.5 - q.y, 0.0, 1.0);
  }
`;

const fragmentShader = `
  uniform sampler2D uMap;
  varying vec2 vUv;
  void main() {
    vec4 color = texture2D(uMap, vUv);
    if (color.a < 0.008) discard;
    gl_FragColor = color;
    #include <colorspace_fragment>
  }
`;

type SpecimenMesh = {
  element: HTMLElement;
  meshes: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>[];
  centerY: number;
};

/** Decorative, authored 2.5D mechanisms, not a physics solver or product output. */
export async function createMaterialScene(root: HTMLDivElement, signal: AbortSignal): Promise<() => void> {
  const compactViewport = window.matchMedia("(max-width: 620px), (max-width: 900px) and (pointer: coarse)");
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.className = "material-canvas";
  canvas.setAttribute("aria-hidden", "true");
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.z = 10;
  const subdivisions = compactViewport.matches ? 32 : 64;
  const geometry = new THREE.PlaneGeometry(1, 1, subdivisions, subdivisions);
  const textures: THREE.Texture[] = [];
  const sourceImages = new Map<THREE.Texture, HTMLImageElement>();
  const specimens: SpecimenMesh[] = [];
  let disposed = false;
  let frame = 0;
  let visible = false;
  let lost = false;
  let renderWidth = 0;
  let renderHeight = 0;
  let renderPixelRatio = 0;
  let animationViewport = window.innerHeight;

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    intersection.disconnect();
    resizeObserver.disconnect();
    window.removeEventListener("scroll", requestFrame);
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", onVisibility);
    canvas.removeEventListener("webglcontextlost", onContextLost);
    geometry.dispose();
    specimens.forEach(item => item.meshes.forEach(mesh => mesh.material.dispose()));
    textures.forEach(texture => texture.dispose());
    sourceImages.clear();
    renderer.dispose();
    signal.removeEventListener("abort", dispose);
    if (canvas.parentElement === root) delete root.dataset.animated;
    canvas.remove();
  };

  function requestFrame() {
    if (!frame && !disposed && !lost && visible && !document.hidden) frame = requestAnimationFrame(render);
  }

  function updatePoses() {
    const sectionTop = root.getBoundingClientRect().top + window.scrollY;
    const viewport = animationViewport;
    const lastScroll = Math.max(0, document.documentElement.scrollHeight - viewport);
    for (const { centerY, meshes } of specimens) {
      // A single pass from the lower to the upper viewport. Absolute position
      // is the ONLY input: speed, direction, time and scroll-event count cannot
      // change the pose. Going back upwards exactly retraces the same action.
      const center = sectionTop + centerY;
      const start = center - viewport * 0.88;
      // Even the lowest specimen completes on a tall monitor, where the footer
      // may be shorter than the distance to the top of the viewport.
      const end = Math.min(center - viewport * 0.16, lastScroll);
      const linear = THREE.MathUtils.clamp((window.scrollY - start) / Math.max(1, end - start), 0, 1);
      const progress = linear * linear * (3 - 2 * linear);
      meshes.forEach(mesh => { mesh.material.uniforms.uProgress.value = progress; });
    }
  }

  function render() {
    frame = 0;
    if (disposed || lost || !visible || document.hidden) return;
    updatePoses();
    renderer.render(scene, camera);
    // No continuous RAF, inertia or return-to-rest timer. Hold this exact pose.
  }

  function onVisibility() {
    if (document.hidden) { cancelAnimationFrame(frame); frame = 0; }
    else requestFrame();
  }

  function onContextLost(event: Event) {
    event.preventDefault();
    lost = true;
    cancelAnimationFrame(frame);
    delete root.dataset.animated;
  }

  function resize() {
    const width = root.clientWidth;
    const height = root.clientHeight;
    const compact = compactViewport.matches;
    const pixelRatio = Math.min(window.devicePixelRatio, compact ? 1.25 : 1.5);
    // Mobile browser chrome emits resize events while scrolling. Keep the
    // timeline stable until an actual width/orientation change, and never
    // clear/reallocate the drawing buffer when the canvas size is unchanged.
    if (!compact || width !== renderWidth) animationViewport = window.innerHeight;
    if (width === renderWidth && height === renderHeight && pixelRatio === renderPixelRatio) {
      if (!compact) requestFrame();
      return;
    }
    if (pixelRatio !== renderPixelRatio) renderer.setPixelRatio(pixelRatio);
    renderWidth = width;
    renderHeight = height;
    renderPixelRatio = pixelRatio;
    const textureSize = width <= 620 ? 512 : 1024;
    sourceImages.forEach((source, texture) => {
      if ((texture.image as HTMLCanvasElement).width === textureSize) return;
      const bitmap = document.createElement("canvas");
      bitmap.width = bitmap.height = textureSize;
      bitmap.getContext("2d")!.drawImage(source, 0, 0, textureSize, textureSize);
      // WebGL texture storage is immutable after upload. Reallocate on a size
      // change; replacing only image data leaves old mip levels on some GPUs.
      texture.dispose();
      texture.image = bitmap;
      texture.needsUpdate = true;
    });
    renderer.setSize(width, height, false);
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
    for (const specimen of specimens) {
      const { element, meshes } = specimen;
      specimen.centerY = element.offsetTop;
      const style = getComputedStyle(element);
      for (const mesh of meshes) {
        mesh.visible = style.display !== "none";
        mesh.position.set(element.offsetLeft - width / 2, height / 2 - element.offsetTop, 0);
        mesh.scale.set(element.offsetWidth, element.offsetHeight, 1);
        mesh.rotation.z = -THREE.MathUtils.degToRad(parseFloat(style.getPropertyValue("--angle")) || 0);
      }
    }
    requestFrame();
  }

  const intersection = new IntersectionObserver(entries => {
    visible = entries.some(entry => entry.isIntersecting);
    if (visible) requestFrame();
    else { cancelAnimationFrame(frame); frame = 0; }
  });
  const resizeObserver = new ResizeObserver(resize);
  const loader = new THREE.TextureLoader();

  async function loadTexture(path: string) {
    const map = await loader.loadAsync(path);
    textures.push(map);
    sourceImages.set(map, map.image);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }

  try {
    // All loads settle before cleanup so a failed texture cannot leak its peers.
    const results = await Promise.allSettled(materialSpecimens.map(async specimen => {
      const layers = specimen.name === "ethernet"
        ? [
          { path: "/media/material-rigs/ethernet-body.webp", mechanism: 4 },
          { path: "/media/material-rigs/ethernet-latch-1.webp", mechanism: 13 },
          { path: "/media/material-rigs/ethernet-latch-2.webp", mechanism: 14 },
        ]
        : [{ path: materialImage(specimen.name), mechanism: mechanisms[specimen.name] }];
      const loaded = await Promise.allSettled(layers.map(async layer => ({ ...layer, map: await loadTexture(layer.path) })));
      if (loaded.some(layer => layer.status === "rejected")) throw new Error("Material texture unavailable");
      return loaded.map(layer => (layer as PromiseFulfilledResult<{ map: THREE.Texture; mechanism: number }>).value);
    }));
    if (results.some(result => result.status === "rejected")) throw new Error("Material textures unavailable");
    if (signal.aborted) { dispose(); return () => {}; }
    materialSpecimens.forEach((specimen, index) => {
      const element = root.querySelector<HTMLElement>(`[data-specimen="${specimen.id}"]`)!;
      const layers = (results[index] as PromiseFulfilledResult<{ map: THREE.Texture; mechanism: number }[]>).value;
      const meshes = layers.map(({ map, mechanism }, layerIndex) => {
        const material = new THREE.ShaderMaterial({
          uniforms: { uMap: { value: map }, uProgress: { value: 0 }, uMechanism: { value: mechanism } },
          vertexShader, fragmentShader, transparent: true, depthTest: false, depthWrite: false,
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.renderOrder = index * 3 + layerIndex;
        mesh.frustumCulled = false;
        scene.add(mesh);
        return mesh;
      });
      specimens.push({ element, meshes, centerY: 0 });
    });
    root.appendChild(canvas);
    resize();
    updatePoses();
    renderer.render(scene, camera);
    root.dataset.animated = "true";
    intersection.observe(root);
    resizeObserver.observe(root);
    window.addEventListener("scroll", requestFrame, { passive: true });
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    canvas.addEventListener("webglcontextlost", onContextLost);
    signal.addEventListener("abort", dispose, { once: true });
    return dispose;
  } catch (error) {
    dispose();
    throw error;
  }
}
