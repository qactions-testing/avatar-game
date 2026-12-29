/** Todos los materiales escriben color y, aparte, normal + zona para dibujar la línea. */
export const vertice = /* glsl */ `
out vec2 vUv; out vec3 vN; out vec3 vV; out vec4 vC; out vec3 vP; out vec3 vK; out float vZona;
in vec4 color; in vec3 canon; in float zonaV;
uniform float capa;
in vec4 hueso, huesoPeso; in vec3 ajuste; uniform sampler2D huesos; uniform float posa; // pose: cuatro huesos por punto
#ifdef JOYA
in vec4 brillo, hilo; out vec4 vJ, vH; // satinado, dureza, terciopelo, metal · trama, lugar en el paño, contraste
#endif
#ifdef TELA
in vec4 tela; in vec4 costura; out vec4 vT; out vec4 vCos;
#ifdef LOGOS
in vec4 calco0, calco1, calcoSi; out vec4 vL0, vL1, vLs;
#endif
#endif
void main() {
#ifdef JOYA
  vJ = brillo; vH = hilo;
#endif
#ifdef TELA
  vT = tela; vCos = costura;
#ifdef LOGOS
  vL0 = calco0; vL1 = calco1; vLs = calcoSi;
#endif
#endif
  vUv = uv; vC = color; vP = position; vK = canon; vZona = zonaV;
  vec3 p = position, n = normal;
  if (posa > 0.0) {
    ivec4 h = ivec4(hueso + .5); vec4 a = vec4(0.0), b = a, c = a; for (int k = 0; k < 4; k++) { float w = huesoPeso[k]; if (w <= 0.0) continue; a += w * texelFetch(huesos, ivec2(0, h[k]), 0); b += w * texelFetch(huesos, ivec2(1, h[k]), 0); c += w * texelFetch(huesos, ivec2(2, h[k]), 0); }
    vec4 q = vec4(position + ajuste * posa, 1.0); p = vec3(dot(a, q), dot(b, q), dot(c, q)); n = vec3(dot(a.xyz, normal), dot(b.xyz, normal), dot(c.xyz, normal));
  }
  vN = normalize(normalMatrix * n);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vV = -mv.xyz;
  gl_Position = projectionMatrix * mv;
  // Las capas de afuera ganan los empates de profundidad
#ifdef JOYA
  float orden = canon.x;
#else
  float orden = capa;
#endif
  vec4 m2 = projectionMatrix * (mv + vec4(0.0, 0.0, orden * .0026, 0.0)); gl_Position.z = m2.z / m2.w * gl_Position.w;
}`;

export const fragmento = /* glsl */ `
precision highp float;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oLinea;
in vec2 vUv; in vec3 vN; in vec3 vV; in vec4 vC; in vec3 vP; in vec3 vK; in float vZona;
uniform sampler2D mapa, tinta, relieve; uniform float hayRelieve, fuerza, difuso; uniform vec3 base2, seleccion; uniform vec4 interior; 
uniform vec3 pelos[8]; uniform float linea[10], cobertura[8]; uniform sampler2D cuero; uniform vec4 corona; // corona: raya, degradé, brillo del pelo
uniform vec3 base; uniform vec3 labios; uniform vec3 parpado;
uniform float zona, satinado; uniform mat4 giroCuerpo;
// Variante C "Editorial", elegida en la Fase 2
const float borde = .2, profundo = .9, degradado = .6, sombra = .9, brillo = .8, contraluz = .5;
uniform float textura;
#ifdef RECORTE
uniform float umbral;
#endif
#ifdef TELA
in vec4 vT; in vec4 vCos; // lugar en el paño (cuerpo, manga) · orilla, sisa, detalle, ribete
uniform vec3 pColor[3], pTinta[9]; uniform vec4 pTrama[3], pBrillo[3], pMat[3], pLugar[3]; // trama, repeticiones por metro, contraste, transparencia · satinado, dureza, terciopelo, metal · giro y escala · corrimiento, modo
uniform sampler2D est0, est1, est2; uniform float roto; uniform vec4 acabado; uniform vec4 corteP; uniform vec2 alturas; // desgaste, arrugas, holgura, sin uso · ribete, hay mangas, hay detalle, pespunte · abajo y arriba para el degradé
#endif
#ifdef PIEL
// Cejas trazadas sobre la piel: x altura, y grosor, z arco, w inclinación · x largo, y separación, z densidad, w remate
uniform vec4 cejaA[2], cejaB[2]; uniform vec3 colorCeja; uniform vec4 cara; // rubor, altura del rubor, brillo, cejas borradas
// Maquillaje: lámina de color y de acabado (brillo, metal, glitter) · labial: fuerza, difuminado, desde el centro, por fuera · delineador: fuerza, ancho
uniform sampler2D maq, maqA; uniform float hayMaq; uniform vec4 labial; uniform vec3 labialC, labialF, delinC; uniform vec2 delin;
#endif
#ifdef PIEL
// Cuero cabelludo, con la misma cuenta que siembra los mechones en pelo.ts
const float LA[10] = float[10](0.0, 14.0, 28.0, 46.0, 62.0, 82.0, 98.0, 112.0, 140.0, 180.0);
float sobreLinea(vec3 k) { float a = degrees(abs(atan(k.x, k.z - .0389))), h = linea[9]; for (int i = 1; i < 10; i++) if (a <= LA[i]) { h = mix(linea[i - 1], linea[i], smoothstep(0.0, 1.0, (a - LA[i - 1]) / (LA[i] - LA[i - 1])) * .3 + .7 * (a - LA[i - 1]) / (LA[i] - LA[i - 1])); break; } return k.y - 1.65925 - h; }
int sectorDe(vec3 k, float sb) { float a = degrees(abs(atan(k.x, k.z - .0389))); if (k.z > .0809 && k.y > 1.7193 && abs(k.x) < .052) return k.x > .017 ? 0 : k.x < -.017 ? 2 : 1; if (a > 72.0 && sb < .032) return 7; if (k.y > 1.7543) return 5; return a > 118.0 ? 6 : k.x >= 0.0 ? 3 : 4; }
#endif
#ifdef OJO
uniform vec3 irisC[2], irisB[2], irisS[2], esclera[2]; uniform vec4 irisA[2], irisD[2]; // pupila, iris, brillo, velo · sector: ancho, giro
#endif
float azar1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
#if defined(PIEL) || defined(UNA)
float azar(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); }
/** Lentejuelas de medio milímetro que se prenden y apagan al girar. De lejos quedan como un brillo parejo. */
float destello(vec2 mm, vec3 n, vec3 v) { vec2 q = mm * 2.3, c = floor(q), f = fract(q) - .5; float h = azar(c), k = azar(c + 19.7), lejos = clamp(length(fwidth(q)) * .9 - .35, 0.0, 1.0); float t = pow(.5 + .5 * sin(h * 60.0 + dot(n + v, vec3(23.0, 17.0, 9.0) * (k + .4))), 5.0); return mix(t * (1.0 - smoothstep(.22, .46, length(f + vec2(h, k) * .3 - .15))) * step(.25, k) * 1.5, .16, lejos); }
#endif
float ruido(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(azar1(i), azar1(i + vec2(1, 0)), f.x), mix(azar1(i + vec2(0, 1)), azar1(i + vec2(1, 1)), f.x), f.y); }
float alto(vec2 u) { return textureLod(relieve, u, difuso).r; }
vec2 cilindro(vec3 k) { return vec2(atan(k.x, k.z - .01) / 6.2831853 + .5, (k.y - .7) / .85); }

#ifdef TELA
#ifdef LOGOS
in vec4 vL0, vL1, vLs; // metros desde el centro de cada logo · dónde sirve
uniform sampler2D logo0, logo1, logo2, logo3; uniform vec4 lgMat[4], lgDato[4]; uniform vec3 lgTinta[4], lgFondo[4]; // giro y tamaño · acabado (0 nada), repite, usa tinta, paso del hilo
vec3 lgCol = vec3(0.0); vec4 lgBri = vec4(0.0); float lgTapa = 0.0, lgTono = 1.0, lgCosido = 0.0; // color ya multiplicado · brillo, dureza, sin uso, metal · cuánto tapa la tela
void sello(sampler2D tx, int i, vec2 d, float sirve, vec2 pano, vec3 V, inout vec3 N) {
  vec4 M = lgMat[i], F = lgDato[i]; if (F.x < .5) return; bool rep = F.y > .5; if (rep) d = pano;
  vec2 q = vec2(M.x * d.x + M.y * d.y, -M.y * d.x + M.x * d.y), g = q * M.zw, gx = dFdx(g), gy = dFdy(g), u = g; vec3 px = dFdx(-V), py = dFdy(-V); float hx = dot(abs(dFdx(q)) + abs(dFdy(q)), vec2(1.0)) * F.w;
  if (rep && F.y < 1.5) { u *= .8; gx *= .8; gy *= .8; u.x += .5 * step(.5, fract(u.y * .5 + .25)); u = fract(u + .5) - .5; } else if (!rep && (sirve < .999 || abs(u.x) > .5 || abs(u.y) > .5)) return;
  u += .5; vec4 c = textureGrad(tx, u, gx, gy); if (F.z > .5) c.rgb = lgTinta[i] * c.a; int k = int(F.x + .5);
  float m = 1.0 / 512.0, suav = k == 3 ? 4.0 : 3.0; vec2 e = vec2(m * exp2(suav), 0.0);
  // Relieve: el borde del dibujo, suavizado, inclina la luz
  vec2 dh = vec2(textureLod(tx, u + e.xy, suav).a - textureLod(tx, u - e.xy, suav).a, textureLod(tx, u + e.yx, suav).a - textureLod(tx, u - e.yx, suav).a);
  float a = c.a, base = a; vec3 col = c.rgb; vec4 B = vec4(.08, 0.0, 0.0, 0.0); float tono = 1.0, alto = 0.0, tapa = .55;
  if (k == 2) { // Bordado: puntadas al sesgo, con brillo de hilo
    float s = (q.x * .8 + q.y) * F.w, l = 1.0 - smoothstep(.3, .9, hx); tono = 1.0 + (abs(fract(s) - .5) * 1.5 - .42) * l * .55; float r = fract(q.x * F.w * .11 + floor(s) * .37); tono *= 1.0 - smoothstep(.06, .0, r) * l * .18; B = vec4(.42, .1, 0.0, 0.0); alto = .55; tapa = 1.0;
  } else if (k == 3) { // Parche: base que sigue el contorno, con orla cosida
    float b = textureLod(tx, u, 4.6).a, w = .012 + (length(gx) + length(gy)) * 1.2; base = smoothstep(.055 - w, .055 + w, b); float orla = base * (1.0 - smoothstep(.17, .17 + w * 1.5, b)); vec3 f = mix(lgFondo[i], lgFondo[i] * .62, orla);
    float s = (q.x - q.y) * F.w * .55, l = 1.0 - smoothstep(.3, .9, hx * .55); tono = 1.0 + orla * (abs(fract(s) - .5) - .25) * l * .9; col = c.rgb + f * (base - a * base); a = base; dh = vec2(textureLod(tx, u + e.xy, 4.6).a - textureLod(tx, u - e.xy, 4.6).a, textureLod(tx, u + e.yx, 4.6).a - textureLod(tx, u - e.yx, 4.6).a) * (1.0 - smoothstep(.1, .3, b)) * 5.0; B = vec4(.15, .1, 0.0, 0.0); alto = .8; tapa = 1.0; lgCosido = max(lgCosido, base);
  } else if (k == 4) { a = 0.0; col = vec3(0.0); alto = 1.15; tono = mix(1.0, .93, base); } // Relieve: misma tela, apretada
  else if (k == 5) { B = vec4(1.0, .9, 0.0, 1.0); alto = 1.0; tapa = 1.0; }
  if (alto > 0.0 && dot(dh, dh) > 1e-6) { // Marco tangente a partir de las derivadas (Mikkelsen)
    vec3 r1 = cross(py, N), r2 = cross(N, px), T = r1 * gx.x + r2 * gy.x, U = r1 * gx.y + r2 * gy.y; float n = inversesqrt(max(dot(T, T), dot(U, U)) + 1e-20);
    float lejos = 1.0 - smoothstep(.012, .05, max(length(gx), length(gy))); N = normalize(N - (T * dh.x + U * dh.y) * n * alto * 1.5 * lejos);
  }
  lgCol = lgCol * (1.0 - a) + col * tono; lgBri = mix(lgBri, B, a); lgTapa = max(lgTapa * (1.0 - a), 0.0) + a; if (k == 4) lgTono *= tono; lgCosido = max(lgCosido, a * tapa);
}
#endif
#endif
#ifdef JOYA
in vec4 vJ, vH;
#endif
#if defined(TELA) || defined(JOYA)
/** Dibujo del hilo: tono relativo a 1. h es el hueco: 1 donde no hay tela. q en repeticiones. */
float trama(int k, vec2 q, float con, vec3 V, vec3 N, out float h) {
  h = 0.0; vec2 w = fwidth(q); float lej = 1.0 - smoothstep(.22, .55, max(w.x, w.y)), t = 0.0; vec2 f = fract(q), c = f - .5;
  if (k == 1) { vec2 g = fract(q + vec2(.5 * step(.5, fract(q.y * .5)), 0.0)) - .5; t = .5 - smoothstep(.12, .34, max(abs(g.x), abs(g.y))); }
  else if (k == 2) t = (ruido(q * vec2(.12, 1.6)) + ruido(q * vec2(1.6, .12)) - 1.0) * 1.1;
  else if (k == 3) { t = abs(fract(q.x + q.y) - .5) * 2.0 - .5; t += (ruido(q * vec2(.9, .10)) - .5) * .9; }
  else if (k == 4) { t = (ruido(q * vec2(1.1, .9)) + ruido(q * 2.3 + 7.0) * .6 - .8) * 1.6; }
  else if (k == 5) { float v = fract(q.y + abs(c.x) * 1.1); t = .55 - smoothstep(.0, .30, abs(v - .5) - .06) * .9 - smoothstep(.38, .5, abs(c.x)) * .7; }
  else if (k == 6) t = cos(q.x * 6.2832) * .6 - .1;
  else if (k == 7) { vec2 g = abs(fract(vec2(q.x + q.y, q.x - q.y)) - .5); float d = min(.5 - g.x, .5 - g.y); h = mix(.72, smoothstep(.07, .13, d), lej); return 1.0; }
  else if (k == 8) { vec2 g = fract(q + vec2(.5 * step(.5, fract(q.y * .5)), 0.0)) - .5; float r = length(g), a = atan(g.y, g.x), pet = .30 + .10 * cos(a * 6.0), flor = 1.0 - smoothstep(-.02, .02, r - pet) , ner = smoothstep(.035, .015, abs(r - pet * .62)) + smoothstep(.05, .02, r - .03);
    vec2 m = abs(fract(q * 7.0 + .5) - .5); float red = smoothstep(.09, .05, min(.5 - m.x, .5 - m.y)); float fes = smoothstep(.035, .015, abs(r - pet)); h = 1.0 - max(max(flor * .86, red * .75), fes); h = mix(.42, h, lej); t = ner * .5 - .1; }
  else if (k == 9) { float a = ruido(q), b = ruido(q * 1.9 + 3.0); t = (1.0 - smoothstep(.0, .16, abs(a - b))) * -.8 + (a - .5) * .5; }
  else if (k == 10) { float o = .5 * step(.5, fract(q.y * .5)); vec2 g = vec2(fract(q.x + o), f.y) - .5, id = floor(vec2(q.x + o, q.y)); float z = azar1(id * .071 + .3), e = 1.0 - smoothstep(.42, .5, length(g)); vec2 gi = floor(V.xy * 7.0 + N.xy * 9.0 + z * 5.0); t = (e - .5) * .5 + (azar1(id * .031 + gi * .17) - .35) * 1.6 * e; }
  else if (k == 11) { vec2 g = fract(q + vec2(.5 * step(.5, fract(q.y * .5)), 0.0)) - .5; float r = length(g), a = atan(g.y, g.x), s = 6.2832 / 6.0, b = mod(a + s * .5, s) - s * .5; vec2 p = vec2(cos(b), sin(b)) * r - vec2(.17, 0.0); float d = length(p * vec2(.75, 1.25)), e = min(d - .042, r - .032); /* ojales bordados en flor */ h = (1.0 - smoothstep(-.01, .015, e)) * .9; t = smoothstep(.04, .015, abs(e - .022)) * .9 - .1; h = mix(.03, h, lej); }
  else t = (sin(q.x * 6.2832) * sin(q.y * 6.2832)) * .5;
  return 1.0 + t * con * mix(k == 10 ? .35 : 0.0, 1.0, lej);
}
#endif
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
    vec3 g = (T * gx + vec3(0, gy, 0)) * fuerza * .0075;
    N = normalize(N - mat3(viewMatrix) * mat3(giroCuerpo) * g * step(vK.x, 5.0)); marca = min(1.0, length(g) * 1.3) * step(vK.x, 5.0);
  }
#endif
#ifdef TELA
  // Qué parte de la prenda es: cuerpo, manga o detalle
  bool enManga = vCos.y > 0.0; float ori = vCos.x;
#ifdef PROPIA
  float det2 = 0.0;
#elif defined(TALLER)
  float det2 = vCos.z; bool filo = vCos.w > .5;
#else
  float det2 = texture(mapa, vUv).g;
#endif
#ifndef TALLER
  const bool filo = true;
#endif
  int pa = (corteP.z > .5 && (det2 > .5 || (filo && ori < corteP.x))) ? 2 : enManga && corteP.y > .5 ? 1 : 0; 
#ifdef ZAPATO
  vec2 pano = vT.xy;
#else
  vec2 pano = enManga ? vT.zw : vT.xy;
#endif
  // Pliegues: verticales donde la tela cuelga, cruzados donde ajusta
  { float hol = clamp(acabado.z, 0.0, 1.0); vec2 a = pano * mix(vec2(9.0, 30.0), vec2(26.0, 5.0), hol), b = pano.yx * vec2(17.0, 12.0) + 4.0; const float e = .35;
    vec2 g = vec2(ruido(a + vec2(e, 0)) - ruido(a - vec2(e, 0)), ruido(a + vec2(0, e)) - ruido(a - vec2(0, e))) + .5 * vec2(ruido(b + vec2(0, e)) - ruido(b - vec2(0, e)), ruido(b + vec2(e, 0)) - ruido(b - vec2(e, 0)));
    N = normalize(N + vec3(g.x, g.y, 0.0) * acabado.y * 1.15); }
#ifdef LOGOS
  if (gl_FrontFacing) { sello(logo0, 0, vL0.xy, vLs.x, pano, vV, N); sello(logo1, 1, vL0.zw, vLs.y, pano, vV, N); sello(logo2, 2, vL1.xy, vLs.z, pano, vV, N); sello(logo3, 3, vL1.zw, vLs.w, pano, vV, N); }
#endif
#endif
  // Luz de estudio fija a la cámara: el dibujo se lee igual desde cualquier ángulo
  vec3 L = normalize(vec3(-.42, .55, .72));
  vec4 t = texture(mapa, vUv);
  vec3 col; float id = zona;
#ifdef JOYA
  if (vK.y < .5) id = .87; // las chicas no llevan línea: la taparía
#endif

#ifdef OJO
  // La textura trae los dos ojos desplegados en planta: alcanza con el centro de cada uno
  if (vUv.x > .86 && vUv.y > .86) discard;
  vec2 q = vUv - vec2(.293, .703), q2 = vUv - vec2(.707, .297); if (dot(q2, q2) < dot(q, q)) q = q2;
  int o = vK.x >= 0.0 ? 0 : 1; vec4 A = irisA[o], D = irisD[o];
  float R = .1115 * (1.12 + A.y * .16), rr = length(q) / R, an = atan(q.y, q.x), aa = fwidth(rr) * 1.2;
  // Fibras: rayos finos y gruesos que se abren desde la pupila
  float v = an * 6.3662, fib = ruido(vec2(v * 1.5, rr * 1.6)) * .6 + ruido(vec2(v * 4.0 + 9.0, rr * 3.0)) * .4;
  vec3 cc = irisC[o], cb = irisB[o];
  float sec = 1.0 - smoothstep(D.x * 3.1416 - .12, D.x * 3.1416 + .02, abs(mod(an - D.y * 6.2832 + 3.1416, 6.2832) - 3.1416) + (fib - .5) * .35);
  sec *= step(.01, D.x); cc = mix(cc, irisS[o], sec); cb = mix(cb, irisS[o] * .55, sec);
  float claro = smoothstep(.30, .52, rr + (fib - .5) * .30) * (1.0 - smoothstep(.62, .92, rr + (fib - .5) * .40));
  vec3 iris = mix(cb * .72, cc * 1.12, claro); iris *= .80 + fib * .42;
  iris *= mix(1.0, .42, smoothstep(.80, 1.0, rr)); iris *= mix(.62, 1.10, smoothstep(-.8, .8, q.y / R));
  float pu = .36 * (1.0 + A.x * .42), pup = 1.0 - smoothstep(pu - aa, pu + aa, rr + (fib - .5) * .04), velo = A.w;
  // Ojo ciego: velo lechoso con nubes; la pupila casi desaparece y queda un aro azulado
  float nube = ruido(q * 60.0) * .5 + ruido(q * 140.0) * .3; vec3 leche = mix(vec3(.66, .73, .80), vec3(.90, .92, .93), nube + .25 - rr * .30);
  leche = mix(leche, mix(cb, vec3(.42, .50, .62), .6), smoothstep(.78, 1.0, rr) * .75);
  iris = mix(iris, vec3(.025, .018, .02), pup * (1.0 - smoothstep(0.0, .9, velo) * .90)); iris = mix(iris, leche, velo * .88);
  vec3 bl = esclera[o] * (.99 - .10 * smoothstep(1.2, 2.4, rr)); bl = mix(bl, bl * vec3(.95, .80, .78), smoothstep(1.7, 2.6, rr) * .6);
  col = mix(iris, bl, smoothstep(1.0 - aa * 1.5, 1.0 + aa * 1.5, rr)); col = mix(col, cb * .30, (smoothstep(.90, 1.0, rr) - smoothstep(1.0, 1.10, rr)) * .55 * (1.0 - velo * .6));
  // Sombra del párpado y reflejos: van sobre el iris y acompañan apenas al giro
  vec2 g = q / R; col *= mix(1.0, .58, smoothstep(-.30, -1.05, g.y + g.x * g.x * .05)) * mix(1.0, .84, smoothstep(1.3, 2.4, abs(g.x)));
  vec3 vo = transpose(mat3(viewMatrix) * mat3(giroCuerpo)) * V; vec2 d = g - vec2(-.30 + vo.x * .5, -.36 - vo.y * .4), d2 = g - vec2(.34 + vo.x * .5, .40 - vo.y * .4); float tb = .20 + A.z * .12;
  col = mix(col, vec3(1.0), (1.0 - smoothstep(tb - aa * 2.0, tb + aa * 2.0, length(d * vec2(1.0, .86)))) * min(1.0, A.z * 2.0) * mix(1.0, .75, velo));
  col = mix(col, vec3(1.0), (1.0 - smoothstep(.02, .20, length(d2 * vec2(.8, 1.2)))) * .55 * A.z * mix(1.0, .4, velo));
  oColor = vec4(min(col, 1.0), 1.0); oLinea = vec4(N * .5 + .5, id); return;
#endif
#ifdef RECORTE
  float a = t.a;
  if (a < umbral) discard;
  oColor = vec4(base * mix(1.0, t.r * 2.0, .4), 1.0); oLinea = vec4(N * .5 + .5, id); return;
#endif

  float ao = vC.a, det = mix(1.0, t.r * 2.0, textura);
#ifdef PELO
  if (t.a < .45) discard;
  vec3 base = vC.rgb;
  float hebra = t.r * 2.0;
  float luz = (dot(N, L) * .5 + .5) * mix(.55, 1.0, ao) + (hebra - 1.0) * .28;
  float s1 = banda(luz, .52), s2 = banda(luz, .30);
  vec3 osc = saturar(base, 1.15) * .42, med = base, cla = saturar(base, .95) * 1.55 + .05;
  col = mix(mix(osc, osc * .62, (1.0 - s2) * profundo), med, s1);
  // Brillo en franja que sigue la cabeza, cortado por las hebras
  float fr = N.y * .9 + (hebra - 1.0) * .55;
  float br = smoothstep(.26, .26 + borde + .05, fr) * (1.0 - smoothstep(.52, .52 + borde + .08, fr));
  col = mix(col, cla, br * brillo * corona.z * 1.5 * s1);
  col = mix(col, base * hebra, degradado * .6);
#else
  float nl = dot(N, L) * .5 + .5;
#ifdef PIEL
  float tapa = 0.0; vec3 colorTapa = vec3(0.0);
  if (vK.y > 1.53 && vK.z < 1.5 && !(abs(vK.x) > .078 && vK.y < 1.673 && vK.z > .004 && vK.z < .069)) {
    float sb = sobreLinea(vK); int s = sectorDe(vK, sb); float cob = cobertura[s], pelito = ruido(vec2(atan(vK.x, vK.z - .0389) * 150.0 + sb * 210.0, sb * 260.0)) * .5 + .5 * ruido(vec2(atan(vK.x, vK.z - .0389) * 90.0 - sb * 60.0, sb * 300.0 + 7.0));
    if (s > 2 && s != 5) cob *= mix(1.0, smoothstep(.002, .072, sb), corona.y);
    if (corona.w > 0.0) cob = min(cob, mix(.96, .58, smoothstep(corona.w - .001, corona.w + .002, abs(vK.x))));
    vec3 kc = vK - vec3(0.0, 1.70425, .0389); cob = min(cob, texture(cuero, vec2(atan(kc.x, kc.z) / 6.2831853 + .5, acos(clamp(kc.y / length(kc), -1.0, 1.0)) / 3.1415927)).r); // rapado a mano
    tapa = smoothstep(-.35, .9, sb / .008 + (pelito - .5) * 1.7) * cob; tapa *= mix(.8 + .4 * pelito, 1.0, smoothstep(.6, .95, cob)); tapa = min(tapa, .97); colorTapa = pelos[s];
    tapa *= 1.0 - .75 * (1.0 - smoothstep(.0008, .0018, abs(vK.x - corona.x + (pelito - .5) * .0012))) * step(.03, vK.z);
  }
  float luz = mix(nl * mix(.62, 1.0, ao), .57 + .1 * nl, smoothstep(.0, .5, tapa)); det = mix(det, 1.0, tapa);
  float s1 = banda(luz, .56), s2 = banda(luz, .36);
  vec3 b = base;
  vec4 tt = texture(tinta, vUv); vec2 k2 = vec2(abs(vK.x), vK.y); int o = vK.x >= 0.0 ? 0 : 1;
  b = b * (1.0 - tt.a) + tt.rgb;
  // Segunda piel: malla lisa de dos piezas, sin detalle anatómico
  det = min(det, 1.12); float bz = smoothstep(1.6, 1.4, vK.z);
  float sup = smoothstep(interior.x, interior.x + .002, vK.y) * smoothstep(interior.y + .002, interior.y, vK.y + abs(vK.x) * -.12 );
  float inf = smoothstep(interior.z + abs(vK.x) * .55, interior.z + abs(vK.x) * .55 + .002, vK.y) * smoothstep(interior.w + .002, interior.w, vK.y);
  float seg = bz * max(sup, inf); b = mix(b, mix(base, vec3(.93, .86, .82), .5), seg);
  b = mix(b, colorTapa * .92, tapa);
  // Rubor: mancha en diagonal sobre el pómulo
  if (vK.z > .05 && vK.z < 1.0) { vec2 c = k2 - vec2(.046, 1.632 + cara.y * .010); c = vec2(c.x * .90 + c.y * .44, -c.x * .44 + c.y * .90); b = mix(b, b * vec3(1.10, .68, .66) + vec3(.03, 0, .005), (.24 + cara.x * .30) * exp(-dot(c * vec2(48.0, 78.0), c * vec2(48.0, 78.0)))); }
  b = mix(b, parpado, clamp(vC.g * 1.1, 0.0, 1.0) * .42);
  vec3 Fin = vec3(0.0); vec2 mm = vK.xy * 1000.0; bool enCara = vK.z > .008 && vK.z < 1.0;
  if (hayMaq > .5 && enCara) { vec2 q = (mm - vec2(-80.0, 1540.0)) / vec2(160.0, 210.0); if (min(q.x, q.y) > 0.0 && max(q.x, q.y) < 1.0) { float g = smoothstep(.008, .03, vK.z) * (1.0 - (1.0 - smoothstep(.075, .095, vK.z)) * smoothstep(1572.0, 1562.0, mm.y)); vec4 m = texture(maq, q) * g; b = b * (1.0 - m.a) + m.rgb; Fin = texture(maqA, q).rgb * g; } }
  float lab = smoothstep(.62, .74, vC.r);
  b = mix(b, labios, lab);
  if (enCara && vC.r > .1 && labial.x + delin.x > 0.0) {
    // Desde el centro: se esfuma hacia el borde de la boca
    float ell = length(vec2(mm.x / 25.0, (mm.y - 1597.0) / (mm.y > 1597.0 ? 11.5 : 14.0))), bo = mix(.62, .34, labial.w), ma = smoothstep(bo - labial.y * .10, bo + .12 + labial.y * .20, vC.r) * mix(1.0, 1.0 - smoothstep(.15 + labial.y * .1, .75 + labial.y * .35, ell), labial.z);
    float ex = mix(.60, .34, max(labial.w, delin.y * .5)), li = smoothstep(ex, ex + .10, vC.r) * mix(1.0 - smoothstep(.80 + delin.y * .06, .95 + delin.y * .10, vC.r), 1.0 - smoothstep(.62, 1.12, ell) * .0 - smoothstep(1.0, .35, ell), step(.9, delin.y)) * delin.x;
    float cu = ma * labial.x; b = mix(b, labialC, cu); b = mix(b, delinC, clamp(li, 0.0, 1.0)); Fin = mix(Fin, labialF, cu); lab = max(lab, max(cu, li));
  }
  // Cejas
  if (k2.x < .075 && k2.y > 1.655 && k2.y < 1.72 && vK.z > .06 && vK.z < 1.0) {
    vec4 A = cejaA[o], B = cejaB[o]; float x0 = .0112 + B.y * .0045, x1 = .0545 + B.x * .008, u = (k2.x - x0) / (x1 - x0);
    float eje = 1.6775 + A.x * .006 + (A.w - .32) * .0065 * (u - .45) + .0060 * (1.0 + A.z * .9) * (smoothstep(0.0, .66, u) - .78 * smoothstep(.62, 1.10, u));
    float g = .0031 * (1.0 + A.y * .62) * (.62 + .38 * smoothstep(0.0, .22, u)) * mix(1.0, .16 + .24 * (B.w + 1.0), smoothstep(.50, 1.0, u));
    float d = (k2.y - eje) / g, sesgo = mix(.8, .25, smoothstep(0.0, .5, u));
    // Pelitos inclinados: rompen el borde y dejan ver la piel si la ceja es rala
    float pelo = ruido(vec2((u * 58.0 - d * sesgo * 3.0), d * .55 + 3.0)), fino = ruido(vec2(u * 100.0 - d * sesgo * 4.0, d * .8));
    float w = max(fwidth(d), .10), cubre = 1.0 - smoothstep(1.0 - w, 1.0 + w, abs(d) + (pelo - .5) * .42 + (fino - .5) * .25);
    cubre *= smoothstep(-.03, .10 + .10 * pelo, u) * (1.0 - smoothstep(.95, 1.03, u)); float ralo = clamp(.5 - B.z * .5, 0.0, 1.0);
    cubre *= mix(1.0, smoothstep(.25, .72, pelo * .6 + fino * .5), .10 + ralo * .80) * mix(.90, .62, ralo) * mix(.70, 1.0, smoothstep(0.0, .3, u));
    b = mix(b, colorCeja, cubre * (1.0 - cara.w)); Fin *= 1.0 - cubre;
  }
  vec3 osc = saturar(b, 1.22) * vec3(.74, .66, .66), pro = saturar(b, 1.25) * vec3(.52, .43, .45);
#else
  float luz = nl * mix(.5, 1.0, ao);
  float s1 = banda(luz, .60), s2 = banda(luz, .42);
#ifdef JOYA
  float lab = 0.0, hueco = 0.0; vec4 Bri = vJ; vec3 b = vC.rgb; float hilo = trama(int(vH.x + .5), vH.yz, vH.w, V, N, hueco), alfa = vC.a;
#ifdef CALADA
  if (alfa > .992) discard; alfa = (alfa > .98 ? 1.0 : 1.0 - pow(1.0 - alfa, .55 / max(abs(dot(N, V)), .12) + .45)) * (1.0 - hueco * .94); if (alfa < .02) discard;
#else
  if (alfa <= .992) discard;
#endif
#elif defined(UNA)
  vec3 b = t.rgb; float lab = 0.0;
#elif !defined(TELA)
  vec3 b = base; float lab = 0.0;
#else
  float lab = 0.0, hueco = 0.0, alfa = 1.0; vec4 Bri = pBrillo[pa]; vec3 b = pColor[pa];
#ifdef PROPIA
  // Dibujo propio del modelo: el color elegido lo tiñe, y blanco lo deja como vino
  if (t.a < .4) discard; b *= t.rgb;
#else
  if (pa == 0 && corteP.z < .5) b = mix(b, base2, det2);
#endif
  if (pLugar[pa].z > 1.5) b = mix(pTinta[pa * 3], b, smoothstep(0.0, 1.0, ((vK.y < 5.0 ? vK.y : 0.0) - alturas.x) / (alturas.y - alturas.x) * pMat[pa].z + pLugar[pa].y * 2.0));
  else if (pLugar[pa].z > .5) { vec2 q = mat2(pMat[pa].x, pMat[pa].y, -pMat[pa].y, pMat[pa].x) * pano * pMat[pa].z + pLugar[pa].xy; vec3 m = pa == 0 ? texture(est0, q).rgb : pa == 1 ? texture(est1, q).rgb : texture(est2, q).rgb; float s = m.r + m.g + m.b; if (s > 1.0) { m /= s; s = 1.0; } b = b * (1.0 - s) + mat3(pTinta[pa * 3], pTinta[pa * 3 + 1], pTinta[pa * 3 + 2]) * m; }
#ifdef ZAPATO
  float hilo = trama(int(pTrama[pa].x + .5), pano * pTrama[pa].y, pTrama[pa].z * (pTrama[pa].x > 8.5 && pTrama[pa].x < 9.5 ? .3 : 1.0), V, N, hueco);
#else
  float hilo = trama(int(pTrama[pa].x + .5), pano * pTrama[pa].y, pTrama[pa].z, V, N, hueco);
#endif
#ifdef TALLER
  b *= 1.0 - .30 * (1.0 - smoothstep(.0008, .0045, ori)) - .07 * step(.2, det2) * step(det2, .35) - .42 * step(.35, det2) * step(det2, .45); // canto y piezas del mismo tono
#endif
  // Uso: aclarado en orillas, muslos y codos
  if (acabado.x > 0.0) { float u = ruido(pano * 22.0) * .55 + ruido(pano * 70.0) * .3 + ruido(pano * 5.0) * .5, z = smoothstep(.62, 1.15, u + (1.0 - smoothstep(.0, .035, ori)) * .55 + max(0.0, N.z) * .12); b = mix(b, b * .55 + vec3(.42, .41, .39), z * acabado.x * .8); }
  // Roturas: tajos a lo ancho, con los hilos claros de la trama cruzados. Más en rodillas y muslos, y nunca sobre una orilla
  if (roto > 0.0 && ori > .02) { vec2 g = pano / vec2(.088, .064), c = floor(g); float h = azar1(c + 3.7), cx = abs(vK.x), z = vK.y < .84 ? smoothstep(.055, .035, abs(cx - mix(.168, .105, clamp((vK.y - .2) / .6, 0.0, 1.0)))) * smoothstep(.045, .07, vK.z) * (.65 + .85 * smoothstep(.16, .03, abs(vK.y - .5))) : enManga ? .4 : smoothstep(.12, .09, cx) * (vK.z > .05 ? smoothstep(.08, .10, vK.z) : smoothstep(-.005, -.025, vK.z)) * .5 * (vK.y < .98 ? smoothstep(.04, .08, cx) : 1.0);
    if (h < roto * z * .62) { vec2 e = vec2(azar1(c + 11.3), azar1(c + 29.1)), o = (fract(g) - .5 - (e - .5) * .22) * vec2(.088, .064); float s = .55 + .45 * roto, ra = mix(.020, .034, e.x) * s, rb = mix(.004, .015, e.y) * s, d = length(vec2(o.x / ra, (o.y + o.x * o.x * 3.0) / rb)) + (ruido(pano * 420.0) - .5) * .28;
      float an = fwidth(pano.y) * 1.2, hy = pano.y * 520.0 + ruido(pano * vec2(60.0, 9.0)) * 1.6, hilito = smoothstep(.62, .62 - min(.5, an * 520.0), abs(fract(hy) - .5) * 2.0) * step(.34, azar1(vec2(floor(hy), c.x * 3.1 + c.y)));
      if (d < 1.0 && hilito < .4) discard; float claro = d < 1.0 ? .85 : 1.0 - smoothstep(1.0, 1.55, d); b = mix(b, mix(b, vec3(.93, .92, .88), .82), claro); } }
  // Costuras: sisa y pespunte de las orillas
  float ca = fwidth(vCos.y) + 1e-5, sisa = corteP.y > -.5 ? 1.0 - smoothstep(.0011, .0011 + ca, abs(vCos.y)) : 0.0, orla = filo && corteP.x > .001 ? corteP.x : .014, fo = fwidth(ori) + 1e-5, pun = 1.0 - smoothstep(.0007, .0007 + fo, abs(ori - orla)); if (!filo || corteP.x < .001) pun *= step(.35, fract((pano.x + pano.y) * 160.0)) ; float coser = max(sisa * .30, pun * corteP.w);
  { float n = max(abs(dot(N, V)), .12), T0 = pTrama[pa].w; alfa = T0 > .001 ? 1.0 - pow(T0, .55 / n + .45) : 1.0; alfa *= 1.0 - hueco * .94; alfa = max(alfa, coser * step(.001, alfa) * .9); }
#ifdef LOGOS
  b = b * lgTono * (1.0 - lgTapa) + lgCol; Bri = mix(Bri, lgBri, lgTapa); hilo = mix(hilo, 1.0, lgCosido); coser *= 1.0 - lgTapa; alfa = max(alfa, lgTapa * step(.001, alfa));
#endif
#endif
  vec3 osc = saturar(b, 1.1) * .60, pro = saturar(b, 1.1) * .34;
#endif
  vec3 plano = mix(mix(osc, pro, (1.0 - s2) * profundo), b, s1);
  vec3 suave = mix(pro, b * 1.06, smoothstep(.2, .85, luz));
  col = mix(b, mix(plano, suave, degradado), sombra) * det;
#ifdef TELA
  if (!gl_FrontFacing) { oColor = vec4(pro * .8, 1.0) * alfa; oLinea = vec4((N * .5 + .5) * (acabado.w > .5 ? id : 1.0), id); return; }
  col *= hilo * (1.0 - coser); col *= mix(1.0, .80 + .20 * smoothstep(0.0, .004, ori), step(ori, .9));
#endif
  // Brillos pintados
  vec3 M = normalize(L + vec3(0.0, 0.0, 1.0));
  float sp = max(dot(N, M), 0.0);
#ifdef PIEL
  float bp = smoothstep(.955, .955 + borde * .35 + .028, sp) * s1;
  col = mix(col, saturar(b, .9) * 1.28 + .07, bp * brillo * (.5 + cara.z * .5) * (1.0 - lab));
  float hum = smoothstep(.90, .985, sp) * s1 * max(cara.z, 0.0); col += hum * .10 * (1.0 - lab);
  float bl = smoothstep(.90, .90 + borde * .4 + .02, dot(N, normalize(vec3(-.1, .18, 1.0))));
  float mateL = labial.x * (1.0 - max(labialF.x, max(labialF.y, labialF.z * .5))); col = mix(col, vec3(1.0, .93, .9), bl * lab * brillo * .5 * (1.0 - mateL * .92));
  if (dot(Fin, vec3(1.0)) > .003) {
    float ho = N.y + N.x * .28, m = smoothstep(-.30, .28, ho) * (1.0 - smoothstep(.42, .85, ho) * .7) + .22 * destello(mm, N, V); col = mix(col, mix(b * .62, saturar(b, .92) * 1.30 + .16, m), Fin.y * .72);
    float bri = smoothstep(.90, .975, sp) * .75 + smoothstep(.93, .985, dot(N, normalize(vec3(.25, .45, 1.0)))) * .5 + bl * lab * .55; col = mix(col, vec3(1.0, .97, .95), clamp(bri, 0.0, 1.0) * Fin.x * .52);
    col += destello(mm, N, V) * Fin.z * (saturar(b, .6) * .55 + .45);
  }
#endif
#ifdef UNA
  { // Acabado: brillo de esmalte a lo largo, cromo o glitter
    if (!gl_FrontFacing) col *= .72;
    float ho = N.y * .5 + N.x * 1.1 + vK.y * 28.0 - .2, cr = smoothstep(-.55, -.05, ho) * (1.0 - smoothstep(.10, .34, ho)) + smoothstep(.62, .95, ho) * .8; col = mix(col, mix(b * .36, saturar(b, .95) * 1.12 + .08, clamp(cr, 0.0, 1.0)), vC.g * .9);
    float lu = smoothstep(.86, .93, dot(N, normalize(vec3(-.30, .45, .85)))) * .62 + smoothstep(.955, .98, dot(N, normalize(vec3(.42, .20, .85)))) * .35; col = mix(col, vec3(1.0, .985, .97), lu * vC.r);
    col += destello(vK.xy * 1000.0, N, V) * vC.b * (saturar(b, .6) * .6 + .45);
  }
#endif
#ifdef JOYA
  col *= hilo;
#endif
#if defined(TELA) || defined(JOYA)
  col *= 1.0 - marca * .14;
  float sat = Bri.x, dur = Bri.y, g0 = mix(.93, .955, dur), ab = mix(borde * .5 + .01, .018, dur);
  float bs = smoothstep(g0, g0 + ab, sp), bs2 = smoothstep(.80, .80 + borde + .02, sp);
  col = mix(col, b * 1.22 + .03, bs2 * brillo * .55 * sat);
  col = mix(col, mix(saturar(b, .75) * 1.5 + .16, vec3(1.0), dur * .55), bs * brillo * .8 * sat);
  // Segundo reflejo, bajo y largo, en telas duras y brillosas
  float bj = smoothstep(.90, .93, dot(N, normalize(vec3(.75, -.05, .55)))) * dur * sat; col = mix(col, saturar(b, .8) * 1.35 + .22, bj * .55);
  if (Bri.w > 0.0) { 
#ifdef JOYA
    // Pulido: cielo claro, horizonte oscuro y rebote del piso
    float r = N.y + N.x * .35, m = clamp(smoothstep(-.12, .55, r) + smoothstep(-.35, -.9, r) * .55 - smoothstep(.75, 1.1, r) * .35, 0.0, 1.0);
#else
    float r = N.y * 5.6 + N.x * 2.6, m = smoothstep(-.75, 1.0, sin(r + .5));
#endif
    vec3 me = mix(b * .38, saturar(b, .85) * 1.45 + .22, m); col = mix(col, me * hilo, Bri.w * .75); }
  // Terciopelo: oscuro de frente, luminoso al sesgo
  float ses = 1.0 - max(dot(N, V), 0.0); col = mix(col, col * mix(.72, 1.0, smoothstep(.0, .35, ses)) + saturar(b, 1.1) * .75 * smoothstep(.30, .95, ses) * (.4 + .6 * nl), Bri.z * .8);
#endif
#endif
  float fr2 = pow(1.0 - max(dot(N, V), 0.0), 3.0);
#if defined(TELA) || defined(JOYA)
  vec3 colBase = b;
#else
  vec3 colBase = base;
#endif
  col += contraluz * fr2 * (colBase * .6 + .12) * smoothstep(-.1, .6, N.x);
#ifdef JOYA
  col = mix(col, vec3(1.0, .31, .58), vZona * mix(.18, .85, smoothstep(.1, .6, fr2)));
#else
  col = mix(col, seleccion, step(.01, dot(seleccion, vec3(1.0))) * .8 * smoothstep(.35, .8, fr2));
  col = mix(col, vec3(1.0, .42, .62), smoothstep(.1, .9, vZona) * .34);
#endif
#ifdef TELA
  // Mezcla con lo de atrás: el color va multiplicado por la opacidad y la línea guarda la zona
  oColor = vec4(col, 1.0) * alfa; oLinea = vec4((normalize(vN) * .5 + .5) * (acabado.w > .5 ? id : 1.0), id);
#elif defined(CALADA)
  oColor = vec4(col, 1.0) * alfa; oLinea = vec4(normalize(vN) * .5 + .5, 1.0) * (vK.y < .5 ? 0.0 : id);
#else
  oColor = vec4(col, 1.0);
  oLinea = vec4(normalize(vN) * .5 + .5, id);
#endif
}`;

export const verticeFinal = /* glsl */ `
out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export const fragmentoFinal = /* glsl */ `
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform sampler2D tLinea; uniform sampler2D tProf;
uniform vec4 cielo[3], mira, trozo; uniform vec3 luzDe, luzColor, luzSombra;
uniform vec2 paso; uniform float cerca, lejos; const float linea = .4, lineaColor = .9;
float prof(vec2 u) { float z = texture(tProf, u).r * 2.0 - 1.0; return 2.0 * cerca * lejos / (lejos + cerca - z * (lejos - cerca)); }
// Detrás de todo: cielo en degradé según hacia dónde mira el píxel
vec4 detras(vec4 q) {
  if (cielo[0].a < .5) return q; vec2 u = (vUv * trozo.xy + trozo.zw) * 2.0 - 1.0; float y = (mira.x + mira.y * u.y) / length(vec3(1.0, u.x * mira.z, u.y * mira.w));
  vec3 k = y > 0.0 ? mix(cielo[1].rgb, cielo[0].rgb, pow(min(y * 1.6, 1.0), .7)) : mix(cielo[1].rgb, cielo[2].rgb, min(-y * 8.0, 1.0)); return vec4(q.rgb + k * (1.0 - q.a), 1.0);
}
void main() {
  vec4 c = texture(tColor, vUv); vec4 n0 = texture(tLinea, vUv); vec3 luz = vec3(1.0);
  if (n0.a > .02) { luz = mix(luzSombra, luzColor, smoothstep(-.25, .75, dot(normalize(n0.rgb * 2.0 - 1.0 + vec3(0.0, 0.0, .001)), luzDe))); c.rgb *= luz; }
  else { // Lejos del personaje no hay contornos que buscar: es casi toda la pantalla
    float vecino = 0.0; for (int i = 0; i < 8; i++) { float g = float(i) * .7853982; vecino = max(vecino, texture(tLinea, vUv + vec2(cos(g), sin(g)) * paso).a); }
    if (vecino < .02) { o = detras(c); return; }
  }
  float d0 = prof(vUv), e = 0.0, solo = 0.0, cercano = 1e9; vec3 osc = c.rgb, vec1 = c.rgb;
  for (int i = 0; i < 8; i++) {
    float g = float(i) * .7853982; vec2 u = vUv + vec2(cos(g), sin(g)) * paso;
    vec4 n = texture(tLinea, u); float d = prof(u);
    float z = step(.02, abs(n.a - n0.a)); solo += z;
    // Un borde de verdad sigue un píxel más allá; una muestra suelta entre dos triángulos, no
    if (z > .5) z = step(.02, abs(texture(tLinea, vUv + vec2(cos(g), sin(g)) * paso * 2.2).a - n0.a));
    // Entre piel y rasgos (cejas, pestañas, ojos) no va línea
    if (max(n.a, n0.a) > .85 && min(n.a, n0.a) > .15) z = 0.0;
    // Los fondos no llevan línea
    float p = max(n.a, n0.a) < .02 ? 0.0 : smoothstep(.018, .045, abs(d - d0));
    float k = smoothstep(.55, 1.1, length(n.rgb - n0.rgb) * 2.0) * .35 * step(.02, n0.a);
    if (max(n0.a, n.a) < .25 && min(n0.a, n.a) > .15) p *= .3;
    // El pelo ya trae hebras: solo silueta
    if (n0.a > .55 && n0.a < .65 && n.a > .55 && n.a < .65) { p *= .55; k = 0.0; }
    e += max(max(z, p), k); vec4 cv = texture(tColor, u); if (d < cercano) { cercano = d; vec1 = cv.rgb; }
    if (n.a > .02) osc = min(osc, cv.rgb);
  }
  // Un píxel suelto rodeado por otra cosa es una costura de la malla, no un borde
  if (solo > (n0.a > .5 ? 7.5 : 5.5) && c.a > .99) { o = vec4(vec1 * luz, 1.0); return; }
  e = smoothstep(.12, .5, e / 8.0) * linea;
  vec3 tinta = mix(vec3(.055, .035, .045), osc * .42, lineaColor);
  o = detras(vec4(c.rgb * (1.0 - e) + tinta * e, c.a * (1.0 - e) + e));
}`;

/** Lugar: la luz ya viene en el color de cada vértice. */
export const verticeFondo = /* glsl */ `
uniform vec3 minimo, lado; out vec3 vCol; out vec3 vL; out float vHondo; in vec4 color;
void main() { vL = position * lado + minimo; vCol = color.rgb; vec4 v = modelViewMatrix * vec4(vL, 1.0); vHondo = -v.z; gl_Position = projectionMatrix * v; }`;
export const fragmentoFondo = /* glsl */ `
precision highp float; layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oLinea; in vec3 vCol; in vec3 vL; in float vHondo; uniform float corte; uniform vec4 pies;
void main() {
  if (vHondo < corte && vL.y > .06) discard; vec3 c = vCol;
  if (vL.y < .05) { float s = min(smoothstep(.0, .24, length((vL.xz - pies.xy) * vec2(1.35, 1.0))), smoothstep(.0, .24, length((vL.xz - pies.zw) * vec2(1.35, 1.0)))); c *= mix(.56, 1.0, min(s, .5 + .5 * smoothstep(.1, .75, length(vL.xz)))); }
  oColor = vec4(c, 1.0); oLinea = vec4(0.0);
}`;
/** Plataforma: piso claro con aro; desde abajo se vuelve transparente. */
export const fragmentoPiso = /* glsl */ `
precision highp float;
layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oLinea;
in vec3 vP; in vec3 vN; uniform float desdeAbajo, radio, soloSombra; uniform vec4 pies;
void main() {
  // Con un fondo liso queda solo la sombra bajo los pies
  if (soloSombra > .5) { if (vP.y < -.002 || desdeAbajo > .5) discard; float s = min(smoothstep(.0, .22, length((vP.xz - pies.xy) * vec2(1.35, 1.0))), smoothstep(.0, .22, length((vP.xz - pies.zw) * vec2(1.35, 1.0)))); s = min(s, .55 + .45 * smoothstep(.1, .6, length(vP.xz))); oColor = vec4(.10, .05, .08, 1.0) * (1.0 - s) * .42; oLinea = vec4(0.0); return; }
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
precision highp float; in vec2 vD; out vec4 o; uniform sampler2D dibujo; uniform vec2 eje, medio; uniform vec3 tintas[4], piel; uniform float opacidad, espejo; uniform int modo;
void main() {
  vec2 p = vec2((vD.x * eje.x + vD.y * eje.y) * espejo, -vD.x * eje.y + vD.y * eje.x) / medio * .5 + .5;
  if (min(p.x, p.y) < 0.0 || max(p.x, p.y) > 1.0) discard;
  vec4 t = texture(dibujo, p); if (t.a < .004) discard; vec3 w = t.rgb / t.a, c = w; float a = t.a;
  if (modo == 0) c = tintas[0] * max(0.0, 1.0 - w.r - w.g - w.b) + mat3(tintas[1], tintas[2], tintas[3]) * w;
  // Una imagen en una sola tinta: lo claro queda como piel
  else if (modo == 2) { a *= 1.0 - dot(w, vec3(.30, .59, .11)) * .92; c = tintas[0]; }
  // La tinta va debajo de la piel: toma parte de su tono
  a *= opacidad; o = vec4(c * mix(vec3(1.0), min(piel * 1.25, 1.0), .35) * a, a);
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
export const fragmentoDifuso = /* glsl */ `precision highp float; uniform sampler2D mapa; uniform vec2 paso; out vec4 o; void main() { vec2 u = gl_FragCoord.xy / 1024.0; float s = 0.0, w = 0.0; for (int i = -8; i <= 8; i++) { float k = float(i), g = exp(-k * k / 18.0); s += textureLod(mapa, u + paso * k, 0.0).r * g; w += g; } o = vec4(s / w); }`;

export const verticeDetalles = /* glsl */ `
in vec3 canon; in float brazo; out vec3 vK; out float vB; void main() { vK = canon; vB = brazo; gl_Position = vec4(uv.x * 2.0 - 1.0, uv.y * 2.0 - 1.0, 0.0, 1.0); }`;
/** Detalles de piel y vello. Se dibujan una vez sobre la textura, en coordenadas del cuerpo base: no hay costuras y no cuestan nada al girar. */
export const fragmentoDetalles = /* glsl */ `
precision highp float; precision highp int; in vec3 vK; in float vB; out vec4 sal;
uniform vec3 piel, colorVello; uniform vec4 pecas; // cantidad, alcance, lunares, acné
uniform vec4 mancha; // vitiligo, dibujo, arrugas, estrías
uniform vec2 ojeras; uniform vec4 barba, barba2; // barba, altura, perilla, bigote · ancho del bigote, patillas, largo, ancho
uniform vec4 vello; // largo, pecho, brazos, piernas
vec4 acc = vec4(0.0); void capa(vec3 c, float a) { a = clamp(a, 0.0, 1.0); acc = vec4(c * a + acc.rgb * (1.0 - a), a + acc.a * (1.0 - a)); }
uint mez(uint x) { x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; return x ^ (x >> 16); }
vec3 h3(ivec3 p, uint s) { uint a = mez(uint(p.x + 4096) * 73856093u ^ uint(p.y + 4096) * 19349663u ^ uint(p.z + 4096) * 83492791u ^ s), b = mez(a), c = mez(b); return vec3(a, b, c) / 4294967295.0; }
float r3(vec3 p, uint s) { ivec3 i = ivec3(floor(p)); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f); float r = 0.0; for (int k = 0; k < 8; k++) { ivec3 o = ivec3(k & 1, (k >> 1) & 1, k >> 2); vec3 w = mix(1.0 - f, f, vec3(o)); r += w.x * w.y * w.z * h3(i + o, s).x; } return r; }
float nubes(vec3 p, uint s) { return r3(p, s) * .55 + r3(p * 2.1, s) * .28 + r3(p * 4.3, s) * .17; }
/** Puntos sueltos: probabilidad por celda y radio al azar entre a y b (en metros). */
float puntos(vec3 p, float celda, float prob, float a, float b, uint s) { vec3 q = p / celda; ivec3 i = ivec3(floor(q)); float m = 0.0; for (int k = 0; k < 27; k++) { ivec3 o = ivec3(k % 3 - 1, (k / 3) % 3 - 1, k / 9 - 1); vec3 h = h3(i + o, s); if (h.x > prob) continue; vec3 g = h3(i + o, s + 7u); float d = length((vec3(i + o) + .2 + g * .6 - q) * celda), ra = mix(a, b, h.y * h.y); m = max(m, (1.0 - smoothstep(ra * .55, ra, d)) * mix(.55, 1.0, h.z)); } return m; }
/** Pelos cortos: puntos estirados en la dirección en que crecen. */
float pelos(vec3 p, vec3 e, float celda, float prob, float gros, uint s) { return puntos(p * e, celda, prob, gros * .7, gros * 1.3, s); }
float seg(vec2 p, vec2 a, vec2 b, float g) { vec2 d = b - a; float t = clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0); return (1.0 - smoothstep(g * .3, g, length(p - a - d * t))) * smoothstep(0.0, .25, t) * smoothstep(1.0, .75, t); }
float elipse(vec2 p, vec2 c, vec2 r) { return length((p - c) / r); }
void main() {
  vec3 p = vK; float ax = abs(p.x); vec2 f = vec2(ax, p.y); bool cab = p.y > 1.535, frente = p.z > .055; float al = step(p.x, 0.0);
  // Vitiligo: simétrico, alrededor de ojos y boca, manos, codos y rodillas
  if (mancha.x > 0.0) { vec3 q = vec3(ax, p.yz) + vec3(mancha.y * 3.7, mancha.y * 1.9, 0.0); float n = nubes(q * 17.0, 11u) + (nubes(vec3(p.x + 9.0, p.yz) * 26.0, 5u) - .5) * .35, z = 0.0;
    if (cab && frente) z = max(1.0 - elipse(f, vec2(.029, 1.660), vec2(.034, .028)), 1.0 - elipse(f, vec2(0.0, 1.590), vec2(.046, .034))); if (p.y > .42 && p.y < .60 && vB < .1) z = max(z, .4); if (ax > .55) z = max(z, .7);
    float u = n + max(z, 0.0) * .20 - (.78 - mancha.x * .40); float bor = (r3(p * 420.0, 3u) - .5) * .02; capa(mix(vec3(.965, .845, .775), piel, .12), smoothstep(-.006, .010, u + bor) * .95); }
  if (cab && frente) { float oj = al > .5 ? ojeras.y : ojeras.x; vec2 c = f - vec2(.028, 1.6475 - (ax - .028) * (ax - .028) * -14.0); capa(piel * vec3(.62, .46, .54), oj * .55 * exp(-dot(c / vec2(.0125, .0048), c / vec2(.0125, .0048)))); }
  // Arrugas: líneas de expresión con quiebres
  if (mancha.z > 0.0 && cab && frente) { vec2 q = f + (vec2(r3(p * 90.0, 21u), r3(p * 90.0, 22u)) - .5) * .0022; float l = 0.0; const float g = .0011;
    for (int i = 0; i < 4; i++) { float y = 1.7035 + float(i) * .0085 + ax * ax * 1.6 * (i % 2 == 0 ? 1.0 : -.4), x = .040 - float(i) * .004; l = max(l, (1.0 - smoothstep(g * .4, g * 1.3, abs(q.y - y))) * smoothstep(x, x - .02, ax) * (.55 + .45 * r3(p * 60.0, 9u))); }
    l = max(l, .7 * seg(q, vec2(.0066, 1.672), vec2(.0082, 1.686), g)); for (int i = 0; i < 3; i++) l = max(l, .9 * seg(q, vec2(.0515, 1.6605 - float(i) * .0028), vec2(.0635, 1.6680 - float(i) * .0078), g));
    float v = (1.6235 - q.y) / .034; if (v > 0.0 && v < 1.0) l = max(l, (1.0 - smoothstep(0.0, .0022, abs(q.x - (.0200 + .0165 * v * (1.35 - .35 * v))))) * pow(sin(3.1416 * pow(v, .8)), .6)); // de la nariz a la boca
    v = (1.5865 - q.y) / .016; if (v > 0.0 && v < 1.0) l = max(l, .6 * (1.0 - smoothstep(0.0, .0018, abs(q.x - (.0300 + .0025 * v)))) * sin(3.1416 * v));
    l = max(l, .7 * seg(q, vec2(.0180, 1.6440), vec2(.0400, 1.6440), g)); l = max(l, .5 * seg(q, vec2(.0200, 1.6400), vec2(.0380, 1.6385), g)); capa(piel * vec3(.55, .42, .42), l * mancha.z * .40); }
  // Estrías: cadera, muslo, vientre y costado del pecho
  if (mancha.w > 0.0 && vB < .1) { float z = smoothstep(.09, .13, ax) * smoothstep(.70, .78, p.y) * smoothstep(1.02, .95, p.y); z = max(z, smoothstep(.035, .06, ax) * smoothstep(.95, .98, p.y) * smoothstep(1.10, 1.06, p.y) * step(.05, p.z)); z = max(z, smoothstep(.10, .12, ax) * smoothstep(1.22, 1.25, p.y) * smoothstep(1.36, 1.33, p.y));
    float an = atan(p.x, p.z) * .16, q = p.y * 85.0 + an * 160.0 + r3(p * vec3(22.0), 31u) * 5.0, l = smoothstep(.62, .95, sin(q * 3.0) * .5 + .5) * smoothstep(.46, .66, r3(p * vec3(34.0, 95.0, 34.0), 33u)); capa(mix(piel * 1.18 + .07, vec3(.90, .66, .62), .30), l * z * mancha.w * .75); }
  // Pecas: nariz y pómulos primero; el alcance las lleva a la cara, los hombros y el cuerpo
  if (pecas.x > 0.0) { float z = cab && frente ? exp(-pow(length((f - vec2(.026, 1.638)) / vec2(.034, .019)), 2.0)) + exp(-pow(length((f - vec2(0.0, 1.636)) / vec2(.014, .014)), 2.0)) * .7 : 0.0; if (cab) z = max(z, smoothstep(.0, .5, pecas.y) * .55); z = max(z, smoothstep(.3, .8, pecas.y) * smoothstep(1.18, 1.40, p.y) * .6); z = max(z, smoothstep(.65, 1.0, pecas.y) * .4); z = min(z, 1.0);
    float m = max(puntos(p, .0034, z * pecas.x * .95, .0007, .0015, 41u), puntos(p, .0055, z * pecas.x * .60, .0010, .0021, 43u)); capa(piel * vec3(.66, .46, .36), m * mix(.42, .82, smoothstep(.2, .9, z))); }
  if (pecas.z > 0.0) capa(piel * vec3(.34, .24, .22), max(puntos(p, .034, pecas.z * .45, .0013, .0025, 51u), cab ? puntos(p, .022, pecas.z * .40, .0010, .0018, 53u) : 0.0) * .95);
  if (pecas.w > 0.0 && cab && frente) { float z = max(exp(-pow(elipse(f, vec2(.044, 1.612), vec2(.022, .026)), 2.0)), max(exp(-pow(elipse(f, vec2(0.0, 1.712), vec2(.040, .013)), 2.0)), exp(-pow(elipse(f, vec2(0.0, 1.566), vec2(.020, .012)), 2.0)))); z *= smoothstep(1.0, 1.15, elipse(f, vec2(0.0, 1.594), vec2(.030, .0165)));
    capa(mix(piel, vec3(.74, .20, .20), .50), max(puntos(p, .0068, z * pecas.w * .95, .0013, .0025, 61u) * .85, z * pecas.w * .10)); }
  // Vello corporal
  float lar = vello.x * .5 + .5;
  if (vello.y > 0.0 && vB < .1 && p.z > .02 && p.y > .98 && p.y < 1.46) { float z = max(exp(-pow(elipse(f, vec2(.045, 1.335), vec2(.075, .070)), 2.0)), exp(-pow(ax / .017, 2.0)) * smoothstep(.98, 1.0, p.y) * smoothstep(1.34, 1.28, p.y) * .9); z = max(z, .5 * exp(-pow(elipse(f, vec2(0.0, 1.08), vec2(.06, .05)), 2.0))); capa(colorVello, max(pelos(p, vec3(1.0, .42, 1.0), .0062, z * vello.y * .85, .0008 + lar * .0003, 71u), pelos(p, vec3(.5, 1.0, .8), .0070, z * vello.y * .6, .0008 + lar * .0003, 73u)) * (.5 + lar * .4)); }
  if (vello.z > 0.0 && vB > .5 && ax < .62) { float z = smoothstep(.30, .42, ax) * smoothstep(.62, .56, ax); capa(colorVello, pelos(p, vec3(.40, .62, 1.0), .0062, z * vello.z * .75, .0008 + lar * .0003, 75u) * (.45 + lar * .4)); }
  if (vello.w > 0.0 && p.y < .80 && p.y > .10) { float z = smoothstep(.80, .60, p.y) * smoothstep(.10, .16, p.y); z *= 1.0 - .7 * exp(-pow((p.y - .49) / .035, 2.0)); capa(colorVello, pelos(p, vec3(1.0, .40, 1.0), .0070, z * vello.w * .70, .0009 + lar * .0003, 77u) * (.45 + lar * .4)); }
  // Barba, bigote, perilla y patillas
  if (barba.x + barba.z + barba.w + barba2.y > 0.0 && p.y > 1.50 && p.z > .0) {
    float n = (r3(p * 260.0, 81u) - .5) * .004, boca = elipse(f, vec2(0.0, 1.5945), vec2(.0264, .0128)), z = 0.0;
    float sube = mix(1.6000, 1.6480, smoothstep(.024, .064, ax)) + barba.y * .012, zona = smoothstep(sube + .004, sube - .004, p.y + n) * smoothstep(.020, .042, p.z) * smoothstep(1.538, 1.556, p.y + p.z * .06) * smoothstep(.98, 1.08, boca);
    z = max(z, zona * barba.x);
    float men = smoothstep(1.05, .92, elipse(f, vec2(0.0, 1.572), vec2(.0215, .030))) * smoothstep(1.5835, 1.5790, p.y + n) ; float aro = smoothstep(1.03, 1.10, boca) * smoothstep(1.12, 1.0, elipse(f, vec2(0.0, 1.5860), vec2(.0385, .0350)) + n * 20.0) * step(p.y, 1.606);
    z = max(z, max(men, aro * smoothstep(.45, .85, barba.z)) * step(.06, p.z) * barba.z);
    float an = .0290 + barba2.x * .0075, big = smoothstep(1.02, 1.12, boca) * smoothstep(an + .002, an - .003, ax + n) * smoothstep(1.6175 - ax * .24, 1.6145 - ax * .24, p.y + n) * smoothstep(1.597, 1.600, p.y) * mix(.55, 1.0, smoothstep(.0005, .004, ax)); z = max(z, big * step(.1, p.z) * barba.w);
    float baja = 1.668 - (barba2.z * .5 + .5) * .040, pat = smoothstep(baja - .003, baja + .003, p.y + n) * smoothstep(1.712, 1.700, p.y) * smoothstep(.0135 + barba2.w * .005, .0095 + barba2.w * .005, abs(p.z - .079 + (p.y - 1.66) * .10)) * smoothstep(.050, .056, ax); z = max(z, pat * barba2.y);
    float l = lar, hebra = r3(p * vec3(1500.0, 230.0, 1500.0) + r3(p * 120.0, 85u) * 2.0, 83u), corto = pelos(p, vec3(1.0, .55, 1.0), .0021, .75, .00050, 87u);
    float tupido = z * mix(.55 + .45 * smoothstep(.30, .55, hebra), 1.0, z * .55), alras = z * (.40 + corto * .35);
    capa(mix(mix(piel * vec3(.40, .34, .35), colorVello, .55), colorVello * (.78 + hebra * .5), l), mix(alras, tupido * .97, smoothstep(.05, .75, l))); }
  sal = acc;
}`;

export const verticeMaquillaje = /* glsl */ `
uniform vec4 caja; out vec2 vM; void main() { vM = mix(caja.xy, caja.zw, position.xy * .5 + .5); gl_Position = vec4((vM - vec2(-80.0, 1540.0)) / vec2(160.0, 210.0) * 2.0 - 1.0, 0.0, 1.0); }`;
/** Una capa: distancia a sus trazos y zonas, en milímetros, con borde más o menos esfumado. */
export const fragmentoMaquillaje = /* glsl */ `
precision highp float; precision highp int; in vec2 vM; layout(location = 0) out vec4 oC; layout(location = 1) out vec4 oF;
uniform vec3 puntos[32], partes[8], color, fin; uniform int cuantas; uniform float suave, fuerza, lado;
void main() {
  if (lado * vM.x < 0.0) discard; vec2 p = vec2(abs(vM.x), vM.y); float d = 1e3;
  for (int k = 0; k < cuantas; k++) {
    int a = int(partes[k].x + .5), z = int(partes[k].y + .5); float e = 1e3;
    if (partes[k].z < .5) { for (int i = a; i < z - 1; i++) { vec2 u = puntos[i + 1].xy - puntos[i].xy, w = p - puntos[i].xy; float t = clamp(dot(w, u) / max(dot(u, u), 1e-6), 0.0, 1.0); e = min(e, length(w - u * t) - mix(puntos[i].z, puntos[i + 1].z, t)); } }
    else { float s = 1.0; e = 1e6; for (int i = a, j = z - 1; i < z; j = i, i++) { vec2 u = puntos[j].xy - puntos[i].xy, w = p - puntos[i].xy, q = w - u * clamp(dot(w, u) / dot(u, u), 0.0, 1.0); e = min(e, dot(q, q)); bvec3 c = bvec3(p.y >= puntos[i].y, p.y < puntos[j].y, u.x * w.y > u.y * w.x); if (all(c) || !any(c)) s = -s; } e = s * sqrt(e); }
    d = min(d, e);
  }
  float a = (1.0 - smoothstep(-suave, suave, d)) * fuerza; if (a < .002) discard; oC = vec4(color * a, a); oF = vec4(fin * a, a);
}`;
