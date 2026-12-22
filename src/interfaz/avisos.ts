import { create } from 'zustand';
/** Preguntas de sí o no, avisos breves y cuentagotas: se piden desde cualquier panel y los muestra App. */
interface Avisos { pregunta: { texto: string; si: string; responder: (ok: boolean) => void } | null; aviso: string; gotero: ((c: string | null) => void) | null }
export const useAvisos = create<Avisos>()(() => ({ pregunta: null, aviso: '', gotero: null }));
export const confirmar = (texto: string, si: string): Promise<boolean> => new Promise((f) => useAvisos.setState({ pregunta: { texto, si, responder: (ok) => { useAvisos.setState({ pregunta: null }); f(ok); } } }));
let reloj = 0;
export function avisar(aviso: string): void { clearTimeout(reloj); useAvisos.setState({ aviso }); reloj = window.setTimeout(() => useAvisos.setState({ aviso: '' }), 3500); }
export const pedirColor = (): Promise<string | null> => new Promise((f) => useAvisos.setState({ gotero: (c) => { useAvisos.setState({ gotero: null }); f(c); } }));
