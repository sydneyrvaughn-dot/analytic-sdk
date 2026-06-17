import { z } from 'zod';

// 1. The Global Tracking Plan / Contract Registry
export const EventRegistry = {
  checkout_started: z.object({
    cart_value: z.number(),
  }),
  button_clicked: z.object({
    type: z.string(),
  }),
};

type KnownEventName = keyof typeof EventRegistry;
type LooseEventName = KnownEventName | (string & {});
type PayloadFor<T extends string> = T extends KnownEventName
  ? z.infer<typeof EventRegistry[T]>
  : Record<string, any>;

export interface TrackEvent {
  event_name: string;
  properties: any;
  context: {
    timestamp: string;
    session_id: string;
    page: { path: string };
    ui?: { label: string; location: string };
  };
}

// Generate a mock persistent session ID for testing layout trails
const sessionId = typeof window !== 'undefined' 
  ? (localStorage.getItem('sandbox_sid') || (() => { const id = crypto.randomUUID(); localStorage.setItem('sandbox_sid', id); return id; })())
  : 'server-runtime';

export const analytics = {
  track: async <T extends string>(eventName: T | LooseEventName, properties: PayloadFor<T>) => {
    if (typeof window === 'undefined') return;

    // Default structural layout framework
    let uiContext = { label: 'anonymous_element', location: 'global' };
    const activeElement = document.activeElement as HTMLElement;

    // Crawl DOM nodes for tracking scope metadata
    if (activeElement) {
      const label = activeElement.getAttribute('data-analytics-label');
      const container = activeElement.closest('[data-analytics-location]');
      uiContext = {
        label: label || 'anonymous_element',
        location: container?.getAttribute('data-analytics-location') || 'global',
      };
    }

    const fullPayload: TrackEvent = {
      event_name: eventName,
      properties,
      context: {
        timestamp: new Date().toISOString(),
        session_id: sessionId,
        page: { path: window.location.pathname },
        ui: uiContext
      }
    };

    // Push payload directly to the Next.js API route handler
    await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fullPayload),
    });
  }
};