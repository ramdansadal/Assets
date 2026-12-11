import {
  createLiquidGlassLogoRenderer,
  liquidGlassLogoDefaults,
  liquidGlassLogoThemes,
  normalizeLiquidGlassLogo,
} from '../../components/liquid-glass-logo-renderer';
import { createRefractedRenderer } from '../../components/refracted-renderer';
import type { ExportAssetInput } from './exportEngine';
import { LOGO_STAGE_DURATION } from './playback';
import { clampRefractedSpecs } from './refractedSpecs';

export type VideoContainerId = 'auto' | 'mp4' | 'webm';

export type VideoResolutionId = '720p' | '1080p' | 'square' | '480p';

export type VideoClipPresetId = 'natural' | 'loop-4s' | 'full-cycle';

export type VideoResolutionOption = {
  id: VideoResolutionId;
  label: string;
  width: number;
  height: number;
};

export const VIDEO_RESOLUTIONS: readonly VideoResolutionOption[] = [
  { id: '720p', label: '720p · 16:9', width: 1280, height: 720 },
  { id: '1080p', label: '1080p · 16:9', width: 1920, height: 1080 },
  { id: 'square', label: '1080×1080 · 1:1', width: 1080, height: 1080 },
  { id: '480p', label: '480p · Compact', width: 854, height: 480 },
];

export type SupportedVideoFormat = {
  id: 'mp4' | 'webm';
  label: string;
  mimeType: string;
  extension: 'mp4' | 'webm';
  supportsAlpha: boolean;
};

export type VideoExportResult = {
  blob: Blob;
  url: string;
  mimeType: string;
  extension: 'mp4' | 'webm';
  width: number;
  height: number;
  durationSeconds: number;
  fps: number;
};

const MP4_CANDIDATES = [
  'video/mp4;codecs=avc1.42E01E',
  'video/mp4;codecs=avc1.4d002a',
  'video/mp4;codecs=h264',
  'video/mp4',
];

const WEBM_CANDIDATES = [
  'video/webm;codecs=vp9',
  'video/webm;codecs=vp8',
  'video/webm',
];

export function getSupportedVideoFormats(): SupportedVideoFormat[] {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return [];
  }

  const supported: SupportedVideoFormat[] = [];

  const mp4Mime = MP4_CANDIDATES.find((candidate) => MediaRecorder.isTypeSupported(candidate));
  if (mp4Mime) {
    supported.push({
      id: 'mp4',
      label: 'MP4 (H.264)',
      mimeType: mp4Mime,
      extension: 'mp4',
      supportsAlpha: false,
    });
  }

  const webmMime = WEBM_CANDIDATES.find((candidate) => MediaRecorder.isTypeSupported(candidate));
  if (webmMime) {
    supported.push({
      id: 'webm',
      label: 'WebM (VP9/VP8)',
      mimeType: webmMime,
      extension: 'webm',
      supportsAlpha: webmMime.includes('vp9') || webmMime.includes('vp8'),
    });
  }

  return supported;
}

export function resolveVideoClipDuration(
  input: ExportAssetInput,
  preset: VideoClipPresetId,
): number {
  if (preset === 'loop-4s') return 4.0;

  if (input.kind === 'liquid-glass-logo') {
    const activeDuration = input.specs.delay + LOGO_STAGE_DURATION / Math.max(0.25, input.specs.speed);
    if (preset === 'full-cycle') {
      return Number(Math.max(3.5, activeDuration + Math.max(0.8, input.specs.loopDelay)).toFixed(2));
    }
    return Number(Math.max(2.0, activeDuration + 0.85).toFixed(2));
  }

  const safe = clampRefractedSpecs(input.specs);
  if (preset === 'full-cycle') {
    return Number(Math.min(14, Math.max(4, safe.duration)).toFixed(2));
  }
  return Number(Math.min(10, Math.max(2.5, safe.openingDuration + 0.6)).toFixed(2));
}

export function generateVideoUsageSnippet(
  slug: string,
  extension: 'mp4' | 'webm',
  backdropColor: string,
): { html: string; react: string } {
  const mime = extension === 'mp4' ? 'video/mp4' : 'video/webm';
  const html = [
    `<div style="background: ${backdropColor}; display: grid; place-items: center;">`,
    `  <video`,
    `    src="/assets/${slug}.${extension}"`,
    `    poster="/assets/${slug}-backdrop.png"`,
    `    autoplay`,
    `    loop`,
    `    muted`,
    `    playsinline`,
    `    aria-label="${slug} animated glass asset"`,
    `    style="width: 100%; max-width: 720px; height: auto; display: block;"`,
    `  >`,
    `    <source src="/assets/${slug}.${extension}" type="${mime}" />`,
    `  </video>`,
    `</div>`,
  ].join('\n');

  const react = [
    `export function ${slug
      .split(/[^a-zA-Z0-9]+/)
      .filter(Boolean)
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
      .join('')}Video({ className }: { className?: string }) {`,
    `  return (`,
    `    <video`,
    `      className={className}`,
    `      src="/assets/${slug}.${extension}"`,
    `      poster="/assets/${slug}-backdrop.png"`,
    `      autoPlay`,
    `      loop`,
    `      muted`,
    `      playsInline`,
    `      aria-label="${slug} animated glass asset"`,
    `    />`,
    `  );`,
    `}`,
  ].join('\n');

  return { html, react };
}

function createHiddenHost(width: number, height: number): HTMLDivElement {
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.position = 'fixed';
  host.style.left = '0';
  host.style.top = '0';
  host.style.width = `${width}px`;
  host.style.height = `${height}px`;
  host.style.opacity = '0.001';
  host.style.pointerEvents = 'none';
  host.style.zIndex = '-1';
  host.style.overflow = 'hidden';
  host.style.display = 'flex';
  host.style.alignItems = 'center';
  host.style.justifyContent = 'center';
  document.body.appendChild(host);
  return host;
}

function measureRefractedCanvasSize(
  input: Extract<ExportAssetInput, { kind: 'refracted-text' }>,
  boxWidth: number,
  boxHeight: number,
): { width: number; height: number } {
  const safe = clampRefractedSpecs(input.specs);
  const displayText = safe.text.trim() || 'PRO';
  const letters = Array.from(displayText);
  const virtualWidth = Math.max(1, letters.length * 394);
  let aspect = virtualWidth / 318;

  const probe = document.createElement('canvas').getContext('2d');
  if (probe) {
    probe.font = `${safe.fontWeight} 342px ${safe.fontFamily}`;
    probe.fontKerning = 'normal';
    probe.letterSpacing = String(safe.letterSpacing);
    const run = probe.measureText(displayText);
    const cap =
      Math.max(probe.measureText('H').actualBoundingBoxAscent, run.actualBoundingBoxAscent) +
      Math.max(0, run.actualBoundingBoxDescent);
    const stroke = (cap * Math.max(0, Math.min(6, safe.extraBold))) / 100;
    const inkWidth = Math.max(1, run.actualBoundingBoxLeft + run.actualBoundingBoxRight + stroke * 2);
    const virtualHeight =
      ((((((virtualWidth - 60) * (cap + stroke * 2)) / inkWidth) * 318) / 278) *
        Math.max(40, Math.min(100, safe.fontHeight))) /
      100;
    if (Number.isFinite(virtualHeight) && virtualHeight > 0) {
      aspect = virtualWidth / virtualHeight;
    }
  }

  const maxW = Math.round(boxWidth * 0.84);
  const maxH = Math.round(boxHeight * 0.72);
  let width = maxW;
  let height = Math.round(width / aspect);
  if (height > maxH) {
    height = maxH;
    width = Math.round(height * aspect);
  }
  return {
    width: Math.max(120, width),
    height: Math.max(80, height),
  };
}

export async function recordAssetVideo(
  input: ExportAssetInput,
  options: {
    format: SupportedVideoFormat;
    width: number;
    height: number;
    fps: number;
    durationSeconds: number;
    includeBackdrop: boolean;
    onProgress?: (progress: number, elapsedSeconds: number) => void;
    signal?: AbortSignal;
  },
): Promise<VideoExportResult> {
  const { format, width, height, fps, durationSeconds, includeBackdrop, onProgress, signal } =
    options;

  if (typeof HTMLCanvasElement === 'undefined' || !('captureStream' in HTMLCanvasElement.prototype)) {
    throw new Error('This browser does not support canvas video stream capture.');
  }
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('MediaRecorder is unavailable in this browser.');
  }

  const host = createHiddenHost(width, height);
  const webglCanvas = document.createElement('canvas');
  const compositeCanvas = document.createElement('canvas');
  compositeCanvas.width = width;
  compositeCanvas.height = height;
  const ctx = compositeCanvas.getContext('2d');

  if (!ctx) {
    host.remove();
    throw new Error('2D compositing context unavailable for video export.');
  }

  let cleanupRenderer: (() => void) | null = null;

  try {
    let drawFrameAtTime: (elapsedSeconds: number) => void;
    let drawX = 0;
    let drawY = 0;
    let drawW = width;
    let drawH = height;
    const stageBg =
      input.kind === 'refracted-text' ? input.specs.stageBackground : input.specs.background;

    if (input.kind === 'liquid-glass-logo') {
      webglCanvas.style.width = `${width}px`;
      webglCanvas.style.height = `${height}px`;
      webglCanvas.style.display = 'block';
      host.appendChild(webglCanvas);

      const theme = liquidGlassLogoThemes[input.specs.theme === 'light' ? 'light' : 'dark'];
      const scaledLogoSize = Math.round(
        input.specs.logoSize * (Math.min(width, height) / 480),
      );
      const tuning = normalizeLiquidGlassLogo({
        ...liquidGlassLogoDefaults,
        ...theme,
        ...input.specs,
        logo: input.logoSrc,
        ending: 'logo',
        logoSize: Math.max(120, Math.min(480, scaledLogoSize)),
        paused: true,
        loop: false,
        maxDpr: 1,
      });

      await new Promise<void>((resolve, reject) => {
        let settled = false;
        const timeout = window.setTimeout(() => {
          if (!settled) {
            settled = true;
            reject(new Error('Timed out while preparing Liquid Glass textures for video export.'));
          }
        }, 8000);

        const renderer = createLiquidGlassLogoRenderer(webglCanvas, tuning, () => {
          if (!settled) {
            settled = true;
            window.clearTimeout(timeout);
            resolve();
          }
        });

        if (!renderer) {
          window.clearTimeout(timeout);
          reject(new Error('WebGL2 context unavailable for Liquid Glass video export.'));
          return;
        }

        cleanupRenderer = () => renderer.dispose();
        drawFrameAtTime = (elapsed: number) => {
          renderer.seek(elapsed * tuning.speed);
        };
      });
    } else {
      const safe = clampRefractedSpecs(input.specs);
      const displayText = safe.text.trim() || 'PRO';
      if (document.fonts) {
        await document.fonts.load(`${safe.fontWeight} 342px ${safe.fontFamily}`, displayText).catch(() => []);
        await document.fonts.ready;
      }

      const fitted = measureRefractedCanvasSize(input, width, height);
      drawW = fitted.width;
      drawH = fitted.height;
      drawX = Math.round((width - drawW) / 2);
      drawY = Math.round((height - drawH) / 2);

      webglCanvas.style.width = `${drawW}px`;
      webglCanvas.style.height = `${drawH}px`;
      webglCanvas.style.display = 'block';
      host.appendChild(webglCanvas);

      const renderer = createRefractedRenderer(
        webglCanvas,
        displayText,
        safe.fontFamily,
        safe.fontWeight,
        safe.letterSpacing,
        safe.extraBold,
        safe.cornerRounding,
      );

      if (!renderer) {
        throw new Error('WebGL2 context unavailable for Refracted Text video export.');
      }

      cleanupRenderer = () => renderer.dispose();
      renderer.resize(true);

      const themeMix = safe.theme === 'light' ? 1 : 0;
      const flowLength = Math.max(2.1, Math.min(12, safe.openingDuration));

      drawFrameAtTime = (elapsed: number) => {
        const lightTime = !safe.animateBeam
          ? flowLength
          : safe.reveal
            ? Math.min(elapsed, flowLength)
            : elapsed;

        renderer.render(
          lightTime,
          safe.duration,
          safe.openingDuration,
          safe.intensity,
          safe.beamPosition,
          safe.fixedBeam,
          0.5,
          0.435,
          0,
          safe.cursorMovesBeam,
          themeMix,
          safe.reveal ? elapsed : Infinity,
          safe.liftDuration,
          safe.stagger,
          safe.ease,
          safe.beamFollowsLift,
          safe.topColor,
          safe.bottomColor,
          safe.dispersion,
          safe.colorIntensity,
          safe.beamColor,
          safe.spectrumWarmColor,
          safe.spectrumMiddleColor,
          safe.spectrumCoolColor,
        );
      };
    }

    if (signal?.aborted) {
      throw new DOMException('Video export cancelled.', 'AbortError');
    }

    const paintComposite = (elapsed: number) => {
      drawFrameAtTime(elapsed);
      if (includeBackdrop || !format.supportsAlpha) {
        ctx.fillStyle = stageBg;
        ctx.fillRect(0, 0, width, height);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
      ctx.drawImage(webglCanvas, drawX, drawY, drawW, drawH);
    };

    paintComposite(0);

    const stream = compositeCanvas.captureStream(fps);
    const chunks: BlobPart[] = [];
    const videoBitsPerSecond = width >= 1920 ? 12_000_000 : width >= 1080 ? 8_000_000 : 5_000_000;
    const recorder = new MediaRecorder(stream, {
      mimeType: format.mimeType,
      videoBitsPerSecond,
    });

    const recordedBlob = await new Promise<Blob>((resolve, reject) => {
      let rafId = 0;
      let stopped = false;

      const finishStop = () => {
        if (stopped) return;
        stopped = true;
        window.cancelAnimationFrame(rafId);
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
      };

      const onAbort = () => {
        if (stopped) return;
        stopped = true;
        window.cancelAnimationFrame(rafId);
        try {
          if (recorder.state !== 'inactive') recorder.stop();
        } catch {
          // Ignore recorder stop errors during abort.
        }
        stream.getTracks().forEach((track) => track.stop());
        reject(new DOMException('Video export cancelled.', 'AbortError'));
      };

      signal?.addEventListener('abort', onAbort, { once: true });

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      recorder.onerror = () => {
        window.cancelAnimationFrame(rafId);
        signal?.removeEventListener('abort', onAbort);
        stream.getTracks().forEach((track) => track.stop());
        reject(new Error('MediaRecorder failed while encoding video frames.'));
      };

      recorder.onstop = () => {
        signal?.removeEventListener('abort', onAbort);
        stream.getTracks().forEach((track) => track.stop());
        if (signal?.aborted) return;
        const blob = new Blob(chunks, { type: format.mimeType });
        if (blob.size === 0) {
          reject(new Error('Recorded video buffer was empty.'));
          return;
        }
        resolve(blob);
      };

      recorder.start(100);
      const startedAt = performance.now();

      const step = (now: number) => {
        if (stopped || signal?.aborted) return;
        const elapsed = Math.max(0, (now - startedAt) / 1000);
        const clamped = Math.min(durationSeconds, elapsed);
        paintComposite(clamped);
        onProgress?.(Math.min(1, clamped / durationSeconds), clamped);

        if (elapsed >= durationSeconds) {
          // Hold one extra frame tick before stopping so the final frame flushes into the stream.
          rafId = window.requestAnimationFrame(() => {
            paintComposite(durationSeconds);
            finishStop();
          });
          return;
        }

        rafId = window.requestAnimationFrame(step);
      };

      rafId = window.requestAnimationFrame(step);
    });

    const url = URL.createObjectURL(recordedBlob);
    return {
      blob: recordedBlob,
      url,
      mimeType: format.mimeType,
      extension: format.extension,
      width,
      height,
      durationSeconds,
      fps,
    };
  } finally {
    cleanupRenderer?.();
    host.remove();
  }
}
