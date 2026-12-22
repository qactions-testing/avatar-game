import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { fragmento, fragmentoFinal, vertice, verticeFinal } from './shaders';
import { VARIANTES, type IdVariante } from './variantes';

// Los colores se eligen y se mezclan tal como se ven en pantalla, como en una ilustración.
THREE.ColorManagement.enabled = false;

export type Vista = 'cara' | 'cuerpo';
export interface Aspecto { variante: IdVariante; piel: string; vestido: string; pelo: string }
type Parte = 'cuerpo' | 'ojos' | 'cejas' | 'pestanas' | 'pelo' | 'vestido';

const PARTES: Record<Parte, { mapa: string; zona: number; modo: string; lados: THREE.Side }> = {
  cuerpo: { mapa: 'piel', zona: 0.2, modo: 'PIEL', lados: THREE.FrontSide },
  vestido: { mapa: 'vestido', zona: 0.4, modo: 'TELA', lados: THREE.DoubleSide },
  pelo: { mapa: 'pelo', zona: 0.6, modo: 'PELO', lados: THREE.DoubleSide },
  ojos: { mapa: 'ojos', zona: 0.88, modo: 'OJO', lados: THREE.FrontSide },
  cejas: { mapa: 'cejas', zona: 0.92, modo: 'RECORTE', lados: THREE.DoubleSide },
  pestanas: { mapa: 'pestanas', zona: 0.96, modo: 'RECORTE', lados: THREE.DoubleSide },
};

export class Escena {
  private render: THREE.WebGLRenderer;
  private escena = new THREE.Scene();
  private camara = new THREE.PerspectiveCamera(24, 1, 0.1, 20);
  private control: OrbitControls;
  private destino: THREE.WebGLRenderTarget;
  private final: THREE.ShaderMaterial;
  private cuadro = new THREE.Scene();
  private camaraCuadro = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private materiales = new Map<Parte, THREE.ShaderMaterial>();
  private observador: ResizeObserver;
  private pedido = 0;
  private alto = 1.8;
  private vistaActual: Vista = 'cuerpo';

  constructor(private lienzo: HTMLCanvasElement) {
    this.render = new THREE.WebGLRenderer({ canvas: lienzo, alpha: true, antialias: false, powerPreference: 'high-performance' });
    this.render.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.render.setClearColor(0x000000, 0);
    this.destino = new THREE.WebGLRenderTarget(4, 4, { count: 2, samples: 4 });
    this.destino.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.final = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: verticeFinal, fragmentShader: fragmentoFinal, depthTest: false, blending: THREE.NoBlending,
      uniforms: {
        tColor: { value: this.destino.textures[0] }, tLinea: { value: this.destino.textures[1] }, tProf: { value: this.destino.depthTexture },
        paso: { value: new THREE.Vector2() }, linea: { value: 1 }, lineaColor: { value: 0 }, cerca: { value: this.camara.near }, lejos: { value: this.camara.far },
      },
    });
    this.cuadro.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.final));
    this.control = new OrbitControls(this.camara, lienzo);
    this.control.enablePan = false; this.control.minDistance = 0.7; this.control.maxDistance = 7;
    this.control.addEventListener('change', this.pedir);
    this.observador = new ResizeObserver(this.medir); this.observador.observe(lienzo);
  }

  async cargar(ruta: string): Promise<void> {
    const texturas = new THREE.TextureLoader();
    const textura = async (n: string) => {
      const t = await texturas.loadAsync(`${ruta}/${n}.webp`);
      t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
    };
    const [glb] = await Promise.all([
      new GLTFLoader().loadAsync(`${ruta}/personaje.glb`),
      ...(Object.keys(PARTES) as Parte[]).map(async (p) => {
        const d = PARTES[p];
        this.materiales.set(p, new THREE.ShaderMaterial({
          glslVersion: THREE.GLSL3, vertexShader: vertice, fragmentShader: fragmento, side: d.lados, blending: THREE.NoBlending, defines: { [d.modo]: '' },
          uniforms: {
            mapa: { value: await textura(d.mapa) },
            base: { value: new THREE.Color('#1c1210') }, labios: { value: new THREE.Color('#c63f3c') }, parpado: { value: new THREE.Color('#4a2a22') },
            zona: { value: d.zona }, borde: { value: 0 }, profundo: { value: 0 }, degradado: { value: 0 }, sombra: { value: 0 }, textura: { value: 0 }, brillo: { value: 0 }, contraluz: { value: 0 },
          },
        }));
      }),
    ]);
    glb.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const nombre = o.name.replace(/_x$/, '');
      const m = this.materiales.get(nombre as Parte);
      if (!m) throw new Error(`Parte desconocida: ${o.name}`);
      o.material = m;
    });
    this.escena.add(glb.scene);
    this.alto = new THREE.Box3().setFromObject(glb.scene).max.y;
    this.vista(this.vistaActual);
  }

  aplicar(a: Aspecto): void {
    const v = VARIANTES[a.variante];
    for (const m of this.materiales.values()) {
      for (const k of ['borde', 'profundo', 'degradado', 'sombra', 'textura', 'brillo', 'contraluz'] as const) m.uniforms[k]!.value = v[k];
    }
    const color = (p: Parte, c: string) => (this.materiales.get(p)?.uniforms.base!.value as THREE.Color | undefined)?.set(c);
    color('cuerpo', a.piel); color('vestido', a.vestido); color('pelo', a.pelo);
    const piel = new THREE.Color(a.piel);
    (this.materiales.get('cuerpo')?.uniforms.parpado!.value as THREE.Color | undefined)?.copy(piel).multiplyScalar(0.42);
    this.final.uniforms.linea!.value = v.linea; this.final.uniforms.lineaColor!.value = v.lineaColor;
    this.grosor = v.grosor; this.pedir();
  }
  private grosor = 1;

  vista(v: Vista): void {
    this.vistaActual = v;
    const asp = this.camara.aspect, tan = Math.tan((this.camara.fov * Math.PI) / 360);
    const [y, alto, ancho] = v === 'cara' ? [this.alto - 0.2, 0.52, 0.46] : [this.alto / 2, this.alto * 1.1, 0.8];
    const d = Math.max(alto, ancho / asp) / 2 / tan;
    this.control.target.set(0, y, 0); this.camara.position.set(0, y, d); this.control.update(); this.pedir();
  }

  /** Giro en grados, para capturas y pruebas. */
  girar(g: number): void {
    const t = this.control.target, r = this.camara.position.distanceTo(t), a = (g * Math.PI) / 180;
    this.camara.position.set(t.x + Math.sin(a) * r, t.y, t.z + Math.cos(a) * r); this.control.update(); this.pedir();
  }

  private medir = () => {
    const w = this.lienzo.clientWidth, h = this.lienzo.clientHeight; if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio, 2);
    this.render.setPixelRatio(dpr); this.render.setSize(w, h, false);
    this.destino.setSize(Math.round(w * dpr), Math.round(h * dpr));
    this.camara.aspect = w / h; this.camara.updateProjectionMatrix(); this.vista(this.vistaActual);
  };

  /** Solo se dibuja cuando algo cambia. */
  private pedir = () => { if (!this.pedido) this.pedido = requestAnimationFrame(this.dibujar); };
  private dibujar = () => {
    this.pedido = 0;
    const g = this.grosor * Math.max(1, this.destino.height / 900) * THREE.MathUtils.clamp(2.4 / this.camara.position.distanceTo(this.control.target), 0.55, 1.1);
    (this.final.uniforms.paso!.value as THREE.Vector2).set(g / this.destino.width, g / this.destino.height);
    this.render.setRenderTarget(this.destino); this.render.clear(); this.render.render(this.escena, this.camara);
    this.render.setRenderTarget(null); this.render.render(this.cuadro, this.camaraCuadro);
  };

  liberar(): void {
    cancelAnimationFrame(this.pedido); this.observador.disconnect(); this.control.dispose(); this.destino.dispose();
    this.escena.traverse((o) => { if (o instanceof THREE.Mesh) (o.geometry as THREE.BufferGeometry).dispose(); });
    for (const m of this.materiales.values()) { (m.uniforms.mapa!.value as THREE.Texture).dispose(); m.dispose(); }
    this.render.dispose();
  }
}
