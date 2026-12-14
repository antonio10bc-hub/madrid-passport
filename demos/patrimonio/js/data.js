// Las 15 ciudades del Grupo Ciudades Patrimonio de la Humanidad de España.
// wiki: artículo de Wikipedia (es) del hito icónico (foto + resumen, se traduce vía langlinks).
export const CITIES = [
  { id: 'alcala', name: 'Alcalá de Henares', region: 'Comunidad de Madrid', ll: [40.4818, -3.3643], year: 1998,
    bien: 'Universidad y recinto histórico de Alcalá de Henares', wiki: 'Colegio Mayor de San Ildefonso',
    hitos: ['Colegio Mayor de San Ildefonso', 'Calle Mayor', 'Catedral Magistral', 'Casa natal de Cervantes'] },
  { id: 'avila', name: 'Ávila', region: 'Castilla y León', ll: [40.6566, -4.7003], year: 1985,
    bien: 'Ciudad vieja de Ávila con sus iglesias extramuros', wiki: 'Muralla de Ávila',
    hitos: ['Muralla', 'Catedral del Salvador', 'Basílica de San Vicente', 'Los Cuatro Postes'] },
  { id: 'baeza', name: 'Baeza', region: 'Andalucía', ll: [37.9937, -3.4706], year: 2003,
    bien: 'Conjuntos monumentales renacentistas de Úbeda y Baeza', wiki: 'Catedral de Baeza',
    hitos: ['Catedral de la Natividad', 'Plaza del Pópulo', 'Palacio de Jabalquinto', 'Antigua Universidad'] },
  { id: 'caceres', name: 'Cáceres', region: 'Extremadura', ll: [39.4745, -6.3705], year: 1986,
    bien: 'Ciudad vieja de Cáceres', wiki: 'Ciudad monumental de Cáceres',
    hitos: ['Plaza Mayor y Arco de la Estrella', 'Concatedral de Santa María', 'Palacio de los Golfines', 'Torre de Bujaco'] },
  { id: 'cordoba', name: 'Córdoba', region: 'Andalucía', ll: [37.8789, -4.7794], year: 1984,
    bien: 'Centro histórico de Córdoba', wiki: 'Mezquita-catedral de Córdoba',
    hitos: ['Mezquita-Catedral', 'Puente Romano', 'Alcázar de los Reyes Cristianos', 'Judería'] },
  { id: 'cuenca', name: 'Cuenca', region: 'Castilla-La Mancha', ll: [40.0782, -2.1286], year: 1996,
    bien: 'Ciudad histórica amurallada de Cuenca', wiki: 'Casas Colgadas',
    hitos: ['Casas Colgadas', 'Catedral de Santa María y San Julián', 'Puente de San Pablo', 'Barrio del Castillo'] },
  { id: 'ibiza', name: 'Ibiza', region: 'Illes Balears', ll: [38.9067, 1.4362], year: 1999,
    bien: 'Ibiza, biodiversidad y cultura', wiki: 'Dalt Vila',
    hitos: ['Dalt Vila', 'Catedral de Ibiza', 'Necrópolis del Puig des Molins', 'Praderas de posidonia'] },
  { id: 'merida', name: 'Mérida', region: 'Extremadura', ll: [38.9159, -6.3385], year: 1993,
    bien: 'Conjunto arqueológico de Mérida', wiki: 'Teatro romano de Mérida',
    hitos: ['Teatro romano', 'Anfiteatro', 'Templo de Diana', 'Puente romano'] },
  { id: 'salamanca', name: 'Salamanca', region: 'Castilla y León', ll: [40.9650, -5.6640], year: 1988,
    bien: 'Ciudad vieja de Salamanca', wiki: 'Plaza Mayor de Salamanca',
    hitos: ['Plaza Mayor', 'Fachada de la Universidad', 'Catedrales Vieja y Nueva', 'Casa de las Conchas'] },
  { id: 'laguna', name: 'San Cristóbal de La Laguna', region: 'Canarias', ll: [28.4874, -16.3159], year: 1999,
    bien: 'San Cristóbal de La Laguna', wiki: 'Catedral de San Cristóbal de La Laguna',
    hitos: ['Catedral de los Remedios', 'Plaza del Adelantado', 'Iglesia de la Concepción', 'Casa Lercaro'] },
  { id: 'santiago', name: 'Santiago de Compostela', region: 'Galicia', ll: [42.8806, -8.5446], year: 1985,
    bien: 'Ciudad vieja de Santiago de Compostela', wiki: 'Catedral de Santiago de Compostela',
    hitos: ['Catedral', 'Plaza del Obradoiro', 'Hostal de los Reyes Católicos', 'Mercado de Abastos'] },
  { id: 'segovia', name: 'Segovia', region: 'Castilla y León', ll: [40.9481, -4.1184], year: 1985,
    bien: 'Ciudad vieja de Segovia y su acueducto', wiki: 'Acueducto de Segovia',
    hitos: ['Acueducto', 'Alcázar', 'Catedral', 'Judería'] },
  { id: 'tarragona', name: 'Tarragona', region: 'Cataluña', ll: [41.1145, 1.2592], year: 2000,
    bien: 'Conjunto arqueológico de Tarraco', wiki: 'Anfiteatro de Tarragona',
    hitos: ['Anfiteatro', 'Circo romano', 'Muralla romana', 'Catedral'] },
  { id: 'toledo', name: 'Toledo', region: 'Castilla-La Mancha', ll: [39.8570, -4.0233], year: 1986,
    bien: 'Ciudad histórica de Toledo', wiki: 'Catedral de Santa María de Toledo',
    hitos: ['Catedral Primada', 'Alcázar', 'Sinagoga de Santa María la Blanca', 'Puente de San Martín'] },
  { id: 'ubeda', name: 'Úbeda', region: 'Andalucía', ll: [38.0089, -3.3696], year: 2003,
    bien: 'Conjuntos monumentales renacentistas de Úbeda y Baeza', wiki: 'Sacra Capilla del Salvador',
    hitos: ['Sacra Capilla de El Salvador', 'Plaza Vázquez de Molina', 'Palacio de las Cadenas', 'Hospital de Santiago'] },
];

export const BY_ID = Object.fromEntries(CITIES.map(c => [c.id, c]));

// Parejas de ciudades cercanas (escapada combinada).
export const PAIRS = [['ubeda', 'baeza'], ['caceres', 'merida'], ['avila', 'segovia'], ['salamanca', 'avila'],
  ['toledo', 'cuenca'], ['alcala', 'toledo'], ['alcala', 'segovia'], ['cordoba', 'baeza']];

export const GPS_RADIUS_KM = 8;
