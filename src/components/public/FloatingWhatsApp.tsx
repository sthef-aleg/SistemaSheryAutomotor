import React, { useState } from 'react';
import { MessageCircle, X, Send } from 'lucide-react';
import { getWhatsAppLink } from '../../utils/formatters';

interface WhatsAppNumber {
  numero: string;
  etiqueta: string;
}

interface FloatingWhatsAppProps {
  // Números que aceptan el mensaje ya escrito. Con más de uno, el visitante elige.
  numbers: WhatsAppNumber[];
}

export const FloatingWhatsApp: React.FC<FloatingWhatsAppProps> = ({ numbers }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [customText, setCustomText] = useState('');
  const [selected, setSelected] = useState(0);
  const target = numbers[Math.min(selected, numbers.length - 1)];

  const defaultOptions = [
    'Hola, me gustaría consultar por los vehículos en stock.',
    'Quiero solicitar una cotización de importación por encargo.',
    'Quisiera agendar una visita en la playa de autos.'
  ];

  const handleSend = (text: string) => {
    if (!target) return;
    const link = getWhatsAppLink(target.numero, text);
    window.open(link, '_blank', 'noopener,noreferrer');
    setIsOpen(false);
    setCustomText('');
  };

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end">
      {/* Popover Box */}
      {isOpen && (
        <div className="mb-3 w-80 sm:w-88 bg-[#FFFFFF] border border-slate-300 rounded-2xl shadow-2xl p-4 text-slate-900 animate-fadeIn">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-black">
                <MessageCircle size={18} />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">Shery Automotores</h4>
                <p className="text-[10px] text-emerald-600 font-medium flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Asesores en línea
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-600 hover:text-slate-900 p-1 rounded-md"
            >
              <X size={16} />
            </button>
          </div>

          {/* Número de destino */}
          {numbers.length > 1 ? (
            <div className="pt-3">
              <p className="text-[11px] text-slate-600 font-medium mb-1.5">Escribir al número:</p>
              <div className="flex flex-wrap gap-1.5">
                {numbers.map((n, i) => (
                  <button
                    key={n.numero}
                    type="button"
                    onClick={() => setSelected(i)}
                    className={`text-xs font-bold px-3 py-1.5 rounded-full border transition-colors ${
                      i === selected
                        ? 'bg-emerald-500 text-black border-emerald-500'
                        : 'bg-[#F4F6FA] text-slate-700 border-slate-300 hover:border-emerald-400'
                    }`}
                  >
                    {n.etiqueta}
                  </button>
                ))}
              </div>
            </div>
          ) : target ? (
            <p className="pt-3 text-[11px] text-slate-600">
              Te respondemos al WhatsApp <strong className="text-slate-900">{target.etiqueta}</strong>
            </p>
          ) : null}

          {/* Quick choices */}
          <div className="py-3 space-y-1.5">
            <p className="text-[11px] text-slate-600 font-medium mb-1">Preguntas frecuentes:</p>
            {defaultOptions.map((opt, i) => (
              <button
                key={i}
                onClick={() => handleSend(opt)}
                className="w-full text-left text-xs bg-[#E8EDF5] hover:bg-[#E2E8F0] text-slate-800 p-2.5 rounded-xl transition-colors border border-slate-200 hover:border-slate-300 block"
              >
                {opt}
              </button>
            ))}
          </div>

          {/* Custom message input */}
          <form
            onSubmit={e => {
              e.preventDefault();
              if (customText.trim()) handleSend(customText);
            }}
            className="flex items-center gap-1.5 pt-2 border-t border-slate-200"
          >
            <input
              type="text"
              placeholder="Escribe tu mensaje..."
              value={customText}
              onChange={e => setCustomText(e.target.value)}
              className="flex-1 bg-[#F4F6FA] text-xs py-2 px-3 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-400"
            />
            <button
              type="submit"
              className="bg-emerald-500 hover:bg-emerald-400 text-black p-2 rounded-lg transition-colors font-bold"
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      )}

      {/* Main Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Abrir chat de WhatsApp"
        className="w-14 h-14 rounded-full bg-gradient-to-tr from-emerald-600 via-emerald-500 to-green-500 hover:from-emerald-500 hover:to-green-400 text-white shadow-xl shadow-emerald-500/30 flex items-center justify-center transition-all transform hover:scale-110 active:scale-95 cursor-pointer relative"
      >
        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-amber-400 border-2 border-black rounded-full" />
        <MessageCircle size={28} />
      </button>
    </div>
  );
};
