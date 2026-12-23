// בהזמנה: sends the owner's notifications (standard Web Push). Supabase Edge Function named "push".
// Deploy with "Verify JWT" turned OFF. No keys to type: the two Supabase values below are given to every function
// automatically, and the notification key pair is created here on first use and kept in public.push_keys
// (a table that the site, visitors and signed-in users cannot read).
//   GET  -> { publicKey }                          (a public value, needed by the phone to subscribe)
//   POST -> { kind } with header x-push-secret     (only the database knows the secret)

const KINDS = ['maker', 'request', 'review', 'message', 'storage', 'storage_full', 'views', 'problem', 'test'];
const SUBJECT = 'https://behazmana.github.io';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
};

const te = new TextEncoder();
export const b64 = (u: ArrayBuffer | Uint8Array): string =>
  btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64 = (s: string): Uint8Array =>
  Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const join = (...parts: Uint8Array[]): Uint8Array => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
};

async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, bytes: number): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, bytes * 8));
}

// Message encryption, RFC 8291 (aes128gcm). `fixed` is only for checking against the example in the standard.
export async function encrypt(
  payload: Uint8Array, p256dh: string, auth: string,
  fixed?: { salt: Uint8Array; keys: CryptoKeyPair },
): Promise<Uint8Array> {
  const uaPublic = unb64(p256dh);
  const salt = fixed ? fixed.salt : crypto.getRandomValues(new Uint8Array(16));
  const keys = fixed ? fixed.keys
    : await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']) as CryptoKeyPair;
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', keys.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, keys.privateKey, 256));
  const ikm = await hkdf(unb64(auth), shared, join(te.encode('WebPush: info\0'), uaPublic, asPublic), 32);
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, join(payload, new Uint8Array([2]))));
  return join(salt, new Uint8Array([0, 0, 16, 0, asPublic.length]), asPublic, sealed);
}

export async function vapidHeader(endpoint: string, publicKey: string, privateJwk: JsonWebKey): Promise<string> {
  const part = (o: unknown) => b64(te.encode(JSON.stringify(o)));
  const data = part({ typ: 'JWT', alg: 'ES256' }) + '.'
    + part({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SUBJECT });
  const key = await crypto.subtle.importKey('jwk', privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(data));
  return `vapid t=${data}.${b64(sig)}, k=${publicKey}`;
}

// deno-lint-ignore no-explicit-any
declare const Deno: any;

function serviceKey(): string {
  const old = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (old) return old;
  return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default || '';
}
async function db(path: string, init: RequestInit = {}): Promise<Response> {
  const k = serviceKey();
  const headers: Record<string, string> = { apikey: k, 'Content-Type': 'application/json', ...(init.headers as Record<string, string> || {}) };
  if (k.startsWith('eyJ')) headers.Authorization = 'Bearer ' + k;
  const r = await fetch(Deno.env.get('SUPABASE_URL') + '/rest/v1/' + path, { ...init, headers });
  if (!r.ok) throw new Error('database ' + r.status);
  return r;
}

type Keys = { public_key: string; private_jwk: JsonWebKey };
const readKeys = async (): Promise<Keys | undefined> => (await (await db('push_keys?id=eq.1&select=public_key,private_jwk')).json())[0];

async function vapidKeys(): Promise<Keys> {
  const have = await readKeys();
  if (have) return have;
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
  await db('push_keys?on_conflict=id', {
    method: 'POST',
    headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },   // two first calls at once: the first one wins
    body: JSON.stringify({
      id: 1,
      public_key: b64(await crypto.subtle.exportKey('raw', pair.publicKey)),
      private_jwk: await crypto.subtle.exportKey('jwk', pair.privateKey),
    }),
  });
  const saved = await readKeys();
  if (!saved) throw new Error('no keys');
  return saved;
}

async function send(kind: string): Promise<{ sent: number; removed: number; failed: number }> {
  const keys = await vapidKeys();
  const subs: { endpoint: string; p256dh: string; auth: string }[] =
    await (await db('push_subscriptions?select=endpoint,p256dh,auth')).json();
  const out = { sent: 0, removed: 0, failed: 0 };
  await Promise.all(subs.map(async (s) => {
    try {
      const r = await fetch(s.endpoint, {
        method: 'POST',
        headers: {
          Authorization: await vapidHeader(s.endpoint, keys.public_key, keys.private_jwk),
          'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream',
          TTL: '86400', Urgency: 'high',
        },
        body: await encrypt(te.encode(JSON.stringify({ kind })), s.p256dh, s.auth),
      });
      if (r.status === 404 || r.status === 410) {          // the phone cancelled this subscription
        await db('push_subscriptions?endpoint=eq.' + encodeURIComponent(s.endpoint), { method: 'DELETE' });
        out.removed++;
      } else if (r.ok) out.sent++;
      else { out.failed++; console.error('push service answered', r.status); }
    } catch (e) {
      out.failed++;
      console.error('send failed', (e as Error).message);
    }
  }));
  return out;
}

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

export async function handle(req: Request): Promise<Response> {
  try {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
    if (req.method === 'GET') return reply({ publicKey: (await vapidKeys()).public_key });
    if (req.method !== 'POST') return reply({ error: 'method' }, 405);
    const given = req.headers.get('x-push-secret') || '';
    const row = given ? (await (await db('push_config?id=eq.1&select=hook_secret')).json())[0] : null;
    if (!row || given !== row.hook_secret) return reply({ error: 'forbidden' }, 403);
    const { kind } = await req.json().catch(() => ({}));
    if (!KINDS.includes(kind)) return reply({ error: 'kind' }, 400);
    return reply(await send(kind));
  } catch (e) {
    console.error((e as Error).message);
    return reply({ error: 'server' }, 500);
  }
}

if (typeof Deno !== 'undefined' && Deno.serve) Deno.serve(handle);
