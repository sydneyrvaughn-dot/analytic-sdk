import { NextResponse } from 'next/server';
import { EventRegistry } from '@/lib/analytics';

// Simple global process singleton to cache traffic for active debugging sessions
const memoryStore = globalThis as any;
if (!memoryStore.accepted) memoryStore.accepted = [];
if (!memoryStore.rejected) memoryStore.rejected = [];

export async function POST(request: Request) {
  try {
    const event = await request.json();
    const { event_name, properties } = event;

    const schema = EventRegistry[event_name as keyof typeof EventRegistry];

    // Case 1: Unknown string tracking event payload
    if (!schema) {
      memoryStore.rejected.push({
        ...event,
        validation_status: 'unknown_event',
        notes: 'This event name is missing from the tracking plan.'
      });
      return NextResponse.json({ status: 'routed_to_dlq' });
    }

    // Case 2: Validation execution schema processing
    const result = schema.safeParse(properties);
    if (!result.success) {
      memoryStore.rejected.push({
        ...event,
        validation_status: 'invalid_payload',
        errors: result.error.flatten().fieldErrors
      });
      return NextResponse.json({ status: 'routed_to_dlq' });
    }

    // Case 3: Complete validation match success
    memoryStore.accepted.push({ ...event, validation_status: 'valid' });
    return NextResponse.json({ status: 'accepted' });
  } catch (err) {
    return NextResponse.json({ status: 'error' }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    accepted: memoryStore.accepted,
    rejected: memoryStore.rejected,
  });
}