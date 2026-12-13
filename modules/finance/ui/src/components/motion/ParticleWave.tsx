/*
 * ParticleWave: a ribbon of white particles that sweeps across the hero and
 * slowly twists, with loose dust around it. It leans a little toward the
 * pointer and re-forms when the pointer leaves.
 *
 * Jarvis CFO: drawn after the MotionSites "Vesper" (agent-wave) template, whose
 * hero is a black-and-white particle wave video. Here it is rendered live with
 * OGL instead of a remote video, so it works offline and stays sharp at any
 * size. All motion happens in the vertex shader, so the CPU only updates a few
 * uniforms per frame. It pauses when off screen or in a hidden tab, draws one
 * still frame for reduced motion, and leaves a CSS fallback without WebGL.
 */
import { useEffect, useRef } from 'react';
import { Renderer, Camera, Geometry, Program, Mesh, Transform } from 'ogl';
import { cn } from '@/lib/utils';
import '@/styles/motion.css';

export interface ParticleWaveProps {
  className?: string;
  /** Ribbon particles on a large screen; scaled down with the canvas area. */
  density?: number;
  /** Overall brightness, 0 to 1.5. */
  intensity?: number;
  /** Time scale of the drift. */
  speed?: number;
  /** Lean toward the pointer. */
  interactive?: boolean;
}

const FOV = 35;
const DISTANCE = 3;

const RIBBON_VERTEX = /* glsl */ `
attribute vec3 aParam;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform float uTime;
uniform float uHalfW;
uniform float uHalfH;
uniform float uSize;
uniform float uDpr;
uniform vec2 uPointer;
uniform float uLean;
varying float vAlpha;

void main() {
  float u = aParam.x;
  float v = aParam.y;
  float s = aParam.z;
  float t = uTime;

  float x = (u * 2.0 - 1.0) * uHalfW * 1.18;
  float xn = x / uHalfW;

  // Centre line: a long swell from the lower left up across the top third.
  float yc = uHalfH * (0.26 + 0.30 * sin(xn * 1.75 + 0.9 + t * 0.10) + 0.10 * sin(xn * 3.6 - t * 0.07));
  float d = (x - uPointer.x) / (uHalfW * 0.55);
  yc += uLean * (uPointer.y - yc) * 0.16 * exp(-d * d);

  // The ribbon turns about its own axis as it travels.
  float theta = xn * 2.1 + 0.35 * sin(t * 0.08 + xn * 0.7) + t * 0.035;
  float w = uHalfH * (0.16 + 0.26 * (0.5 + 0.5 * sin(xn * 1.3 + 1.2 + t * 0.05)));

  vec3 p = vec3(x, yc + v * w * cos(theta), v * w * sin(theta) * 1.3);
  float n1 = sin(s * 91.37 + t * 0.55);
  float n2 = cos(s * 47.11 - t * 0.40);
  p += vec3(n2 * 0.4, n1, n2) * 0.010 * uHalfH;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  float near = clamp(1.25 - (-mv.z - 2.2) / 2.4, 0.35, 1.25);
  // Where the ribbon turns edge-on its particles crowd into a bright fold.
  float fold = 0.55 + 0.45 * abs(sin(theta));
  float edge = 1.0 - smoothstep(0.5, 1.0, abs(v));
  vAlpha = fold * edge * near;
  gl_PointSize = uSize * uDpr * (0.55 + 0.9 * fract(s * 7.13)) * near;
}
`;

const DUST_VERTEX = /* glsl */ `
attribute vec3 aParam;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform float uTime;
uniform float uHalfW;
uniform float uHalfH;
uniform float uSize;
uniform float uDpr;
varying float vAlpha;

void main() {
  float x = (aParam.x * 2.0 - 1.0) * uHalfW * 1.1;
  float y = (fract(aParam.y + uTime * 0.004 * (0.4 + aParam.z)) * 2.0 - 1.0) * uHalfH * 1.1;
  float z = (aParam.z - 0.5) * 1.6;
  vec4 mv = modelViewMatrix * vec4(x, y, z, 1.0);
  gl_Position = projectionMatrix * mv;
  float twinkle = 0.55 + 0.45 * sin(uTime * (0.6 + aParam.z) + aParam.x * 40.0);
  vAlpha = (0.25 + 0.55 * aParam.z) * twinkle;
  gl_PointSize = uSize * uDpr * (0.6 + aParam.z);
}
`;

const FRAGMENT = /* glsl */ `
precision highp float;
uniform float uOpacity;
varying float vAlpha;

void main() {
  float r = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.05, r) * vAlpha * uOpacity;
  if (a < 0.002) discard;
  gl_FragColor = vec4(vec3(a), a);
}
`;

/** Ribbon parameters: u along the length, v across it (denser at the middle), and a seed. */
function ribbonParams(count: number): Float32Array {
  const data = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const v = (Math.random() + Math.random() + Math.random()) / 1.5 - 1;
    data[i * 3] = Math.random();
    data[i * 3 + 1] = v;
    data[i * 3 + 2] = Math.random();
  }
  return data;
}

function dustParams(count: number): Float32Array {
  const data = new Float32Array(count * 3);
  for (let i = 0; i < data.length; i++) data[i] = Math.random();
  return data;
}

export function ParticleWave({
  className,
  density = 110000,
  intensity = 1,
  speed = 1,
  interactive = true,
}: ParticleWaveProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: Renderer;
    try {
      renderer = new Renderer({ alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
    } catch {
      host.dataset.fallback = 'true';
      return;
    }
    const gl = renderer.gl;
    gl.clearColor(0, 0, 0, 0);
    host.appendChild(gl.canvas);
    gl.canvas.setAttribute('aria-hidden', 'true');

    const camera = new Camera(gl, { fov: FOV });
    camera.position.z = DISTANCE;
    const scene = new Transform();

    const shared = {
      uTime: { value: 0 },
      uHalfW: { value: 1 },
      uHalfH: { value: 1 },
      uDpr: { value: 1 },
    };
    const ribbonUniforms = {
      ...shared,
      uSize: { value: 1.7 },
      uOpacity: { value: 0.3 * intensity },
      uPointer: { value: [0, 0] },
      uLean: { value: 0 },
    };
    const dustUniforms = {
      ...shared,
      uSize: { value: 1.4 },
      uOpacity: { value: 0.5 * intensity },
    };

    const ribbonProgram = new Program(gl, {
      vertex: RIBBON_VERTEX,
      fragment: FRAGMENT,
      uniforms: ribbonUniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    ribbonProgram.setBlendFunc(gl.ONE, gl.ONE);
    const dustProgram = new Program(gl, {
      vertex: DUST_VERTEX,
      fragment: FRAGMENT,
      uniforms: dustUniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    dustProgram.setBlendFunc(gl.ONE, gl.ONE);

    let ribbon: Mesh | null = null;
    let dust: Mesh | null = null;
    let builtFor = 0;

    const build = (area: number) => {
      // Fewer particles on small canvases; the look stays the same.
      const scale = Math.min(1, Math.max(0.25, area / (1440 * 900)));
      const count = Math.round(density * scale);
      if (Math.abs(count - builtFor) < density * 0.1 && ribbon) return;
      builtFor = count;
      if (ribbon) scene.removeChild(ribbon);
      if (dust) scene.removeChild(dust);
      ribbon = new Mesh(gl, {
        mode: gl.POINTS,
        geometry: new Geometry(gl, { aParam: { size: 3, data: ribbonParams(count) } }),
        program: ribbonProgram,
      });
      dust = new Mesh(gl, {
        mode: gl.POINTS,
        geometry: new Geometry(gl, { aParam: { size: 3, data: dustParams(Math.round(1400 * scale) + 300) } }),
        program: dustProgram,
      });
      ribbon.setParent(scene);
      dust.setParent(scene);
    };

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      renderer.dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      renderer.setSize(width, height);
      camera.perspective({ aspect: width / height });
      const halfH = Math.tan((FOV * Math.PI) / 360) * DISTANCE;
      shared.uHalfH.value = halfH;
      shared.uHalfW.value = halfH * (width / height);
      shared.uDpr.value = renderer.dpr;
      build(width * height);
    };

    // Pointer, smoothed, in world units.
    const target = { x: 0, y: 0, lean: 0 };
    const pointer = { x: 0, y: 0, lean: 0 };
    const onMove = (e: PointerEvent) => {
      if (!interactive || reducedMotion) return;
      const rect = host.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      const inside = nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1;
      target.lean = inside ? 1 : 0;
      target.x = (nx * 2 - 1) * shared.uHalfW.value;
      target.y = -(ny * 2 - 1) * shared.uHalfH.value;
    };
    const onLeave = () => {
      target.lean = 0;
    };

    let raf = 0;
    let visible = true;
    let last = performance.now();
    let clock = 7.5;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      clock += dt * speed;
      const follow = 1 - Math.exp(-dt * 2.4);
      pointer.x += (target.x - pointer.x) * follow;
      pointer.y += (target.y - pointer.y) * follow;
      pointer.lean += (target.lean - pointer.lean) * follow;
      shared.uTime.value = clock;
      ribbonUniforms.uPointer.value = [pointer.x, pointer.y];
      ribbonUniforms.uLean.value = pointer.lean;
      renderer.render({ scene, camera });
      raf = visible && !reducedMotion ? requestAnimationFrame(frame) : 0;
    };

    const start = () => {
      if (raf || reducedMotion) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    resize();
    renderer.render({ scene, camera });
    if (!reducedMotion) start();

    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (reducedMotion || !raf) renderer.render({ scene, camera });
    });
    resizeObserver.observe(host);

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && document.visibilityState === 'visible';
      if (visible) start();
      else stop();
    });
    intersection.observe(host);
    const onVisibility = () => {
      visible = document.visibilityState === 'visible';
      if (visible) start();
      else stop();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);

    return () => {
      stop();
      resizeObserver.disconnect();
      intersection.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      gl.canvas.remove();
    };
  }, [density, intensity, speed, interactive]);

  return <div ref={hostRef} className={cn('particle-wave', className)} />;
}

export default ParticleWave;
