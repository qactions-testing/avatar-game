import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Escena, type Aspecto, type Vista } from './estilo/escena';
import type { IdVariante } from './estilo/variantes';
import textos from './textos.json';
import './estilos.css';

const COLORES = {
  piel: ['#8f5a3c', '#5a3524', '#c98d63', '#efc3a0'],
  vestido: ['#2f9a3a', '#b3202f', '#2b4fa8', '#e6dccb'],
  pelo: ['#3a2a30', '#7a2a1c', '#c79a55', '#17151a'],
} as const;
const IDS: IdVariante[] = ['A', 'B', 'C'];
const q = new URLSearchParams(location.search);
const inicial = (): Aspecto => ({
  variante: IDS.find((i) => i === q.get('variante')) ?? 'B',
  piel: COLORES.piel[Number(q.get('piel') ?? 0)] ?? COLORES.piel[0],
  vestido: COLORES.vestido[Number(q.get('vestido') ?? 0)] ?? COLORES.vestido[0],
  pelo: COLORES.pelo[Number(q.get('pelo') ?? 0)] ?? COLORES.pelo[0],
});

function App() {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const escena = useRef<Escena | null>(null);
  const [aspecto, setAspecto] = useState(inicial);
  const [vista, setVista] = useState<Vista>(q.get('vista') === 'cara' ? 'cara' : 'cuerpo');
  const [estado, setEstado] = useState<'cargando' | 'listo' | 'error'>('cargando');

  useEffect(() => {
    let vivo = true; let e: Escena | null = null;
    const fallo = (err: unknown) => { console.error(err); if (vivo) setEstado('error'); };
    try {
      e = new Escena(lienzo.current!); escena.current = e;
      e.cargar('/fase2').then(() => { if (vivo) setEstado('listo'); }).catch(fallo);
    } catch (err) { fallo(err); }
    return () => { vivo = false; e?.liberar(); escena.current = null; };
  }, []);
  useEffect(() => { if (estado === 'listo') escena.current?.aplicar(aspecto); }, [aspecto, estado]);
  useEffect(() => {
    if (estado !== 'listo') return;
    escena.current?.vista(vista); escena.current?.girar(Number(q.get('giro') ?? 0));
  }, [vista, estado]);

  return (
    <main data-estado={estado}>
      <canvas ref={lienzo} role="img" aria-label={textos.titulo} />
      {estado !== 'listo' && <p className="aviso" role="status">{textos[estado]}</p>}
      <aside>
        <h1>{textos.titulo}</h1>
        <div className="variantes" role="group" aria-label={textos.titulo}>
          {IDS.map((id) => (
            <button key={id} aria-pressed={aspecto.variante === id} onClick={() => setAspecto({ ...aspecto, variante: id })}>
              <b>{textos.variantes[id].nombre}</b><small>{textos.variantes[id].detalle}</small>
            </button>
          ))}
        </div>
        <div className="fila" role="group" aria-label={textos.vista}>
          {(['cara', 'cuerpo'] as const).map((v) => <button key={v} aria-pressed={vista === v} onClick={() => setVista(v)}>{textos[v]}</button>)}
        </div>
        {(['piel', 'vestido', 'pelo'] as const).map((k) => (
          <div className="fila" role="group" aria-label={textos[k]} key={k}>
            <span>{textos[k]}</span>
            {COLORES[k].map((c, i) => (
              <button key={c} className="color" style={{ background: c }} aria-label={`${textos[k]} ${i + 1}`} aria-pressed={aspecto[k] === c} onClick={() => setAspecto({ ...aspecto, [k]: c })} />
            ))}
          </div>
        ))}
        <p>{textos.ayuda}</p><p className="creditos">{textos.creditos}</p>
      </aside>
    </main>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
