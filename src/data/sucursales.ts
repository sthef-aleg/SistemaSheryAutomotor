// Sucursales y teléfonos que muestra la web pública. Para cambiar una dirección o
// el enlace de Google Maps, editar aquí (mapsUrl puede ser un enlace "Compartir" de Maps).

export interface Sucursal {
  nombre: string;
  direccion: string;
  ciudad: string;
  mapsUrl: string;
}

const maps = (lugar: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lugar)}`;

export const SUCURSALES: Sucursal[] = [
  {
    nombre: 'Casa Central · Playa de Autos',
    direccion: 'Zona Norte, Barrio Ofelia',
    ciudad: 'Fernando de la Mora, Paraguay',
    mapsUrl: 'https://maps.app.goo.gl/UfHvoWvWPVjAHsb49'
  },
  {
    nombre: 'Sucursal Ciudad del Este',
    direccion: 'Ciudad del Este (CDE)',
    ciudad: 'Alto Paraná, Paraguay',
    mapsUrl: maps('Ciudad del Este, Paraguay')
  }
];

// Números de WhatsApp que reciben los mensajes ya escritos de la web.
// Para agregar otro, sumar una línea: el visitante podrá elegir a cuál escribir.
export const WHATSAPP_NUMEROS = [
  { numero: '595981385522', etiqueta: '0981 385 522' },
  { numero: '595981376919', etiqueta: '0981 376 919' }
];

// Número usado cuando el WhatsApp principal del sistema es un enlace de Business.
export const WHATSAPP_EXTRA = WHATSAPP_NUMEROS[0];
