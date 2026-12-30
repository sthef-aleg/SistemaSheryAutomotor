export function formatGs(amount: number | string | undefined | null): string {
  if (amount === undefined || amount === null || isNaN(Number(amount))) {
    return 'Gs. 0';
  }
  const numeric = Math.round(Number(amount));
  return 'Gs. ' + numeric.toLocaleString('es-PY');
}

export function formatKm(km: number | string | undefined | null): string {
  // 0 o vacío = kilometraje sin cargar: nunca mostrar "0 km" en autos usados.
  if (km === undefined || km === null || km === '' || isNaN(Number(km)) || Number(km) <= 0) {
    return 'Km a consultar';
  }
  return Number(km).toLocaleString('es-PY') + ' km';
}

export function formatDate(dateString?: string): string {
  if (!dateString) return '-';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString('es-PY', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  } catch {
    return dateString;
  }
}

/** Fecha de llegada AAAA-MM-DD → "15/02/2027", sin correrse un día por la zona horaria. */
export function formatArrivalDate(value?: string): string {
  const m = (value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : value || '';
}

export function formatDateTime(dateString?: string): string {
  if (!dateString) return '-';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleString('es-PY', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return dateString;
  }
}

/** El WhatsApp puede ser un número o un enlace (wa.me/message/... de WhatsApp Business). */
export function isWhatsAppUrl(value: string): boolean {
  return /^https?:\/\//i.test((value || '').trim());
}

/** Texto a mostrar: el número, o "WhatsApp" si es un enlace. */
export function whatsappLabel(value: string): string {
  return isWhatsAppUrl(value) ? 'WhatsApp' : value;
}

export function getWhatsAppLink(phone: string, text: string): string {
  // Los enlaces de WhatsApp Business no aceptan texto precargado: se usan tal cual.
  if (isWhatsAppUrl(phone)) return phone.trim();
  const cleanPhone = phone.replace(/\D/g, '');
  // Default to Paraguay country code +595 if not prefixed
  const fullPhone = cleanPhone.startsWith('595')
    ? cleanPhone
    : cleanPhone.startsWith('0')
    ? '595' + cleanPhone.substring(1)
    : '595' + cleanPhone;
  return `https://wa.me/${fullPhone}?text=${encodeURIComponent(text)}`;
}
