/** Receta de una prenda: qué piezas lleva y con qué medidas. Metros sobre el cuerpo base; las alturas, desde el piso. */
export type Tramos = [number, number][];
export const ESCOTES = ['redondo', 'v', 'cuadrado', 'bote', 'corazon', 'recto', 'caido', 'hombro', 'americano', 'gota', 'alto'] as const;
export interface Escote { forma: (typeof ESCOTES)[number]; /** Media abertura. */ ancho?: number; /** Cuánto baja adelante. */ hondo?: number; /** Cuánto baja atrás. */ atras?: number }
export interface Manga { largo: number; /** [metros desde el hombro, radio mínimo] */ ancho?: Tramos; puno?: number; volado?: number; /** Hombro frunciado: metros que sube. */ globo?: number; /** Descubre el hombro. */ sinHombro?: boolean }
export interface Ruedo { y: number; forma?: 'recto' | 'camisa' | 'cola' | 'diagonal' | 'picos' | 'nudo'; caida?: number; volado?: number; /** Largo de los flecos, en metros. */ flecos?: number }
/** `y` es la altura del ruedo; `abre`, media abertura al frente en metros. */
export interface Capa { y: number; forma?: 'recto' | 'picos' | 'cola'; caida?: number; vuelo?: number; ondas?: number; hondo?: number; abre?: number }
export interface Falda { /** Altura desde la que se separa del cuerpo. */ desde: number; vuelo?: number; curva?: number; /** Sigue el cuerpo sin colgar. */ tubo?: number; ondas?: number; hondo?: number; tablas?: number; tajo?: { ang: number; alto: number }; /** Pisos de volados: altura de cada uno. */ pisos?: number[]; cola?: number; /** Se frunce y se mete hacia adentro en el borde. */ globo?: number }
export interface Pierna { y: number; /** [altura, radio mínimo] */ ancho?: Tramos; puno?: number; tiroCaido?: number; volado?: { y: number; vuelo: number } }
export interface Ingle { /** Altura del corte en la cadera. */ alto: number; cola: 'entera' | 'media' | 'tanga' | 'corto' }
export interface Cuello { tipo: 'banda' | 'mao' | 'alto' | 'volcado' | 'camisa' | 'polo' | 'cubano' | 'bebe' | 'marinero' | 'solapa' | 'chal' | 'capucha' | 'volado' | 'lazo' | 'halter'; alto?: number; ancho?: number; detalle?: boolean }
export interface Cierre { tipo: 'botones' | 'cierre' | 'cruzado' | 'abierto' | 'broches' | 'lazos'; desde?: number; hasta?: number; cuantos?: number; abre?: number; tapeta?: boolean }
export interface Bolsillo { tipo: 'parche' | 'tapa' | 'canguro' | 'cargo' | 'vivo'; donde: 'pecho' | 'pecho1' | 'cadera' | 'cola' | 'muslo'; detalle?: boolean; ancho?: number; alto?: number; y?: number; x?: number }
export interface Cintura { alto?: number; tipo?: 'vincha' | 'elastico'; cordon?: boolean; cinto?: boolean; presillas?: boolean; lazo?: boolean; y?: number; detalle?: boolean }
export interface Breteles { tipo: 'recto' | 'cruzado' | 'halter' | 'atleta' | 'fino'; ancho?: number; x?: number; adelante?: number; atras?: number; atrasX?: number }
export interface Recorte { x: number; y: number; ancho: number; alto: number; lado?: 'adelante' | 'atras'; forma?: 'ovalo' | 'rombo' }
/** Parte de otra tela: franja, manga, costado, canesú, mitad… Metros; `y0` y `y1` son alturas o largo de manga. */
export interface Banda { donde?: 'cuerpo' | 'manga' | 'costado' | 'costadoManga' | 'canesu' | 'raglan' | 'mitad' | 'frente' | 'mangas'; y0?: number; y1?: number; ancho?: number; detalle?: boolean }
export interface Receta {
  base: 'torso' | 'enterito' | 'pantalon' | 'pollera' | 'interior' | 'malla'; /** Pieza del catálogo que se usa como molde. */ malla?: string;
  escote?: Escote; /** Sin mangas: hasta dónde llega el hombro. */ sisa?: number; manga?: Manga; /** Una sola manga. */ unaManga?: boolean; ruedo?: Ruedo; /** Contorno del torso: [altura, metros que se separa]. */ torso?: Tramos; tiro?: number; pierna?: Pierna; ingle?: Ingle; falda?: Falda;
  /** Capa: cae desde el cuello por fuera de los brazos. */ capa?: Capa;
  hombreras?: number; cuello?: Cuello; cierre?: Cierre; bolsillos?: Bolsillo[]; cintura?: Cintura; breteles?: Breteles; recortes?: Recorte[]; bandas?: Banda[]; /** Moño aplicado: lugar y tamaño. */ lazos?: { x: number; y: number; tam: number; atras?: boolean }[]; /** Volados cosidos encima: altura, largo y vuelo. */ volados?: { y: number; largo: number; ondas?: number; donde?: 'cuerpo' | 'escote' }[];
  /** Distancia a la piel. */ separa?: number; /** Orillas con ribete. */ filo?: ('escote' | 'sisa' | 'manga' | 'ruedo' | 'frente' | 'cintura' | 'pierna')[]; peto?: { alto: number; ancho: number };
}
