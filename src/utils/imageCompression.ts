function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('No se pudo leer la imagen.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Error al abrir el archivo.'));
    reader.readAsDataURL(file);
  });
}

function renderWebP(
  img: HTMLImageElement,
  maxSide: number,
  startQuality: number,
  maxBytes: number
): string {
  const ratio = Math.min(1, maxSide / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * ratio));
  const height = Math.max(1, Math.round(img.height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Tu navegador no permite comprimir imágenes.');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  let quality = startQuality;
  let dataUrl = canvas.toDataURL('image/webp', quality);

  // Iteratively reduce quality to stay strictly under Firestore budget
  while (dataUrl.length > maxBytes && quality > 0.34) {
    quality -= 0.08;
    dataUrl = canvas.toDataURL('image/webp', quality);
  }

  // Fallback downscale if photo was extremely detailed
  if (dataUrl.length > maxBytes) {
    const smallerCanvas = document.createElement('canvas');
    smallerCanvas.width = Math.max(1, Math.round(width * 0.72));
    smallerCanvas.height = Math.max(1, Math.round(height * 0.72));
    const sCtx = smallerCanvas.getContext('2d');
    if (sCtx) {
      sCtx.drawImage(canvas, 0, 0, smallerCanvas.width, smallerCanvas.height);
      dataUrl = smallerCanvas.toDataURL('image/webp', 0.56);
    }
  }

  return dataUrl;
}

export interface CompressedIdeaImages {
  thumb: string; // max 420px, q0.72, <25KB
  full: string; // max 960px, q0.78, <85KB
  provider: 'firestore' | 'cloudinary';
}

const CLOUDINARY_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

async function uploadToCloudinary(file: File): Promise<string | null> {
  if (!CLOUDINARY_NAME || !CLOUDINARY_PRESET) return null;
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_PRESET);
  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_NAME}/image/upload`,
    { method: 'POST', body: formData }
  );
  if (!res.ok) return null;
  const json = (await res.json()) as { secure_url?: string };
  return json.secure_url || null;
}

export async function compressIdeaImages(file: File): Promise<CompressedIdeaImages> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecciona una imagen válida (JPG, PNG o WebP).');
  }

  // Optional Cloudinary unsigned upload if env vars are configured
  if (CLOUDINARY_NAME && CLOUDINARY_PRESET) {
    try {
      const uploadedUrl = await uploadToCloudinary(file);
      if (uploadedUrl) {
        return {
          thumb: uploadedUrl,
          full: uploadedUrl,
          provider: 'cloudinary',
        };
      }
    } catch {
      // Fallback transparently to local WebP compression in Firestore
    }
  }

  const img = await loadImageFromFile(file);
  // Target <25KB base64 chars (~34KB string len) for thumb and <85KB (~115KB string len) for full
  const thumb = renderWebP(img, 420, 0.72, 34000);
  const full = renderWebP(img, 960, 0.78, 118000);

  return { thumb, full, provider: 'firestore' };
}

export async function compressAvatar(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecciona una imagen válida.');
  }
  const img = await loadImageFromFile(file);
  // Max 256px, <20KB (~27KB base64 string)
  return renderWebP(img, 256, 0.72, 27000);
}
