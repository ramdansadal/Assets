import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXPORT_FORMATS,
  generateExportContent,
  sanitizeAssetSlug,
  toPascalCase,
  type ExportAssetInput,
} from './exportEngine';
import { DEFAULT_REFRACTED_SPECS } from './refractedSpecs';
import { DEFAULT_STUDIO_SPECS } from './specs';
import {
  VIDEO_RESOLUTIONS,
  generateVideoUsageSnippet,
  resolveVideoClipDuration,
} from './videoExport';
import { buildZipArchive, crc32 } from './zipBuilder';

test('sanitizeAssetSlug and toPascalCase produce clean identifiers', () => {
  assert.equal(sanitizeAssetSlug('Prism Hex.svg'), 'prism-hex');
  assert.equal(sanitizeAssetSlug('2026 Hero!'), '2026-hero');
  assert.equal(sanitizeAssetSlug('   ', 'fallback'), 'fallback');

  assert.equal(toPascalCase('prism-hex'), 'PrismHex');
  assert.equal(toPascalCase('2026-hero'), 'Asset2026Hero');
});

test('exportEngine generates all 6 AI-ready formats for refracted-text', () => {
  const input: ExportAssetInput = {
    kind: 'refracted-text',
    name: 'AURORA',
    specs: {
      ...DEFAULT_REFRACTED_SPECS,
      text: 'AURORA',
      stageBackground: '#050505',
    },
  };
  const opts = {
    slug: 'lumina-aurora',
    embedInlineAsset: true,
    includeBackdrop: true,
    rasterDataUrl: null,
  };

  for (const meta of EXPORT_FORMATS) {
    const out = generateExportContent(input, meta.id, opts);
    assert.ok(out.length > 40, `Expected non-empty output for ${meta.id}`);
  }

  const prompt = generateExportContent(input, 'ai-prompt', opts);
  assert.ok(prompt.includes('containerType: \'inline-size\''));
  assert.ok(prompt.includes('AURORA'));

  const manifest = JSON.parse(generateExportContent(input, 'json-manifest', opts)) as {
    schema: string;
    kind: string;
    componentName: string;
    svgMarkup?: string;
  };
  assert.equal(manifest.schema, 'lumina.asset-manifest/v1');
  assert.equal(manifest.kind, 'refracted-text');
  assert.equal(manifest.componentName, 'LuminaAurora');
  assert.ok(manifest.svgMarkup?.includes('<svg'));

  const svg = generateExportContent(input, 'svg', opts);
  assert.ok(svg.includes('<text'));
  assert.ok(svg.includes('>AURORA</text>'));
});

test('exportEngine generates all 6 AI-ready formats for liquid-glass-logo with inline SVG', () => {
  const rawSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg>';
  const input: ExportAssetInput = {
    kind: 'liquid-glass-logo',
    name: 'prism-mark.svg',
    sourceFormat: 'SVG',
    logoSrc: `data:image/svg+xml;utf8,${encodeURIComponent(rawSvg)}`,
    resolvedSvgMarkup: rawSvg,
    specs: {
      ...DEFAULT_STUDIO_SPECS,
      tile: true,
      logoSize: 280,
    },
    dimensions: { width: 24, height: 24 },
  };
  const opts = {
    slug: 'prism-mark',
    embedInlineAsset: true,
    includeBackdrop: false,
    rasterDataUrl: null,
  };

  const tsx = generateExportContent(input, 'react-tsx', opts);
  assert.ok(tsx.includes('export function PrismMark'));
  assert.ok(tsx.includes('data:image/svg+xml'));

  const html = generateExportContent(input, 'html-css', opts);
  assert.ok(html.includes('<!doctype html>'));
  assert.ok(html.includes('<svg'));

  const css = generateExportContent(input, 'css-tokens', opts);
  assert.ok(css.includes('--lumina-logo-size: 280px;'));

  const svgWithTile = generateExportContent(input, 'svg', opts);
  assert.ok(svgWithTile.includes('lumina-tile-rim'));
});

test('buildZipArchive produces valid PKZIP headers and CRC32 checksums', () => {
  const sampleBytes = new TextEncoder().encode('hello lumina');
  assert.equal(crc32(sampleBytes) > 0, true);

  const archive = buildZipArchive([
    { name: 'README-AI.md', data: '# Hello' },
    { name: 'asset.bin', data: new Uint8Array([1, 2, 3, 4]) },
  ]);

  const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
  // Local file header signature
  assert.equal(view.getUint32(0, true), 0x04034b50);
  // EOCD signature at end - 22 bytes
  assert.equal(view.getUint32(archive.byteLength - 22, true), 0x06054b50);
  // Entry count = 2
  assert.equal(view.getUint16(archive.byteLength - 14, true), 2);
});

test('videoExport resolves clip durations and generates HTML/React video snippets', () => {
  assert.ok(VIDEO_RESOLUTIONS.some((r) => r.id === '1080p' && r.width === 1920 && r.height === 1080));

  const logoDuration = resolveVideoClipDuration(
    {
      kind: 'liquid-glass-logo',
      name: 'logo.svg',
      sourceFormat: 'SVG',
      logoSrc: '/logo.svg',
      specs: DEFAULT_STUDIO_SPECS,
    },
    'natural',
  );
  assert.ok(logoDuration >= 2.0 && logoDuration <= 4.0);

  const textDuration = resolveVideoClipDuration(
    {
      kind: 'refracted-text',
      name: 'PRO',
      specs: DEFAULT_REFRACTED_SPECS,
    },
    'loop-4s',
  );
  assert.equal(textDuration, 4.0);

  const snippets = generateVideoUsageSnippet('lumina-pro', 'webm', '#050505');
  assert.ok(snippets.html.includes('src="/assets/lumina-pro.webm"'));
  assert.ok(snippets.html.includes('playsinline'));
  assert.ok(snippets.react.includes('export function LuminaProVideo'));
  assert.ok(snippets.react.includes('autoPlay'));
});

