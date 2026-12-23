import { useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent as PE } from 'react';
import { validarFicha } from '../marcas/ficha.ts';
import { LOGOS } from '../marcas/marcas.ts';
import { escuchar, guardarMaterial, juntar, MATERIAL, nuevoPropio, prepararLogo, registrar, versionMaterial } from '../marcas/material.ts';
import { Falla } from '../marcas/tipos.ts';
import type { Tatuaje } from '../nucleo/estado.ts';
import { buscarTatuajes, esImagen, ESTILOS, LAMINA, LAMINA_COLUMNAS, LETRAS, limpiarTexto, TATUAJES, TEXTO_MAX } from '../pintura/tatuajes.ts';
import { fotoLogo } from '../render/logos.ts';
import textos from '../textos.json';
import { avisar } from './avisos.ts';
import { Barra } from './Barra.tsx';
import { Colores } from './Color.tsx';
import { Icono } from './Iconos.tsx';

const T = textos.tatuajes, TINTAS = ['#1c1f2b', '#b3262d', '#2f6b4f', '#2c4f7c', '#f4efe6'], GRADO = Math.PI / 180, vuelta = (g: number) => { const x = ((g / GRADO + 180) % 360 + 360) % 360 - 180; return Math.round(x); };
const FILAS = Math.ceil(LAMINA.length / LAMINA_COLUMNAS), fotos = new Map<string, string>(), foto = (id: string): string => { let f = fotos.get(id); const d = LOGOS.get(id); if (!f && d) fotos.set(id, (f = fotoLogo(d))); return f ?? ''; };
export const nombreTatuaje = (t: Pick<Tatuaje, 'id' | 'texto'>): string => { const f = TATUAJES.get(t.id); return f ? (f.texto ? `«${(t.texto ?? f.texto).replace(/\n/g, ' ')}»` : f.nombre) : LOGOS.get(t.id)?.nombre ?? T.falta; };
/** Miniatura: recorte de la lámina, texto con su letra o imagen propia. */
export function Muestra({ t }: { t: Pick<Tatuaje, 'id' | 'texto' | 'letra'> }) {
  const f = TATUAJES.get(t.id), i = LAMINA.indexOf(t.id); if (f?.texto) return <span className="letra" style={{ fontFamily: `'${LETRAS.get(t.letra ?? f.letra!)!.familia}'`, fontSize: Math.max(9, Math.min(21, 100 / Math.max(...(t.texto ?? f.texto).split('\n').map((x) => x.length)))) }}>{t.texto ?? f.texto}</span>;
  if (i >= 0) return <span className="dibujo" style={{ backgroundSize: `${LAMINA_COLUMNAS * 100}% ${FILAS * 100}%`, backgroundPosition: `${((i % LAMINA_COLUMNAS) / (LAMINA_COLUMNAS - 1)) * 100}% ${(Math.floor(i / LAMINA_COLUMNAS) / Math.max(1, FILAS - 1)) * 100}%` }} />;
  return foto(t.id) ? <img src={foto(t.id)} alt="" /> : <span className="letra">?</span>;
}
interface Datos {
  lista: Tatuaje[]; /** Las cicatrices y lunares comparten la lista, pero se manejan en «Piel». */ esMarca: (id: string) => boolean; elegido: number | null; elegir: (n: number | null) => void; sumar: (id: string) => void; tomar: (id: string) => (e: PE) => void;
  cambiar: (n: number, t: Partial<Tatuaje>) => void; mudar: (n: number, d: number) => void; quitar: (n: number) => void; otro: (n: number, espejo: boolean) => void; sacarTodo: () => void;
}
export function PanelTatuajes({ lista, esMarca, elegido, elegir, sumar, tomar, cambiar, mudar, quitar, otro, sacarTodo }: Datos) {
  useSyncExternalStore(escuchar, versionMaterial); const [estilo, setEstilo] = useState(''), [busca, setBusca] = useState(''), [ocupado, setOcupado] = useState(false), archivo = useRef<HTMLInputElement>(null);
  const t = elegido === null ? undefined : lista[elegido], visible = t && !esMarca(t.id) ? t : undefined, l = buscarTatuajes(busca, estilo === 'mios' ? '-' : estilo), mios = [...MATERIAL.values()].filter((m) => LOGOS.has(m.id) && !m.modelo && m.ficha.categoria === 'logo'), puestos = lista.map((x, n) => ({ x, n })).filter(({ x }) => !esMarca(x.id)).reverse();
  const subir = async (f: File) => {
    setOcupado(true); try {
      const [[nombre, datos]] = [...(await juntar([{ nombre: f.name, datos: new Uint8Array(await f.arrayBuffer()) }]))], a = await prepararLogo(datos, nombre, false, false), x = a.opaco ? await prepararLogo(datos, nombre, true, false) : a, id = nuevoPropio(), m = { id, ficha: validarFicha({ categoria: 'logo', sinFondo: a.opaco }, nombre), fecha: Date.now(), imagen: x.imagen, aspecto: x.aspecto, foto: '', modelo: null, archivos: [{ nombre, datos }] };
      await registrar(m); await guardarMaterial(m).catch(() => avisar(T.sinGuardar)); setEstilo('mios'); sumar(id);
    } catch (e) { if (!(e instanceof Falla)) console.warn(e); avisar(e instanceof Falla && e.clave in textos.importar.fallas ? textos.importar.fallas[e.clave as 'imagen'].replace('{x}', e.dato) : textos.importar.fallas.otra); } setOcupado(false);
  };
  const boton = (id: string, nombre: string) => <button key={id} aria-label={nombre} title={nombre} onPointerDown={tomar(`tat:${id}`)} onClick={() => sumar(id)}><Muestra t={{ id }} /></button>;
  return (<>
    <p>{T.ayuda}</p><input type="search" aria-label={T.buscar} placeholder={T.buscar} value={busca} onChange={(e) => setBusca(e.target.value)} />
    <div className="zonas tira" role="group" aria-label={T.estilos}>{['', ...ESTILOS, 'mios'].map((e) => <button key={e} aria-pressed={estilo === e} onClick={() => setEstilo(e)}>{e ? T.estilo[e as 'tribal'] : T.todos}</button>)}</div>
    {estilo === 'pueblos' && <p className="nota">{T.respeto}</p>}
    <div className="tatuajes" role="group" aria-label={T.catalogo}>{l.map((f) => boton(f.id, f.nombre))}{(estilo === 'mios' || !estilo) && !busca && mios.map((m) => boton(m.id, m.ficha.nombre))}</div>
    {!l.length && estilo !== 'mios' && <p className="vacio">{T.nada}</p>}
    <input ref={archivo} type="file" accept=".png,.jpg,.jpeg,.webp,.svg,image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void subir(f); }} />
    <div className="botonera"><button className="ancho" disabled={ocupado} onClick={() => archivo.current?.click()}>{ocupado ? textos.importar.leyendo : T.importar}</button></div>
    {puestos.length > 0 && <section className="capas"><div className="titulo"><h2>{T.puestos} <small>({puestos.length})</small></h2><button className="suave" onClick={sacarTodo}>{T.sacarTodo}</button></div><p>{T.orden}</p>
      <ol>{puestos.map(({ x, n }, i) => { const nombre = `${nombreTatuaje(x)}, ${T.numero.replace('{n}', String(puestos.length - i))}`; return <li key={n}><button className="nombre" aria-pressed={elegido === n} onClick={() => elegir(elegido === n ? null : n)}><span className="mini-tat"><Muestra t={x} /></span>{nombreTatuaje(x)}</button>
        <button disabled={!i} aria-label={`${T.subir}: ${nombre}`} title={T.subir} onClick={() => mudar(n, puestos[i - 1].n - n)}>▲</button><button disabled={i === puestos.length - 1} aria-label={`${T.bajar}: ${nombre}`} title={T.bajar} onClick={() => mudar(n, puestos[i + 1].n - n)}>▼</button></li>; })}</ol></section>}
    {visible && elegido !== null && <Editor key={elegido} t={visible} cambiar={(x) => cambiar(elegido, x)} quitar={() => quitar(elegido)} otro={(e) => otro(elegido, e)} cerrar={() => elegir(null)} />}
  </>);
}
function Editor({ t, cambiar, quitar, otro, cerrar }: { t: Tatuaje; cambiar: (x: Partial<Tatuaje>) => void; quitar: () => void; otro: (espejo: boolean) => void; cerrar: () => void }) {
  const f = TATUAJES.get(t.id), imagen = esImagen(t.id), [cual, setCual] = useState(0), tintas = f?.tintas ?? ['#1c1f2b'], valor = cual ? t.tintas?.[cual - 1] || tintas[cual] : t.color || tintas[0], propias = !!t.color || !!t.tintas?.some(Boolean);
  const pintar = (c: string) => cambiar(cual ? { tintas: [0, 1, 2].slice(0, tintas.length - 1).map((k) => (k === cual - 1 ? c : t.tintas?.[k] ?? '')) } : { color: c });
  return (<section className="ficha" aria-label={nombreTatuaje(t)}><div className="titulo"><h2>{nombreTatuaje(t)}</h2><button className="redondo" aria-label={T.cerrar} title={T.cerrar} onClick={cerrar}>✓</button></div>
    {f?.contexto && <p className="nota"><b>{f.pueblo}.</b> {f.contexto}</p>}
    {f?.texto && <><textarea aria-label={T.texto} rows={2} maxLength={TEXTO_MAX} value={t.texto ?? f.texto} onChange={(e) => cambiar({ texto: limpiarTexto(e.target.value) })} />
      <div className="zonas tira" role="group" aria-label={T.letra}>{[...LETRAS.values()].map((x) => <button key={x.id} aria-pressed={(t.letra ?? f.letra) === x.id} style={{ fontFamily: `'${x.familia}'`, fontSize: 17 }} onClick={() => cambiar({ letra: x.id })}>{x.nombre}</button>)}</div></>}
    {imagen ? <p className="nota">{t.color ? T.unaTinta : T.aColor}</p> : tintas.length > 1 && <div className="zonas partes" role="group" aria-label={T.tinta}>{tintas.map((c, k) => <button key={k} className="con-icono" aria-pressed={cual === k} onClick={() => setCual(k)}><i className="punto" style={{ background: (k ? t.tintas?.[k - 1] : t.color) || c }} />{k ? `${T.relleno} ${k}` : T.linea}</button>)}</div>}
    <Colores key={cual} nombre={imagen ? T.enUna : cual ? `${T.relleno} ${cual}` : T.linea} lista={[...new Set([...(imagen ? [] : [tintas[cual]]), ...TINTAS])]} valor={valor} alCambiar={pintar} />
    {propias && <button className="suave limpiar" onClick={() => cambiar({ color: '', tintas: undefined })}>{T.original}</button>}
    <Barra nombre={T.fuerza} valor={t.opacidad} min={0.05} max={1} paso={0.01} inicial={0.9} muestra={String(Math.round(t.opacidad * 100))} alCambiar={(opacidad) => cambiar({ opacidad })} />
    <Barra nombre={textos.tam} valor={Math.log2(t.tam)} min={Math.log2(0.01)} max={Math.log2(0.6)} paso={0.02} inicial={Math.log2(f?.tam ?? 0.12)} muestra={`${(t.tam * 100).toFixed(t.tam < 0.1 ? 1 : 0).replace('.', ',')} cm`} alCambiar={(x) => cambiar({ tam: 2 ** x })} />
    <Barra nombre={textos.editor.giro} valor={-vuelta(t.giro)} min={-180} max={180} paso={1} inicial={0} muestra={`${-vuelta(t.giro)}°`} alCambiar={(g) => cambiar({ giro: -g * GRADO })} />
    <label className="marca"><input type="checkbox" checked={!!t.espejo} onChange={(e) => cambiar({ espejo: e.target.checked })} />{T.espejo}</label>
    <div className="botonera"><button onClick={() => otro(false)}>{T.duplicar}</button><button onClick={() => otro(true)}>{T.alOtroLado}</button><button className="ancho con-icono centrado" style={{ '--c': '#000' } as CSSProperties} onClick={quitar}><Icono de="borrar" />{T.quitar}</button></div>
  </section>);
}
