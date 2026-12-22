import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { esModelo, LICENCIAS, pareceImagen, pareceModelo, SIN_RETOQUE, tipoPorNombre, validarFicha, type Ajuste, type Ficha } from '../marcas/ficha.ts';
import { borrarMaterial, desempaquetar, empaquetar, escuchar, guardarMaterial, juntar, MATERIAL, nuevoPropio, olvidar, preparar, prepararLogo, PRUEBA, registrar, SIN_AJUSTE, Taller, versionMaterial, type Material } from '../marcas/material.ts';
import { LOGOS } from '../marcas/marcas.ts';
import { Falla, TIPOS_MODELO, type Archivos, type TipoModelo } from '../marcas/tipos.ts';
import { fotoLogo, soltarLogo } from '../render/logos.ts';
import textos from '../textos.json';
import { avisar, confirmar } from './avisos.ts';
import { Barra } from './Barra.tsx';

const T = textos.importar, poner = (s: string, x: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(x[k] ?? ''));
/** Lo que el importador le pide a la escena. */
export interface Probador { /** Pone la prenda en el personaje, o la vuelve a leer si ya estaba. */ mostrar: (id: string) => Promise<void>; sacar: (id: string) => void; /** Cambia una prenda por otra en todo el historial. */ cambiar: (de: string, a: string | null) => void; foto: (id: string) => Promise<string>; completar: () => Promise<void> }
interface Borrador { id: string | null; ficha: Ficha; archivos: Material['archivos']; principal: string; taller: Taller | null; ajuste: Ajuste; opaco: boolean }
const falla = (e: unknown): string => { if (!(e instanceof Falla)) console.warn(e); const k = e instanceof Falla && e.clave in T.fallas ? (e.clave as keyof typeof T.fallas) : 'otra'; return poner(T.fallas[k], { x: e instanceof Falla ? e.dato : '' }); };
const respirar = () => new Promise((f) => setTimeout(f, 30));

/** Material propio: lista, guía e importador de logos, texturas y modelos. */
export function Importador({ probador, alLogo, cerrar }: { probador: Probador; /** Si se entró desde una prenda, el logo nuevo se le pone. */ alLogo: ((id: string) => void) | null; cerrar: () => void }) {
  useSyncExternalStore(escuchar, versionMaterial); const [b, setB] = useState<Borrador | null>(null), [error, setError] = useState(''), [ocupado, setOcupado] = useState(''), [foto, setFoto] = useState(''), hecho = useRef<Pick<Material, 'imagen' | 'aspecto' | 'modelo'> | null>(null), turno = useRef(0), entrada = useRef<HTMLInputElement>(null), titulo = useRef<HTMLHeadingElement>(null);
  const lista = [...MATERIAL.values()].filter((m) => m.id !== PRUEBA).sort((x, y) => y.fecha - x.fecha), marcas = [...new Set(lista.map((m) => m.ficha.marca).filter(Boolean))];
  const soltar = () => { turno.current++; hecho.current = null; if (MATERIAL.has(PRUEBA)) { probador.cambiar(PRUEBA, null); probador.sacar(PRUEBA); olvidar(PRUEBA); } }, soltarRef = useRef(soltar); soltarRef.current = soltar;
  useEffect(() => () => soltarRef.current(), []); useEffect(() => { titulo.current?.focus(); }, [!b]);

  const abrir = async (f: Archivos, id: string | null, ficha0: unknown) => {
    const n = [...f.keys()], principal = n.find(pareceModelo) ?? n.find(pareceImagen) ?? n[0] ?? '', modelo = pareceModelo(principal) || !pareceImagen(principal), taller = modelo ? await Taller.abrir(f) : null, ficha = validarFicha(ficha0, principal); if (taller && !ficha0) ficha.categoria = tipoPorNombre(principal) ?? tipoPorNombre(taller.crudo.partes[0].nombre) ?? 'arriba';
    if (!taller && !ficha0) { const l = await prepararLogo(f.get(principal)!, principal, false, false); if (l.opaco) ficha.sinFondo = true; }
    setB({ id, ficha, archivos: [...f].map(([nombre, datos]) => ({ nombre, datos })), principal, taller, ajuste: ficha.ajuste ?? { ...SIN_AJUSTE, apagadas: taller?.apagadas ?? [] }, opaco: false });
  };
  const subir = async (l: File[]) => {
    if (!l.length) return; setError(''); setOcupado(T.leyendo); await respirar();
    try {
      const f = await juntar(await Promise.all(l.map(async (q) => ({ nombre: q.name, datos: new Uint8Array(await q.arrayBuffer()) })))), paquetes = desempaquetar(f);
      if (paquetes.length) { let bien = 0; const mal: string[] = []; for (const p of paquetes) { setOcupado(poner(T.varios, { n: bien + mal.length + 1, m: paquetes.length })); await respirar(); try { const m = await preparar(nuevoPropio(), p.archivos, p.ficha); await registrar(m); await guardarMaterial(m); bien++; } catch (e) { mal.push(falla(e)); } } await probador.completar(); avisar(poner(T.traidos, { n: bien })); if (mal.length) setError(mal.join(' ')); } else await abrir(f, null, null);
    } catch (e) { setError(falla(e)); } setOcupado('');
  };
  // Cada cambio vuelve a preparar solo lo que hace falta y se ve al instante
  const categoria = b?.ficha.categoria, clave = b && JSON.stringify([b.ajuste, categoria, b.ficha.sinFondo]);
  useEffect(() => {
    if (!b) return; const mio = ++turno.current, t = setTimeout(async () => {
      if (b.taller) setOcupado(T.ajustando); await respirar(); if (mio !== turno.current) return;
      try {
        if (b.taller) { const x = await b.taller.probar(b.ficha.categoria as TipoModelo, b.ajuste); if (mio !== turno.current) return; hecho.current = x; await registrar({ id: PRUEBA, ficha: b.ficha, fecha: 0, foto: '', archivos: [], ...x }); await probador.mostrar(PRUEBA); }
        else { const x = await prepararLogo(b.archivos.find((a) => a.nombre === b.principal)!.datos, b.principal, b.ficha.sinFondo === true, b.ficha.categoria === 'textura'); if (mio !== turno.current) return; hecho.current = { ...x, modelo: null }; const im = await createImageBitmap(x.imagen); setFoto(fotoLogo({ id: '', nombre: '', marca: '', aspecto: x.aspecto, pintar: (g, w, h) => g.drawImage(im, 0, 0, w, h) }, 240)); }
        setError('');
      } catch (e) { if (mio === turno.current) { hecho.current = null; setError(falla(e)); } } if (mio === turno.current) setOcupado('');
    }, hecho.current ? 160 : 0); return () => clearTimeout(t);
  }, [clave, b?.principal]);
  const ficha = (x: Partial<Ficha>) => setB((a) => a && { ...a, ficha: { ...a.ficha, ...x } }), retocar = (x: Partial<Ajuste['retoque']>) => setB((a) => a && { ...a, ajuste: { ...a.ajuste, retoque: { ...a.ajuste.retoque, ...x } } });
  const guardar = async () => {
    const x = hecho.current; if (!b || !x) return; const id = b.id ?? nuevoPropio(), limpia = validarFicha(b.taller ? { ...b.ficha, ajuste: b.ajuste } : b.ficha, b.principal), m: Material = { id, ficha: limpia, fecha: Date.now(), foto: b.taller ? await probador.foto(PRUEBA) : '', archivos: b.archivos, ...x };
    try { await guardarMaterial(m); } catch (e) { console.warn(e); setError(textos.guardados.falla); return; }
    soltarLogo(id); if (b.id) probador.sacar(b.id); await registrar(m);
    if (b.taller) { turno.current++; probador.cambiar(PRUEBA, id); probador.sacar(PRUEBA); olvidar(PRUEBA); await probador.mostrar(id); } else if (!b.id && alLogo) { alLogo(id); setB(null); avisar(poner(T.guardado, { n: limpia.nombre })); cerrar(); return; }
    hecho.current = null; setB(null); avisar(poner(T.guardado, { n: limpia.nombre }));
  };
  const editar = async (m: Material) => { setError(''); setOcupado(T.leyendo); await respirar(); try { await abrir(new Map(m.archivos.map((a) => [a.nombre, a.datos])), m.id, m.ficha); if (m.modelo) probador.cambiar(m.id, null); } catch (e) { setError(falla(e)); } setOcupado(''); };
  const bajar = async (l: Material[]) => { const u = URL.createObjectURL(await empaquetar(l)), a = document.createElement('a'); a.href = u; a.download = l.length === 1 ? `${l[0].ficha.nombre.normalize('NFD').replace(/[^\w -]/g, '').trim() || 'pieza'}.zip` : 'material.zip'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
  const borrar = (m: Material) => void confirmar(poner(T.borrarP, { n: m.ficha.nombre }), textos.guardados.borrar).then(async (ok) => { if (!ok) return; probador.cambiar(m.id, null); probador.sacar(m.id); soltarLogo(m.id); await borrarMaterial(m.id); avisar(textos.guardados.borrado); }).catch((e: unknown) => setError(falla(e)));

  if (!b) return (<div className="importador">
    <div className="titulo"><h2 ref={titulo} tabIndex={-1}>{T.titulo}</h2><button className="fuerte" onClick={cerrar}>{textos.ropero.listo}</button></div>
    <p>{T.ayuda}</p>
    <input ref={entrada} type="file" multiple hidden accept=".svg,.png,.jpg,.jpeg,.webp,.glb,.gltf,.obj,.mtl,.bin,.zip" onChange={(e) => { const l = [...(e.target.files ?? [])]; e.target.value = ''; void subir(l); }} />
    <div className="botonera"><button className="ancho fuerte soltar" disabled={!!ocupado} onClick={() => entrada.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void subir([...e.dataTransfer.files]); }}>{ocupado || T.elegir}</button></div>
    {error && <p className="nota" role="alert">{error}</p>}
    <details><summary>{T.guia}</summary>{T.guias.map((g) => <section key={g.titulo}><h3>{g.titulo}</h3><ul>{g.puntos.map((p) => <li key={p}>{p}</li>)}</ul></section>)}</details>
    {lista.length > 0 && <><h2>{T.lista}</h2><ul className="material">{lista.map((m) => <li key={m.id}><img src={m.modelo ? m.foto : LOGOS.has(m.id) ? fotoLogo(LOGOS.get(m.id)!) : ''} alt="" /><div><b>{m.ficha.nombre}</b><small>{[m.ficha.marca, m.ficha.anio, T.categorias[m.ficha.categoria]].filter(Boolean).join(' · ')}</small><small>{T.licencias[m.ficha.licencia]}</small></div>
      <div className="fila"><button onClick={() => void editar(m)}>{T.editar}</button><button onClick={() => void bajar([m])}>{textos.guardados.exportar}</button><button onClick={() => borrar(m)}>{textos.guardados.borrar}</button></div></li>)}</ul>{lista.length > 1 && <div className="botonera"><button className="ancho" onClick={() => void bajar(lista)}>{textos.guardados.exportarTodo}</button></div>}</>}
  </div>);

  const r = b.ajuste.retoque, cm = (v: number) => `${(v * 100).toFixed(1).replace('.', ',')} cm`, pc = (v: number) => `${Math.round(v * 100)} %`;
  return (<div className="importador">
    <div className="titulo"><h2 ref={titulo} tabIndex={-1}>{b.taller ? T.unModelo : T.unLogo}</h2></div>
    <p role="status">{ocupado || (b.taller ? poner(T.quedo, { a: b.taller.traia.toLocaleString('es-AR'), b: b.taller.triangulos.toLocaleString('es-AR') }) : '')}</p>
    {error && <p className="nota" role="alert">{error}</p>}{b.taller && [...b.taller.crudo.avisos, ...(b.taller.fallas ? ['sinTextura'] : [])].filter((k, i, l) => l.indexOf(k) === i).map((k) => <p key={k} className="nota">{T.fallas[k as 'sinTextura']}</p>)}
    {!b.taller && foto && <img className="muestra" src={foto} alt={T.muestra} />}
    <div className="zonas" role="group" aria-label={T.categoria}>{(b.taller ? TIPOS_MODELO : (['logo', 'textura'] as const)).map((k) => <button key={k} aria-pressed={categoria === k} onClick={() => ficha({ categoria: k })}>{T.categorias[k]}</button>)}</div>
    {!b.taller && categoria === 'logo' && <label className="marca"><input type="checkbox" checked={b.ficha.sinFondo === true} onChange={(e) => ficha({ sinFondo: e.target.checked })} />{T.sinFondo}</label>}
    <div className="datos-ficha"><label>{T.nombre}<input type="text" maxLength={40} value={b.ficha.nombre} onChange={(e) => ficha({ nombre: e.target.value })} /></label>
      <label>{T.marca}<input type="text" maxLength={40} list="marcas-propias" value={b.ficha.marca} onChange={(e) => ficha({ marca: e.target.value })} /></label><datalist id="marcas-propias">{marcas.map((m) => <option key={m} value={m} />)}</datalist>
      <label>{T.anio}<input type="number" min={1800} max={2100} inputMode="numeric" value={b.ficha.anio ?? ''} onChange={(e) => ficha({ anio: e.target.value ? Number(e.target.value) : null })} /></label>
      <label>{T.licencia}<select value={b.ficha.licencia} onChange={(e) => ficha({ licencia: e.target.value as Ficha['licencia'] })}>{LICENCIAS.map((k) => <option key={k} value={k}>{T.licencias[k]}</option>)}</select></label>
      <label className="ancho">{T.origen}<input type="text" maxLength={300} placeholder={T.origenAyuda} value={b.ficha.origen} onChange={(e) => ficha({ origen: e.target.value })} /></label></div>
    {b.taller && esModelo(b.ficha.categoria) && <>
      {b.taller.crudo.partes.length > 1 && <details><summary>{T.partes}</summary><p>{T.partesAyuda}</p>{b.taller.crudo.partes.map((p, i) => <label key={i} className="marca"><input type="checkbox" checked={!b.ajuste.apagadas.includes(i)} onChange={(e) => setB({ ...b, ajuste: { ...b.ajuste, apagadas: e.target.checked ? b.ajuste.apagadas.filter((k) => k !== i) : [...b.ajuste.apagadas, i] } })} />{p.nombre}</label>)}</details>}
      <h2>{T.retoques}</h2><p>{T.retoquesAyuda}</p>
      <div className="zonas"><button onClick={() => retocar({ vuelta: (r.vuelta + 1) % 4 })}>{T.girar}</button><button onClick={() => retocar({ parado: (r.parado + 1) % 4 })}>{T.acostar}</button><button onClick={() => setB({ ...b, ajuste: { ...b.ajuste, retoque: SIN_RETOQUE } })}>{T.original}</button></div>
      <Barra nombre={T.escala} valor={r.escala} min={0.7} max={1.4} inicial={1} paso={0.01} muestra={pc(r.escala)} alCambiar={(escala) => retocar({ escala })} /><Barra nombre={T.ancho} valor={r.ancho} min={0.7} max={1.4} inicial={1} paso={0.01} muestra={pc(r.ancho)} alCambiar={(ancho) => retocar({ ancho })} /><Barra nombre={T.fondo} valor={r.fondo} min={0.7} max={1.4} inicial={1} paso={0.01} muestra={pc(r.fondo)} alCambiar={(fondo) => retocar({ fondo })} />
      <Barra nombre={T.subir} valor={r.subir} min={-0.2} max={0.2} inicial={0} paso={0.002} muestra={cm(r.subir)} alCambiar={(subir) => retocar({ subir })} /><Barra nombre={T.adelante} valor={r.adelante} min={-0.1} max={0.1} inicial={0} paso={0.002} muestra={cm(r.adelante)} alCambiar={(adelante) => retocar({ adelante })} />
      {categoria !== 'calzado' && <Barra nombre={T.cenir} valor={r.cenir} min={0} max={1} inicial={0} paso={0.05} muestra={pc(r.cenir)} alCambiar={(cenir) => retocar({ cenir })} />}
      {categoria !== 'calzado' && categoria !== 'abajo' && <><label className="marca"><input type="checkbox" checked={r.brazos !== null} onChange={(e) => retocar({ brazos: e.target.checked ? 45 : null })} />{T.brazosMano}</label>{r.brazos !== null && <Barra nombre={T.brazos} valor={r.brazos} min={-10} max={90} inicial={45} paso={1} muestra={`${Math.round(r.brazos)}°`} alCambiar={(brazos) => retocar({ brazos })} />}</>}
    </>}
    <div className="botonera pie"><button onClick={() => { soltar(); if (b.id && b.taller) void registrar(MATERIAL.get(b.id)!); setB(null); setOcupado(''); setError(''); }}>{textos.cancelar}</button><button className="fuerte" disabled={!!ocupado || !!error || !b.ficha.nombre.trim()} onClick={() => void guardar()}>{T.guardar}</button></div>
  </div>);
}
