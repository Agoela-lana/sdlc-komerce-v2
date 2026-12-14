import { useEffect, useRef } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import { KomerceSDLCScene } from './motion/KomerceSDLCComposition';
import { TIMING, type ThemeMode } from './motion/theme';

export default function LoginMotionPreview({
  mode,
  motionReady,
}: {
  mode: ThemeMode;
  motionReady: boolean;
}) {
  const playerRef = useRef<PlayerRef>(null);

  useEffect(() => {
    if (!motionReady) return;
    const player = playerRef.current;
    if (player) {
      player.seekTo(0);
      player.play();
    }
  }, [motionReady]);

  return (
    <Player
      ref={playerRef}
      component={KomerceSDLCScene}
      inputProps={{ mode }}
      compositionWidth={1080}
      compositionHeight={1920}
      fps={TIMING.fps}
      durationInFrames={TIMING.durationInFrames}
      autoPlay={motionReady}
      initiallyMuted
      loop
      controls={false}
      clickToPlay={false}
      acknowledgeRemotionLicense
      style={{ width: '100%', height: '100%', background: 'transparent' }}
    />
  );
}
