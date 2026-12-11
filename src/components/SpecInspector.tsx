import { useState } from 'react';
import { Check, Copy, Download, RotateCcw } from 'lucide-react';
import {
  DEFAULT_STUDIO_SPECS,
  STUDIO_PRESETS,
  type StudioPresetId,
  type StudioSpecs,
} from '../lib/specs';

type InspectorTab = 'optics' | 'geometry' | 'surface' | 'timing';

type SpecInspectorProps = {
  specs: StudioSpecs;
  activePreset: StudioPresetId | null;
  onApplyPreset: (presetId: StudioPresetId) => void;
  onChange: <K extends keyof StudioSpecs>(key: K, value: StudioSpecs[K]) => void;
  onReset: () => void;
  onCopyJsx: () => void;
  onOpenExport: () => void;
  copied: boolean;
};

type SliderFieldProps = {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (value: number) => void;
};

function SliderField({ id, label, value, min, max, step, unit = '', onChange }: SliderFieldProps) {
  const decimals = step < 0.1 ? 2 : step < 1 ? 2 : 0;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-zinc-200">
          {label}
        </label>
        <span className="font-mono text-xs text-zinc-400 tabular-nums">
          {value.toFixed(decimals)}
          {unit}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number.parseFloat(event.target.value))}
        className="h-1.5 w-full cursor-pointer accent-white bg-white/15 rounded-lg"
      />
    </div>
  );
}

type ToggleFieldProps = {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

function ToggleField({ id, label, description, checked, onChange }: ToggleFieldProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <div className="min-w-0">
        <label htmlFor={id} className="block text-xs font-medium text-zinc-200">
          {label}
        </label>
        <p className="text-xs text-zinc-500">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`inline-flex h-8 min-w-14 items-center justify-center rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
          checked
            ? 'border-white bg-white text-black'
            : 'border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10'
        }`}
      >
        {checked ? 'On' : 'Off'}
      </button>
    </div>
  );
}

const TABS: readonly { id: InspectorTab; label: string }[] = [
  { id: 'optics', label: 'Optics' },
  { id: 'geometry', label: 'Geometry' },
  { id: 'surface', label: 'Surface' },
  { id: 'timing', label: 'Timing' },
];

const BACKDROP_SWATCHES = [
  { label: 'Pure Black', value: '#000000' },
  { label: 'Obsidian', value: '#0a0a0e' },
  { label: 'Deep Slate', value: '#0f172a' },
  { label: 'Studio Frost', value: '#e2e2e5' },
];

export function SpecInspector({
  specs,
  activePreset,
  onApplyPreset,
  onChange,
  onReset,
  onCopyJsx,
  onOpenExport,
  copied,
}: SpecInspectorProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>('optics');

  const isCustomLogoColor = specs.logoColor !== 'original';

  return (
    <aside
      aria-label="Animation specifications"
      className="w-full lg:w-[380px] shrink-0 border-t lg:border-t-0 lg:border-l border-white/10 bg-zinc-950 flex flex-col"
    >
      <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-white tracking-tight">Specifications</h2>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/12 bg-white/5 px-2.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      <div className="px-4 py-2.5 border-b border-white/10 grid grid-cols-2 gap-1.5">
        {STUDIO_PRESETS.map((preset) => {
          const isSelected = activePreset === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPreset(preset.id)}
              className={`h-9 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap truncate ${
                isSelected
                  ? 'bg-white text-black'
                  : 'bg-white/5 text-zinc-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <div
        role="tablist"
        aria-label="Specification categories"
        className="grid grid-cols-4 gap-1 px-4 py-2.5 border-b border-white/10 bg-black/40"
      >
        {TABS.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={`h-10 sm:h-8 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                selected
                  ? 'bg-white text-black'
                  : 'text-zinc-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-5 flex flex-col gap-5">
        {activeTab === 'optics' && (
          <>
            <SliderField
              id="spec-depth"
              label="Optical Depth"
              value={specs.depth}
              min={0}
              max={3}
              step={0.05}
              onChange={(value) => onChange('depth', value)}
            />
            <SliderField
              id="spec-dispersion"
              label="Chromatic Dispersion"
              value={specs.dispersion}
              min={0}
              max={2.5}
              step={0.05}
              onChange={(value) => onChange('dispersion', value)}
            />
            <SliderField
              id="spec-relief"
              label="Bevel Relief"
              value={specs.relief}
              min={0}
              max={2}
              step={0.05}
              onChange={(value) => onChange('relief', value)}
            />
            <SliderField
              id="spec-caustics"
              label="Caustics"
              value={specs.caustics}
              min={0}
              max={2.5}
              step={0.05}
              onChange={(value) => onChange('caustics', value)}
            />
            <SliderField
              id="spec-highlights"
              label="Specular Highlights"
              value={specs.highlights}
              min={0}
              max={2.5}
              step={0.05}
              onChange={(value) => onChange('highlights', value)}
            />
            <SliderField
              id="spec-bloom"
              label="Edge Bloom"
              value={specs.bloom}
              min={0}
              max={1.5}
              step={0.05}
              onChange={(value) => onChange('bloom', value)}
            />
            <SliderField
              id="spec-echo-tint"
              label="Echo Rim Tint"
              value={specs.echoTint}
              min={0}
              max={1}
              step={0.05}
              onChange={(value) => onChange('echoTint', value)}
            />
            <SliderField
              id="spec-inner-wall"
              label="Inner Wall Focus"
              value={specs.innerWallFocus}
              min={0}
              max={1}
              step={0.05}
              onChange={(value) => onChange('innerWallFocus', value)}
            />
          </>
        )}

        {activeTab === 'geometry' && (
          <>
            <SliderField
              id="spec-logo-size"
              label="Lens Plate Size"
              value={specs.logoSize}
              min={120}
              max={420}
              step={4}
              unit="px"
              onChange={(value) => onChange('logoSize', value)}
            />
            <SliderField
              id="spec-logo-scale"
              label="Logo Fit Inside Plate"
              value={specs.logoScale}
              min={0.3}
              max={0.95}
              step={0.01}
              unit="×"
              onChange={(value) => onChange('logoScale', value)}
            />
            <SliderField
              id="spec-final-scale"
              label="Resting Final Scale"
              value={specs.finalLogoScale}
              min={0.5}
              max={1}
              step={0.01}
              unit="×"
              onChange={(value) => onChange('finalLogoScale', value)}
            />
            <div className="border-t border-white/10 pt-4">
              <ToggleField
                id="spec-tile"
                label="Glass Icon Plate"
                description="Show the superellipse glass tile around the artwork"
                checked={specs.tile}
                onChange={(checked) => onChange('tile', checked)}
              />
            </div>
          </>
        )}

        {activeTab === 'surface' && (
          <>
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-zinc-200">Artwork Color Mode</span>
              <div
                role="group"
                aria-label="Artwork color mode"
                className="grid grid-cols-3 gap-1.5"
              >
                <button
                  type="button"
                  onClick={() => onChange('logoColor', 'original')}
                  className={`h-10 sm:h-8 rounded-md border text-xs font-medium transition-colors whitespace-nowrap ${
                    specs.logoColor === 'original'
                      ? 'border-white bg-white text-black'
                      : 'border-white/12 bg-white/5 text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  Original
                </button>
                <button
                  type="button"
                  onClick={() => onChange('logoColor', '#ffffff')}
                  className={`h-10 sm:h-8 rounded-md border text-xs font-medium transition-colors whitespace-nowrap ${
                    specs.logoColor === '#ffffff'
                      ? 'border-white bg-white text-black'
                      : 'border-white/12 bg-white/5 text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  White
                </button>
                <button
                  type="button"
                  onClick={() => onChange('logoColor', '#09111b')}
                  className={`h-10 sm:h-8 rounded-md border text-xs font-medium transition-colors whitespace-nowrap ${
                    specs.logoColor === '#09111b'
                      ? 'border-white bg-white text-black'
                      : 'border-white/12 bg-white/5 text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  Dark Ink
                </button>
              </div>
              {isCustomLogoColor && (
                <div className="flex items-center justify-between gap-3 pt-1">
                  <label htmlFor="spec-logo-color-picker" className="text-xs text-zinc-400">
                    Custom Tint
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-zinc-400">{specs.logoColor}</span>
                    <input
                      id="spec-logo-color-picker"
                      type="color"
                      value={specs.logoColor}
                      onChange={(event) => onChange('logoColor', event.target.value)}
                      className="h-7 w-9 cursor-pointer rounded border border-white/15 bg-transparent"
                    />
                  </div>
                </div>
              )}
            </div>

            {isCustomLogoColor && (
              <SliderField
                id="spec-logo-relief"
                label="Silhouette Relief Shading"
                value={specs.logoRelief}
                min={0}
                max={1}
                step={0.05}
                onChange={(value) => onChange('logoRelief', value)}
              />
            )}

            <div className="border-t border-white/10 pt-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="spec-tile-color" className="text-xs font-medium text-zinc-200">
                  Glass Plate Color
                </label>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-zinc-400">{specs.tileColor}</span>
                  <input
                    id="spec-tile-color"
                    type="color"
                    value={specs.tileColor}
                    onChange={(event) => onChange('tileColor', event.target.value)}
                    className="h-7 w-9 cursor-pointer rounded border border-white/15 bg-transparent"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-white/10 pt-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="spec-bg-color" className="text-xs font-medium text-zinc-200">
                  Stage Background
                </label>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-zinc-400">{specs.background}</span>
                  <input
                    id="spec-bg-color"
                    type="color"
                    value={specs.background}
                    onChange={(event) => {
                      const nextBg = event.target.value;
                      onChange('background', nextBg);
                      onChange('theme', nextBg.toLowerCase() === '#e2e2e5' ? 'light' : 'dark');
                    }}
                    className="h-7 w-9 cursor-pointer rounded border border-white/15 bg-transparent"
                  />
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {BACKDROP_SWATCHES.map((swatch) => (
                  <button
                    key={swatch.value}
                    type="button"
                    onClick={() => {
                      onChange('background', swatch.value);
                      onChange('theme', swatch.value === '#e2e2e5' ? 'light' : 'dark');
                    }}
                    className={`h-8 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap truncate px-1.5 ${
                      specs.background.toLowerCase() === swatch.value
                        ? 'border-white bg-white/15 text-white'
                        : 'border-white/12 bg-white/5 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {swatch.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === 'timing' && (
          <>
            <SliderField
              id="spec-speed"
              label="Playback Speed"
              value={specs.speed}
              min={0.25}
              max={2.5}
              step={0.05}
              unit="×"
              onChange={(value) => onChange('speed', value)}
            />
            <SliderField
              id="spec-delay"
              label="Start Delay"
              value={specs.delay}
              min={0}
              max={2}
              step={0.05}
              unit="s"
              onChange={(value) => onChange('delay', value)}
            />
            <div className="border-t border-white/10 pt-4 flex flex-col gap-4">
              <ToggleField
                id="spec-loop"
                label="Loop Sequence"
                description="Automatically restart after the finished logo holds"
                checked={specs.loop}
                onChange={(checked) => onChange('loop', checked)}
              />
              {specs.loop && (
                <SliderField
                  id="spec-loop-delay"
                  label="Hold Before Loop"
                  value={specs.loopDelay}
                  min={0.2}
                  max={5}
                  step={0.1}
                  unit="s"
                  onChange={(value) => onChange('loopDelay', value)}
                />
              )}
            </div>
          </>
        )}
      </div>

      <div className="border-t border-white/10 p-4 flex items-center justify-between gap-2 bg-black/50">
        <span className="text-xs text-zinc-500 font-mono tabular-nums truncate">
          {specs.logoSize}px · {specs.speed.toFixed(2)}×
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCopyJsx}
            className="inline-flex h-10 sm:h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy JSX</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenExport}
            className="inline-flex h-10 sm:h-9 items-center gap-1.5 rounded-lg bg-white px-3.5 text-xs font-semibold text-black transition-colors hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export</span>
          </button>
        </div>
      </div>
    </aside>
  );
}

export { DEFAULT_STUDIO_SPECS };
