export const MAX_LOGO_FILE_BYTES = 5 * 1024 * 1024;

const ACCEPTED_MIME_TYPES = new Set([
  'image/svg+xml',
  'image/png',
  'image/webp',
  'image/jpeg',
  'image/gif',
  'image/avif',
]);

const ACCEPTED_EXTENSIONS = ['.svg', '.png', '.webp', '.jpg', '.jpeg', '.gif', '.avif'];

export type LogoValidationResult =
  | { ok: true }
  | { ok: false; error: string };

export function validateLogoFile(file: {
  name: string;
  type: string;
  size: number;
}): LogoValidationResult {
  const lowerName = file.name.toLowerCase();
  const hasAllowedExtension = ACCEPTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasAllowedMime = file.type ? ACCEPTED_MIME_TYPES.has(file.type.toLowerCase()) : false;

  if (!hasAllowedMime && !hasAllowedExtension) {
    return {
      ok: false,
      error: 'Unsupported format. Use SVG, PNG, WebP, JPG, GIF, or AVIF.',
    };
  }

  if (!Number.isFinite(file.size) || file.size <= 0) {
    return {
      ok: false,
      error: 'The selected file is empty.',
    };
  }

  if (file.size > MAX_LOGO_FILE_BYTES) {
    return {
      ok: false,
      error: 'Image file must be 5 MB or smaller.',
    };
  }

  return { ok: true };
}

export function detectImageFormat(name: string, src: string): string {
  const extMatch = /\.([a-z0-9]+)$/i.exec(name.trim());
  if (extMatch) return extMatch[1].toUpperCase();
  if (src.startsWith('data:image/svg+xml')) return 'SVG';
  if (src.startsWith('data:image/png')) return 'PNG';
  if (src.startsWith('data:image/webp')) return 'WEBP';
  if (src.startsWith('data:image/jpeg')) return 'JPG';
  if (src.startsWith('data:image/avif')) return 'AVIF';
  if (src.startsWith('data:image/gif')) return 'GIF';
  return 'IMG';
}

export function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read the image file.'));
    reader.readAsDataURL(file);
  });
}

export function readImageDimensions(src: string): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      resolve(width && height ? { width, height } : null);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}
