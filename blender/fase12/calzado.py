"""Calzado propio: zapatilla de caña alta, zapato de taco fino y sandalia de tiras con plataforma. Se modela sobre el pie apoyado;
el juego dobla después el pie y el zapato con la misma cuenta (Cuerpo.doblar), así el taco no se despega nunca de la planta.
Uso: python3 calzado.py <public/f3> [id,id]"""
import os, sys
import numpy as np
from taller import *
F3 = sys.argv[1]; SOLO = sys.argv[2].split(',') if len(sys.argv) > 2 else None; B = Base(F3); v = B.v[:NB]
# Marco del pie izquierdo, igual que Cuerpo.marcoPie
I = v[:, 0] > 0; a = v[I & (abs(v[:, 1] - .08) < .012)]; TOB = (a.min(0) + a.max(0)) / 2; q = v[I & (v[:, 1] < .03)]; ta, pu = q[q[:, 2] < 0].mean(0), q[q[:, 2] > .18].mean(0); D = (pu - ta) * [1, 0, 1]; L = np.linalg.norm(D); D /= L; E = L / .2
y0 = q[(q[:, 2] < 0) | (q[:, 2] > .18)][:, 1].min(); TOB[1] = y0 + (TOB[1] - y0) * .94; LAT = np.array([D[2], 0, -D[0]]); BOLA, ALTO = .105 * E, y0 + .02 * E
O = TOB * [1, 0, 1]; al = lambda s, u, y: O + np.multiply.outer(s, D) + np.multiply.outer(u, LAT) + np.multiply.outer(y, [0, 1, 0]); 
def de(p): r = p - O; return np.stack([r @ D, r @ LAT, r[..., 1]], -1)
st = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))
def doblar(q, g, t):
    """(s, u, y) apoyado → doblado."""
    s, u, y = q[..., 0].copy(), q[..., 1], q[..., 2].copy(); w = st((s * .45 - (y - TOB[1])) / np.hypot(1, .45) / .056 + .5); k = w * st((s - BOLA) / .036 + .5) * t; a, b = s - BOLA, y - ALTO; s, y = BOLA + a * np.cos(k) - b * np.sin(k), ALTO + a * np.sin(k) + b * np.cos(k)
    b = y - TOB[1]; k = w * g; return np.stack([s * np.cos(k) + b * np.sin(k), u, TOB[1] - s * np.sin(k) + b * np.cos(k)], -1)
def enderezar(q, g):
    """Al revés que doblar: se corrige hasta que, doblado, cada punto cae donde tiene que caer."""
    x = q.copy()
    for _ in range(80): x = x + (q - doblar(x, g, g)) * .9
    assert np.abs(doblar(x, g, g) - q).max() < 2e-4, np.abs(doblar(x, g, g) - q).max(); return x
_t = v[B.tri]; _t = _t[(_t[..., 0] > 0).all(1) & (_t[..., 1] < .36).all(1)]; F = de(np.vstack([v[I & (v[:, 1] < .34)]] + [_t.transpose(1, 0, 2)[0] * i + _t[:, 1] * j + _t[:, 2] * (1 - i - j) for i in np.arange(0, 1.01, .25) for j in np.arange(0, 1.01 - i, .25)])); F = np.unique(F.round(5), axis=0);
# Horma: el pie sin huecos entre los dedos
def radial(k, c, m=60):
    """Radio del contorno convexo visto desde c, en m direcciones."""
    k = repartir(agrandar(cascara(k), 0), 720, True) - c; a = np.arctan2(k[:, 1], k[:, 0]); o = a.argsort(); return np.interp(np.linspace(-np.pi, np.pi, m, endpoint=False), np.r_[a[o] - 2 * np.pi, a[o], a[o] + 2 * np.pi], np.tile(np.hypot(k[:, 0], k[:, 1])[o], 3))
def lomo(cortes, ejes, arma, pasos):
    """Une cortes seguidos y empareja el radio entre vecinos: desaparecen los dedos."""
    a = np.linspace(-np.pi, np.pi, 60, endpoint=False); R = np.array(cortes); C = np.array(ejes)
    for _ in range(pasos): R[1:-1] = R[1:-1] * .5 + (R[:-2] + R[2:]) * .25; C[1:-1] = C[1:-1] * .5 + (C[:-2] + C[2:]) * .25
    Q = arma(C, np.stack([np.cos(a), np.sin(a)], 1)[None] * R[..., None] + C[:, None]); t = np.roll(Q, -1, 1) - np.roll(Q, 1, 1); f = np.gradient(Q, axis=0); n = np.cross(t, f); n /= np.linalg.norm(n, axis=-1)[..., None] + 1e-12
    o = np.sign(((Q - Q.mean(1)[:, None]) * n).sum(-1).mean()); return Q, n * o
def horma():
    ss = np.arange(.03, F[F[:, 2] < .05][:, 0].max() - .002, .004); K = [F[(abs(F[:, 0] - s) < .008) & (F[:, 2] < .10)][:, 1:] for s in ss]; c = [(k.min(0) + k.max(0)) / 2 for k in K]
    P1, N1 = lomo([radial(k, x) for k, x in zip(K, c)], c, lambda C, q: np.concatenate([np.broadcast_to(ss[:, None, None], q.shape[:2] + (1,)), q], -1), 4)
    yy = np.arange(.004, .3, .006); K = [F[(abs(F[:, 2] - y) < .010) & (F[:, 0] < .055)][:, :2] for y in yy]; c = [(k.min(0) + k.max(0)) / 2 for k in K]
    P2, N2 = lomo([radial(k, x) for k, x in zip(K, c)], c, lambda C, q: np.concatenate([q, np.broadcast_to(yy[:, None, None], q.shape[:2] + (1,))], -1), 3); m = P2[..., 0] < .036
    return np.vstack([P1[2:].reshape(-1, 3), P2[m]]), np.vstack([N1[2:].reshape(-1, 3), N2[m]])
H, HN = horma(); PIE = cascara(F[F[:, 2] < .045][:, :2]); LARGO = (PIE[:, 0].min(), PIE[:, 0].max()); M = 36
def vuelta(c, n=M):
    """Contorno (s, u) → talón, costado de afuera, punta, costado de adentro; 2n puntos."""
    c = repartir(c, 720, True); h, t = c[:, 0].argmin(), c[:, 0].argmax(); m = lambda a, b: c[np.arange(a, b if b > a else b + 720) % 720]; x, y = m(h, t), m(t, h)
    if x[:, 1].mean() < y[:, 1].mean(): x, y = y[::-1], x[::-1]
    return np.vstack([repartir(x, n + 1)[:-1], repartir(y, n + 1)[:-1]])
def planta(e, punta=0., largo=0., cintura=0.):
    """Contorno de la suela: el pie más `e`; `punta` afina adelante, `largo` la estira y `cintura` la angosta en el arco."""
    c = agrandar(PIE, e); s, u = c[:, 0], c[:, 1]; b = LARGO[1] - .055; k = np.clip((s - b) / (LARGO[1] + e - b), 0, 1); m = -.004; u = u + (m - u) * punta * k ** 1.6; s = s + largo * k ** 2; g = np.exp(-((s - .05) / .035) ** 2) * cintura; u = u * (1 - g) + .002 * g; return vuelta(np.stack([s, u], 1))
con = lambda c, y: np.c_[c, np.zeros(len(c)) + y]
h = np.abs(np.linspace(-1, 1, 2 * M, endpoint=False)); h = 1 - h   # 0 en el talón, 1 en la punta
h = np.r_[np.arange(M) / M, 1 - np.arange(M) / M]
inter = lambda *k: np.interp(h, [a for a, _ in k], [b for _, b in k])
def boca(c, frente, dentro=.8):
    """Vuelta de la boca: la planta, encogida para terminar en `frente` (s) sobre el empeine."""
    s0 = c[:, 0].min(); r = (frente - s0) / (c[:, 0].max() - s0); return np.c_[s0 + (c[:, 0] - s0) * r, c[:, 1] * dentro]
def suela(A, c, y1, y0, caja, caja2, bisel=.0):
    """Costado y fondo de una suela entre las alturas y1 (arriba) e y0 (piso)."""
    q = c.copy(); m = (c[:, :1] * 0 + [[(c[:, 0].min() + c[:, 0].max()) / 2, 0]]); q = m + (c - m) * (1 - bisel); r = m + (c - m) * .93
    A.grilla(np.array([con(r, y1), con(c, y1 - .0008), con(c * .5 + q * .5, (y1 + y0) / 2), con(q, y0 + .001), con(m + (q - m) * .985, y0)]), caja); A.tapa(con(m + (q - m) * .985, y0), caja2, False)
def terminar(ident, A, pose=(0, 0)):
    A.p = [al(p[:, 0], p[:, 1], p[:, 2]) if False else O + p[:, :1] * D + p[:, 1:2] * LAT + p[:, 2:] * [0, 1, 0] for p in A.p]; A.espejar(); return guardar(B, ident, A, F3, 'zapatillas', lambda c: c[:, 1] < .32, {'pies': True})
def botita():
    """Zapatilla de caña alta: puntera y banda de goma, lengüeta, cordones cruzados y caña hasta arriba del tobillo."""
    A = Malla(); c = planta(.0065); suela(A, planta(.0085), .010, -.016, (0, .80, 1, .90), (0, .92, .5, 1), .01)
    # capellada: de la banda de goma a la boca de la caña, y la caña hasta 15 cm
    alto = .150; y = inter((0, .062), (.45, .070), (.8, .088), (1, .094)); b1 = con(boca(c, .052, .86), y); b1 = pegar(b1[None], H, HN, .004)[0]
    med = con(c * .985, .022); m2 = (med * .45 + b1 * .55); m2[:, 2] = inter((0, .045), (.5, .046), (.8, .050), (1, .060)); m2[:, :2] = m2[:, :2] * .5 + med[:, :2] * .5
    tob = [];
    for a in (.35, .7, 1): q = b1.copy(); q[:, 2] = y + (alto + inter((0, 0), (.5, -.004), (1, .012)) - y) * a; q[:, 0] = q[:, 0] - inter((0, 0), (1, .012)) * a; tob.append(pegar(q[None], H, HN, .0055 + .002 * a)[0])
    P = curva([con(c, .004), med, m2, b1, *tob], np.linspace(0, 6, 27)); P = sacar(suavizar(sacar(P, H, HN, .004), 6, fijas=(0,)), H, HN, .0038, 2); P = suavizar(P, 1, fijas=(0,)); A.grilla(P, (0, .78, 1, .22), True)
    # borde acolchado arriba
    A.tubo(P[-1], .0032, (0, .20, 1, .16), 6, True)
    # puntera de goma: casquete apenas por fuera de la capellada
    # cordones: siete cruces de ojal a ojal, apoyados sobre la capellada
    f = P.shape[0]; en = lambda j, i: P[np.clip(int(j), 0, f - 1), int(i) % (2 * M)]; fil = np.linspace(10, 25, 8)
    def nor(p): i = cerca(p, H); n = HN[i]; return n / (np.linalg.norm(n, axis=1)[:, None] + 1e-9)
    for k, j in enumerate(fil):
        w = 4.2 - k * .1
        for s in (1, -1):
            j2 = fil[min(k + 1, 7)] if k < 7 else j; t = np.linspace(-1, 1, 7); jj = j + (j2 - j) * (t * s + 1) / 2; ii = M + t * w; j0 = np.floor(jj).astype(int).clip(0, f - 2); i0 = np.floor(ii).astype(int); a, b = jj - j0, ii - i0
            p = ((1 - a) * (1 - b))[:, None] * P[j0, i0] + ((1 - a) * b)[:, None] * P[j0, i0 + 1] + (a * (1 - b))[:, None] * P[j0 + 1, i0] + (a * b)[:, None] * P[j0 + 1, i0 + 1]; n = nor(p); A.tubo(p + n * (.0022 + .0016 * (s > 0) * (1 - t[:, None] ** 2)), .0017, (.55, .93, .98, .97), 4)
            if k == 7: break
    # moño del cordón
    p0 = P[25, M]; n = nor(p0[None])[0]
    for s in (1, -1):
        t = np.linspace(0, 2 * np.pi, 11); l = p0 + n * .006 + np.outer(np.sin(t / 2) ** 1 * .026 * s, [0, 1, 0]) + np.outer(np.sin(t) * .006 - .010 * np.sin(t / 2), [0, 0, 1]) + np.outer(np.sin(t / 2), n) * .006; A.tubo(l, .0016, (.55, .93, .98, .97), 4)
        t = np.linspace(0, 1, 6); l = p0 + n * .006 + np.outer(t * .017 * s, [0, 1, 0]) + np.outer(-t ** 1.4 * .038, [0, 0, 1]) + np.outer(t * .010 + .006 * t, n); l = sacar(l[None], H, HN, .008)[0]; A.tubo(l, .0016, (.55, .93, .98, .97), 4)
    return terminar('botita', A)
def capellada(A, c, frente, alto, e, caja, filas=16, dentro=.80):
    b = pegar(con(boca(c, frente, dentro), alto)[None], H, HN, e)[0]; med = con(c, np.minimum(inter((0, .016), (.8, .012), (.93, .011), (1, .006)), alto * .4)); m2 = med * .5 + b * .5; m2[:, :2] = med[:, :2] * .62 + b[:, :2] * .38; m2[:, 2] = med[:, 2] + (b[:, 2] - med[:, 2]) * .62
    P = curva([con(c * .995, -.001), med, m2, b], np.linspace(0, 3, filas)); P = suavizar(sacar(P, H, HN, e), 5, fijas=(0, -1)); P = suavizar(sacar(P, H, HN, e, 2), 2, fijas=(0,)); P = sacar(P, H, HN, e * .7)
    for _ in range(8): P[-1] = P[-1] * .5 + (np.roll(P[-1], 1, 0) + np.roll(P[-1], -1, 0)) * .25
    A.grilla(P, caja, True); A.tubo(P[-1], .0011, (0, caja[3] - .015, 1, caja[3] - .03), 5, True); return P
def taco(A, c, g, piso, caja, atras=.0, ancho=.0055, alto_base=.0, prof=.05, bloque=False):
    """Taco: del asiento del talón (doblado) al piso, enderezado para que el juego lo doble con el pie."""
    s0 = c[:, 0].min(); n = 24; m = c[(c[:, 0] < s0 + prof)]; m = agrandar(cascara(np.vstack([m, [[s0 + prof, m[:, 1].min() * .7], [s0 + prof, m[:, 1].max() * .7]]])), -.0012); m = vuelta(m, n // 2); arriba = doblar(con(m, -.0035), g, g); cx = arriba[:, 0].min() + .010 + atras; w = arriba.copy(); u0 = m[:, 1].mean(); an = np.arctan2(m[:, 1] - u0, m[:, 0] - (s0 + prof / 2))
    f = lambda k: np.c_[cx + (.0055 if not bloque else prof * .42) + np.cos(an) * (ancho * (1.0 if not bloque else 1.05)), u0 + np.sin(an) * ancho * (1 if not bloque else .95), np.full(n, k)]
    alt = arriba[:, 2].mean() - piso; L_ = [arriba]
    for t in ((.18, .45, .75) if not bloque else (.3, .7)): r = (1 - t) ** (3.2 if not bloque else 1.6) * (1 if not bloque else .5); q = arriba * r + f(0) * (1 - r); q[:, 2] = arriba[:, 2] * (1 - t) + piso * t; L_.append(q)
    L_ += [f(piso + .004), f(piso)]; P = curva(L_, np.linspace(0, len(L_) - 1, 12)); P = enderezar(P, g); A.grilla(P, caja, True); A.tapa(P[-1], (.52, .92, 1, 1), False)
def fina(A, c, g, caja, caja2, e=.0032): suela(A, c, .0, -e, caja, caja2, .0)
def stiletto():
    """Zapato de salón: escote bajo, punta fina y taco fino de 8 cm."""
    g = np.radians(PIES['stiletto']); A = Malla(); c = planta(.0032, .60, .026, .14); capellada(A, c, .128, inter((0, .058), (.25, .046), (.6, .026), (.9, .032), (1, .036)), .0016, (0, .78, 1, .22))
    fina(A, c, g, (0, .80, 1, .90), (0, .92, .5, 1)); adel = doblar(con(c, -.0032), g, g); taco(A, c, g, adel[adel[:, 0] > .1][:, 2].min(), (0, .02, 1, .15)); return terminar('stiletto', A)
def tira(A, s, y, dy, ancho, caja, e=.0012, abierta=True):
    """Tira que cruza el pie: corte de la horma por el plano que pasa por (s, y) inclinado `dy`."""
    d = (H[:, 0] - s) - (H[:, 2] - .02) * dy; k = H[(abs(d) < .006) & (H[:, 0] > .03) & (H[:, 2] < .085)]; c = agrandar(cascara(k[:, 1:]), e); c = repartir(c, 240, True); i = c[:, 1].argmin(); c = np.roll(c, -i, 0); m = c[:, 1] > y; c = c[m] if abierta else np.vstack([c, c[:1]]); c = repartir(c, 25); l = np.c_[s + (c[:, 1] - .02) * dy, c]; t = np.gradient(c, axis=0); n = np.c_[np.zeros(25), t[:, 1], -t[:, 0]]; n /= np.linalg.norm(n, axis=1)[:, None]
    A.cinta(l, n, ancho, .0018, caja)
def sandalia():
    """Sandalia de plataforma de corcho con tiras y pulsera al tobillo."""
    g = np.radians(PIES['sandalia']); A = Malla(); c = planta(.0045, .12); n = len(c); fila = lambda y: np.array([doblar(con(c, 0) + [0, 0, 0], g, g)])[0]
    arriba = doblar(con(c, -.001), g, g); suelo = arriba[arriba[:, 0] > .1][:, 2].min() - .026; ab = arriba.copy(); ab[:, 2] = suelo; k = np.clip((.045 - arriba[:, 0]) / .06, 0, 1); ab[:, 0] += .012 * k
    # cuña de corcho: en el arco sube un poco del piso
    P = curva([arriba, arriba * .5 + ab * .5, ab], np.linspace(0, 2, 7)); w = st((c[:, 0] * .45 + TOB[1]) / np.hypot(1, .45) / .056 + .5)
    volver = lambda P: enderezar(P, g)
    A.grilla(volver(P), (0, .80, 1, .90)); A.tapa(volver(P)[-1], (0, .92, .5, 1), False)
    # plantilla: sigue la planta del pie, con un borde apenas levantado
    eje = (c + np.roll(c[::-1], 1, 0)) / 2; pl = F[F[:, 2] < .03]; X = []
    for k in np.linspace(0, .97, 9): q = c * (1 - k) + eje * k; X.append(con(q, [max(-.0005, min(.010, pl[((pl[:, :2] - w) ** 2).sum(1) < .016 ** 2][:, 2].min(initial=.02) - .0006)) for w in q]))
    X = np.array(X); X[0, :, 2] = X[1, :, 2] + .0015; X = suavizar(X, 3); A.grilla(X, (.52, .92, 1, 1), True, True); A.grilla(np.array([X[0], con(c, -.001)]), (0, .905, 1, .915), True, True)
    tira(A, .122, .002, -.10, .020, (.0, .22, 1, .30)); tira(A, .088, .004, -.25, .016, (0, .34, 1, .42)); 
    # talonera y pulsera al tobillo
    V, VN = de(v[I & (v[:, 1] < .16)]), B.n[:NB][I & (v[:, 1] < .16)]; VN = np.stack([VN @ D, VN @ LAT, VN[:, 1]], 1); k = F[(abs(F[:, 2] - .088) < .007) & (F[:, 0] < .06)]; r = agrandar(cascara(k[:, :2]), .0014); r = vuelta(r, 20); n_ = np.c_[r[:, 0] - r[:, 0].mean(), r[:, 1] - r[:, 1].mean(), np.zeros(40)]; n_ /= np.linalg.norm(n_, axis=1)[:, None]; l = pegar(con(r, .088 + .004 * np.cos(np.linspace(0, 2 * np.pi, 40, endpoint=False)))[None], V, VN, .0012)[0]; l = np.array([(np.roll(l, 1, 0) + l * 2 + np.roll(l, -1, 0)) / 4])[0]; A.cinta(np.vstack([l, l[:1]]), np.vstack([n_, n_[:1]]), .009, .0018, (0, .46, 1, .54))
    for s in (1, -1):
        t = np.linspace(0, 1, 12); l = np.c_[-.030 + .012 * t * 0, np.full(12, .024 * s), .002 + .086 * t]; l = pegar(l[None], H, HN, .0012)[0]; i = cerca(l, H); A.cinta(l, HN[i], .010, .0016, (0, .58, 1, .66))
    return terminar('sandalia', A)
def ojota():
    """Ojota de goma: planta gruesa y dos tiras que salen de entre los dedos."""
    A = Malla(); c = planta(.0055, .12); sube = con(c, -.0006); ab = con(c * [1, 1] * .985 + c.mean(0) * .015, -.0170); A.grilla(curva([sube, con(c, -.0015), con(c, -.0155), ab], np.linspace(0, 3, 9)), (0, .80, 1, .90)); A.tapa(ab, (0, .92, .5, 1), False); A.tapa(sube, (.52, .92, 1, 1), True)
    # Hueco entre el dedo gordo y el segundo: donde el pie es más bajo a esa altura
    k = F[(abs(F[:, 0] - (BOLA + .030)) < .004) & (F[:, 2] > .004)]; uu = np.arange(-.034, .004, .002); alto_ = [k[abs(k[:, 1] - u) < .003][:, 2].max(initial=0) for u in uu]; u0 = uu[int(np.argmin(alto_[3:-3])) + 3]; s0 = BOLA + .020
    A.tubo(np.array([[s0 + .010, u0, -.001], [s0 + .008, u0, .010], [s0 + .002, u0, .021]]), .0028, (.0, .60, .3, .66))
    for q, s1 in ((-1, .040), (1, .030)):
        borde = c[(abs(c[:, 0] - s1) < .012) & (c[:, 1] * q > 0)].mean(0); t = np.linspace(0, 1, 26); l = np.c_[s0 + (s1 - s0) * t ** 1.15, u0 + (borde[1] - u0) * st(t * .9 + .05), .024 + .055 * np.sin(np.pi * t) ** .8 * (1 - t * .2)]; l[-1, 2] = -.002; m = l[:, 2] > -9; l[2:-3] = pegar(l[2:-3][None], H, HN, .0015)[0]
        for _ in range(6): l[1:-1] = l[1:-1] * .5 + (l[:-2] + l[2:]) * .25; l[2:-3] = sacar(l[2:-3][None], H, HN, .0012)[0]
        n = HN[cerca(l, H)]
        for _ in range(6): n[1:-1] = n[1:-1] * .5 + (n[:-2] + n[2:]) * .25
        n /= np.linalg.norm(n, axis=1)[:, None]; A.cinta(l, n, np.interp(t, [0, .25, .7, 1], [.006, .014, .017, .013]), .0022, (0, .22 if q > 0 else .34, 1, .30 if q > 0 else .42))
    return terminar('ojota', A)
PIES = {'stiletto': 38, 'sandalia': 24}
if __name__ == '__main__':
    for f in (botita, stiletto, sandalia, ojota):
        if not SOLO or f.__name__ in SOLO:
            p, t = f()
            if os.environ.get('VER'):  # malla ya doblada, con el pie, para mirarla sin abrir el juego
                w, g = os.environ['VER'], np.radians(PIES.get(f.__name__, 0))
                def pose(p):
                    iz = p[:, 0] > 0; e = np.where(iz, 1, -1)[:, None] ** np.array([1, 0, 0]); r = doblar(de(p * e), g, g); r = O + r[:, :1] * D + r[:, 1:2] * LAT + r[:, 2:] * [0, 1, 0]; return np.where(p[:, 1:2] < .16, r * e, p)
                pose(p).astype('f4').tofile(f'{w}/{f.__name__}.pos'); t.astype('u4').tofile(f'{w}/{f.__name__}.tri'); pose(B.v).astype('f4').tofile(f'{w}/{f.__name__}.cuerpo')
    json.dump(B.indice, open(f'{F3}/indice.json', 'w'), separators=(',', ':'))
