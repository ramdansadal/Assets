import { RefractedText } from './refracted-text';
import { DEFAULT_REFRACTED_SPECS, type RefractedStudioSpecs } from '../lib/refractedSpecs';

export type RefractedTextExampleProps = {
  specs?: RefractedStudioSpecs;
  replayKey?: number;
};

export function RefractedTextExample({
  specs = DEFAULT_REFRACTED_SPECS,
  replayKey = 0,
}: RefractedTextExampleProps) {
  const displayText = specs.text.trim().length > 0 ? specs.text : 'PRO';

  return (
    <div
      data-testid="refracted-text-stage"
      className="w-full box-border text-center"
      style={{ background: specs.stageBackground, padding: '3rem', containerType: 'inline-size' }}
    >
      <RefractedText
        key={replayKey}
        text={displayText}
        theme={specs.theme}
        topColor={specs.topColor}
        bottomColor={specs.bottomColor}
        beamColor={specs.beamColor}
        spectrumWarmColor={specs.spectrumWarmColor}
        spectrumMiddleColor={specs.spectrumMiddleColor}
        spectrumCoolColor={specs.spectrumCoolColor}
        reveal={specs.reveal}
        stagger={specs.stagger}
        liftDuration={specs.liftDuration}
        ease={specs.ease}
        beamFollowsLift={specs.beamFollowsLift}
        animateBeam={specs.animateBeam}
        openingDuration={specs.openingDuration}
        duration={specs.duration}
        intensity={specs.intensity}
        dispersion={specs.dispersion}
        colorIntensity={specs.colorIntensity}
        beamPosition={specs.beamPosition}
        fixedBeam={specs.fixedBeam}
        paused={specs.paused}
        cursorMovesBeam={specs.cursorMovesBeam}
        fontSize={`${specs.fontSizePx}px`}
        fontFamily={specs.fontFamily}
        fontWeight={specs.fontWeight}
        letterSpacing={specs.letterSpacing}
        extraBold={specs.extraBold}
        fontHeight={specs.fontHeight}
        cornerRounding={specs.cornerRounding}
      />
    </div>
  );
}
