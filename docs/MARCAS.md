# Material de marcas

Hay dos caminos. Ninguno sube nada a Internet.

## 1. Desde el juego

Ropa → **Cargar material propio**. Se guarda en ese navegador. «Exportar todo» arma un ZIP para pasarlo a otro equipo. Funciona también en la versión publicada.

## 2. Desde la carpeta `/marcas`

```
marcas/
  Nombre de la marca/
    logo.svg              logo o textura suelta
    logo.json             su ficha (opcional)
    Modelo tal/           un modelo 3D con todos sus archivos
      modelo.glb
      ficha.json
```

Ficha (todo es opcional):

```json
{
  "nombre": "Modelo tal",
  "anio": 1996,
  "categoria": "arriba",
  "origen": "enlace o autor",
  "licencia": "permiso"
}
```

- `categoria`: `logo`, `textura`, `arriba`, `abajo`, `vestidos`, `abrigo`, `calzado`.
- `licencia`: `propia`, `permiso`, `cc0`, `ccby`, `otraLibre`, `personal`, `noComercial`.
- `sinFondo`: `true` saca el fondo blanco de un logo.

## Medidas y formatos

- Logo: SVG, o PNG transparente de 512 px o más. También JPG y WebP.
- Textura: cuadrada, de 512 a 1024 px, que pegue borde con borde.
- Modelo: GLB (recomendado), glTF, OBJ o ZIP, hasta 60 MB. Una prenda por archivo. FBX, Blend y STL hay que exportarlos antes a GLB.

## Las dos versiones

| Comando | Incluye `/marcas` | Salida |
|---|---|---|
| `npm run build` o `npm run build:publico` | No | `dist` |
| `npm run build:privado` | Sí | `dist-privado` |

La privada se abre con `npm run preview:privado` y no se arma en Vercel ni en CI. `/marcas` está fuera de Git, y `npm test` comprueba que nada de esa carpeta llegue a la pública.
