import type { RefractedLiftEase } from '../components/refracted-text';

export type RefractedTheme = 'dark' | 'light' | 'auto';

export type RefractedStudioSpecs = {
  text: string;
  theme: RefractedTheme;
  topColor: string;
  bottomColor: string;
  beamColor: string;
  spectrumWarmColor: string;
  spectrumMiddleColor: string;
  spectrumCoolColor: string;
  reveal: boolean;
  stagger: number;
  liftDuration: number;
  ease: RefractedLiftEase;
  beamFollowsLift: boolean;
  animateBeam: boolean;
  openingDuration: number;
  duration: number;
  intensity: number;
  dispersion: number;
  colorIntensity: number;
  beamPosition: number;
  fixedBeam: boolean;
  paused: boolean;
  cursorMovesBeam: boolean;
  fontSizePx: number;
  fontFamily: string;
  fontWeight: number;
  letterSpacing: string;
  extraBold: number;
  fontHeight: number;
  cornerRounding: number;
  stageBackground: string;
};

export const REFRACTED_EASE_OPTIONS: readonly { value: RefractedLiftEase; label: string }[] = [
  { value: 'power4.out', label: 'power4.out' },
  { value: 'power3.out', label: 'power3.out' },
  { value: 'power2.out', label: 'power2.out' },
  { value: 'power1.out', label: 'power1.out' },
  { value: 'expo.out', label: 'expo.out' },
  { value: 'sine.out', label: 'sine.out' },
  { value: 'sine.inOut', label: 'sine.inOut' },
  { value: 'none', label: 'none (linear)' },
];

export const REFRACTED_FONT_OPTIONS: readonly { label: string; value: string }[] = [
  {
    label: 'Square Display',
    value: "'ReactDrops Square Display', 'Arial Black', sans-serif",
  },
  {
    label: 'Librestile',
    value: "'ReactDrops Librestile', 'Arial Black', sans-serif",
  },
  {
    label: 'Plus Jakarta Sans',
    value: "'Plus Jakarta Sans', sans-serif",
  },
];

export const REFRACTED_LETTER_SPACING_OPTIONS: readonly { label: string; value: string }[] = [
  { label: 'Normal', value: 'normal' },
  { label: 'Tight (-0.04em)', value: '-0.04em' },
  { label: 'Wide (0.04em)', value: '0.04em' },
  { label: 'Display (0.1em)', value: '0.1em' },
];

export const DEFAULT_REFRACTED_SPECS: RefractedStudioSpecs = {
  text: 'PRO',
  theme: 'dark',
  topColor: 'auto',
  bottomColor: 'auto',
  beamColor: 'auto',
  spectrumWarmColor: 'auto',
  spectrumMiddleColor: 'auto',
  spectrumCoolColor: 'auto',
  reveal: true,
  stagger: 0.55,
  liftDuration: 1.75,
  ease: 'power4.out',
  beamFollowsLift: false,
  animateBeam: true,
  openingDuration: 6.9,
  duration: 13.2,
  intensity: 1.2,
  dispersion: 1,
  colorIntensity: 1,
  beamPosition: 0.5,
  fixedBeam: false,
  paused: false,
  cursorMovesBeam: false,
  fontSizePx: 400,
  fontFamily: "'ReactDrops Square Display', 'Arial Black', sans-serif",
  fontWeight: 900,
  letterSpacing: 'normal',
  extraBold: 2.25,
  fontHeight: 80,
  cornerRounding: 1,
  stageBackground: '#050505',
};

export type RefractedPresetId = 'pro-bold' | 'pro-medium' | 'static-flow' | 'light-prism';

export type RefractedPreset = {
  id: RefractedPresetId;
  label: string;
  patch: Partial<RefractedStudioSpecs>;
};

export const REFRACTED_PRESETS: readonly RefractedPreset[] = [
  {
    id: 'pro-bold',
    label: 'PRO · 900 Bold',
    patch: {
      theme: 'dark',
      stageBackground: '#050505',
      reveal: true,
      stagger: 0.55,
      liftDuration: 1.75,
      ease: 'power4.out',
      beamFollowsLift: false,
      animateBeam: true,
      openingDuration: 6.9,
      duration: 13.2,
      intensity: 1.2,
      dispersion: 1,
      colorIntensity: 1,
      beamPosition: 0.5,
      fixedBeam: false,
      paused: false,
      cursorMovesBeam: false,
      fontSizePx: 400,
      fontWeight: 900,
      extraBold: 2.25,
      fontHeight: 80,
      cornerRounding: 1,
    },
  },
  {
    id: 'pro-medium',
    label: 'PRO · 500 Medium',
    patch: {
      theme: 'dark',
      stageBackground: '#050505',
      reveal: true,
      stagger: 0.55,
      liftDuration: 1.75,
      ease: 'power4.out',
      beamFollowsLift: false,
      animateBeam: true,
      openingDuration: 4.8,
      duration: 13.2,
      intensity: 0.6,
      dispersion: 1,
      colorIntensity: 1,
      beamPosition: 0.5,
      fixedBeam: false,
      paused: false,
      cursorMovesBeam: false,
      fontSizePx: 400,
      fontWeight: 500,
      extraBold: 2.25,
      fontHeight: 80,
      cornerRounding: 1,
    },
  },
  {
    id: 'static-flow',
    label: 'Static Flow',
    patch: {
      theme: 'dark',
      stageBackground: '#050505',
      reveal: false,
      animateBeam: true,
      openingDuration: 6.9,
      duration: 13.2,
      intensity: 1.2,
      dispersion: 1,
      colorIntensity: 1,
      fixedBeam: false,
      paused: false,
      fontWeight: 900,
      extraBold: 2.25,
      fontHeight: 80,
      cornerRounding: 1,
    },
  },
  {
    id: 'light-prism',
    label: 'Light Glass',
    patch: {
      theme: 'light',
      stageBackground: '#e6e7eb',
      reveal: true,
      animateBeam: true,
      openingDuration: 6.2,
      duration: 13.2,
      intensity: 1.1,
      dispersion: 1.35,
      colorIntensity: 1.15,
      fixedBeam: false,
      paused: false,
      fontWeight: 900,
      extraBold: 2.25,
      fontHeight: 80,
      cornerRounding: 1,
    },
  },
];

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function clampRefractedSpecs(specs: RefractedStudioSpecs): RefractedStudioSpecs {
  return {
    ...specs,
    text: specs.text.slice(0, 24),
    stagger: clampNumber(specs.stagger, 0, 1),
    liftDuration: clampNumber(specs.liftDuration, 0.1, 5),
    openingDuration: clampNumber(specs.openingDuration, 0.5, 15),
    duration: clampNumber(specs.duration, 2, 30),
    intensity: clampNumber(specs.intensity, 0, 3),
    dispersion: clampNumber(specs.dispersion, 0, 3),
    colorIntensity: clampNumber(specs.colorIntensity, 0, 2),
    beamPosition: clampNumber(specs.beamPosition, 0, 1),
    fontSizePx: Math.round(clampNumber(specs.fontSizePx, 80, 600)),
    fontWeight: Math.round(clampNumber(specs.fontWeight, 100, 900) / 100) * 100,
    extraBold: clampNumber(specs.extraBold, 0, 6),
    fontHeight: clampNumber(specs.fontHeight, 40, 100),
    cornerRounding: clampNumber(specs.cornerRounding, 0, 8),
  };
}

export function applyRefractedPreset(
  current: RefractedStudioSpecs,
  presetId: RefractedPresetId,
): RefractedStudioSpecs {
  const preset = REFRACTED_PRESETS.find((item) => item.id === presetId);
  if (!preset) return current;
  return clampRefractedSpecs({
    ...current,
    ...preset.patch,
  });
}

function formatNum(value: number): number {
  return Number(value.toFixed(2));
}

export function generateRefractedTextJsx(specs: RefractedStudioSpecs): string {
  const safe = clampRefractedSpecs(specs);
  const safeText = JSON.stringify(safe.text || 'PRO');
  const lines = [
    `<div style={{ background: '${safe.stageBackground}', padding: '3rem', containerType: 'inline-size' }}>`,
    `  <RefractedText`,
    `    text={${safeText}}`,
    `    theme={"${safe.theme}"}`,
    `    topColor={"${safe.topColor}"}`,
    `    bottomColor={"${safe.bottomColor}"}`,
    `    beamColor={"${safe.beamColor}"}`,
    `    spectrumWarmColor={"${safe.spectrumWarmColor}"}`,
    `    spectrumMiddleColor={"${safe.spectrumMiddleColor}"}`,
    `    spectrumCoolColor={"${safe.spectrumCoolColor}"}`,
    `    reveal={${safe.reveal}}`,
    `    stagger={${formatNum(safe.stagger)}}`,
    `    liftDuration={${formatNum(safe.liftDuration)}}`,
    `    ease={"${safe.ease}"}`,
    `    beamFollowsLift={${safe.beamFollowsLift}}`,
    `    animateBeam={${safe.animateBeam}}`,
    `    openingDuration={${formatNum(safe.openingDuration)}}`,
    `    duration={${formatNum(safe.duration)}}`,
    `    intensity={${formatNum(safe.intensity)}}`,
    `    dispersion={${formatNum(safe.dispersion)}}`,
    `    colorIntensity={${formatNum(safe.colorIntensity)}}`,
    `    beamPosition={${formatNum(safe.beamPosition)}}`,
    `    fixedBeam={${safe.fixedBeam}}`,
    `    paused={${safe.paused}}`,
    `    cursorMovesBeam={${safe.cursorMovesBeam}}`,
    `    fontSize={"${safe.fontSizePx}px"}`,
    `    fontFamily={${JSON.stringify(safe.fontFamily)}}`,
    `    fontWeight={${safe.fontWeight}}`,
    `    letterSpacing={"${safe.letterSpacing}"}`,
    `    extraBold={${formatNum(safe.extraBold)}}`,
    `    fontHeight={${formatNum(safe.fontHeight)}}`,
    `    cornerRounding={${formatNum(safe.cornerRounding)}}`,
    `  />`,
    `</div>`,
  ];
  return lines.join('\n');
}
