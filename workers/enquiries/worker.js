// Receives the website's enquiry forms and emails each one to the team inbox.
// Nothing is stored. The inbox address is set on the deployed Worker (TO), so
// it never appears in this repository or in the site's code.

const ORIGINS = [
  /^https:\/\/(www\.)?pixcellor\.com$/,
  /^https:\/\/pixcellor\.lovable\.app$/,
  /^https:\/\/([a-z0-9-]+--)?ffd2b11e-de3e-44f0-b057-5d10c236865d\.(lovable\.app|lovableproject\.com)$/,
];
const MAX_BODY = 9_000_000;
const MAX_FILES = 10;
const FILE_TYPES = /^(application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document|image\/(png|jpeg|webp)|text\/plain)$/;

const oneLine = (value, max) => String(value ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
const block = (value, max) => String(value ?? '').replace(/\r\n/g, '\n').trim().slice(0, max);
const isEmail = (value) => /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/.test(value);

export function buildEmail(data) {
  const kind = oneLine(data.kind, 60) || 'Enquiry';
  const name = oneLine(data.name, 120);
  const email = oneLine(data.email, 255);
  const phone = oneLine(data.phone, 60);
  if (!name && !email && !phone) return null;
  if (email && !isEmail(email)) return null;

  const lines = [
    `Type: ${kind}`,
    `Name: ${name || '-'}`,
    `Email: ${email || '-'}`,
    `Phone: ${phone || '-'}`,
  ];
  const company = oneLine(data.company, 160);
  if (company) lines.push(`Company: ${company}`);
  const details = data.details && typeof data.details === 'object' && !Array.isArray(data.details) ? data.details : {};
  for (const [label, value] of Object.entries(details).slice(0, 40)) {
    const text = block(Array.isArray(value) ? value.join(', ') : value, 6000);
    if (text) lines.push(`${oneLine(label, 60)}: ${text}`);
  }
  const message = block(data.message, 8000);
  if (message) lines.push('', 'Message:', message);
  const page = oneLine(data.page, 300);
  if (page) lines.push('', `Sent from: ${page}`);

  const attachments = (Array.isArray(data.files) ? data.files : []).slice(0, MAX_FILES)
    .filter((file) => FILE_TYPES.test(file?.type) && /^[A-Za-z0-9+/]+={0,2}$/.test(file?.data || ''))
    .map((file) => ({
      disposition: 'attachment',
      filename: oneLine(file.name, 120).replace(/[^\w. ()-]/g, '_') || 'file',
      type: file.type,
      content: file.data,
    }));

  return {
    subject: `Pixcellor ${kind.toLowerCase()}: ${name || email || phone}`.slice(0, 180),
    text: lines.join('\n'),
    ...(email ? { replyTo: email } : {}),
    ...(attachments.length ? { attachments } : {}),
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = ORIGINS.some((pattern) => pattern.test(origin));
    const headers = {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      Vary: 'Origin',
      ...(allowed ? { 'Access-Control-Allow-Origin': origin } : {}),
    };
    const reply = (status, body) => new Response(JSON.stringify(body), { status, headers });

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: {
        ...headers,
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400',
      } });
    }
    if (request.method !== 'POST') return reply(405, { ok: false, error: 'method' });
    if (!allowed) return reply(403, { ok: false, error: 'origin' });

    const visitor = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (env.LIMIT && !(await env.LIMIT.limit({ key: visitor })).success) return reply(429, { ok: false, error: 'too_many' });

    const raw = await request.text();
    if (raw.length > MAX_BODY) return reply(413, { ok: false, error: 'too_large' });
    let data;
    try { data = JSON.parse(raw); } catch { return reply(400, { ok: false, error: 'json' }); }
    if (!data || typeof data !== 'object') return reply(400, { ok: false, error: 'json' });
    // Hidden field: only bots fill it in. Answer as if it worked.
    if (data.hp) return reply(200, { ok: true });

    const email = buildEmail(data);
    if (!email) return reply(400, { ok: false, error: 'contact' });
    try {
      await env.EMAIL.send({ to: env.TO, from: { email: env.FROM, name: 'Pixcellor website' }, ...email });
      return reply(200, { ok: true });
    } catch (error) {
      console.error('enquiry email failed', error?.code, error?.message);
      return reply(502, { ok: false, error: 'send' });
    }
  },
};
