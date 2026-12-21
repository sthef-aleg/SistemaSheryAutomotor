import { getAppStorage, firebaseConfig } from '../firebase';

// Lado mayor de la foto ya achicada: suficiente para la web y liviana para datos móviles.
const MAX_SIDE = 1920;
const QUALITY = 0.82;

async function compressImage(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error(`No se pudo leer "${file.name}". Usá una foto JPG o PNG.`);
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('El navegador no permite procesar la foto.');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error('No se pudo comprimir la foto.'))), 'image/jpeg', QUALITY)
  );
}

// Sube una foto del vehículo y devuelve su URL pública. Lanza error si falla.
export async function uploadVehiclePhoto(vehicleId: string, file: File): Promise<string> {
  if (!firebaseConfig.storageBucket) {
    throw new Error('Firebase Storage no está configurado en este proyecto.');
  }
  if (!file.type.startsWith('image/')) {
    throw new Error(`"${file.name}" no es una imagen.`);
  }
  const blob = await compressImage(file);
  const { ref, uploadBytes, getDownloadURL } = await import('firebase/storage');
  const storage = await getAppStorage();
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const fileRef = ref(storage, `vehiculos/${vehicleId}/${name}`);
  try {
    await uploadBytes(fileRef, blob, { contentType: 'image/jpeg', cacheControl: 'public, max-age=31536000' });
    return await getDownloadURL(fileRef);
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === 'storage/unauthorized') throw new Error('No tenés permiso para subir fotos (revisá las reglas de Storage).');
    if (code === 'storage/retry-limit-exceeded') throw new Error('Sin conexión: no se pudo subir la foto.');
    throw err;
  }
}
