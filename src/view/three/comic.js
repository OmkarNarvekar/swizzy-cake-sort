// Comic-book post pass: renders the scene once into a texture, then draws it with
// ink outlines (from depth + colour edges), a halftone dot screen in the shadows,
// and slightly posterised colours. One full-screen quad, cheap enough for phones.
import * as THREE from 'three';

const frag = /* glsl */`
#include <packing>
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform vec2 res;
uniform float near, far, dpr;
varying vec2 vUv;

float viewZ(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, near, far); }
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

void main() {
  vec2 px = 1.0 / res;
  float w = 1.25 * dpr;
  vec3 c = texture2D(tColor, vUv).rgb;

  // ink from depth jumps (silhouettes) ...
  float z = viewZ(vUv);
  float zl = viewZ(vUv - vec2(px.x * w, 0.0)), zr = viewZ(vUv + vec2(px.x * w, 0.0));
  float zd = viewZ(vUv - vec2(0.0, px.y * w)), zu = viewZ(vUv + vec2(0.0, px.y * w));
  float dz = max(max(abs(zl - z), abs(zr - z)), max(abs(zd - z), abs(zu - z)));
  float edgeD = smoothstep(0.035, 0.08, dz / max(z, 0.001) * 4.0);
  // ... and from strong colour changes (frosting vs sponge, eyes, etc.)
  float l = luma(c);
  float ll = luma(texture2D(tColor, vUv - vec2(px.x * w, 0.0)).rgb), lr = luma(texture2D(tColor, vUv + vec2(px.x * w, 0.0)).rgb);
  float ld = luma(texture2D(tColor, vUv - vec2(0.0, px.y * w)).rgb), lu = luma(texture2D(tColor, vUv + vec2(0.0, px.y * w)).rgb);
  float edgeC = smoothstep(0.24, 0.4, length(vec2(lr - ll, lu - ld)));
  float ink = max(edgeD, edgeC * 0.85);
  if (z > far * 0.9) ink = 0.0;

  // posterise a touch: flatter, printed colours
  c = floor(c * 6.0 + 0.5) / 6.0 * 0.2 + c * 0.8;
  c = mix(vec3(luma(c)), c, 1.22);   // punchier saturation

  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>

  // halftone dots in the darker tones (45 degree screen)
  vec2 p = gl_FragCoord.xy / (6.5 * dpr);
  p = mat2(0.7071, -0.7071, 0.7071, 0.7071) * p;
  float d = length(fract(p) - 0.5);
  float tone = 1.0 - luma(gl_FragColor.rgb);
  float r = clamp((tone - 0.62) * 0.8, 0.0, 0.32);
  float dot = 1.0 - smoothstep(r - 0.06, r + 0.02, d);
  gl_FragColor.rgb *= 1.0 - dot * 0.16;

  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.11, 0.07, 0.12), ink);
}`;

export function createComicPass(renderer) {
  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType });
  rt.depthTexture = new THREE.DepthTexture(2, 2);
  rt.depthTexture.type = THREE.UnsignedIntType;
  const mat = new THREE.ShaderMaterial({
    uniforms: { tColor: { value: rt.texture }, tDepth: { value: rt.depthTexture }, res: { value: new THREE.Vector2(2, 2) }, near: { value: 0.1 }, far: { value: 100 }, dpr: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: frag,
    depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  const qScene = new THREE.Scene();
  qScene.add(quad);
  const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    setSize(w, h) {
      const dpr = renderer.getPixelRatio();
      rt.setSize(Math.floor(w * dpr), Math.floor(h * dpr));
      mat.uniforms.res.value.set(Math.floor(w * dpr), Math.floor(h * dpr));
      mat.uniforms.dpr.value = dpr;
    },
    render(scene, camera) {
      mat.uniforms.near.value = camera.near; mat.uniforms.far.value = camera.far;
      camera.layers.set(0);
      renderer.setRenderTarget(rt);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(qScene, qCam);
      // letter badges and hearts go on top untouched, so they stay readable
      camera.layers.set(1);
      const ac = renderer.autoClear, bg = scene.background;
      renderer.autoClear = false; scene.background = null;
      renderer.clearDepth();
      renderer.render(scene, camera);
      renderer.autoClear = ac; scene.background = bg;
      camera.layers.enable(0);
    },
  };
}
