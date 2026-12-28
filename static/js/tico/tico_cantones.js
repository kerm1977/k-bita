// datos oficiales de costa rica — 7 provincias y sus cantones
const PROVINCIAS_CR = {
  'San José': ['San José', 'Escazú', 'Desamparados', 'Puriscal', 'Tarrazú', 'Aserrí', 'Mora', 'Goicoechea', 'Santa Ana', 'Alajuelita', 'Vázquez de Coronado', 'Acosta', 'Tibás', 'Moravia', 'Montes de Oca', 'Turrubares', 'Dota', 'Curridabat', 'Pérez Zeledón', 'León Cortés'],
  'Alajuela': ['Alajuela', 'San Ramón', 'Grecia', 'San Mateo', 'Atenas', 'Naranjo', 'Palmares', 'Poás', 'Orotina', 'San Carlos', 'Zarcero', 'Sarchí', 'Upala', 'Los Chiles', 'Guatuso', 'Río Cuarto'],
  'Cartago': ['Cartago', 'Paraíso', 'La Unión', 'Jiménez', 'Turrialba', 'Alvarado', 'Oreamuno', 'El Guarco'],
  'Heredia': ['Heredia', 'Barva', 'Santo Domingo', 'Santa Bárbara', 'San Rafael', 'San Isidro', 'Belén', 'Flores', 'San Pablo', 'Sarapiquí'],
  'Guanacaste': ['Liberia', 'Nicoya', 'Santa Cruz', 'Bagaces', 'Carrillo', 'Cañas', 'Abangares', 'Tilarán', 'Nandayure', 'La Cruz', 'Hojancha'],
  'Puntarenas': ['Puntarenas', 'Esparza', 'Buenos Aires', 'Montes de Oro', 'Osa', 'Quepos', 'Golfito', 'Coto Brus', 'Parrita', 'Corredores', 'Garabito', 'Monteverde'],
  'Limón': ['Limón', 'Pococí', 'Siquirres', 'Talamanca', 'Matina', 'Guácimo'],
};

// mapeo de zonas de las propiedades a cantones — para el filtrado real
const ZONA_A_CANTON = {
  'Monteverde & Bosque Nuboso': { provincia: 'Puntarenas', canton: 'Monteverde' },
  'San Gerardo de Dota & Cerro de la Muerte': { provincia: 'San José', canton: 'Dota' },
  'La Fortuna & Volcán Arenal': { provincia: 'Alajuela', canton: 'San Carlos' },
  'Puerto Viejo & Caribe Sur': { provincia: 'Limón', canton: 'Talamanca' },
  'Tamarindo & Golfo de Papagayo': { provincia: 'Guanacaste', canton: 'Santa Cruz' },
  'Manuel Antonio & Quepos': { provincia: 'Puntarenas', canton: 'Quepos' },
};

// centro aproximado de cada provincia — para el vuelo del mapa
const COORDS_PROVINCIA = {
  'San José': [9.93, -84.08],
  'Alajuela': [10.39, -84.44],
  'Cartago': [9.86, -83.92],
  'Heredia': [10.47, -84.12],
  'Guanacaste': [10.45, -85.35],
  'Puntarenas': [9.62, -84.55],
  'Limón': [9.99, -83.03],
};
