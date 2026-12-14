// Cheat sheet signup: several layers of bot protection before anything reaches Brevo.
// 1. Only POST, only from abctippingguide.com, small bodies only
// 2. Hidden honeypot fields (bots fill them in)
// 3. Time check: the form must have been open at least 3 seconds (and less than a day)
// 4. JavaScript token (simple bots don't run JavaScript)
// 5. Email format, length and known throwaway email services
// 6. Rate limits: 1 signup per email per day, 3 per connection per day
// 7. Double opt-in in Brevo: nobody is added to the list until they click the link in their inbox
// Bots always get "success", so they learn nothing and don't retry.
// The Brevo key lives only in the Cloudflare secret BREVO_API_KEY.

const LIST_ID = 12;            // Brevo list "ABC Tipping Guide"
const DOI_TEMPLATE_ID = 80;    // "ABC Tipping Guide | Confirm cheat sheet signup (DOI)"
const REDIRECT_URL = 'https://abctippingguide.com/cheat-sheet-confirmed';
const ALLOWED_HOSTS = ['abctippingguide.com'];
const TRAVEL = new Set(['within-2-weeks', 'within-2-months', 'later', 'not-booked']);
const THROWAWAY = new Set([
  'mailinator.com', 'guerrillamail.com', 'guerrillamail.net', 'sharklasers.com', '10minutemail.com',
  'tempmail.com', 'temp-mail.org', 'yopmail.com', 'trashmail.com', 'getnada.com', 'dispostable.com',
  'maildrop.cc', 'mailnesia.com', 'throwawaymail.com', 'fakeinbox.com', 'mintemail.com', 'mohmal.com',
  'emailondeck.com', 'tempail.com', 'moakt.com', 'burnermail.io', 'spamgourmet.com'
]);

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }
  });
const quietOk = () => json({ success: true });

async function sha(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('abc-cs|' + text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function overLimit(key, max) {
  const cache = caches.default;
  const req = new Request('https://rl.abctippingguide.com/' + (await sha(key)));
  const hit = await cache.match(req);
  const n = hit ? parseInt(await hit.text(), 10) || 0 : 0;
  if (n >= max) return true;
  await cache.put(req, new Response(String(n + 1), { headers: { 'cache-control': 'max-age=86400' } }));
  return false;
}

function fromOwnSite(request) {
  const origin = request.headers.get('origin') || request.headers.get('referer') || '';
  try {
    const host = new URL(origin).hostname.toLowerCase();
    return ALLOWED_HOSTS.includes(host) || host.endsWith('.abctippingguide.pages.dev');
  } catch (e) { return false; }
}

export async function onRequestPost({ request, env }) {
  // 1. Origin and size
  if (!fromOwnSite(request)) return json({ success: false }, 403);
  const len = parseInt(request.headers.get('content-length') || '0', 10);
  if (len > 4096) return json({ success: false }, 413);

  let fd;
  try { fd = await request.formData(); } catch (e) { return json({ success: false }, 400); }

  // 2. Honeypots
  if ((fd.get('website') || '') !== '' || (fd.get('email_address_check') || '') !== '') return quietOk();

  // 3 + 4. Time and JavaScript token
  const ts = parseInt(fd.get('ts') || '0', 10);
  const age = Date.now() - ts;
  if (!ts || age < 3000 || age > 86400000 || fd.get('js') !== 'ok-' + (ts % 9973)) return quietOk();

  // 5. Email checks
  const email = String(fd.get('EMAIL') || '').trim().toLowerCase();
  if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(email)) {
    return json({ success: false, message: 'Please enter a valid email address.' });
  }
  const domain = email.split('@')[1];
  if (THROWAWAY.has(domain)) {
    return json({ success: false, message: 'Please use your regular email address.' });
  }

  // 6. Rate limits
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  if (await overLimit('em/' + email, 1)) return quietOk();
  if (await overLimit('ip/' + ip, 3)) return quietOk();

  // 7. Brevo double opt-in
  if (!env || !env.BREVO_API_KEY) {
    return json({ success: false, message: 'Signing up is not available right now. Please try again later.' }, 503);
  }
  const attributes = {};
  const travel = String(fd.get('VERTREK') || '');
  if (TRAVEL.has(travel)) attributes.VERTREK = travel;
  const page = String(fd.get('page') || '').slice(0, 120);
  if (page) attributes.AANMELDPAGINA = 'abctippingguide.com' + page;

  const r = await fetch('https://api.brevo.com/v3/contacts/doubleOptinConfirmation', {
    method: 'POST',
    headers: { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      email,
      attributes,
      includeListIds: [LIST_ID],
      templateId: DOI_TEMPLATE_ID,
      redirectionUrl: REDIRECT_URL
    })
  });
  if (r.ok) return json({ success: true });
  return json({ success: false, message: 'Something went wrong. Please try again.' }, 502);
}

export async function onRequest() {
  return new Response('Method Not Allowed', { status: 405, headers: { allow: 'POST' } });
}
