/** Todos los materiales escriben color y, aparte, normal + zona para dibujar la línea. */
export const vertice = /* glsl */ `
out vec2 vUv; out vec3 vN; out vec3 vV; out vec4 vC; out vec3 vP; out vec3 vK; out float vCasco; out float vZona;
in vec4 color; in vec3 canon; in float cascoV; in float zonaV;
uniform float capa;
void main() {
  vUv = uv; vC = color; vP = position; vK = canon; vCasco = cascoV; vZona = zonaV;
  vN = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vV = -mv.xyz;
  gl_Position = projectionMatrix * mv;
  // Las capas de afuera ganan los empates de profundidad
  vec4 m2 = projectionMatrix * (mv + vec4(0.0, 0.0, capa * .0016, 0.0)); gl_Position.z = m2.z / m2.w * gl_Position.w;
}`;

export const fragmento = /* glsl */ `
precision highp float;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oLinea;
in vec2 vUv; in vec3 vN; in vec3 vV; in vec4 vC; in vec3 vP; in vec3 vK; in float vCasco; in float vZona;
uniform sampler2D mapa, tinta, relieve; uniform float hayRelieve, fuerza, difuso; uniform vec3 base2, seleccion; uniform vec4 interior; uniform float casco; uniform vec3 pelos[3];
uniform vec3 base; uniform vec3 labios; uniform vec3 parpado;
uniform float zona, satinado; uniform mat4 giroCuerpo;
// Variante C "Editorial", elegida en la Fase 2
const float borde = .2, profundo = .9, degradado = .6, sombra = .9, brillo = .8, contraluz = .5;
uniform float textura;
float alto(vec2 u) { return textureLod(relieve, u, difuso).r; }
vec2 cilindro(vec3 k) { return vec2(atan(k.x, k.z - .01) / 6.2831853 + .5, (k.y - .7) / .85); }

float banda(float x, float c) { return smoothstep(c - borde, c + borde, x); }
vec3 saturar(vec3 c, float s) { float l = dot(c, vec3(.3, .59, .11)); return max(mix(vec3(l), c, s), 0.0); }

void main() {
  vec3 N = normalize(vN);
#ifndef PELO
  if (!gl_FrontFacing) N = -N;
#endif
  vec3 V = normalize(vV);
  float marca = 0.0;
#ifdef TELA
  // Relieve: lo que hay debajo inclina la normal de la tela de encima
  if (hayRelieve > .5) {
    vec2 u = cilindro(vK); const float e = 1.0 / 512.0;
    vec3 K = normalize(vec3(vK.x, 0.0, vK.z - .01)), T = vec3(K.z, 0.0, -K.x); float rad = length(vec2(vK.x, vK.z - .01)) * 6.2831853;
    float gx = (alto(u + vec2(e, 0)) - alto(u - vec2(e, 0))) / (2.0 * e * rad), gy = (alto(u + vec2(0, e)) - alto(u - vec2(0, e))) / (2.0 * e * .85);
    vec3 g = (T * gx + vec3(0, gy, 0)) * fuerza * .0042;
    N = normalize(N - mat3(viewMatrix) * mat3(giroCuerpo) * g * step(vK.x, 5.0)); marca = min(1.0, length(g) * 1.3) * step(vK.x, 5.0);
  }
#endif
  // Luz de estudio fija a la cámara: el dibujo se lee igual desde cualquier ángulo
  vec3 L = normalize(vec3(-.42, .55, .72));
  vec4 t = texture(mapa, vUv);
  vec3 col; float id = zona;

#ifdef OJO
  if (t.a < .5) discard;
  col = t.rgb * mix(.94, .5, smoothstep(-.1, .55, N.y));
  vec3 H = normalize(vec3(-.18, .3, 1.0));
  col += smoothstep(.982, .987, dot(N, H)) * vec3(1.0);
  oColor = vec4(col, 1.0); oLinea = vec4(N * .5 + .5, id); return;
#endif
#ifdef RECORTE
  float a = t.a;
  if (a < .4) discard;
  oColor = vec4(base * mix(1.0, t.r * 2.0, .4), 1.0); oLinea = vec4(N * .5 + .5, id); return;
#endif

  float ao = vC.a, det = mix(1.0, t.r * 2.0, textura);
#ifdef PELO
  if (t.a < .45) discard;
  vec3 base = pelos[int(vC.r * 2.0 + .5)];
  float hebra = t.r * 2.0;
  float luz = (dot(N, L) * .5 + .5) * mix(.55, 1.0, ao) + (hebra - 1.0) * .28;
  float s1 = banda(luz, .52), s2 = banda(luz, .30);
  vec3 osc = saturar(base, 1.15) * .42, med = base, cla = saturar(base, .95) * 1.55 + .05;
  col = mix(mix(osc, osc * .62, (1.0 - s2) * profundo), med, s1);
  // Brillo en franja que sigue la cabeza, cortado por las hebras
  float fr = N.y * .9 + (hebra - 1.0) * .55;
  float br = smoothstep(.26, .26 + borde + .05, fr) * (1.0 - smoothstep(.52, .52 + borde + .08, fr));
  col = mix(col, cla, br * brillo * .75 * s1);
  col = mix(col, base * hebra, degradado * .6);
#else
  float nl = dot(N, L) * .5 + .5;
#ifdef PIEL
  float tapa = smoothstep(.35, .75, vCasco) * casco, luz = mix(nl * mix(.62, 1.0, ao), .62, tapa * .8); det = mix(det, 1.0, tapa);
  float s1 = banda(luz, .56), s2 = banda(luz, .36);
  vec3 b = base;
  // Segunda piel: malla lisa de dos piezas, sin detalle anatómico
  det = min(det, 1.12); float bz = smoothstep(1.6, 1.4, vK.z);
  float sup = smoothstep(interior.x, interior.x + .002, vK.y) * smoothstep(interior.y + .002, interior.y, vK.y + abs(vK.x) * -.12 );
  float inf = smoothstep(interior.z + abs(vK.x) * .55, interior.z + abs(vK.x) * .55 + .002, vK.y) * smoothstep(interior.w + .002, interior.w, vK.y);
  float seg = bz * max(sup, inf); b = mix(b, mix(base, vec3(.93, .86, .82), .5), seg);
  vec4 tt = texture(tinta, vUv); 
  b = mix(b, pelos[vK.x > .018 ? 1 : 2] * 1.1, tapa);
  b = mix(b, b * vec3(1.12, .72, .68), vC.b * .3);
  b = mix(b, parpado, clamp(vC.g * 1.1, 0.0, 1.0) * .7);
  float lab = smoothstep(.62, .74, vC.r);
  b = mix(b, labios, lab);
  b = b * (1.0 - tt.a) + tt.rgb * mix(vec3(1.0), base * 1.25, .35);
  vec3 osc = saturar(b, 1.22) * vec3(.74, .66, .66), pro = saturar(b, 1.25) * vec3(.52, .43, .45);
#else
  float luz = nl * mix(.5, 1.0, ao);
  float s1 = banda(luz, .60), s2 = banda(luz, .42);
  vec3 b = mix(base, base2, t.g); float lab = 0.0;
  vec3 osc = saturar(b, 1.1) * .60, pro = saturar(b, 1.1) * .34;
#endif
  vec3 plano = mix(mix(osc, pro, (1.0 - s2) * profundo), b, s1);
  vec3 suave = mix(pro, b * 1.06, smoothstep(.2, .85, luz));
  col = mix(b, mix(plano, suave, degradado), sombra) * det;
#ifdef TELA
  if (!gl_FrontFacing) { oColor = vec4(pro * .8, 1.0); oLinea = vec4(N * .5 + .5, id); return; }
#endif
  // Brillos pintados
  vec3 M = normalize(L + vec3(0.0, 0.0, 1.0));
  float sp = max(dot(N, M), 0.0);
#ifdef PIEL
  float bp = smoothstep(.955, .955 + borde * .35 + .028, sp) * s1;
  col = mix(col, saturar(b, .9) * 1.28 + .07, bp * brillo * .5 * (1.0 - lab));
  float bl = smoothstep(.90, .90 + borde * .4 + .02, dot(N, normalize(vec3(-.1, .18, 1.0))));
  col = mix(col, vec3(1.0, .93, .9), bl * lab * brillo * .5);
#endif
#ifdef TELA
  col *= 1.0 - marca * .1;
  float bs = smoothstep(.93, .93 + borde * .5 + .01, sp);
  float bs2 = smoothstep(.80, .80 + borde + .02, sp);
  col = mix(col, b * 1.22 + .03, bs2 * brillo * .55 * satinado);
  col = mix(col, saturar(b, .75) * 1.5 + .16, bs * brillo * .8 * satinado);
#endif
#endif
  float fr2 = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  col += contraluz * fr2 * (base * .6 + .12) * smoothstep(-.1, .6, N.x);
  col = mix(col, seleccion, .16 * step(.01, dot(seleccion, vec3(1.0))) * (.4 + fr2));
  col = mix(col, vec3(1.0, .42, .62), smoothstep(.1, .9, vZona) * .34);
  oColor = vec4(col, 1.0);
  oLinea = vec4(normalize(vN) * .5 + .5, id);
}`;

export const verticeFinal = /* glsl */ `
out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export const fragmentoFinal = /* glsl */ `
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform sampler2D tLinea; uniform sampler2D tProf;
uniform vec2 paso; uniform float cerca, lejos; const float linea = .4, lineaColor = .9;
float prof(vec2 u) { float z = texture(tProf, u).r * 2.0 - 1.0; return 2.0 * cerca * lejos / (lejos + cerca - z * (lejos - cerca)); }
void main() {
  vec4 c = texture(tColor, vUv); vec4 n0 = texture(tLinea, vUv); float d0 = prof(vUv);
  float e = 0.0; vec3 osc = c.rgb;
  for (int i = 0; i < 8; i++) {
    float g = float(i) * .7853982; vec2 u = vUv + vec2(cos(g), sin(g)) * paso;
    vec4 n = texture(tLinea, u); float d = prof(u);
    float z = step(.02, abs(n.a - n0.a));
    // Entre piel y rasgos (cejas, pestañas, ojos) no va línea
    if (max(n.a, n0.a) > .85 && min(n.a, n0.a) > .15) z = 0.0;
    float p = smoothstep(.018, .045, abs(d - d0));
    float k = smoothstep(.55, 1.1, length(n.rgb - n0.rgb) * 2.0) * .35 * step(.02, n0.a);
    if (max(n0.a, n.a) < .25 && min(n0.a, n.a) > .15) p *= .3;
    // El pelo ya trae hebras: solo silueta
    if (n0.a > .55 && n0.a < .65 && n.a > .55 && n.a < .65) { p *= .55; k = 0.0; }
    e += max(max(z, p), k); vec4 cv = texture(tColor, u);
    if (n.a > .02) osc = min(osc, cv.rgb);
  }
  e = smoothstep(.12, .5, e / 8.0) * linea;
  vec3 tinta = mix(vec3(.055, .035, .045), osc * .42, lineaColor);
  o = vec4(c.rgb * (1.0 - e) + tinta * e, c.a * (1.0 - e) + e);
}`;

/** Plataforma: piso claro con aro; desde abajo se vuelve transparente. */
export const fragmentoPiso = /* glsl */ `
precision highp float;
layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oLinea;
in vec3 vP; in vec3 vN; uniform float desdeAbajo, radio;
void main() {
  float r = length(vP.xz) / radio, a = atan(vP.z, vP.x);
  if (desdeAbajo > .5 && r < .93) discard;
  float sombra = smoothstep(.0, .42, length(vP.xz * vec2(1.0, 1.35)) );
  vec3 c = mix(vec3(.80, .74, .72), vec3(.97, .94, .92), sombra);
  c = mix(c, vec3(.86, .70, .42), smoothstep(.925, .93, r) * (1.0 - smoothstep(.965, .97, r)));
  c = mix(c, c * .93, step(.5, fract(a * 6.0 / 3.14159265)) * step(.97, r));
  if (vP.y < -.004) c = vec3(.78, .66, .62);
  oColor = vec4(c, 1.0); oLinea = vec4(normalize(vN) * .5 + .5, .12);
}`;
export const verticeUV = /* glsl */ `
out vec2 vD; in vec2 plano; void main() { vD = plano; gl_Position = vec4(uv.x * 2.0 - 1.0, uv.y * 2.0 - 1.0, 0.0, 1.0); }`;
export const fragmentoTatuaje = /* glsl */ `
precision highp float; in vec2 vD; out vec4 o; uniform sampler2D dibujo; uniform vec2 eje; uniform float tam; uniform vec3 color; uniform float opacidad;
void main() {
  vec2 p = vec2(vD.x * eje.x + vD.y * eje.y, -vD.x * eje.y + vD.y * eje.x) / tam + .5;
  if (min(p.x, p.y) < 0.0 || max(p.x, p.y) > 1.0) discard;
  float a = texture(dibujo, p).a * opacidad; o = vec4(color * a, a);
}`;
/** Rellena el borde de las islas UV para que las costuras no se vean. */
export const fragmentoDilatar = /* glsl */ `
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D t, mascara; uniform float paso;
void main() {
  o = texture(t, vUv); if (texture(mascara, vUv).r > .5) return; float mejor = 9.0;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 d = vec2(x, y); float l = length(d); if (l < mejor && texture(mascara, vUv + d * paso).r > .5) { mejor = l; o = texture(t, vUv + d * paso); } }
}`;
export const verticePlano = /* glsl */ `void main() { gl_Position = vec4(position.xy * 2.0 - 1.0, 0.0, 1.0); }`;
export const fragmentoBlanco = /* glsl */ `precision highp float; out vec4 o; void main() { o = vec4(1.0); }`;
