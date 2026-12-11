import { useState } from 'react';
import { Check, Copy, Download, RotateCcw } from 'lucide-react';
import {
  REFRACTED_EASE_OPTIONS,
  REFRACTED_FONT_OPTIONS,
  REFRACTED_LETTER_SPACING_OPTIONS,
  REFRACTED_PRESETS,
  type RefractedPresetId,
  type RefractedStudioSpecs,
  type RefractedTheme,
} from '../lib/refractedSpecs';
import type { RefractedLiftEase } from './refracted-text';

type InspectorTab = 'optics' | 'motion' | 'typography' | 'colors';

type RefractedSpecInspectorProps = {
  specs: RefractedStudioSpecs;
  activePreset: RefractedPresetId | null;
  onApplyPreset: (presetId: RefractedPresetId) => void;
  onChange: <K extends keyof RefractedStudioSpecs>(
    key: K,
    value: RefractedStudioSpecs[K],
  ) => void;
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
  const decimals = step < 0.1 ? 2 : step < 1 ? 1 : 0;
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

type AutoColorFieldProps = {
  id: string;
  label: string;
  value: string;
  fallbackHex: string;
  onChange: (value: string) => void;
};

function AutoColorField({ id, label, value, fallbackHex, onChange }: AutoColorFieldProps) {
  const isAuto = value === 'auto';
  const pickerHex = /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallbackHex;

  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <label htmlFor={id} className="text-xs font-medium text-zinc-200">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(isAuto ? fallbackHex : 'auto')}
          aria-pressed={isAuto}
          className={`h-7 rounded-md border px-2 text-[11px] font-medium transition-colors whitespace-nowrap ${
            isAuto
              ? 'border-white bg-white text-black'
              : 'border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10'
          }`}
        >
          Auto
        </button>
        <input
          id={id}
          type="color"
          value={pickerHex}
          onChange={(event) => onChange(event.target.value)}
          className="h-7 w-9 cursor-pointer rounded border border-white/15 bg-transparent"
          aria-label={`${label} color picker`}
        />
      </div>
    </div>
  );
}

const TABS: readonly { id: InspectorTab; label: string }[] = [
  { id: 'optics', label: 'Optics' },
  { id: 'motion', label: 'Motion' },
  { id: 'typography', label: 'Type' },
  { id: 'colors', label: 'Colors' },
];

const BACKDROP_SWATCHES = [
  { label: 'Studio', value: '#050505', theme: 'dark' as RefractedTheme },
  { label: 'Pure Black', value: '#000000', theme: 'dark' as RefractedTheme },
  { label: 'Deep Slate', value: '#0b111e', theme: 'dark' as RefractedTheme },
  { label: 'Frost', value: '#e6e7eb', theme: 'light' as RefractedTheme },
];

export function RefractedSpecInspector({
  specs,
  activePreset,
  onApplyPreset,
  onChange,
  onReset,
  onCopyJsx,
  onOpenExport,
  copied,
}: RefractedSpecInspectorProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>('optics');

  return (
    <aside
      aria-label="Refracted text specifications"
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
        {REFRACTED_PRESETS.map((preset) => {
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

      <div className="px-5 py-3 border-b border-white/10 flex flex-col gap-1.5 bg-black/25">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="refracted-text-input" className="text-xs font-medium text-zinc-200">
            Display Text
          </label>
          <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
            {specs.text.length}/24
          </span>
        </div>
        <input
          id="refracted-text-input"
          type="text"
          maxLength={24}
          value={specs.text}
          onChange={(event) => onChange('text', event.target.value)}
          placeholder="PRO"
          className="h-9 w-full rounded-md border border-white/15 bg-black px-3 font-mono text-sm text-white tracking-wider focus:border-white focus:outline-none"
        />
      </div>

      <div
        role="tablist"
        aria-label="Refracted text categories"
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
              id="refracted-intensity"
              label="Light Intensity"
              value={specs.intensity}
              min={0}
              max={2.5}
              step={0.05}
              onChange={(value) => onChange('intensity', value)}
            />
            <SliderField
              id="refracted-dispersion"
              label="Spectral Dispersion"
              value={specs.dispersion}
              min={0}
              max={3}
              step={0.05}
              onChange={(value) => onChange('dispersion', value)}
            />
            <SliderField
              id="refracted-color-intensity"
              label="Spectrum Saturation"
              value={specs.colorIntensity}
              min={0}
              max={2}
              step={0.05}
              onChange={(value) => onChange('colorIntensity', value)}
            />
            <SliderField
              id="refracted-beam-position"
              label="Beam Elevation"
              value={specs.beamPosition}
              min={0}
              max={1}
              step={0.01}
              onChange={(value) => onChange('beamPosition', value)}
            />
            <div className="border-t border-white/10 pt-4 flex flex-col gap-3">
              <ToggleField
                id="refracted-fixed-beam"
                label="Fixed Beam"
                description="Hold crossbar at Beam Elevation until cursor steers"
                checked={specs.fixedBeam}
                onChange={(checked) => onChange('fixedBeam', checked)}
              />
              <ToggleField
                id="refracted-cursor-moves-beam"
                label="Cursor Moves Beam"
                description="Steer the entire beam vertically with the pointer"
                checked={specs.cursorMovesBeam}
                onChange={(checked) => onChange('cursorMovesBeam', checked)}
              />
            </div>
          </>
        )}

        {activeTab === 'motion' && (
          <>
            <ToggleField
              id="refracted-reveal"
              label="Character Lift"
              description="Rise characters upward into place without opacity fade"
              checked={specs.reveal}
              onChange={(checked) => onChange('reveal', checked)}
            />
            <SliderField
              id="refracted-lift-duration"
              label="Lift Duration"
              value={specs.liftDuration}
              min={0.2}
              max={4}
              step={0.05}
              unit="s"
              onChange={(value) => onChange('liftDuration', value)}
            />
            <SliderField
              id="refracted-stagger"
              label="Character Stagger"
              value={specs.stagger}
              min={0}
              max={1}
              step={0.05}
              unit="s"
              onChange={(value) => onChange('stagger', value)}
            />
            <div className="flex flex-col gap-1.5">
              <label htmlFor="refracted-ease" className="text-xs font-medium text-zinc-200">
                Lift Easing
              </label>
              <select
                id="refracted-ease"
                value={specs.ease}
                onChange={(event) => onChange('ease', event.target.value as RefractedLiftEase)}
                className="h-9 rounded-md border border-white/15 bg-black px-2.5 text-xs font-mono text-white focus:border-white focus:outline-none"
              >
                {REFRACTED_EASE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="border-t border-white/10 pt-4 flex flex-col gap-3">
              <ToggleField
                id="refracted-animate-beam"
                label="Animate Beam"
                description="Sweep light across the word; off holds settled light"
                checked={specs.animateBeam}
                onChange={(checked) => onChange('animateBeam', checked)}
              />
              <ToggleField
                id="refracted-beam-follows-lift"
                label="Beam Follows Lift"
                description="Move crossbar upward with each rising letter"
                checked={specs.beamFollowsLift}
                onChange={(checked) => onChange('beamFollowsLift', checked)}
              />
              <ToggleField
                id="refracted-paused"
                label="Pause Beam Flow"
                description="Freeze continuous light cycle while keeping interaction"
                checked={specs.paused}
                onChange={(checked) => onChange('paused', checked)}
              />
            </div>
            <div className="border-t border-white/10 pt-4 flex flex-col gap-4">
              <SliderField
                id="refracted-opening-duration"
                label="Opening Pass"
                value={specs.openingDuration}
                min={1}
                max={12}
                step={0.1}
                unit="s"
                onChange={(value) => onChange('openingDuration', value)}
              />
              <SliderField
                id="refracted-duration"
                label="Cycle Duration"
                value={specs.duration}
                min={3}
                max={24}
                step={0.2}
                unit="s"
                onChange={(value) => onChange('duration', value)}
              />
            </div>
          </>
        )}

        {activeTab === 'typography' && (
          <>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="refracted-font-family" className="text-xs font-medium text-zinc-200">
                Typeface
              </label>
              <select
                id="refracted-font-family"
                value={specs.fontFamily}
                onChange={(event) => onChange('fontFamily', event.target.value)}
                className="h-9 rounded-md border border-white/15 bg-black px-2.5 text-xs text-white focus:border-white focus:outline-none"
              >
                {REFRACTED_FONT_OPTIONS.map((option) => (
                  <option key={option.label} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <SliderField
              id="refracted-font-size"
              label="Font Size"
              value={specs.fontSizePx}
              min={120}
              max={520}
              step={8}
              unit="px"
              onChange={(value) => onChange('fontSizePx', value)}
            />
            <SliderField
              id="refracted-font-weight"
              label="Font Weight"
              value={specs.fontWeight}
              min={100}
              max={900}
              step={100}
              onChange={(value) => onChange('fontWeight', value)}
            />
            <SliderField
              id="refracted-extra-bold"
              label="Extra Bold Stroke"
              value={specs.extraBold}
              min={0}
              max={6}
              step={0.05}
              unit="%"
              onChange={(value) => onChange('extraBold', value)}
            />
            <SliderField
              id="refracted-font-height"
              label="Cap Height"
              value={specs.fontHeight}
              min={40}
              max={100}
              step={1}
              unit="%"
              onChange={(value) => onChange('fontHeight', value)}
            />
            <SliderField
              id="refracted-corner-rounding"
              label="Corner Rounding"
              value={specs.cornerRounding}
              min={0}
              max={8}
              step={0.25}
              unit="%"
              onChange={(value) => onChange('cornerRounding', value)}
            />
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="refracted-letter-spacing"
                className="text-xs font-medium text-zinc-200"
              >
                Letter Spacing
              </label>
              <select
                id="refracted-letter-spacing"
                value={specs.letterSpacing}
                onChange={(event) => onChange('letterSpacing', event.target.value)}
                className="h-9 rounded-md border border-white/15 bg-black px-2.5 text-xs text-white focus:border-white focus:outline-none"
              >
                {REFRACTED_LETTER_SPACING_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        {activeTab === 'colors' && (
          <>
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-zinc-200">Glass Theme</span>
              <div role="group" aria-label="Glass theme" className="grid grid-cols-3 gap-1.5">
                {(['dark', 'light', 'auto'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChange('theme', mode)}
                    className={`h-9 rounded-md border text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                      specs.theme === mode
                        ? 'border-white bg-white text-black'
                        : 'border-white/12 bg-white/5 text-zinc-300 hover:bg-white/10'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-white/10 pt-3 flex flex-col gap-2">
              <AutoColorField
                id="refracted-top-color"
                label="Upper Glass"
                value={specs.topColor}
                fallbackHex="#e2e8f0"
                onChange={(val) => onChange('topColor', val)}
              />
              <AutoColorField
                id="refracted-bottom-color"
                label="Lower Glass"
                value={specs.bottomColor}
                fallbackHex="#334155"
                onChange={(val) => onChange('bottomColor', val)}
              />
              <AutoColorField
                id="refracted-beam-color"
                label="Beam Color"
                value={specs.beamColor}
                fallbackHex="#ffffff"
                onChange={(val) => onChange('beamColor', val)}
              />
            </div>

            <div className="border-t border-white/10 pt-3 flex flex-col gap-2">
              <AutoColorField
                id="refracted-warm-color"
                label="Spectral Ray 1"
                value={specs.spectrumWarmColor}
                fallbackHex="#f59e0b"
                onChange={(val) => onChange('spectrumWarmColor', val)}
              />
              <AutoColorField
                id="refracted-middle-color"
                label="Spectral Ray 2"
                value={specs.spectrumMiddleColor}
                fallbackHex="#f8fafc"
                onChange={(val) => onChange('spectrumMiddleColor', val)}
              />
              <AutoColorField
                id="refracted-cool-color"
                label="Spectral Ray 3"
                value={specs.spectrumCoolColor}
                fallbackHex="#60a5fa"
                onChange={(val) => onChange('spectrumCoolColor', val)}
              />
            </div>

            <div className="border-t border-white/10 pt-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="refracted-stage-bg" className="text-xs font-medium text-zinc-200">
                  Stage Container
                </label>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-zinc-400">{specs.stageBackground}</span>
                  <input
                    id="refracted-stage-bg"
                    type="color"
                    value={specs.stageBackground}
                    onChange={(event) => {
                      const nextBg = event.target.value;
                      onChange('stageBackground', nextBg);
                      onChange('theme', nextBg.toLowerCase() === '#e6e7eb' ? 'light' : 'dark');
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
                      onChange('stageBackground', swatch.value);
                      onChange('theme', swatch.theme);
                    }}
                    className={`h-8 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap truncate px-1.5 ${
                      specs.stageBackground.toLowerCase() === swatch.value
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
      </div>

      <div className="border-t border-white/10 p-4 flex items-center justify-between gap-2 bg-black/50">
        <span className="text-xs text-zinc-500 font-mono tabular-nums truncate">
          {specs.fontWeight}w · {specs.intensity.toFixed(1)}× · {specs.openingDuration.toFixed(1)}s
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
