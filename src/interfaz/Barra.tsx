import textos from '../textos.json';
interface Datos { nombre: string; valor: number; min: number; max: number; inicial: number; alCambiar: (v: number) => void; paso?: number; muestra?: string; candado?: boolean; alCandado?: () => void; nombreCandado?: string }
export function Barra({ nombre, valor, min, max, inicial, alCambiar, paso, muestra, candado, alCandado, nombreCandado = nombre }: Datos) {
  const cero = min < 0 ? 0 : min, n = muestra ?? String(Math.round(((valor - cero) / (max - cero)) * 100));
  return (
    <div className={alCandado ? 'barra con-candado' : 'barra'}><span>{nombre}</span><span className="valor" aria-hidden="true">{n}</span>
      <input type="range" aria-label={nombre} aria-valuetext={n} disabled={candado} min={min} max={max} step={paso ?? (max - min) / 200} value={valor} onChange={(e) => alCambiar(Number(e.target.value))} onDoubleClick={() => alCambiar(inicial)} />
      {alCandado && <Candado nombre={nombreCandado} puesto={!!candado} alCambiar={alCandado} />}
    </div>
  );
}
export function Candado({ nombre, puesto, alCambiar }: { nombre: string; puesto: boolean; alCambiar: () => void }) {
  return <button className="candado" aria-pressed={puesto} aria-label={`${textos.cuerpo.candado}: ${nombre}`} title={textos.cuerpo.candado} onClick={alCambiar}><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><rect x="5" y="11" width="14" height="9" rx="2" /><path d={puesto ? 'M8 11V8a4 4 0 0 1 8 0v3' : 'M8 11V7a4 4 0 0 1 7.6-1.7'} /></svg></button>;
}
