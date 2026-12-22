/* The door to the extra photo storage (Cloudflare R2, 10 GB free). One plain file: paste it into the Cloudflare Worker editor.
   GET    /<bucket>/<folder>/<name>   a photo, open to everyone, exactly like the public Supabase storage
   PUT    the same address            a new photo. The site's own database decides who may (photo_put_ok in supabase/add-photo-store.sql)
   DELETE the same address            photo_del_ok decides
   A photo from before (its name does not start with r2-) is copied here from Supabase the first time someone asks for it, and from then on
   Supabase is not asked again (photo_copy_ok in supabase/add-never-full.sql). What cannot be copied is shown from Supabase.
   Settings of the Worker: only one, the R2 bucket binding named PHOTOS. Which database it asks goes by the Worker's own name: photos-beta or photos
   (each has a bucket of its own). */
const SITES = 'https://behazmana.github.io';   /* pages that may upload */
/* the same public addresses and keys the pages themselves carry */
const DB = {
  beta: { SB_URL: 'https://synktaichklzhrwugneo.supabase.co', SB_KEY: 'sb_publishable_i1iIjmrPceFAf-TQL6iAmg_D1KtyKw6',
    /* the beta shows the makers of the live site, whose photos are only there. After live moves to its own Worker: that Worker's address */
    ELSEWHERE: 'https://ierrrodoriperjrmfbun.supabase.co/storage/v1/object/public' },
  live: { SB_URL: 'https://ierrrodoriperjrmfbun.supabase.co', SB_KEY: 'sb_publishable_Vdh0fFHScU2-vwiyqXCpPw_tVX00CJG' }
};
const LIMIT = { 'maker-photos': 10485760, 'request-refs': 3145728, 'review-photos': 3145728 };
const PATH = /^\/(maker-photos|request-refs|review-photos)\/([A-Za-z0-9_-]{1,60}\/[A-Za-z0-9._-]{1,113}\.(?:jpg|jpeg|png|webp))$/;
const isNew = path => path.includes('/r2-');   /* only such names are uploaded here */

const imageType = b => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'image/jpeg'
  : b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 ? 'image/png'
  : b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50 ? 'image/webp' : '';

/* reads at most max bytes: a longer body is dropped instead of filling the memory */
async function readBody(request, max) {
  if (Number(request.headers.get('content-length') || 0) > max || !request.body) return null;
  const parts = []; let n = 0;
  for (const r = request.body.getReader(); ;) {
    const { done, value } = await r.read(); if (done) break;
    n += value.length; if (n > max) { await r.cancel(); return null; }
    parts.push(value);
  }
  const out = new Uint8Array(n); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

async function ask(env, request, fn, args) {
  const headers = { apikey: env.SB_KEY, 'content-type': 'application/json' }, auth = request.headers.get('authorization');
  if (auth) headers.authorization = auth;
  const r = await fetch(`${env.SB_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers, body: JSON.stringify(args) });
  if (r.status === 401 || r.status === 403) return 'no';   /* a sign-in that ran out */
  if (!r.ok) throw new Error(`${fn} ${r.status}`);
  return r.status === 204 ? null : r.json();
}

/* an older photo: from Supabase into the bucket. Gives what the bucket would have given, or nothing when it is not there or there is no room */
async function copyOld(env, bucket, path) {
  const size = await ask(env, new Request('https://copy'), 'photo_copy_ok', { p_bucket: bucket, p_path: path });
  if (typeof size !== 'number') return null;
  const r = await fetch(`${env.SB_URL}/storage/v1/object/public/${bucket}/${path}`); if (!r.ok) return null;
  const body = new Uint8Array(await r.arrayBuffer()), contentType = imageType(body);
  if (body.length !== size || !contentType) return null;   /* cut in the middle, or not a photo */
  const put = await env.PHOTOS.put(`${bucket}/${path}`, body, { httpMetadata: { contentType } });
  return { body, size, httpMetadata: { contentType }, httpEtag: put.httpEtag };
}

export default {
  async fetch(request, given, ctx) {
    const env = { SITES, ...DB[new URL(request.url).hostname.startsWith('photos-beta.') ? 'beta' : 'live'], ...given };
    /* every request counts in Cloudflare's free 100,000 a day. One of 50 tells the database, which warns the owner ahead */
    if (Math.random() < 1 / 50) ctx.waitUntil(ask(env, new Request(request.url), 'photo_views_add', {}).catch(() => {}));
    const origin = request.headers.get('origin') || '', mine = String(env.SITES || '').split(',').map(s => s.trim()).filter(Boolean).includes(origin);
    const cors = mine ? { 'access-control-allow-origin': origin, vary: 'origin' } : {};
    const say = (status, message) => new Response(JSON.stringify({ message }), { status, headers: { ...cors, 'content-type': 'application/json', 'cache-control': 'no-store' } });
    const m = PATH.exec(new URL(request.url).pathname);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'access-control-allow-methods': 'GET, PUT, DELETE', 'access-control-allow-headers': 'authorization, content-type', 'access-control-max-age': '86400' } });
    if (!m) return say(404, 'not found');
    const [, bucket, path] = m, key = `${bucket}/${path}`;

    if (request.method === 'GET' || request.method === 'HEAD') {
      let o = await env.PHOTOS.get(key, { onlyIf: request.headers });
      if (!o && !isNew(path)) o = await copyOld(env, bucket, path).catch(e => { console.error(e); return null; });
      if (!o && (env.ELSEWHERE || !isNew(path))) return new Response(null, { status: 302, headers: { location: `${env.ELSEWHERE || env.SB_URL + '/storage/v1/object/public'}/${key}`, 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=3600' } });
      if (!o) return say(404, 'not found');
      const headers = { 'content-type': o.httpMetadata.contentType, 'cache-control': 'public, max-age=31536000, immutable', etag: o.httpEtag, 'x-content-type-options': 'nosniff', 'access-control-allow-origin': '*', 'access-control-expose-headers': 'x-size', 'x-size': String(o.size) };
      if (!o.body) return new Response(null, { status: 304, headers });
      return new Response(request.method === 'HEAD' ? null : o.body, { headers: { ...headers, 'content-length': String(o.size) } });
    }

    if (!mine) return say(403, 'not from the site');
    try {
      if (request.method === 'PUT') {
        if (!isNew(path)) return say(404, 'not found');
        const body = await readBody(request, LIMIT[bucket]); if (!body) return say(413, 'too big');
        const type = imageType(body); if (!type) return say(415, 'not a photo');
        const ok = await ask(env, request, 'photo_put_ok', { p_bucket: bucket, p_path: path, p_size: body.length });
        if (ok !== 'ok') return ok === 'full' ? say(507, 'full') : ok === 'taken' ? say(409, 'already exists') : say(403, 'not allowed');
        const put = await env.PHOTOS.put(key, body, { onlyIf: new Headers({ 'if-none-match': '*' }), httpMetadata: { contentType: type } });
        return put ? say(200, 'ok') : say(409, 'already exists');   /* a photo is never replaced */
      }
      if (request.method === 'DELETE') {
        if (await ask(env, request, 'photo_del_ok', { p_bucket: bucket, p_path: path }) !== 'ok') return say(403, 'not allowed');
        await env.PHOTOS.delete(key); return say(200, 'ok');
      }
    } catch (e) { console.error(e); return say(502, 'try again'); }
    return say(405, 'no such action');
  }
};
