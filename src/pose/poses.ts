import datos from '../../contenido/poses.json' with { type: 'json' };
/** Mano: cuánto se cierra cada dedo respecto de la mano suelta (1 puño, 0 suelta, -1 estirado), de índice a meñique. */
export interface Dedos { flex?: number[]; pulgar?: number; /** Separación entre dedos, 1 bien abiertos. */ abrir?: number }
/** Direcciones respecto del pecho: x hacia afuera de ese lado, y hacia arriba, z hacia adelante. */
export interface BrazoPose { brazo?: number[]; ante?: number[]; mano?: number[]; palma?: number[]; /** Apoya la palma en este punto del cuerpo base, en cm. */ en?: number[]; /** El punto está del otro lado. */ cruza?: boolean; /** Hacia dónde apunta el codo. */ codo?: number[]; /** Parte de la mano que apoya: 0 muñeca, 1 nudillos. */ palmaEn?: number; /** Aire entre la mano y la piel, en cm. */ sale?: number; hombro?: number; adelante?: number; muneca?: number[]; dedos?: Dedos }
/** `pie`: corrimiento en cm hacia afuera y hacia adelante. `talon`: grados que sube apoyando los dedos. `punta`: baja la punta de un pie en el aire. */
export interface PiernaPose { pie?: number[]; alto?: number; giro?: number; talon?: number; punta?: number; rodilla?: number }
export interface Pose { id: string; nombre: string; cadera?: { mover?: number[]; giro?: number[] }; torso?: number[]; cabeza?: number[]; brazos?: { i?: BrazoPose; d?: BrazoPose }; piernas?: { i?: PiernaPose; d?: PiernaPose } }
interface BrazoCrudo extends Omit<BrazoPose, 'dedos'> { dedos?: string | Dedos }
const MANOS = datos.manos as Record<string, Dedos>;
const brazo = (b?: BrazoCrudo): BrazoPose | undefined => b && { ...b, dedos: typeof b.dedos === 'string' ? MANOS[b.dedos] : b.dedos };
export const LISTA_POSES: Pose[] = (datos.poses as (Omit<Pose, 'brazos'> & { brazos?: { i?: BrazoCrudo; d?: BrazoCrudo } })[]).map((p) => ({ ...p, brazos: p.brazos && { i: brazo(p.brazos.i), d: brazo(p.brazos.d) } }));
export const POSES = new Map(LISTA_POSES.map((p) => [p.id, p]));
export const QUIETA = 'natural';
