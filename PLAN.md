# Plan

Estado: **pendiente de aprobación** (Fase 0, 21/12/2026).

## 1. Qué se comprobó

| Pregunta | Resultado |
|---|---|
| ¿Blender y MPFB funcionan juntos? | Sí: Blender 5.2.6 LTS y MPFB 2.0.18, en consola |
| ¿La ropa se adapta sola a cuerpos distintos? | Sí en 4 cuerpos adultos: `docs/fase0/frente.png` y `espalda.png` |
| ¿Cuántas deformaciones hay? | 1024 útiles, sin contar 228 infantiles y 6 genitales, que se excluyen |
| ¿Cuánto pesan? | 164 MB como morph targets comunes; **8,8 MB** comprimidas solo con los vértices que se mueven |
| ¿Se recalcula en vivo? | Un deslizador grande: 0,1 ms. Diez prendas (80.000 vértices): 2 ms; 15 ms con la CPU frenada 6 veces |

El banco de recálculo usa datos sintéticos y no incluye normales ni subida a la placa de video. Indica viabilidad, no fps. Los fps se miden en la Fase 3, en equipos reales.

**Lo que se ve mal en la prueba:** aspecto de maniquí genérico, piel asomando entre remera y jean, borde del bajo del jean roto y conjuntos de remera y pantalón en una sola malla. Los recursos gratuitos sirven como base y como técnica, no como acabado.

## 2. Arquitectura

| Capa | Decisión |
|---|---|
| Base | Vite, TypeScript estricto, Three.js, React, Zustand, IndexedDB, PWA |
| Cuerpo | Malla hm08 de MakeHuman con numeración fija. Deformaciones dispersas en un formato binario propio, **no** morph targets de GLB |
| Ropa | Cada vértice atado a 3 puntos del cuerpo más una separación (el esquema `.mhclo`). Se recalcula en CPU, en un worker |
| Relieve | Dos pasos: la prenda interior deforma un "cuerpo efectivo" y la exterior se ata a ese. Grosor, elasticidad y calce regulan cuánto se nota |
| Bordes finos (breteles, costuras) | Mapa de relieve en las UV del cuerpo, leído por la prenda de encima |
| Atravesamientos | Separación mínima por capa y ocultado de piel cubierta, recalculado al mover la prenda |
| Tatuajes y maquillaje | Lista de capas aplanada en una textura. Se proyecta sobre la superficie 3D para cruzar costuras de UV |
| Pelo | Guías por sector sobre el cuero cabelludo que generan tiras; colisión contra cabeza, hombros y ropa |
| Estilo | Shader propio en 2 o 3 tonos, contorno, brillos pintados y mapas de sombra dibujados por prenda |
| Assets | Blender en consola, `npm run assets`; texturas KTX2 y mallas comprimidas |

`src/` se divide en `nucleo` (estado, deshacer, guardado), `cuerpo`, `prendas`, `pelo`, `pintura`, `escena`, `render` e `interfaz`. El contenido va en `contenido/*.json`.

**Cambio respecto del pedido:** la sección 4 pide un GLB con morph targets. Propongo GLB para malla y esqueleto, y formato aparte para las deformaciones: con 1024, el GLB no entra en los 15 MB.

**Presupuesto de primera carga (15 MB):** código 1,5; cuerpo y esqueleto 1; deformaciones esenciales 4; piel y ojos 3; un pelo y tres prendas 3; fondo e interfaz 1,5; margen 1.

## 3. Riesgos, de mayor a menor

1. **Estilo.** Es lo que más puede fallar. Las referencias son dibujos hechos para un solo ángulo, y un shader solo no los iguala. Hacen falta cara reesculpida y sombras pintadas. *Se decide en la Fase 2.*
2. **"Queda donde la solté" contra "se ajusta al cuerpo".** Un jean soltado 20 cm más arriba no puede hacer las dos cosas bien. Regla propuesta: la prenda se desliza sobre el cuerpo y se vuelve a atar ahí; pasado un límite por tipo de prenda, conserva su forma y queda rígida en el lugar exacto. *Se prueba en la Fase 3.*
3. **Catálogo.** 500 prendas, 150 calzados, 120 pelos, 250 tatuajes y 200 accesorios, en tandas de 20 a 30, son unas 42 a 62 aprobaciones tuyas. El cuello de botella va a ser la revisión. Propongo definir una versión 1 jugable tras la Fase 14 y crecer desde ahí.
4. **Pelo libre por sectores.** Lacio y ondulado son manejables; trenzas, locs y recogidos necesitan generadores propios. El largo al piso con cualquier ropa es el caso más difícil.
5. **Celular de gama media.** 30 fps con muchas capas y transparencias exige unir mallas y bajar detalle a distancia.
6. **Combinaciones extremas.** 150 controles no se prueban a mano: se generan cuerpos al azar y se detectan cruces de malla.
7. **Licencias.** Los paquetes de MakeHuman se separan en CC0 y CC BY. Se registra cada pieza.

## 4. Decisiones que tomé

- **Edad:** el control muestra 18 a 90, pero la geometría nunca baja de la forma de 25 años de MakeHuman, porque por debajo mezcla la malla infantil.
- **Blender 5.2 LTS.** Guías de terceros dicen que el MCP oficial pide 5.1 o superior. La página oficial no se pudo leer desde este entorno: falta confirmarlo.
- **Sin segundo motor de cuerpo.** Todo depende de la numeración hm08, así que cambiar de malla base después obligaría a rehacer la ropa.

## 5. Fase 1

Relevar los paquetes de MakeHuman (ropa, calzado, pelo, piel, accesorios), Poly Haven, ambientCG y el resto de las fuentes. Entrega `ASSETS.md` con candidato, licencia, calidad y uso, más la lista de lo que hay que crear.
