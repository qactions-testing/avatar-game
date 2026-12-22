# Estado

**Fases 0, 1 y 2: aprobadas.** Estilo elegido: **C "Editorial"**. Pendiente: MCP de Blender en vivo, cuando haga falta modelar a mano.

**Fase 3 (prueba técnica): entregada. Falta medir en la PC y el celular del usuario (`/?medir`) y que decida si el proyecto sigue así.**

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
- **Fps reales sin medir.** Mover controles de cuerpo con mucha ropa puede ir a menos de 30 fps en el celular; el cálculo corre en el hilo principal (el plan decía worker).
- La cara sigue dura: reesculpido en la Fase 4.
- El pelo cae en mechones sueltos sobre los hombros y el flequillo es básico (Fase 7).
- Relieve del corpiño algo irregular; el del pezón no está hecho.
- Prenda muy corrida de lugar: conserva su forma, no se vuelve a moldear al sitio nuevo.
- En el pliegue de la axila quedan hasta 4 puntos de tela dentro de la piel (no se ven).
- Pose rígida, manos abiertas.

Próximo paso: con el OK, Fase 4.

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
- Defecto encontrado: con cadera 1, busto 1 y peso 0,8 asoma un punto de jean a través de la remera, junto al brazo. Es anterior a la optimización.
