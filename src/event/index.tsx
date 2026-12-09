import React from 'react';
import { SnowfallOverlay } from './SnowfallOverlay';
import { AutumnOverlay } from './AutumnOverlay';
import { RamadhanOverlay } from './ramadhan';

export type WorkspaceEventId = 'winter' | 'autumn' | 'ramadhan' | null;

/**
 * Plug-and-play seasonal/temporary event toggle.
 * Set to `null` to disable, `'winter'` for snow, `'autumn'` for falling leaves,
 * or `'ramadhan'` for interactive hanging Ketupat.
 */
export const ACTIVE_WORKSPACE_EVENT: WorkspaceEventId = 'winter';

export function EventOverlay({ eventId = ACTIVE_WORKSPACE_EVENT }: { eventId?: WorkspaceEventId }) {
  switch (eventId) {
    case 'winter':
      return <SnowfallOverlay />;
    case 'autumn':
      return <AutumnOverlay />;
    case 'ramadhan':
      return <RamadhanOverlay />;
    default:
      return null;
  }
}

export { SnowfallOverlay, AutumnOverlay, RamadhanOverlay };
