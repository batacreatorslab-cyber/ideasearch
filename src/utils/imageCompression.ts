const ONE_MB = 1_000_000;
const FIRESTORE_THUMB_MAX_LEN = 44000; // firestore.rules limit: 45000
const FIRESTORE_FULL_MAX_LEN = 198000; // firestore.rules limit: 200000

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

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Error al leer la imagen original.'));
    reader.readAsDataURL(file);
  });
}

function computeTargetDimensions(
  srcW: number,
  srcH: number,
  maxSide: number,
  minLongSide = 0
): { width: number; height: number } {
  const longSide = Math.max(srcW, srcH);
  if (longSide <= maxSide) {
    return { width: srcW, height: srcH };
  }
  const targetLong = minLongSide > 0 && srcW >= minLongSide || srcH >= minLongSide
    ? Math.max(minLongSide, maxSide)
    : maxSide;
  const ratio = Math.min(1, targetLong / longSide);
  return {
    width: Math.max(1, Math.round(srcW * ratio)),
    height: Math.max(1, Math.round(srcH * ratio)),
  };
}

function encodeCanvas(
  img: HTMLImageElement,
  width: number,
  height: number,
  mime: 'image/webp' | 'image/jpeg',
  quality: number
): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Tu navegador no permite procesar imágenes.');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  // No filters applied — original colors preserved
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL(mime, quality);
}

function encodeToFit(
  img: HTMLImageElement,
  maxSide: number,
  startQuality: number,
  maxBytes: number,
  minLongSide = 0
): string {
  const preferredMime: 'image/webp' | 'image/jpeg' = 'image/webp';
  const { width, height } = computeTargetDimensions(img.width, img.height, maxSide, minLongSide);

  let dataUrl = encodeCanvas(img, width, height, preferredMime, startQuality);
  if (dataUrl.length <= maxBytes) return dataUrl;

  // Fallback check with JPEG q0.85 if smaller than WebP
  const jpegUrl = encodeCanvas(img, width, height, 'image/jpeg', startQuality);
  if (jpegUrl.length < dataUrl.length) {
    dataUrl = jpegUrl;
  }
  if (dataUrl.length <= maxBytes) return dataUrl;

  let quality = startQuality;
  while (dataUrl.length > maxBytes && quality > 0.36) {
    quality = Number((quality - 0.08).toFixed(2));
    const nextWebp = encodeCanvas(img, width, height, preferredMime, quality);
    dataUrl = nextWebp.length <= maxBytes ? nextWebp : nextWebp;
  }

  // Only downscale below target when strictly necessary to satisfy Firestore rule limits
  if (dataUrl.length > maxBytes) {
    let scale = 0.8;
    while (dataUrl.length > maxBytes && scale >= 0.32) {
      const w = Math.max(1, Math.round(width * scale));
      const h = Math.max(1, Math.round(height * scale));
      dataUrl = encodeCanvas(img, w, h, preferredMime, 0.62);
      scale -= 0.16;
    }
  }

  return dataUrl;
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export interface CompressedIdeaImages {
  thumb: string;
  full: string;
  provider: 'firestore' | 'cloudinary';
}

const CLOUDINARY_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

async function uploadToCloudinary(fileOrBlob: Blob): Promise<string | null> {
  if (!CLOUDINARY_NAME || !CLOUDINARY_PRESET) return null;
  const formData = new FormData();
  formData.append('file', fileOrBlob);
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

  const img = await loadImageFromFile(file);

  // If Cloudinary is configured: keep files <1MB untouched; otherwise resize only >1600px (never <1200px) at q0.85
  if (CLOUDINARY_NAME && CLOUDINARY_PRESET) {
    try {
      let uploadPayload: Blob = file;
      if (file.size >= ONE_MB && Math.max(img.width, img.height) > 1600) {
        const { width, height } = computeTargetDimensions(img.width, img.height, 1600, 1200);
        const hqDataUrl = encodeCanvas(img, width, height, 'image/webp', 0.85);
        uploadPayload = dataUrlToBlob(hqDataUrl);
      } else if (file.size >= ONE_MB) {
        const hqDataUrl = encodeCanvas(img, img.width, img.height, 'image/webp', 0.85);
        uploadPayload = dataUrlToBlob(hqDataUrl);
      }
      const uploadedUrl = await uploadToCloudinary(uploadPayload);
      if (uploadedUrl) {
        return {
          thumb: uploadedUrl,
          full: uploadedUrl,
          provider: 'cloudinary',
        };
      }
    } catch {
      // Fall back to Firestore WebP storage
    }
  }

  // Feed thumbnail (must stay <= 45000 chars per firestore.rules)
  const thumb = encodeToFit(img, 480, 0.85, FIRESTORE_THUMB_MAX_LEN);

  // Detail image: keep original untouched if <1MB AND fits Firestore's 200KB rule limit;
  // otherwise resize only if >1600px (targeting >=1200px) at q0.85, stepping down only to stay within firestore.rules.
  let full: string;
  if (file.size < ONE_MB) {
    const rawDataUrl = await fileToDataUrl(file);
    full =
      rawDataUrl.length < FIRESTORE_FULL_MAX_LEN
        ? rawDataUrl
        : encodeToFit(img, 1600, 0.85, FIRESTORE_FULL_MAX_LEN, 1200);
  } else {
    full = encodeToFit(img, 1600, 0.85, FIRESTORE_FULL_MAX_LEN, 1200);
  }

  return { thumb, full, provider: 'firestore' };
}

export async function compressAvatar(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecciona una imagen válida.');
  }
  const img = await loadImageFromFile(file);
  return encodeToFit(img, 256, 0.85, 27000);
}
