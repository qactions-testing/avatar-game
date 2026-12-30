import type { ReactNode } from 'react';
const D: Record<string, ReactNode> = {
  cuerpo: <><circle cx="12" cy="4.5" r="2.5" /><path d="M8 21l1.2-7L7 10.5C7 9 8.5 8.5 12 8.5s5 .5 5 2L14.8 14 16 21M12 15v6" /></>,
  cara: <><path d="M6 10c0-4 2.5-7 6-7s6 3 6 7c0 5-3 11-6 11S6 15 6 10z" /><path d="M9 10.500h.01M15 10.500h.01M10 16c1.3 1 2.7 1 4 0" /></>,
  piel: <><path d="M12 3s6.5 7 6.5 11.500a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3z" /><path d="M9 15a3 3 0 0 0 3 3" /></>,
  ojos: <><path d="M2.5 12S6 6 12 6s9.5 6 9.5 6S18 18 12 18s-9.5-6-9.5-6z" /><circle cx="12" cy="12" r="2.8" /></>,
  pelo: <><path d="M5 21c1-4-1-7 0-11 .8-4 3.5-7 7-7s6.2 3 7 7c1 4-1 7 0 11" /><path d="M8.5 21c.5-3-.5-6 0-9 3-.5 5-2 6-4 .8 1.5 1 3 1 5 0 3-.5 5 0 8" /></>,
  ropa: <path d="M8.5 3.500L3 6.500l2 4.5 2.5-1V20.500h9V10l2.5 1 2-4.5-5.5-3c-.8 1.7-2 2.5-3.5 2.500s-2.7-.8-3.5-2.500z" />,
  maquillaje: <><path d="M4 21v-7h6v7zM5 14V9.500l4-3V14" /><path d="M15.5 21v-8.500h3V21zM15 12.500c0-3 .5-7 2-9.5 1.5 2.5 2 6.5 2 9.500z" /></>,
  tatuaje: <><circle cx="12" cy="12" r="2.2" /><path d="M12 9.800C9 7 10 3.5 12 3.500S15 7 12 9.800zM14.1 11.300c1.7-3.7 5.3-3.6 6-1.700s-2.2 4-6 1.700zM13.3 13.800c4 .5 5 4 3.3 5.200s-4.5-1.2-3.3-5.200zM10.7 13.800c1.2 4-1.6 6.4-3.3 5.200s-.7-4.7 3.3-5.200zM9.9 11.300c-3.8 2.3-6.7.200-6-1.700s4.3-2 6 1.700z" /></>,
  escena: <><rect x="3" y="4.500" width="18" height="15" rx="2" /><path d="M3 16l5-5 4 4 3-3 6 5.500" /><circle cx="15.500" cy="8.800" r="1.600" /></>,
  guardados: <path d="M12 20.500S3.5 15 3.5 9A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.5 2c0 6-8.5 11.5-8.5 11.500z" />,
  deshacer: <path d="M8 5L4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3" />, rehacer: <path d="M16 5l4 4-4 4M20 9H10a6 6 0 0 0 0 12h3" />,
  estrella: <path d="M12 3.500l2.6 5.5 6 .8-4.4 4.2 1.1 6L12 17.1 6.7 20l1.1-6L3.4 9.800l6-.8z" />,
  gotero: <path d="M14 6l4 4M12.5 7.500l4 4L8 20H4v-4zM15 5l1.5-1.500a2.5 2.5 0 0 1 4 4L19 9" />,
  borrar: <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5" />,
  cerrar: <path d="M6 6l12 12M18 6L6 18" />, opciones: <><path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="2.600" /><circle cx="8" cy="17" r="2.600" /></>,
  panel: <path d="M15 5l-7 7 7 7" />, moldear: <path d="M9 12V5a1.5 1.5 0 0 1 3 0v6m0-1a1.5 1.5 0 0 1 3 0v1.500a1.5 1.5 0 0 1 3 0V16a5 5 0 0 1-5 5h-1c-2 0-3-1-4-2.500L5 14.500c-.6-1 .8-2.2 1.8-1.300L9 15" />,
  util_tijera: <><circle cx="6" cy="6.500" r="2.800" /><circle cx="6" cy="17.500" r="2.800" /><path d="M8.300 8.200L20 17M8.300 15.800L20 7" /></>, util_maquina: <path d="M8 9h8l-1 11.500h-6zM7 9V5.500h10V9M8.500 5.500V3M12 5.500V3M15.500 5.500V3M12 13v3" />,
  sonido: <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" />, mudo: <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5" />, util_degrade: <path d="M6 4v3M10 4v5M14 4v5M18 4v3M6 10v2M10 12v2.500M14 12v2.500M18 10v2M10 18v.500M14 18v.500M4 21.500h16" />, util_entresacar: <><circle cx="6" cy="6.500" r="2.800" /><circle cx="6" cy="17.500" r="2.800" /><path d="M8.300 8.200L20 17M8.300 15.800L20 7M13.500 8.500l1.500 2.300M16.200 6.500l1.500 2.300" /></>, util_navaja: <path d="M3 9.500L15 5l2 5.500L5 15zM16 7.800c3.500 1.200 5 4 3.500 7.200l-3 5" />,
  util_pinza: <path d="M5 4l7 9 7-9M12 13v7.500M8 9.500l1.500 4M16 9.500l-1.500 4M10 20.500h4" />, util_crecer: <path d="M7 21c0-5-2-7 0-12M12 21c0-7 1.500-10 0-17M9 7l3-3 3 3M17 21c0-5 2-7 0-12" />, util_girar: <path d="M4 12c0-2.500 3.500-4 8-4s8 1.500 8 4-3.500 4-8 4M12 12l-3 4 3 4" />, espejo: <path d="M12 3v18M9 7L3.500 17H9zM15 7l5.500 10H15z" />,
  girar: <path d="M4 12c0-2.5 3.5-4 8-4s8 1.5 8 4-3.5 4-8 4M12 12l-3 4 3 4" />,
};
export const Icono = ({ de, lleno }: { de: string; lleno?: boolean }) => <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill={lleno ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{D[de]}</svg>;
