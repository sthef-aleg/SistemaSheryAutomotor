import React from 'react';
import { Heart, MessageCircle, ArrowRight } from 'lucide-react';
import { Vehicle } from '../../types';
import { formatGs, formatKm, getWhatsAppLink, formatArrivalDate } from '../../utils/formatters';

interface VehicleCardProps {
  vehicle: Vehicle;
  onSelect: (vehicle: Vehicle) => void;
  whatsappNumber: string;
}

export const VehicleCard: React.FC<VehicleCardProps> = ({
  vehicle,
  onSelect,
  whatsappNumber
}) => {
  const [isFavorite, setIsFavorite] = React.useState(false);
  const primaryImage = vehicle.images && vehicle.images.length > 0
    ? vehicle.images[0]
    : 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1000&q=80';

  const isAvailable = vehicle.status === 'disponible';
  const isReserved = vehicle.status === 'reservado';
  const isSold = vehicle.status === 'vendido';
  const isOnTheWay = vehicle.status === 'en_camino';

  const waMessage = isSold
    ? `Hola Shery Automotores, vi que vendieron el ${vehicle.make} ${vehicle.model} ${vehicle.year}. ¿Pueden conseguirme uno similar?`
    : isOnTheWay
    ? `Hola Shery Automotores, me interesa el ${vehicle.make} ${vehicle.model} ${vehicle.year} que está en camino (${formatGs(vehicle.priceGs)}). ${vehicle.arrivalDate ? `Veo que llega aprox. el ${formatArrivalDate(vehicle.arrivalDate)}. ¿Cómo puedo reservarlo?` : '¿Cuándo llega y cómo puedo reservarlo?'}`
    : `Hola Shery Automotores, me interesa consultar por el vehículo disponible: ${vehicle.make} ${vehicle.model} ${vehicle.year} (${formatGs(vehicle.priceGs)}). ¿Sigue disponible para ver en la playa de autos?`;

  return (
    <div className="bg-[#FFFFFF] hover:bg-[#FFFFFF] border border-slate-200 hover:border-slate-300 rounded-2xl p-2 sm:p-3.5 transition-all duration-300 flex flex-col justify-between group shadow-lg hover:shadow-2xl hover:shadow-slate-300/60">
      <div>
        {/* Top Image Container */}
        <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-slate-100 mb-2 sm:mb-3.5">
          <img
            src={primaryImage}
            alt={`${vehicle.make} ${vehicle.model} ${vehicle.year} importado en venta - Shery Automotores Paraguay`}
            className={`w-full h-full object-cover object-center transform transition-transform duration-500 group-hover:scale-105 ${isSold ? 'grayscale-[60%] opacity-80' : ''}`}
            loading="lazy"
          />

          {isSold && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span className="-rotate-12 border-red-500 bg-red-600/85 text-white font-black text-sm sm:text-2xl tracking-[0.15em] sm:tracking-[0.2em] px-2.5 sm:px-5 py-0.5 sm:py-1 border-2 sm:border-4 rounded-lg shadow-2xl">
                VENDIDO
              </span>
            </div>
          )}

          {/* Gradient scrim for badge readability */}
          <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/60 to-transparent pointer-events-none" />

          {/* Status Badge */}
          <div className="absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 z-10">
            {isAvailable && (
              <span className="inline-flex items-center gap-1.5 bg-emerald-500/90 backdrop-blur-sm text-black font-extrabold text-[10px] sm:text-[11px] px-2 sm:px-2.5 py-0.5 rounded-full shadow-md">
                <span>✓</span> Disponible
              </span>
            )}
            {isOnTheWay && (
              <span className="inline-flex items-center gap-1.5 bg-sky-500/90 backdrop-blur-sm text-white font-extrabold text-[10px] sm:text-[11px] px-2 sm:px-2.5 py-0.5 rounded-full shadow-md">
                En camino
              </span>
            )}
            {isReserved && (
              <span className="inline-flex items-center gap-1.5 bg-amber-500/90 backdrop-blur-sm text-black font-extrabold text-[10px] sm:text-[11px] px-2 sm:px-2.5 py-0.5 rounded-full shadow-md">
                Reservado
              </span>
            )}
            {isSold && (
              <span className="inline-flex items-center gap-1.5 bg-red-600/90 backdrop-blur-sm text-white font-extrabold text-[10px] sm:text-[11px] px-2 sm:px-2.5 py-0.5 rounded-full shadow-md">
                Vendido
              </span>
            )}
            {!isAvailable && !isReserved && !isSold && !isOnTheWay && (
              <span className="inline-flex items-center gap-1.5 bg-neutral-700/90 text-white font-medium text-[10px] sm:text-[11px] px-2 sm:px-2.5 py-0.5 rounded-full shadow-md">
                {vehicle.status}
              </span>
            )}
          </div>

          {/* Favorite Heart Button */}
          <button
            onClick={e => {
              e.stopPropagation();
              setIsFavorite(!isFavorite);
            }}
            aria-label="Agregar a favoritos"
            className="absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 z-10 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/50 hover:bg-black/80 backdrop-blur-sm flex items-center justify-center text-white transition-colors"
          >
            <Heart
              size={16}
              className={isFavorite ? 'fill-red-500 text-red-500' : 'text-neutral-300 hover:text-white'}
            />
          </button>
        </div>

        {/* Title: Make & Model */}
        <div className="mb-1.5">
          <h3 className="font-extrabold text-sm sm:text-lg text-slate-900 group-hover:text-amber-600 transition-colors leading-snug">
            {vehicle.make} {vehicle.model}
          </h3>
          {vehicle.version && (
            <p className="text-[10px] sm:text-[11px] text-slate-600 font-medium truncate">
              {vehicle.version}
            </p>
          )}
        </div>

        {/* Specs Metadata: Clean unboxed text with dots (§1.A Zero-Pill) */}
        <div className="flex items-center gap-x-1.5 sm:gap-x-2 gap-y-0.5 text-[10px] sm:text-xs text-slate-600 mb-2 sm:mb-3.5 flex-wrap">
          <span>{vehicle.year}</span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span>{formatKm(vehicle.km)}</span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span>{vehicle.transmission}</span>
        </div>
        {isOnTheWay && vehicle.arrivalDate && (
          <p className="text-[10px] sm:text-xs font-bold text-sky-700 bg-sky-50 border border-sky-200 rounded-lg px-2 py-1 mb-2 sm:mb-3 inline-block">
            Llega aprox. {formatArrivalDate(vehicle.arrivalDate)}
          </p>
        )}
      </div>

      {/* Price & Action Row */}
      <div className="pt-2 sm:pt-3 border-t border-slate-200 flex flex-col gap-2">
        <div>
          <span className="text-[10px] text-slate-500 uppercase font-semibold block leading-none mb-0.5">
            {isSold ? 'Estado' : 'Precio'}
          </span>
          {isSold ? (
            <p className="font-extrabold text-sm sm:text-lg text-red-600 tracking-tight leading-none">
              Vendido
            </p>
          ) : (
            <p className="font-extrabold text-sm sm:text-lg text-sky-600 font-mono tracking-tight leading-none whitespace-nowrap">
              {formatGs(vehicle.priceGs)}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5 min-w-0">
          <a
            href={getWhatsAppLink(whatsappNumber, waMessage)}
            target="_blank"
            rel="noopener noreferrer"
            title={isSold ? 'Pedir uno similar por WhatsApp' : 'Consultar por WhatsApp'}
            className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 rounded-full bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 border border-emerald-500/30 flex items-center justify-center transition-colors"
          >
            <MessageCircle size={15} />
          </a>

          <button
            onClick={() => onSelect(vehicle)}
            className="flex-1 min-w-0 justify-center inline-flex items-center gap-1.5 border border-slate-300 hover:border-slate-300 bg-slate-100 hover:bg-slate-100 text-slate-800 hover:text-slate-900 text-[11px] sm:text-xs font-semibold px-2.5 sm:px-3 py-1.5 rounded-full transition-all whitespace-nowrap"
          >
            <span>Ver detalle</span>
            <ArrowRight size={13} className="hidden sm:block shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
};
