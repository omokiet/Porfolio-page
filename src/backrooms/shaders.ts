// The light of the place is baked, so these shaders only multiply surface colour by it.
// The second half pretends to be a tired camcorder.

const noise = /* glsl */ `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { return vnoise(p) * 0.55 + vnoise(p * 2.1 + 3.7) * 0.28 + vnoise(p * 4.3 + 9.1) * 0.17; }
`;

const haze = /* glsl */ `
uniform sampler2D deep; uniform float gone; uniform vec4 keep[2], home;
// 1 where the lamps are on, almost 0 where they have gone out behind the visitor. The rented room has a light of its own.
float lit(vec3 p) {
  if (p.x > home.x && p.x < home.y && p.z > home.z && p.z < home.w) return 1.0;
  float on = smoothstep(gone - 1.2, gone + 0.4, texture2D(deep, p.xz / 64.0).r * 64.0);
  for (int i = 0; i < 2; i++) on = max(on, keep[i].w * smoothstep(keep[i].z, keep[i].z * 0.4, distance(p.xz, keep[i].xy)));
  return mix(0.02, 1.0, on);
}
vec3 fog(vec3 c, vec3 p) { return mix(vec3(0.0035, 0.003, 0.0012), c, exp(-distance(p, cameraPosition) * 0.011)); }
vec3 applyHaze(vec3 c, vec3 p) { return fog(c * lit(p), p); }
`;

export const worldVert = /* glsl */ `
attribute vec3 info;
varying vec3 vPos; varying vec3 vNor; varying vec3 vInfo;
void main() { vPos = position; vNor = normal; vInfo = info; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;

const tiles = /* glsl */ `
vec3 tiles(sampler2D t, vec3 p) { return mix(vec3(0.40, 0.31, 0.18), texture2D(t, p.xz / 0.4).rgb, 0.68); }         // decades of mopping
`;

// Material numbers come from M in scripts/backrooms/place.mjs.
export const worldFrag = /* glsl */ `
uniform sampler2D tWall, tCarpet, tCeil, tTile, tLight;
uniform float emax;
uniform vec3 leak;
varying vec3 vPos; varying vec3 vNor; varying vec3 vInfo;
${noise}${haze}${tiles}
void main() {
  vec3 light = pow(texture2D(tLight, vInfo.xy).rgb, vec3(4.0)) * emax;
  float m = floor(vInfo.z + 0.5);
  float across = abs(vNor.x) > 0.5 ? vPos.z : vPos.x;
  float y = vPos.y / (m == 3.0 ? 3.0 : 1.0);         // in the hall the same wall has been pulled three times too high
  vec3 wall = texture2D(tWall, vec2(across, y) / 1.06).rgb;
  vec3 carpet = texture2D(tCarpet, vPos.xz / 2.0).rgb;
  vec3 ceil_ = texture2D(tCeil, vPos.xz / 2.4).rgb;
  vec3 tile = tiles(tTile, vPos);
  float big = fbm(vPos * 0.55), small = fbm(vPos * vec3(2.6, 1.1, 2.6));
  vec3 c;
  if (m == 0.0 || m == 3.0) {
    c = wall * mix(0.8, 1.06, big);
    c *= mix(vec3(0.72, 0.66, 0.5), vec3(1.0), smoothstep(0.02, 0.5, y + small * 0.35));     // damp creeping up
    c *= 1.0 - 0.16 * smoothstep(0.62, 0.8, fbm(vec3(across * 1.3, y * 0.22, 4.0)));          // old runs down the paper
    if (y < 0.095) c = vec3(0.245, 0.185, 0.075) * mix(0.75, 1.1, small) * (y > 0.086 ? 1.7 : 1.0);
  } else if (m == 1.0) {
    c = carpet * mix(0.72, 1.08, big) * mix(vec3(0.68, 0.63, 0.52), vec3(1.0), smoothstep(0.26, 0.45, fbm(vPos * 0.62 + 5.0) + (small - 0.5) * 0.22));
    float worn = distance(vPos.xz, leak.xy) / leak.z + (fbm(vPos * 1.35 + 31.0) - 0.5) * 1.5; // the tiles of the rented room, coming through
    vec3 dirty = tile * mix(0.55, 0.95, small);
    c = mix(mix(c, c * 0.45, smoothstep(0.80, 0.74, worn)), dirty, smoothstep(0.72, 0.70, worn));
  } else if (m == 2.0) {
    c = ceil_ * mix(0.84, 1.03, big);
    float ring = fbm(vPos * 0.9 + 20.0);
    c *= mix(vec3(0.7, 0.55, 0.33), vec3(1.0), clamp(smoothstep(0.735, 0.67, ring) + smoothstep(0.76, 0.8, ring) * 0.6, 0.0, 1.0));
  } else if (m == 4.0) {
    c = vPos.y > 1.13 ? vec3(0.30, 0.56, 0.49) : vec3(0.085, 0.24, 0.215);                    // lime wash above, gloss paint below
    if (abs(vPos.y - 1.13) < 0.012) c = vec3(0.16, 0.05, 0.03);
    c *= mix(0.88, 1.05, fbm(vPos * vec3(3.0, 1.4, 3.0)));
  } else if (m == 5.0) {
    c = tile * mix(0.86, 1.04, big);
  } else if (m == 6.0) {
    c = vec3(0.58, 0.54, 0.4);
  } else if (m == 7.0) {
    c = vec3(0.34, 0.33, 0.27);
  } else if (m == 9.0) {
    float plank = abs(vNor.y) > 0.5 ? vPos.z / 0.14 : vPos.y / 0.4;
    c = vec3(0.27, 0.155, 0.075) * mix(0.62, 1.15, fbm(vec3(vPos.x * 1.1, vPos.y * 11.0, vPos.z * 11.0))) * mix(0.86, 1.06, hash(vec2(floor(plank), 3.0)));
    if (abs(vNor.y) > 0.5) c *= smoothstep(0.0, 0.05, fract(plank)) * 0.8 + 0.2;
  } else if (m == 10.0) {
    c = vec3(0.36, 0.45, 0.49) * mix(0.78, 1.0, smoothstep(0.0, 0.12, fract(vPos.z / 0.085))) * mix(0.85, 1.0, small);
  } else if (m == 11.0) {
    c = vec3(0.55, 0.54, 0.48) * mix(0.8, 1.05, small);
  } else {
    c = vec3(0.07, 0.17, 0.16) * mix(0.8, 1.1, small);
  }
  gl_FragColor = vec4(applyHaze(c * light / 3.14159, vPos), 1.0);
}
`;

export const propVert = /* glsl */ `
attribute vec3 irr;
uniform float emax;
varying vec2 vUv; varying vec3 vLight; varying vec3 vPos;
void main() { vUv = uv; vLight = pow(irr, vec3(4.0)) * emax; vPos = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;
export const propFrag = /* glsl */ `
uniform sampler2D map; uniform vec3 tint; uniform float useMap, glow;
varying vec2 vUv; varying vec3 vLight; varying vec3 vPos;
${haze}
void main() {
  vec3 c = useMap > 0.5 ? texture2D(map, vUv).rgb * tint : tint;
  gl_FragColor = vec4(applyHaze(c * vLight / 3.14159, vPos) + c * glow, 1.0);                // what is lit from inside stays on
}
`;

/** A photo in a frame: print border, then the picture whole, never cropped. */
export const photoFrag = /* glsl */ `
uniform sampler2D map; uniform vec3 light; uniform float shape, photoShape;
varying vec2 vUv; varying vec3 vPos;
${haze}
void main() {
  vec2 room = vec2(max(shape, 1.0), max(1.0 / shape, 1.0));                 // the print, in units of its short side
  vec2 p = (vUv - 0.5) * room;
  vec2 space = room - 0.09;
  vec2 fit = photoShape > space.x / space.y ? vec2(space.x, space.x / photoShape) : vec2(space.y * photoShape, space.y);
  vec2 q = p / fit + 0.5;
  vec3 c = vec3(0.74, 0.72, 0.64);
  if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) c = texture2D(map, vec2(q.x, 1.0 - q.y)).rgb;
  gl_FragColor = vec4(applyHaze(c * light / 3.14159, vPos), 1.0);
}
`;

/** What the place believes a picture looked like: blurred, and in the only colour it knows. `exposure` is for views of the room. */
export const memoryFrag = /* glsl */ `
uniform sampler2D map; uniform vec3 light; uniform mat2 turn; uniform float shape, wrong, exposure;
varying vec2 vUv; varying vec3 vPos;
${haze}
void main() {
  vec2 rim = min(vUv, 1.0 - vUv) * vec2(max(shape, 1.0), max(1.0 / shape, 1.0));
  vec3 c = vec3(0.74, 0.72, 0.64);
  if (min(rim.x, rim.y) > 0.045) {
    vec2 uv = turn * (vUv - 0.5) + 0.5;
    float far = wrong * wrong * 0.055;
    c = vec3(0.0);
    for (int i = 0; i < 24; i++) {
      float a = float(i) * 2.4, r = sqrt((float(i) + 0.5) / 24.0) * far;
      c += texture2D(map, clamp(uv + r * vec2(cos(a), sin(a)), 0.0, 1.0), wrong * 3.0).rgb / 24.0;
    }
    if (exposure > 0.0) c = 1.0 - exp(-c * exposure);
    c = mix(c, mix(vec3(0.05, 0.03, 0.005), vec3(0.9, 0.72, 0.3), dot(c, vec3(0.3, 0.59, 0.11))), 0.2 + 0.8 * wrong);
  }
  gl_FragColor = vec4(applyHaze(c * min(light, 1.0) / 3.14159, vPos), 1.0);
}
`;

export const plainVert = /* glsl */ `
varying vec2 vUv; varying vec3 vPos;
void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;

export const panelVert = /* glsl */ `
attribute float level, order;
uniform float out_;
varying vec2 vUv; varying float vLevel; varying vec3 vPos;
void main() { vUv = uv; vLevel = level * step(out_, order); vPos = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;
export const panelFrag = /* glsl */ `
uniform float hum;
varying vec2 vUv; varying float vLevel; varying vec3 vPos;
${haze}
void main() {
  vec2 e = min(vUv, 1.0 - vUv) * vec2(0.6, 1.2);
  float frame = step(min(e.x, e.y), 0.022);
  float tubes = 0.72 + 0.28 * (exp(-pow((vUv.x - 0.3) * 9.0, 2.0)) + exp(-pow((vUv.x - 0.7) * 9.0, 2.0)));
  float ends = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
  vec3 c = vec3(1.0, 0.965, 0.79) * 7.0 * vLevel * tubes * mix(0.7, 1.0, ends) * hum;
  gl_FragColor = vec4(fog(mix(c, vec3(0.16, 0.15, 0.1) * vLevel, frame) + 0.002, vPos), 1.0);
}
`;

/** `calm` 0: lost between stations. 1: the plain blue of a player waiting for a disc. */
export const screenFrag = /* glsl */ `
uniform float time, calm;
varying vec2 vUv;
${noise}
void main() {
  vec2 p = vUv - 0.5;
  vec2 b = abs(p * (1.0 + dot(p, p) * 0.35)) * 2.0;
  float mask = smoothstep(1.0, 0.95, b.x) * smoothstep(1.0, 0.94, b.y);
  float n = hash(floor(vUv * vec2(150.0, 112.0)) + floor(time * 24.0) * vec2(3.1, 7.7));
  float roll = smoothstep(0.0, 0.18, abs(fract(vUv.y - time * 0.13) - 0.5));
  vec3 snow = vec3(0.75, 0.88, 1.0) * mix(0.05, 0.95, n * n) * mix(0.5, 1.0, roll);
  vec3 blue = vec3(0.012, 0.04, 0.27) * (0.92 + 0.08 * sin(vUv.y * 420.0)) + (n - 0.5) * 0.02;
  if (vUv.x > 0.8 && vUv.x < 0.9 && vUv.y > 0.8 && vUv.y < 0.87) blue = mix(blue, vec3(0.35, 0.95, 0.4), step(0.5, fract(vUv.x * 20.0)) * 0.9);
  gl_FragColor = vec4(mix(snow, blue, calm) * mask + 0.008, 1.0);
}
`;

/** The light under a door, broken by the feet of somebody behind it. `thrown` is 0 in the crack and 1 for what falls on the floor. */
export const someoneFrag = /* glsl */ `
uniform float time, thrown; uniform sampler2D tTile;
varying vec2 vUv; varying vec3 vPos;
${tiles}
void main() {
  float along = (vUv.x - 0.5) * mix(1.0, 1.8125, thrown) + 0.5, away = vUv.y * thrown;      // in widths of the door
  float at = 0.5 + 0.2 * sin(time * 0.29) + 0.08 * sin(time * 0.71 + 1.0);                 // shifting from one foot to the other
  float here = smoothstep(-0.6, -0.3, sin(time * 0.17 + 1.4));                              // and now and then out of sight
  float soft = 0.025 + away * 0.22, feet = 0.0;
  for (int i = 0; i < 2; i++) feet = max(feet, 1.0 - smoothstep(0.05, 0.05 + soft, abs(along - at - (float(i) - 0.5) * 0.24)));
  float open = smoothstep(-0.02 - away * 0.45, 0.03 + away * 0.2, along) * smoothstep(1.02 + away * 0.45, 0.97 - away * 0.2, along);
  vec3 on = mix(vec3(2.4), tiles(tTile, vPos) * 0.85 * exp(-away * 3.6) * (1.0 - away) * (1.0 - away), thrown);
  gl_FragColor = vec4(vec3(1.0, 0.7, 0.34) * on * open * (1.0 - feet * here * mix(0.97, 0.95 - away * 0.35, thrown)), 1.0);
}
`;

export const skyFrag = /* glsl */ `
varying vec2 vUv;
void main() { gl_FragColor = vec4(mix(vec3(1.5, 1.75, 1.9), vec3(0.55, 1.0, 1.75), smoothstep(0.1, 0.9, vUv.y)), 1.0); }
`;

// ---------------------------------------------------------------- marbles
export const marbleVert = /* glsl */ `
attribute float hue; attribute vec3 light;
varying vec3 vN; varying vec3 vW; varying float vHue; varying vec3 vLight; varying float vR;
void main() {
  vec4 w = instanceMatrix * vec4(position, 1.0);
  vN = normalize(position); vW = w.xyz; vHue = hue; vLight = light; vR = instanceMatrix[0][0];
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;
export const marbleFrag = /* glsl */ `
uniform samplerCube env; uniform float useEnv;
varying vec3 vN; varying vec3 vW; varying float vHue; varying vec3 vLight; varying float vR;
${haze}
vec3 tone(float h) { return clamp(abs(fract(h + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
void main() {
  vec3 N = normalize(vN), I = normalize(vW - cameraPosition);
  float face = max(0.0, dot(-I, N));
  float edge = 0.04 + 0.96 * pow(1.0 - face, 5.0);
  // follow the ray through a ball of glass: in, across, out
  vec3 in_ = refract(I, N, 1.0 / 1.5);
  float len = -2.0 * dot(N, in_);
  vec3 far = N + in_ * len;
  vec3 out_ = refract(in_, -far, 1.5);
  if (dot(out_, out_) < 0.01) out_ = reflect(in_, -far);
  // three twisted ribbons of colour, the cat's eye, sampled half way
  float ribbon = 0.0;
  for (int i = 1; i <= 5; i++) {
    vec3 q = N + in_ * len * (float(i) / 6.0);
    float a = atan(q.z, q.x) * 1.5 + q.y * 1.9 + vHue * 20.0;
    ribbon = max(ribbon, smoothstep(0.42, 0.12, abs(sin(a))) * smoothstep(0.74, 0.5, length(q.xz)) * smoothstep(0.95, 0.7, abs(q.y)));
  }
  vec3 paint = mix(vec3(0.8), tone(vHue), 0.94);
  vec3 light = max(vLight, vec3(0.05));                      // even in the dark a marble finds something to catch
  vec3 through = light * vec3(0.19, 0.24, 0.23), mirror = light * 0.28;
  if (useEnv > 0.5) { through = textureCube(env, out_).rgb * vec3(0.82, 0.95, 0.9); mirror = textureCube(env, reflect(I, N)).rgb; }
  vec3 c = useEnv > 0.5 ? mix(through, paint * light * 0.5, ribbon * 0.62) + paint * light * 0.06
                        : mix(paint * light * 0.11, paint * light * 0.36, ribbon) * mix(0.55, 1.25, 0.5 - 0.5 * N.y);  // light gathers at the bottom of a small one
  c = mix(c, mirror, edge);
  c += light * (useEnv > 0.5 ? 0.9 : 1.2) * pow(max(0.0, dot(reflect(I, N), normalize(vec3(0.15, 1.0, 0.1)))), 120.0);
  gl_FragColor = vec4(applyHaze(c, vW), 1.0);
}
`;

/** The soft dark spot that keeps a marble on the floor. Multiplied over what is there. */
export const contactFrag = /* glsl */ `
varying vec2 vUv;
void main() { float d = length(vUv - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0 - 0.72 * pow(max(0.0, 1.0 - d), 1.6)), 1.0); }
`;
export const contactVert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }
`;

// ---------------------------------------------------------------- the camera
export const fullVert = /* glsl */ `varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export const downFrag = /* glsl */ `
uniform sampler2D src; uniform vec2 px; varying vec2 vUv;
void main() {
  vec3 c = vec3(0.0);
  for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) c += min(texture2D(src, vUv + (vec2(float(i), float(j)) - 1.5) * px).rgb, vec3(12.0));
  gl_FragColor = vec4(c / 16.0, 1.0);
}`;
export const blurFrag = /* glsl */ `
uniform sampler2D src; uniform vec2 dir; varying vec2 vUv;
void main() {
  vec3 c = texture2D(src, vUv).rgb * 0.2270270;
  c += (texture2D(src, vUv + dir * 1.3846).rgb + texture2D(src, vUv - dir * 1.3846).rgb) * 0.3162162;
  c += (texture2D(src, vUv + dir * 3.2307).rgb + texture2D(src, vUv - dir * 3.2307).rgb) * 0.0702703;
  gl_FragColor = vec4(c, 1.0);
}`;
export const meterFrag = /* glsl */ `
uniform sampler2D src, prev; uniform float dt, snap;
void main() {
  float s = 0.0, w = 0.0;
  for (int i = 0; i < 12; i++) for (int j = 0; j < 9; j++) {
    vec2 p = (vec2(float(i), float(j)) + 0.5) / vec2(12.0, 9.0);
    float k = 1.0 - 0.6 * length(p - 0.5);
    s += k * log(clamp(dot(texture2D(src, p).rgb, vec3(0.3, 0.59, 0.11)), 0.0015, 1.2)); w += k;
  }
  float want = clamp(0.215 / exp(s / w), 0.55, 9.0);
  float was = texture2D(prev, vec2(0.5)).r;
  gl_FragColor = vec4(mix(was, want, max(snap, 1.0 - exp(-dt * (want < was ? 3.2 : 0.9)))), 0.0, 0.0, 1.0);
}`;

export const lensFrag = /* glsl */ `
uniform sampler2D src, glowA, glowB, meter, stamp; uniform float tape, aspect, fade; varying vec2 vUv;
vec3 grab(vec2 p) { return texture2D(src, p).rgb; }
void main() {
  vec2 p = vUv - 0.5;
  float r2 = dot(p, p);
  vec2 q = 0.5 + p * (1.0 + tape * (0.05 * r2 - 0.012));
  vec2 ca = p * r2 * 0.006 * tape;
  vec3 c = vec3(grab(q + ca).r, grab(q).g, grab(q - ca).b);
  c += texture2D(glowA, q).rgb * mix(0.05, 0.10, tape) + texture2D(glowB, q).rgb * mix(0.05, 0.13, tape);
  c *= texture2D(meter, vec2(0.5)).r * fade;
  c *= 1.0 - (0.35 + 0.35 * tape) * smoothstep(0.12, 0.62, r2);
  c = 1.0 - exp(-c * 1.25);
  c = pow(c, vec3(1.0 / 2.2));
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.45);
  c = mix(c, c * vec3(0.955, 0.955, 0.9) + vec3(0.038, 0.037, 0.028) * min(1.0, fade * 4.0), tape);  // tape never reaches real black
  float wide = clamp(aspect * 0.30, 0.22, 0.40);                                       // the date, no wider than half a phone
  vec2 s = vec2((vUv.x - 0.06) * aspect / (wide * 1.375), (vUv.y - 0.065) / (wide * 0.4));     // STAMP is 220 x 64, of which the date takes 160
  if (s.x > 0.0 && s.x < 1.0 && s.y > 0.0 && s.y < 1.0) { vec4 t = texture2D(stamp, s); c = mix(c, t.rgb, t.a * 0.92 * min(1.0, fade * 3.0)); }
  gl_FragColor = vec4(c, 1.0);
}`;

export const tapeFrag = /* glsl */ `
uniform sampler2D src, meter; uniform vec2 res; uniform float time, tape, glitch, fade; varying vec2 vUv;
${noise}
vec3 yiq(vec3 c) { return vec3(dot(c, vec3(.299,.587,.114)), dot(c, vec3(.596,-.274,-.322)), dot(c, vec3(.211,-.523,.312))); }
vec3 rgb(vec3 c) { return vec3(c.x + .956*c.y + .621*c.z, c.x - .272*c.y - .647*c.z, c.x - 1.106*c.y + 1.703*c.z); }
void main() {
  if (tape < 0.5) { gl_FragColor = vec4(texture2D(src, vUv).rgb, 1.0); return; }
  float frame = floor(time * 24.0);
  float line = floor(vUv.y * 480.0);
  vec2 uv = vUv;
  uv.x += (hash(vec2(line, frame)) - 0.5) * 0.0011 + sin(uv.y * 7.0 + time * 1.7) * 0.0005;      // every line lands a hair off
  float band = smoothstep(0.05, 0.0, abs(fract(uv.y + time * 0.043) - 0.5));
  uv.x += band * (hash(vec2(line * 0.3, frame)) - 0.5) * (0.0025 + glitch * 0.05);
  uv.x += glitch * (hash(vec2(floor(uv.y * 22.0), frame)) - 0.5) * 0.03;
  float head = smoothstep(0.013, 0.0, vUv.y);                                                   // the torn strip at the bottom
  uv.x += head * (0.02 + 0.03 * hash(vec2(frame, line)));
  vec2 px = vec2(1.0 / res.x, 0.0);
  float y0 = yiq(texture2D(src, uv).rgb).x;
  float ya = yiq(texture2D(src, uv - px * 1.2).rgb).x, yb = yiq(texture2D(src, uv + px * 1.2).rgb).x, yc = yiq(texture2D(src, uv - px * 3.2).rgb).x;
  float y = (y0 * 2.0 + ya + yb) * 0.25;
  y += (y - (ya + yb + yc) / 3.0) * 0.85;                                                        // cheap edge sharpening, with its ringing
  vec2 iq = vec2(0.0);
  for (int i = 0; i < 9; i++) iq += yiq(texture2D(src, uv + px * (float(i) * 1.7 - 4.0) + vec2(0.0, float(i - 4) * 0.0004)).rgb).yz;
  iq /= 9.0;                                                                                    // colour smears sideways
  float live = min(1.0, fade * 5.0);
  float grit = (0.024 + 0.0075 * clamp(texture2D(meter, vec2(0.5)).r, 0.0, 8.0)) * live;
  vec2 cell = floor(vUv * vec2(res.x, 480.0));
  y += (hash(cell + frame * vec2(1.7, 9.2)) - 0.5) * grit;
  y += (hash(vec2(floor(cell.x / 5.0), line) + frame * vec2(5.1, 2.3)) - 0.5) * grit * 0.6;
  iq += (vec2(hash(vec2(floor(cell.x / 14.0), floor(line / 2.0)) + frame), hash(vec2(floor(cell.x / 11.0), floor(line / 2.0)) + frame * 1.3 + 40.0)) - 0.5) * grit * 0.7;
  float at = hash(vec2(line * 1.7, frame + 3.0)), run = (vUv.x - at) * 14.0;                      // a speck of missing tape, with a tail
  float drop = step(0.99988 - glitch * 0.004, hash(vec2(line, frame * 0.7))) * step(0.0, run) * smoothstep(1.0, 0.0, run);
  y = mix(y, 0.95, max(drop, head * step(0.55, hash(cell * 0.37 + frame))) * 0.8 * live);
  vec3 c = rgb(vec3(y, iq * 1.05));
  gl_FragColor = vec4(c * (1.0 - 0.03 * mod(line, 2.0)), 1.0);
}`;
