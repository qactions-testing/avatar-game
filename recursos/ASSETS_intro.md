# Recursos

Relevamiento de la Fase 1 (21/12/2026). **Salvo lo listado en "En uso", son candidatos sin adaptar.** Este archivo se genera con `python3 herramientas/generar_assets_md.py`; los datos están en `/recursos`.

## En uso (Fases 3, 8, 9 y 11)

Incorporados el 22/12/2026. Salida en `public/f3`; se regeneran con `npm run assets`. Las piezas CC BY se acreditan también dentro del juego.

| Recurso | Autor | Licencia | Cambios |
|---|---|---|---|
| Cuerpo hm08, deformaciones, piel, ojos, cejas y pestañas | [MakeHuman](https://static.makehumancommunity.org/about/license.html) | CC0 | Rasgos, pose, controles propios; piel en gris y sin detalle anatómico |
| `crude_t-shirt_female` (remera) | Joel Palmius | CC0 | Lisa, color por código, calce recalculado |
| `female_tight_jeans` (jean) | punkduck | CC BY | Textura en gris, color por código, calce recalculado; sin costura decorativa de los bolsillos traseros ni letras en el botón |
| `black_cocktail_dress` (vestido) | punkduck | CC BY | Liso, color por código, calce recalculado |
| `french_lingerie_bra` (corpiño) | punkduck | CC BY | Textura en gris, realce propio; también es la base del corpiño con relleno |
| [`sport_bra`](http://www.makehumancommunity.org/node/1225) (corpiño deportivo) | punkduck | CC BY | Dibujo original reemplazado por color liso; telas por código, forma propia |
| [`bandeau_bikini_bra`](http://www.makehumancommunity.org/node/460) (strapless) | punkduck | CC BY | Ídem |
| [`bikini02_bra`](http://www.makehumancommunity.org/node/513) (triángulo) | punkduck | CC BY | Ídem |
| [`female_top_01`](http://www.makehumancommunity.org/node/339) (reductor) | wolgade | CC0 | Ídem |
| [`french_lingerie_mini_briefs`](http://www.makehumancommunity.org/node/471) (bombacha) | punkduck | CC BY | Dibujo original reemplazado por color liso; telas por código |
| [`sport_briefs`](http://www.makehumancommunity.org/node/749) (slip) | punkduck | CC BY | Ídem; nombre del autor quitado de la pretina |
| [`crude_bootyshorts`](http://www.makehumancommunity.org/node/1718) (bóxer) | Elvaerwyn | CC BY | Dibujo original reemplazado por color liso; telas por código |
| `shapewear` (faja) | punkduck | CC BY | Textura en gris, efecto modelador propio |
| `comfortable_sneakers` (zapatillas) | punkduck | CC BY | Textura en gris, suela y tela por separado |
| [`spaghetti_strap_tank_top`](http://www.makehumancommunity.org/node/459) (musculosa) | punkduck | CC BY | Textura en gris, telas y estampados por código, calce recalculado |
| [`male_shirt_untucked_bd1`](http://www.makehumancommunity.org/node/1800) (camisa) | Elvaerwyn | CC BY | Ídem; mangas que se arremangan |
| [`knitted_sweater_01`](http://www.makehumancommunity.org/node/660) (sweater) | Mindfront | CC BY | Ídem; mangas que se arremangan |
| [`winter_coat`](http://www.makehumancommunity.org/node/443) (tapado) | punkduck | CC BY | Ídem; cinto ceñido con cualquier calce |
| [`retro_polka_dot_skirt`](http://www.makehumancommunity.org/node/780) (pollera) | punkduck | CC BY | Lunares quitados; ídem |
| [`punkduck_male_classic_jeans`](http://www.makehumancommunity.org/node/1655) (jean recto) | punkduck | CC BY | Parche con dibujo y costura en V de los bolsillos quitados; botones lisos; telas por código, calce recalculado |
| [`namuhekam_male_polo_shirt`](http://www.makehumancommunity.org/node/2909) (chomba) | namuhekam | CC0 | Textura rehecha, dobladillo emparejado, telas por código, calce recalculado |
| [`elvs_hooded_sweat_jacket1`](http://www.makehumancommunity.org/node/1450) (buzo con capucha) | Elvaerwyn | CC BY | Textura rehecha, de 19.574 a 8.000 triángulos, telas por código, calce recalculado |
| Logos de las 25 marcas ficticias | Propios | — | Generados con `herramientas/logos.py`. Letras de tipografías con licencia OFL, convertidas a trazos |
| Pelo y tatuaje de flor | Propios | — | Generados por código |

## MakeHuman: resumen

464 piezas de ropa, calzado, pelo y accesorios descargadas y medidas (34 paquetes). Los juicios de estilo salen de las miniaturas; en 3D se probaron 18 en dos cuerpos (`docs/fase1/`).

{{RESUMEN}}
- **Licencia en duda:** el archivo contradice al catálogo oficial o no trae licencia. La mayoría dice "AGPL3" adentro y CC0 o CC BY en el catálogo. MakeHuman explica que [hasta 2020 sus recursos salían con AGPL por defecto](https://static.makehumancommunity.org/oldsite/faq/what_changed_regarding_the_license_in_2020.html), así que probablemente sea un texto viejo. No se pudo confirmar: las fichas originales dan error o no muestran licencia. **No se usan** hasta confirmarlo.
- **Posible marca:** ver `MARCAS_SUGERIDAS.md`.
- **Descartadas:** disfraces, armas, piezas históricas y fuera de tema.
- **Además:** el paquete básico (CC0) trae cuerpo, pieles, ojos, dientes, cejas y pestañas. Hay 110 pieles y materiales extra sin revisar uno por uno.

## Qué cubre y qué no

| Necesidad | Qué hay | Decisión |
|---|---|---|
| Cuerpo, esqueleto, deformaciones | MakeHuman completo, CC0 | **Reutilizar.** Reesculpir la cara para el estilo |
| Vestidos, polleras, interior, mallas | Buena variedad y calce | **Reutilizar** como moldes |
| Remeras, tops, jeans, pantalones | Correcto; pocas prendas de corte masculino | **Reutilizar** y completar |
| Abrigos, camperas, blazers, buzos, deportiva | Casi nada | **Crear** unos 20 moldes |
| Chatitas, botas, zapatos de cordón | Suficiente | **Reutilizar** |
| Tacos, plataformas, mocasines, zuecos, zapatillas por década | Casi nada | **Crear** unos 20 moldes |
| Joyas, aros, relojes, cinturones, piercings | MakeHuman: cero | **Crear**; son formas simples. Sketchfab ayuda en pocas |
| Pelo | 36 aptos, casi todos lacios u ondulados | **Crear el motor.** Las mallas sirven de guía de volumen: no se editan por sectores |
| Afro, rizado, trenzas, locs | Muy pobre y con licencias en duda | **Crear desde cero**, con prioridad |
| Telas | Poly Haven: 43 de tela y cuero; ambientCG: 107 de tela y 50 de cuero | **Reutilizar.** Faltan encaje, tul, lentejuelas y terciopelo fino |
| Estampados | Poco útil | **Crear** por código: escala y color editables |
| Tatuajes | Openclipart y Wikimedia, sin revisar pieza por pieza | Relevar en la Fase 13, archivo por archivo |
| Fondos | Poly Haven: 522 modelos y 1005 entornos de luz, realistas | **Crear** ilustrados; usar solo piezas sueltas |

## Fuentes y condiciones verificadas

| Fuente | Condición | Resultado |
|---|---|---|
| [MakeHuman](https://static.makehumancommunity.org/about/license.html) | Base CC0; paquetes CC0 o CC BY | Fuente principal |
| [Poly Haven](https://polyhaven.com/license) | CC0 | Telas y luces |
| [ambientCG](https://docs.ambientcg.com/license/) | CC0 | Telas, cuero, metal |
| [Quaternius](https://quaternius.com/faq.html) | CC0 o licencia QAL, según el paquete | Verificar por paquete |
| [The Base Mesh](https://www.thebasemesh.com/faq) | CC0 | Mallas de partida |
| [Meshy gratis](https://help.meshy.ai/en/articles/9992001-can-i-use-my-generated-assets-for-commercial-projects) | CC BY 4.0 | Último recurso |
| [Openclipart](https://openclipart.org/share) | CC0 | Tatuajes y estampados |
| Sketchfab | Por modelo; pide cuenta para descargar | Bajo rendimiento: mucho ruido y marcas |
| Kenney | La página rechazó la consulta automática | Sin verificar |
| BlenderKit, Blend Swap, Free3D | No relevadas | Solo si queda un faltante puntual |

## Candidatos de Sketchfab

Elegidos por miniatura, sin descargar. Antes de usar cada uno hay que confirmar en la ficha la licencia y que el autor sea quien lo creó.

{{SKETCHFAB}}
## Detalle de piezas aptas de MakeHuman
{{DETALLE}}
