import {
  clampRefractedSpecs,
  generateRefractedTextJsx,
  type RefractedStudioSpecs,
} from './refractedSpecs';
import { generateLiquidGlassJsx, type StudioSpecs } from './specs';

export type ExportAssetInput =
  | {
      kind: 'liquid-glass-logo';
      name: string;
      sourceFormat: string;
      logoSrc: string;
      resolvedSvgMarkup?: string | null;
      specs: StudioSpecs;
      dimensions?: { width: number; height: number } | null;
    }
  | {
      kind: 'refracted-text';
      name: string;
      specs: RefractedStudioSpecs;
    };

export type ExportFormatId =
  | 'ai-prompt'
  | 'react-tsx'
  | 'html-css'
  | 'json-manifest'
  | 'css-tokens'
  | 'svg';

export type ExportOptions = {
  slug: string;
  embedInlineAsset: boolean;
  includeBackdrop: boolean;
  rasterDataUrl?: string | null;
};

export type ExportFormatMeta = {
  id: ExportFormatId;
  label: string;
  filenameSuffix: string;
  mimeType: string;
  description: string;
};

export const EXPORT_FORMATS: readonly ExportFormatMeta[] = [
  {
    id: 'ai-prompt',
    label: 'AI Prompt',
    filenameSuffix: '-ai-handoff.md',
    mimeType: 'text/markdown;charset=utf-8',
    description: 'Structured integration guide and specs formatted for AI coding assistants.',
  },
  {
    id: 'react-tsx',
    label: 'React TSX',
    filenameSuffix: '.tsx',
    mimeType: 'text/typescript;charset=utf-8',
    description: 'Typed React component wrapper with locked studio parameters and layout container.',
  },
  {
    id: 'html-css',
    label: 'HTML + CSS',
    filenameSuffix: '.html',
    mimeType: 'text/html;charset=utf-8',
    description: 'Self-contained HTML5 & CSS3 snippet with zero framework dependencies.',
  },
  {
    id: 'json-manifest',
    label: 'JSON Tokens',
    filenameSuffix: '-manifest.json',
    mimeType: 'application/json;charset=utf-8',
    description: 'Machine-readable design tokens, optical parameters, and integration metadata.',
  },
  {
    id: 'css-tokens',
    label: 'CSS Vars',
    filenameSuffix: '-tokens.css',
    mimeType: 'text/css;charset=utf-8',
    description: 'CSS custom properties and stage utility class for Tailwind or vanilla CSS.',
  },
  {
    id: 'svg',
    label: 'SVG Code',
    filenameSuffix: '.svg',
    mimeType: 'image/svg+xml;charset=utf-8',
    description: 'Scalable vector SVG representation ready for inline markup or asset files.',
  },
];

export function sanitizeAssetSlug(rawName: string, fallback = 'lumina-asset'): string {
  const withoutExt = rawName.replace(/\.[a-z0-9]+$/i, '');
  const slug = withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || fallback;
}

export function toPascalCase(slug: string, fallback = 'LuminaAsset'): string {
  const parts = slug
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1));
  const joined = parts.join('');
  if (!joined) return fallback;
  return /^[0-9]/.test(joined) ? `Asset${joined}` : joined;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function resolveRefractedColors(specs: RefractedStudioSpecs) {
  const isLight = specs.theme === 'light';
  return {
    topColor: specs.topColor === 'auto' ? (isLight ? '#1e293b' : '#e2e8f0') : specs.topColor,
    bottomColor: specs.bottomColor === 'auto' ? (isLight ? '#64748b' : '#475569') : specs.bottomColor,
    beamColor: specs.beamColor === 'auto' ? '#ffffff' : specs.beamColor,
    warmColor: specs.spectrumWarmColor === 'auto' ? '#f59e0b' : specs.spectrumWarmColor,
    middleColor: specs.spectrumMiddleColor === 'auto' ? '#f8fafc' : specs.spectrumMiddleColor,
    coolColor: specs.spectrumCoolColor === 'auto' ? '#60a5fa' : specs.spectrumCoolColor,
  };
}

function buildRefractedSvg(specs: RefractedStudioSpecs, includeBackdrop: boolean): string {
  const safe = clampRefractedSpecs(specs);
  const text = safe.text.trim() || 'PRO';
  const colors = resolveRefractedColors(safe);
  const chars = Array.from(text).length;
  const width = Math.max(480, Math.round(chars * 240 + 160));
  const height = 360;
  const fontSize = Math.round(Math.min(220, (safe.fontSizePx / 400) * 210));
  const letterSpacing = safe.letterSpacing === 'normal' ? '0em' : safe.letterSpacing;
  const beamY = Math.round(height * (1 - safe.beamPosition));

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escapeXml(text)}">`,
    `  <defs>`,
    `    <linearGradient id="lumina-glass-fill" x1="0%" y1="0%" x2="0%" y2="100%">`,
    `      <stop offset="0%" stop-color="${escapeXml(colors.topColor)}" stop-opacity="0.96" />`,
    `      <stop offset="48%" stop-color="${escapeXml(colors.beamColor)}" stop-opacity="0.98" />`,
    `      <stop offset="100%" stop-color="${escapeXml(colors.bottomColor)}" stop-opacity="0.88" />`,
    `    </linearGradient>`,
    `    <linearGradient id="lumina-spectrum-ray" x1="0%" y1="0%" x2="100%" y2="0%">`,
    `      <stop offset="0%" stop-color="${escapeXml(colors.warmColor)}" stop-opacity="0" />`,
    `      <stop offset="28%" stop-color="${escapeXml(colors.warmColor)}" stop-opacity="0.85" />`,
    `      <stop offset="50%" stop-color="${escapeXml(colors.middleColor)}" stop-opacity="1" />`,
    `      <stop offset="72%" stop-color="${escapeXml(colors.coolColor)}" stop-opacity="0.85" />`,
    `      <stop offset="100%" stop-color="${escapeXml(colors.coolColor)}" stop-opacity="0" />`,
    `    </linearGradient>`,
    `    <filter id="lumina-beam-blur" x="-10%" y="-80%" width="120%" height="260%">`,
    `      <feGaussianBlur stdDeviation="12" />`,
    `    </filter>`,
    `  </defs>`,
    ...(includeBackdrop
      ? [
          `  <rect width="${width}" height="${height}" fill="${escapeXml(safe.stageBackground)}" />`,
        ]
      : []),
    `  <rect x="40" y="${Math.max(0, beamY - 12)}" width="${width - 80}" height="24" rx="12" fill="url(#lumina-spectrum-ray)" opacity="${Math.min(0.9, safe.intensity * 0.45).toFixed(2)}" filter="url(#lumina-beam-blur)" />`,
    `  <text`,
    `    x="50%"`,
    `    y="54%"`,
    `    text-anchor="middle"`,
    `    dominant-baseline="middle"`,
    `    fill="url(#lumina-glass-fill)"`,
    `    font-family="${escapeXml(safe.fontFamily)}"`,
    `    font-weight="${safe.fontWeight}"`,
    `    font-size="${fontSize}"`,
    `    letter-spacing="${escapeXml(letterSpacing)}"`,
    `  >${escapeXml(text)}</text>`,
    `</svg>`,
  ].join('\n');
}

function buildLogoSvg(
  input: Extract<ExportAssetInput, { kind: 'liquid-glass-logo' }>,
  includeBackdrop: boolean,
): string {
  const { specs, resolvedSvgMarkup, logoSrc, name } = input;
  const size = Math.max(256, Math.round(specs.logoSize * 1.5));

  if (resolvedSvgMarkup && !includeBackdrop && !specs.tile) {
    return resolvedSvgMarkup.trim();
  }

  const artScale = Math.max(0.25, Math.min(0.95, specs.logoScale * specs.finalLogoScale));
  const tileSize = Math.round(size * 0.78);
  const tileOffset = Math.round((size - tileSize) / 2);
  const tileRadius = Math.round(tileSize * 0.24);
  const artSize = Math.round(tileSize * artScale);
  const artOffset = Math.round((size - artSize) / 2);

  const embeddedHref = resolvedSvgMarkup
    ? `data:image/svg+xml;utf8,${encodeURIComponent(resolvedSvgMarkup.trim())}`
    : logoSrc;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${escapeXml(name)}">`,
    `  <defs>`,
    `    <linearGradient id="lumina-tile-rim" x1="0%" y1="0%" x2="100%" y2="100%">`,
    `      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.34" />`,
    `      <stop offset="50%" stop-color="#ffffff" stop-opacity="0.06" />`,
    `      <stop offset="100%" stop-color="#93c5fd" stop-opacity="0.22" />`,
    `    </linearGradient>`,
    `  </defs>`,
    ...(includeBackdrop
      ? [`  <rect width="${size}" height="${size}" fill="${escapeXml(specs.background)}" />`]
      : []),
    ...(specs.tile
      ? [
          `  <rect x="${tileOffset}" y="${tileOffset}" width="${tileSize}" height="${tileSize}" rx="${tileRadius}" fill="${escapeXml(specs.tileColor)}" stroke="url(#lumina-tile-rim)" stroke-width="2" />`,
        ]
      : []),
    `  <image href="${escapeXml(embeddedHref)}" x="${artOffset}" y="${artOffset}" width="${artSize}" height="${artSize}" preserveAspectRatio="xMidYMid meet" />`,
    `</svg>`,
  ].join('\n');
}

export function buildCssTokens(input: ExportAssetInput, slug: string): string {
  if (input.kind === 'refracted-text') {
    const safe = clampRefractedSpecs(input.specs);
    const colors = resolveRefractedColors(safe);
    return [
      `/* Lumina Studio Design Tokens — ${slug} */`,
      `:root {`,
      `  --lumina-asset-name: "${slug}";`,
      `  --lumina-stage-bg: ${safe.stageBackground};`,
      `  --lumina-glass-top: ${colors.topColor};`,
      `  --lumina-glass-bottom: ${colors.bottomColor};`,
      `  --lumina-beam-color: ${colors.beamColor};`,
      `  --lumina-ray-warm: ${colors.warmColor};`,
      `  --lumina-ray-mid: ${colors.middleColor};`,
      `  --lumina-ray-cool: ${colors.coolColor};`,
      `  --lumina-font-family: ${safe.fontFamily};`,
      `  --lumina-font-weight: ${safe.fontWeight};`,
      `  --lumina-font-size: ${safe.fontSizePx}px;`,
      `  --lumina-intensity: ${Number(safe.intensity.toFixed(2))};`,
      `  --lumina-dispersion: ${Number(safe.dispersion.toFixed(2))};`,
      `  --lumina-opening-duration: ${Number(safe.openingDuration.toFixed(2))}s;`,
      `}`,
      ``,
      `.lumina-stage-${slug} {`,
      `  background-color: var(--lumina-stage-bg);`,
      `  container-type: inline-size;`,
      `  padding: 3rem;`,
      `  text-align: center;`,
      `}`,
    ].join('\n');
  }

  const { specs } = input;
  return [
    `/* Lumina Studio Design Tokens — ${slug} */`,
    `:root {`,
    `  --lumina-asset-name: "${slug}";`,
    `  --lumina-stage-bg: ${specs.background};`,
    `  --lumina-tile-color: ${specs.tileColor};`,
    `  --lumina-logo-color: ${specs.logoColor};`,
    `  --lumina-logo-size: ${specs.logoSize}px;`,
    `  --lumina-logo-scale: ${Number(specs.logoScale.toFixed(2))};`,
    `  --lumina-depth: ${Number(specs.depth.toFixed(2))};`,
    `  --lumina-dispersion: ${Number(specs.dispersion.toFixed(2))};`,
    `  --lumina-relief: ${Number(specs.relief.toFixed(2))};`,
    `  --lumina-caustics: ${Number(specs.caustics.toFixed(2))};`,
    `  --lumina-highlights: ${Number(specs.highlights.toFixed(2))};`,
    `  --lumina-bloom: ${Number(specs.bloom.toFixed(2))};`,
    `  --lumina-speed: ${Number(specs.speed.toFixed(2))};`,
    `}`,
    ``,
    `.lumina-stage-${slug} {`,
    `  background-color: var(--lumina-stage-bg);`,
    `  display: grid;`,
    `  place-items: center;`,
    `  min-height: 480px;`,
    `}`,
  ].join('\n');
}

export function buildJsonManifest(input: ExportAssetInput, options: ExportOptions): string {
  const componentName = toPascalCase(options.slug);

  if (input.kind === 'refracted-text') {
    const safe = clampRefractedSpecs(input.specs);
    const colors = resolveRefractedColors(safe);
    const manifest = {
      schema: 'lumina.asset-manifest/v1',
      kind: 'refracted-text',
      slug: options.slug,
      componentName,
      displayText: safe.text || 'PRO',
      palette: {
        theme: safe.theme,
        stageBackground: safe.stageBackground,
        topColor: colors.topColor,
        bottomColor: colors.bottomColor,
        beamColor: colors.beamColor,
        spectrum: [colors.warmColor, colors.middleColor, colors.coolColor],
      },
      typography: {
        fontFamily: safe.fontFamily,
        fontSizePx: safe.fontSizePx,
        fontWeight: safe.fontWeight,
        letterSpacing: safe.letterSpacing,
        extraBold: Number(safe.extraBold.toFixed(2)),
        fontHeight: Number(safe.fontHeight.toFixed(2)),
        cornerRounding: Number(safe.cornerRounding.toFixed(2)),
      },
      optics: {
        intensity: Number(safe.intensity.toFixed(2)),
        dispersion: Number(safe.dispersion.toFixed(2)),
        colorIntensity: Number(safe.colorIntensity.toFixed(2)),
        beamPosition: Number(safe.beamPosition.toFixed(2)),
        fixedBeam: safe.fixedBeam,
        cursorMovesBeam: safe.cursorMovesBeam,
      },
      motion: {
        reveal: safe.reveal,
        stagger: Number(safe.stagger.toFixed(2)),
        liftDuration: Number(safe.liftDuration.toFixed(2)),
        ease: safe.ease,
        beamFollowsLift: safe.beamFollowsLift,
        animateBeam: safe.animateBeam,
        openingDuration: Number(safe.openingDuration.toFixed(2)),
        duration: Number(safe.duration.toFixed(2)),
        paused: safe.paused,
      },
      integration: {
        requiresContainerTypeInlineSize: true,
        supportsReducedMotion: true,
        suggestedFiles: {
          component: `src/components/${componentName}.tsx`,
          tokens: `src/styles/${options.slug}-tokens.css`,
          vectorFallback: `public/assets/${options.slug}.svg`,
          rasterFallback: `public/assets/${options.slug}.png`,
          videoLoop: `public/assets/${options.slug}.webm`,
        },
      },
      specs: safe,
      ...(options.embedInlineAsset
        ? {
            svgMarkup: buildRefractedSvg(safe, options.includeBackdrop),
            ...(options.rasterDataUrl ? { rasterDataUrl: options.rasterDataUrl } : {}),
          }
        : {}),
    };
    return JSON.stringify(manifest, null, 2);
  }

  const resolvedLogoSrc = options.embedInlineAsset
    ? input.logoSrc
    : `./assets/${options.slug}.${input.sourceFormat.toLowerCase()}`;

  const manifest = {
    schema: 'lumina.asset-manifest/v1',
    kind: 'liquid-glass-logo',
    slug: options.slug,
    componentName,
    sourceName: input.name,
    sourceFormat: input.sourceFormat,
    dimensions: input.dimensions ?? null,
    palette: {
      theme: input.specs.theme,
      background: input.specs.background,
      tileColor: input.specs.tileColor,
      logoColor: input.specs.logoColor,
    },
    geometry: {
      logoSize: input.specs.logoSize,
      logoScale: Number(input.specs.logoScale.toFixed(2)),
      finalLogoScale: Number(input.specs.finalLogoScale.toFixed(2)),
      tile: input.specs.tile,
    },
    optics: {
      depth: Number(input.specs.depth.toFixed(2)),
      dispersion: Number(input.specs.dispersion.toFixed(2)),
      relief: Number(input.specs.relief.toFixed(2)),
      caustics: Number(input.specs.caustics.toFixed(2)),
      highlights: Number(input.specs.highlights.toFixed(2)),
      bloom: Number(input.specs.bloom.toFixed(2)),
      echoTint: Number(input.specs.echoTint.toFixed(2)),
      innerWallFocus: Number(input.specs.innerWallFocus.toFixed(2)),
    },
    motion: {
      speed: Number(input.specs.speed.toFixed(2)),
      delay: Number(input.specs.delay.toFixed(2)),
      loop: input.specs.loop,
      loopDelay: Number(input.specs.loopDelay.toFixed(2)),
    },
    integration: {
      logoSrc: resolvedLogoSrc,
      supportsReducedMotion: true,
      suggestedFiles: {
        component: `src/components/${componentName}.tsx`,
        tokens: `src/styles/${options.slug}-tokens.css`,
        vectorSource: `public/assets/${options.slug}.svg`,
        rasterFallback: `public/assets/${options.slug}.png`,
        videoLoop: `public/assets/${options.slug}.webm`,
      },
    },
    specs: input.specs,
    ...(options.embedInlineAsset
      ? {
          svgMarkup: buildLogoSvg(input, options.includeBackdrop),
          ...(options.rasterDataUrl ? { rasterDataUrl: options.rasterDataUrl } : {}),
        }
      : {}),
  };
  return JSON.stringify(manifest, null, 2);
}

export function buildReactTsx(input: ExportAssetInput, options: ExportOptions): string {
  const componentName = toPascalCase(options.slug);

  if (input.kind === 'refracted-text') {
    const jsxBody = generateRefractedTextJsx(input.specs)
      .split('\n')
      .map((line) => `    ${line}`)
      .join('\n');

    return [
      `import { RefractedText } from './refracted-text';`,
      ``,
      `export type ${componentName}Props = {`,
      `  className?: string;`,
      `};`,
      ``,
      `export function ${componentName}({ className }: ${componentName}Props) {`,
      `  return (`,
      `    <div className={className}>`,
      jsxBody,
      `    </div>`,
      `  );`,
      `}`,
    ].join('\n');
  }

  const effectiveSrc = options.embedInlineAsset
    ? input.resolvedSvgMarkup
      ? `data:image/svg+xml;utf8,${encodeURIComponent(input.resolvedSvgMarkup.trim())}`
      : input.logoSrc
    : `/assets/${options.slug}.${input.sourceFormat.toLowerCase()}`;

  const rawJsx = generateLiquidGlassJsx(effectiveSrc, input.specs)
    .replace(`logo="/your-logo.svg"`, `logo={ASSET_LOGO_SRC}`)
    .replace(`logo="${effectiveSrc}"`, `logo={ASSET_LOGO_SRC}`);

  const jsxBody = rawJsx
    .split('\n')
    .map((line) => `      ${line}`)
    .join('\n');

  return [
    `import { LiquidGlassLogo } from './liquid-glass-logo';`,
    ``,
    `const ASSET_LOGO_SRC = ${JSON.stringify(effectiveSrc)};`,
    ``,
    `export type ${componentName}Props = {`,
    `  logo?: string;`,
    `  className?: string;`,
    `};`,
    ``,
    `export function ${componentName}({ logo = ASSET_LOGO_SRC, className }: ${componentName}Props) {`,
    `  return (`,
    `    <div className={className}>`,
    jsxBody.replace('logo={ASSET_LOGO_SRC}', 'logo={logo}'),
    `    </div>`,
    `  );`,
    `}`,
  ].join('\n');
}

export function buildStandaloneHtml(input: ExportAssetInput, options: ExportOptions): string {
  const svgMarkup = buildSvgExport(input, options.includeBackdrop);
  const bg =
    input.kind === 'refracted-text' ? input.specs.stageBackground : input.specs.background;
  const title =
    input.kind === 'refracted-text'
      ? `${input.specs.text || 'PRO'} — Lumina Refracted Text`
      : `${input.name} — Lumina Liquid Glass Asset`;

  const visualBlock =
    options.embedInlineAsset && options.rasterDataUrl
      ? `<img src="${options.rasterDataUrl}" alt="${escapeXml(title)}" class="lumina-raster" />`
      : svgMarkup;

  return [
    `<!doctype html>`,
    `<html lang="en">`,
    `  <head>`,
    `    <meta charset="UTF-8" />`,
    `    <meta name="viewport" content="width=device-width, initial-scale=1.0" />`,
    `    <title>${escapeXml(title)}</title>`,
    `    <style>`,
    `      :root { color-scheme: dark; }`,
    `      * { box-sizing: border-box; }`,
    `      body {`,
    `        margin: 0;`,
    `        min-height: 100vh;`,
    `        display: grid;`,
    `        place-items: center;`,
    `        padding: 2rem;`,
    `        background: ${bg};`,
    `        font-family: system-ui, -apple-system, sans-serif;`,
    `      }`,
    `      .lumina-asset-frame {`,
    `        width: min(100%, 960px);`,
    `        display: flex;`,
    `        align-items: center;`,
    `        justify-content: center;`,
    `      }`,
    `      .lumina-asset-frame svg,`,
    `      .lumina-asset-frame .lumina-raster {`,
    `        width: 100%;`,
    `        height: auto;`,
    `        max-height: 75vh;`,
    `        object-fit: contain;`,
    `        display: block;`,
    `      }`,
    `    </style>`,
    `  </head>`,
    `  <body>`,
    `    <main class="lumina-asset-frame">`,
    `      ${visualBlock.split('\n').join('\n      ')}`,
    `    </main>`,
    `  </body>`,
    `</html>`,
  ].join('\n');
}

export function buildSvgExport(input: ExportAssetInput, includeBackdrop: boolean): string {
  if (input.kind === 'refracted-text') {
    return buildRefractedSvg(input.specs, includeBackdrop);
  }
  return buildLogoSvg(input, includeBackdrop);
}

export function buildAiPrompt(input: ExportAssetInput, options: ExportOptions): string {
  const componentName = toPascalCase(options.slug);
  const tsx = buildReactTsx(input, options);
  const css = buildCssTokens(input, options.slug);
  const manifest = buildJsonManifest(input, { ...options, embedInlineAsset: false });

  if (input.kind === 'refracted-text') {
    const safe = clampRefractedSpecs(input.specs);
    return [
      `# AI Integration Brief: ${componentName} (Refracted Text)`,
      ``,
      `Integrate this optical refracted typography asset into the target application using the exact component configuration and tokens below.`,
      ``,
      `## Asset Summary`,
      `- **Asset Type**: \`refracted-text\` (WebGL2 spectral glass typography)`,
      `- **Display Text**: \`${safe.text || 'PRO'}\``,
      `- **Theme & Backdrop**: \`${safe.theme}\` (\`${safe.stageBackground}\`)`,
      `- **Typography**: ${safe.fontWeight} weight, \`${safe.fontSizePx}px\` base size, font stack \`${safe.fontFamily}\``,
      `- **Optics**: intensity \`${safe.intensity.toFixed(2)}\`, dispersion \`${safe.dispersion.toFixed(2)}\`, colorIntensity \`${safe.colorIntensity.toFixed(2)}\``,
      ``,
      `## Integration Rules`,
      `1. The parent wrapper MUST declare \`containerType: 'inline-size'\` so responsive typography scaling works across viewports.`,
      `2. Keep \`<RefractedText />\` inside a container matching \`${safe.stageBackground}\` (or pass \`theme="auto"\` if supporting dynamic light/dark mode).`,
      `3. For zero-WebGL slots or emails/OpenGraph, use \`${options.slug}.svg\`, \`${options.slug}.png\`, or the rendered \`${options.slug}.webm\` / \`.mp4\` clip via \`<video autoPlay loop muted playsInline poster="/assets/${options.slug}.png" />\`.`,
      ``,
      `## React + TypeScript Component (\`src/components/${componentName}.tsx\`)`,
      `\`\`\`tsx`,
      tsx,
      `\`\`\``,
      ``,
      `## CSS Design Tokens (\`src/styles/${options.slug}-tokens.css\`)`,
      `\`\`\`css`,
      css,
      `\`\`\``,
      ``,
      `## Machine-Readable Manifest (\`${options.slug}-manifest.json\`)`,
      `\`\`\`json`,
      manifest,
      `\`\`\``,
    ].join('\n');
  }

  return [
    `# AI Integration Brief: ${componentName} (Liquid Glass Logo)`,
    ``,
    `Integrate this optical liquid glass logo asset into the target application using the exact component configuration, tokens, and source artwork below.`,
    ``,
    `## Asset Summary`,
    `- **Asset Type**: \`liquid-glass-logo\` (WebGL2 sphere-to-tile optical refraction)`,
    `- **Source Artwork**: \`${input.name}\` (${input.sourceFormat})`,
    `- **Stage Backdrop**: \`${input.specs.background}\` (theme: \`${input.specs.theme}\`, plate: ${input.specs.tile ? `enabled \`${input.specs.tileColor}\`` : 'disabled'})`,
    `- **Geometry**: \`${input.specs.logoSize}px\` plate, \`${input.specs.logoScale.toFixed(2)}x\` fit scale, \`${input.specs.finalLogoScale.toFixed(2)}x\` resting scale`,
    `- **Optics**: depth \`${input.specs.depth.toFixed(2)}\`, dispersion \`${input.specs.dispersion.toFixed(2)}\`, relief \`${input.specs.relief.toFixed(2)}\`, caustics \`${input.specs.caustics.toFixed(2)}\`, bloom \`${input.specs.bloom.toFixed(2)}\``,
    ``,
    `## Integration Rules`,
    `1. Place \`${options.slug}.svg\` (or the embedded data URI) in \`public/assets/\` if referencing by path, or keep \`ASSET_LOGO_SRC\` inline for zero-dependency bundling.`,
    `2. Use \`${options.slug}.png\` for static headers/favicons (\`192px\` / \`512px\`), or embed the exported \`${options.slug}.webm\` / \`.mp4\` motion clip with \`<video autoPlay loop muted playsInline poster="/assets/${options.slug}.png" />\`.`,
    `3. Preserve \`style={{ height: 480 }}\` or an explicit aspect container so the WebGL canvas sizes immediately on mount.`,
    ``,
    `## React + TypeScript Component (\`src/components/${componentName}.tsx\`)`,
    `\`\`\`tsx`,
    tsx,
    `\`\`\``,
    ``,
    `## CSS Design Tokens (\`src/styles/${options.slug}-tokens.css\`)`,
    `\`\`\`css`,
    css,
    `\`\`\``,
    ``,
    `## Machine-Readable Manifest (\`${options.slug}-manifest.json\`)`,
    `\`\`\`json`,
    manifest,
    `\`\`\``,
  ].join('\n');
}

export function generateExportContent(
  input: ExportAssetInput,
  format: ExportFormatId,
  options: ExportOptions,
): string {
  switch (format) {
    case 'ai-prompt':
      return buildAiPrompt(input, options);
    case 'react-tsx':
      return buildReactTsx(input, options);
    case 'html-css':
      return buildStandaloneHtml(input, options);
    case 'json-manifest':
      return buildJsonManifest(input, options);
    case 'css-tokens':
      return buildCssTokens(input, options.slug);
    case 'svg':
      return buildSvgExport(input, options.includeBackdrop);
  }
}
