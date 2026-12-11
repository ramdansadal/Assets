import { forwardRef } from 'react';
import { LiquidGlassLogo, type LiquidGlassLogoHandle } from './liquid-glass-logo';
import type { StudioSpecs } from '../lib/specs';

export type ExampleProps = {
  logo?: string;
  specs?: Partial<StudioSpecs>;
};

const DEFAULT_LOGO_URL = `${(import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/'}logo.svg`;

export const Example = forwardRef<LiquidGlassLogoHandle, ExampleProps>(function Example(
  { logo = DEFAULT_LOGO_URL, specs },
  ref,
) {
  return (
    <LiquidGlassLogo
      ref={ref}
      logo={logo}
      ending="logo"
      {...specs}
      style={{ height: 480 }}
    />
  );
});
