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
