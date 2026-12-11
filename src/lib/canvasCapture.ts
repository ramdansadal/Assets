export type RasterFormat = 'png' | 'webp';

export type CapturedRaster = {
  blob: Blob;
  bytes: Uint8Array;
  dataUrl: string;
  width: number;
  height: number;
  format: RasterFormat;
};

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`Browser failed to encode ${mime} asset.`));
          return;
        }
        resolve(blob);
      },
      mime,
      quality,
    );
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not convert exported image to data URL.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed while reading exported image blob.'));
    reader.readAsDataURL(blob);
  });
}

export async function captureStageRaster(
  sourceCanvas: HTMLCanvasElement,
  options: {
    format: RasterFormat;
    scale?: number;
    backgroundColor?: string | null;
    squareSize?: number;
  },
): Promise<CapturedRaster> {
  const srcWidth = Math.max(1, sourceCanvas.width);
  const srcHeight = Math.max(1, sourceCanvas.height);

  let targetWidth: number;
  let targetHeight: number;
  if (options.squareSize && options.squareSize > 0) {
    targetWidth = options.squareSize;
    targetHeight = options.squareSize;
  } else {
    const scale = Math.max(0.5, Math.min(3, options.scale ?? 1));
    targetWidth = Math.max(1, Math.round(srcWidth * scale));
    targetHeight = Math.max(1, Math.round(srcHeight * scale));
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = targetWidth;
  outCanvas.height = targetHeight;

  const ctx = outCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable for raster export.');
  }

  if (options.backgroundColor) {
    ctx.fillStyle = options.backgroundColor;
    ctx.fillRect(0, 0, targetWidth, targetHeight);
  } else {
    ctx.clearRect(0, 0, targetWidth, targetHeight);
  }

  if (options.squareSize && options.squareSize > 0) {
    // Center-fit the rendered artwork proportionally inside the square icon frame
    const fitRatio = Math.min(targetWidth / srcWidth, targetHeight / srcHeight);
    const drawW = srcWidth * fitRatio;
    const drawH = srcHeight * fitRatio;
    const dx = (targetWidth - drawW) / 2;
    const dy = (targetHeight - drawH) / 2;
    ctx.drawImage(sourceCanvas, dx, dy, drawW, drawH);
  } else {
    ctx.drawImage(sourceCanvas, 0, 0, targetWidth, targetHeight);
  }

  const mime = options.format === 'webp' ? 'image/webp' : 'image/png';
  const quality = options.format === 'webp' ? 0.95 : undefined;
  const blob = await canvasToBlob(outCanvas, mime, quality);
  const [buffer, dataUrl] = await Promise.all([blob.arrayBuffer(), blobToDataUrl(blob)]);

  return {
    blob,
    bytes: new Uint8Array(buffer),
    dataUrl,
    width: targetWidth,
    height: targetHeight,
    format: options.format,
  };
}

export async function resolveSvgSourceText(logoSrc: string): Promise<string | null> {
  if (logoSrc.startsWith('data:image/svg+xml')) {
    const commaIndex = logoSrc.indexOf(',');
    if (commaIndex === -1) return null;
    const meta = logoSrc.slice(0, commaIndex);
    const payload = logoSrc.slice(commaIndex + 1);
    if (meta.includes(';base64')) {
      try {
        return atob(payload);
      } catch {
        return null;
      }
    }
    try {
      return decodeURIComponent(payload);
    } catch {
      return payload;
    }
  }

  if (/\.svg(\?.*)?$/i.test(logoSrc) || logoSrc.startsWith('/') || logoSrc.startsWith('http')) {
    try {
      const response = await fetch(logoSrc);
      if (!response.ok) return null;
      const text = await response.text();
      if (/<svg[\s>]/i.test(text)) {
        return text;
      }
      return null;
    } catch {
      return null;
    }
  }

  return null;
}
