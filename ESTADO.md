# Estado

**Fases 0 y 1: aprobadas.** Pendiente: MCP de Blender en vivo, cuando haga falta modelar a mano.

**Fase 2 (prueba de estilo): entregada. Falta que el usuario elija A, B o C.**

Hecho:
- Personaje quieto con cara, pelo y vestido; 3 variantes en `src/estilo/variantes.ts`, capturas en `docs/fase2/`.
- Página para comparar: gira, acerca, cambia piel, vestido y pelo. Probada en Chromium a tamaño de PC y de celular emulado.
- Publicada en https://avatar-game-delta.vercel.app: cada push a `main` la actualiza.
- Dibujo solo cuando algo cambia.

Flojo:
- La cara sigue siendo la de MakeHuman con ajustes: expresión dura, mandíbula y labios pesados. Necesita reesculpido (Fase 4).
- Mancha de brillo rectangular en la frente (A y B).
- Puntas del pelo rotas. El motor de pelo propio es la Fase 7.
- Pose rígida, manos abiertas.
- El cuerpo tiene 92.546 triángulos por el suavizado: hay que bajarlo.
- **Rendimiento sin medir en equipos reales.** La nube no tiene placa de video.
- `npm run assets` todavía no existe: se corre `blender/fase2/personaje.py` y `herramientas/texturas_fase2.py` a mano.

Próximo paso: con la variante elegida, Fase 3 (prueba técnica).
