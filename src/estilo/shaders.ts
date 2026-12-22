/** Todos los materiales escriben color y, aparte, normal + zona para dibujar la línea. */
export const vertice = /* glsl */ `
out vec2 vUv; out vec3 vN; out vec3 vV; out vec4 vC; out vec3 vP;
in vec4 color;
void main() {
  vUv = uv; vC = color; vP = position;
  vN = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vV = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

export const fragmento = /* glsl */ `
precision highp float;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oLinea;
in vec2 vUv; in vec3 vN; in vec3 vV; in vec4 vC; in vec3 vP;
uniform sampler2D mapa;
uniform vec3 base; uniform vec3 labios; uniform vec3 parpado;
uniform float zona;
uniform float borde, profundo, degradado, sombra, textura, brillo, contraluz;

float banda(float x, float c) { return smoothstep(c - borde, c + borde, x); }
vec3 saturar(vec3 c, float s) { float l = dot(c, vec3(.3, .59, .11)); return max(mix(vec3(l), c, s), 0.0); }

void main() {
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(vV);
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
  if (t.a < .5) discard;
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
  float luz = nl * mix(.62, 1.0, ao);
  float s1 = banda(luz, .56), s2 = banda(luz, .36);
  vec3 b = base;
  b = mix(b, b * vec3(1.12, .72, .68), vC.b * .3);
  b = mix(b, parpado, clamp(vC.g * 1.1, 0.0, 1.0) * .7);
  float lab = smoothstep(.62, .74, vC.r);
  b = mix(b, labios, lab);
  vec3 osc = saturar(b, 1.22) * vec3(.74, .66, .66), pro = saturar(b, 1.25) * vec3(.52, .43, .45);
#else
  float luz = nl * mix(.5, 1.0, ao);
  float s1 = banda(luz, .60), s2 = banda(luz, .42);
  vec3 b = mix(base, vec3(.86, .68, .36), t.g); float lab = 0.0;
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
  float bs = smoothstep(.93, .93 + borde * .5 + .01, sp);
  float bs2 = smoothstep(.80, .80 + borde + .02, sp);
  col = mix(col, b * 1.22 + .03, bs2 * brillo * .55);
  col = mix(col, saturar(b, .75) * 1.5 + .16, bs * brillo * .8);
#endif
#endif
  float fr2 = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  col += contraluz * fr2 * (base * .6 + .12) * smoothstep(-.1, .6, N.x);
  oColor = vec4(col, 1.0);
  oLinea = vec4(normalize(vN) * .5 + .5, id);
}`;

export const verticeFinal = /* glsl */ `
out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export const fragmentoFinal = /* glsl */ `
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform sampler2D tLinea; uniform sampler2D tProf;
uniform vec2 paso; uniform float linea, lineaColor, cerca, lejos;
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
