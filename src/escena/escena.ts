import * as THREE from 'three';
import { Cuerpo, NB } from '../cuerpo/cuerpo.ts';
import { cambiar, DIRECTAS, geometria, igual, valor, type Directa, type Forma } from '../cuerpo/controles.ts';
import type { Indice } from '../nucleo/binario.ts';
import { type Personaje, type Tatuaje } from '../nucleo/estado.ts';
import { bajoSombrero } from '../pelo/sombrero.ts';
import { lineaDe, obstaculoDe, Pelo, type Obstaculo, type Pinza, type Trozo } from '../pelo/pelo.ts';
import { leerMapa, mismaForma, SECTORES, type Peinado } from '../pelo/peinado.ts';
import { Peluquero, type Resultado } from '../pelo/peluquero.ts';
import { Caidos } from '../render/caidos.ts';
import { Cuero } from '../render/cuero.ts';
import { Grilla } from '../cuerpo/grilla.ts';
import type { Ancla } from '../pintura/desplegar.ts';
import { centroDe, JOYAS, ladoDe, lugarDe, nueva, sosteniendo, type Joya } from '../joyas/joyas.ts';
import { puntoDe, type Entorno } from '../joyas/lazo.ts';
import { Joyero } from './joyero.ts';
import { Posador, type Vestuario } from './posador.ts';
import { AJENAS } from '../marcas/material.ts';
import { calcar } from '../marcas/calco.ts';
import { LOGOS } from '../marcas/marcas.ts';
import { soltarLogos } from '../render/logos.ts';
import { Costura } from '../prendas/costura.ts';
import { preparar, type Pedido } from '../prendas/preparar.ts';
import { Capas, EN_SU_LUGAR, type Prenda, type Logo, type Puesta, type Tela } from '../prendas/prenda.ts';
import { validarPuestas, arreglo, bajoOtras, PRENDAS, seVe, telaDe, TELAS, conForma, conTela, enSuLugar, pieDe, type FichaPrenda } from '../prendas/vestir.ts';
import { alturas, materialPrevio, ponerTelas, unirTelas } from '../render/telas.ts';
import { meter } from '../prendas/meter.ts';
import { soltarEstampas } from '../render/estampas.ts';
import { Relieve } from '../render/relieve.ts';
import { Decorado } from './decorado.ts';
import type { Fluidez } from '../nucleo/gustos.ts';
import { fragmento, fragmentoFinal, fragmentoPiso, vertice, verticeFinal } from '../render/shaders.ts';
import { claveDetalles, entonar, ponerOjos, ponerPiel, unirRasgos } from '../render/rasgos.ts';
import { Dibujos } from '../render/dibujos.ts';
import { Tinta } from '../render/tinta.ts';
import { Maquillaje, pestanas, ponerLabios, unirMaquillaje } from '../render/maquillaje.ts';
import { Manicura } from '../render/unas.ts';
import { POR_UNA } from '../unas/malla.ts';
import { enBrazo } from '../pose/esqueleto.ts';
import { atraer, separada, Silueta, type Guia } from './guia.ts';

// Los colores se eligen y se mezclan tal como se ven en pantalla, como en una ilustración.
THREE.ColorManagement.enabled = false;
export type Vista = 'frente' | 'espalda' | 'izquierda' | 'derecha' | 'arriba' | 'abajo' | 'cara' | 'manos' | 'pies' | 'pelo';
export type Seleccion = { tipo: 'prenda'; id: string } | { tipo: 'logo'; id: string; n: number } | { tipo: 'tatuaje'; n: number } | { tipo: 'joya'; n: number } | null;
export const FICHAS = PRENDAS;
const FIJAS = { ojos: { modo: 'OJO', zona: 0.88 }, pestanas: { modo: 'RECORTE', zona: 0.96 } } as const;
interface Pieza { prenda: Prenda; malla: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; relieve?: Relieve; /** Prendas que había debajo al dibujar el relieve. */ sobre?: string; /** Ya tuvo un cálculo completo. */ lista?: boolean; previa?: THREE.Mesh; /** Arreglo con el que se ajustó. */ hechura?: string; /** Logos ya apoyados: lugar, radio y ajuste de la tela. */ calcos: string[]; ajuste: number }
/** Lo que cambia la forma de una prenda, además de su lugar. */
const hechura = (q: Puesta) => { const a = arreglo(q); return `${a.calce}|${a.arremangue}|${a.tela}|${seVe(a)}`; };
const RADIO = 0.62, LEJOS = 0.5;
/** Lo que está usando la peluquería. `radio` y `peine` en metros. */
export interface Salon { herramienta: 'tijera' | 'maquina' | 'degrade' | 'entresacar' | 'navaja' | 'pinza' | 'crecer' | 'girar'; radio: number; peine: number; espejo: boolean; /** La tijera corta también lo que tapa el cuerpo. */ todo: boolean; /** La máquina, la entresacadora y la navaja toman la zona entera. */ zona: boolean; /** Cuánto saca cada pasada. */ fuerza: number; /** Lo que deja el degradé en el nacimiento. */ piso: number; /** El degradé va alrededor de toda la cabeza. */ vuelta: boolean; /** En vez de degradar, empareja escalones. */ difumina: boolean; apartadas: readonly Pinza[] }
export type SuenaPelo = 'tijera' | 'corte' | 'navaja' | 'maquina' | 'zumba' | 'calla';
export interface GestoPelo { puntos: [number, number][]; x: number; y: number; /** Radio del pincel, o 0 con la tijera. */ r: number; dedo: boolean; colas: [number, number][] }
export type VistaPelo = 'frente' | 'izquierda' | 'derecha' | 'espalda' | 'arriba';
export interface Avisos { seleccion(s: Seleccion): void; logo(id: string, n: number, l: Partial<Logo>): void; puesta(id: string, p: Puesta): void; tatuaje(n: number, t: Partial<Tatuaje>): void; joya(n: number, j: Partial<Joya>): void; quitarJoya(n: number): void; quitarTatuaje(n: number): void; quitar(id: string): void; forma(f: Forma): void; zona(z: string | null): void; alto(m: number): void; /** Trazo de la tijera o pincel de la peluquería, en píxeles del lienzo. */ gesto(g: GestoPelo | null): void; /** Lo cortado, al soltar. */ corte(r: Resultado): void; /** Algo no se pudo hacer. */ sinEfecto(que: 'corte' | 'crecer' | 'pelo' | 'maquina' | 'tapado' | 'atado' | 'maximo' | 'puntas' | 'corto' | 'parejo'): void; pinza(z: Pinza): void; /** Sonido de una herramienta. `zumba` y `calla`: la máquina, mientras está apoyada. */ suena(que: SuenaPelo): void; mechon(raiz: [number, number, number] | null): void; /** Referencias mientras se acomoda una prenda. */ guia(g: Guia | null): void }

/** Milisegundos por cuadro: la meta es 30 por segundo, así que recién más lento que eso se resigna imagen. */ const LENTO = 36;
/** Con el «2» se olvida lo aprendido cuando la meta era 60. */ const CLAVE_NIVEL = 'avatar-nivel2', nivelGuardado = (): string => { try { return localStorage.getItem(CLAVE_NIVEL) ?? '0'; } catch { return '0'; } };
export class Escena {
  private render: THREE.WebGLRenderer; private escena = new THREE.Scene(); private grupo = new THREE.Group();
  private camara = new THREE.PerspectiveCamera(24, 1, 0.1, 100); private destino: THREE.WebGLRenderTarget; private final: THREE.ShaderMaterial;
  private cuadro = new THREE.Scene(); private camaraCuadro = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private observador: ResizeObserver;
  private pedido = 0; private antes = 0; private sucio = { cuerpo: true, ropa: true, pelo: true, tinta: true, tinte: false, joyas: true, unas: true, cara: true };
  cuerpo!: Cuerpo; private capas = new Capas(); private pelo!: Pelo; private tinta!: Tinta; private dibujos!: Dibujos; private piezas = new Map<string, Pieza>(); private piel!: Pieza['malla']; private melena!: Pieza['malla']; private joyero!: Joyero; private maquillaje = new Maquillaje(); private manicura!: Manicura; private posador!: Posador;
  private texturas = new Map<string, THREE.Texture>(); private indice!: Indice; private piso!: THREE.Mesh; private pj: Personaje | null = null; private pendientes = new Set<string>();
  // Cámara: giro de plataforma, altura (-90° nadir, 90° cenital), distancia y punto de mira
  private cam = { giro: 0, alto: 0, dist: 5, y: 0.9, x: 0 }; private meta = { ...this.cam }; private vel = 0; private animando = false; private vista_: Vista = 'frente';
  seleccion: Seleccion = null; iman = false; /** Mostrar la silueta del lugar ideal mientras se acomoda. */ guiar = true; readonly tiempos = { cuerpo: 0, ropa: 0, pelo: 0, joyas: 0, tinta: 0, dibujo: 0, cuadros: 0, programas: 0 };
  private punteros = new Map<number, { x: number; y: number }>(); private gesto: { modo: 'girar' | 'mover' | 'moldear' | 'pintar' | 'pelo'; eje?: 'x' | 'y'; f0?: Forma; signo?: number; x0: number; y0: number; /** Del puntero al centro de la prenda. */ ox?: number; oy?: number; movio: boolean; x: number; y: number; t: number } | null = null; private pinza = 0; private pinzaY = 0; private pinzaX = 0;
  private vivo = true; private costura!: Costura; private decorado = new Decorado(() => this.pedir());

  constructor(private lienzo: HTMLCanvasElement, private avisos: Avisos, private leer: () => Personaje) {
    this.render = new THREE.WebGLRenderer({ canvas: lienzo, alpha: true, antialias: false, powerPreference: 'high-performance' });
    this.render.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.destino = Escena.lienzoDe(4, 4, 4);
    this.final = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: verticeFinal, fragmentShader: fragmentoFinal, depthTest: false, blending: THREE.NoBlending,
      uniforms: { tColor: { value: this.destino.textures[0] }, tLinea: { value: this.destino.textures[1] }, tProf: { value: this.destino.depthTexture }, paso: { value: new THREE.Vector2() }, cerca: { value: this.camara.near }, lejos: { value: this.camara.far }, trozo: { value: new THREE.Vector4(1, 1, 0, 0) }, ...this.decorado.u } });
    this.cuadro.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.final)); this.escena.add(this.grupo); this.grupo.add(this.decorado.malla);
    this.observador = new ResizeObserver(this.medir); this.observador.observe(lienzo);
    lienzo.addEventListener('pointerdown', this.abajo); lienzo.addEventListener('pointermove', this.mover); lienzo.addEventListener('pointerup', this.arriba); lienzo.addEventListener('pointercancel', this.arriba); lienzo.addEventListener('pointerleave', this.salir); lienzo.addEventListener('wheel', this.rueda, { passive: false });
  }

  // ---------- Carga ----------
  async cargar(ruta: string): Promise<void> {
    this.ruta = ruta; const bin = async (n: string) => { const r = await fetch(`${ruta}/${n}`); if (!r.ok) throw new Error(`${n}: ${r.status}`); return r.arrayBuffer(); }; this.bin = bin;
    this.indice = JSON.parse(new TextDecoder().decode(await bin('indice.json'))) as Indice;
    const [datos] = await Promise.all([bin(this.indice.cuerpo.archivo), ...['piel', 'pelo'].map((n) => this.textura(n))]);
    this.cuerpo = new Cuerpo(datos, this.indice.cuerpo); const c = this.cuerpo; this.posador = new Posador(c, this.indice.cuerpo.huesos); this.costura = new Costura(c, datos, this.indice.cuerpo);
    this.pelo = new Pelo(c); this.dibujos = new Dibujos(ruta, () => { this.sucio.tinta = true; this.pedir(); }); this.tinta = new Tinta(c, this.dibujos);
    const n = c.mapa.length, col = new Uint8Array(n * 4), canon = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const v = c.mapa[i]; for (let k = 0; k < 4; k++) col[i * 4 + k] = c.color[v * 4 + k]; for (let k = 0; k < 3; k++) canon[i * 3 + k] = c.base[v * 3 + k]; if (c.pesos[v * 6] + c.pesos[v * 6 + 1] + c.pesos[v * 6 + 2] + c.pesos[v * 6 + 3] > 100) canon[i * 3 + 2] = 3; /* los brazos no llevan segunda piel */ }
    const g = this.geometria(n, c.uv, c.tri); g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); g.setAttribute('canon', new THREE.BufferAttribute(canon, 3));
    this.piel = new THREE.Mesh(g, this.material('PIEL', 0.2, 'piel', THREE.FrontSide));
    let by = 0, bz = -9; for (let i = 0; i < NB; i++) { const y = c.base[i * 3 + 1], z = c.base[i * 3 + 2]; if (y > 1.2 && y < 1.4 && Math.abs(c.base[i * 3]) < 0.15 && z > bz) { bz = z; by = y; } }
    const u = this.piel.material.uniforms; (u.interior.value as THREE.Vector4).set(by - 0.075, by + 0.04, 0.8, 0.99); u.tinta.value = this.tinta.destino.texture;
    const p = this.pelo, gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); gp.setAttribute('normal', new THREE.BufferAttribute(p.normal, 3)); gp.setAttribute('uv', new THREE.BufferAttribute(p.uv, 2)); gp.setAttribute('color', new THREE.BufferAttribute(p.color, 4, true)); gp.setIndex(new THREE.BufferAttribute(p.tri, 1)); for (const k of ['position', 'normal', 'uv', 'color']) (gp.getAttribute(k) as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    this.melena = new THREE.Mesh(gp, this.material('PELO', 0.6, 'pelo', THREE.DoubleSide)); this.caidos = new Caidos(this.melena.material); this.grupo.add(this.caidos.malla);
    this.piso = new THREE.Mesh(new THREE.CylinderGeometry(RADIO, RADIO, 0.05, 72, 1).translate(0, -0.0255, 0), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vertice, fragmentShader: fragmentoPiso, blending: THREE.NoBlending, side: THREE.DoubleSide, uniforms: { desdeAbajo: { value: 0 }, radio: { value: RADIO }, capa: { value: 0 }, soloSombra: { value: 0 }, pies: { value: new THREE.Vector4() }, huesos: { value: null }, posa: { value: 0 } } }));
    this.joyero = new Joyero(this.material('JOYA', 0.845, 'piel', THREE.DoubleSide)); this.joyero.malla.material.uniforms.textura.value = 0; this.grupo.add(this.joyero.malla);
    this.manicura = new Manicura(this.material('UNA', 0.2, 'piel', THREE.DoubleSide)); this.grupo.add(this.manicura.malla);
    for (const m of [this.piel, this.melena, this.piso]) { m.frustumCulled = false; this.grupo.add(m); }
    await Promise.all([...Object.keys(FIJAS).map((id) => this.pieza(id)), ...[this.piel, this.melena, this.piso, this.cuadro, ...this.tinta.moldes(), ...this.maquillaje.moldes()].map((o) => this.compilar(o))]);
    this.vista('frente'); Object.assign(this.cam, this.meta);
  }
  /** Arma los programas de dibujo sin frenar la pantalla: en Windows cada uno puede tardar segundos, y si no se hace antes se paga al dibujar. */
  private async compilar(o: THREE.Object3D): Promise<void> { const t = performance.now(); /* si la placa se reinicia, nunca avisa: a los 15 s se sigue igual */ await Promise.race([this.render.compileAsync(o, this.camara, this.escena), new Promise((f) => setTimeout(f, 15000))]); this.tiempos.programas += performance.now() - t; }
  private moldesDeDibujo: THREE.Mesh[] = []; private relieveDeMuestra = new Relieve();
  /** Con el juego ya abierto, deja listos los programas que va a pedir la primera prenda de cada clase, el primer accesorio y el primer logo. */
  async preparar(): Promise<number> {
    if (!this.moldesDeDibujo.length) {
      const telas = [['TALLER'], [], ['TALLER', 'ZAPATO'], ['TALLER', 'LOGOS'], ['LOGOS']].map((d) => { const m = this.material('TELA', 0, 'piel', THREE.DoubleSide); for (const k of d) m.defines![k] = ''; return m; });
      // El programa depende también de que la malla tenga normales: la de las joyas está vacía hasta que se pone una
      for (const m of [...telas, ...this.joyero.materiales]) this.moldesDeDibujo.push(new THREE.Mesh(this.geometria(3, new Float32Array(6), new Uint16Array([0, 1, 2])), m));
      this.moldesDeDibujo.unshift(...this.relieveDeMuestra.moldes());
    }
    const t = performance.now(); const [a, b, c, ...resto] = this.moldesDeDibujo; /* el relieve y la tela común van juntos y primero: los pide casi cualquier prenda */ for (const l of [[a, b, c], ...resto.map((o) => [o])]) { if (!this.vivo) break; await Promise.all(l.map((o) => this.compilar(o))); } return performance.now() - t;
  }
  private apilado = 0; private hecho: { q: Puesta; capas: Capas; /** Colocada con el cálculo rápido. */ apurado: boolean }[] = [];
  private borrador = false; private reloj = 0; private cuerpoEnBorrador = false;
  private apurar(): void { this.borrador = true; clearTimeout(this.reloj); this.reloj = 0; }
  /** Cálculo completo cuando no hubo cambios por un instante. */
  private rematar = () => { this.reloj = 0; if (this.gesto && this.gesto.modo !== 'girar' && this.gesto.movio) { this.reloj = window.setTimeout(this.rematar, 200); return; } this.borrador = false; if (this.cuerpoEnBorrador) this.sucio.cuerpo = true; this.sucio.ropa = this.sucio.pelo = this.sucio.joyas = true; const n = this.hecho.findIndex((h) => h.apurado); if (n >= 0) this.hecho.length = n; this.pedir(); };
  private anclaPelo: [number, number] = [0, 0];
  private ruta = ''; private bin!: (n: string) => Promise<ArrayBuffer>;
  private async textura(n: string): Promise<THREE.Texture> {
    const t = await new THREE.TextureLoader().loadAsync(`${this.ruta}/${n}.webp`); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; this.texturas.set(n, t); return t;
  }
  private geometria(n: number, uv: Float32Array, tri: Uint16Array): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(); for (const [k, m] of [['position', 3], ['normal', 3], ['canon', 3]] as const) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * m), m));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 4).fill(1), 4)); g.setAttribute('zonaV', new THREE.BufferAttribute(new Uint8Array(n), 1, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(tri, 1)); return g;
  }
  private material(modo: string, zona: number, mapa: string, lados: THREE.Side): THREE.ShaderMaterial {
    const C = (c: string) => ({ value: new THREE.Color(c) });
    return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vertice, fragmentShader: fragmento, side: lados, blending: THREE.NoBlending, defines: { [modo]: '' }, uniforms: {
      mapa: { value: this.texturas.get(mapa) }, tinta: { value: null }, relieve: { value: null }, hayRelieve: { value: 0 }, fuerza: { value: 0 }, difuso: { value: 0 }, base: C('#1c1210'), base2: C('#ffffff'), seleccion: C('#000000'), labios: C('#c4504a'), parpado: C('#4a2a22'),
      interior: { value: new THREE.Vector4() }, corona: { value: new THREE.Vector4(9, 0, 0.5, 0) }, linea: { value: new Array(10).fill(9) }, cuero: { value: this.cuero.textura }, cobertura: { value: new Array(8).fill(0) }, pelos: { value: SECTORES.map(() => new THREE.Color()) }, zona: { value: zona }, satinado: { value: 1 }, textura: { value: 1 }, capa: { value: 0 }, giroCuerpo: { value: this.grupo.matrixWorld }, ...this.posador.u, ...(modo === 'TELA' ? unirTelas() : {}), ...(modo === 'PIEL' || modo === 'OJO' ? unirRasgos() : {}), ...(modo === 'PIEL' ? unirMaquillaje() : {}), ...(modo === 'RECORTE' ? { umbral: { value: 0.4 } } : {}) } });
  }
  /** Dibujo de una prenda cargada por quien juega. */
  private dibujoAjeno(id: string, c: CanvasImageSource | null): void { const t = new THREE.Texture(c as HTMLCanvasElement); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; this.texturas.set(id, t); }
  /** Saca una prenda de la memoria, para volver a leerla si cambió. */
  soltarPieza(id: string): void { this.costura?.olvidar(id);
    const z = this.piezas.get(id); if (!z) return; this.grupo.remove(z.malla); z.malla.geometry.dispose(); z.malla.material.dispose(); (z.previa?.material as THREE.Material | undefined)?.dispose(); z.relieve?.liberar(); this.texturas.get(id)?.dispose(); this.texturas.delete(id); this.piezas.delete(id); this.hecho.length = 0; this.sucio.ropa = this.sucio.cuerpo = true; this.pedir();
  }
  /** Foto de una prenda sola, esté puesta o no. */
  async fotoDe(id: string, w = 160, h = 200): Promise<string> { const p = this.pj!, q = p.puestas.find((k) => k.id === id); await this.aplicar({ ...p, puestas: validarPuestas([{ ...EN_SU_LUGAR, id, color: q?.color }]) }); const f = this.miniatura(w, h, id); await this.aplicar(p); return f; }
  /** Lo que hace falta para armar una prenda. */
  private async encargo(id: string): Promise<Pedido> { const aj = AJENAS.get(id), f = FICHAS.get(id), entrada = aj?.entrada ?? (f?.hechura || f?.zapato ? undefined : this.indice.piezas[id]); return { hechura: aj ? undefined : f?.hechura, zapato: aj ? undefined : f?.zapato, entrada, bin: aj?.bin ?? (entrada && (await this.bin(entrada.archivo))), corte: !!f?.corte }; }
  /** La prenda ya está dibujada sobre el cuerpo. */ seVe(id: string): boolean { const z = this.piezas.get(id); return !!z?.lista && z.malla.visible; }
  /** Vuelve recién cuando la placa terminó todo lo pedido. Solo para medir: frena la pantalla. */ vaciarPlaca(): void { const g = this.render.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); }
  /** No queda nada por calcular. */ quieta(): boolean { return !this.pendientes.size && !this.borrador && !this.reloj && !Object.values(this.sucio).some(Boolean); }
  /** El puntero está sobre la prenda en el ropero: se va preparando. */
  adelantar(id: string): void { if (this.costura && FICHAS.has(id) && !this.piezas.has(id) && !this.pendientes.has(id)) this.costura.adelantar(id, () => this.encargo(id)); }
  /** Las prendas se bajan recién cuando se usan. */
  private async pieza(id: string): Promise<void> {
    if (this.piezas.has(id) || this.pendientes.has(id)) return; this.pendientes.add(id);
    const aj = AJENAS.get(id), F = FICHAS.get(id), cosida = !!F?.hechura, zapato = !!F?.zapato; if (!aj && !cosida && !zapato && !this.indice.piezas[id]) { this.pendientes.delete(id); this.sucio.ropa = true; this.pedir(); return; }
    const pedido = () => this.encargo(id), [hecha] = await Promise.all([id in FIJAS ? pedido().then((q) => preparar(q, this.cuerpo)) : this.costura.pedir(id, pedido), id === 'ojos' || cosida || zapato ? null : aj ? this.dibujoAjeno(id, aj.dibujo) : this.textura(id)]); if (!this.vivo) return; if (aj && AJENAS.get(id) !== aj) { this.pendientes.delete(id); return this.pieza(id); }
    const { prenda, marca, zona } = hecha, f = FIJAS[id as keyof typeof FIJAS], n = [...FICHAS.keys()].indexOf(id);
    const malla = new THREE.Mesh(this.geometria(prenda.mapa.length, prenda.uv, prenda.tri), f ? this.material(f.modo, f.zona, id, f.modo === 'OJO' ? THREE.FrontSide : THREE.DoubleSide) : this.material('TELA', 0.28 + (n % 25) * 0.0235, id, THREE.DoubleSide));
    malla.frustumCulled = false; malla.name = id; const q: Pieza = { prenda, malla, calcos: [], ajuste: 0 }; const ficha = FICHAS.get(id);
    if (aj) malla.material.defines!.PROPIA = ''; if (cosida || zapato) malla.material.defines!.TALLER = ''; if (zapato) malla.material.defines!.ZAPATO = '';
    if (ficha) { const u = malla.material.uniforms; prenda.pano = !ficha.corte && conTela(ficha); prenda.rigida = !!ficha.rigida; u.fuerza.value = ficha.relieve; u.difuso.value = ficha.difuso; u.textura.value = ficha.textura;
      const g = malla.geometry, m = prenda.mapa, cos = new Float32Array(m.length * 4); for (let i = 0; i < m.length; i++) { cos[i * 4] = prenda.molde.orilla[m[i]]; cos[i * 4 + 1] = prenda.molde.manga[m[i]]; if (marca) { cos[i * 4 + 2] = marca.zona[i] / 10; cos[i * 4 + 3] = marca.filo[m[i]]; } else if (zona) { const z = zona[i]; cos[i * 4 + 1] = z === 1 ? 1 : -1; cos[i * 4 + 2] = [0, 0, 0.8, 0.27, 0.4][z]; } }
      g.setAttribute('tela', new THREE.BufferAttribute(prenda.molde.tela, 4)); g.setAttribute('costura', new THREE.BufferAttribute(cos, 4)); alturas(prenda, u);
      const previa = (q.previa = new THREE.Mesh(g, materialPrevio(malla.material))); previa.frustumCulled = previa.visible = false; previa.name = id; malla.add(previa);
      if (ficha.relieve) { q.relieve = new Relieve(); u.relieve.value = q.relieve.destino.texture; } }
    await this.compilar(malla); if (!this.vivo) return; if (aj && AJENAS.get(id) !== aj) { this.pendientes.delete(id); return this.pieza(id); }
    this.piezas.set(id, q); this.pendientes.delete(id); this.grupo.add(malla); /* Una prenda nueva no cambia el cuerpo: si lo moldea, ya se pidió al ponerla */ if (f) this.sucio.cuerpo = true; else { this.sucio.ropa = true; /* aparece enseguida con el cálculo rápido y se afina un instante después */ if (this.vGeo && !this.reloj) this.apurar(); } this.pedir();
  }

  // ---------- Estado ----------
  async aplicar(p: Personaje): Promise<void> {
    const a = this.pj; this.pj = p; const cambio = <K extends keyof Personaje>(k: K) => !a || a[k] !== p[k];
    const moldes = (x: Personaje | null) => x?.puestas.map((q) => (this.enSuLugar(q) && (FICHAS.get(q.id)?.molde || FICHAS.get(q.id)?.forma || FICHAS.get(q.id)?.pie) ? q.id : '')).filter(Boolean).join();
    const malla = cambio('cuerpo') && (!a || !igual(geometria(a.cuerpo), geometria(p.cuerpo)));
    const manos = JSON.stringify(sosteniendo(p.joyas, this.cuerpo)); if (malla || moldes(a) !== moldes(p) || manos !== this.manos) {
      this.manos = manos;
      this.sucio.cuerpo = true;
      // Barra en movimiento: borrador rápido. El reposo se cuenta desde que se terminó de dibujar, no desde el cambio:
      // así una computadora lenta también lo aprovecha
      if (a) this.apurar();
    }
    if (cambio('puestas')) { this.sucio.ropa = true; if (a && a.puestas.length === p.puestas.length) this.apurar(); }
    if (cambio('joyas')) { this.sucio.joyas = true; if (a && a.joyas.length === p.joyas.length) this.apurar(); }
    if (cambio('pelo')) { if (a && !this.sucio.pelo && mismaForma(a.pelo, p.pelo)) this.sucio.tinte = true; else this.sucio.pelo = true; }
    const clave = claveDetalles(p); if (cambio('tatuajes') || clave !== this.clave) { this.sucio.tinta = true; this.clave = clave; }
    const u = this.piel.material.uniforms; ponerPiel(u, p); const ojos = this.piezas.get('ojos'); if (ojos) ponerOjos(ojos.malla.material.uniforms, p); ponerLabios(u, p); this.pintarPestanas(); if (cambio('maquillaje') || cambio('piel')) this.sucio.cara = true; if (cambio('unas') || cambio('piel')) this.sucio.unas = true; (u.base.value as THREE.Color).set(p.piel); (u.parpado.value as THREE.Color).set(entonar(p.piel, 0.52, 0.36, 0.34));
    if (cambio('pelo')) this.ponerCuero(p.pelo);
    this.pedir(); await Promise.all(p.puestas.map((q) => this.pieza(q.id)));
  }
  /** Máscara de pestañas: color, volumen (menos recorte) y largo (cada pelo se estira desde el párpado). */
  private largoPestana = 0;
  private pintarPestanas(): void {
    const z = this.piezas.get('pestanas'); if (!z || !this.pj) return; const q = pestanas(this.pj), u = z.malla.material.uniforms; (u.base.value as THREE.Color).set(q.color); u.umbral.value = 0.4 - q.volumen * 0.27; if (q.largo !== this.largoPestana) { this.largoPestana = q.largo; if (z.lista) this.estirarPestanas(z); }
  }
  private raizPestana: Int32Array | null = null;
  /** Cada pelo crece desde su propia raíz, que es el punto más hundido de su columna en la textura. */
  private estirarPestanas(z: Pieza): void {
    const q = z.prenda, B = q.canon, n = q.mapa.length; if (!this.raizPestana) { this.raizPestana = new Int32Array(q.cantidad).fill(-1); for (let i = 0; i < n; i++) { const v = q.mapa[i]; let m = v; for (let j = 0; j < n; j++) { const w = q.mapa[j]; if (Math.abs(q.uv[j * 2] - q.uv[i * 2]) < 0.015 && q.uv[j * 2 + 1] > 0.6 === q.uv[i * 2 + 1] > 0.6 && B[w * 3] * B[v * 3] > 0 && B[w * 3 + 2] < B[m * 3 + 2]) m = w; } this.raizPestana[v] = m; } }
    const P = q.pos, V = q.vista, k = 1 + this.largoPestana; for (let v = 0; v < q.cantidad; v++) { const r = this.raizPestana[v]; for (let e = 0; e < 3; e++) V[v * 3 + e] = r < 0 ? P[v * 3 + e] : P[r * 3 + e] + (P[v * 3 + e] - P[r * 3 + e]) * k; } this.subir(z, V);
  }
  /** Lo que se pinta sobre el cráneo: línea de nacimiento, rapado y raya. */
  private cuero = new Cuero(() => this.pelo.raices);
  private ponerCuero(q: Peinado): void {
    this.cuero.pintar(leerMapa(q.mapa));
    const u = this.piel.material.uniforms, w = this.melena.material.uniforms, afro = SECTORES.some((s) => (q.sectores[s].patron ?? q.fibra.patron) > 8 || q.sectores[s].forma === 'afuera'); u.linea.value = lineaDe(q.nacimiento);
    u.cobertura.value = SECTORES.map((s) => { const l = q.sectores[s].largo; return l < 0.0005 ? 0 : q.hileras.dibujo !== 'no' && q.hileras.zona !== 'adelante' ? 0.5 : q.atados.some((a) => a.forma === 'nudo') ? 0.42 : q.tejido !== 'suelto' ? 0.7 : l < 0.006 ? 0.42 + (l / 0.006) * 0.4 : 0.96; }); SECTORES.forEach((s, i) => (u.pelos.value as THREE.Color[])[i].set((q.sectores[s].tinte ?? q.tinte).raiz));
    (u.corona.value as THREE.Vector4).set((q.atados.some((a) => a.toma === 'todo') && !q.atados.some((a) => a.par && a.toma === 'todo' && a.forma !== 'nudo')) || q.hileras.dibujo !== 'no' || q.cresta || (afro && !q.atados.length) || q.sectores.coronilla.largo < 0.09 || q.sectores.flequilloC.forma !== 'cortina' ? 9 : q.raya * 0.05, q.degrade, q.fibra.brillo, q.cresta); (w.corona.value as THREE.Vector4).z = q.fibra.brillo;
  }
  private ropaGrilla = new Grilla();
  /** Las prendas puestas, juntas, como superficie contra la que cae el pelo. */
  private obstaculo(): Obstaculo | null {
    return obstaculoDe(this.pj!.puestas.filter((q) => FICHAS.get(q.id)?.capa === 'exterior').map((q) => this.piezas.get(q.id)?.prenda).filter((q) => !!q), this.cuerpo, this.ropaGrilla);
  }
  private enSuLugar(q: Puesta): boolean { return enSuLugar(q); }
  /** Ajusta la prenda al cuerpo si cambió el cuerpo, el calce, la tela o el arremangue. */
  private entallar(z: Pieza, q: Puesta): void {
    const l = this.pj!.puestas, n = l.findIndex((x) => x.id === q.id), b = n < 0 ? { tope: 1, cintura: null } : bajoOtras(l, n), arriba = b.cintura ? this.piezas.get(b.cintura)?.prenda : undefined;
    const k = `${hechura(q)}|${Math.min(arreglo(q).calce, b.tope)}|${arriba ? b.cintura : ''}`; if (z.hechura === k || (this.borrador && z.hechura === k + '~')) return; /* lo ya hecho entero también sirve en borrador */ z.hechura = this.borrador ? k + '~' : k; const a = arreglo(q), f = FICHAS.get(q.id)!;
    z.ajuste++; z.prenda.ajustar(this.cuerpo, f.tela.asentar, f.corte, { calce: Math.min(a.calce, b.tope), metida: arriba?.techo(this.cuerpo), arremangue: a.arremangue, cuerpoTela: TELAS.get(a.tela)!.cuerpo }, this.borrador); if (conTela(f) && !this.borrador) (z.malla.geometry.getAttribute('tela') as THREE.BufferAttribute).needsUpdate = true;
  }
  /** Apoya cada logo sobre la tela. Mientras una barra se mueve, los que ya estaban acompañan a la prenda sin recalcularse. */
  private apoyar(z: Pieza, q: Puesta): void {
    const g = z.malla.geometry, n = z.prenda.mapa.length, l = arreglo(q).logos; if (!l.length) return;
    if (!g.getAttribute('calco0')) { for (const k of ['calco0', 'calco1']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('calcoSi', new THREE.BufferAttribute(new Uint8Array(n * 4), 4, true)); }
    l.forEach((x, i) => {
      if (x.repite) return; const radio = Math.ceil((x.tam * 0.95 + 0.03) / 0.04) * 0.04, lugar = `${x.tri}|${x.a.toFixed(5)}|${x.b.toFixed(5)}|${radio}`, clave = `${lugar}|${z.ajuste}`; if (z.calcos[i] === clave || (this.borrador && z.calcos[i]?.startsWith(lugar + '|'))) return; z.calcos[i] = clave;
      const { d, sirve } = calcar(z.prenda, x, radio), A = g.getAttribute(i < 2 ? 'calco0' : 'calco1') as THREE.BufferAttribute, S = g.getAttribute('calcoSi') as THREE.BufferAttribute, o = (i % 2) * 2, m = z.prenda.mapa; for (let v = 0; v < n; v++) { A.array[v * 4 + o] = d[m[v] * 2]; A.array[v * 4 + o + 1] = d[m[v] * 2 + 1]; S.array[v * 4 + i] = sirve[m[v]] * 255; } A.needsUpdate = S.needsUpdate = true;
    });
  }
  // ---------- Joyas y accesorios ----------
  /** Sube con cada cambio de cuerpo o ropa, y con cada peinado: lo que rodea a una joya. */
  private vRopa = 0; private vPelo = 0; private ropaDe = ''; private entornos = new Map<number, Entorno>(); private apretado = '';
  /** Cuántas prendas quedan por debajo de una joya. */
  private nivelDe(j: Joya): number { const l = this.pj!.puestas; if (j.debajo === '*') return 0; const n = j.debajo ? l.findIndex((q) => q.id === j.debajo) : -1; return n < 0 ? l.length : n; }
  private entorno(j: Joya): Entorno {
    const n = this.nivelDe(j); let e = this.entornos.get(n); if (!e) { const l = this.pj!.puestas.slice(0, n), P = (si: (f: FichaPrenda) => boolean) => l.flatMap((q) => { const z = this.piezas.get(q.id), f = FICHAS.get(q.id); return z?.hechura && f && si(f) ? [z.prenda] : []; }); e = { c: this.cuerpo, alto: (n && this.hecho[n - 1]?.capas.alto) || new Float32Array(NB), prendas: P(() => true), ropa: obstaculoDe(P((f) => f.capa === 'exterior'), this.cuerpo, new Grilla()), pelo: null }; this.entornos.set(n, e); }
    return JOYAS.get(j.id)!.conPelo && this.melena.visible ? { ...e, pelo: { pos: this.pelo.pos, cantidad: this.pelo.vertices } } : e;
  }
  private joyas(pelo: boolean): boolean { return this.joyero.tejer(this.pj!.joyas, (j) => this.entorno(j), (j) => `${this.vRopa}|${this.nivelDe(j)}|${JOYAS.get(j.id)!.conPelo ? this.vPelo : ''}`, pelo, this.borrador); }
  private pantallaDe(p: readonly number[]): { x: number; y: number } { this.ubicar(); const b = this.lienzo.getBoundingClientRect(), v = this.grupo.localToWorld(new THREE.Vector3(p[0], p[1], p[2])).project(this.camara); return { x: b.left + ((v.x + 1) / 2) * b.width, y: b.top + ((1 - v.y) / 2) * b.height }; }
  /** Centro de una joya en píxeles de pantalla. */
  joyaEnPantalla(j: Joya): { x: number; y: number } { return this.pantallaDe(centroDe(j, this.entorno(j))); }
  /** Lugar de la piel que deja el centro de la joya justo en (x, y). Tantea, porque el centro está más afuera que la piel. */
  joyaEn(j: Joya, x: number, y: number): Ancla | null {
    let gx = x, gy = y, mejor: Ancla | null = null, md = 1e9; for (let k = 0; k < 6; k++) { const a = this.anclaEn(gx, gy); if (!a) break; const c = this.joyaEnPantalla({ ...j, ancla: a }), dx = x - c.x, dy = y - c.y, d = Math.hypot(dx, dy); if (d < md) { md = d; mejor = a; } if (d < 0.2) break; const f = k < 3 ? 1 : 0.6; gx += dx * f; gy += dy * f; } return mejor;
  }
  private joyaFuera = false;
  llevarJoya(n: number, x: number, y: number, px = x, py = y): void { const j = this.leer().joyas[n]; if (!j) return; const a = this.afuera(px, py) ? null : this.joyaEn(j, x, y); this.joyaFuera = !a; this.lienzo.style.cursor = a ? '' : 'no-drop'; if (a) this.avisos.joya(n, { ancla: a }); }
  /** Al soltarla lejos del cuerpo vuelve al ropero. Un desborde de pocos píxeles la deja en el último lugar. */
  soltarJoya(n: number, x?: number, y?: number, px = x, py = y): void { this.lienzo.style.cursor = ''; if (x === undefined || y === undefined) return; this.llevarJoya(n, x, y, px, py); this.lienzo.style.cursor = ''; const j = this.leer().joyas[n]; if (!j || !this.joyaFuera) return; const c = this.joyaEnPantalla(j); if (this.afuera(px!, py!) || Math.hypot(c.x - x, c.y - y) > Math.min(40, Math.max(14, 0.12 / this.porPixel(this.cam.dist)))) this.avisos.quitarJoya(n); }
  /** Lugar de siempre de una joya. */
  lugarJoya(id: string): Ancla { return lugarDe(this.cuerpo, JOYAS.get(id)!); }
  nuevaJoya(id: string): Joya { return nueva(this.cuerpo, JOYAS.get(id)!); }
  /** Joya bajo el dedo, con un margen porque son chicas. Lo que tapa la joya, la tapa. */
  private joyaBajo(x: number, y: number, margen: number, solo = -1): number {
    if (!this.joyero.malla.visible) return -1; const j = solo < 0 ? undefined : this.pj!.joyas[solo]; if (j) { const c = this.joyaEnPantalla(j); if (Math.hypot(c.x - x, c.y - y) <= margen) return solo; } const ms = [this.joyero.malla, this.piel, ...this.pj!.puestas.map((q) => this.piezas.get(q.id)?.malla).filter((m) => !!m)]; for (const m of ms) m.geometry.boundingSphere = null;
    for (let i = -1; i < 16; i++) { const g = (i * Math.PI) / 4, k = i < 0 ? 0 : i < 8 ? margen / 2 : margen, h = this.rayo(x + Math.cos(g) * k, y + Math.sin(g) * k).intersectObjects(ms, false); if (!h.length) continue; for (const t of h) { if (t.distance > h[0].distance + (solo < 0 ? 0.012 : 0.03)) break; if (t.object !== this.joyero.malla) continue; const n = this.joyero.deCara(t.faceIndex!); if (solo < 0 ? n >= 0 : n === solo) return n; } }
    return -1;
  }
  elegir(s: Seleccion): void { this.seleccion = s; this.joyero?.elegir(s?.tipo === 'joya' ? s.n : -1); this.pedir(); }

  /** Mientras se mueve una barra: altura desde la que cambió el cuerpo. La ropa que queda más abajo no se vuelve a calcular; al soltar, se recalcula todo. */
  private parcial = false; private desde = -9; private posAntes: Float32Array | null = null;
  private seMovio(): number {
    const P = this.cuerpo.pos, A = this.posAntes; let y = 9; if (this.borrador && this.cuerpoEnBorrador && A) for (let i = 0; i < NB * 3; i += 3) { if (Math.abs(P[i] - A[i]) + Math.abs(P[i + 1] - A[i + 1]) + Math.abs(P[i + 2] - A[i + 2]) > 1e-4) y = Math.min(y, P[i + 1], A[i + 1]); } else y = -9;
    if (this.borrador) (this.posAntes ??= new Float32Array(NB * 3)).set(P.subarray(0, NB * 3)); this.parcial = y > -9; this.desde = y; return y;
  }
  private lejosDe(q: Prenda, desde: number): boolean { if (desde <= 0) return false; for (let i = 1; i < q.pos.length; i += 3) if (q.pos[i] > desde - 0.03) return false; return true; }
  private recalcular(): void {
    const p = this.pj; if (!p) return; const s = this.sucio, c = this.cuerpo, crono = (k: 'cuerpo' | 'ropa' | 'pelo' | 'tinta' | 'joyas', f: () => void) => { const t = performance.now(); f(); this.tiempos[k] = performance.now() - t; };
    if (s.cuerpo) crono('cuerpo', () => {
      const m: Record<string, number> = {}; for (const q of p.puestas) { const f = FICHAS.get(q.id); if (f?.molde && this.enSuLugar(q)) m[f.molde] = 1; }
      c.sostiene = sosteniendo(p.joyas, c); c.calcular(conForma(p.cuerpo, p.puestas.filter((q) => this.enSuLugar(q))), m, this.borrador, pieDe(p.puestas)); const desde = this.seMovio(); this.cuerpoEnBorrador = this.borrador; for (const [id, q] of this.piezas) if (id in FIJAS) q.prenda.ajustar(c); else if (!this.lejosDe(q.prenda, desde)) q.hechura = undefined; s.ropa = true; if (!this.borrador) { s.pelo = s.tinta = true; this.tinta.soltarPiel(); this.avisos.alto(c.alto); }
    });
    // Si falta llegar una prenda, el cálculo espera y se hace una sola vez
    if (s.ropa && !s.cuerpo && !this.gesto && p.puestas.some((q) => this.pendientes.has(q.id))) s.ropa = false;
    if (s.ropa) crono('ropa', () => {
      const abajo: Prenda[] = [], puestas: { p: Prenda; t: Tela }[] = [], hecho = this.hecho; let n = 0, igual = !s.cuerpo || this.parcial, movido = false; if (!igual) hecho.length = 0;
      this.capas.limpiar();
      for (const [id, q] of this.piezas) if (id in FIJAS) { if (s.cuerpo) { q.prenda.colocar(c, this.capas, { id, ...EN_SU_LUGAR, color: '' }, { separacion: -1, grosor: 0, hundir: 0 }, this.borrador && q.lista === true); q.lista = true; if (id === 'pestanas') this.estirarPestanas(q); else this.subir(q, q.prenda.pos); } } else q.malla.visible = p.puestas.some((k) => k.id === id);
      for (const q of p.puestas) {
        const z = this.piezas.get(q.id), f = FICHAS.get(q.id); if (!z || !f) continue; const tela = telaDe(q), vieja = z.hechura; this.entallar(z, q);
        const h = hecho[n]; // Lo que está debajo de la prenda movida no cambia: se reutiliza
        igual = igual && vieja === z.hechura && !!h && h.q.id === q.id && h.q.dx === q.dx && h.q.dy === q.dy && h.q.dz === q.dz && h.q.giro === q.giro && h.q.escala === q.escala;
        if (igual) { h.capas.copiar(this.capas); h.q = q; } else { z.prenda.colocar(c, this.capas, q, f.cerrado && !f.zapato && this.enSuLugar(q) ? { ...tela, desde: 0.12 } : tela, this.borrador); z.lista = true; if (tela.separacion >= 0) this.capas.sumar(z.prenda, c, tela); const k = h?.capas ?? new Capas(); this.capas.copiar(k); hecho[n] = { q, capas: k, apurado: this.borrador }; }
        const u = z.malla.material.uniforms; (u.base.value as THREE.Color).set(q.color); n++; this.apoyar(z, q); ponerTelas(z.malla.material, z.previa!, q, z.prenda, n); z.previa!.renderOrder = n * 2; z.malla.renderOrder = n * 2 + 1; const a = arreglo(q); if (f.corte) u.fuerza.value = TELAS.get(a.tela)!.marca * (1 - Math.max(0, a.calce) * 0.8);
        // El relieve depende solo de lo que hay debajo: mover la prenda de encima no lo redibuja
        const clave = p.puestas.slice(0, n - 1).map((k) => k.id).join();
        if (z.relieve && ((movido && !this.borrador) || z.sobre !== clave)) { u.hayRelieve.value = abajo.length && z.relieve.dibujar(this.render, abajo) ? 1 : 0; z.sobre = clave; }
        movido ||= !igual;
        if (tela.separacion < 0) { z.prenda.vista.set(z.prenda.pos); this.subir(z, z.prenda.vista); continue; } abajo.push(z.prenda); puestas.push({ p: z.prenda, t: tela });
      }
      // Lo de adentro se aprieta bajo lo de afuera
      if (movido || this.apilado !== puestas.length) { Capas.aplastar(puestas, c, this.capas.hundido, this.borrador); if (!this.borrador) this.caber(); for (const q of p.puestas) { const z = this.piezas.get(q.id); if (z) this.subir(z, z.prenda.vista); } this.apilado = puestas.length; }
      this.ropaMovida = movido;
      // El cuerpo no sube: con suela o taco, el que baja es el piso
      let suelo = 0; for (const q of p.puestas) { const z = this.piezas.get(q.id); if (z && FICHAS.get(q.id)?.capa === 'calzado' && this.enSuLugar(q)) for (let i = 1; i < z.prenda.vista.length; i += 3) suelo = Math.min(suelo, z.prenda.vista[i]); } this.piso.position.y = suelo;
      // La piel tapada se hunde unos milímetros
      const g = this.piel.geometry, P = g.getAttribute('position') as THREE.BufferAttribute, N = g.getAttribute('normal') as THREE.BufferAttribute, pa = P.array, na = N.array, h = this.capas.hundido;
      for (let i = 0; i < c.mapa.length; i++) { const v = c.mapa[i]; for (let k = 0; k < 3; k++) { na[i * 3 + k] = c.normal[v * 3 + k]; pa[i * 3 + k] = c.pos[v * 3 + k] - c.normal[v * 3 + k] * h[v]; } }
      for (const q of p.puestas) { const z = this.piezas.get(q.id); if (z && FICHAS.get(q.id)?.cerrado && this.enSuLugar(q)) this.calzar(z.prenda, pa); }
      P.needsUpdate = N.needsUpdate = true;
      const tapa = (que: (f: FichaPrenda) => boolean) => p.puestas.some((q) => que(FICHAS.get(q.id)!) && this.enSuLugar(q) && !seVe(arreglo(q)) && !(arreglo(q).roturas > 0)), arriba = tapa((f) => f.lugar === 'busto' || f.corte?.cuelga === 'hombros'); const it = this.piel.material.uniforms.interior.value as THREE.Vector4; it.y = arriba || ((p.cuerpo.figura ?? 0) > 0.5 && valor(p.cuerpo, 'busto') <= -0.5) ? it.x - 1 : it.x + 0.115; it.w = tapa((f) => f.lugar === 'cadera' || f.corte?.dobla === 'piernas') ? 0 : 0.99;
    });
    // Lo que apoya en la piel o en la ropa, antes de peinar: una vincha aprieta el pelo
    let joyas = false; const ropaDe = p.puestas.map((q) => q.id).join(); if (s.cuerpo || (s.ropa && (this.ropaMovida || ropaDe !== this.ropaDe))) { this.vRopa++; this.entornos.clear(); } this.ropaDe = ropaDe; const quietas = !p.joyas.length && !this.joyero.malla.visible;
    if (!quietas && (s.ropa || s.joyas)) crono('joyas', () => { joyas = this.joyas(false); const a = p.joyas.filter((j) => JOYAS.get(j.id)!.aprieta).map((j) => JSON.stringify([j.ancla, j.giro, j.tam, j.id])).join(); if (a !== this.apretado) { this.apretado = a; s.pelo = true; } });
    // Durante un arrastre el pelo espera a que se suelte la prenda
    const tope = this.pelo.tope(c); if (this.borrador && !s.pelo) this.melena.position.set(0, tope[0] - this.anclaPelo[0], tope[1] - this.anclaPelo[1]);
    else if (s.pelo || (s.ropa && this.gesto?.modo !== 'mover')) crono('pelo', () => { this.anclaPelo = tope; this.melena.position.set(0, 0, 0); this.pelo.generar(c, this.capas, p.pelo, this.obstaculo()); this.subirPelo(); });
    else if (s.tinte) crono('pelo', () => { this.pelo.tejer(p.pelo); this.subirPelo(); });
    if (!quietas && (s.ropa || s.joyas || s.pelo)) { joyas = this.joyas(true) || joyas; if (joyas) this.joyero.subir((j) => { const n = this.nivelDe(j); return n ? n + 1 : 0; }); }
    if (s.unas || ((s.cuerpo || s.ropa) && !(s.cuerpo && this.parcial && this.desde > 1.2))) { const h = this.capas.hundido, cerrado = p.puestas.some((q) => FICHAS.get(q.id)?.cerrado && this.enSuLugar(q)); this.manicura.poner(c, p, s.cuerpo, (v, n) => (cerrado && n >= 10) || v.filter((i) => h[i] > 1e-4).length > 4); }
    if (s.cara) { const m = this.piel.material.uniforms, hay = this.maquillaje.dibujar(this.render, p); m.hayMaq.value = hay ? 1 : 0; m.maq.value = this.maquillaje.destino.textures[0]; m.maqA.value = this.maquillaje.destino.textures[1]; }
    if (s.tinta) crono('tinta', () => this.tinta.dibujar(this.render, p.tatuajes, p));
    if (s.cuerpo || s.ropa || s.pelo || s.joyas || s.unas || s.tinte) this.vGeo++;
    this.sucio = { cuerpo: false, ropa: false, pelo: false, tinta: false, tinte: false, joyas: false, unas: false, cara: false };
  }
  // ---------- Pose ----------
  private manos = '[null,null]'; private vGeo = 0; private enPose = false; private relojAire = 0;
  /** Con la pose puesta solo se gira y se acerca: lo que se toca y se arrastra trabaja en la postura base. */
  posar(si: boolean): void { if (si === this.enPose) return; this.enPose = si; if (si) this.iluminar(null); this.pedir(); }
  get posando(): boolean { return this.enPose; }
  private vestuario(): Vestuario {
    const p = this.pj!, c = this.cuerpo, ropa: Vestuario['ropa'] = [], orden = [...this.piezas].sort((a, b) => p.puestas.findIndex((k) => k.id === a[0]) - p.puestas.findIndex((k) => k.id === b[0])); for (const [id, z] of orden) {
      const q = p.puestas.find((k) => k.id === id), f = FICHAS.get(id); if (!q || !f) { if (id in FIJAS) ropa.push({ malla: z.malla, prenda: z.prenda, corrida: false, falda: false, cabeza: true, espalda: false, calzado: false, capas: false, opaca: false }); continue; }
      const ok = this.enSuLugar(q); ropa.push({ malla: z.malla, prenda: z.prenda, corrida: !ok, falda: ok && !!f.corte && f.corte.dobla !== 'piernas', cabeza: ok && !!f.lugar && ['cabeza', 'lentes', 'orejas'].includes(f.lugar), espalda: ok && f.lugar === 'espalda', calzado: f.capa === 'calzado' && ok, capas: ok && (!!f.corte || f.capa === 'interior'), opaca: !seVe(arreglo(q)) }); }
    const joyas = this.joyero.malla.visible ? { malla: this.joyero.malla as THREE.Mesh, partes: this.joyero.partes().map(({ j, pos }) => { const f = JOYAS.get(j.id)!, v = c.triForma[j.ancla.tri * 3]; return { pos, modo: f.modo === 'mano' ? `${f.lleva === 'antebrazo' ? 'ante2' : 'mano'}.${ladoDe(c, j.ancla) ? 'r' : 'l'}` : f.modo === 'cabeza' || f.modo === 'lentes' ? 'cabeza' : f.hacia === 'hombro' ? 'cuelga' as const : f.modo === 'punto' || (f.modo === 'lazo' && (enBrazo(c, v) || c.base[v * 3 + 1] < 0.4)) ? 'rigida' as const : 'sigue' as const }; }) } : null;
    return { piel: this.piel, ropa, joyas, pelo: this.melena.visible ? { malla: this.melena, pos: this.pelo.pos, n: this.pelo.vertices } : null, unas: { malla: this.manicura.malla, por: POR_UNA }, alto: this.capas.alto, suelo: this.piso.position.y };
  }
  private acomodar(dt: number): void {
    const p = this.pj!, P = this.posador; P.aire = p.aire && !this.sinAire && !this.salon; P.acomodar(this.enPose ? p.pose : '', this.vGeo, () => this.vestuario()); const s = P.avanzar(dt); clearTimeout(this.relojAire); this.respirando = s === 1; if (s === 2) this.pedir(); else if (s) this.relojAire = window.setTimeout(this.pedir, this.nivel < 2 ? 30 : 55); }
  /** Lo único que se mueve es la respiración. */ private respirando = false; private encuadrada = '';
  /** En equipos muy justos la respiración se apaga sola: así, quieto, se ve en calidad completa. */
  get sinAire(): boolean { return this.nivel >= Escena.NIVELES.length - 1; }
  /** Al cambiar de pose entra entera en cuadro, sin perder el giro. */
  private encuadrar(): void { const c = this.enPose ? this.pj!.pose : ''; if (c === this.encuadrada) return; this.encuadrada = c; if (!['frente', 'espalda', 'izquierda', 'derecha'].includes(this.vista_) || this.foco) return; const { giro } = this.meta; this.vista(this.vista_); this.meta.giro = giro; }
  private zapato = new Grilla(0.012); private ropaMovida = false;
  /** El pie entra en el zapato: lo que quedaría afuera se corre hacia adentro del cuero. */
  private calzar(z: Prenda, pa: ArrayLike<number> & { [i: number]: number }): void {
    const c = this.cuerpo, s = z.vista.slice(), n = z.normal;
    // El forro mira hacia la pierna: empujaría al revés
    for (let i = 0; i < z.cantidad; i++) { const b = z.cerca[i] * 3, j = i * 3; if (b >= 0 && n[j] * c.normal[b] + n[j + 1] * c.normal[b + 1] + n[j + 2] * c.normal[b + 2] < -0.1) s[j] = 9; } this.zapato.armar(s, z.cantidad);
    for (let i = 0; i < c.mapa.length; i++) { const v = c.mapa[i]; if (c.base[v * 3 + 1] > 0.6) continue; const j = i * 3; for (let k = 0; k < 3; k++) { const b = this.zapato.cercano(pa[j], pa[j + 1], pa[j + 2], 0.05) * 3; if (b < 0 || z.anillo[b / 3] < 2) break; const d = (pa[j] - s[b]) * n[b] + (pa[j + 1] - s[b + 1]) * n[b + 1] + (pa[j + 2] - s[b + 2]) * n[b + 2] + 0.005; if (d <= 0) break; for (let e = 0; e < 3; e++) pa[j + e] -= n[b + e] * d; } }
  }
  /** Lo que cae desde la cintura entra en lo que cae desde los hombros y se puso encima. */
  private caber(): void {
    const l = this.pj!.puestas.filter((q) => this.enSuLugar(q) && FICHAS.get(q.id)?.corte && this.piezas.has(q.id)); l.forEach((q, i) => { const f = FICHAS.get(q.id)!; if (f.corte!.dobla === 'piernas') return; for (const w of l.slice(i + 1)) if (FICHAS.get(w.id)!.corte!.cuelga === 'hombros') meter(this.piezas.get(q.id)!.prenda, this.piezas.get(w.id)!.prenda, this.cuerpo); });
  }
  private subirPelo(): void {
    this.vPelo++; bajoSombrero(this.pelo.pos, this.pelo.vertices, [...this.pj!.puestas.filter((q) => FICHAS.get(q.id)?.sombrero).flatMap((q) => { const z = this.piezas.get(q.id); return z ? [{ pos: z.prenda.vista, tri: z.prenda.triForma }] : []; }), ...this.joyero.formas((j) => !!JOYAS.get(j.id)!.aprieta)], this.cuerpo);
    const g = this.melena.geometry, { vertices: v, indices: i } = this.pelo; for (const [k, m] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 4]] as const) { const a = g.getAttribute(k) as THREE.BufferAttribute; a.clearUpdateRanges(); a.addUpdateRange(0, v * m); a.needsUpdate = true; }
    const x = g.index!; x.clearUpdateRanges(); x.addUpdateRange(0, i); x.needsUpdate = true; g.setDrawRange(0, i); this.melena.visible = i > 0;
  }
  private subir(z: Pieza, pos: Float32Array): void {
    const q = z.prenda, g = z.malla.geometry, A = (n: string) => g.getAttribute(n) as THREE.BufferAttribute, P = A('position'), N = A('normal'), K = A('canon'), C = A('color'), col = this.cuerpo.color;
    for (let i = 0; i < q.mapa.length; i++) { const v = q.mapa[i]; for (let k = 0; k < 3; k++) { P.array[i * 3 + k] = pos[v * 3 + k]; N.array[i * 3 + k] = q.normal[v * 3 + k]; K.array[i * 3 + k] = q.canon[v * 3 + k]; } const b = q.cerca[v]; C.array[i * 4 + 3] = b < 0 ? 1 : 0.35 + (0.65 * col[b * 4 + 3]) / 255; }
    P.needsUpdate = N.needsUpdate = K.needsUpdate = C.needsUpdate = true;
  }

  // ---------- Cámara ----------
  vista(v: Vista): void {
    this.vista_ = v; const c = this.cuerpo; if (!c) return; let tope = 0, my = 0; for (let i = 1; i < NB * 3; i += 3) tope = Math.max(tope, c.pos[i] || c.base[i]);
    const tan = Math.tan((this.camara.fov * Math.PI) / 360), asp = this.camara.aspect, d = (alto: number, ancho: number) => Math.max(alto, ancho / asp) / 2 / tan; my = tope / 2;
    // Aire arriba para los botones de vista y abajo para la plataforma
    const B = this.enPose && this.posador.activa ? this.posador.caja : null; if (B) { tope = Math.max(tope, B.tope); my = tope / 2; }
    const alto = Math.max(200, this.lienzo.clientHeight), F = (alto / (alto - 84)) * 1.1, ent = d(tope * F, Math.max(1.1, B?.ancho ?? 0)), ym = my + (16 / alto) * tope * F, cab = this.cuerpo.alto || tope;
    const G: Record<Vista, [number, number, number, number]> = { frente: [0, 0, ym, ent], espalda: [180, 0, ym, ent], izquierda: [90, 0, ym, ent], derecha: [-90, 0, ym, ent], arriba: [0, 90, my, d(1.5, 1.4) + my], abajo: [0, -90, my, d(1.5, 1.4) + my], cara: [0, 0, cab - 0.16, d(0.46, 0.42)], pelo: [18, 4, cab - 0.27, d(1, 0.72)], manos: [0, 5, tope * 0.46, d(0.5, 1.05)], pies: [25, 18, 0.12 + (this.piso?.position.y ?? 0) / 2, d(0.42 - (this.piso?.position.y ?? 0), 0.6)] };
    const [g, a, y, r] = G[v]; const vuelta = Math.round((this.meta.giro - g) / 360) * 360; this.foco = null; Object.assign(this.meta, { giro: g + vuelta, alto: a, y, dist: r, x: this.lado }); if (B && (v === 'cara' || v === 'pelo')) { const p = this.posador.donde('cabeza'); p[1] += 0.03; this.foco = { p, sube: 0, hondo: 0 }; this.enfocar(); } this.vel = 0; this.animando = true; this.pedir();
  }
  /** Lugar libre a la izquierda, en píxeles: el personaje se centra ahí. Sin valor, vuelve al medio. */
  correrVista(libre?: number): void { const w = this.lienzo.clientWidth || 1, x = libre === undefined ? 0 : Math.max(0, 0.5 - libre / w / 2); if (Math.abs(x - this.lado) < 1e-3) return; this.lado = x; if (this.foco) this.enfocar(); else this.meta.x = x; this.animando = true; this.pedir(); }
  /** Coloca la cámara sin animación, para capturas y pruebas. */
  fijar(giro: number, alto: number): void { this.meta.giro = giro; this.meta.alto = alto; this.enfocar(); Object.assign(this.cam, this.meta); this.pedir(); }
  /** Gira la plataforma y la cámara, en grados: para el teclado. */
  girar(giro: number, alto: number): void { const m = this.meta; m.giro += giro; m.alto = Math.max(-90, Math.min(90, m.alto + alto)); this.enfocar(); this.vel = 0; this.animando = true; this.pedir(); }
  /** Placa de video y tamaño de dibujo, para leer las mediciones. */
  equipo(): string { const g = this.render.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return `${x ? String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)) : 'placa desconocida'} · ${this.destino.width}×${this.destino.height} · calidad ${this.nivel}`; }
  asentar(): void { Object.assign(this.cam, this.meta); this.vel = 0; this.pedir(); }
  /** Medidas de la foto que se está sacando, si son otras que las de la pantalla. */ private cuadroFoto: [number, number] | null = null; /** Parte de esa foto que se dibuja ahora: x, y, ancho y alto. */ private trozo: number[] | null = null;
  /** La miniatura va sin piso ni fondo. */ private sinPiso = false;
  /** Dónde apoya cada pie (x, z), para la sombra. */
  private apoyos(): number[] { if (!this.posador?.activa) { if (this.vApoyo !== this.vGeo && this.cuerpo.pos[1]) { this.vApoyo = this.vGeo; this.quietos = this.posador.enBase(this.cuerpo); } return this.quietos; } return ['l', 'r'].flatMap((l) => { const p = this.posador.donde(`pie.${l}`); return [p[0], p[2] + 0.04]; }); }
  private vApoyo = -1; private quietos = [0.1, 0, -0.1, 0];
  /** Lugar de fondo: vacío es el estudio, un color es liso. */
  fondo(id: string): Promise<void> { return this.decorado.poner(id); }
  get fondoPuesto(): string { return this.decorado.puesto; }
  private ubicar(): void {
    const c = this.cam, a = (c.alto * Math.PI) / 180, r = c.dist; this.grupo.rotation.y = (-c.giro * Math.PI) / 180;
    // Corrimiento lateral para que el mando no tape al personaje, en fracción del ancho
    const [w, h] = this.cuadroFoto ?? [this.lienzo.clientWidth || 1, this.lienzo.clientHeight || 1], T = this.trozo; if (T) this.camara.setViewOffset(w, h, c.x * w + T[0], T[1], T[2], T[3]); else if (Math.abs(c.x) > 1e-4) this.camara.setViewOffset(w, h, c.x * w, 0, w, h); else if (this.camara.view) this.camara.clearViewOffset();
    this.camara.up.set(0, Math.cos(a), -Math.sin(a)); this.camara.position.set(0, c.y + Math.sin(a) * r, Math.cos(a) * r); this.camara.lookAt(0, c.y, 0); this.grupo.updateMatrixWorld(); this.camara.updateMatrixWorld();
    if (!this.piso) return; const u = (this.piso.material as THREE.ShaderMaterial).uniforms, pies = this.apoyos(), F = this.decorado, s = this.piso.position.y; u.desdeAbajo.value = this.camara.position.y < s ? 1 : 0; u.soloSombra.value = F.hay ? 1 : 0; (u.pies.value as THREE.Vector4).fromArray(pies); F.acomodar(this.camara, this.grupo.rotation.y, s, c.dist, pies); this.piso.visible = !this.sinPiso && !F.malla.visible;
  }
  private medir = () => {
    const w = this.lienzo.clientWidth, h = this.lienzo.clientHeight; if (!w || !h) return; const dpr = Math.min(window.devicePixelRatio, 2);
    this.render.setPixelRatio(dpr); this.render.setSize(w, h, false); this.destino.setSize(Math.round(w * dpr), Math.round(h * dpr)); this.camara.aspect = w / h; this.camara.updateProjectionMatrix(); if (this.salon) this.encuadrarPelo(this.cerca); else this.vista(this.vista_); this.asentar();
  };

  // ---------- Punteros ----------
  private rayo(x: number, y: number): THREE.Raycaster {
    const b = this.lienzo.getBoundingClientRect(), r = new THREE.Raycaster(); this.ubicar(); r.setFromCamera(new THREE.Vector2(((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2), this.camara); return r;
  }
  private tocar(x: number, y: number): { s: Seleccion; ancla?: Ancla } {
    const joya = this.joyaBajo(x, y, 5); if (joya >= 0) return { s: { tipo: 'joya', n: joya } };
    const ms = [this.piel, ...this.pj!.puestas.map((q) => this.piezas.get(q.id)?.malla).filter((m) => !!m)]; for (const m of ms) { m.geometry.boundingSphere = null; }
    const h = this.rayo(x, y).intersectObjects(ms, false)[0]; if (!h) return { s: null }; if (h.object !== this.piel) { const id = h.object.name, n = this.logoEn(id, h); return { s: n >= 0 ? { tipo: 'logo', id, n } : { tipo: 'prenda', id } }; }
    const ancla = this.comoAncla(h), n = this.tinta.enPunto(this.pj!.tatuajes, ancla);
    return { s: n >= 0 ? { tipo: 'tatuaje', n } : null, ancla };
  }
  /** Logo dibujado justo en el punto tocado, o -1. */
  private logoEn(id: string, h: THREE.Intersection): number {
    const z = this.piezas.get(id), q = this.pj!.puestas.find((k) => k.id === id); if (!z || !q || !h.face) return -1; const l = arreglo(q).logos, g = z.malla.geometry, w = this.en(z, h), v = [h.face.a, h.face.b, h.face.c];
    for (let i = l.length - 1; i >= 0; i--) { const x = l[i], D = LOGOS.get(x.id), A = g.getAttribute(i < 2 ? 'calco0' : 'calco1') as THREE.BufferAttribute | undefined, S = g.getAttribute('calcoSi') as THREE.BufferAttribute; if (x.repite || !D || !A || v.some((k) => !S.array[k * 4 + i])) continue; const o = (i % 2) * 2, [a, b] = [0, 1].map((e) => v.reduce((s, k, j) => s + w[j] * A.array[k * 4 + o + e], 0)), t = (x.giro * Math.PI) / 180, X = Math.cos(t) * a + Math.sin(t) * b, Y = -Math.sin(t) * a + Math.cos(t) * b, e = x.tam * q.escala; if (Math.abs(X) < Math.max(0.012, (e * Math.min(1, D.aspecto)) / 2) && Math.abs(Y) < Math.max(0.012, (e * Math.min(1, 1 / D.aspecto)) / 2)) return i; }
    return -1;
  }
  private en(z: Pieza, h: THREE.Intersection): [number, number, number] { const P = z.malla.geometry.getAttribute('position') as THREE.BufferAttribute, v = [h.face!.a, h.face!.b, h.face!.c].map((k) => new THREE.Vector3().fromBufferAttribute(P, k)), b = new THREE.Triangle(v[0], v[1], v[2]).getBarycoord(this.grupo.worldToLocal(h.point.clone()), new THREE.Vector3())!; return [b.x, b.y, b.z]; }
  /** Punto de una prenda bajo la pantalla, para apoyar un logo. */
  telaEn(id: string, x: number, y: number): Pick<Logo, 'tri' | 'a' | 'b'> | null { const z = this.piezas.get(id); if (!z) return null; z.malla.geometry.boundingSphere = null; const h = this.rayo(x, y).intersectObject(z.malla, false)[0]; if (!h) return null; const w = this.en(z, h); return { tri: h.faceIndex!, a: Math.max(0, w[1]), b: Math.max(0, w[2]) }; }
  /** Centro de un logo en píxeles de pantalla. */
  logoEnPantalla(id: string, l: Logo): { x: number; y: number } | null { const z = this.piezas.get(id); if (!z) return null; this.ubicar(); const T = z.prenda.triForma, P = z.prenda.vista, t = Math.min(l.tri, T.length / 3 - 1), w = [1 - l.a - l.b, l.a, l.b], s = new THREE.Vector3(); for (let k = 0; k < 3; k++) { const v = T[t * 3 + k] * 3; s.x += w[k] * P[v]; s.y += w[k] * P[v + 1]; s.z += w[k] * P[v + 2]; } const b = this.lienzo.getBoundingClientRect(), p = this.grupo.localToWorld(s).project(this.camara); return { x: b.left + ((p.x + 1) / 2) * b.width, y: b.top + ((1 - p.y) / 2) * b.height }; }
  /** Prenda ya cargada, para buscar en ella los lugares de siempre. */
  prendaDe(id: string): Prenda | null { return this.piezas.get(id)?.prenda ?? null; }
  private comoAncla(h: THREE.Intersection): Ancla {
    const c = this.cuerpo, t = h.faceIndex! , v = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(this.piel.geometry.getAttribute('position') as THREE.BufferAttribute, c.tri[t * 3 + k]));
    const b = new THREE.Triangle(v[0], v[1], v[2]).getBarycoord(this.grupo.worldToLocal(h.point.clone()), new THREE.Vector3())!; return { tri: t, a: b.y, b: b.z };
  }
  private punto(a: Ancla, s: THREE.Vector3): THREE.Vector3 { const t = this.cuerpo.triForma, P = this.cuerpo.pos, w = [1 - a.a - a.b, a.a, a.b]; s.set(0, 0, 0); for (let k = 0; k < 3; k++) { const v = t[a.tri * 3 + k] * 3; s.x += w[k] * P[v]; s.y += w[k] * P[v + 1]; s.z += w[k] * P[v + 2]; } return s; }
  /** Ancla de la piel bajo un punto de pantalla, si lo hay. */
  anclaEn(x: number, y: number): Ancla | null { this.piel.geometry.boundingSphere = null; const h = this.rayo(x, y).intersectObject(this.piel, false)[0]; return h ? this.comoAncla(h) : null; }

  tatuajeEnPantalla(t: Tatuaje): { x: number; y: number } { this.ubicar(); const b = this.lienzo.getBoundingClientRect(), v = this.grupo.localToWorld(this.punto(t.ancla, new THREE.Vector3())).project(this.camara); return { x: b.left + ((v.x + 1) / 2) * b.width, y: b.top + ((1 - v.y) / 2) * b.height }; }
  soltarTatuaje(n: number, x: number, y: number, px = x, py = y): void { const t = this.leer().tatuajes[n]; if (!t) return; const c = this.tatuajeEnPantalla(t); if (this.afuera(px, py) || (!this.anclaEn(x, y) && Math.hypot(c.x - x, c.y - y) > Math.max(60, 0.16 / this.porPixel(this.cam.dist)))) this.avisos.quitarTatuaje(n); }
  /** Piel en el medio de la vista si la cámara está cerca; si no, el primer lugar amplio que no tape la ropa: muslo, brazo, panza o pantorrilla. */
  anclaALaVista(): Ancla {
    const b = this.lienzo.getBoundingClientRect(), ropa = this.pj!.puestas.map((q) => this.piezas.get(q.id)?.malla).filter((m) => !!m); this.asentar(); if (this.cam.dist < 2) { const a = this.anclaEn(b.left + b.width * (0.5 - this.cam.x), b.top + b.height / 2); if (a) return a; }
    const v = new THREE.Vector3(), H = this.cuerpo.alto || 1.75; for (const m of [this.piel, ...ropa]) m.geometry.boundingSphere = null;
    for (const [x, y] of [[0.1, 0.4], [0.24, 0.72], [-0.1, 0.4], [0, 0.66], [0.11, 0.19]]) { this.grupo.localToWorld(v.set(x, y * H, 0)).project(this.camara); const h = this.rayo(b.left + ((v.x + 1) / 2) * b.width, b.top + ((1 - v.y) / 2) * b.height).intersectObjects([this.piel, ...ropa], false)[0]; if (h?.object === this.piel) return this.comoAncla(h); }
    return this.anclaInicial();
  }
  /** El mismo punto del otro lado del cuerpo. */
  anclaEspejo(a: Ancla): Ancla { const c = this.cuerpo, B = c.base, T = c.triForma, m = (t: number, w: number[], k: number) => w.reduce((s, q, j) => s + q * B[T[t * 3 + j] * 3 + k], 0), w = [1 - a.a - a.b, a.a, a.b], M = [0, 1, 2].map((k) => m(a.tri, w, k) * (k ? 1 : -1)), P = new THREE.Vector3(...(M as [number, number, number])), tr = new THREE.Triangle(), q = new THREE.Vector3(); let mejor = a, md = 1e9; for (let t = 0; t < T.length / 3; t++) { const [i, j, h] = [T[t * 3] * 3, T[t * 3 + 1] * 3, T[t * 3 + 2] * 3]; if (Math.abs(B[i] - M[0]) + Math.abs(B[i + 1] - M[1]) + Math.abs(B[i + 2] - M[2]) > 0.12) continue; tr.a.fromArray(B, i); tr.b.fromArray(B, j); tr.c.fromArray(B, h); const d = tr.closestPointToPoint(P, q).distanceToSquared(P); if (d < md) { md = d; const v = tr.getBarycoord(q, new THREE.Vector3()); if (v) mejor = { tri: t, a: v.y, b: v.z }; } } return mejor; }
  /** Lugar de arranque de una marca de piel: la mejilla. */
  anclaCara(): Ancla { const c = this.cuerpo, B = c.base; let m = 0, md = 1e9; for (let t = 0; t < c.triForma.length; t += 3) { const v = c.triForma[t] * 3, d = Math.hypot(B[v] - 0.043, B[v + 1] - 1.618, B[v + 2] - 0.13); if (d < md) { md = d; m = t / 3; } } return { tri: m, a: 1 / 3, b: 1 / 3 }; }
  /** Lugar de arranque de un tatuaje: la cara externa del brazo que se ve. */
  anclaInicial(): Ancla { const c = this.cuerpo, P = c.pos; let m = 0, md = 1e9, tope = 0; for (let i = 1; i < NB * 3; i += 3) tope = Math.max(tope, P[i]); for (let t = 0; t < c.triForma.length; t += 3) { const v = c.triForma[t] * 3, d = Math.hypot(P[v] - 0.42, P[v + 1] - tope * 0.67, (P[v + 2] - 0.03) * 0.5); if (d < md) { md = d; m = t / 3; } } return { tri: m, a: 1 / 3, b: 1 / 3 }; }

  private centroDe(q: Puesta): THREE.Vector3 { this.entallar(this.piezas.get(q.id)!, q); const o = this.piezas.get(q.id)!.prenda.centro; return new THREE.Vector3(o[0] + q.dx, o[1] + q.dy, o[2] + q.dz); }
  /** Centro de la prenda en píxeles de pantalla. */
  enPantalla(id: string, q = this.pj?.puestas.find((k) => k.id === id)): { x: number; y: number } | null {
    if (!q || !this.piezas.has(id)) return null; this.ubicar(); const b = this.lienzo.getBoundingClientRect(), v = this.grupo.localToWorld(this.centroDe(q)).project(this.camara);
    return { x: b.left + ((v.x + 1) / 2) * b.width, y: b.top + ((1 - v.y) / 2) * b.height };
  }
  /** Desplaza la prenda exactamente (px, py) píxeles en el plano de la pantalla. */
  correr(q: Puesta, px: number, py: number): Puesta {
    this.ubicar(); const b = this.lienzo.getBoundingClientRect(), v = this.grupo.localToWorld(this.centroDe(q)).project(this.camara); v.x += (px * 2) / b.width; v.y -= (py * 2) / b.height;
    const n = this.grupo.worldToLocal(v.unproject(this.camara)), o = this.piezas.get(q.id)!.prenda.centro; return { ...q, dx: n.x - o[0], dy: n.y - o[1], dz: n.z - o[2] };
  }
  lejos(q: Puesta): boolean { return separada(q) > LEJOS; }

  // ---------- Llevar una prenda ----------
  private llevada: { id: string; x: number; y: number; fuera: boolean; /** Todavía se está descargando. */ espera: boolean } | null = null; private silueta?: Silueta; private relojGuia = 0; private guiada: string | null = null;
  private afuera(x: number, y: number): boolean { const b = this.lienzo.getBoundingClientRect(); return x < b.left || x > b.right || y < b.top || y > b.bottom; }
  /** Pone el centro de la prenda justo en (x, y). Se calcula desde el puntero y no sumando pasos: no se corre aunque la cámara se mueva o se pierda un evento. */
  llevar(q: Puesta, x: number, y: number, px = x, py = y): void {
    const c = this.enPantalla(q.id, q); this.llevada = { id: q.id, x, y, fuera: this.afuera(px, py), espera: !c }; this.guiada = q.id; clearTimeout(this.relojGuia); this.pedir(); if (!c) return;
    const n = this.correr(q, x - c.x, y - c.y), u = this.correr(n, 1, 0); this.avisos.puesta(q.id, this.iman ? atraer(n, Math.hypot(u.dx - n.dx, u.dy - n.dy, u.dz - n.dz)) : n);
  }
  /** Al soltar: fuera del lienzo o lejos del cuerpo vuelve al ropero; con imán, va a su lugar. */
  async soltar(id: string, leer: () => Puesta | undefined, x?: number, y?: number, px = x, py = y): Promise<void> {
    const espera = this.llevada?.espera; this.llevada = null; if (espera) { while (this.vivo && !this.piezas.has(id)) await new Promise((f) => setTimeout(f, 30)); if (!this.vivo) return; }
    let q = leer(); if (q && x !== undefined && y !== undefined) { this.llevar(q, x, y, px, py); this.llevada = null; q = leer(); } this.guiarRato(id); this.sucio.ropa = true; this.pedir(); if (!q) return;
    if (this.lejos(q) || (px !== undefined && py !== undefined && this.afuera(px, py))) this.avisos.quitar(id); else if (this.iman) this.avisos.puesta(id, { ...q, ...EN_SU_LUGAR, escala: q.escala });
  }
  /** Muestra la guía un momento: al correr con el mando o las flechas. */
  guiarRato(id: string): void { this.guiada = id; clearTimeout(this.relojGuia); this.relojGuia = window.setTimeout(() => { if (!this.llevada) { this.guiada = null; this.avisos.guia(null); this.pedir(); } }, 1200); this.pedir(); }
  private dibujarGuia(): void {
    const id = this.guiada, q = id && this.pj!.puestas.find((k) => k.id === id), z = id && this.piezas.get(id); if (!q || !z) { if (id && !this.llevada) { this.guiada = null; this.avisos.guia(null); } return; }
    const b = this.lienzo.getBoundingClientRect(), c = this.enPantalla(q.id)!, i = this.enPantalla(q.id, { ...q, ...EN_SU_LUGAR })!, enLugar = separada(q) < 0.0005;
    if (this.guiar) (this.silueta ??= new Silueta()).dibujar(this.render, this.camara, this.grupo.matrixWorld, z.prenda, q.escala, enLugar);
    this.avisos.guia({ id: q.id, x: c.x - b.left, y: c.y - b.top, ix: i.x - b.left, iy: i.y - b.top, llevando: !!this.llevada, fuera: !!this.llevada && (this.llevada.fuera || this.lejos(q)), enLugar });
  }
  /** Lo elegido se puede agarrar aunque lo tape otra prenda, y con un margen para tiras y bordes finos. */
  private agarra(id: string, x: number, y: number, margen: number): boolean {
    const m = this.piezas.get(id)?.malla; if (!m) return false; for (const k of [m, this.piel]) k.geometry.boundingSphere = null;
    for (let i = -1; i < 8; i++) { const g = (i * Math.PI) / 4, k = i < 0 ? 0 : margen, h = this.rayo(x + Math.cos(g) * k, y + Math.sin(g) * k).intersectObjects([m, this.piel], false), t = h.find((e) => e.object === m), p = h.find((e) => e.object === this.piel); if (t && (!p || t.distance < p.distance + 0.03)) return true; }
    return false;
  }
  /** Gira alrededor del eje que apunta a la cámara. */
  girarPrenda(q: Puesta, grados: number): Puesta { this.ubicar(); const e = this.camara.getWorldDirection(new THREE.Vector3()).negate().transformDirection(this.grupo.matrixWorld.clone().invert()); const r = new THREE.Quaternion().setFromAxisAngle(e, (grados * Math.PI) / 180).multiply(new THREE.Quaternion(...q.giro)); return { ...q, giro: [r.x, r.y, r.z, r.w] }; }

  // ---------- Moldeado directo ----------
  private clave = ''; private moldeo: { activo: boolean; simetria: boolean; parte: 'cuerpo' | 'cara' } = { activo: false, simetria: true, parte: 'cuerpo' }; private get directas(): Directa[] { return DIRECTAS[this.moldeo.parte]; } private get zonas(): Uint8Array { return this.moldeo.parte === 'cara' ? this.cuerpo.zonaCara : this.cuerpo.zona; } private bajo: { z: number; lado: 'i' | 'd' } | null = null; private buscar = 0;
  modelar(activo: boolean, simetria: boolean, parte: 'cuerpo' | 'cara' = 'cuerpo'): void { if (!activo || parte !== this.moldeo.parte) this.iluminar(null); this.moldeo = { activo, simetria, parte }; }
  private dePerfil(): boolean { return Math.abs(Math.sin((this.cam.giro * Math.PI) / 180)) > 0.72; }
  /** Zona del cuerpo bajo un punto de pantalla. Atraviesa la ropa y el pelo. */
  zonaEn(x: number, y: number): { z: number; lado: 'i' | 'd' } | null {
    this.piel.geometry.boundingSphere = null; const h = this.rayo(x, y).intersectObject(this.piel, false)[0]; if (!h) return null;
    const v = this.cuerpo.triForma[h.faceIndex! * 3], z = this.zonas[v]; return z === 255 ? null : { z, lado: this.cuerpo.base[v * 3] >= 0 ? 'i' : 'd' };
  }
  nombreZona(z: number): string { return this.directas[z].id; }
  private iluminar(q: { z: number; lado: 'i' | 'd' } | null): void {
    if (q?.z === this.bajo?.z && q?.lado === this.bajo?.lado) return; this.bajo = q; const c = this.cuerpo; if (!c) return;
    // Borde suave: el valor de cada punto se promedia con sus vecinos
    const Z = this.zonas; let w = new Float32Array(NB); if (q) { for (let v = 0; v < NB; v++) w[v] = Z[v] === q.z && (this.moldeo.simetria || (c.base[v * 3] >= 0) === (q.lado === 'i')) ? 1 : 0; for (let n = 0; n < 3; n++) { const s = w.slice(), { ini, lista } = c.vec; for (let v = 0; v < NB; v++) { let m = 0; for (let j = ini[v]; j < ini[v + 1]; j++) m += w[lista[j]]; if (m || s[v]) s[v] = 0.4 * w[v] + (0.6 * m) / (ini[v + 1] - ini[v]); } w = s; } }
    const pintar = (m: THREE.Mesh, f: (i: number) => number) => { const a = m.geometry.getAttribute('zonaV') as THREE.BufferAttribute; for (let i = 0; i < a.count; i++) { const v = f(i); a.array[i] = v < 0 ? 0 : w[v] * 255; } a.needsUpdate = true; };
    pintar(this.piel, (i) => c.mapa[i]); for (const [id, z] of this.piezas) if (!(id in FIJAS)) pintar(z.malla, (i) => z.prenda.cerca[z.prenda.mapa[i]]);
    this.lienzo.style.cursor = q ? 'move' : ''; this.avisos.zona(q ? this.directas[q.z].id + (this.dePerfil() ? '|perfil' : '') : null); this.pedir();
  }
  private moldear(g: NonNullable<Escena['gesto']>, x: number, y: number): void {
    const q = this.bajo; if (!q || !g.f0) return; const dx = x - g.x0, dy = g.y0 - y; g.eje ??= Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
    const d = this.directas[q.z]; let id = g.eje === 'y' ? d.y : (this.dePerfil() && d.perfil) || d.x, n = g.eje === 'y' ? dy : dx * (g.signo ?? 1); if (id[0] === '-') { id = id.slice(1); n = -n; }
    if (this.pj!.candados.includes(id)) return; const lado = this.moldeo.simetria ? undefined : q.lado; this.avisos.forma(cambiar(g.f0, id, valor(g.f0, id, lado) + n / 180, lado));
  }

  // ---------- Tijera y pincel de pelo ----------
  private herramienta: 'pintar' | null = null;
  usar(h: 'pintar' | null): void { this.herramienta = h; this.lienzo.style.cursor = h ? 'crosshair' : ''; if (h) this.iluminar(null); }
  // ---------- Peluquería ----------
  private salon: Salon | null = null; private peluquero_?: Peluquero; private get peluquero(): Peluquero { return (this.peluquero_ ??= new Peluquero(this.pelo)); }
  private caidos!: Caidos; private sonoEn = 0;
  /** Suelta lo recién cortado. En equipos justos caen menos; con fluidez liviana, o si el sistema pide menos movimiento, nada. */
  private echar(l: Trozo[]): void { if (!l.length || this.modo === 'liviana' || matchMedia('(prefers-reduced-motion: reduce)').matches) return; this.caidos.soltar(this.pelo, l, [90, 60, 40, 24][this.nivel]); this.pedir(); }
  /** Un golpe de tijera o de navaja, sin encimarlos. */
  private golpe(que: SuenaPelo): void { const t = performance.now(); if (t - this.sonoEn < 130) return; this.sonoEn = t; this.avisos.suena(que); }
  private cerca = false; private relojPelo = 0; private trazado: GestoPelo | null = null; private crece = { toca: false, falta: false }; private afina = { toca: false, sirve: false, corto: false, faltaba: false };
  /** Alto en píxeles que ocupan los botones arriba y abajo del lienzo. */ private bordes: [number, number] = [0, 0];
  peluqueria(s: Salon | null, bordes: [number, number] = [0, 0]): void {
    if (this.gesto?.modo === 'pelo') { this.dejarPelo(false); this.gesto = null; } const antes = this.salon, entero = s?.herramienta === 'crecer', ap = s?.apartadas ?? []; this.salon = s; this.bordes = bordes; if (!s && antes) this.caidos.limpiar(); this.lienzo.style.cursor = !s || s.herramienta === 'girar' ? '' : s.herramienta === 'pinza' ? 'pointer' : 'crosshair'; if (s) this.iluminar(null);
    if (this.pelo && (this.pelo.entero !== entero || this.pelo.apartadas.join() !== ap.join())) { this.pelo.entero = entero; this.pelo.apartadas = ap; this.sucio.pelo = true; this.pedir(); }
    if (s && !antes) this.encuadrarPelo(false); else if (s && antes && s.herramienta !== antes.herramienta && s.herramienta !== 'pinza' && s.herramienta !== 'girar' && s.herramienta !== 'crecer' && (this.cerca !== (s.herramienta === 'maquina' || s.herramienta === 'degrade'))) this.encuadrarPelo(!this.cerca);
  }
  /** Todo el pelo, o de cerca la cabeza, en el lugar que dejan libre los botones. No cambia desde dónde se mira. */
  encuadrarPelo(cerca: boolean): void {
    if (!this.cuerpo?.alto) return; this.cerca = cerca; const h = this.lienzo.clientHeight || 1, w = this.lienzo.clientWidth || 1, [a, b] = this.bordes, libre = Math.max(120, h - a - b), { oy, cz, tope } = this.pelo.marco, P = this.pelo.pos; let tapa = 0; for (let i = 1; i < this.pelo.vertices * 3; i += 9) tapa = Math.max(tapa, P[i]); const techo = tope || this.cuerpo.alto, alto = Math.max(techo + 0.05, Math.min(tapa, techo + (cerca ? 0.08 : 0.4))) + 0.02; let bajo = (oy || alto - 0.2) - 0.17;
    if (!cerca) { for (const p of this.pelo.puntas()) bajo = Math.min(bajo, p.y - 0.04); bajo = Math.max(bajo, alto - (libre < 280 ? 0.75 : 1.05)); } const H = Math.max(alto - bajo, (0.4 * libre) / w); // de costado entra el ancho de la cabeza
    this.foco = { p: [0, (alto + bajo) / 2, cz], sube: (-(b - a) / 2) * (H / libre), hondo: 0 }; this.meta.dist = (H * h) / libre / 2 / Math.tan((this.camara.fov * Math.PI) / 360); this.enfocar(); this.vel = 0; this.animando = true; this.pedir();
  }
  mirarPelo(v: VistaPelo): void { const [g, a] = { frente: [0, 0], izquierda: [90, 0], derecha: [-90, 0], espalda: [180, 0], arriba: [this.meta.giro, 62] }[v]; this.meta.giro += ((((g - this.meta.giro) % 360) + 540) % 360) - 180; this.meta.alto = a; this.enfocar(); this.vel = 0; this.animando = true; this.pedir(); }
  /** Copia ampliada de lo que tapa el dedo. */ lupa: HTMLCanvasElement | null = null;
  private dibujarLupa(): void { const l = this.lupa, g = this.trazado, x = g?.dedo && l?.getContext('2d'); if (!l || !g || !x) return; const e = this.lienzo.width / (this.lienzo.clientWidth || 1), r = 29 * e, k = l.width / 58, C = l.width / 2; x.fillStyle = '#fbf7ee'; x.fillRect(0, 0, l.width, l.height); x.drawImage(this.lienzo, g.x * e - r, g.y * e - r, r * 2, r * 2, 0, 0, l.width, l.height);
    // El trazo y el punto exacto, que quedan bajo el dedo
    x.beginPath(); if (g.r) x.arc(C, C, g.r * k, 0, 7); else for (const p of g.puntos) x.lineTo(C + (p[0] - g.x) * k, C + (p[1] - g.y) * k); for (const [w, c] of [[9, '#0008'], [5, '#fff']] as const) { x.lineWidth = w; x.strokeStyle = c; x.stroke(); } x.beginPath(); x.arc(C, C, 7, 0, 7); x.fillStyle = '#c2255c'; x.fill(); x.lineWidth = 3; x.stroke(); }
  /** Zona de pelo que se ve en un punto. */
  zonaPelo(x: number, y: number): Pinza | null { const v = this.verticePelo(x, y); return v < 0 ? null : this.pelo.zonaDe(v); }
  private verticePelo(x: number, y: number): number { if (!this.melena.visible) return -1; for (const m of [this.melena, this.piel]) m.geometry.boundingSphere = null; const h = this.rayo(x, y).intersectObjects([this.melena, this.piel], false)[0]; return h?.object === this.melena && h.face ? h.face.a : -1; }
  private tomarPelo(e: PointerEvent): void {
    const s = this.salon!, base = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, movio: false, t: e.timeStamp }; this.vel = 0;
    // Afuera del personaje se gira. La tijera puede arrancar en el aire; la navaja y la entresacadora, si el borde del pincel toca pelo
    const r0 = this.pincel(s.radio), pega = (x: number, y: number) => this.rayo(x, y).intersectObjects([this.piel, this.melena], false).length > 0, toca = () => pega(e.clientX, e.clientY) || ((s.herramienta === 'navaja' || s.herramienta === 'entresacar') && !s.zona && [0, 1, 2, 3, 4, 5, 6, 7].some((k) => pega(e.clientX + Math.cos(k * 0.785) * r0, e.clientY + Math.sin(k * 0.785) * r0)));
    const girar = s.herramienta === 'girar' || s.herramienta === 'pinza' || e.button === 2 || (s.herramienta !== 'tijera' && !toca()); if (girar) { this.gesto = { modo: 'girar', ...base }; return; }
    if (this.trenzado(s.herramienta)) { this.avisos.sinEfecto('atado'); this.gesto = { modo: 'girar', ...base }; return; }
    this.gesto = { modo: 'pelo', ...base }; const b = this.lienzo.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, r = this.empezarPelo();
    this.trazado = { puntos: [[x, y]], x, y, r, dedo: e.pointerType !== 'mouse', colas: [] }; this.crece = { toca: false, falta: false }; this.afina = { toca: false, sirve: false, corto: false, faltaba: false }; if (s.herramienta === 'maquina' || s.herramienta === 'degrade') this.avisos.suena(s.herramienta === 'maquina' && s.zona ? 'maquina' : 'zumba'); if (s.herramienta !== 'tijera' && s.herramienta !== 'crecer') this.pasar(x, y);
    if (s.herramienta === 'crecer') { let t = performance.now() - 60; const paso = () => { const a = performance.now(), g = this.trazado; if (!g) return; const q = this.peluquero.crecer(g.x, g.y, g.r, Math.min(0.12, (a - t) / 1000)); t = a; this.crece.toca ||= q.toca; this.crece.falta ||= q.falta; if (q.falta) this.retejer(); }; paso(); this.relojPelo = window.setInterval(paso, 33); }
    this.avisos.gesto(this.trazado); this.pedir();
  }
  /** Prepara al peluquero para como se ve ahora. Devuelve el radio del pincel en píxeles. */
  private empezarPelo(): number { const s = this.salon!; this.asentar(); this.recalcular(); this.ubicar(); const b = this.lienzo.getBoundingClientRect(), m = new THREE.Matrix4().multiplyMatrices(this.camara.projectionMatrix, this.camara.matrixWorldInverse).multiply(this.grupo.matrixWorld); this.peluquero.empezar(this.cuerpo, { m: m.elements, ancho: b.width, alto: b.height }, s.espejo); return s.herramienta === 'tijera' ? 0 : s.herramienta === 'degrade' && !s.difumina ? 12 : this.pincel(s.radio); }
  /** Con todo trenzado o cosido, solo la tijera tiene qué cortar. */
  private trenzado(h: Salon['herramienta']): boolean { const { hileras: H, tejido } = this.pj!.pelo; return h !== 'tijera' && ((H.dibujo !== 'no' && H.zona === 'todo') || ((h === 'entresacar' || h === 'navaja') && tejido !== 'suelto')); }
  /** Degradé de un toque, sin arrastrar. */
  degradar(alto: number): void {
    const s = this.salon; if (!s || this.gesto) return; if (this.trenzado('degrade')) { this.avisos.sinEfecto('atado'); return; } this.empezarPelo(); this.peluquero.degradar(alto, s.piso, s.vuelta ? 0 : this.peluquero.lado()); const c = this.pantallaDe(this.puntoDe(this.pelo.sectorDe.findIndex((k, i) => k === (this.peluquero.lado() > 0 ? 3 : 4) && this.pelo.topes[i] < 0.02))), b = this.lienzo.getBoundingClientRect(); this.trazado = { puntos: [], x: c.x - b.left, y: c.y - b.top, r: 0, dedo: false, colas: [] }; this.dejarPelo(true); this.avisos.suena('maquina');
  }
  private puntoDe(i: number): [number, number, number] { const v: [number, number, number] = [0, 0, 0], r = this.pelo.raices[Math.max(0, i)], P = this.cuerpo.pos; for (let e = 0; e < 3; e++) for (let k = 0; k < 3; k++) v[k] += P[r.v[e] * 3 + k] * r.w[e]; return v; }
  /** Radio del pincel en píxeles. */
  private pincel(radio: number): number { return radio / this.porPixel(this.cam.dist - (this.foco?.hondo ?? 0)); }
  /** Se rapó, pero lo tapa pelo de más arriba. Se avisa una vez. */
  private advertido = false; private tapado(x: number, y: number): boolean { const b = this.lienzo.getBoundingClientRect(), v = this.verticePelo(x + b.left, y + b.top); return v >= 0 && this.pelo.largoDe(v) > 0.05; }
  private retejer(): void { this.cuero.pintar(this.pelo.topes); this.sucio.tinte = true; this.pedir(); }
  private pasar(x: number, y: number): void {
    const g = this.trazado!, s = this.salon!, k = this.peluquero; if (s.herramienta === 'maquina') { this.pasarMaquina(x, y); return; }
    if (s.herramienta === 'degrade') { if (s.difumina) k.difuminar(g.x, g.y, x, y, g.r); else { const a = k.altura(x, y); if (a === null) return; k.degradar(a, s.piso, s.vuelta ? 0 : k.lado()); } this.echar(k.caer()); this.retejer(); return; }
    if (s.herramienta !== 'entresacar' && s.herramienta !== 'navaja') return; const que = s.herramienta === 'navaja' ? 'filo' : 'ralo', b = this.lienzo.getBoundingClientRect(), z = s.zona ? this.zonaPelo(x + b.left, y + b.top) : null; if (s.zona && !z) return;
    const q = z ? k.afinarZona(que, z, s.fuerza) : k.afinar(que, g.x, g.y, x, y, g.r, s.fuerza), a = this.afina; a.toca ||= q.toca; a.sirve ||= q.sirve; a.corto ||= q.corto; a.faltaba ||= q.faltaba; if (q.faltaba) { this.golpe(que === 'ralo' ? 'tijera' : 'navaja'); this.echar(k.caer()); this.retejer(); }
  }
  private pasarMaquina(x: number, y: number): void { const g = this.trazado!, s = this.salon!; if (s.zona) this.peluquero.zona(x, y, g.r, s.peine); else this.peluquero.maquina(g.x, g.y, x, y, g.r, s.peine); this.echar(this.peluquero.caer()); this.retejer(); }
  private seguirPelo(e: PointerEvent): void {
    const g = this.trazado; if (!g) return; const b = this.lienzo.getBoundingClientRect(), l = e.getCoalescedEvents?.() ?? []; for (const q of l.length ? l : [e]) { const x = q.clientX - b.left, y = q.clientY - b.top; if (Math.hypot(x - g.x, y - g.y) < 2) continue; if (this.salon!.herramienta === 'tijera') { this.peluquero.trazo(g.x, g.y, x, y, this.salon!.todo); g.puntos.push([x, y]); this.sucio.tinte = true; this.golpe('tijera'); } else if (this.salon!.herramienta === 'degrade' || !this.salon!.zona) this.pasar(x, y); g.x = x; g.y = y; }
    g.colas = this.peluquero.colasCortadas(); this.trazado = { ...g }; this.avisos.gesto(this.trazado); this.pedir();
  }
  /** Fin del gesto: `vale` deja lo hecho; si no, vuelve todo como estaba. */
  private dejarPelo(vale: boolean): void {
    clearInterval(this.relojPelo); this.avisos.suena('calla'); if (!this.trazado) return; const largo = this.trazado.puntos.length > 1; const { x, y } = this.trazado; this.trazado = null; this.avisos.gesto(null); const h = this.salon?.herramienta, marcado = this.pelo.marcando, r = vale ? this.peluquero.terminar(this.pj!.pelo) : (this.peluquero.cancelar(), null); if (r) { this.pelo.marcando = marcado; this.echar(this.peluquero.sueltos); this.pelo.marcando = false; if (h === 'tijera') this.avisos.suena('corte'); } this.sucio.pelo = true; this.cuero.pintar(r ? this.pelo.topes : leerMapa(this.pj!.pelo.mapa)); this.pedir();
    if (r && (h === 'maquina' || h === 'degrade') && !this.advertido) window.setTimeout(() => { if (this.salon && !this.gesto && this.tapado(x, y)) { this.advertido = true; this.avisos.sinEfecto('tapado'); } }, 150);
    if (r) this.avisos.corte(r); else if (vale && h === 'tijera' && largo) this.avisos.sinEfecto('corte'); else if (vale && h === 'maquina') this.avisos.sinEfecto('maquina'); else if (vale && h === 'degrade') this.avisos.sinEfecto('parejo'); else if (vale && (h === 'entresacar' || h === 'navaja')) { const a = this.afina; this.avisos.sinEfecto(!a.toca ? (this.pj!.pelo.atados.length ? 'atado' : 'pelo') : a.corto ? 'corto' : !a.sirve ? 'puntas' : 'maximo'); } else if (vale && h === 'crecer') this.avisos.sinEfecto(this.crece.toca ? 'crecer' : this.pj!.pelo.atados.length ? 'atado' : 'pelo');
  }
  /** Raíz del mechón que se ve en un punto de la pantalla. */
  mechonEn(x: number, y: number): [number, number, number] | null {
    const v = this.verticePelo(x, y); return v < 0 ? null : this.pelo.raizDe(v);
  }

  private abajo = (e: PointerEvent) => {
    if (!this.pj) return; this.lienzo.setPointerCapture(e.pointerId); this.punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.punteros.size === 2) { if (this.gesto?.modo === 'pelo') this.dejarPelo(false); this.terminar(this.gesto); this.gesto = null; this.pinza = this.separacion(); this.pinzaY = this.medio(); this.pinzaX = this.medio('x'); return; }
    if (this.salon) { this.tomarPelo(e); return; }
    if (this.herramienta) { this.gesto = { modo: this.herramienta, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, movio: false, t: e.timeStamp }; this.vel = 0; return; }
    if (this.enPose) { this.gesto = { modo: 'girar', x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, movio: false, t: e.timeStamp }; this.vel = 0; return; }
    // Solo se arrastra lo que ya está seleccionado; todo lo demás gira la plataforma
    const s = this.seleccion, t = s?.tipo === 'tatuaje' || s?.tipo === 'logo' ? this.tocar(e.clientX, e.clientY).s : null, igual = s?.tipo === 'prenda' ? this.agarra(s.id, e.clientX, e.clientY, e.pointerType === 'mouse' ? 4 : 14) : s?.tipo === 'joya' ? this.joyaBajo(e.clientX, e.clientY, e.pointerType === 'mouse' ? 6 : 16, s.n) >= 0 : s?.tipo === 'logo' ? t?.tipo === 'logo' && t.id === s.id && t.n === s.n : s && t?.tipo === 'tatuaje' && t.n === s.n, c = !igual ? null : s?.tipo === 'prenda' ? this.enPantalla(s.id) : s?.tipo === 'joya' ? this.joyaEnPantalla(this.pj.joyas[s.n]) : s?.tipo === 'tatuaje' ? this.tatuajeEnPantalla(this.pj.tatuajes[s.n]) : null;
    this.gesto = { modo: igual ? 'mover' : 'girar', x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, movio: false, t: e.timeStamp, ...(c && { ox: c.x - e.clientX, oy: c.y - e.clientY }) }; this.vel = 0;
    if (this.moldeo.activo) { const z = this.zonaEn(e.clientX, e.clientY); this.iluminar(z); if (z) { const b = this.lienzo.getBoundingClientRect(); Object.assign(this.gesto, { modo: 'moldear', f0: this.pj.cuerpo, signo: e.clientX < b.left + b.width / 2 ? -1 : 1 }); } }
  };
  private mover = (e: PointerEvent) => {
    if (this.salon && !this.punteros.size) { const { herramienta: h, radio } = this.salon, b = this.lienzo.getBoundingClientRect(); this.avisos.gesto(e.pointerType === 'mouse' && (h !== 'tijera' && h !== 'pinza' && h !== 'girar' && (h !== 'degrade' || this.salon.difumina)) ? { puntos: [], x: e.clientX - b.left, y: e.clientY - b.top, r: this.pincel(radio), dedo: false, colas: [] } : null); return; }
    if (!this.punteros.size && this.moldeo.activo && !this.enPose && e.pointerType === 'mouse') { const { clientX: x, clientY: y } = e; cancelAnimationFrame(this.buscar); this.buscar = requestAnimationFrame(() => { if (this.vivo && this.moldeo.activo && !this.gesto) this.iluminar(this.zonaEn(x, y)); }); }
    if (!this.punteros.has(e.pointerId)) return; this.punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.punteros.size === 2) { const d = this.separacion(), m = this.medio(); this.subirMira((m - this.pinzaY) * this.porPixel(this.meta.dist)); if (this.salon) { const x = this.medio('x'); this.meta.giro -= (x - this.pinzaX) * 0.35; this.pinzaX = x; } this.acercar(this.pinza / d, m); this.pinza = d; this.pinzaY = m; return; }
    const g = this.gesto; if (!g) return; if (!g.movio && Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < 4) return; g.movio = true;
    const dx = e.clientX - g.x, dy = e.clientY - g.y; g.x = e.clientX; g.y = e.clientY;
    if (g.modo === 'pelo') { this.seguirPelo(e); return; } if (g.modo === 'pintar') return;
    if (g.modo === 'moldear') { this.moldear(g, e.clientX, e.clientY); return; }
    if (g.modo === 'girar') { const k = 0.35 * Math.min(1, this.cam.dist / 3); this.meta.giro -= dx * k; this.meta.alto = Math.max(-90, Math.min(90, this.meta.alto + dy * k)); this.vel = (-dx * k) / Math.max(1, e.timeStamp - g.t); g.t = e.timeStamp; if (this.foco) { this.enfocar(); Object.assign(this.cam, this.meta); } this.cam.giro = this.meta.giro; this.cam.alto = this.meta.alto; this.pedir(); return; }
    const s = this.seleccion; if (s?.tipo === 'prenda') { const q = this.pj!.puestas.find((k) => k.id === s.id); if (q) this.llevar(q, g.x + (g.ox ?? 0), g.y + (g.oy ?? 0), g.x, g.y); }
    if (s?.tipo === 'joya') this.llevarJoya(s.n, g.x + (g.ox ?? 0), g.y + (g.oy ?? 0), g.x, g.y);
    if (s?.tipo === 'logo') { const a = this.telaEn(s.id, e.clientX, e.clientY); if (a) this.avisos.logo(s.id, s.n, a); }
    if (s?.tipo === 'tatuaje') { const a = this.anclaEn(g.x + (g.ox ?? 0), g.y + (g.oy ?? 0)); if (a) this.avisos.tatuaje(s.n, { ancla: a }); }
  };
  private arriba = (e: PointerEvent) => {
    if (!this.punteros.delete(e.pointerId)) return; const g = this.gesto; this.gesto = null; if (this.bajo && e.pointerType !== 'mouse') this.iluminar(null); if (!g || !this.pj) return;
    if (g.modo === 'pelo') { this.dejarPelo(e.type === 'pointerup'); return; }
    if (g.modo === 'pintar') { if (!g.movio && e.type === 'pointerup') this.avisos.mechon(this.mechonEn(e.clientX, e.clientY)); return; }
    if (!g.movio && this.salon) { if (this.salon.herramienta === 'pinza' && e.type === 'pointerup') { const z = this.zonaPelo(e.clientX, e.clientY); if (z) this.avisos.pinza(z); else this.avisos.sinEfecto('pelo'); } return; }
    if (!g.movio) { if (!this.enPose) this.avisos.seleccion(this.tocar(e.clientX, e.clientY).s); return; }
    if (g.modo === 'mover') this.terminar(g, e.type === 'pointerup' ? e : undefined); else if (g.modo === 'moldear') this.vel = 0; else if (e.timeStamp - g.t > 80) this.vel = 0;
    this.pedir();
  };
  /** Fin de un arrastre. Si el sistema lo cortó, la prenda queda en el último lugar conocido. */
  private terminar(g: Escena['gesto'], e?: PointerEvent): void {
    if (g?.modo !== 'mover' || !g.movio) return; const s = this.seleccion, x = e?.clientX ?? g.x, y = e?.clientY ?? g.y; if (s?.tipo === 'joya') { if (e) this.soltarJoya(s.n, x + (g.ox ?? 0), y + (g.oy ?? 0), x, y); else this.soltarJoya(s.n); return; }
    // Soltado lejos del cuerpo, vuelve al catálogo; cerca del borde queda en el último punto de piel
    if (s?.tipo === 'tatuaje') { if (e) this.soltarTatuaje(s.n, x + (g.ox ?? 0), y + (g.oy ?? 0), x, y); return; }
    if (s?.tipo !== 'prenda') return;
    void this.soltar(s.id, () => this.leer().puestas.find((k) => k.id === s.id), x + (g.ox ?? 0), y + (g.oy ?? 0), x, y);
  }
  private salir = () => { cancelAnimationFrame(this.buscar); if (!this.gesto) this.iluminar(null); };
  private separacion(): number { const [a, b] = [...this.punteros.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; }
  private medio(k: 'x' | 'y' = 'y'): number { const [a, b] = [...this.punteros.values()]; return (a[k] + b[k]) / 2; }
  private rueda = (e: WheelEvent) => { e.preventDefault(); this.acercar(Math.exp(e.deltaY * 0.0012), e.clientY); };
/** Metros de personaje que entran en un píxel, a la distancia dada. */
  private porPixel(dist: number): number { return (2 * Math.tan((this.camara.fov * Math.PI) / 360) * dist * Math.cos((this.meta.alto * Math.PI) / 180)) / this.lienzo.clientHeight; }
  /** Acerca hacia el punto señalado: lo que está bajo el dedo queda bajo el dedo. */
  acercar(f: number, y?: number): void {
    if (this.foco) { const h = this.foco.hondo, l = THREE.MathUtils.clamp((this.meta.dist - h) * f, 0.12, 6); this.meta.dist = l + h; this.enfocar(); this.animando = true; this.pedir(); return; }
    const m = this.meta, antes = m.dist, b = this.lienzo.getBoundingClientRect(); m.dist = Math.max(0.35, Math.min(9, antes * f));
    if (y !== undefined) this.subirMira((b.top + b.height / 2 - y) * (this.porPixel(antes) - this.porPixel(m.dist))); this.animando = true; this.pedir();
  }
  private subirMira(d: number): void { if (this.foco) { this.foco.sube += d; this.enfocar(); return; } this.meta.y = Math.max(this.piso.position.y, Math.min(this.cuerpo.alto || 1.9, this.meta.y + d)); }

  // ---------- Calidad adaptable ----------
  /** Suavizado y escala mientras algo se mueve. Quieto siempre se dibuja en calidad completa. */
  private static NIVELES = [[4, 1], [2, 1], [2, 0.75], [0, 0.6]] as const;
  nivel = 0;
  /** Automática mide y se acomoda sola, partiendo de lo que ya aprendió de este equipo; alta no baja nunca; liviana usa lo mínimo mientras algo se mueve. */
  fluidez(modo: Fluidez): void { this.modo = modo; const s = Number(nivelGuardado()); this.nivel = modo === 'liviana' ? Escena.NIVELES.length - 1 : modo === 'alta' ? 0 : Math.max(0, Math.min(Escena.NIVELES.length - 1, s) - 1) || 0; this.cadencia.length = 0; this.pedir(); }
  private modo: Fluidez = 'auto'; private rapido?: THREE.WebGLRenderTarget; private cadencia: number[] = []; private ultimoCuadro = -1e9; private relojQuieto = 0; private quieto = false;
  private calidad(calculo: boolean): THREE.WebGLRenderTarget {
    const t = performance.now(), dt = t - this.ultimoCuadro; this.ultimoCuadro = t; clearTimeout(this.relojQuieto);
    if (this.quieto) { this.quieto = false; this.cadencia.length = 0; return this.destino; }
    // Los cuadros que solo respiran van espaciados a propósito: no dicen nada del equipo
    if (this.respirando && !this.animando && !this.gesto && Math.abs(this.vel) <= 0.002) { this.cadencia.length = 0; this.ultimoCuadro = -1e9; return this.nivel ? this.lienzoDeNivel(1) : this.destino; }
    // Solo cuenta el dibujo: si el cuadro incluyó cálculo de cuerpo o ropa, bajar la resolución no ayudaría
    // Un hueco largo es una pausa solo si nadie había pedido dibujar: si estaba pedido, el equipo no llegó
    if (calculo || (dt > 400 && t - this.pedidoEn < 200)) this.cadencia.length = 0; else this.cadencia.push(dt);
    if (this.cadencia.length >= 12 || (this.cadencia.length >= 4 && this.cadencia.reduce((a, b) => a + b, 0) > 1200)) { const m = [...this.cadencia].sort((a, b) => a - b)[this.cadencia.length >> 1]; this.cadencia.length = 0; if (m > LENTO && this.modo === 'auto' && this.nivel < Escena.NIVELES.length - 1) { this.nivel++; try { localStorage.setItem(CLAVE_NIVEL, String(this.nivel)); } catch { /* sin memoria: vuelve a medir la próxima */ } } }
    if (!this.nivel) return this.destino;
    this.relojQuieto = window.setTimeout(() => { this.quieto = true; this.pedir(); }, 220); return this.lienzoDeNivel(this.nivel);
  }
  private lienzoDeNivel(n: number): THREE.WebGLRenderTarget {
    const [muestras, e] = Escena.NIVELES[n], w = Math.round(this.destino.width * e), h = Math.round(this.destino.height * e);
    if (!this.rapido || this.rapido.width !== w || this.rapido.height !== h || this.rapido.samples !== muestras) { this.rapido?.dispose(); this.rapido = Escena.lienzoDe(w, h, muestras); }
    return this.rapido;
  }
  private static lienzoDe(w: number, h: number, samples: number): THREE.WebGLRenderTarget { const r = new THREE.WebGLRenderTarget(w, h, { count: 2, samples }); r.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); return r; }

  /** Si alguna de estas uñas quedó debajo de un guante o un zapato. */
  unasTapadas(l: number[]): boolean { return !!this.manicura?.tapadas(l); }
  /** Acerca la cámara al dorso de una mano (0 izquierda, 1 derecha) o de un pie (2, 3), o a un dedo solo. */
  mirarUnas(grupo: number, dedo = -1): void {
    this.asentar(); const { p, n } = this.manicura.centro(dedo < 0 ? (grupo > 1 ? [0, 1, 2, 3, 4] : [1, 2, 3, 4]).map((i) => grupo * 5 + i) : [dedo]), pie = grupo > 1, solo = dedo >= 0;
    const giro = pie ? 0 : (Math.atan2(n[0], n[2]) * 180) / Math.PI, alto = pie ? 52 : THREE.MathUtils.clamp((Math.asin(n[1]) * 180) / Math.PI, 0, 60), d = solo ? 0.2 : pie ? 0.36 : 0.4, h = this.lienzo.clientHeight || 1, w = this.lienzo.clientWidth || 1;
    this.foco = { p, sube: 0, hondo: 0 }; Object.assign(this.meta, { giro: this.meta.giro + ((((giro - this.meta.giro) % 360) + 540) % 360) - 180, alto, dist: d * Math.max(1, h / w) }); this.enfocar(); this.vel = 0; this.animando = true; this.pedir();
  }
  /** Punto que la cámara sigue de cerca: al girar o acercar no sale de cuadro, aunque esté lejos del eje. */ private foco: { p: number[]; sube: number; hondo: number } | null = null;
  /** Corrimiento por el mando, en fracción del ancho. */ private lado = 0;
  private enfocar(): void {
    const F = this.foco, m = this.meta; if (!F) return; m.alto = THREE.MathUtils.clamp(m.alto, -70, 70); const p = F.p, G = (m.giro * Math.PI) / 180, A = (m.alto * Math.PI) / 180, z = p[0] * Math.sin(G) + p[2] * Math.cos(G), x = p[0] * Math.cos(G) - p[2] * Math.sin(G), lejos = Math.max(0.05, m.dist - F.hondo);
    m.y = (p[1] * Math.cos(A) - z * Math.sin(A)) / Math.cos(A) + F.sube; F.hondo = p[1] * Math.sin(A) + z * Math.cos(A) - m.y * Math.sin(A); m.dist = lejos + F.hondo; m.x = this.lado + x / (2 * Math.tan((this.camara.fov * Math.PI) / 360) * lejos * ((this.lienzo.clientWidth || 1) / (this.lienzo.clientHeight || 1)));
  }
  // ---------- Capturas ----------
  /** Dibuja aparte, sin tocar la pantalla, y devuelve los píxeles con transparencia. */
  private captura(W: number, H: number, trozo: number[] | null = null): ImageData {
    const [w, h] = trozo ? [trozo[2], trozo[3]] : [W, H];
    this.recalcular(); this.acomodar(0); if (this.enPose) this.posador.ya(); const asp = this.camara.aspect, D = Escena.lienzoDe(w, h, 4), F = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }), u = this.final.uniforms; this.cuadroFoto = [W, H]; this.trozo = trozo; this.camara.aspect = W / H; this.camara.updateProjectionMatrix(); this.ubicar(); if (trozo) (u.trozo.value as THREE.Vector4).set(w / W, h / H, trozo[0] / W, 1 - (trozo[1] + h) / H);
    const g = 0.75 * Math.max(1, H / 900) * THREE.MathUtils.clamp(2.4 / this.cam.dist, 0.55, 1.1); (u.paso.value as THREE.Vector2).set(g / w, g / h); u.tColor.value = D.textures[0]; u.tLinea.value = D.textures[1]; u.tProf.value = D.depthTexture;
    const sel = [...this.piezas.values()].map((z) => z.malla.material.uniforms.seleccion.value as THREE.Color), eran = sel.map((c) => c.getHex()); for (const c of sel) c.set(0);
    this.render.setClearColor(0, 0); this.render.setRenderTarget(D); this.render.clear(); this.render.render(this.escena, this.camara); this.render.setRenderTarget(F); this.render.clear(); this.render.render(this.cuadro, this.camaraCuadro);
    const crudo = new Uint8Array(w * h * 4); this.render.readRenderTargetPixels(F, 0, 0, w, h, crudo); this.render.setRenderTarget(null); D.dispose(); F.dispose(); sel.forEach((c, i) => c.setHex(eran[i])); this.cuadroFoto = this.trozo = null; (u.trozo.value as THREE.Vector4).set(1, 1, 0, 0); this.camara.aspect = asp; this.camara.updateProjectionMatrix(); this.ubicar(); this.pedir();
    const s = new ImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((h - 1 - y) * w + x) * 4, o = (y * w + x) * 4, a = crudo[i + 3]; for (let k = 0; k < 3; k++) s.data[o + k] = a ? Math.min(255, (crudo[i + k] * 255) / a) : 0; s.data[o + 3] = a; } return s;
  }
  /** Foto grande, por partes para no pedirle a la placa una imagen enorme. `entera` acomoda el cuerpo completo; si no, va lo que se ve. */
  foto(w: number, h: number, conFondo: boolean, entera: boolean): HTMLCanvasElement {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; if (!x) throw new Error('Sin lienzo para la foto');
    if (conFondo && !this.decorado.hay) { const g = x.createLinearGradient(0, 0, 0, h); for (const [p, k] of [[0, '#fbf7ee'], [0.62, '#fbf7ee'], [0.62, '#e9d9a8'], [0.63, '#e9d9a8'], [0.63, '#f6eed9'], [1, '#f6eed9']] as const) g.addColorStop(p, k); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    const antes = { ...this.cam }, L = 1600, M = Math.ceil(h / 400) + 4; this.recalcular(); this.acomodar(0); if (this.enPose) this.posador.ya(); this.sinPiso = this.decorado.oculto = !conFondo;
    try {
      if (entera) { const B = this.enPose && this.posador.activa ? this.posador.caja : null, tope = Math.max(this.cuerpo.alto, B?.tope ?? 0), bajo = this.piso.position.y - 0.03, ancho = Math.max(0.6, B ? this.posador.anchoDe(this.cam.giro) : 0.95) + 0.12; Object.assign(this.cam, { x: 0, alto: THREE.MathUtils.clamp(this.cam.alto, -8, 14), y: (tope + bajo) / 2, dist: (Math.max(tope - bajo, (ancho * h) / w) * 1.12) / 2 / Math.tan((this.camara.fov * Math.PI) / 360) }); } else if (!this.foco) this.cam.x = 0;
      const t = document.createElement('canvas'), tx = t.getContext('2d')!; for (let y = 0; y < h; y += L) for (let k = 0; k < w; k += L) { const x0 = Math.max(0, k - M), y0 = Math.max(0, y - M), tw = Math.min(w, k + L + M) - x0, th = Math.min(h, y + L + M) - y0; t.width = tw; t.height = th; tx.putImageData(this.captura(w, h, [x0, y0, tw, th]), 0, 0); const a = Math.min(L, w - k), b = Math.min(L, h - y); x.drawImage(t, k - x0, y - y0, a, b, k, y, a, b); }
    } finally { this.sinPiso = this.decorado.oculto = false; Object.assign(this.cam, antes); this.ubicar(); this.pedir(); }
    return c;
  }
  /** Lo que se ve ahora, para el cuentagotas. */
  pixeles(): ImageData { return this.captura(this.lienzo.clientWidth, this.lienzo.clientHeight); }
  /** Miniatura: cuerpo entero, o solo una prenda o joya sobre fondo vacío. */
  miniatura(w: number, h: number, solo?: string, giroExtra = 0): string {
    const antes = { ...this.cam }, meta = { ...this.meta }, V = new Map<THREE.Object3D, boolean>(), vuelve: (() => void)[] = [], tan = Math.tan((this.camara.fov * Math.PI) / 360); this.recalcular(); this.sinPiso = this.decorado.oculto = true;
    if (solo) {
      const f = JOYAS.get(solo), malla = f ? this.joyero.malla : this.piezas.get(solo)!.malla, l = f ? this.joyero.formas((j) => j.id === solo).map((x) => x.pos) : [this.piezas.get(solo)!.prenda.pos]; for (const o of this.grupo.children) { if (o === this.piso || o === this.decorado.malla) continue; V.set(o, o.visible); o.visible = o === malla; }
      let giro = 18, alto = 6; if (f) { if (f.par) l.length = 1; const n = puntoDe(this.cuerpo, this.lugarJoya(solo)).n, [g, a] = f.foto ?? [(Math.atan2(n[0], n[2]) * 180) / Math.PI + (f.modo === 'punto' ? 24 : -16), f.modo === 'lazo' ? 24 : 8]; giro = g; alto = a; }
      // Del calzado se muestra uno solo, casi de perfil
      if (FICHAS.get(solo)?.capa === 'calzado') { const p = this.piezas.get(solo)!, x = p.prenda.pos, todo = p.malla.geometry.index!, uno: number[] = []; for (let i = 0; i < todo.count; i += 3) if (x[p.prenda.mapa[todo.getX(i)] * 3] > 0) uno.push(todo.getX(i), todo.getX(i + 1), todo.getX(i + 2)); p.malla.geometry.setIndex(uno); vuelve.push(() => p.malla.geometry.setIndex(todo)); l[0] = l[0].filter((_, i) => x[i - (i % 3)] > 0); giro = 58; alto = 16; }
      // Medidas del objeto tal como lo ve la cámara, para que quede en el centro
      const G = (giro * Math.PI) / 180, A = (alto * Math.PI) / 180, m = [9, 9, 9], M = [-9, -9, -9]; for (const p of l) for (let i = 0; i < p.length; i += 3) { const z = p[i] * Math.sin(G) + p[i + 2] * Math.cos(G), q = [p[i] * Math.cos(G) - p[i + 2] * Math.sin(G), p[i + 1] * Math.cos(A) - z * Math.sin(A), p[i + 1] * Math.sin(A) + z * Math.cos(A)]; for (let k = 0; k < 3; k++) { m[k] = Math.min(m[k], q[k]); M[k] = Math.max(M[k], q[k]); } }
      const c = [0, 1, 2].map((k) => (m[k] + M[k]) / 2), y = c[1] / Math.cos(A), lejos = Math.max(M[1] - m[1], ((M[0] - m[0]) * h) / w) * (f?.modo === 'lazo' && M[0] - m[0] < 0.04 ? 1.45 : 1.18) / 2 / tan, d = Math.max(0.5, lejos), hondo = c[2] - y * Math.sin(A); this.camara.zoom = d / lejos;
      Object.assign(this.cam, { giro, alto, y, dist: d + hondo + (M[2] - m[2]) / 2 * (lejos < 0.4 ? 0 : 1), x: 0 }); this.cam.x = c[0] / (2 * tan * (this.cam.dist - hondo) * (w / h) / this.camara.zoom); if (f?.par) this.joyero.malla.geometry.setDrawRange(0, this.joyero.malla.geometry.drawRange.count / 2);
    } else { this.acomodar(0); const bajo = this.piso.position.y, B = this.enPose ? { tope: this.posador.caja.tope, ancho: this.posador.anchoDe(12 + giroExtra) + 0.06 } : { tope: 0, ancho: 0.95 }, tope = Math.max(this.cuerpo.alto, B.tope); Object.assign(this.cam, { x: 0, giro: 12 + giroExtra, alto: 0, y: (tope + bajo) / 2, dist: (Math.max(tope - bajo, (B.ancho * h) / w) * 1.08) / 2 / tan }); }
    const d = this.captura(w, h); this.camara.zoom = 1; this.camara.updateProjectionMatrix(); Object.assign(this.cam, antes); Object.assign(this.meta, meta); this.sinPiso = this.decorado.oculto = false; for (const [o, v] of V) o.visible = v; for (const v of vuelve) v(); if (solo && JOYAS.has(solo)) this.sucio.joyas = true; this.ubicar(); this.pedir();
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d')!.putImageData(d, 0, 0); return c.toDataURL('image/webp', 0.85);
  }

  // ---------- Dibujo: solo cuando algo cambia ----------
  private pedidoEn = 0;
  pedir = () => { if (!this.pedido && this.vivo) { this.pedidoEn = performance.now(); this.pedido = requestAnimationFrame(this.dibujar); } };
  private dibujar = (t: number) => {
    this.pedido = 0; if (!this.cuerpo || !this.pj) return; const dt = Math.min(50, t - this.antes || 16); this.antes = t;
    if (!this.gesto && Math.abs(this.vel) > 0.002) { this.meta.giro += this.vel * dt; if (this.foco) { this.enfocar(); Object.assign(this.cam, this.meta); } this.cam.giro = this.meta.giro; this.vel *= Math.exp(-dt / 260); this.pedir(); }
    if (this.animando) { const k = 1 - Math.exp(-dt / 90); let q = 0; for (const e of ['giro', 'alto', 'dist', 'y', 'x'] as const) { const d = this.meta[e] - this.cam[e]; this.cam[e] += d * k; q = Math.max(q, Math.abs(d) * (e === 'x' ? 20 : 1)); } if (q > 0.002) this.pedir(); else { Object.assign(this.cam, this.meta); this.animando = false; } }
    if (this.caidos.avanzar(dt / 1000)) this.pedir();
    // La cámara se acomoda o la prenda recién llegó: sigue bajo el puntero
    const l = this.llevada; if (l && (this.animando || (l.espera && this.piezas.has(l.id)))) { const q = this.leer().puestas.find((k) => k.id === l.id); if (q) { const f = l.fuera; this.llevar(q, l.x, l.y); this.llevada!.fuera = f; } }
    const calculo = Object.values(this.sucio).some(Boolean); this.recalcular(); this.acomodar(dt); this.encuadrar(); this.ubicar(); const D = this.calidad(calculo); if (this.borrador && !this.reloj) this.reloj = window.setTimeout(this.rematar, 180);
    const s = this.seleccion; for (const [id, z] of this.piezas) (z.malla.material.uniforms.seleccion.value as THREE.Color).set(s?.tipo === 'prenda' && s.id === id ? '#ff4f93' : '#000000');
    const ini = performance.now(), g = 0.75 * Math.max(1, D.height / 900) * THREE.MathUtils.clamp(2.4 / this.cam.dist, 0.55, 1.1);
    (this.final.uniforms.paso.value as THREE.Vector2).set(g / D.width, g / D.height); const fu = this.final.uniforms; fu.tColor.value = D.textures[0]; fu.tLinea.value = D.textures[1]; fu.tProf.value = D.depthTexture; this.render.setClearColor(0, 0);
    this.render.setRenderTarget(D); this.render.clear(); this.render.render(this.escena, this.camara); this.render.setRenderTarget(null); this.render.render(this.cuadro, this.camaraCuadro); if (this.guiada) this.dibujarGuia(); this.dibujarLupa(); this.tiempos.dibujo = performance.now() - ini; this.tiempos.cuadros++;
  };
  liberar(): void {
    this.vivo = false; clearInterval(this.relojPelo); this.cuero.liberar(); this.relieveDeMuestra.liberar(); for (const m of this.moldesDeDibujo) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } clearTimeout(this.reloj); clearTimeout(this.relojQuieto); clearTimeout(this.relojGuia); clearTimeout(this.relojAire); this.posador?.liberar(); this.costura?.liberar(); this.silueta?.liberar(); this.rapido?.dispose(); cancelAnimationFrame(this.pedido); this.observador.disconnect(); const l = this.lienzo;
    l.removeEventListener('pointerdown', this.abajo); l.removeEventListener('pointermove', this.mover); l.removeEventListener('pointerup', this.arriba); l.removeEventListener('pointercancel', this.arriba); l.removeEventListener('pointerleave', this.salir); cancelAnimationFrame(this.buscar); l.removeEventListener('wheel', this.rueda);
    this.grupo.traverse((o) => { if (o instanceof THREE.Mesh) { (o.geometry as THREE.BufferGeometry).dispose(); (o.material as THREE.Material).dispose(); } }); for (const z of this.piezas.values()) z.relieve?.liberar();
    this.decorado.liberar(); this.joyero?.liberar(); this.tinta?.liberar(); this.maquillaje.liberar(); this.manicura?.liberar(); soltarEstampas(); soltarLogos(); for (const t of this.texturas.values()) t.dispose(); this.destino.dispose(); this.final.dispose(); this.render.dispose();
  }
}
