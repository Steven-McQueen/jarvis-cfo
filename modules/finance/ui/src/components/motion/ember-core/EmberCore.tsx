/*
 * EmberCore: the glowing "intelligence" sphere on the welcome, sign-in and
 * splash screens. WebGL2 via ogl. A ring of live filaments, sparks that arc off
 * the rim, and a few thousand motes that settle in the bowl and can be stirred
 * with the pointer.
 *
 * Jarvis CFO: adapted from the React Bits "Crystalized Ball" (MIT) that Andreas
 * gave as the quality bar. Kept: the shader math. Ours: names, presets, the
 * colour coming from the --ember token, a lower pixel ceiling for the 8 GB
 * laptops, and a CSS fallback when WebGL2 is missing. It renders nothing while
 * off screen or in a hidden tab, and holds one still frame when the person
 * prefers reduced motion.
 */
import { useEffect, useMemo, useRef } from 'react';
import { Renderer, Program, Mesh, Triangle, Geometry, RenderTarget, Texture } from 'ogl';
import {
  STATE_WIDTH,
  screenVertex,
  haloFragment,
  moteVertex,
  moteFragment,
  swirlFragment,
  finishFragment,
} from './emberCoreShaders';
import '@/styles/motion.css';

type DriftMode = 'rise' | 'fall' | 'drift' | 'orbit';
type MoteShape = 'square' | 'round';

interface CorePreset {
  color: string;
  strands: number;
  crackle: number;
  flares: number;
  glow: number;
  sparks: number;
  moteCount: number;
  fill: number;
  motion: DriftMode;
  moteShape: MoteShape;
  depth: number;
  sway: number;
  twinkle: number;
  haze: number;
  moteSpeed: number;
}

/**
 * Looks for the core. "ember" is the brand look (Andreas's pick: #FF8A2A,
 * crackle 0.9, fill 0.35, 12k round motes). "frost" is its cool counterpart
 * for quieter surfaces; "eclipse" is a neutral white for light pages.
 */
export const CORE_PRESETS: Record<'ember' | 'frost' | 'eclipse', CorePreset> = {
  ember: {
    color: '#FF8A2A',
    strands: 5,
    crackle: 0.9,
    flares: 0.8,
    glow: 1,
    sparks: 0.8,
    moteCount: 12000,
    fill: 0.35,
    motion: 'rise',
    moteShape: 'round',
    depth: 0.7,
    sway: 0.3,
    twinkle: 0.7,
    haze: 0.9,
    moteSpeed: 1.6,
  },
  frost: {
    color: '#BFD3FF',
    strands: 3,
    crackle: 0.35,
    flares: 0.3,
    glow: 0.6,
    sparks: 0.2,
    moteCount: 9000,
    fill: 0.6,
    motion: 'fall',
    moteShape: 'round',
    depth: 0.8,
    sway: 0.4,
    twinkle: 0.4,
    haze: 0.5,
    moteSpeed: 0.7,
  },
  eclipse: {
    color: '#FFFFFF',
    strands: 4,
    crackle: 0.5,
    flares: 0.4,
    glow: 0.7,
    sparks: 0.35,
    moteCount: 9000,
    fill: 0.5,
    motion: 'drift',
    moteShape: 'square',
    depth: 0.7,
    sway: 0.5,
    twinkle: 0.5,
    haze: 0.5,
    moteSpeed: 0.8,
  },
};

export interface EmberCoreProps extends Partial<Omit<CorePreset, 'color'>> {
  preset?: keyof typeof CORE_PRESETS;
  /** Any CSS colour. Left out, the core reads the --ember token from index.css. */
  color?: string;
  theme?: 'dark' | 'light';
  /** Diameter as a share of the shorter side of the box (0.1 to 1.5). */
  size?: number;
  speed?: number;
  interactive?: boolean;
  hoverStrength?: number;
  intro?: boolean;
  paused?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/** Reads an HSL triplet token such as "--ember: 27 100% 58%" as a CSS colour. */
const readTokenColor = (name: string): string | undefined => {
  if (typeof window === 'undefined') return undefined;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return raw ? `hsl(${raw})` : undefined;
};

const DRIFT_MODES = { rise: 0, fall: 1, drift: 2, orbit: 3 };
const MOTE_SHAPES = { square: 0, round: 1 };
const FILAMENT_LIMIT = 8;
const ARC_LIMIT = 4;
const MOTE_LIMIT = 40000;
/* Pixel ceiling kept low so the 8 GB laptops stay smooth. */
const PIXEL_CEILING = 2.6e6;
const IGNITE_SECONDS = 2.2;
const CALM_SECONDS = 7;
const WHITE = [1, 1, 1];
const BLACK = [0, 0, 0];

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const smooth = (edge0, edge1, value) => {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};
const easeOut = t => 1 - Math.pow(1 - t, 3);
const mixColor = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const wrapAngle = a => a - Math.PI * 2 * Math.floor((a + Math.PI) / (Math.PI * 2));

const readColor = (value, fallback) => {
  try {
    const ctx = document.createElement('canvas').getContext('2d');
    if (!ctx) return fallback;
    ctx.fillStyle = '#000000';
    ctx.fillStyle = value;
    const resolved = String(ctx.fillStyle);
    if (resolved.startsWith('#')) {
      const n = parseInt(resolved.slice(1), 16);
      return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }
    const parts = resolved.match(/[\d.]+/g);
    if (!parts || parts.length < 3) return fallback;
    return [Number(parts[0]) / 255, Number(parts[1]) / 255, Number(parts[2]) / 255];
  } catch {
    return fallback;
  }
};

const toLinear = c => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const toGamma = c => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

const toOklab = rgb => {
  const [r, g, b] = rgb.map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  ];
};

const fromOklab = ([L, a, b]) => {
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
  const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
  const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
  ].map(v => clamp(toGamma(clamp(v, 0, 1)), 0, 1));
};

const blend = (a, b, t) => fromOklab(mixColor(toOklab(a), toOklab(b), t));

const shift = (rgb, hue, lightness, chroma) => {
  const [L, a, b] = toOklab(rgb);
  const c = Math.hypot(a, b) * chroma;
  const h = Math.atan2(b, a) + (hue * Math.PI) / 180;
  return fromOklab([clamp(L + lightness, 0, 1), c * Math.cos(h), c * Math.sin(h)]);
};

const withLightness = (rgb, hue, lightness, chroma) => {
  const [, a, b] = toOklab(rgb);
  const c = Math.max(Math.hypot(a, b) * chroma, 0.02);
  const h = Math.atan2(b, a) + (hue * Math.PI) / 180;
  return fromOklab([clamp(lightness, 0, 1), c * Math.cos(h), c * Math.sin(h)]);
};

const derivePalette = (color, light) => {
  if (light) {
    const ink = withLightness(color, 0, Math.min(toOklab(color)[0], 0.62), 1.15);
    return {
      rim: ink,
      rimHot: ink,
      rimMid: ink,
      rimDeep: withLightness(color, 0, 0.72, 0.8),
      spark: withLightness(color, 0, 0.6, 1.2),
      sparkGlow: withLightness(color, 0, 0.78, 0.8),
      haze: withLightness(color, 0, 0.8, 0.6),
      edge: withLightness(color, 0, 0.72, 0.8),
      tones: [
        withLightness(color, 0, 0.56, 1.1),
        withLightness(color, 16, 0.6, 1.05),
        withLightness(color, -16, 0.5, 1.1),
        withLightness(color, 0, 0.66, 0.9),
        withLightness(color, 0, 0.74, 0.7)
      ]
    };
  }
  return {
    rim: color,
    rimHot: mixColor(color, WHITE, 0.72),
    rimMid: mixColor(color, BLACK, 0.15),
    rimDeep: mixColor(color, BLACK, 0.45),
    spark: mixColor(color, WHITE, 0.45),
    sparkGlow: shift(color, 0, -0.15, 1),
    haze: mixColor(color, BLACK, 0.6),
    edge: shift(color, 0, -0.3, 0.9),
    tones: [
      shift(color, 0, -0.06, 1),
      shift(color, 16, -0.02, 1),
      shift(color, -16, -0.12, 1.05),
      shift(blend(color, WHITE, 0.25), 0, 0.04, 1),
      blend(color, WHITE, 0.7)
    ]
  };
};

const seededRandom = start => {
  let state = start >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const composeFilaments = () => {
  const random = seededRandom(99);
  const bands = [
    [6, 12, 0.6, 1.6],
    [18, 34, 1.5, 3.5],
    [40, 70, 3, 7],
    [80, 130, 6, 12]
  ];
  const data = { harmonics: [], rates: [], phases: [], flareHarmonics: [], flareRates: [], flarePhases: [] };
  for (let s = 0; s < FILAMENT_LIMIT; s++) {
    bands.forEach(([low, high, slow, fast]) => {
      data.harmonics.push(Math.round(low + random() * (high - low)));
      data.rates.push((slow + random() * (fast - slow)) * (random() < 0.5 ? -1 : 1));
      data.phases.push(random() * Math.PI * 2);
    });
    for (let j = 0; j < 3; j++) {
      data.flareHarmonics.push(4 + Math.floor(random() * 6));
      data.flareRates.push((0.4 + random() * 0.8) * (random() < 0.5 ? -1 : 1));
      data.flarePhases.push(random() * Math.PI * 2);
    }
    const lead = s === 0;
    data.flareHarmonics.push(lead ? 0.75 : 0.95 + random() * 0.3);
    data.flareRates.push(lead ? 1.15 : 0.8 + random() * 0.2);
    data.flarePhases.push(lead ? 1 : 0.7 + random() * 0.25);
  }
  return data;
};

const scatterMotes = count => {
  const random = seededRandom(1337);
  const rows = Math.max(1, Math.ceil(count / STATE_WIDTH));
  const home = new Float32Array(STATE_WIDTH * rows * 4);
  const seed = new Float32Array(STATE_WIDTH * rows * 4);
  let k = 0;
  let guard = 0;
  while (k < count && guard < count * 80) {
    guard++;
    let x;
    let y;
    let tone;
    if (random() < 0.28) {
      const angle = random() * Math.PI * 2;
      const radius = 0.87 + Math.sqrt(random()) * 0.105;
      x = Math.cos(angle) * radius;
      y = Math.sin(angle) * radius;
      if (random() > smooth(-0.6, 0.3, -y)) continue;
      const q = random();
      tone = q < 0.5 ? 3 : q < 0.8 ? 2 : 1;
    } else {
      x = random() * 2 - 1;
      y = random() * 2 - 1;
      const radius = Math.hypot(x, y);
      if (radius > 0.975) continue;
      const bowl = Math.pow(smooth(-0.25, 0.85, -y), 1.3);
      const band = smooth(0.66, 0.96, radius) * smooth(-0.7, 0.3, -y);
      const weight = Math.max(bowl, band * 0.9);
      if (random() > 0.012 + 0.988 * weight) continue;
      if (weight < 0.12) tone = 4;
      else {
        const q = random();
        tone = q < 0.32 ? 0 : q < 0.52 ? 1 : q < 0.8 ? 2 : 3;
      }
    }
    const chord = Math.sqrt(Math.max(0, 0.95 - x * x - y * y));
    home[k * 4] = x;
    home[k * 4 + 1] = y;
    home[k * 4 + 2] = (random() * 2 - 1) * chord;
    home[k * 4 + 3] = tone;
    seed[k * 4] = tone === 4 ? 1.8 : random() < 0.22 ? 2.1 : 1.3;
    seed[k * 4 + 1] = random();
    seed[k * 4 + 2] = 2.5 + random() * 3.5;
    seed[k * 4 + 3] = 0.16 + random() * 0.26;
    k++;
  }
  return { home, seed, count: k, rows };
};

export function EmberCore({
  preset = 'ember',
  color,
  theme = 'dark',
  size = 0.7,
  strands,
  crackle,
  flares,
  glow,
  sparks,
  moteCount,
  fill,
  motion,
  moteShape,
  depth,
  sway,
  twinkle,
  haze,
  speed = 1,
  moteSpeed,
  interactive = true,
  hoverStrength = 0.7,
  intro = true,
  paused = false,
  className = '',
  style
}: EmberCoreProps) {
  const containerRef = useRef(null);
  const tuningRef = useRef(null);
  const resumeRef = useRef(null);

  const base = CORE_PRESETS[preset] || CORE_PRESETS.ember;
  const pick = (value, key) => (value === undefined || value === null ? base[key] : value);
  // No colour given: take the accent token from index.css, so the core follows the theme.
  const tint = color ?? readTokenColor('--ember') ?? base.color;

  const colors = useMemo(() => {
    const light = theme === 'light';
    return { light, palette: derivePalette(readColor(tint, [1, 0.54, 0.16]), light) };
  }, [tint, theme]);

  useEffect(() => {
    tuningRef.current = {
      ...colors,
      size,
      strands: pick(strands, 'strands'),
      crackle: pick(crackle, 'crackle'),
      flares: pick(flares, 'flares'),
      glow: pick(glow, 'glow'),
      sparks: pick(sparks, 'sparks'),
      moteCount: pick(moteCount, 'moteCount'),
      fill: pick(fill, 'fill'),
      motion: pick(motion, 'motion'),
      moteShape: pick(moteShape, 'moteShape'),
      depth: pick(depth, 'depth'),
      sway: pick(sway, 'sway'),
      twinkle: pick(twinkle, 'twinkle'),
      haze: pick(haze, 'haze'),
      moteSpeed: pick(moteSpeed, 'moteSpeed'),
      speed,
      interactive,
      hoverStrength,
      intro,
      paused
    };
    resumeRef.current?.();
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const renderer = new Renderer({ alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
    const gl = renderer.gl;
    // WebGL2 enums that ogl's own context type leaves out.
    const gl2 = gl as unknown as WebGL2RenderingContext;
    if (!renderer.isWebgl2) {
      // No WebGL2 (old GPU driver): show the static CSS glow instead.
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      container.dataset.fallback = 'true';
      return undefined;
    }
    const canvas = gl.canvas;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.setAttribute('aria-hidden', 'true');
    container.appendChild(canvas);

    const fullFloat = !!gl.getExtension('EXT_color_buffer_float');
    const halfFloat = fullFloat || !!gl.getExtension('EXT_color_buffer_half_float');
    const encode = halfFloat ? 1 : 0.25;
    const geometry = new Triangle(gl);
    const blank = new Texture(gl);
    const filaments = composeFilaments();

    const glowTarget = new RenderTarget(gl, {
      width: 1,
      height: 1,
      depth: false,
      type: halfFloat ? gl2.HALF_FLOAT : gl.UNSIGNED_BYTE,
      format: gl.RGBA,
      internalFormat: halfFloat ? gl2.RGBA16F : gl.RGBA,
      minFilter: gl.NEAREST,
      magFilter: gl.NEAREST
    });

    const arcData = new Array(ARC_LIMIT * 4).fill(0);
    const haloUniforms = {
      uCenter: { value: [0, 0] },
      uRadius: { value: 1 },
      uDpr: { value: 1 },
      uLine: { value: 0.6 },
      uTime: { value: 0 },
      uFrame: { value: 0 },
      uBins: { value: 420 },
      uStrands: { value: 5 },
      uCrackle: { value: 0.6 },
      uFlares: { value: 0.5 },
      uGlow: { value: 0.8 },
      uHaze: { value: 0.7 },
      uFill: { value: 0.5 },
      uPresence: { value: 0 },
      uUnfold: { value: 0 },
      uBloom: { value: 0 },
      uInside: { value: 0 },
      uEncode: { value: encode },
      uRim: { value: [1, 1, 1] },
      uRimHot: { value: [1, 1, 1] },
      uRimMid: { value: [1, 1, 1] },
      uRimDeep: { value: [1, 1, 1] },
      uSpark: { value: [1, 1, 1] },
      uSparkGlow: { value: [1, 1, 1] },
      uHazeColor: { value: [0, 0, 0] },
      uEdgeColor: { value: [0, 0, 0] },
      uHeat: { value: [0, 0, 0, 0] },
      uHarmonics: { value: filaments.harmonics },
      uRates: { value: filaments.rates },
      uPhases: { value: filaments.phases },
      uFlareHarmonics: { value: filaments.flareHarmonics },
      uFlareRates: { value: filaments.flareRates },
      uFlarePhases: { value: filaments.flarePhases },
      uArcs: { value: arcData }
    };

    const moteShared = {
      uDustTime: { value: 0 },
      uTurn: { value: [0, 0] },
      uMotion: { value: 0 },
      uFill: haloUniforms.uFill,
      tHome: { value: blank },
      tSeed: { value: blank }
    };

    const moteUniforms = {
      ...moteShared,
      tOffset: { value: blank },
      uStirred: { value: 0 },
      uCenter: haloUniforms.uCenter,
      uViewport: { value: [1, 1] },
      uRadius: haloUniforms.uRadius,
      uDpr: haloUniforms.uDpr,
      uDepth: { value: 0.6 },
      uTwinkle: { value: 0.5 },
      uPointScale: { value: 1 },
      uReveal: { value: 0 },
      uEncode: { value: encode },
      uTones: { value: new Array(15).fill(1) },
      uRimTone: { value: [1, 1, 1] },
      uShape: { value: 0 }
    };

    const swirlUniforms = {
      ...moteShared,
      tOffset: { value: blank },
      tVelocity: { value: blank },
      uDt: { value: 0.016 },
      uReset: { value: 1 },
      uBrush: { value: [0, 0, 0, 0] },
      uBrushPower: { value: 0 },
      uKick: { value: [0, 0, 0, 0] }
    };

    const finishUniforms = {
      tScene: { value: glowTarget.texture },
      uLight: { value: 0 },
      uDecode: { value: 1 / encode }
    };

    const additive = program => {
      program.setBlendFunc(gl.ONE, gl.ONE);
      return program;
    };

    const haloMesh = new Mesh(gl, {
      geometry,
      program: additive(
        new Program(gl, {
          vertex: screenVertex,
          fragment: haloFragment,
          uniforms: haloUniforms,
          transparent: true,
          depthTest: false,
          depthWrite: false
        })
      )
    });
    const moteProgram = additive(
      new Program(gl, {
        vertex: moteVertex,
        fragment: moteFragment,
        uniforms: moteUniforms,
        transparent: true,
        depthTest: false,
        depthWrite: false
      })
    );
    const swirlMesh = halfFloat
      ? new Mesh(gl, {
          geometry,
          program: new Program(gl, {
            vertex: screenVertex,
            fragment: swirlFragment,
            uniforms: swirlUniforms,
            depthTest: false,
            depthWrite: false
          })
        })
      : null;
    const finishMesh = new Mesh(gl, {
      geometry,
      program: new Program(gl, {
        vertex: screenVertex,
        fragment: finishFragment,
        uniforms: finishUniforms,
        depthTest: false,
        depthWrite: false
      })
    });

    const disposeTarget = target => {
      if (!target) return;
      gl.deleteFramebuffer(target.buffer);
      target.textures.forEach(texture => gl.deleteTexture(texture.texture));
    };

    const stateTarget = rows =>
      new RenderTarget(gl, {
        width: STATE_WIDTH,
        height: rows,
        color: 2,
        depth: false,
        type: fullFloat ? gl.FLOAT : gl2.HALF_FLOAT,
        format: gl.RGBA,
        internalFormat: fullFloat ? gl2.RGBA32F : gl2.RGBA16F,
        minFilter: gl.NEAREST,
        magFilter: gl.NEAREST
      });

    const dataTexture = (data, rows) =>
      new Texture(gl, {
        image: data,
        width: STATE_WIDTH,
        height: rows,
        type: gl.FLOAT,
        format: gl.RGBA,
        internalFormat: gl2.RGBA32F,
        minFilter: gl.NEAREST,
        magFilter: gl.NEAREST,
        generateMipmaps: false,
        flipY: false
      });

    let motes = null;

    const releaseMotes = () => {
      if (!motes) return;
      motes.mesh.geometry.remove();
      gl.deleteTexture(motes.home.texture);
      gl.deleteTexture(motes.seed.texture);
      disposeTarget(motes.read);
      disposeTarget(motes.write);
      motes = null;
    };

    const resetSwirl = () => {
      if (!swirlMesh || !motes || !motes.read || !motes.write) return;
      swirlUniforms.tOffset.value = blank;
      swirlUniforms.tVelocity.value = blank;
      swirlUniforms.uReset.value = 1;
      renderer.render({ scene: swirlMesh, target: motes.read, clear: false });
      renderer.render({ scene: swirlMesh, target: motes.write, clear: false });
      swirlUniforms.uReset.value = 0;
    };

    const rebuildMotes = requested => {
      const total = clamp(Math.round(requested / 100) * 100, 0, MOTE_LIMIT);
      if (motes && motes.requested === total) return;
      releaseMotes();
      if (!total) {
        motes = null;
        return;
      }
      const data = scatterMotes(total);
      const indices = new Float32Array(data.count);
      for (let i = 0; i < data.count; i++) indices[i] = i;
      const points = new Geometry(gl, { aIndex: { size: 1, data: indices } });
      motes = {
        requested: total,
        rows: data.rows,
        home: dataTexture(data.home, data.rows),
        seed: dataTexture(data.seed, data.rows),
        mesh: new Mesh(gl, { mode: gl.POINTS, geometry: points, program: moteProgram }),
        read: swirlMesh ? stateTarget(data.rows) : null,
        write: swirlMesh ? stateTarget(data.rows) : null
      };
      moteShared.tHome.value = motes.home;
      moteShared.tSeed.value = motes.seed;
      resetSwirl();
      swirling = 0;
    };

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const random = seededRandom(913);

    let width = 1;
    let height = 1;
    let raf = 0;
    let last = performance.now();
    let rimTime = 0;
    let moteTime = 0;
    let swayClock = 0;
    let introClock = 0;
    let visible = true;
    let alive = true;
    let surge = 0;
    let swirling = 0;
    let swirlEnergy = 0;
    let kick = null;
    let nextArc = 0.3;
    const arcs = [];
    const pointer = { x: 0, y: 0, inside: false, fresh: true };
    const heat = { angle: 0, velocity: 0, power: 0, near: 0 };
    const brush = { x: 0, y: 0, vx: 0, vy: 0 };
    const look = { x: 0, y: 0, vx: 0, vy: 0 };

    let resizePending = false;
    const applyResize = () => {
      width = Math.max(1, container.clientWidth);
      height = Math.max(1, container.clientHeight);
      renderer.dpr = Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(PIXEL_CEILING / (width * height)));
      renderer.setSize(width, height);
      glowTarget.setSize(gl.canvas.width, gl.canvas.height);
    };

    const resize = () => {
      resizePending = true;
      start();
    };

    const sparkArc = (angle, strength) => {
      if (arcs.length >= ARC_LIMIT) return;
      arcs.push({
        start: angle,
        span: (0.05 + random() * 0.07) * (random() < 0.5 ? -1 : 1),
        curl: 0.02 + random() * 0.04,
        life: 0,
        duration: 0.2 + random() * 0.2,
        drift: (random() - 0.5) * 0.3,
        strength
      });
    };

    const frame = now => {
      raf = 0;
      if (resizePending) {
        resizePending = false;
        applyResize();
      }
      if (!alive) return;
      const s = tuningRef.current;
      const dt = Math.min(0.05, Math.max(1 / 240, (now - last) / 1000));
      last = now;
      if (!s) return;

      const moving = !s.paused && !reducedMotion;
      introClock = s.intro && !reducedMotion ? Math.min(1, introClock + dt / IGNITE_SECONDS) : 1;
      const presence = easeOut(smooth(0, 0.42, introClock));
      const unfold = easeOut(smooth(0, 0.32, introClock));
      const charge = Math.sin(Math.PI * smooth(0.22, 0.78, introClock)) * 0.35;
      const radius = Math.max(8, (clamp(s.size, 0.1, 1.5) * Math.min(width, height)) / 2);

      const strength = s.interactive && !reducedMotion ? clamp(s.hoverStrength, 0, 1) : 0;
      const px = pointer.x - width / 2;
      const py = height / 2 - pointer.y;
      const reach = Math.hypot(px, py);
      const target = pointer.inside ? strength : 0;
      if (heat.power < 0.02) {
        heat.angle = Math.atan2(py, px);
        heat.velocity = 0;
      }
      const turn = wrapAngle(Math.atan2(py, px) - heat.angle);
      heat.velocity += (120 * turn - 19 * heat.velocity) * dt;
      heat.angle = wrapAngle(heat.angle + heat.velocity * dt);
      heat.power += (target - heat.power) * (1 - Math.exp(-dt / (target > heat.power ? 0.3 : 0.55)));
      const nearTarget = Math.exp(-Math.pow((reach - radius) / (radius * 0.45), 2));
      heat.near += (nearTarget - heat.near) * (1 - Math.exp(-dt / 0.15));
      surge *= Math.exp(-dt / 0.7);

      const bx = px / radius;
      const by = py / radius;
      if (Math.hypot(bx - brush.x, by - brush.y) > 0.6) pointer.fresh = true;
      if (pointer.fresh) {
        brush.x = bx;
        brush.y = by;
        brush.vx = 0;
        brush.vy = 0;
        pointer.fresh = false;
      }
      const follow = 1 - Math.exp(-dt / 0.05);
      brush.vx += ((bx - brush.x) / dt - brush.vx) * follow;
      brush.vy += ((by - brush.y) / dt - brush.vy) * follow;
      brush.x = bx;
      brush.y = by;
      const brushSpeed = Math.hypot(brush.vx, brush.vy);
      const cap = brushSpeed > 4 ? 4 / brushSpeed : 1;
      const inBall = Math.exp(-Math.max(0, Math.hypot(bx, by) - 1) * 6);
      const brushPower = pointer.inside ? strength * inBall * presence : 0;
      swirlEnergy = swirlEnergy * Math.exp(-dt / 1.2) + brushPower * Math.min(brushSpeed, 4) * dt;

      if (moving) {
        const pace = 1 + surge * 0.6 + heat.power * heat.near * 0.3;
        const step = dt * Math.max(0, s.speed) * 2 * pace;
        rimTime += step;
        moteTime += dt * Math.max(0, s.moteSpeed) * (1 + surge * 0.4);
        swayClock += dt * Math.max(0, s.moteSpeed);
        const crackleNow = clamp(s.crackle + surge * 0.5, 0, 1.5);
        if (s.sparks > 0.01 && introClock > 0.55) {
          nextArc -= step * s.sparks * 2 * (0.6 + crackleNow * 0.6);
          if (nextArc <= 0) {
            const local = heat.power * heat.near;
            const angle =
              random() < local * 0.7
                ? heat.angle + (random() - 0.5) * 0.8
                : random() < 0.7
                  ? Math.PI / 2 + (random() - 0.5) * 1.5
                  : random() * Math.PI * 2;
            sparkArc(angle, 0.8 + local * 0.6 + surge * 0.4);
            nextArc = 0.15 + random() * 0.6;
          }
        }
        for (let i = arcs.length - 1; i >= 0; i--) {
          const arc = arcs[i];
          arc.life += step;
          arc.start += arc.drift * step;
          if (arc.life >= arc.duration) arcs.splice(i, 1);
        }
      } else {
        arcs.length = 0;
      }
      for (let i = 0; i < ARC_LIMIT; i++) {
        const arc = arcs[i];
        arcData[i * 4] = arc ? arc.start : 0;
        arcData[i * 4 + 1] = arc ? arc.span : 0;
        arcData[i * 4 + 2] = arc ? arc.curl : 0;
        arcData[i * 4 + 3] = arc ? Math.sin((Math.PI * arc.life) / arc.duration) * arc.strength : 0;
      }

      rebuildMotes(s.moteCount);
      const palette = s.palette;

      haloUniforms.uCenter.value = [width / 2, height / 2];
      haloUniforms.uRadius.value = radius;
      haloUniforms.uDpr.value = renderer.dpr;
      haloUniforms.uLine.value = Math.max(0.6, radius * 0.0035);
      haloUniforms.uTime.value = rimTime;
      haloUniforms.uFrame.value = Math.floor(rimTime * 24) % 100000;
      haloUniforms.uBins.value = clamp(Math.round((Math.PI * 2 * radius) / 2.6), 240, 900);
      haloUniforms.uStrands.value = Math.round(clamp(s.strands, 1, FILAMENT_LIMIT));
      haloUniforms.uCrackle.value = clamp(s.crackle, 0, 1) + surge * 0.5 + charge;
      haloUniforms.uFlares.value = clamp(s.flares, 0, 1);
      haloUniforms.uGlow.value = clamp(s.glow, 0, 2) * (1 + surge * 0.5 + charge) * (s.light ? 0.35 : 1);
      haloUniforms.uHaze.value = clamp(s.haze, 0, 2) * (s.light ? 0.6 : 1);
      haloUniforms.uFill.value = clamp(s.fill, 0, 1);
      haloUniforms.uPresence.value = presence;
      haloUniforms.uUnfold.value = unfold;
      haloUniforms.uBloom.value = presence * presence;
      haloUniforms.uInside.value = smooth(0.2, 0.95, introClock);
      haloUniforms.uRim.value = palette.rim;
      haloUniforms.uRimHot.value = palette.rimHot;
      haloUniforms.uRimMid.value = palette.rimMid;
      haloUniforms.uRimDeep.value = palette.rimDeep;
      haloUniforms.uSpark.value = palette.spark;
      haloUniforms.uSparkGlow.value = palette.sparkGlow;
      haloUniforms.uHazeColor.value = palette.haze;
      haloUniforms.uEdgeColor.value = palette.edge;
      haloUniforms.uHeat.value = [heat.angle, heat.near, heat.power * presence, 0];

      moteShared.uDustTime.value = moteTime;
      const gaze = pointer.inside ? strength * presence : 0;
      const lookX = clamp(bx, -1.6, 1.6) * gaze;
      const lookY = clamp(by, -1.6, 1.6) * gaze;
      look.vx += (40 * (lookX - look.x) - 11 * look.vx) * dt;
      look.vy += (40 * (lookY - look.y) - 11 * look.vy) * dt;
      look.x += look.vx * dt;
      look.y += look.vy * dt;
      const swing = clamp(s.sway, 0, 1);
      moteShared.uTurn.value = [
        swing * 0.42 * Math.sin(swayClock * 0.23) + look.x * 0.3,
        swing * 0.12 * Math.sin(swayClock * 0.17 + 1.3) - look.y * 0.16
      ];
      moteShared.uMotion.value = DRIFT_MODES[s.motion] ?? 0;
      moteUniforms.uViewport.value = [width, height];
      moteUniforms.uDepth.value = clamp(s.depth, 0, 1);
      moteUniforms.uTwinkle.value = clamp(s.twinkle, 0, 1);
      moteUniforms.uPointScale.value = Math.max(1, radius / 491);
      moteUniforms.uReveal.value = smooth(0.18, 1, introClock);
      moteUniforms.uTones.value = palette.tones.flat();
      moteUniforms.uRimTone.value = palette.rim;
      moteUniforms.uShape.value = MOTE_SHAPES[s.moteShape] ?? 0;

      const layer = motes;
      if (layer && swirlMesh && (swirlEnergy > 0.002 || kick)) swirling = CALM_SECONDS;
      let stirred = false;
      if (layer && layer.read && layer.write && swirlMesh && swirling > 0) {
        swirlUniforms.uDt.value = Math.min(dt, 1 / 30);
        swirlUniforms.uBrush.value = [brush.x, brush.y, brush.vx * cap, brush.vy * cap];
        swirlUniforms.uBrushPower.value = brushPower;
        swirlUniforms.uKick.value = kick ? [kick.x, kick.y, kick.strength, 0] : [0, 0, 0, 0];
        swirlUniforms.tOffset.value = layer.read.textures[0];
        swirlUniforms.tVelocity.value = layer.read.textures[1];
        renderer.render({ scene: swirlMesh, target: layer.write, clear: false });
        const swap = layer.read;
        layer.read = layer.write;
        layer.write = swap;
        swirling -= dt;
        stirred = swirling > 0;
        if (!stirred) {
          swirling = 0;
          resetSwirl();
        }
      }
      kick = null;
      moteUniforms.uStirred.value = stirred ? 1 : 0;
      moteUniforms.tOffset.value = layer && layer.read ? layer.read.textures[0] : blank;

      gl.clearColor(0, 0, 0, 0);
      renderer.render({ scene: haloMesh, target: glowTarget, clear: true });
      if (motes) renderer.render({ scene: motes.mesh, target: glowTarget, clear: false });

      finishUniforms.uLight.value = s.light ? 1 : 0;
      renderer.render({ scene: finishMesh, clear: false });

      const settling =
        Math.abs(target - heat.power) > 0.002 ||
        surge > 0.002 ||
        swirling > 0 ||
        Math.abs(heat.velocity) > 0.01 ||
        Math.hypot(look.vx, look.vy, look.x - lookX, look.y - lookY) > 0.001;
      if (visible && (moving || introClock < 1 || settling)) raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (raf || !visible || !alive) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const locate = e => {
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      return { x, y, inside: x >= 0 && y >= 0 && x <= rect.width && y <= rect.height };
    };

    const onPointerMove = e => {
      const spot = locate(e);
      if (spot.inside && !pointer.inside) pointer.fresh = true;
      pointer.x = spot.x;
      pointer.y = spot.y;
      pointer.inside = spot.inside;
      if (spot.inside) start();
    };

    const onPointerDown = e => {
      const s = tuningRef.current;
      const spot = locate(e);
      if (!s || !s.interactive || reducedMotion || !spot.inside) return;
      if (!pointer.inside) pointer.fresh = true;
      pointer.x = spot.x;
      pointer.y = spot.y;
      pointer.inside = true;
      const radius = Math.max(8, (clamp(s.size, 0.1, 1.5) * Math.min(width, height)) / 2);
      const kx = (spot.x - width / 2) / radius;
      const ky = (height / 2 - spot.y) / radius;
      const distance = Math.hypot(kx, ky);
      if (distance > 1.3) return;
      const strength = clamp(s.hoverStrength, 0, 1);
      kick = { x: kx, y: ky, strength: strength * 1.2 };
      surge = Math.max(surge, strength);
      const angle = Math.atan2(ky, kx);
      sparkArc(angle + (random() - 0.5) * 0.5, 1.3);
      sparkArc(angle + Math.PI + (random() - 0.5) * 1.2, 1.1);
      start();
    };

    const onPointerLeave = () => {
      pointer.inside = false;
      start();
    };

    const onPointerOut = e => {
      if (!e.relatedTarget) onPointerLeave();
    };

    const onPointerUp = e => {
      if (e.pointerType === 'touch') onPointerLeave();
    };

    const onVisibility = () => {
      if (!document.hidden) start();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerout', onPointerOut, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('blur', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibility);

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    intersectionObserver.observe(container);

    resumeRef.current = start;
    resize();

    return () => {
      alive = false;
      visible = false;
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerout', onPointerOut);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('blur', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      resumeRef.current = null;
      releaseMotes();
      disposeTarget(glowTarget);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    };
  }, []);

  return <div ref={containerRef} className={`ember-core ${className}`.trim()} style={style} />;
}

export default EmberCore;
