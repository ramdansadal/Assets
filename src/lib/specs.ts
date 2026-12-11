import { liquidGlassLogoDefaults } from '../../components/liquid-glass-logo-renderer';

export type StudioSpecs = {
  // Geometry
  logoSize: number;
  logoScale: number;
  finalLogoScale: number;
  tile: boolean;
  // Surface & color
  theme: 'dark' | 'light';
  logoColor: string;
  logoRelief: number;
  tileColor: string;
  background: string;
  // Optics
  depth: number;
  dispersion: number;
  relief: number;
  caustics: number;
  highlights: number;
  bloom: number;
  echoTint: number;
  innerWallFocus: number;
  // Timing
  speed: number;
  delay: number;
  loop: boolean;
  loopDelay: number;
};

export const DEFAULT_STUDIO_SPECS: StudioSpecs = {
  logoSize: liquidGlassLogoDefaults.logoSize,
  logoScale: liquidGlassLogoDefaults.logoScale,
  finalLogoScale: liquidGlassLogoDefaults.finalLogoScale,
  tile: liquidGlassLogoDefaults.tile,
  theme: 'dark',
  logoColor: 'original',
  logoRelief: liquidGlassLogoDefaults.logoRelief,
  tileColor: liquidGlassLogoDefaults.tileColor,
  background: '#000000',
  depth: liquidGlassLogoDefaults.depth,
  dispersion: liquidGlassLogoDefaults.dispersion,
  relief: liquidGlassLogoDefaults.relief,
  caustics: liquidGlassLogoDefaults.caustics,
  highlights: liquidGlassLogoDefaults.highlights,
  bloom: liquidGlassLogoDefaults.bloom,
  echoTint: liquidGlassLogoDefaults.echoTint,
  innerWallFocus: liquidGlassLogoDefaults.innerWallFocus,
  speed: liquidGlassLogoDefaults.speed,
  delay: liquidGlassLogoDefaults.delay,
  loop: false,
  loopDelay: liquidGlassLogoDefaults.loopDelay,
};

export type StudioPresetId = 'balanced' | 'high-prism' | 'minimal-glass' | 'light-frost';

export type StudioPreset = {
  id: StudioPresetId;
  label: string;
  patch: Partial<StudioSpecs>;
};

export const STUDIO_PRESETS: readonly StudioPreset[] = [
  {
    id: 'balanced',
    label: 'Balanced',
    patch: {
      theme: 'dark',
      tile: true,
      tileColor: '#060c18',
      background: '#000000',
      depth: 1.2,
      dispersion: 1,
      relief: 1,
      caustics: 1,
      highlights: 1,
      bloom: 0.55,
      echoTint: 0.5,
      innerWallFocus: 0,
    },
  },
  {
    id: 'high-prism',
    label: 'High Prism',
    patch: {
      theme: 'dark',
      tile: true,
      tileColor: '#050a14',
      background: '#000000',
      depth: 2.1,
      dispersion: 2.1,
      relief: 1.45,
      caustics: 1.65,
      highlights: 1.4,
      bloom: 0.85,
      echoTint: 0.7,
      innerWallFocus: 0.15,
    },
  },
  {
    id: 'minimal-glass',
    label: 'Minimal Glass',
    patch: {
      theme: 'dark',
      tile: false,
      background: '#000000',
      depth: 0.85,
      dispersion: 0.55,
      relief: 0.5,
      caustics: 0.65,
      highlights: 0.75,
      bloom: 0.25,
      echoTint: 0.25,
      innerWallFocus: 0.3,
    },
  },
  {
    id: 'light-frost',
    label: 'Light Frost',
    patch: {
      theme: 'light',
      tile: true,
      tileColor: '#e4e6ea',
      background: '#e2e2e5',
      depth: 1.15,
      dispersion: 0.9,
      relief: 0.9,
      caustics: 0.95,
      highlights: 1.1,
      bloom: 0.35,
      echoTint: 0.65,
      innerWallFocus: 0.75,
    },
  },
];

export type SampleLogoAsset = {
  id: string;
  name: string;
  format: string;
  src: string;
  defaultColor: string;
};

const hexMarkSvg = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><polygon points="60,10 104,35 104,85 60,110 16,85 16,35" fill="#f97316"/><polygon points="60,34 83,47 83,73 60,86 37,73 37,47" fill="#000000"/><circle cx="60" cy="60" r="10" fill="#ffffff"/></svg>',
)}`;

const waveMarkSvg = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect x="16" y="16" width="88" height="88" rx="26" fill="#38bdf8"/><path d="M32 68c10-18 18-18 28 0s18 18 28 0" stroke="#082f49" stroke-width="11" stroke-linecap="round" fill="none"/></svg>',
)}`;

const monoMonogramSvg = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path fill="#ffffff" d="M26 24h22v72H26zM58 24h36c11 0 18 7 18 18s-7 18-18 18H78v36H58V24Zm20 18v12h12c4 0 6-2 6-6s-2-6-6-6H78Z"/></svg>',
)}`;

const BASE_URL = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';

export const SAMPLE_LOGO_ASSETS: readonly SampleLogoAsset[] = [
  {
    id: 'default-mark',
    name: 'logo.svg',
    format: 'SVG',
    src: `${BASE_URL}logo.svg`,
    defaultColor: '#ffffff',
  },
  {
    id: 'amber-hex',
    name: 'prism-hex.svg',
    format: 'SVG',
    src: hexMarkSvg,
    defaultColor: 'original',
  },
  {
    id: 'sky-wave',
    name: 'aperture-wave.svg',
    format: 'SVG',
    src: waveMarkSvg,
    defaultColor: 'original',
  },
  {
    id: 'mono-glyph',
    name: 'monogram.svg',
    format: 'SVG',
    src: monoMonogramSvg,
    defaultColor: '#ffffff',
  },
];

export function applyPreset(current: StudioSpecs, presetId: StudioPresetId): StudioSpecs {
  const preset = STUDIO_PRESETS.find((item) => item.id === presetId);
  if (!preset) return current;
  return {
    ...current,
    ...preset.patch,
  };
}

export function svgMarkupToDataUrl(markup: string): { ok: true; dataUrl: string } | { ok: false; error: string } {
  const trimmed = markup.trim();
  if (!trimmed) {
    return { ok: false, error: 'Paste SVG markup before loading.' };
  }
  const hasSvgStart = /<svg[\s>]/i.test(trimmed);
  const hasSvgEnd = /<\/svg>/i.test(trimmed);
  if (!hasSvgStart || !hasSvgEnd) {
    return { ok: false, error: 'Markup must contain a valid <svg>...</svg> element.' };
  }
  const withXmlns = /xmlns\s*=/i.test(trimmed)
    ? trimmed
    : trimmed.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  return {
    ok: true,
    dataUrl: `data:image/svg+xml;utf8,${encodeURIComponent(withXmlns)}`,
  };
}

export function generateLiquidGlassJsx(logoSrc: string, specs: StudioSpecs): string {
  const safeLogo = logoSrc.startsWith('data:') ? '/your-logo.svg' : logoSrc;
  const lines: string[] = [
    `<LiquidGlassLogo`,
    `  logo="${safeLogo}"`,
    `  ending="logo"`,
    `  theme="${specs.theme}"`,
    `  logoSize={${specs.logoSize}}`,
    `  logoScale={${Number(specs.logoScale.toFixed(2))}}`,
    `  finalLogoScale={${Number(specs.finalLogoScale.toFixed(2))}}`,
    `  logoColor="${specs.logoColor}"`,
    `  tile={${specs.tile}}`,
    `  tileColor="${specs.tileColor}"`,
    `  background="${specs.background}"`,
    `  depth={${Number(specs.depth.toFixed(2))}}`,
    `  dispersion={${Number(specs.dispersion.toFixed(2))}}`,
    `  relief={${Number(specs.relief.toFixed(2))}}`,
    `  caustics={${Number(specs.caustics.toFixed(2))}}`,
    `  highlights={${Number(specs.highlights.toFixed(2))}}`,
    `  bloom={${Number(specs.bloom.toFixed(2))}}`,
    `  speed={${Number(specs.speed.toFixed(2))}}`,
  ];
  if (specs.loop) {
    lines.push(`  loop`);
    lines.push(`  loopDelay={${Number(specs.loopDelay.toFixed(2))}}`);
  }
  lines.push(`  style={{ height: 480 }}`);
  lines.push(`/>`);
  return lines.join('\n');
}
