# Estado

**Fases 0, 1 y 2: aprobadas.** Estilo elegido: **C "Editorial"**. Pendiente: MCP de Blender en vivo, cuando haga falta modelar a mano.

**Fase 3: aprobada** con la fluidez medida (ver abajo).

**Fase 4 (cuerpo): aprobada.**

**Fase 5 (cara, piel y ojos): aprobada.** Barba pintada y boca cerrada quedan así por decisión del usuario. Pelo: a mejorar en la Fase 7.

**Fase 6 (selector de color e interfaz base): aprobada.**

**Fase 7 (motor de pelo): aprobada.** Muestra: `docs/fase7/muestra.jpg`. Después de la entrega se rehízo la caída del pelo largo: cortina abierta adelante y atrás en vez de dos colas. Sin movimiento por decisión del usuario.

Hecho y probado (pruebas automáticas y uso real en navegador en PC, celular parado y acostado: modos `pelo`, `pelo-celular`, `pelo-acostado`):
- Motor propio (`src/pelo/`): cada mechón nace en el cráneo y baja esquivando ropa, piel y piso. 12 patrones (1A a 4C), 8 partes, del rapado al piso, trenzas, twists y locs.
- Panel: estilos, por partes, textura, color y corte. Tijera (reemplazada por la peluquería), extensiones, raya, remolino, línea de nacimiento, degradé, capas y puntas.
- Color: raíz, medios y puntas; mechas, balayage, money piece, mitad y mitad; color por parte y mechones pintados con un toque.
- 18 estilos en `contenido/pelos.json`; miniaturas con `herramientas/hoja_pelo.cjs`.
- **Criterio de salida: el ejemplo de la sección 6 se arma desde el panel.** Los 18 estilos, en 6 cuerpos y con dos conjuntos: hasta 0,30 % de los puntos del pelo a más de 1,5 mm dentro de la piel y 0,15 % dentro de la ropa; ninguno bajo el piso. No es cero: casi todo queda oculto junto al cráneo y la mejilla.
- Lo guardado en las fases 1 a 6 se convierte solo. Un pelo dañado ya no hace perder el personaje.

Flojo de la Fase 7:
- En el afro quedan rulos sueltos delante de la oreja.
- El pelo no se mueve: cae según el cuerpo, sin física.
- Faltan recogidos, colas y rodetes, y llegar a 120 estilos: Fase 17. Barba con volumen: pendiente.
- Medido en la nube: peinar tarda de 5 a 185 ms según el estilo (el afro es el más pesado). Sin medir en equipos reales.

**Fase 8 (motor de ropa): cerrada.** Muestras: `docs/fase8/matriz.jpg` y `docs/fase8/muestra.jpg`. El usuario pidió seguir directo con la Fase 9.

Hecho y probado (76 pruebas automáticas, 12 modos de uso real en navegador):
- 8 moldes: remera, musculosa, camisa, sweater, tapado, jean, pollera y vestido. Más corpiño, faja y zapatillas de antes.
- Calce de ajustado a oversize, arremangar, orden de capas, y partes (cuerpo, mangas, detalle) con color, tela y estampado propios.
- 21 telas y 30 estampados con colores, tamaño, giro y posición. Transparencia, brillo, desgaste y arrugas.
- **Criterio de salida: matriz visual de 8 prendas en 6 cuerpos y 4 ángulos, revisada a ojo.**
- Medido en la nube, 5 prendas: arrastrar 29 ms (34 en la Fase 7), control de cuerpo en movimiento 25 ms (9), al soltarlo 389 ms (91). Sin medir en equipos reales.

Flojo de la Fase 8:
- **Al soltar un control de cuerpo hay una pausa cuatro veces más larga que antes.**
- En panzas muy grandes el estampado se agranda y se tuerce, y el punto del sweater queda irregular.
- Puede asomar una tira fina de piel a los costados, donde la remera entra en el jean, con mucha panza.
- El borde del tapado queda algo dentado. Su calce no pasa de normal: lo ciñe el cinto.
- Faltan: abierto o cerrado (necesita un corte adelante, Fase 15), roturas, y llegar a 40 telas y 100 estampados.
- El calzado solo cambia de color.
- Con busto grande y tapado se ven huecos oscuros en el cinto. La camisa puede asomar en punta por el dobladillo del sweater.

**Fase 9 (ropa interior y relieve): aprobada.** Muestra: `docs/fase9/muestra.jpg`.

Hecho y probado (81 pruebas automáticas, 12 modos de uso real en navegador):
- 6 corpiños (realce, relleno, deportivo, reductor, strapless, triángulo), faja, bombacha, slip y bóxer, con tela, estampado y elásticos a elección.
- Cada corpiño cambia la forma del busto (`forma` en `contenido/prendas.json`) sin tocar los controles y dentro de sus límites. Uno reemplaza a otro del mismo `lugar`.
- Relieve bajo la tela rehecho: bordes suaves; la intensidad sale de `marca` en `contenido/telas.json` y baja con el calce suelto.
- La tela ya no se hunde entre los pechos ni se pliega en serrucho debajo del busto. Sin puntitos en la remera.
- **Criterio de salida: la misma remera con 7 opciones de corpiño y 5 telas, medida y revisada a ojo.** Matriz de lo interior en 6 cuerpos y 4 ángulos, revisada.
- Medido en la nube, 5 prendas: arrastrar 35 ms (29 en la Fase 8), control de cuerpo en movimiento 20 ms (25), al soltarlo 443 ms (389). Sin medir en equipos reales.

Flojo de la Fase 9:
- Los breteles casi no se notan bajo la remera; se marca sobre todo la banda de abajo. En denim y lana los corpiños de forma parecida casi no se distinguen (es lo pedido para telas gruesas).
- Un bretel puede asomar como puntitos en el pecho con el corpiño de realce o de relleno.
- El corpiño con relleno usa la misma malla que el de realce.
- Falta la bombacha alta (la faja cubre esa altura). Sin tanga ni relieve de pezón, por la regla de segunda piel lisa.
- El dibujo de la faja se deforma en panzas muy grandes.

**Fase 10 (encastre): aprobada.** Muestra: `docs/fase10/muestra.jpg`.

Hecho y probado (86 pruebas automáticas, 15 modos de uso real en navegador):
- **Criterio de salida: 1 píxel exacto con mouse, dedo y cruceta** en 17 combinaciones de ángulo y zoom, en PC, celular parado y acostado (`encastre`, `encastre-celular`, `encastre-acostado`; con `PARTE=1..4` se corren en paralelo). Se mide el centro de la prenda y, aparte, lo pintado en la imagen. Es píxel de pantalla (CSS), no físico.
- La prenda sigue al puntero aunque se mueva la cámara. Lo elegido se arrastra aunque esté tapado.
- Guía: silueta punteada de su lugar, líneas al alinear y píxeles que faltan. Imán apagado de entrada; ambos se recuerdan.
- Mando: un toque es 1 px, 1° o 1 %; al mantener, acelera. Teclas: flechas, Mayús + flechas (10 px), Q/E y +/-.
- Soltar sobre el ropero, o a más de 50 cm de su lugar, devuelve la prenda; se puede deshacer.
- Prenda corrida: la tela metida en el cuerpo sale hacia su lado, el frente adelante y la espalda atrás.
- Rendimiento igual al de la Fase 9, medido alternando las dos versiones en la nube: arrastre 19 a 22 ms (19 a 20 en la 9); 85 a 101 ms con el procesador 4 veces más lento (82 a 89). Sin medir en equipos reales.

Flojo de la Fase 10:
- **Una prenda corrida 10 cm o más queda con bordes dentados**, sobre todo el jean en la entrepierna y las piernas. Puede quedar un hueco chico de piel en la axila, más en cuerpos grandes.
- En el jean corrido, hasta 3,5 % de los puntos de frente y espalda quedan a más de 12 mm dentro del cuerpo (la prueba admite 5 %; en remera y vestido, 2 %).
- En celular acostado los controles tapan buena parte de la prenda en los primeros planos: hay que acercar para agarrarla.

**Fase 11 (marcas): aprobada.** Muestra: `docs/fase11/muestra.jpg`. Guía: `docs/MARCAS.md`.

Hecho y probado (105 pruebas automáticas, 18 modos de uso real en navegador):
- **Criterio de salida: un logo y un modelo propios se cargan desde el juego y quedan puestos y ajustados** (`marcas`, `marcas-celular`, `marcas-acostado`). El material de esas pruebas lo genera `pruebas/muestra.ts`; no se probó con un modelo de marca descargado.
- Importador: GLB, glTF, OBJ, ZIP, SVG, PNG, JPG y WebP. Corrige unidad, orientación, brazos y ancho, saca el maniquí, copia el segundo zapato y aligera la malla. Hay retoques a mano, ficha, edición, borrado, exportar e importar.
- Medido contra prendas conocidas desarmadas a propósito: un jean en pulgadas vuelve a su lugar con 4 mm de error medio y 10 mm en el 95 % de los puntos.
- Logos: hasta 4 por prenda, se arrastran, 5 terminaciones, repetición y un solo color.
- 25 marcas ficticias; filtros por marca, modelo y década. Moldes nuevos: jean recto, chomba y buzo con capucha (22 prendas).
- Dos versiones. Una prueba mete un archivo marcado en `/marcas`, arma ambas y confirma que en la pública no queda rastro.
- Medido en la nube, 5 prendas: arrastrar 18 ms, control de cuerpo en movimiento 21 ms, al soltarlo 268 ms. Sin medir en equipos reales.

Flojo de la Fase 11:
- **Falta un molde pedido: campera deportiva.** No hay pieza apta; queda para la Fase 15. La zapatilla de caña alta se hizo en la Fase 12.
- Un modelo muy distinto de una prenda común (capas sueltas, moños, cierres con volumen) puede quedar deformado. FBX, Blend, STL y mallas comprimidas con Draco no se leen.
- Lo cargado desde el juego vive en ese navegador: para llevarlo a otro equipo hay que exportar e importar.
- El logo de la espalda queda en parte bajo el pelo largo.
- Buzo: tajo oscuro chico en el dobladillo con panzas muy grandes. Chomba: puntito oscuro en la axila, atrás.
- Los nombres de las marcas ficticias se buscaron rápido en la web, no en un registro de marcas.

**Fase 12 (calzado y accesorios): aprobada.** Muestra: `docs/fase12/muestra.jpg`.

Hecho y probado (121 pruebas automáticas, 21 modos de uso real en navegador):
- **11 calzados** (10 nuevos, con la zapatilla de caña alta que faltaba) y **54 accesorios**. El ropero tiene 86 cosas.
- **Criterio de salida: el pie se adapta al taco y nada flota.** El pie gira y dobla los dedos según el taco, y la plataforma baja para que la suela apoye (error menor a 2 mm). Medido en 6 cuerpos y revisado a ojo en 6 cuerpos y 4 ángulos.
- Motor de joyas (`src/joyas/`): anillos, aros, piercings, collares, pulseras, relojes, cinturones, bolsos, moños y pañuelos se generan sobre el cuerpo desde `contenido/joyas.json`. Van en cualquier punto de la piel, y las que rodean se recalculan al talle.
- Encastre igual que la ropa: al píxel, cruceta de 1 px (peor error 0,19 px), giro, tamaño, capas, vuelta al ropero, deshacer. Varias iguales, par o de un solo lado, color, detalle y material.
- Los sombreros aplastan el pelo. Los looks guardan los accesorios.
- Medido en la nube, 5 prendas: arrastrar 19 ms (18 en la Fase 11), al soltar un control 164 ms (268). Sin medir en equipos reales.

Flojo de la Fase 12:
- Faltaban abanicos y paraguas: hechos en la Fase 16.
- Un cinturón entra hasta unos 11 mm en el cuerpo en 2 a 3 % de sus puntos; bajo una campera ajustada puede asomar.
- La punta del stiletto es más cuadrada de lo que debería; la botita, algo abultada adelante.
- Con pelo largo y lacio, el pelo sobresale a los costados de la gorra y tapa los aros de perfil.
- La pantorrilla rebasa apenas la caña de las botinetas en cuerpos grandes.
- Vestido: algún puntito oscuro de 1 px en la falda, por el trazo de tinta. Está también sin accesorios.
- La correa de la cartera cruza recta el hueco de la espalda y no se hunde en la ropa.

**Fase 13 (tatuajes, maquillaje y uñas): aprobada.** En celulares el usuario la ve perfecta; en la computadora, un poco lenta. Muestra: `docs/fase13/muestra.jpg`.

Hecho y probado (130 pruebas automáticas, 27 modos de uso real en navegador):
- 80 diseños: 48 tatuajes en 14 estilos, 15 looks de maquillaje y 17 diseños de uñas (12 formas).
- Tatuajes: catálogo con búsqueda, arrastrar a la piel, mover 1 px, girar, agrandar, espejar, recolorear, desvanecer, capas y copia al otro lado. Texto propio con 6 tipografías e imagen propia. Los de los pueblos llevan contexto y evitan lo sagrado.
- Motor: cada tatuaje se despliega sobre la malla y todo se aplana en una textura de 2048; al cambiar uno se redibuja solo su rectángulo.
- **Criterio de salida: 100 tatuajes superpuestos.** En la nube, sin placa de video: agregar uno cuesta 3 a 6 ms (antes 181 a 303). Girar, alternando las dos cantidades: 175 ms cada 2 cuadros con 1 y 188 con 100, dentro del ruido. Rehacer los 100 al soltar un control de cuerpo: 85 ms.
- Maquillaje: 11 tipos de capa con color, intensidad, difuminado, 5 acabados y lado. Base, contorno e iluminador salen del tono de piel.
- Uñas: mallas propias apoyadas en el lecho de los 20 dedos, en seis cuerpos. Todas juntas, por mano, por pie o una sola. Guantes, medias y calzado cerrado las tapan.
- La cámara sigue la uña al girar y acercar. Lo guardado antes se abre igual.
- `/?medir` ahora usa 100 tatuajes y maquillaje.

Flojo de la Fase 13:
- **Sin medir en equipos reales.** Los números de la nube no dicen cuántos fps da el Xiaomi o la Asus.
- De muy cerca los tatuajes se ven algo borrosos: hay cerca de 1 píxel de textura por milímetro de piel (2 en la cara).
- Los dibujos de línea muy fina se pierden de cuerpo entero.
- Con la pose actual la mano tapa el pulgar: hay que elegirlo aparte. Los dedos del pie más chicos casi no muestran el diseño.
- El aspecto de las capas de maquillaje no cambia con la edad ni con las arrugas.
- El look del Álbum guarda maquillaje y uñas, pero no tatuajes.
- **Alcance de la Fase 18, redefinido por el usuario:** unos 100 tatuajes más (≈148 en total, no 250), unos 60 diseños de uñas más (≈77 en total, no 100), más looks y más ropa.

**Fase 14 (fondos, poses y foto): aprobada.** Muestra: `docs/fase14/muestra.jpg`.

Hecho y probado (154 pruebas automáticas, 30 modos de uso real en navegador):
- Solapa Escena: Fondo, Pose y Foto.
- 35 lugares propios en 3D, hechos con scripts de Blender (`blender/fase14`), con la luz ya calculada en cada vértice. Giran con la cámara y tiñen la luz del personaje. Se bajan de a uno (48 KB a 1,4 MB; 14 MB en total). Además, estudio y color liso a elección. Si uno no baja, avisa y queda el anterior.
- 20 poses y respiración que se apaga. La pose se ve en Escena, en el Álbum y en las fotos; en las demás solapas el personaje queda quieto, para que encastrar y tatuar salga justo.
- **Criterio de salida: la ropa en las 20 poses.** Dos cuerpos, 20 poses: en el peor caso, 1,28 % de los puntos de la ropa dentro de la piel (tope de la prueba: 2 %). Revisado también a ojo.
- Foto PNG de 2048 o 4096 píxeles de alto, con o sin fondo, en tres formatos, de cuerpo entero o como se ve.
- Pedidos de la entrega anterior: boca más fina que el mínimo de antes y dedos relajados, con los anillos de la última falange a la vista.
- Fluidez en computadoras flojas: calidad que se adapta sola y se recuerda, y tres opciones en Escena › Pose. Con cuatro prendas puestas, medido en la nube: mover la nariz pasa de 33 a 16 ms, el mentón de 28 a 19 y la cadera de 38 a 34. El contorno saltea los píxeles de fondo, con la misma imagen: 251 a 278 ms bajan a 213 a 256 en capturas sin placa de video.

Flojo de la Fase 14:
- **La mejora de fluidez no está medida en la Asus.** La mejora en los controles del cuerpo es chica (cadera: 10 %).
- Los fondos son de formas simples: la gente que pasa son siluetas sin cara, y en algunas paredes quedan manchas suaves de sombra.
- Con los brazos en alto se marcan pliegues oscuros en la axila. Con pollera y tapado abierto puede asomar una franja fina de tela.
- De costado, los guantes parecen manoplas.
- El pelo acompaña a la cabeza y al torso, pero no cae distinto según la pose.
- Los fondos no se guardan para usar sin conexión: Fase 19.

El usuario pidió seguir con las fases 15, 16, 17 y 18 seguidas. Se cierra cada una con sus pruebas y se espera el OK al final de la 18.

**Fase 15 (ropa): cerrada.** Muestras: `docs/fase15/muestra.jpg` y `docs/fase15/catalogo.jpg`.

Hecho y probado:
- **84 moldes y 514 prendas nuevas** de 1980 a 2025 (567 con las de antes, 600 cosas con las joyas). Cada una difiere en la forma: una prueba rechaza dos con la misma hechura.
- Taller de costura (`src/prendas/taller/`): corta y cose cada prenda en el momento desde una receta en `contenido/moldes.json` y `contenido/ropa.json` (escote, manga, largo, tiro, vuelo, cuello, cierre, bolsillos, volados, tajos, capas). No hay que descargar mallas. Coser tarda unos 200 ms; la más lenta, 815 ms, en la nube.
- 45 telas y 111 estampados propios. Roturas y desgaste.
- Ropero con filtros de ocasión, década, tela, marca, modelo y color, de a tandas. En pantallas chicas los filtros quedan plegados.
- Una prenda recién puesta entra en su altura: el pantalón ya no queda por encima del tapado.
- **Pruebas:** las 514 cosidas; cada molde en seis cuerpos, de frente y de espalda, revisado a ojo; y cada molde con tres calces en dos de los seis cuerpos, medido: menos del 1 % de los puntos entra más de 2 mm en la piel (`TODAS=1` lo hace en los seis).

Flojo de la Fase 15:
- **De tres cuartos y de perfil solo se revisó una parte**, no las 514. Tampoco se revisó cada prenda nueva en las 20 poses.
- Con busto y panza al máximo queda un pliegue en V debajo del busto en prendas muy ajustadas, los bolsillos se deforman y el ruedo de adelante se levanta.
- Las solapas se leen poco: son un dibujo con relieve leve.
- El volado de los vestidos bohemios cortos queda abierto como un ala.
- El hombro de las mangas largas es ancho; en hombreras suma, en blusas finas resta.
- Meter a mano un abrigo largo dentro de un pantalón deja pedazos asomando.
- Escote, manga y largo no se editan desde el juego: se elige otra prenda del molde.
- De 2024 a 2026 había solo cinco prendas y ninguna de 2026: completado en la Fase 18.
- Sin medir en la Asus ni en el Xiaomi.

**Fase 16 (calzado y accesorios): cerrada.** Muestras: `docs/fase16/muestra.jpg` y `docs/fase16/accesorios.jpg`.

Hecho y probado (180 pruebas automáticas; uso real en PC, celular parado y acostado):
- **156 calzados** (145 nuevos, 44 hormas) y **255 accesorios** (201 nuevos). En total, 946 cosas en el ropero.
- Zapatero (`src/prendas/taller/zapatero.ts`): arma cada calzado en el momento desde `contenido/hormas.json` y `contenido/calzado.json`.
- Taller de accesorios (`src/joyas/taller.ts`): sombreros, anteojos con cristal, guantes, correas y lo que se lleva en la mano. Todo sale de `contenido/joyas.json`.
- La mano agarra (`src/pose/agarre.ts`): sube el antebrazo, gira la muñeca y cierra los dedos sobre el mango. Paraguas, abanicos, bastón, carteras y maletín; la manga acompaña.
- Un solo sombrero y un solo par de anteojos a la vez.
- **Criterio de salida:** cada accesorio nuevo medido en seis cuerpos (no flota y no se hunde), y una muestra revisada a ojo en seis cuerpos y cuatro ángulos.
- Arreglado un error que ya estaba publicado: con ropa puesta, la vincha se estiraba hasta la cadera.

Flojo de la Fase 16:
- **A ojo, en los seis cuerpos y cuatro ángulos, se revisó una muestra**, no los 201. El resto se midió y se miró en uno o dos cuerpos.
- Con caderas muy anchas o mucha panza, la cartera del antebrazo se inclina bastante hacia afuera para no atravesar el cuerpo.
- Las cosas de la mano van siempre en la derecha, salvo que se arrastren. Si una pose mueve ese brazo, manda el agarre.
- El sobre y la cajita de fiesta se apoyan contra la palma: los dedos no los envuelven.
- El paraguas transparente se ve bien sobre el personaje, pero no refleja el fondo.
- Sin medir en la Asus ni en el Xiaomi.

**Fase 17 (pelo): cerrada.** Muestra: `docs/fase17/muestra.jpg`.

Hecho y probado (182 pruebas automáticas; uso real en PC, celular parado y acostado):
- **157 estilos** (139 nuevos): 24 cortos, 26 lacios, 17 ondulados, 13 rizados, 21 afro, 32 recogidos y 24 de trenzas.
- Recogidos (`src/pelo/recogido.ts`): colas, trenzas, espigas, rodetes, nudos bantú, pompones, corona trenzada, trenzas cosidas con cuatro dibujos y cresta. Se combinan hasta 16 por peinado.
- Subsolapa "Recogido" en el panel de pelo: agregar, cambiar y quitar atados, trenzas cosidas y cresta.
- Una prueba impide que dos estilos tengan casi la misma forma: no hay relleno que sea un cambio de color.
- **Criterio de salida:** los 157 estilos medidos en seis cuerpos y con dos conjuntos (no atraviesan piel, ropa ni piso) y una muestra revisada a ojo.
- Arreglado: con sombrero asomaban puntitos de pelo a través de la copa.

Flojo de la Fase 17:
- **A ojo se revisaron todas las miniaturas; en varios cuerpos, solo una muestra.** El resto se midió.
- En rulos largos queda un hundimiento leve en el medio de la coronilla.
- El rulo afro (4A a 4C) está simplificado: de muy cerca se ven cintas, no pelo fino.
- Con sombrero, los rodetes y pompones altos se aplastan adentro y desaparecen.
- Con gorro o casco puede quedar algún punto de pelo aislado cerca del borde.
- Sin movimiento, por decisión del usuario. Sin medir en la Asus ni en el Xiaomi.

**Fase 18 (tatuajes, uñas, maquillaje y más ropa): cerrada.** Muestra: `docs/fase18/muestra.jpg`.

Hecho y probado (183 pruebas automáticas; uso real en PC, celular parado y acostado):
- **170 tatuajes** (122 nuevos): 29 dibujos propios, 8 frases y el resto de Openclipart (dominio público), con autor registrado en `ASSETS.md`.
- **83 diseños de uñas** (66 nuevos), con un motor de capas y 21 motivos (`src/render/unas_dibujos.ts`).
- **80 looks** de maquillaje de los 80 a 2026 (65 nuevos) y 14 formas nuevas de sombra, delineado y rubor.
- **80 prendas nuevas** (594 en `ropa.json`): 23 de 2024, 23 de 2025 y 13 de 2026. `traje_pantalon` y `conjunto_deportivo` pasan de 3 a 12 cada uno.
- Las 80 prendas se miraron puestas en dos cuerpos y se midieron en los seis, con los tres talles.
- Arreglado, también en lo anterior: los enteritos sin mangas tenían un agujero en la pantorrilla; las telas brillosas marcaban un punto en el busto; las uñas largas quedaban con cuello en los dedos anchos.
- Arreglado, de fases anteriores: una mini debajo de un suéter largo perdía el frente en el cuerpo con panza. Hay una prueba que lo cuida (`pruebas/polleras.test.ts`).
- Las miniaturas de uñas se dibujan al llegar a ellas: abrir el panel bajó de 1.506 a 583 ms con el procesador frenado cuatro veces.
- Primera carga del sitio publicado: 3,2 MB. Los tatuajes suman 1,4 MB al abrir su panel.

Flojo de la Fase 18:
- **Los looks se miraron todos en una cara cada uno**, no en las seis: el maquillaje va pintado sobre la misma malla.
- Los tatuajes nuevos se vieron todos en lámina y 84 puestos sobre cuerpos.
- Los tatuajes de línea muy fina se leen poco desde lejos.
- Las faldas globo se ven rígidas: no hay simulación de tela.
- En los cuerpos con busto grande queda un pico de tela debajo del pecho en algunas prendas ajustadas.
- Se sacó un samurái: la imagen original tenía los bordes cortados.
- Sin medir en la Asus ni en el Xiaomi.

**Fase 19 (rendimiento, instalación y uso sin conexión): hecha, con una parte sin confirmar.** Muestra: `docs/fase19/muestra.jpg`.

- **Ponerse una prenda.** La demora era cálculo, no descarga. Ahora se prepara en un hilo aparte (`src/prendas/obrero.ts`, `costura.ts`), empieza al pasar el mouse por el ropero y ya no recalcula el cuerpo ni las demás prendas. Aparece con el cálculo rápido y se afina enseguida.
- Medido en la nube con el procesador frenado cuatro veces y sin contar el dibujo: la prenda se ve en 0,7 a 1 s; antes, 2,7 a 4,8 s (remera, jean, sweater y blazer, mismo script). La pausa más larga bajó de 1,9–4,3 s a 0,9–1,3 s.
- El resultado final es idéntico al anterior, punto por punto, salvo en polleras: la búsqueda vieja erraba el punto de piel más cercano y ahora es exacta.
- **Primera carga: 3,2 MB en el sitio publicado** (meta: 15 MB). El resto se baja a medida que se usa.
- **Se instala y anda sin conexión** (`herramientas/sw.js`). Lo usado queda guardado; un botón guarda todo lo demás (unos 40 MB). `/marcas` nunca entra en esa lista.
- `/?medir` suma cuánto tarda en aparecer una prenda.

Flojo de la Fase 19:
- **Criterio de salida sin confirmar:** 60 fps en la notebook y 30 en el celular solo se pueden medir en los equipos reales.
- Después de aparecer la prenda queda una pausa corta mientras se afina.

**Fase 20 (pulido): cerrada.** Muestra: `docs/fase20/muestra.jpg`.

- **Ayuda y opciones:** reiniciar personaje (con pregunta; se puede deshacer y no toca el Álbum), recorrido de 6 pasos que no tapa el juego y se puede saltar, teclas, sonido, instalación y créditos.
- **Sonido** apagado de entrada, generado por código (`src/nucleo/sonido.ts`).
- **Créditos** en un desplegable cerrado, por pedido del usuario: por autor con enlace, desde la misma tabla que `ASSETS.md` (`contenido/creditos.json`). El texto de cada licencia se publica en `/licencias.txt`.
- **Teclado:** vestir, mover, girar, quitar, deshacer, girar la plataforma y acercar, sin mouse. Atajo "Ir a las prendas".
- Accesibilidad (axe, WCAG 2.2 AA) sin fallas en el recorrido y las opciones; botones de 44 px.
- 193 pruebas automáticas. Uso real: todos los modos en PC, celular parado y acostado, más `uso_ayuda.cjs` y `uso_sin_conexion.cjs`.

Flojo de la Fase 20:
- Moldear arrastrando sobre el cuerpo y ubicar un tatuaje nuevo en otra zona piden puntero; con teclado están las barras y el mando.
- Sin probar con un lector de pantalla real ni escuchado en parlantes: se comprobó que el sonido se dispara, no cómo suena.

**Fase 21 (prueba final): cerrada, con la fluidez sin confirmar en equipos reales.** Muestra: `docs/fase21/muestra.jpg`.

- **Recorrido completo como jugador nuevo**, en PC y celular, del primer aviso a la foto, el Álbum y volver a abrir. Quedó como prueba: `pruebas/uso_recorrido.cjs`.
- Fallas encontradas y corregidas: al pasar a Tatuaje, Escena o Álbum la cámara quedaba pegada a la cara o a las uñas; el mando de un lunar, una prenda o un tatuaje seguía abierto en otras secciones; borde interno roto en los jeans más anchos (tonel y barril).
- También: con el equipo ocupado, un toque corto en el mando podía contar como mantener apretado y girar 9° en vez de 1°. Manda la hora real del dedo (`pruebas/uso_toque.cjs`).
- **Uso al azar:** `pruebas/uso_mono.cjs [pc|celular] [semilla] [segundos]` aprieta botones, mueve barras y arrastra buscando errores; al final recarga y compara.
- **Licencias:** autor y licencia contrastados con la página de origen el 23/12/2026: 47 modelos de Sketchfab (45 CC BY, 2 CC0) y 42 piezas de MakeHuman. En los 113 dibujos de Openclipart se contrastó el autor; el sitio entero es CC0. Los enlaces muertos de MakeHuman en `ASSETS.md` ahora van a la página del paquete.
- **Las dos versiones**, probadas en el navegador con una marca inventada: su logo aparece en la privada y no en la pública (`docs/MARCAS.md`).

Flojo de la Fase 21:
- **Meta de fluidez cambiada por el usuario: 30 fps también en computadora** (antes 60). No es un tope: un equipo rápido sigue dibujando a más. La calidad automática baja la nitidez en movimiento recién por debajo de unos 28 fps; antes, desde 48 (`pruebas/uso_ritmo.cjs`). Sin medir en los equipos reales: `/?medir`.
- **Medido por el usuario en la Asus X555QG (Radeon R7, Chrome, 974×617), 23/12/2026: mal.** Girar 0 fps, arrastrar 1 (con 95 % de los cuadros a 20 o más), control de cuerpo 9, prendas visibles en 1,8 a 3,2 s y acomodadas en 3,6 a 5,1 s. No es comparable con la tabla de la Fase 3: ahora hay 100 tatuajes, maquillaje y dibujos de prenda más complejos.
- **Defecto confirmado:** la calidad automática descartaba los cuadros de más de 400 ms, así que un equipo muy lento nunca aliviaba la imagen (terminó en "calidad 0"). Corregido y con prueba.
- **Causa probable de las trabas, sin confirmar:** los programas de dibujo (32 KB cada uno) se armaban recién al dibujar, y en Windows eso puede frenar varios segundos. Ahora se arman aparte: los básicos antes de abrir, los de ropa, calzado, joyas y logos apenas abre. Simulando 2 s por programa, el frenado al ponerse la primera remera pasa de 2 s a 0 y el del primer jean cosido de 6 s a 0; abrir, de 19 a 5,5 s.
- `/?medir` rehecho: espera a la placa entre pruebas, da ritmo habitual y traba mayor por separado, gira en los tres modos de imagen, y muestra armado de programas y tiempos de cálculo. Usa 5 tatuajes: en la nube, 100 no cambian el tiempo por cuadro. Falta repetirlo en la Asus.
- El contorno de los pantalones sueltos es apenas ondulado de costado. Alisarlo marcaba las rodillas: se descartó.
- La versión privada se probó con un logo; `/marcas` está vacía hasta que el usuario cargue lo suyo.

**Peluquería (después de la Fase 21): completa.** El usuario la cerró con Entresacar reforzada, mechones que caen y sonidos. Los dibujos rapados quedaron afuera por decisión suya.

- `src/interfaz/Peluqueria.tsx`: pantalla completa con tijera, máquina, degradé, entresacadora, navaja, pinza, crecer, girar y espejo. Un dedo usa la herramienta; dos dedos, o el botón derecho, giran y acercan.
- `src/pelo/peluquero.ts`: proyecta cabeza y mechones a la pantalla y cambia hasta dónde llega cada raíz. Tapa lo que queda detrás del cuerpo.
- El corte se guarda en `Peinado.mapa` (y `mapaExt`, extensiones): dos signos por cada una de las 1159 raíces, que son siempre las mismas. **Cambiar la siembra de raíces en `Pelo` rompe los cortes guardados**; una prueba controla la cantidad.
- Etapa 2. **Degradé:** la altura sigue al dedo o se elige con un toque; escribe en el mismo mapa que la máquina. "Difuminar" arma una rampa desde lo corto. **Entresacadora** (`Peinado.ralo`) y **navaja** (`Peinado.filo`): un signo por raíz, de 0 a 1, una pasada cuenta una vez por gesto. Se aplican en `Pelo.topar` y `Pelo.tejer`; la tijera y la máquina devuelven el borde parejo.
- **Mechones que caen** (`src/render/caidos.ts`): copias de lo dibujado desde el corte hasta la punta (`Peluquero.caer`), un pedazo por mechón y por gesto. Hasta 90, 60, 40 o 24 según la calidad; con fluidez liviana o "menos movimiento" del sistema, ninguno. No se guardan.
- **Sonidos** (`src/nucleo/sonido.ts`): armados por código, sin archivos. El botón de la peluquería es la misma preferencia que la de Opciones; arrancan apagados.
- Los cortes rectos viejos (`cortes`) se siguen viendo; ya no se crean nuevos.
- Rapado a mano: `src/render/cuero.ts` pinta el cuero cabelludo por raíz.
- Pruebas: `pruebas/peluqueria.test.ts` y `pruebas/uso_peluqueria.cjs [pc|celular|acostado]`.

Flojo de la peluquería:
- Precisión de cerca de 1 cm con la máquina: es la distancia entre raíces. No sirve para dibujos finos.
- Entresacar y navaja: en pelo atado, trenzas y locs no se usan: avisa.
- El degradé respeta el pelo largo de arriba: si cuelga, lo tapa y hay que apartarlo con la pinza.
- Un atado de a dos comparte el largo: cortar una cola acorta las dos. Con toda la cabeza en trenzas cosidas, máquina y crecer piden soltarlas.
- En un afro, con el procesador 4 veces más lento, cada paso de la vista previa tarda unos 135 ms; en pelo lacio, 18. Sin medir en el Xiaomi ni en la Asus.

## Fase 6: detalle

Hecho y probado (49 pruebas automáticas; uso real en navegador en PC, celular parado y acostado, con toques reales en las pruebas `interfaz-*`):
- Un solo selector de color en todo el juego (`Color.tsx`): anillo de tono, cuadrado de pureza y brillo, HEX, RGB, HSL, opacidad en tatuajes y marcas, favoritos, recientes, cuentagotas y lupa corrida del dedo.
- Ropero con estantes, miniaturas (`herramientas/hoja_ropero.cjs`), buscador, filtros y favoritas. Con el dedo: deslizar mueve la lista; mantener apretado levanta la prenda.
- Deshacer y rehacer para todo menos candados, hasta 1000 pasos; un gesto es un paso. Ctrl+Z, Ctrl+Y.
- Álbum: personajes y looks en IndexedDB, con foto, duplicar, renombrar, borrar, exportar e importar. Lo importado se valida campo por campo. El personaje en curso sigue en localStorage: es lo único que se puede escribir de forma segura al cerrar la página.
- Reinicios con confirmación. Panel ocultable. En pantallas chicas el mando arranca plegado y, al abrirlo, el personaje se corre.
- El zoom acerca hacia el dedo o el puntero. Sin fallas automáticas WCAG A/AA (axe) en las 8 secciones.
- Medido junto a la versión anterior en la misma máquina: sin pérdida de fluidez.

Flojo de la Fase 6:
- No se probó en un celular real: solo emulado.
- Celular acostado: el selector ocupa todo el alto y los campos quedan deslizando hacia abajo; el mando ocupa más de la mitad del área del personaje.
- Lo guardado vive en cada navegador: para pasarlo de un equipo a otro hay que exportar e importar.
- Falta la PWA (instalar y usar sin conexión): propuesta para la Fase 19.
- El ropero se ve vacío: 6 prendas, hasta la Fase 15.

## Fase 5: detalle

Hecho y probado (42 pruebas automáticas; uso real en navegador, PC y celular emulado):
- 106 controles nuevos en 11 zonas (`contenido/cara.json`), con lados por separado, candados, azar general y por zona, deshacer. 13 zonas de la cara se moldean arrastrando.
- 40 caras predefinidas (`contenido/caras.json`, elegidas con `herramientas/caras.ts`; miniaturas con `herramientas/hoja_caras.cjs`).
- Piel: 120 tonos en 4 subtonos, rueda RGB, código escrito. Pecas, lunares, vitiligo, acné, arrugas, estrías, rubor, brillo, ojeras. Cicatrices, lunar y mancha se ubican a mano.
- Ojos: 64 tonos, cada ojo por separado, dos colores en un ojo, pupila, iris, brillo, blanco del ojo y velo de ojo ciego.
- **Criterio de salida: 200 caras al azar sin pliegues ni párpados dentro del ojo; distancia media entre caras 7 mm, mínima 2,6 mm.** Revisadas a la vista.
- Límites contra rasgos infantiles: ojos grandes, frente alta y mentón corto no se pueden llevar juntos al máximo.
- Las cejas dejaron de ser malla: se dibujan sobre la piel. Lo guardado en la Fase 4 se convierte solo.

Flojo de la Fase 5:
- Barba y bigote son pintados, sin volumen. Barba larga: con el pelo, Fase 7.
- Boca siempre cerrada, sin dientes: el usuario decidió dejarlo así.
- Al azar se repiten mandíbulas cuadradas y labios gruesos; las caras masculinas conservan pestañas y labios marcados.
- Todas las caras tienen la misma expresión.
- El pelo tapa la cara de perfil y está escalonado junto a la sien (Fase 7).
- `cuerpo.bin`: 5,1 MB (3 MB comprimido).
- Medido en la nube: control de cuerpo o cara 7 ms al mover y 67 ms al soltar; con procesador 4 veces más lento, 34 ms al mover. Sin medir en equipos reales.

## Fase 4: detalle

Hecho y probado (29 pruebas automáticas; uso real en navegador, PC y celular emulado):
- 56 controles en 7 zonas, definidos en `contenido/cuerpo.json` (lo leen el exportador de Blender y la app). Valor numérico, doble clic reinicia, altura en metros.
- Moldeado directo: 16 zonas que se iluminan; horizontal y vertical cambian cosas distintas, y de perfil también.
- Lados por separado, candados, azar general y por zona, deshacer y rehacer, 8 formas de busto, 30 cuerpos.
- **Criterio de salida: 200 cuerpos al azar sin pliegues, sin triángulos estirados y sin manos dentro del tronco.** Los mismos 200 vestidos, sin tela dentro de la piel (`TODOS=1 npm test`; por defecto se prueban 60).
- Altura mínima 1,47 m: por debajo se agranda el cuerpo entero.
- Personajes guardados con la versión anterior se convierten solos.

Flojo de la Fase 4:
- El azar es prudente: salen pocos cuerpos extremos.
- Varios controles se notan poco (codos, muñecas, tobillos, altura de glúteos, peso y músculo hacia abajo).
- Al moldear se ve un cálculo rápido; la corrección de pliegues entra al soltar.
- El borde de la zona iluminada es dentado.
- Los cuerpos masculinos usan la misma cara y pelo (Fases 5 y 7).
- `cuerpo.bin` pasó de 2,2 a 4,4 MB sin comprimir.
- Fluidez no medida de nuevo en un equipo real.
- Sin controles de pezón, por decisión de contenido.

## Fase 3: detalle

Hecho y probado (18 pruebas automáticas + uso real en navegador, PC y celular emulado):
- 15 controles de cuerpo; proporciones siempre adultas (mínimo 1,45 m y 7 cabezas en los extremos probados).
- Plataforma con inercia, cámara de cenital a nadir, 9 vistas.
- Remera, jean y vestido que siguen el talle; arrastre exacto, cruceta de 1 px, giro, escala y capas.
- Corpiño y faja: cambian la silueta y se marcan bajo la ropa.
- Pelo con 3 sectores, tatuaje que envuelve el cuerpo, zapatillas descargadas y adaptadas.
- Guardado automático en el navegador. El cuerpo bajó de 92.546 a 26.756 triángulos.

Medido en la nube (procesador, sin placa de video, 5 prendas; entre paréntesis, 4 veces más lento):
- Arrastrar una prenda: 8 ms (33). Mover un control de cuerpo: 28 ms (117). Al soltarlo: 61 ms (268).

Flojo:
- Mover controles de cuerpo con mucha ropa puede ir a menos de 30 fps en el celular; el cálculo corre en el hilo principal (el plan decía worker).
- La cara sigue dura: reesculpido en la Fase 5.
- El pelo cae en mechones sueltos sobre los hombros y el flequillo es básico (Fase 7).
- Relieve del corpiño algo irregular; el del pezón no está hecho.
- Prenda muy corrida de lugar: conserva su forma, no se vuelve a moldear al sitio nuevo.
- Pose rígida, manos abiertas.

## Fase 3: medición en un equipo real (21/12/2026)

Asus X555QG (AMD A12-9720P, Radeon R7), Chrome, 5 prendas puestas, área de 1030×633. Valores en fps.

| Acción | Antes de optimizar (1 vuelta) | Después (2 vueltas) |
|---|---|---|
| Girar | 40 | 37 y 56 |
| Arrastrar una prenda | 8 | 60 y 55 |
| Mover un control de cuerpo | 1 | 20 y 13 |

- **No son condiciones idénticas.** Antes: con ventana y 80 % de procesador ocupado por otros programas. Después: sin ventana y 23 a 26 %. Parte de la mejora puede venir de ahí.
- Al girar sin dibujar al personaje dio 44 fps: hay un costo ajeno al personaje, sin identificar.
- **No cumple** la meta de 60 fps en computadora: solo el arrastre se acerca. Mover el cuerpo es lo más lento.
- Sin medir: Xiaomi 11 Lite y Asus E510KA.
- Siguiente mejora posible: pasar el cálculo a un worker (previsto en `PLAN.md`), para que la pantalla no se trabe mientras calcula.
- Defecto encontrado: con cadera 1, busto 1 y peso 0,8 asoma un punto de jean a través de la remera, junto al brazo. Es anterior a la optimización. No se volvió a revisar en la Fase 4.
