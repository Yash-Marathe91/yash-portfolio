import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const ALLOWED_EVENTS = new Set([
  'page_view',
  'project_open',
  'project_demo',
  'project_code',
  'resume_download',
  'social_click',
]);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const eventType = typeof body?.event_type === 'string' ? body.event_type : '';
    const target = typeof body?.target === 'string' ? body.target.slice(0, 180) : null;
    const deviceType = body?.device_type === 'mobile' ? 'mobile' : 'desktop';

    if (!ALLOWED_EVENTS.has(eventType)) {
      return NextResponse.json({ ok: false, error: 'Invalid event' }, { status: 400 });
    }

    const supabase = await createClient();
    const { error } = await supabase.from('portfolio_events').insert([
      {
        event_type: eventType,
        target,
        device_type: deviceType,
      },
    ]);

    if (error) {
      return NextResponse.json({ ok: false }, { status: 200 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
