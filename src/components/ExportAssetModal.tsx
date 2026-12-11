import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, FileArchive, Film, RefreshCw, Square, X } from 'lucide-react';
import {
  captureStageRaster,
  resolveSvgSourceText,
  type CapturedRaster,
  type RasterFormat,
} from '../lib/canvasCapture';
import {
  EXPORT_FORMATS,
  buildCssTokens,
  buildJsonManifest,
  buildReactTsx,
  buildStandaloneHtml,
  buildSvgExport,
  buildAiPrompt,
  generateExportContent,
  sanitizeAssetSlug,
  toPascalCase,
  type ExportAssetInput,
  type ExportFormatId,
} from '../lib/exportEngine';
import {
  VIDEO_RESOLUTIONS,
  generateVideoUsageSnippet,
  getSupportedVideoFormats,
  recordAssetVideo,
  resolveVideoClipDuration,
  type VideoClipPresetId,
  type VideoExportResult,
  type VideoResolutionId,
} from '../lib/videoExport';
import { buildZipArchive, triggerBlobDownload } from '../lib/zipBuilder';

type ExportAssetModalProps = {
  open: boolean;
  onClose: () => void;
  assetInput: ExportAssetInput;
  getStageCanvas: () => HTMLCanvasElement | null;
};

type ScaleOption = 1 | 2 | 3;
type ModalTabId = ExportFormatId | 'video';

export function ExportAssetModal({
  open,
  onClose,
  assetInput,
  getStageCanvas,
}: ExportAssetModalProps) {
  const defaultSlug = useMemo(
    () =>
      sanitizeAssetSlug(
        assetInput.kind === 'refracted-text'
          ? `lumina-${assetInput.specs.text || 'pro'}`
          : assetInput.name,
      ),
    [assetInput],
  );

  const supportedVideoFormats = useMemo(() => getSupportedVideoFormats(), []);
  const videoAbortRef = useRef<AbortController | null>(null);

  const [slug, setSlug] = useState(defaultSlug);
  const [activeTab, setActiveTab] = useState<ModalTabId>('ai-prompt');
  const [includeBackdrop, setIncludeBackdrop] = useState(false);
  const [embedInlineAsset, setEmbedInlineAsset] = useState(true);
  const [rasterScale, setRasterScale] = useState<ScaleOption>(2);
  const [resolvedSvgMarkup, setResolvedSvgMarkup] = useState<string | null>(null);
  const [previewRaster, setPreviewRaster] = useState<CapturedRaster | null>(null);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isBundling, setIsBundling] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [bundleFeedback, setBundleFeedback] = useState<string | null>(null);

  const [videoFormatId, setVideoFormatId] = useState<'mp4' | 'webm'>(
    () => supportedVideoFormats[0]?.id ?? 'webm',
  );
  const [videoResolutionId, setVideoResolutionId] = useState<VideoResolutionId>('720p');
  const [videoClipPreset, setVideoClipPreset] = useState<VideoClipPresetId>('natural');
  const [videoFps, setVideoFps] = useState<30 | 60>(30);
  const [videoRecording, setVideoRecording] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [videoElapsed, setVideoElapsed] = useState(0);
  const [videoResult, setVideoResult] = useState<VideoExportResult | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [includeVideoInZip, setIncludeVideoInZip] = useState(false);

  const assetFingerprint = useMemo(
    () =>
      JSON.stringify({
        assetInput,
        includeBackdrop,
      }),
    [assetInput, includeBackdrop],
  );

  useEffect(() => {
    setVideoResult((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
  }, [assetFingerprint]);

  useEffect(() => {
    if (!open) {
      videoAbortRef.current?.abort();
      videoAbortRef.current = null;
      return;
    }
    setSlug(defaultSlug);
    setCaptureError(null);
    setBundleFeedback(null);
    setVideoError(null);
  }, [open, defaultSlug]);

  useEffect(() => {
    return () => {
      if (videoResult?.url) {
        URL.revokeObjectURL(videoResult.url);
      }
    };
  }, [videoResult]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || assetInput.kind !== 'liquid-glass-logo') {
      setResolvedSvgMarkup(null);
      return;
    }
    let cancelled = false;
    void resolveSvgSourceText(assetInput.logoSrc).then((svgText) => {
      if (!cancelled) {
        setResolvedSvgMarkup(svgText);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [open, assetInput]);

  const stageBackground =
    assetInput.kind === 'refracted-text'
      ? assetInput.specs.stageBackground
      : assetInput.specs.background;

  const refreshCapture = async () => {
    const canvas = getStageCanvas();
    if (!canvas) {
      setPreviewRaster(null);
      setCaptureError('Stage canvas unavailable for raster snapshot.');
      return;
    }
    setIsCapturing(true);
    setCaptureError(null);
    try {
      const captured = await captureStageRaster(canvas, {
        format: 'png',
        scale: rasterScale,
        backgroundColor: includeBackdrop ? stageBackground : null,
      });
      setPreviewRaster(captured);
    } catch (error) {
      setCaptureError(error instanceof Error ? error.message : 'Failed to capture stage frame.');
    } finally {
      setIsCapturing(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    void refreshCapture();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, includeBackdrop, rasterScale, stageBackground]);

  const enrichedInput: ExportAssetInput = useMemo(() => {
    if (assetInput.kind === 'liquid-glass-logo') {
      return {
        ...assetInput,
        resolvedSvgMarkup,
      };
    }
    return assetInput;
  }, [assetInput, resolvedSvgMarkup]);

  const cleanSlug = sanitizeAssetSlug(slug, defaultSlug);

  const activeTextFormat: ExportFormatId = activeTab === 'video' ? 'ai-prompt' : activeTab;

  const activeContent = useMemo(() => {
    return generateExportContent(enrichedInput, activeTextFormat, {
      slug: cleanSlug,
      embedInlineAsset,
      includeBackdrop,
      rasterDataUrl: previewRaster?.dataUrl ?? null,
    });
  }, [
    enrichedInput,
    activeTextFormat,
    cleanSlug,
    embedInlineAsset,
    includeBackdrop,
    previewRaster?.dataUrl,
  ]);

  const activeVideoFormat =
    supportedVideoFormats.find((item) => item.id === videoFormatId) ?? supportedVideoFormats[0];
  const activeResolution =
    VIDEO_RESOLUTIONS.find((item) => item.id === videoResolutionId) ?? VIDEO_RESOLUTIONS[0];
  const targetVideoDuration = resolveVideoClipDuration(enrichedInput, videoClipPreset);
  const videoSnippets = useMemo(
    () =>
      generateVideoUsageSnippet(
        cleanSlug,
        videoResult?.extension ?? activeVideoFormat?.extension ?? 'webm',
        stageBackground,
      ),
    [cleanSlug, videoResult?.extension, activeVideoFormat?.extension, stageBackground],
  );

  if (!open) return null;

  const activeMeta = EXPORT_FORMATS.find((item) => item.id === activeTextFormat) ?? EXPORT_FORMATS[0];

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1800);
    } catch {
      setCopiedKey(null);
    }
  };

  const handleCopyPng = async () => {
    if (!previewRaster) return;
    if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
      setCaptureError('Clipboard image copy is unavailable in this browser; use PNG download instead.');
      return;
    }
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': previewRaster.blob })]);
      setCopiedKey('png-snapshot');
      window.setTimeout(() => {
        setCopiedKey((current) => (current === 'png-snapshot' ? null : current));
      }, 1800);
    } catch {
      setCaptureError('Could not write PNG to clipboard; use PNG download instead.');
    }
  };

  const handleDownloadActiveFile = () => {
    const blob = new Blob([activeContent], { type: activeMeta.mimeType });
    triggerBlobDownload(blob, `${cleanSlug}${activeMeta.filenameSuffix}`);
  };

  const handleDownloadRaster = async (format: RasterFormat, squareSize?: number) => {
    const canvas = getStageCanvas();
    if (!canvas) {
      setCaptureError('Stage canvas unavailable for raster download.');
      return;
    }
    try {
      const captured = await captureStageRaster(canvas, {
        format,
        scale: squareSize ? 1 : rasterScale,
        backgroundColor: includeBackdrop ? stageBackground : null,
        squareSize,
      });
      const suffix = squareSize ? `-icon-${squareSize}` : includeBackdrop ? '-backdrop' : '';
      triggerBlobDownload(captured.blob, `${cleanSlug}${suffix}.${format}`);
    } catch (error) {
      setCaptureError(error instanceof Error ? error.message : 'Raster export failed.');
    }
  };

  const handleDownloadAiBundle = async () => {
    setIsBundling(true);
    setBundleFeedback(null);
    setCaptureError(null);
    try {
      const exportOpts = {
        slug: cleanSlug,
        embedInlineAsset: true,
        includeBackdrop,
        rasterDataUrl: previewRaster?.dataUrl ?? null,
      };
      const componentName = toPascalCase(cleanSlug);
      const entries: { name: string; data: string | Uint8Array }[] = [
        {
          name: `${cleanSlug}/README-AI.md`,
          data: buildAiPrompt(enrichedInput, exportOpts),
        },
        {
          name: `${cleanSlug}/${cleanSlug}-manifest.json`,
          data: buildJsonManifest(enrichedInput, exportOpts),
        },
        {
          name: `${cleanSlug}/${cleanSlug}-tokens.css`,
          data: buildCssTokens(enrichedInput, cleanSlug),
        },
        {
          name: `${cleanSlug}/${componentName}.tsx`,
          data: buildReactTsx(enrichedInput, exportOpts),
        },
        {
          name: `${cleanSlug}/preview.html`,
          data: buildStandaloneHtml(enrichedInput, exportOpts),
        },
        {
          name: `${cleanSlug}/${cleanSlug}.svg`,
          data: buildSvgExport(enrichedInput, includeBackdrop),
        },
      ];

      const canvas = getStageCanvas();
      if (canvas) {
        const [transparentPng, backdropPng, webpAsset, icon192, icon512] = await Promise.all([
          captureStageRaster(canvas, { format: 'png', scale: rasterScale, backgroundColor: null }),
          captureStageRaster(canvas, {
            format: 'png',
            scale: rasterScale,
            backgroundColor: stageBackground,
          }),
          captureStageRaster(canvas, {
            format: 'webp',
            scale: rasterScale,
            backgroundColor: includeBackdrop ? stageBackground : null,
          }),
          captureStageRaster(canvas, {
            format: 'png',
            squareSize: 192,
            backgroundColor: stageBackground,
          }),
          captureStageRaster(canvas, {
            format: 'png',
            squareSize: 512,
            backgroundColor: stageBackground,
          }),
        ]);

        entries.push(
          { name: `${cleanSlug}/${cleanSlug}-transparent.png`, data: transparentPng.bytes },
          { name: `${cleanSlug}/${cleanSlug}-backdrop.png`, data: backdropPng.bytes },
          { name: `${cleanSlug}/${cleanSlug}.webp`, data: webpAsset.bytes },
          { name: `${cleanSlug}/icons/icon-192.png`, data: icon192.bytes },
          { name: `${cleanSlug}/icons/icon-512.png`, data: icon512.bytes },
        );
      }

      let packVideo = videoResult;
      if (includeVideoInZip && !packVideo && activeVideoFormat) {
        packVideo = await recordAssetVideo(enrichedInput, {
          format: activeVideoFormat,
          width: activeResolution.width,
          height: activeResolution.height,
          fps: videoFps,
          durationSeconds: targetVideoDuration,
          includeBackdrop,
        });
        setVideoResult((prev) => {
          if (prev?.url) URL.revokeObjectURL(prev.url);
          return packVideo;
        });
      }

      if (packVideo) {
        const videoBytes = new Uint8Array(await packVideo.blob.arrayBuffer());
        entries.push({
          name: `${cleanSlug}/${cleanSlug}.${packVideo.extension}`,
          data: videoBytes,
        });
      }

      const zipBytes = buildZipArchive(entries);
      const zipBuffer = new ArrayBuffer(zipBytes.byteLength);
      new Uint8Array(zipBuffer).set(zipBytes);
      const zipBlob = new Blob([zipBuffer], { type: 'application/zip' });
      triggerBlobDownload(zipBlob, `${cleanSlug}-ai-pack.zip`);
      setBundleFeedback(`Exported ${entries.length} files`);
      window.setTimeout(() => setBundleFeedback(null), 2600);
    } catch (error) {
      setCaptureError(error instanceof Error ? error.message : 'Failed to build AI export bundle.');
    } finally {
      setIsBundling(false);
    }
  };

  const handleRenderVideo = async () => {
    if (!activeVideoFormat) {
      setVideoError('Video recording is not supported in this browser.');
      return;
    }
    videoAbortRef.current?.abort();
    const controller = new AbortController();
    videoAbortRef.current = controller;

    setVideoRecording(true);
    setVideoProgress(0);
    setVideoElapsed(0);
    setVideoError(null);

    try {
      const result = await recordAssetVideo(enrichedInput, {
        format: activeVideoFormat,
        width: activeResolution.width,
        height: activeResolution.height,
        fps: videoFps,
        durationSeconds: targetVideoDuration,
        includeBackdrop,
        onProgress: (progress, elapsed) => {
          setVideoProgress(progress);
          setVideoElapsed(elapsed);
        },
        signal: controller.signal,
      });
      setVideoResult((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return result;
      });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        setVideoError(error instanceof Error ? error.message : 'Failed to export video.');
      }
    } finally {
      setVideoRecording(false);
      videoAbortRef.current = null;
    }
  };

  const handleCancelVideo = () => {
    videoAbortRef.current?.abort();
  };

  const assetKindLabel =
    assetInput.kind === 'refracted-text' ? 'Refracted Text' : 'Liquid Glass Logo';
  const assetSourceLabel =
    assetInput.kind === 'refracted-text' ? assetInput.specs.text || 'PRO' : assetInput.name;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-hub-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl max-h-[92vh] rounded-xl border border-white/15 bg-zinc-950 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-baseline gap-3 min-w-0">
            <h2 id="export-hub-title" className="text-sm font-semibold text-white tracking-tight">
              Export Asset
            </h2>
            <div className="hidden sm:flex items-center gap-2 text-xs text-zinc-400 truncate">
              <span>{assetKindLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-zinc-300 truncate max-w-[220px]">
                {assetSourceLabel}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close export dialog"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[330px_minmax(0,1fr)] overflow-y-auto lg:overflow-hidden">
          <div className="border-b lg:border-b-0 lg:border-r border-white/10 p-5 flex flex-col gap-4 lg:overflow-y-auto">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-zinc-200">Live Frame Snapshot</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleCopyPng()}
                    disabled={!previewRaster || isCapturing}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-white/12 bg-white/5 px-2 text-[11px] font-medium text-zinc-300 hover:bg-white/10 hover:text-white disabled:opacity-40 whitespace-nowrap"
                  >
                    {copiedKey === 'png-snapshot' ? (
                      <>
                        <Check className="h-3 w-3" aria-hidden="true" />
                        <span>Copied PNG</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        <span>Copy PNG</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void refreshCapture()}
                    disabled={isCapturing}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-white/12 bg-white/5 px-2 text-[11px] font-medium text-zinc-300 hover:bg-white/10 hover:text-white disabled:opacity-40 whitespace-nowrap"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${isCapturing ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>Recapture</span>
                  </button>
                </div>
              </div>

              <div
                className="relative aspect-[4/3] w-full rounded-lg border border-white/12 overflow-hidden flex items-center justify-center"
                style={
                  includeBackdrop
                    ? { backgroundColor: stageBackground }
                    : {
                        backgroundColor: '#09090b',
                        backgroundImage:
                          'linear-gradient(45deg, #18181b 25%, transparent 25%), linear-gradient(-45deg, #18181b 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #18181b 75%), linear-gradient(-45deg, transparent 75%, #18181b 75%)',
                        backgroundSize: '16px 16px',
                        backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0',
                      }
                }
              >
                {previewRaster ? (
                  <img
                    src={previewRaster.dataUrl}
                    alt={`${cleanSlug} captured preview`}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-zinc-500 px-4 text-center">
                    {isCapturing ? 'Capturing WebGL frame...' : 'No raster preview captured'}
                  </span>
                )}
              </div>

              {previewRaster && (
                <div className="flex items-center justify-between text-[11px] text-zinc-400 font-mono tabular-nums">
                  <span>
                    {previewRaster.width}×{previewRaster.height} px
                  </span>
                  <span>{(previewRaster.bytes.byteLength / 1024).toFixed(1)} KB</span>
                </div>
              )}
            </div>

            <div className="border-t border-white/10 pt-4 flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="export-asset-slug" className="text-xs font-medium text-zinc-200">
                  Asset Slug
                </label>
                <input
                  id="export-asset-slug"
                  type="text"
                  value={slug}
                  onChange={(event) => setSlug(event.target.value)}
                  placeholder={defaultSlug}
                  className="h-9 rounded-lg border border-white/15 bg-black px-3 font-mono text-xs text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-zinc-200">Backdrop Mode</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIncludeBackdrop(false)}
                    aria-pressed={!includeBackdrop}
                    className={`h-9 rounded-md border text-xs font-medium transition-colors whitespace-nowrap ${
                      !includeBackdrop
                        ? 'border-white bg-white text-black'
                        : 'border-white/12 bg-white/5 text-zinc-300 hover:bg-white/10'
                    }`}
                  >
                    Transparent
                  </button>
                  <button
                    type="button"
                    onClick={() => setIncludeBackdrop(true)}
                    aria-pressed={includeBackdrop}
                    className={`h-9 rounded-md border text-xs font-medium transition-colors whitespace-nowrap ${
                      includeBackdrop
                        ? 'border-white bg-white text-black'
                        : 'border-white/12 bg-white/5 text-zinc-300 hover:bg-white/10'
                    }`}
                  >
                    Stage Color
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-zinc-200">Raster Resolution</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {([1, 2, 3] as const).map((scale) => (
                    <button
                      key={scale}
                      type="button"
                      onClick={() => setRasterScale(scale)}
                      aria-pressed={rasterScale === scale}
                      className={`h-9 rounded-md border font-mono text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                        rasterScale === scale
                          ? 'border-white bg-white text-black'
                          : 'border-white/12 bg-white/5 text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      {scale}×
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="border-t border-white/10 pt-4 flex flex-col gap-2">
              {supportedVideoFormats.length > 0 && (
                <div className="flex items-center justify-between gap-2 pb-1">
                  <span className="text-xs text-zinc-300">Include rendered video in .zip</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={includeVideoInZip}
                    disabled={isBundling || videoRecording}
                    onClick={() => setIncludeVideoInZip((prev) => !prev)}
                    className={`inline-flex h-7 min-w-12 items-center justify-center rounded-md border px-2 text-[11px] font-medium transition-colors whitespace-nowrap disabled:opacity-40 ${
                      includeVideoInZip
                        ? 'border-white bg-white text-black'
                        : 'border-white/14 bg-white/5 text-zinc-300 hover:bg-white/10'
                    }`}
                  >
                    {includeVideoInZip ? 'On' : 'Off'}
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => void handleDownloadAiBundle()}
                disabled={isBundling || videoRecording}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-white px-4 text-xs font-semibold text-black transition-colors hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-50 whitespace-nowrap"
              >
                <FileArchive className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isBundling
                    ? includeVideoInZip && !videoResult
                      ? 'Rendering Video & Building Pack...'
                      : 'Building AI Pack...'
                    : bundleFeedback
                      ? bundleFeedback
                      : 'Download AI Asset Pack (.zip)'}
                </span>
              </button>

              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleDownloadRaster('png')}
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-md border border-white/14 bg-white/5 px-2 text-xs font-medium text-zinc-200 hover:bg-white/10 hover:text-white whitespace-nowrap"
                >
                  <Download className="h-3 w-3" aria-hidden="true" />
                  <span>PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadRaster('webp')}
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-md border border-white/14 bg-white/5 px-2 text-xs font-medium text-zinc-200 hover:bg-white/10 hover:text-white whitespace-nowrap"
                >
                  <Download className="h-3 w-3" aria-hidden="true" />
                  <span>WebP</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const svg = buildSvgExport(enrichedInput, includeBackdrop);
                    triggerBlobDownload(
                      new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }),
                      `${cleanSlug}.svg`,
                    );
                  }}
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-md border border-white/14 bg-white/5 px-2 text-xs font-medium text-zinc-200 hover:bg-white/10 hover:text-white whitespace-nowrap"
                >
                  <Download className="h-3 w-3" aria-hidden="true" />
                  <span>SVG</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('video')}
                  className={`inline-flex h-9 items-center justify-center gap-1 rounded-md border px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    activeTab === 'video'
                      ? 'border-white bg-white text-black'
                      : 'border-white/14 bg-white/5 text-zinc-200 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Film className="h-3 w-3" aria-hidden="true" />
                  <span>Video</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleDownloadRaster('png', 192)}
                  className="inline-flex h-8 items-center justify-center gap-1 rounded-md border border-white/10 bg-black/50 px-2 text-[11px] font-mono text-zinc-300 hover:bg-white/10 hover:text-white whitespace-nowrap tabular-nums"
                >
                  <Download className="h-3 w-3" aria-hidden="true" />
                  <span>192×192 Icon</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadRaster('png', 512)}
                  className="inline-flex h-8 items-center justify-center gap-1 rounded-md border border-white/10 bg-black/50 px-2 text-[11px] font-mono text-zinc-300 hover:bg-white/10 hover:text-white whitespace-nowrap tabular-nums"
                >
                  <Download className="h-3 w-3" aria-hidden="true" />
                  <span>512×512 Icon</span>
                </button>
              </div>

              {captureError && (
                <p role="alert" className="text-xs text-red-400">
                  {captureError}
                </p>
              )}
            </div>
          </div>

          <div className="min-w-0 flex flex-col lg:overflow-hidden">
            <div
              role="tablist"
              aria-label="Export code, video, and data formats"
              className="px-4 py-2.5 border-b border-white/10 bg-black/40 flex items-center gap-1.5 overflow-x-auto shrink-0"
            >
              {EXPORT_FORMATS.map((format) => {
                const selected = activeTab === format.id;
                return (
                  <button
                    key={format.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(format.id)}
                    className={`h-9 sm:h-8 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
                      selected
                        ? 'bg-white text-black'
                        : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    {format.label}
                  </button>
                );
              })}
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'video'}
                onClick={() => setActiveTab('video')}
                className={`inline-flex h-9 sm:h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
                  activeTab === 'video'
                    ? 'bg-white text-black'
                    : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Film className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Video</span>
              </button>
            </div>

            {activeTab === 'video' ? (
              <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5 bg-black/40">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-white">Motion Video Export</h3>
                    <p className="text-xs text-zinc-400">
                      Render a deterministic animation clip directly from the WebGL shader for web hero sections or AI app embeds.
                    </p>
                  </div>
                  {videoRecording ? (
                    <button
                      type="button"
                      onClick={handleCancelVideo}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 text-xs font-semibold text-red-300 hover:bg-red-500/20 whitespace-nowrap"
                    >
                      <Square className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Cancel</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleRenderVideo()}
                      disabled={supportedVideoFormats.length === 0}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-4 text-xs font-semibold text-black hover:bg-zinc-200 disabled:opacity-40 whitespace-nowrap"
                    >
                      <Film className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{videoResult ? 'Re-render Video' : 'Render Video'}</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-y border-white/10 py-4">
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-zinc-200">Container Format</span>
                    {supportedVideoFormats.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {supportedVideoFormats.map((fmt) => (
                          <button
                            key={fmt.id}
                            type="button"
                            disabled={videoRecording}
                            onClick={() => setVideoFormatId(fmt.id)}
                            aria-pressed={activeVideoFormat?.id === fmt.id}
                            className={`h-8 rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap disabled:opacity-50 ${
                              activeVideoFormat?.id === fmt.id
                                ? 'border-white bg-white text-black'
                                : 'border-white/12 bg-white/5 text-zinc-300 hover:bg-white/10'
                            }`}
                          >
                            {fmt.label}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-red-400">
                        MediaRecorder video capture is unavailable in this browser.
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-zinc-200">Frame Rate</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {([30, 60] as const).map((fps) => (
                        <button
                          key={fps}
                          type="button"
                          disabled={videoRecording}
                          onClick={() => setVideoFps(fps)}
                          aria-pressed={videoFps === fps}
                          className={`h-8 rounded-md border font-mono text-xs font-medium transition-colors whitespace-nowrap tabular-nums disabled:opacity-50 ${
                            videoFps === fps
                              ? 'border-white bg-white text-black'
                              : 'border-white/12 bg-white/5 text-zinc-300 hover:bg-white/10'
                          }`}
                        >
                          {fps} fps
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-zinc-200">Resolution</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {VIDEO_RESOLUTIONS.map((res) => (
                        <button
                          key={res.id}
                          type="button"
                          disabled={videoRecording}
                          onClick={() => setVideoResolutionId(res.id)}
                          aria-pressed={videoResolutionId === res.id}
                          className={`h-8 rounded-md border px-2 font-mono text-[11px] font-medium transition-colors whitespace-nowrap tabular-nums disabled:opacity-50 ${
                            videoResolutionId === res.id
                              ? 'border-white bg-white text-black'
                              : 'border-white/12 bg-white/5 text-zinc-300 hover:bg-white/10'
                          }`}
                        >
                          {res.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-zinc-200">
                      Clip Duration ({targetVideoDuration.toFixed(1)}s)
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'natural', label: 'Natural' },
                          { id: 'loop-4s', label: '4s Loop' },
                          { id: 'full-cycle', label: 'Full Cycle' },
                        ] as const
                      ).map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          disabled={videoRecording}
                          onClick={() => setVideoClipPreset(preset.id)}
                          aria-pressed={videoClipPreset === preset.id}
                          className={`h-8 rounded-md border px-2 text-xs font-medium transition-colors whitespace-nowrap disabled:opacity-50 ${
                            videoClipPreset === preset.id
                              ? 'border-white bg-white text-black'
                              : 'border-white/12 bg-white/5 text-zinc-300 hover:bg-white/10'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {!includeBackdrop && activeVideoFormat && !activeVideoFormat.supportsAlpha && (
                  <p className="text-xs text-zinc-400">
                    MP4 renders over the stage color ({stageBackground}). Switch to WebM or Transparent Backdrop if alpha transparency is needed.
                  </p>
                )}

                {videoRecording && (
                  <div className="flex flex-col gap-2 rounded-lg border border-white/12 bg-zinc-950 p-4">
                    <div className="flex items-center justify-between text-xs text-zinc-300 font-mono tabular-nums">
                      <span>Recording {activeResolution.width}×{activeResolution.height} {activeVideoFormat?.extension.toUpperCase()}</span>
                      <span>
                        {videoElapsed.toFixed(1)}s / {targetVideoDuration.toFixed(1)}s · {Math.round(videoProgress * 100)}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full bg-white transition-[width] duration-100"
                        style={{ width: `${Math.round(videoProgress * 100)}%` }}
                      />
                    </div>
                  </div>
                )}

                {videoError && (
                  <p role="alert" className="text-xs text-red-400">
                    {videoError}
                  </p>
                )}

                {videoResult && !videoRecording && (
                  <div className="flex flex-col gap-3">
                    <div className="rounded-lg border border-white/15 bg-black overflow-hidden">
                      <video
                        key={videoResult.url}
                        src={videoResult.url}
                        controls
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="w-full max-h-[260px] object-contain mx-auto block"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono tabular-nums">
                        <span>{videoResult.extension.toUpperCase()}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {videoResult.width}×{videoResult.height}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{videoResult.durationSeconds.toFixed(1)}s</span>
                        <span aria-hidden="true">·</span>
                        <span>{(videoResult.blob.size / 1024).toFixed(1)} KB</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopy(videoSnippets.html, 'video-html')}
                          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-2.5 text-xs font-medium text-zinc-200 hover:bg-white/10 hover:text-white whitespace-nowrap"
                        >
                          {copiedKey === 'video-html' ? (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>Copy HTML &lt;video&gt;</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleCopy(videoSnippets.react, 'video-react')}
                          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-2.5 text-xs font-medium text-zinc-200 hover:bg-white/10 hover:text-white whitespace-nowrap"
                        >
                          {copiedKey === 'video-react' ? (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>Copy React &lt;video&gt;</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            triggerBlobDownload(
                              videoResult.blob,
                              `${cleanSlug}.${videoResult.extension}`,
                            )
                          }
                          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-white px-3 text-xs font-semibold text-black hover:bg-zinc-200 whitespace-nowrap"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{`Download .${videoResult.extension}`}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="px-5 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
                  <p className="text-xs text-zinc-400">{activeMeta.description}</p>

                  <div className="flex items-center gap-3 shrink-0">
                    {activeTextFormat !== 'css-tokens' && activeTextFormat !== 'svg' && (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={embedInlineAsset}
                        onClick={() => setEmbedInlineAsset((prev) => !prev)}
                        className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          embedInlineAsset
                            ? 'border-white/40 bg-white/12 text-white'
                            : 'border-white/12 bg-white/5 text-zinc-400 hover:text-white'
                        }`}
                      >
                        <span>Inline Asset</span>
                        <span className="font-mono text-[11px]">
                          {embedInlineAsset ? 'On' : 'Off'}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleCopy(activeContent, activeTextFormat)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md bg-white px-3 text-xs font-semibold text-black hover:bg-zinc-200 whitespace-nowrap"
                    >
                      {copiedKey === activeTextFormat ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadActiveFile}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3 text-xs font-medium text-zinc-200 hover:bg-white/10 hover:text-white whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{`${cleanSlug}${activeMeta.filenameSuffix}`}</span>
                    </button>
                  </div>
                </div>

                <div className="flex-1 min-h-[260px] bg-black/70 overflow-auto p-5">
                  <pre className="font-mono text-xs leading-relaxed text-zinc-200 whitespace-pre-wrap break-words select-all">
                    <code>{activeContent}</code>
                  </pre>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
