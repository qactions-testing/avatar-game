import { useEffect, useState } from 'react';
import textos from '../textos.json';
interface Credito { que: string; autor: string; licencia: string; enlace?: string }
const T = textos.creditos;
/** Quién hizo cada recurso que no es propio. La lista sale de la misma tabla que ASSETS.md. */
export function Creditos() {
  const [l, setL] = useState<Credito[]>([]); useEffect(() => { let vivo = true; void import('../../contenido/creditos.json').then((m) => { if (vivo) setL(m.default as Credito[]); }); return () => { vivo = false; }; }, []);
  const grupo = (titulo: string, si: (c: Credito) => boolean) => { const g = l.filter(si), autores = [...new Set(g.map((c) => c.autor))].sort((a, b) => a.localeCompare(b, 'es')); return g.length > 0 && <><h4>{titulo}</h4><ul>{autores.map((a) => <li key={a}><b>{a}</b>: {g.filter((c) => c.autor === a).map((c, i) => <span key={i}>{i > 0 && ', '}{c.enlace ? <a href={c.enlace} target="_blank" rel="noreferrer">{c.que.replace(/^tatuaje: /, '')}</a> : c.que}</span>)}.</li>)}</ul></>; };
  return <div className="lista-creditos"><p>{T.propio}</p><p>{T.modificados}</p>
    {grupo(T.ccby, (c) => c.licencia === 'CC BY')}{grupo(T.cc0, (c) => c.licencia === 'CC0' && !c.que.startsWith('tatuaje'))}{grupo(T.tatuajes, (c) => c.licencia === 'CC0' && c.que.startsWith('tatuaje'))}{grupo(T.letras, (c) => c.licencia !== 'CC0' && c.licencia !== 'CC BY')}
    <p>{T.programas} <a href="/licencias.txt" target="_blank" rel="noreferrer">{T.textos}</a>.</p></div>;
}
