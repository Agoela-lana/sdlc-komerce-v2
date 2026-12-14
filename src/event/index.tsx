import { Suspense, lazy } from 'react';

const SnowfallOverlay = lazy(() =>
  import('./SnowfallOverlay').then((m) => ({ default: m.SnowfallOverlay }))
);
const AutumnOverlay = lazy(() =>
  import('./AutumnOverlay').then((m) => ({ default: m.AutumnOverlay }))
);
const RamadhanOverlay = lazy(() =>
  import('./ramadhan').then((m) => ({ default: m.RamadhanOverlay }))
);

export type WorkspaceEventId = 'winter' | 'autumn' | 'ramadhan' | null;

/**
 * Plug-and-play seasonal/temporary event toggle.
 * Set to `null` to disable, `'winter'` for snow, `'autumn'` for falling leaves,
 * or `'ramadhan'` for interactive hanging Ketupat.
 */
export const ACTIVE_WORKSPACE_EVENT: WorkspaceEventId = 'winter';

export function EventOverlay({ eventId = ACTIVE_WORKSPACE_EVENT }: { eventId?: WorkspaceEventId }) {
  if (!eventId) return null;
  return (
    <Suspense fallback={null}>
      {eventId === 'winter' ? (
        <SnowfallOverlay />
      ) : eventId === 'autumn' ? (
        <AutumnOverlay />
      ) : eventId === 'ramadhan' ? (
        <RamadhanOverlay />
      ) : null}
    </Suspense>
  );
}
