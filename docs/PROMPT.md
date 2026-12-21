# Juego de vestir y crear personajes en 3D

Quiero que construyas un juego web de crear y vestir personajes. Une dos cosas:

- **La estética y la dinámica de los juegos de vestir de los 2000** (Roiworld / azdressup): ropero a la vista, prendas que se arrastran y se sueltan sobre el personaje, caras de revista ilustradas.
- **La profundidad del Crear un Sim de Los Sims 4**: esculpir cuerpo y cara, combinar todo con todo.

Referencia: https://www.azdressup.com/fashion/exotic-getaway.html

Trabajás en mi PC, con acceso a la terminal y a Blender. Avanzá por fases (sección 13): no intentes hacer todo de una vez.

## 1. Referencias visuales

Están en `./referencias/`. Miralas todas antes de escribir código. Son guía de estilo y de funcionamiento: no copies sus dibujos, logos ni personajes, y no las incluyas en el juego.

| Archivo | Qué tomar |
|---|---|
| `01_ui_maquillaje_labios`, `02_ui_accesorios`, `05_ui_pelo_personaje_pelado` | Primer plano, barra de íconos por categoría, tira de opciones debajo, estilo de cara |
| `03_ropero_verano_cuerpo`, `04_ropero_invierno_cuerpo` | Ropero abierto por estantes a la izquierda y personaje a la derecha; estilo de cuerpo; botones de reiniciar y foto |
| `06_cortes_A`, `07_peinados`, `09_cortes_B`, `10_cortes_y_color` | Catálogo mínimo de cortes, peinados y coloraciones |
| `08_flequillos_por_rostro` | Tipos de flequillo |
| `11_rueda_color` | Rueda RGB completa |
| `12_tonos_piel` | Amplitud de tonos de piel reales |
| `13_colores_ojos` | Colores de ojos naturales |
| `14_ojo_ciego` | Ojo ciego: iris velado, pupila casi invisible |
| `15_vestido_gala` | Nivel de detalle de prendas, brillo de satén, accesorios |
| `16_fondo_playa` | Estilo de los fondos |

## 2. Decisiones ya tomadas

1. **3D en tiempo real con acabado de ilustración.** Las referencias son 2D, pero necesito rotar al personaje 360° y verlo desde arriba y desde abajo. Usá un shader propio que imite la ilustración: sombras suaves en 2 o 3 tonos, contorno fino oscuro, brillos pintados en piel, labios y pelo, destellos en joyas. No debe parecer plástico, ni anime, ni fotorrealista.
2. **Prendas y telas realistas** en corte, costuras, caída y material, dentro de ese acabado.
3. **Todos los personajes son adultos (18+)**, en proporciones y rasgos. Ningún control permite un aspecto infantil.
4. **La ropa interior es una prenda más y cambia el relieve.** Se elige, se saca y se reemplaza como cualquier otra. Debajo de todo queda siempre la "segunda piel": una base lisa del tono de piel, sin detalle anatómico, como la de una muñeca. Es lo que se ve al sacar toda la ropa y debajo de telas transparentes. Ver "Relieve bajo la tela" en la sección 8.
5. **Marcas y modelos reales, con material que cargo yo.** El juego tiene que admitirlos de punta a punta (sección 8, "Marcas reales"). Vos no dibujes ni modeles logos, estampas registradas ni diseños distintivos: construí el sistema que los recibe y los adapta. Además, creá unas 25 marcas ficticias con nombre, logo y personalidad propios, para que el catálogo funcione completo sin ese material.
6. **Todo combina con todo.** Nada se bloquea por género, cuerpo o categoría.
7. **Interfaz en español rioplatense**, con textos en un archivo aparte para traducirlos.

## 3. Tecnología

- Vite, TypeScript estricto, Three.js, React para la interfaz, Zustand para el estado, IndexedDB para guardar. Sin servidor: funciona offline como PWA.
- Computadora y celular (Android con Chrome, en horizontal), con mouse y con dedo.
- Si proponés otra cosa, justificá en 5 líneas y esperá mi OK.
- **Contenido guiado por datos.** Prendas, pelos, telas, estampados, tatuajes, maquillajes y fondos se definen en JSON validado con esquema. Agregar un ítem no debe requerir tocar código.
- **Costo cero.** Todo programa, librería y recurso debe ser gratis. Si algo pide pago, suscripción o tarjeta, no lo uses: avisame y proponé una alternativa gratuita.
- **Reutilizar antes que crear.** Para cada pieza, buscá primero un recurso gratuito ya hecho (sección 4, "Recursos gratuitos").

## 4. Blender y trabajo en la PC

Todo lo 3D (cuerpo, prendas, pelo, calzado, accesorios, plataforma, fondos) se produce en Blender y se exporta al juego.

**Preparación**

1. Verificá sistema operativo, Node, Git, Python, versión de Blender y servidores MCP conectados. Mostrame qué falta y pedime OK antes de instalar algo.
2. Conectate a Blender por MCP. Preferí el servidor oficial de Blender Lab (https://www.blender.org/lab/mcp-server/). Revisá ahí qué versión de Blender exige; si la mía es anterior, explicame las opciones. Usá un solo servidor MCP de Blender a la vez.
3. Probá la conexión: creá un objeto simple en un archivo nuevo, sacá una captura y mostrámela.
4. Instalá la extensión MPFB y verificá que funcione en mi versión.

**Dos formas de usar Blender**

- **En vivo, por MCP:** para modelar, esculpir, ajustar materiales y mirar el resultado con capturas.
- **Por línea de comandos** (`blender --background --python script.py`): para todo lo repetible, como exportar, generar variantes, hornear texturas, renderizar miniaturas y validar mallas.

Lo que se logre en vivo tiene que quedar guardado como archivo `.blend` fuente o script en `/blender`. Los assets del juego se deben poder regenerar completos con `npm run assets`, sin pasos manuales. Usá Git LFS para los archivos pesados.

**Ciclo de cada pieza 3D:** modelar, capturar desde 4 ángulos, comparar con la referencia, corregir, exportar a GLB, verla dentro del juego. No está terminada hasta verse bien en el juego.

**Recursos gratuitos**

Buscá en este orden y creá desde cero solo lo que no aparezca con buena calidad:

| Fuente | Para qué | Condición |
|---|---|---|
| Paquetes de MakeHuman/MPFB | Ropa, calzado, pelo, pieles, ojos, uñas, barbas. Ya calzan en el cuerpo base: **empezá por acá** | Unos paquetes son CC0 y otros CC BY |
| Poly Haven, ambientCG | Telas, materiales, luces, piezas de escenarios | CC0 |
| Quaternius, Kenney, The Base Mesh | Mallas de partida, objetos de fondo | CC0 |
| Sketchfab (filtro "Downloadable") | Ropa, calzado, accesorios, escenarios | Cambia por modelo: filtrá CC0 y CC BY |
| BlenderKit, Blend Swap (solo lo gratuito) | Materiales, accesorios, objetos | Cambia por recurso |
| Free3D (https://free3d.com/es/) y similares | Accesorios, calzado, objetos | Cada autor pone la suya: leé la ficha de cada modelo |
| Meshy, plan gratuito | Accesorios y objetos que no aparezcan en otro lado | CC BY 4.0 con crédito a Meshy; créditos y descargas mensuales limitados, sin API |
| Openclipart, Wikimedia Commons, colecciones de museos | Base para tatuajes y estampados | Dominio público o CC0; revisá cada archivo |

- Los límites y licencias cambian: confirmalos en la página oficial antes de usar cada fuente.
- **Aceptá:** CC0, dominio público, CC BY y licencias gratuitas que permitan incluir el recurso en un juego web.
- **Rechazá:** "solo uso editorial", sin derivados, sin licencia visible, y modelos extraídos de otros juegos. Lo marcado "uso personal" o "no comercial" puede ir solo en la versión privada, etiquetado.
- Un modelo gratis en una galería puede reproducir una marca sin permiso. Si lleva logos o diseños de marca, no lo descargues por tu cuenta: anotalo en `MARCAS_SUGERIDAS.md` con el enlace y decido yo.
- Registrá cada recurso en `ASSETS.md`: origen, autor, licencia, enlace, fecha y cambios. Generá con eso la pantalla "Créditos" del juego.
- Si una descarga pide cuenta, pasame el enlace: me registro y descargo yo. Dejo los archivos en `/entrada`.
- Revisá cada archivo antes de abrirlo y desactivá la ejecución automática de scripts en Blender.
- **Nada entra crudo.** Todo recurso pasa por el mismo proceso: escala, limpieza de malla, reducción de polígonos, UV, materiales al shader del juego, vínculo al cuerpo base y prueba en la matriz visual. Tiene que parecer todo del mismo juego. Si adaptar algo cuesta más que hacerlo, hacelo.

**Cuerpo base.** Partí de la malla base y los targets de MakeHuman/MPFB, publicados como CC0. Exportá un GLB con esqueleto, UV y morph targets. El código de MPFB es GPL: usalo como herramienta, no copies su código al juego.

**Cuidados**

- Trabajá solo en la carpeta del proyecto y en archivos `.blend` propios. No abras, modifiques ni guardes encima de otros archivos míos.
- Guardá antes de cada operación grande y no ejecutes en Blender scripts descargados sin revisarlos.
- Si Blender se desconecta, avisame y seguí con lo que no lo necesite. No lo reemplaces en silencio por figuras hechas con cilindros y esferas.

## 5. Cuerpo y cara

Dos formas de editar, sincronizadas:

- **Directa, como en Los Sims 4:** paso el cursor, la zona se ilumina, arrastro y se deforma.
- **Deslizadores** con valor numérico, doble clic para volver al valor inicial, y simetría activable para editar izquierda y derecha por separado.

Incluí 30 cuerpos y 40 caras predefinidos muy diversos, "Aleatorio" general y por zona, y candados para conservar lo que me gusta.

**Cuerpo**

- General: altura, peso, musculatura, definición, edad adulta (18 a 90), postura.
- Cabeza y cuello: tamaño de cabeza; largo, ancho y grosor del cuello; nuez.
- Torso: hombros (ancho, caída), clavículas, espalda, caja torácica, cintura (ancho, altura), abdomen, ombligo.
- Busto o pecho: tamaño, forma (redonda, lágrima, campana, cónica, asimétrica, plana, pectoral), separación, altura, caída, proyección. Pezones: forma, tamaño, posición y proyección, visibles solo como relieve bajo la tela (sección 8).
- Cadera, glúteos y muslos: ancho, volumen, forma, altura, hendidura lateral, separación entre muslos.
- Brazos y manos: largo y grosor de brazo y antebrazo, codos, muñecas, tamaño de mano, largo y grosor de dedos.
- Piernas y pies: largo y grosor de muslo y pantorrilla, rodillas, tobillos, alineación, largo y ancho del pie, arco, dedos.

**Cara y cabeza**

- Cráneo: forma, ancho, alto, profundidad, coronilla, forma de la nuca.
- Frente: alto, ancho, inclinación, arco superciliar.
- Cejas: forma, grosor, densidad, largo, altura, arco, separación.
- Ojos: tamaño, forma, inclinación, separación, profundidad, párpado superior e inferior, pliegue (incluido el epicántico), ojeras, bolsas.
- Nariz: largo, ancho, puente, tabique (recto, curvo, aguileño, desviado), punta, aletas, orificios.
- Pómulos y mejillas: altura, ancho, volumen, hoyuelos.
- Boca: ancho, altura, grosor de cada labio, arco de cupido, comisuras, distancia nariz-boca, surco entre nariz y labio, dientes.
- Mandíbula y mentón: ancho, ángulo, largo, proyección, hendidura, papada.
- Orejas: tamaño, forma, ángulo, altura, lóbulo.
- Vello: patillas (largo, ancho, forma), barba, bigote, vello corporal.

**Piel**

- Selector A: paleta de al menos 120 tonos reales, ordenada por profundidad y subtono (frío, neutro, cálido, oliva).
- Selector B: rueda RGB completa para pieles de fantasía.
- Detalles con intensidad y posición: pecas, lunares, vitiligo, cicatrices, estrías, arrugas, acné, rubor, brillo.

**Ojos**

- Paleta natural que cubra los 64 tonos de `13_colores_ojos`, más rueda RGB.
- Cada ojo por separado: color central, color del borde, heterocromía parcial, tamaño de pupila e iris, brillo, color de la esclerótica.
- Ojo ciego como en `14_ojo_ciego`, en uno o ambos ojos, con grado de opacidad.

**Criterio:** los controles combinados en valores extremos no deben romper la malla ni hacer que las partes se atraviesen. Limitá o corregí las combinaciones conflictivas.

## 6. Pelo

- **Tipos de fibra:** todos los patrones de 1A a 4C, con grosor, densidad, volumen, frizz y brillo. Los pelos afro y rizados deben tener el mismo cuidado y variedad que los lacios.
- **Al menos 120 estilos**, incluidos todos los de las imágenes 06 a 10: pelada total o parcial, rapado, degradé, pixie, bob, carré, shag, mullet, wolf cut, capas, flequillos, rodetes, colitas, trenzas cosidas, box braids, cornrows, twists, locs, bantu knots, afro, semirrecogidos, recogidos de fiesta y largos hasta el piso.
- **Edición por sectores:** flequillo izquierdo, centro y derecho; laterales; coronilla; nuca; capa inferior; puntas. En cada sector elijo largo (de rapado al piso), forma, volumen, textura y color. Ejemplo que debe funcionar: flequillo de un solo lado, un costado al hombro, el otro a la cintura y extensiones por debajo.
- **Herramientas:** cortar arrastrando una línea, agregar extensiones, mover la raya, elegir posición y sentido de los remolinos, línea de nacimiento.
- **Color:** raíz, medios y puntas; mechas, balayage, ombré, money piece, mitad y mitad, mechones individuales.
- **Técnica sugerida:** guías por sector sobre el cuero cabelludo que generan tiras de pelo. Tiene que seguir la forma del cráneo y no atravesar hombros, ropa ni piso.

## 7. Selector de color (componente único para todo el juego)

Rueda y cuadrado de saturación y brillo, campos HEX, RGB y HSL, opacidad, colores recientes, favoritos y cuentagotas. **Al arrastrar aparece sobre el cursor una lupa ampliada** con el color exacto, desplazada para que el dedo no la tape. El cambio se ve en vivo.

## 8. Ropa y calzado

**Ropa real de 1980 a diciembre de 2026**, de diario, trabajo, deporte, playa, baile, fiesta, gala, dormir, abrigo y lluvia. Nada de disfraces ni trajes históricos o temáticos. Filtros por década, ocasión, tipo, marca, color y tela.

**Construcción por moldes.** No modeles cientos de prendas sueltas. A partir de los recursos gratuitos, y de cero donde falten, armá en Blender moldes de calidad con piezas intercambiables (escote, manga, largo, tiro, calce, cuello, puño, cierre, bolsillos, ruedo):

- 80 moldes de ropa: remeras, tops, camisas, buzos, sweaters, camperas, tapados, blazers, jeans, pantalones, shorts, polleras, vestidos, enteritos, trajes, mallas, deportiva, pijamas, lencería, medias.
- 35 moldes de calzado: zapatillas de cada década, botas, borcegos, ojotas, sandalias, tacos, plataformas, mocasines, chatitas, zuecos.
- De ahí salen **al menos 500 prendas y 150 calzados** en el catálogo, con diferencias reales de forma. Cambiar solo el color no cuenta como otra prenda.

**Cada prenda se edita por partes** (cuerpo, mangas, cuello, botones, costuras):

- Color con el selector completo.
- Tela, con su textura, brillo y caída: algodón, denim, cuero, charol, seda, satén, terciopelo, lana, tejido, encaje, tul, gasa, lycra, lino, corderoy, peluche, lentejuelas, metalizado, vinilo y otras. Mínimo 40.
- Estampado: rayas, cuadros, lunares, flores, animal print, camuflado, batik, paisley, geométricos, degradé y otros. Mínimo 100, con colores, escala, rotación y posición editables.
- Transparencia de 0 a 100 %, desgaste, roturas, arrugas y brillo.

**Capas:** varias prendas por zona y orden modificable (adentro o afuera, abierto o cerrado, arremangado).

**Ajuste al talle.** Toda prenda se adapta sola a la *forma* del cuerpo: con caderas muy anchas, el pantalón se ensancha ahí y mantiene sus costuras y su estampado sin estirarse feo. Vinculá cada vértice de la prenda a la superficie del cuerpo base y recalculá al editarlo. Sumá un control de calce, de ajustado a oversize.

**Relieve bajo la tela.** Lo de abajo se nota en lo de arriba:

- Cada prenda interior modifica la silueta. El busto cambia con corpiño push-up, triángulo, deportivo, strapless, con relleno, reductor o sin corpiño; cintura, cadera y glúteos, con faja, bombacha alta, tanga, slip o bóxer.
- Breteles, bordes, costuras, broches y encaje se marcan apenas en la tela de encima.
- El relieve de los pezones depende de la prenda: se ve sin corpiño o con telas finas, y se atenúa con relleno o telas gruesas.
- La intensidad depende del grosor, la elasticidad y el calce de la tela exterior: mucho en satén o lycra ajustada, casi nada en denim o lana. Vale también entre otras capas, como una camisa debajo de un sweater.
- Se recalcula al cambiar el cuerpo, la prenda interior o la exterior.

**Marcas reales.** Yo cargo el material en `/marcas/<marca>/`: logos (SVG o PNG), texturas, fotos y modelos 3D que descargué o para los que tengo permiso.

- Cada modelo lleva una ficha con marca, nombre, año, categoría, origen y licencia. Se puede filtrar el ropero por marca, modelo y década.
- Con un modelo 3D: pasalo por el proceso de la sección 4 para que ajuste al talle y sea editable, y conservá su diseño.
- Con un logo o una textura: permití ubicarlo sobre cualquier prenda, con posición, tamaño, rotación y acabado (estampado, bordado, parche, relieve, metal).
- Prepará moldes genéricos de cada época listos para recibirlos: jean recto, campera deportiva, zapatilla de caña alta, buzo canguro, etc.
- Hacé también un importador dentro del juego, con guía de medidas y formatos.
- **Dos versiones:** `npm run build:privado` incluye `/marcas`; `npm run build:publico` la excluye y usa solo marcas ficticias. `/marcas` no se sube a Git. Una prueba automática debe confirmar que nada de esa carpeta llega a la versión pública.

## 9. Arrastrar, soltar y encastrar (el corazón del juego)

- Tomo la prenda del ropero, la arrastro y la suelto sobre el personaje. **Queda exactamente donde la solté.** El talle es automático; la posición es tarea del jugador.
- La precisión es de 1 píxel de pantalla con el zoom actual. El desplazamiento se guarda respecto del cuerpo y se conserva al girar o editar la figura.
- Se puede volver a tomar, mover, rotar y escalar cualquier objeto puesto, desde cualquier ángulo. Si lo suelto lejos del cuerpo, vuelve al ropero.
- **Gamepad transparente** en el costado libre de la pantalla, opuesto a las barras de diseño y color: cruceta que mueve 1 píxel por toque y acelera al mantener, botones para rotar, escalar, traer adelante o mandar atrás, y centro para restablecer. En computadora, también flechas (1 px) y Shift + flechas (10 px).
- Opciones: "Imán" (apagado al inicio), que acomoda la prenda en su lugar ideal, y guía de silueta mientras arrastro.
- Al mover una prenda no debe aparecer piel atravesándola ni agujeros en el cuerpo.

## 10. Accesorios, tatuajes, maquillaje y uñas

**Accesorios (mínimo 200):** lentes, sombreros, gorras, vinchas, moños, pañuelos, collares, aros, anillos en cualquier dedo, pulseras, relojes, tobilleras, cinturones, guantes, bufandas, carteras, mochilas, abanicos, paraguas. Piercings en cualquier punto de oreja, nariz, ceja, labio, lengua, ombligo y rostro. Se colocan como en la sección 9 y se editan en color y material.

**Tatuajes (mínimo 250 diseños, entre recursos gratuitos adaptados y propios):** tradicional americano, neotradicional, japonés, blackwork, ornamental, geométrico, fine line, realista, acuarela, lettering, tribal, minimalista, chicano, y estilos de distintos pueblos. En estos últimos, creá motivos inspirados con nombre y breve contexto cultural, y evitá los sagrados o reservados.

- Cualquier diseño va en cualquier parte del cuerpo y la cara, y se puede mover, rotar, escalar, espejar, recolorear y desvanecer.
- Sigue el contorno del cuerpo, también al cambiar su forma y al rodear un brazo o cruzar una costura de UV.
- Se superponen, con orden de capas modificable y **sin límite de cantidad**.
- Técnica: pintalos en la textura de la piel. Evitá `DecalGeometry` de Three.js, porque su proyección plana estira la imagen en superficies curvas. Guardá la lista de capas y aplanalas en una sola textura para que la cantidad no afecte la fluidez.
- Texto propio con varias tipografías e importación de imagen.

**Maquillaje por capas:** base, corrector, contorno, iluminador, rubor, sombras (varias zonas y colores), delineado, pestañas, cejas, labial y delineador de labios. Cada uno con color, intensidad, difuminado y acabado (mate, satinado, brillante, glitter, metalizado). 80 looks predefinidos editables, de los 80 a 2026.

**Uñas de manos y pies:** 12 formas, largo, 100 diseños predefinidos editables (francesa, degradé, glitter, cromado, animal print, piedras). Edición por uña o todas juntas.

## 11. Escena, cámara y fondos

- Personaje sobre una **plataforma circular** que giro arrastrando, con inercia suave. Cámara orbital completa, **de cenital a nadir**; desde abajo la plataforma se vuelve transparente. Zoom desde cuerpo entero hasta una uña, y botones de vista: frente, espalda, perfiles, arriba, abajo, cara, manos, pies.
- Distinguí con claridad arrastrar una prenda, esculpir y girar la cámara.
- 20 poses y animación de respiración que se puede apagar. Al encastrar o tatuar, el personaje queda quieto.
- **35 fondos con estética 2000s**, originales, que acompañen el giro de cámara y ajusten la luz: 1 playa con baranda y palmeras, 2 alfombra roja, 3 pasarela, 4 probador, 5 dormitorio Y2K, 6 shopping, 7 disco, 8 pileta, 9 yate, 10 centro de noche, 11 terraza, 12 cafetería, 13 pasillo con lockers, 14 campus, 15 oficina, 16 gimnasio, 17 cancha de tenis, 18 estudio de fotos, 19 set de videoclip, 20 camarín, 21 peluquería, 22 spa, 23 aeropuerto, 24 calle europea, 25 bosque en otoño, 26 centro de esquí, 27 campo de flores, 28 parque de diversiones, 29 festival, 30 carpa roja, 31 bowling, 32 salón de casamiento, 33 hotel tropical, 34 desierto con ruta, 35 fondo abstracto con burbujas y destellos. Más color liso a elección.

## 12. Interfaz y funciones generales

- Ropero abierto por estantes a la izquierda, personaje a la derecha. En primer plano, barra de íconos por categoría con tira de opciones debajo.
- Aire 2000s sin sacrificar claridad. Nada importante a más de 3 toques. Buscador, filtros y favoritos.
- Deshacer y rehacer sin límite práctico, reiniciar por zona con confirmación, autoguardado.
- Personajes y looks guardados sin límite fijo, duplicar, exportar e importar en archivo.
- Foto en alta resolución, con o sin fondo e interfaz oculta.
- Zonas táctiles de 44 px, uso completo con teclado y contraste AA.

## 13. Fases

Al cerrar cada fase: ejecutá las pruebas, mostrame capturas, decime qué falta o quedó flojo y **esperá mi OK**.

Cada fase tiene un criterio de salida. Si no se cumple, no se pasa a la siguiente: se corrige o se replantea.

**Base**

- **Fase 0. Preparación y plan.** Mirá las referencias, revisá mi PC y conectá Blender. Entregá `PLAN.md` (arquitectura, riesgos) y `CLAUDE.md` (reglas del proyecto). Hacé como máximo 5 preguntas, solo si cambian el rumbo. *Salida: Blender responde y el plan está aprobado.*
- **Fase 1. Relevamiento de recursos.** Buscá en las fuentes gratuitas y entregá `ASSETS.md` con candidatos, licencia, calidad y qué falta crear. *Salida: sé qué se reutiliza y qué se hace de cero.*
- **Fase 2. Prueba de estilo.** Un personaje quieto, con cara, pelo y una prenda, y el shader ilustrado. Mostrame 3 variantes junto a las referencias. *Salida: elijo una.*
- **Fase 3. Prueba técnica.** 15 controles de cuerpo, plataforma y cámara de cenital a nadir, 3 prendas que ajustan al talle con arrastre preciso y gamepad, 2 prendas interiores que cambian el relieve, 1 pelo con 3 sectores, 1 tatuaje que sigue el cuerpo y 1 recurso descargado ya adaptado. *Salida: todo funciona junto, a la fluidez pedida, en PC y en mi celular. **Acá se decide si el proyecto sigue así.***

**Personaje**

- **Fase 4. Cuerpo.** Todos los controles, edición directa y cuerpos predefinidos. *Salida: 200 cuerpos al azar sin mallas rotas.*
- **Fase 5. Cara, piel y ojos.** *Salida: 200 caras al azar creíbles y distintas; ojo ciego y ojos de distinto color funcionando.*
- **Fase 6. Selector de color e interfaz base.** Ropero, barras, lupa, deshacer y guardado. *Salida: se usa cómodo con el dedo.*
- **Fase 7. Motor de pelo.** Sectores, corte, extensiones, color y 15 estilos que cubran lacio, ondulado, rizado y afro. *Salida: el ejemplo de la sección 6 se arma sin que nada se atraviese.*

**Ropa**

- **Fase 8. Motor de ropa.** Ajuste al talle, calce, capas, telas, estampados y transparencia, con 8 moldes. *Salida: pasan la matriz visual.*
- **Fase 9. Ropa interior y relieve.** *Salida: la misma remera se ve distinta con cada tipo de corpiño y en cada tela.*
- **Fase 10. Encastre.** Arrastre, gamepad, imán y guías pulidos, en todos los ángulos. *Salida: precisión de 1 píxel probada con mouse y dedo.*
- **Fase 11. Marcas.** Importador, fichas y versiones privada y pública. *Salida: cargo un logo y un modelo míos y quedan puestos y ajustados.*

**Detalles y escena**

- **Fase 12. Calzado y accesorios.** Motor, 8 moldes de calzado y 40 accesorios. *Salida: el pie se adapta al taco y nada flota.*
- **Fase 13. Tatuajes, maquillaje y uñas.** Motor y 60 diseños en total. *Salida: 100 tatuajes superpuestos sin perder fluidez.*
- **Fase 14. Fondos, poses y foto.** *Salida: la ropa se ve bien en las 20 poses.*

**Catálogo** (tandas de 20 a 30 piezas, cada una revisada en la matriz visual y aprobada por mí)

- **Fase 15. Ropa** hasta 80 moldes y 500 prendas, década por década.
- **Fase 16. Calzado y accesorios** hasta los mínimos.
- **Fase 17. Pelo** hasta 120 estilos.
- **Fase 18. Tatuajes, maquillaje y uñas** hasta los mínimos.

**Cierre**

- **Fase 19. Rendimiento y celular.** *Salida: se cumplen los números de la sección 14.*
- **Fase 20. Pulido.** Accesibilidad, textos, sonido opcional, tutorial breve y créditos.
- **Fase 21. Prueba final.** Recorrido completo como jugador nuevo, corrección de fallas, revisión de licencias y las dos versiones listas para usar.

Al final de cada fase actualizá `ESTADO.md` con lo hecho, lo pendiente y el próximo paso, para poder retomar en otra sesión sin perder nada.

## 14. Calidad

- **Fluidez:** 60 fps en una notebook común y 30 fps en un Android de gama media. Primera carga de 15 MB como máximo; el resto, a demanda. Medilo e informá los números.
- **Pruebas unitarias** de ajuste de prendas, guardado y capas. **Pruebas de punta a punta con Playwright** para arrastrar, mover 1 píxel, girar, guardar y recargar.
- **Matriz visual:** cada prenda nueva se captura en 6 cuerpos muy distintos (incluidos cadera muy ancha, busto grande, muy alto y muy bajo) y 4 ángulos. Mirá las capturas y corregí lo que se atraviese, flote o se estire.
- Compará el resultado con las referencias en cada fase: si se ve como un maniquí genérico, no está terminado.
- Nada de botones que no hacen nada ni contenido de relleno presentado como final. Si algo no se puede lograr con buena calidad, decímelo y proponé una alternativa.
- Un commit por avance que funcione.

Empezá por la Fase 0.
