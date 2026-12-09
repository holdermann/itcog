// Cloudflare Pages Function — triple-sink lead capture.
// Env vars (Pages > Settings > Environment variables):
//   TURNSTILE_SECRET       (optional until Turnstile is configured)
//   SUPABASE_URL           e.g. https://xxxx.supabase.co
//   SUPABASE_SERVICE_KEY   service-role key (server-side only)
//   SHEETS_WEBHOOK_URL     Google Apps Script web-app URL that appends a row
//   RESEND_API_KEY         for email notification
//   LEAD_NOTIFY_EMAIL      e.g. todd@inthecompanyofguides.com

export async function onRequestPost({ request, env }) {
  let lead;
  try { lead = await request.json(); } catch { return json({ ok: false, error: 'bad json' }, 400); }

  // 1) Turnstile (skipped if secret not configured yet)
  if (env.TURNSTILE_SECRET && lead['cf-turnstile-response']) {
    const v = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: lead['cf-turnstile-response'] }),
    }).then(r => r.json()).catch(() => ({ success: false }));
    if (!v.success) return json({ ok: false, error: 'verification failed' }, 403);
  }

  const record = {
    name: lead.name || '', email: lead.email || '', phone: lead.phone || '',
    topic: lead.topic || '', dates_of_interest: lead.dates_of_interest || '',
    message: lead.message || '', newsletter: !!lead.newsletter,
    trip: lead.trip || '', page: lead.page || '', referrer: lead.referrer || '',
    utm: lead.utm || {}, created_at: new Date().toISOString(),
  };

  const sinks = await Promise.allSettled([
    // Sink A: Supabase
    env.SUPABASE_URL && fetch(`${env.SUPABASE_URL}/rest/v1/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: env.SUPABASE_SERVICE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_KEY}`, Prefer: 'return=minimal' },
      body: JSON.stringify(record),
    }),
    // Sink B: Google Sheets via Apps Script webhook
    env.SHEETS_WEBHOOK_URL && fetch(env.SHEETS_WEBHOOK_URL, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(record),
    }),
    // Sink C: email notification via Resend
    env.RESEND_API_KEY && fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.RESEND_API_KEY}` },
      body: JSON.stringify({
        from: 'leads@inthecompanyofguides.com', to: env.LEAD_NOTIFY_EMAIL,
        subject: `New lead: ${record.name} — ${record.trip || record.topic}`,
        text: Object.entries(record).map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`).join('\n'),
      }),
    }),
  ].filter(Boolean));

  const okCount = sinks.filter(s => s.status === 'fulfilled' && s.value && s.value.ok).length;
  return json({ ok: okCount > 0 || sinks.length === 0, sinks: sinks.length, delivered: okCount }, okCount > 0 || sinks.length === 0 ? 200 : 502);
}
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
