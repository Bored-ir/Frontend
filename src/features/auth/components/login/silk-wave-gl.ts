export type SilkWaveParams = {
  /** Time multiplier for all wave phases. */
  speed: number;
  /** Peak UV displacement before intensity/mask (≈0.004–0.02). */
  amplitude: number;
  /** Base spatial frequency of the silk folds. */
  frequency: number;
  /** Global strength multiplier (0–1+). */
  intensity: number;
  /** Constant phase offset in radians. */
  phase: number;
};

export const defaultSilkWaveParams: SilkWaveParams = {
  speed: 0.55,
  amplitude: 0.018,
  frequency: 1.05,
  intensity: 1,
  phase: 0,
};

export type SilkWaveController = {
  setParams: (params: Partial<SilkWaveParams>) => void;
  setImage: (image: HTMLImageElement) => void;
  resize: () => void;
  destroy: () => void;
};

const VERT = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const FRAG = `
precision mediump float;

uniform sampler2D uTexture;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uImageSize;
uniform float uSpeed;
uniform float uAmplitude;
uniform float uFrequency;
uniform float uIntensity;
uniform float uPhase;

varying vec2 vUv;

vec2 coverUv(vec2 uv) {
  float screenAspect = uResolution.x / max(uResolution.y, 1.0);
  float imageAspect = uImageSize.x / max(uImageSize.y, 1.0);
  vec2 mapped = uv;
  if (screenAspect > imageAspect) {
    float scale = imageAspect / screenAspect;
    mapped.y = mapped.y * scale + (1.0 - scale) * 0.5;
  } else {
    float scale = screenAspect / imageAspect;
    mapped.x = mapped.x * scale + (1.0 - scale) * 0.5;
  }
  return mapped;
}

/** Strong at top/bottom silk bands; near-zero in the calm center. */
float edgeMask(vec2 uv) {
  float vertical = abs(uv.y - 0.5) * 2.0;
  float band = smoothstep(0.08, 0.48, vertical);
  float sides = smoothstep(0.25, 0.9, abs(uv.x - 0.5) * 2.0);
  return clamp(band * (0.9 + sides * 0.2), 0.0, 1.0);
}

void main() {
  vec2 base = coverUv(vUv);
  float mask = edgeMask(base);
  float t = uTime * uSpeed + uPhase;
  float amp = uAmplitude * uIntensity * mask;

  // Layered sines: primary crest travel + softer swells (seamless over time).
  float f = uFrequency;
  float dy =
    sin(base.x * f * 6.2831853 + t) * amp +
    sin(base.x * f * 3.05 - t * 0.73 + 1.15) * amp * 0.48 +
    sin((base.x * 0.55 + base.y * 0.2) * f * 4.2 + t * 0.52) * amp * 0.22;

  float dx =
    sin(base.y * f * 3.6 + t * 0.58) * amp * 0.22 +
    sin(base.y * f * 6.4 - t * 0.41 + 0.7) * amp * 0.1;

  vec2 sampleUv = clamp(base + vec2(dx, dy), 0.001, 0.999);
  gl_FragColor = texture2D(uTexture, sampleUv);
}
`;

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('WebGL shader allocation failed.');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) || 'Shader compile failed.';
    gl.deleteShader(shader);
    throw new Error(info);
  }
  return shader;
}

function createProgram(gl: WebGLRenderingContext): WebGLProgram {
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  const program = gl.createProgram();
  if (!program) throw new Error('WebGL program allocation failed.');
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program) || 'Program link failed.';
    gl.deleteProgram(program);
    throw new Error(info);
  }
  return program;
}

/**
 * Lightweight WebGL silk-wave wallpaper. Returns null when WebGL is unavailable.
 */
export function createSilkWaveBackground(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  initialParams: Partial<SilkWaveParams> = {},
): SilkWaveController | null {
  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    powerPreference: 'low-power',
  });
  if (!gl) return null;

  let params: SilkWaveParams = { ...defaultSilkWaveParams, ...initialParams };
  let destroyed = false;
  let frameId = 0;
  let texture: WebGLTexture | null = null;
  let imageWidth = image.naturalWidth || 1;
  let imageHeight = image.naturalHeight || 1;

  let program: WebGLProgram;
  try {
    program = createProgram(gl);
  } catch {
    return null;
  }

  const buffer = gl.createBuffer();
  if (!buffer) {
    gl.deleteProgram(program);
    return null;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  );

  const aPosition = gl.getAttribLocation(program, 'aPosition');
  const uniforms = {
    texture: gl.getUniformLocation(program, 'uTexture'),
    time: gl.getUniformLocation(program, 'uTime'),
    resolution: gl.getUniformLocation(program, 'uResolution'),
    imageSize: gl.getUniformLocation(program, 'uImageSize'),
    speed: gl.getUniformLocation(program, 'uSpeed'),
    amplitude: gl.getUniformLocation(program, 'uAmplitude'),
    frequency: gl.getUniformLocation(program, 'uFrequency'),
    intensity: gl.getUniformLocation(program, 'uIntensity'),
    phase: gl.getUniformLocation(program, 'uPhase'),
  };

  const uploadTexture = (next: HTMLImageElement) => {
    if (!next.complete || next.naturalWidth === 0) return;
    imageWidth = next.naturalWidth;
    imageHeight = next.naturalHeight;
    if (!texture) {
      texture = gl.createTexture();
      if (!texture) return;
    }
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, next);
  };

  uploadTexture(image);

  const resize = () => {
    if (destroyed) return;
    const parent = canvas.parentElement;
    const cssWidth = Math.max(1, parent?.clientWidth ?? canvas.clientWidth);
    const cssHeight = Math.max(1, parent?.clientHeight ?? canvas.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.floor(cssWidth * dpr);
    const height = Math.floor(cssHeight * dpr);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    canvas.style.width = `${cssWidth}px`;
    canvas.style.height = `${cssHeight}px`;
    gl.viewport(0, 0, width, height);
  };

  const render = (now: number) => {
    if (destroyed) return;
    resize();
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(aPosition);
    gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(uniforms.texture, 0);
    gl.uniform1f(uniforms.time, now * 0.001);
    gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
    gl.uniform2f(uniforms.imageSize, imageWidth, imageHeight);
    gl.uniform1f(uniforms.speed, params.speed);
    gl.uniform1f(uniforms.amplitude, params.amplitude);
    gl.uniform1f(uniforms.frequency, params.frequency);
    gl.uniform1f(uniforms.intensity, params.intensity);
    gl.uniform1f(uniforms.phase, params.phase);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    frameId = window.requestAnimationFrame(render);
  };

  resize();
  frameId = window.requestAnimationFrame(render);

  return {
    setParams(next) {
      params = { ...params, ...next };
    },
    setImage(next) {
      uploadTexture(next);
    },
    resize,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      window.cancelAnimationFrame(frameId);
      if (texture) gl.deleteTexture(texture);
      texture = null;
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      // Do not call WEBGL_lose_context: React Strict Mode remounts the same
      // canvas and needs to reuse the existing context.
    },
  };
}
