/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Code2, Download, Pause, Play, Plus, RotateCcw, Upload, X } from 'lucide-react';
import { Example } from './components/Example';
import { ExportAssetModal } from './components/ExportAssetModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { PasteSvgDialog } from './components/PasteSvgDialog';
import { RefractedSpecInspector } from './components/RefractedSpecInspector';
import { RefractedTextExample } from './components/RefractedTextExample';
import { SpecInspector } from './components/SpecInspector';
import type { LiquidGlassLogoHandle } from './components/liquid-glass-logo';
import type { ExportAssetInput } from './lib/exportEngine';
import {
  detectImageFormat,
  readFileAsDataUrl,
  readImageDimensions,
  validateLogoFile,
} from './lib/logoUpload';
import {
  LOGO_STAGE_DURATION,
  PHASE_MARKS,
  advanceClock,
  clampSeekTime,
  formatTimeSeconds,
} from './lib/playback';
import {
  DEFAULT_REFRACTED_SPECS,
  applyRefractedPreset,
  generateRefractedTextJsx,
  type RefractedPresetId,
  type RefractedStudioSpecs,
} from './lib/refractedSpecs';
import {
  DEFAULT_STUDIO_SPECS,
  SAMPLE_LOGO_ASSETS,
  applyPreset,
  generateLiquidGlassJsx,
  svgMarkupToDataUrl,
  type StudioPresetId,
  type StudioSpecs,
} from './lib/specs';

type StudioMode = 'refracted-text' | 'liquid-glass-logo';

type StudioAsset = {
  id: string;
  name: string;
  format: string;
  src: string;
  isUserAsset: boolean;
  defaultColor: string;
  dimensions?: { width: number; height: number } | null;
};

const ASSETS_STORAGE_KEY = 'lumina-studio-user-assets';
const SPECS_STORAGE_KEY = 'lumina-studio-specs';
const REFRACTED_SPECS_STORAGE_KEY = 'lumina-studio-refracted-specs';

const INITIAL_ASSETS: StudioAsset[] = SAMPLE_LOGO_ASSETS.map((sample) => ({
  ...sample,
  isUserAsset: false,
  dimensions: null,
}));

function loadSavedUserAssets(): StudioAsset[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ASSETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is StudioAsset =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as StudioAsset).id === 'string' &&
        typeof (item as StudioAsset).src === 'string' &&
        (item as StudioAsset).src.startsWith('data:image/'),
    );
  } catch {
    return [];
  }
}

function loadSavedSpecs(): StudioSpecs {
  if (typeof window === 'undefined') return DEFAULT_STUDIO_SPECS;
  try {
    const raw = window.localStorage.getItem(SPECS_STORAGE_KEY);
    if (!raw) return DEFAULT_STUDIO_SPECS;
    const parsed = JSON.parse(raw) as Partial<StudioSpecs>;
    return { ...DEFAULT_STUDIO_SPECS, ...parsed };
  } catch {
    return DEFAULT_STUDIO_SPECS;
  }
}

function loadSavedRefractedSpecs(): RefractedStudioSpecs {
  if (typeof window === 'undefined') return DEFAULT_REFRACTED_SPECS;
  try {
    const raw = window.localStorage.getItem(REFRACTED_SPECS_STORAGE_KEY);
    if (!raw) return DEFAULT_REFRACTED_SPECS;
    const parsed = JSON.parse(raw) as Partial<RefractedStudioSpecs>;
    return { ...DEFAULT_REFRACTED_SPECS, ...parsed };
  } catch {
    return DEFAULT_REFRACTED_SPECS;
  }
}

export default function App() {
  const logoRef = useRef<LiquidGlassLogoHandle>(null);
  const refractedStageRef = useRef<HTMLDivElement>(null);
  const logoStageRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<StudioMode>('refracted-text');
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
      : false,
  );

  // Refracted Text studio state
  const [refractedSpecs, setRefractedSpecs] = useState<RefractedStudioSpecs>(() =>
    loadSavedRefractedSpecs(),
  );
  const [activeRefractedPreset, setActiveRefractedPreset] = useState<RefractedPresetId | null>(
    'pro-bold',
  );
  const [refractedReplayKey, setRefractedReplayKey] = useState(0);
  const [refractedCopied, setRefractedCopied] = useState(false);

  // Liquid Glass Logo studio state
  const [specs, setSpecs] = useState<StudioSpecs>(() => loadSavedSpecs());
  const [activePreset, setActivePreset] = useState<StudioPresetId | null>('balanced');
  const [assets, setAssets] = useState<StudioAsset[]>(() => [
    ...INITIAL_ASSETS,
    ...loadSavedUserAssets(),
  ]);
  const [activeAssetId, setActiveAssetId] = useState<string>(() => {
    const saved = loadSavedUserAssets();
    return saved.length > 0 ? saved[saved.length - 1].id : INITIAL_ASSETS[0].id;
  });
  const [isPlaying, setIsPlaying] = useState(() => !prefersReducedMotion);
  const [currentTime, setCurrentTime] = useState(() =>
    prefersReducedMotion ? LOGO_STAGE_DURATION : 0,
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const activeAsset = assets.find((item) => item.id === activeAssetId) ?? assets[0];

  const activeExportInput: ExportAssetInput = useMemo(() => {
    if (mode === 'refracted-text') {
      return {
        kind: 'refracted-text',
        name: refractedSpecs.text.trim() || 'PRO',
        specs: refractedSpecs,
      };
    }
    return {
      kind: 'liquid-glass-logo',
      name: activeAsset.name,
      sourceFormat: activeAsset.format,
      logoSrc: activeAsset.src,
      specs,
      dimensions: activeAsset.dimensions,
    };
  }, [mode, refractedSpecs, activeAsset, specs]);

  const getStageCanvas = useCallback((): HTMLCanvasElement | null => {
    const container =
      mode === 'refracted-text' ? refractedStageRef.current : logoStageRef.current;
    return container?.querySelector('canvas') ?? null;
  }, [mode]);

  useEffect(() => {
    try {
      const userAssets = assets.filter((item) => item.isUserAsset);
      window.localStorage.setItem(ASSETS_STORAGE_KEY, JSON.stringify(userAssets));
    } catch {
      // Ignore storage quota limits.
    }
  }, [assets]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SPECS_STORAGE_KEY, JSON.stringify(specs));
    } catch {
      // Ignore storage errors.
    }
  }, [specs]);

  useEffect(() => {
    try {
      window.localStorage.setItem(REFRACTED_SPECS_STORAGE_KEY, JSON.stringify(refractedSpecs));
    } catch {
      // Ignore storage errors.
    }
  }, [refractedSpecs]);

  useEffect(() => {
    let cancelled = false;
    if (activeAsset.dimensions) return;
    void readImageDimensions(activeAsset.src).then((dims) => {
      if (cancelled || !dims) return;
      setAssets((prev) =>
        prev.map((item) => (item.id === activeAsset.id ? { ...item, dimensions: dims } : item)),
      );
    });
    return () => {
      cancelled = true;
    };
  }, [activeAsset.id, activeAsset.src, activeAsset.dimensions]);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!media) return;
    const handleChange = () => {
      const reduced = media.matches;
      setPrefersReducedMotion(reduced);
      if (reduced) {
        setIsPlaying(false);
        setCurrentTime(LOGO_STAGE_DURATION);
      }
    };
    media.addEventListener?.('change', handleChange);
    return () => media.removeEventListener?.('change', handleChange);
  }, []);

  useEffect(() => {
    if (mode !== 'liquid-glass-logo' || !isPlaying || prefersReducedMotion) return;
    let rafId = 0;
    let lastTimestamp = 0;
    let elapsedDelay = 0;

    const tick = (now: number) => {
      const rawDelta = lastTimestamp ? Math.min(0.05, (now - lastTimestamp) / 1000) : 0;
      lastTimestamp = now;

      if (elapsedDelay < specs.delay) {
        elapsedDelay += rawDelta;
        rafId = requestAnimationFrame(tick);
        return;
      }

      setCurrentTime((prev) => {
        const next = advanceClock(prev, rawDelta * specs.speed, LOGO_STAGE_DURATION);
        if (next.finished) {
          if (specs.loop) {
            return 0;
          }
          setIsPlaying(false);
        }
        return next.time;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [mode, isPlaying, prefersReducedMotion, specs.speed, specs.delay, specs.loop]);

  const restartEntrance = useCallback(() => {
    if (prefersReducedMotion) return;
    requestAnimationFrame(() => {
      logoRef.current?.replay();
      logoRef.current?.play();
    });
    setCurrentTime(0);
    setIsPlaying(true);
  }, [prefersReducedMotion]);

  const addCustomAsset = useCallback(
    (src: string, name: string, format: string) => {
      const id = `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const created: StudioAsset = {
        id,
        name,
        format,
        src,
        isUserAsset: true,
        defaultColor: 'original',
      };
      setUploadError(null);
      setAssets((prev) => [...prev, created]);
      setActiveAssetId(id);
      setSpecs((prev) => ({ ...prev, logoColor: 'original' }));
      restartEntrance();
    },
    [restartEntrance],
  );

  const ingestFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      for (const file of files) {
        const validation = validateLogoFile(file);
        if (!validation.ok) {
          setUploadError(validation.error);
          continue;
        }
        try {
          const dataUrl = await readFileAsDataUrl(file);
          const format = detectImageFormat(file.name, dataUrl);
          addCustomAsset(dataUrl, file.name, format);
        } catch (error) {
          setUploadError(error instanceof Error ? error.message : 'Could not load image file.');
        }
      }
    },
    [addCustomAsset],
  );

  useEffect(() => {
    if (mode !== 'liquid-glass-logo') return;
    const handleWindowPaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const files = event.clipboardData?.files;
      if (files && files.length > 0) {
        event.preventDefault();
        void ingestFiles(files);
        return;
      }
      const text = event.clipboardData?.getData('text/plain');
      if (text && /<svg[\s>]/i.test(text)) {
        const parsed = svgMarkupToDataUrl(text);
        if (parsed.ok) {
          event.preventDefault();
          addCustomAsset(parsed.dataUrl, 'pasted-mark.svg', 'SVG');
        }
      }
    };
    window.addEventListener('paste', handleWindowPaste);
    return () => window.removeEventListener('paste', handleWindowPaste);
  }, [mode, ingestFiles, addCustomAsset]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      void ingestFiles(event.target.files);
    }
    event.target.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (mode !== 'liquid-glass-logo') return;
    if (event.dataTransfer.files?.length) {
      void ingestFiles(event.dataTransfer.files);
    }
  };

  const handleSelectAsset = (asset: StudioAsset) => {
    setUploadError(null);
    setActiveAssetId(asset.id);
    setSpecs((prev) => ({ ...prev, logoColor: asset.defaultColor }));
    restartEntrance();
  };

  const handleRemoveUserAsset = (assetId: string) => {
    setAssets((prev) => {
      const remaining = prev.filter((item) => item.id !== assetId);
      if (activeAssetId === assetId && remaining.length > 0) {
        const fallback = remaining[0];
        setActiveAssetId(fallback.id);
        setSpecs((s) => ({ ...s, logoColor: fallback.defaultColor }));
      }
      return remaining;
    });
  };

  const handleSpecChange = <K extends keyof StudioSpecs>(key: K, value: StudioSpecs[K]) => {
    setActivePreset(null);
    setSpecs((prev) => ({ ...prev, [key]: value }));
  };

  const handleApplyPreset = (presetId: StudioPresetId) => {
    setActivePreset(presetId);
    setSpecs((prev) => applyPreset(prev, presetId));
  };

  const handleResetSpecs = () => {
    setActivePreset('balanced');
    setSpecs({
      ...DEFAULT_STUDIO_SPECS,
      logoColor: activeAsset.defaultColor,
    });
  };

  const handleCopyJsx = async () => {
    const jsx = generateLiquidGlassJsx(activeAsset.src, specs);
    try {
      await navigator.clipboard.writeText(jsx);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleReplay = () => {
    if (prefersReducedMotion) return;
    logoRef.current?.replay();
    logoRef.current?.play();
    setCurrentTime(0);
    setIsPlaying(true);
  };

  const handleTogglePlay = () => {
    if (prefersReducedMotion) return;
    if (isPlaying) {
      logoRef.current?.pause();
      setIsPlaying(false);
      return;
    }
    if (currentTime >= LOGO_STAGE_DURATION) {
      logoRef.current?.replay();
      logoRef.current?.play();
      setCurrentTime(0);
      setIsPlaying(true);
      return;
    }
    logoRef.current?.play();
    setIsPlaying(true);
  };

  const handleSeek = (sequenceSeconds: number) => {
    const target = clampSeekTime(sequenceSeconds, LOGO_STAGE_DURATION);
    const wallClockSeconds = specs.delay + target / specs.speed;
    logoRef.current?.pause();
    logoRef.current?.seek(wallClockSeconds);
    setIsPlaying(false);
    setCurrentTime(target);
  };

  // Refracted Text handlers
  const handleRefractedSpecChange = <K extends keyof RefractedStudioSpecs>(
    key: K,
    value: RefractedStudioSpecs[K],
  ) => {
    setActiveRefractedPreset(null);
    setRefractedSpecs((prev) => ({ ...prev, [key]: value }));
  };

  const handleApplyRefractedPreset = (presetId: RefractedPresetId) => {
    setActiveRefractedPreset(presetId);
    setRefractedSpecs((prev) => applyRefractedPreset(prev, presetId));
    setRefractedReplayKey((prev) => prev + 1);
  };

  const handleResetRefractedSpecs = () => {
    setActiveRefractedPreset('pro-bold');
    setRefractedSpecs(DEFAULT_REFRACTED_SPECS);
    setRefractedReplayKey((prev) => prev + 1);
  };

  const handleReplayRefracted = () => {
    setRefractedSpecs((prev) => (prev.paused ? { ...prev, paused: false } : prev));
    setRefractedReplayKey((prev) => prev + 1);
  };

  const handleCopyRefractedJsx = async () => {
    const jsx = generateRefractedTextJsx(refractedSpecs);
    try {
      await navigator.clipboard.writeText(jsx);
      setRefractedCopied(true);
      window.setTimeout(() => setRefractedCopied(false), 1800);
    } catch {
      setRefractedCopied(false);
    }
  };

  const activeStage =
    currentTime >= LOGO_STAGE_DURATION ? 'settled' : isPlaying ? 'playing' : 'paused';

  return (
    <div
      className="min-h-screen w-full bg-black text-white flex flex-col"
      onDragOver={(event) => {
        if (mode !== 'liquid-glass-logo') return;
        event.preventDefault();
        if (!isDragging) setIsDragging(true);
      }}
      onDragLeave={(event) => {
        if (event.currentTarget === event.target) setIsDragging(false);
      }}
      onDrop={handleDrop}
    >
      <header className="h-14 border-b border-white/10 bg-zinc-950 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-6">
        <a
          href={import.meta.env.BASE_URL}
          className="text-sm font-semibold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          <span className="sm:hidden">Lumina</span>
          <span className="hidden sm:inline">Lumina Studio</span>
        </a>

        <nav
          aria-label="Studio modes"
          className="flex items-center gap-1 rounded-lg border border-white/10 bg-black/60 p-1 shrink-0"
        >
          <button
            type="button"
            onClick={() => setMode('refracted-text')}
            aria-current={mode === 'refracted-text' ? 'page' : undefined}
            className={`h-8 sm:h-7 rounded-md px-2.5 sm:px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
              mode === 'refracted-text'
                ? 'bg-white text-black'
                : 'text-zinc-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <span className="sm:hidden">Refracted</span>
            <span className="hidden sm:inline">Refracted Text</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('liquid-glass-logo')}
            aria-current={mode === 'liquid-glass-logo' ? 'page' : undefined}
            className={`h-8 sm:h-7 rounded-md px-2.5 sm:px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
              mode === 'liquid-glass-logo'
                ? 'bg-white text-black'
                : 'text-zinc-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <span className="sm:hidden">Logo</span>
            <span className="hidden sm:inline">Liquid Glass Logo</span>
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />
          {mode === 'refracted-text' ? (
            <button
              type="button"
              onClick={handleReplayRefracted}
              disabled={prefersReducedMotion}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-3 sm:px-3.5 text-xs font-semibold text-black transition-colors hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Replay</span>
            </button>
          ) : (
            <>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".svg,.png,.webp,.jpg,.jpeg,.gif,.avif,image/svg+xml,image/png,image/webp,image/jpeg,image/gif,image/avif"
                onChange={handleFileChange}
                className="sr-only"
                aria-hidden="true"
                tabIndex={-1}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-3 sm:px-3.5 text-xs font-semibold text-black transition-colors hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="sm:hidden">Upload</span>
                <span className="hidden sm:inline">Upload Image</span>
              </button>
            </>
          )}
        </div>
      </header>

      {mode === 'refracted-text' ? (
        <main
          className="flex-1 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px]"
          data-studio-mode="refracted-text"
          data-refracted-paused={refractedSpecs.paused ? 'true' : 'false'}
        >
          <section className="flex flex-col min-w-0">
            <div
              ref={refractedStageRef}
              aria-label="Refracted text stage"
              style={{ backgroundColor: refractedSpecs.stageBackground }}
              className="relative flex-1 min-h-[260px] sm:min-h-[480px] flex items-center justify-center transition-colors"
            >
              <RefractedTextExample specs={refractedSpecs} replayKey={refractedReplayKey} />
            </div>

            <div className="border-t border-white/10 bg-zinc-950 px-4 py-3.5 sm:px-6 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono font-medium text-zinc-200 truncate max-w-[180px]">
                    &ldquo;{refractedSpecs.text || 'PRO'}&rdquo;
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{refractedSpecs.fontWeight}w</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {refractedSpecs.intensity.toFixed(1)}× light
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {refractedSpecs.openingDuration.toFixed(1)}s pass
                  </span>
                </div>
                {prefersReducedMotion && (
                  <span className="text-zinc-400 whitespace-nowrap">Reduced motion active</span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleReplayRefracted}
                    disabled={prefersReducedMotion}
                    aria-label="Replay character lift and beam pass"
                    className="inline-flex h-11 sm:h-9 items-center gap-1.5 rounded-lg border border-white/14 bg-white/5 px-3 text-xs font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Replay Pass</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRefractedSpecChange('paused', !refractedSpecs.paused)}
                    disabled={prefersReducedMotion}
                    aria-label={refractedSpecs.paused ? 'Resume beam flow' : 'Pause beam flow'}
                    className="inline-flex h-11 sm:h-9 min-w-11 items-center justify-center gap-1.5 rounded-lg border border-white/14 bg-white/5 px-3 text-xs font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    {refractedSpecs.paused ? (
                      <>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Resume</span>
                      </>
                    ) : (
                      <>
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Pause</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setExportOpen(true)}
                    className="inline-flex h-11 sm:h-9 items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 text-xs font-medium text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Export Asset</span>
                  </button>
                </div>

                <div className="w-full sm:w-auto grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    aria-pressed={refractedSpecs.reveal}
                    onClick={() => handleRefractedSpecChange('reveal', !refractedSpecs.reveal)}
                    className={`h-11 sm:h-9 rounded-md border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
                      refractedSpecs.reveal
                        ? 'border-white bg-white text-black'
                        : 'border-white/14 bg-white/5 text-zinc-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    Lift
                  </button>
                  <button
                    type="button"
                    aria-pressed={refractedSpecs.animateBeam}
                    onClick={() =>
                      handleRefractedSpecChange('animateBeam', !refractedSpecs.animateBeam)
                    }
                    className={`h-11 sm:h-9 rounded-md border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
                      refractedSpecs.animateBeam
                        ? 'border-white bg-white text-black'
                        : 'border-white/14 bg-white/5 text-zinc-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    Animate Beam
                  </button>
                  <button
                    type="button"
                    aria-pressed={refractedSpecs.fixedBeam}
                    onClick={() =>
                      handleRefractedSpecChange('fixedBeam', !refractedSpecs.fixedBeam)
                    }
                    className={`h-11 sm:h-9 rounded-md border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
                      refractedSpecs.fixedBeam
                        ? 'border-white bg-white text-black'
                        : 'border-white/14 bg-white/5 text-zinc-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    Fixed Beam
                  </button>
                  <button
                    type="button"
                    aria-pressed={refractedSpecs.cursorMovesBeam}
                    onClick={() =>
                      handleRefractedSpecChange(
                        'cursorMovesBeam',
                        !refractedSpecs.cursorMovesBeam,
                      )
                    }
                    className={`h-11 sm:h-9 rounded-md border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
                      refractedSpecs.cursorMovesBeam
                        ? 'border-white bg-white text-black'
                        : 'border-white/14 bg-white/5 text-zinc-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    Cursor Steers
                  </button>
                </div>
              </div>
            </div>
          </section>

          <RefractedSpecInspector
            specs={refractedSpecs}
            activePreset={activeRefractedPreset}
            onApplyPreset={handleApplyRefractedPreset}
            onChange={handleRefractedSpecChange}
            onReset={handleResetRefractedSpecs}
            onCopyJsx={handleCopyRefractedJsx}
            onOpenExport={() => setExportOpen(true)}
            copied={refractedCopied}
          />
        </main>
      ) : (
        <main
          className="flex-1 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px]"
          data-studio-mode="liquid-glass-logo"
          data-stage-state={activeStage}
          data-active-asset={activeAsset.name}
        >
          <section className="flex flex-col min-w-0">
            <div
              ref={logoStageRef}
              aria-label="Liquid glass logo stage"
              style={{ backgroundColor: specs.background }}
              className={`relative flex-1 min-h-[480px] flex items-center justify-center px-4 py-6 transition-colors ${
                isDragging ? 'ring-2 ring-inset ring-white/50' : ''
              }`}
            >
              <div className="w-full max-w-3xl">
                <Example ref={logoRef} logo={activeAsset.src} specs={specs} />
              </div>

              {isDragging && (
                <div className="pointer-events-none absolute inset-4 rounded-xl border-2 border-dashed border-white/60 bg-black/70 flex items-center justify-center">
                  <p className="text-sm font-medium text-white">
                    Drop SVG, PNG, WebP, JPG, GIF, or AVIF to animate
                  </p>
                </div>
              )}
            </div>

            <div className="border-t border-white/10 bg-zinc-950 px-4 py-3.5 sm:px-6 flex flex-col gap-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-medium text-zinc-200 truncate max-w-[200px]">
                    {activeAsset.name}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{activeAsset.format}</span>
                  {activeAsset.dimensions && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {activeAsset.dimensions.width}×{activeAsset.dimensions.height}
                      </span>
                    </>
                  )}
                </div>
                {prefersReducedMotion && (
                  <span className="text-zinc-400 whitespace-nowrap">Reduced motion active</span>
                )}
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleReplay}
                    disabled={prefersReducedMotion}
                    aria-label="Replay entrance animation"
                    className="inline-flex h-11 sm:h-9 items-center gap-1.5 rounded-lg border border-white/14 bg-white/5 px-3 text-xs font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Replay</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    disabled={prefersReducedMotion}
                    aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
                    className="inline-flex h-11 sm:h-9 min-w-11 items-center justify-center gap-1.5 rounded-lg border border-white/14 bg-white/5 px-3 text-xs font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Play</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="order-last sm:order-none w-full sm:w-auto sm:flex-1 flex items-center gap-3 min-w-0">
                  <label htmlFor="studio-timeline-scrubber" className="sr-only">
                    Animation timeline
                  </label>
                  <input
                    id="studio-timeline-scrubber"
                    type="range"
                    min={0}
                    max={LOGO_STAGE_DURATION}
                    step={0.01}
                    value={currentTime}
                    onChange={(event) => handleSeek(Number.parseFloat(event.target.value))}
                    aria-label="Animation timeline"
                    className="h-2 w-full cursor-pointer accent-white bg-white/15 rounded-lg"
                  />
                  <span
                    className="font-mono text-xs text-zinc-300 tabular-nums whitespace-nowrap shrink-0"
                    data-testid="timeline-readout"
                  >
                    {formatTimeSeconds(currentTime)}
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0 overflow-x-auto">
                  {PHASE_MARKS.map((mark) => {
                    const isNear = Math.abs(currentTime - mark.time) < 0.08;
                    return (
                      <button
                        key={mark.id}
                        type="button"
                        onClick={() => handleSeek(mark.time)}
                        className={`h-11 sm:h-9 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
                          isNear
                            ? 'bg-white text-black'
                            : 'bg-white/5 text-zinc-300 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        {mark.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                <div
                  className="flex items-center gap-2 overflow-x-auto pb-0.5"
                  role="list"
                  aria-label="Input images"
                >
                  {assets.map((asset) => {
                    const selected = asset.id === activeAsset.id;
                    return (
                      <div key={asset.id} role="listitem" className="relative flex items-center shrink-0">
                        <button
                          type="button"
                          onClick={() => handleSelectAsset(asset)}
                          aria-label={`Select ${asset.name}`}
                          aria-pressed={selected}
                          className={`inline-flex h-11 items-center gap-2 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
                            selected
                              ? 'border-white bg-white/12 text-white'
                              : 'border-white/10 bg-black/50 text-zinc-300 hover:border-white/25 hover:text-white'
                          } ${asset.isUserAsset ? 'pr-8' : ''}`}
                        >
                          <span className="h-6 w-6 rounded bg-black border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
                            <img
                              src={asset.src}
                              alt=""
                              className="h-4 w-4 object-contain"
                              referrerPolicy="no-referrer"
                            />
                          </span>
                          <span className="max-w-[110px] truncate">{asset.name}</span>
                        </button>
                        {asset.isUserAsset && (
                          <button
                            type="button"
                            onClick={() => handleRemoveUserAsset(asset.id)}
                            aria-label={`Remove ${asset.name}`}
                            className="absolute right-1.5 inline-flex h-6 w-6 items-center justify-center rounded text-zinc-400 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex h-11 sm:h-9 items-center gap-1.5 rounded-lg border border-white/14 bg-white/5 px-3 text-xs font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add File</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPasteOpen(true)}
                    className="inline-flex h-11 sm:h-9 items-center gap-1.5 rounded-lg border border-white/14 bg-white/5 px-3 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white whitespace-nowrap shrink-0"
                  >
                    <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Paste SVG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportOpen(true)}
                    className="inline-flex h-11 sm:h-9 items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 text-xs font-medium text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Export Asset</span>
                  </button>
                </div>
              </div>

              {uploadError && (
                <p role="alert" className="text-xs text-red-400">
                  {uploadError}
                </p>
              )}
            </div>
          </section>

          <SpecInspector
            specs={specs}
            activePreset={activePreset}
            onApplyPreset={handleApplyPreset}
            onChange={handleSpecChange}
            onReset={handleResetSpecs}
            onCopyJsx={handleCopyJsx}
            onOpenExport={() => setExportOpen(true)}
            copied={copied}
          />
        </main>
      )}

      <PasteSvgDialog
        open={pasteOpen}
        onClose={() => setPasteOpen(false)}
        onSubmitSvg={(dataUrl, name) => addCustomAsset(dataUrl, name, 'SVG')}
      />

      <ExportAssetModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        assetInput={activeExportInput}
        getStageCanvas={getStageCanvas}
      />

      <OfflineIndicator />
    </div>
  );
}
