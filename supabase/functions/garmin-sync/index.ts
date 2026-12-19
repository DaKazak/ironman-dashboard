// Supabase Edge Function scaffold for Garmin Connect / Health API webhook ingestion
// Deploy with: supabase functions deploy garmin-sync
// Set secrets: supabase secrets set GARMIN_WEBHOOK_SECRET=... SUPABASE_SERVICE_ROLE_KEY=...

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

interface GarminActivityPayload {
  userId?: string;
  garminUserId?: string;
  activityId: string;
  activityName?: string;
  activityType: string;
  startTimeLocal: string;
  distanceMeters?: number;
  durationSeconds?: number;
  averageHR?: number;
  elevationGainMeters?: number;
}

function mapGarminSport(activityType: string): 'swim' | 'bike' | 'run' | 'brick' | 'strength' {
  const s = activityType.toLowerCase();
  if (s.includes('swim')) return 'swim';
  if (s.includes('cycl') || s.includes('bike')) return 'bike';
  if (s.includes('run')) return 'run';
  if (s.includes('multi') || s.includes('brick')) return 'brick';
  return 'strength';
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  const webhookSecret = Deno.env.get('GARMIN_WEBHOOK_SECRET');
  if (webhookSecret && req.headers.get('x-garmin-secret') !== webhookSecret) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  const payload = (await req.json()) as GarminActivityPayload | { activities: GarminActivityPayload[] };
  const activities = 'activities' in payload ? payload.activities : [payload];

  const inserted = [];
  for (const act of activities) {
    let targetUserId = act.userId;
    if (!targetUserId && act.garminUserId) {
      const { data: prof } = await supabase
        .from('ironman_profiles')
        .select('id')
        .eq('garmin_user_id', act.garminUserId)
        .maybeSingle();
      targetUserId = prof?.id;
    }
    if (!targetUserId) continue;

    const row = {
      user_id: targetUserId,
      workout_date: act.startTimeLocal.slice(0, 10),
      sport: mapGarminSport(act.activityType),
      title: act.activityName || 'Garmin Activity',
      distance_km: Number(((act.distanceMeters || 0) / 1000).toFixed(2)),
      duration_min: Math.max(1, Math.round((act.durationSeconds || 0) / 60)),
      avg_hr: act.averageHR ?? null,
      elevation_m: act.elevationGainMeters ?? null,
      external_source: 'garmin',
      external_id: String(act.activityId),
      raw_payload: act,
    };

    const { data, error } = await supabase.from('ironman_workouts').insert(row).select().single();
    if (!error && data) inserted.push(data.id);
  }

  return new Response(JSON.stringify({ ok: true, insertedCount: inserted.length, ids: inserted }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
