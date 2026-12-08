import React from 'react';
import { SnowfallOverlay } from './SnowfallOverlay';

export type WorkspaceEventId = 'snow' | null;

/**
 * Plug-and-play seasonal/temporary event toggle.
 * Set to `null` to disable, or add new event IDs & components here.
 */
export const ACTIVE_WORKSPACE_EVENT: WorkspaceEventId = 'snow';

export function EventOverlay({ eventId = ACTIVE_WORKSPACE_EVENT }: { eventId?: WorkspaceEventId }) {
  switch (eventId) {
    case 'snow':
      return <SnowfallOverlay />;
    default:
      return null;
  }
}

export { SnowfallOverlay };
