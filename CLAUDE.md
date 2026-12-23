# Juego de vestir y crear personajes en 3D

Pedido completo: `docs/PROMPT.md`. Arquitectura: `PLAN.md`. **Leer `ESTADO.md` al empezar y actualizarlo al cerrar cada fase.**

## Reglas de trabajo
- Una fase por vez. Al cerrar: pruebas, capturas, qué quedó flojo, y **esperar el OK**. Sin criterio de salida cumplido no se avanza.
- Decir lo que no sale bien y proponer alternativa. Nada de botones muertos ni relleno presentado como final.
- Costo cero: si algo pide pago, suscripción o tarjeta, no se usa y se avisa.
- Un commit por avance que funcione.
- En la PC: trabajar solo en la carpeta del proyecto, pedir OK antes de instalar y no abrir otros `.blend`.

## Reglas de contenido
- **Personajes siempre adultos (18+).** Las deformaciones `child`/`baby` no se exportan. La edad geométrica mínima es 0.5 de MakeHuman (25 años). Las combinaciones de altura, cabeza y proporciones se limitan para que nunca den aspecto infantil.
- Debajo de toda la ropa: segunda piel lisa, sin detalle anatómico. Las deformaciones `genitals` no se exportan.
- No dibujar ni modelar logos o diseños de marcas reales. Se cargan en `/marcas`, que no va a Git ni al build público.
- `/referencias` es guía: no se copia, no se sube y no entra al juego.
- Cada recurso externo se registra en `ASSETS.md` con origen, autor, licencia, enlace, fecha y cambios.
- No usar piezas con `estado` distinto de `apta` en `recursos/makehuman.json`.
- El código de MPFB es GPL: se usa como herramienta, no se copia al juego.

## Reglas técnicas
- TypeScript estricto. Contenido en JSON validado con esquema: agregar un ítem no toca código.
- Textos en español rioplatense, en archivo aparte.
- Medir fluidez en equipos reales: abrir `/?medir`. Pruebas: `npm test`, `node pruebas/uso_ayuda.cjs [pc|celular|acostado]`, `node pruebas/uso_sin_conexion.cjs` y `node pruebas/uso.cjs [pc|celular|acostado|cara|cara-celular|cara-acostado|interfaz|interfaz-celular|interfaz-acostado|pelo|pelo-celular|pelo-acostado|encastre|encastre-celular|encastre-acostado|marcas|marcas-celular|marcas-acostado|accesorios|accesorios-celular|accesorios-acostado|tatuajes|tatuajes-celular|tatuajes-acostado|maquillaje|maquillaje-celular|maquillaje-acostado|escena|escena-celular|escena-acostado|medir]`.
- La numeración de vértices de la malla base (hm08, 19158 vértices) **no cambia nunca**: de ella dependen ropa, pelo y tatuajes.
- `npm run build` y `build:publico` excluyen `/marcas`; `build:privado` la incluye, sale en `dist-privado` y no se publica (se niega en Vercel o CI). Las marcas ficticias están en `contenido/marcas.json`. Carpeta y ficha: `docs/MARCAS.md`.
- Todo asset se regenera con `npm run assets` (Blender en consola). Lo hecho a mano queda como `.blend` fuente en `/blender`.
- Blender 5.3 y MPFB 2.0.18, versiones fijas. Ejecución automática de scripts desactivada.
