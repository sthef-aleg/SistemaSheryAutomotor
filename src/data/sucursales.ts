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
    mapsUrl: maps('Barrio Ofelia, Zona Norte, Fernando de la Mora, Paraguay')
  },
  {
    nombre: 'Sucursal Ciudad del Este',
    direccion: 'Ciudad del Este (CDE)',
    ciudad: 'Alto Paraná, Paraguay',
    mapsUrl: maps('Ciudad del Este, Paraguay')
  }
];

// WhatsApp adicional (además del principal, que se configura en el sistema).
export const WHATSAPP_EXTRA = { numero: '595981385522', etiqueta: '0981 385 522' };
