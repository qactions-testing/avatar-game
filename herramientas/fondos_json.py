"""Escribe contenido/fondos.json: nombre, cielo, luz sobre el personaje y luz con la que se calcula cada escena."""
import json, os
def F(id, nombre, cielo, de, color, sombra, sol, amb, suelo, niebla=None, sd=(-.5, -.6, .85)):
    e = {'de': list(sd), 'sol': sol, 'cielo': amb, 'suelo': suelo}
    if niebla: e['niebla'] = niebla
    return {'id': id, 'nombre': nombre, 'cielo': cielo, 'luz': {'de': list(de), 'color': color, 'sombra': sombra}, 'escena': e}
DIA, INT = ('#7a7460', '#b4c0cc', '#b5a68f'), ('#000000', '#efe9e4', '#d9cfc8')
L = [
 F('playa', 'Playa', ['#2f8fe6', '#bfe9fb', '#f6dfae'], (-.5, .75, .6), '#fffaf0', '#e4eaff', *DIA, ['#bfe9fb', 25, 75, .7]),
 F('alfombra', 'Alfombra roja', ['#120d26', '#4a2f63', '#1b1524'], (.3, .6, .8), '#fff1dc', '#d3c2e4', '#2a2420', '#b0a6c4', '#7a6e82'),
 F('pasarela', 'Pasarela', ['#17101f', '#2b1d38', '#17101f'], (0, .8, .6), '#fff6f2', '#dccbe6', '#000000', '#a89cb4', '#82748c'),
 F('probador', 'Probador', ['#fff3ef', '#fbe3e2', '#e9cfae'], (-.3, .8, .6), '#fffaf4', '#f3e2e2', *INT),
 F('dormitorio', 'Dormitorio 2000', ['#fff3f8', '#f7b7d2', '#f0d9c4'], (.5, .7, .6), '#fff8f8', '#f2dcf0', *INT),
 F('shopping', 'Shopping', ['#bfe6fa', '#fdf6ee', '#f1e6da'], (0, 1, .4), '#fffdf8', '#f0e4e4', *INT),
 F('disco', 'Disco', ['#170d26', '#2b1545', '#170d26'], (.4, .8, .5), '#ffd9f0', '#a9a0f0', '#000000', '#8a78b0', '#6a4f86'),
 F('pileta', 'Pileta', ['#2a93ea', '#c4ecfb', '#f0e4d4'], (-.5, .75, .6), '#fffbf0', '#dff0ff', *DIA, ['#c4ecfb', 25, 75, .6]),
 F('yate', 'Yate', ['#2a8be2', '#c9eefb', '#2f9fd0'], (-.5, .75, .6), '#fffcf2', '#dcecff', *DIA, ['#c9eefb', 25, 80, .7]),
 F('centro', 'Centro de noche', ['#0f1033', '#5a3a7e', '#373148'], (.5, .6, .7), '#ffeccf', '#b3a6e6', '#000000', '#8c84b4', '#6d5f8c', ['#4a3470', 18, 60, .6]),
 F('terraza', 'Terraza', ['#5a63b8', '#ffb38a', '#a87890'], (-.4, .5, .7), '#ffead0', '#d6bfdc', '#6a4a38', '#b8a4b8', '#a88880', ['#ffb99a', 22, 60, .65], (.3, .9, .45)),
 F('cafeteria', 'Cafetería', ['#fffaf3', '#fdf3e4', '#cfe4dc'], (.4, .8, .6), '#fffaee', '#f2e2da', *INT),
 F('pasillo', 'Pasillo con lockers', ['#ffffff', '#fdf3dc', '#e2e9ea'], (0, 1, .5), '#fffdf4', '#e6eaee', *INT),
 F('campus', 'Campus', ['#3a95e8', '#c4e8fa', '#86c65f'], (-.5, .75, .6), '#fffbf0', '#e2ecff', *DIA, ['#c4e8fa', 28, 75, .6]),
 F('oficina', 'Oficina', ['#ffffff', '#eef2f5', '#8f9fb5'], (0, .8, .6), '#ffffff', '#e2e8f0', *INT),
 F('gimnasio', 'Gimnasio', ['#ffffff', '#e6eef4', '#5a6270'], (.3, .9, .5), '#ffffff', '#dfe6f0', *INT),
 F('tenis', 'Cancha de tenis', ['#2f8fe6', '#c4e8fa', '#4f9a6a'], (-.5, .8, .6), '#fffcf0', '#e2ecff', *DIA, ['#c4e8fa', 28, 75, .6]),
 F('estudio', 'Estudio de fotos', ['#f4f2f0', '#e4e0dd', '#d9d4d0'], (-.6, .6, .7), '#ffffff', '#dcd9e2', *INT),
 F('videoclip', 'Set de videoclip', ['#120d2a', '#3a1f66', '#1a1230'], (.5, .7, .6), '#ffe0f4', '#9fb4ff', '#000000', '#9c8cc0', '#745a94'),
 F('camarin', 'Camarín', ['#fff3e8', '#f3d9d0', '#c99a78'], (0, .5, .9), '#fff4e0', '#ecd6d6', *INT),
 F('peluqueria', 'Peluquería', ['#ffffff', '#fbeaf0', '#e6dfe4'], (.2, .8, .6), '#fffcfc', '#f0dfe8', *INT),
 F('spa', 'Spa', ['#f7f3ea', '#e2ecdf', '#cdb594'], (-.3, .8, .5), '#fff9ea', '#dde8dc', *INT),
 F('aeropuerto', 'Aeropuerto', ['#ffffff', '#e6f0f6', '#cfd8de'], (0, .7, .7), '#ffffff', '#dfe8f2', *INT),
 F('europa', 'Calle europea', ['#4a9ee6', '#d6ecf5', '#cbb79f'], (-.5, .7, .6), '#fff6e4', '#e0e2f6', *DIA, ['#d6ecf5', 25, 70, .6]),
 F('otono', 'Bosque en otoño', ['#7fb8e0', '#ffe3ba', '#c98a4a'], (-.5, .6, .6), '#fff0d6', '#ecd6d0', '#80684a', '#b8aca4', '#a88a6c', ['#ffe3ba', 14, 45, .8]),
 F('nieve', 'Centro de esquí', ['#2f86dc', '#d4ecfa', '#f4f9ff'], (-.5, .7, .6), '#ffffff', '#d6e2fc', '#605c54', '#b4c4de', '#b0bcd4', ['#d4ecfa', 25, 80, .7]),
 F('flores', 'Campo de flores', ['#4aa4ee', '#e4f2fa', '#7fbf5a'], (-.5, .7, .6), '#fffaee', '#ecE4f6'.lower(), *DIA, ['#e4f2fa', 22, 65, .7]),
 F('parque', 'Parque de diversiones', ['#3f5fc4', '#ffc9b0', '#c9a890'], (.4, .7, .6), '#fff0da', '#dccbf0', '#5a4636', '#b8a8bc', '#a48c88', ['#ffc9b0', 28, 75, .55]),
 F('festival', 'Festival', ['#2a2470', '#e87fa8', '#6a5a4a'], (0, .7, .8), '#ffe6e0', '#b8a8f0', '#241c20', '#a494bc', '#80688a', ['#c96a9c', 25, 65, .5]),
 F('carpa', 'Carpa roja', ['#7a1622', '#c93a3f', '#d9a878'], (0, 1, .4), '#fff0dc', '#f0c4bc', '#000000', '#d9c0b4', '#c09684'),
 F('bowling', 'Bowling', ['#1a1540', '#3a2a78', '#2a2050'], (.3, .8, .6), '#ffe8f2', '#b0b4ff', '#000000', '#a49cc8', '#8474a4'),
 F('casamiento', 'Salón de casamiento', ['#fffdf8', '#f7efe4', '#e2d2bc'], (0, .9, .6), '#fffaf0', '#f0e2dc', *INT),
 F('hotel', 'Hotel tropical', ['#2f97e4', '#d4f0f4', '#e6cfa8'], (-.5, .7, .6), '#fffaea', '#dcf0ea', *DIA, ['#d4f0f4', 28, 75, .6]),
 F('desierto', 'Desierto con ruta', ['#3a86d0', '#ffdcae', '#dc9a62'], (-.6, .6, .5), '#fff0d4', '#ecd2dc', '#8a6c4a', '#aea4b0', '#b48c70', ['#ffdcae', 25, 80, .7]),
 F('burbujas', 'Burbujas y destellos', ['#8a6cf0', '#ffb8dc', '#8fdcf5'], (0, .8, .7), '#ffffff', '#ead6ff', '#000000', '#ffffff', '#ffe4f4')]
assert len(L) == 35 and len({x['id'] for x in L}) == 35
open(os.path.join(os.path.dirname(__file__), '../contenido/fondos.json'), 'w', encoding='utf8').write('[\n' + ',\n'.join(' ' + json.dumps(x, ensure_ascii=False) for x in L) + '\n]\n')
