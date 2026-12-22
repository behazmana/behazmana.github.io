# Extra photo storage (Cloudflare R2)

New photos go to R2 (10 GB free), older ones stay in Supabase. A photo in R2 has a name that starts with `r2-`, so nothing is moved and no old photo can break.
If the Worker does not take a photo (down, full at 9 GB, limits), the page uploads it to Supabase as before.
Beta and live each need their own bucket, Worker and `PHOTOS_URL`.

To turn it on in the beta:
1. Cloudflare: open an account, R2 > Overview > finish the checkout (only the site's owner does this).
2. R2: create the bucket `behazmana-photos-beta`.
3. Run `supabase/add-photo-store.sql` on the beta database.
4. Workers: create `photos-beta`, paste `worker.js`. R2 binding `PHOTOS` = the bucket. Variables: `SB_URL`, `SB_KEY` (both in `tools/make-beta.py`), `SITES` = `https://behazmana.github.io`.
5. Put the Worker's address in `BETA_PHOTOS` in `tools/make-beta.py`, run `python tools/make-beta.py --reguard`, push.

Warnings go to the owner's phone at 70% and 90% of 9 GB and at 50% and 80% of the 100,000 views a day (in the beta notifications are off). On live the Edge Function `push` must be deployed again (kind `views`).

When the 100,000 views of a day run out, the page asks for the photo at the bucket's own public address (r2.dev, `PHOTOS_SPARE`): free, slower, not counted by the Worker.
It is turned on in R2 > the bucket > Settings > Public Development URL, and goes into `BETA_PHOTOS_SPARE`. The lasting answer for many visitors is a domain of our own on the bucket, with Cloudflare's cache.
The owner's limits panel: `supabase/add-limits.sql` and project file `photo-store/apply-limits.py`.

For live, also: the page edits (project file `photo-store/apply-photo-store.py`), the address in `CONFIG.PHOTOS_URL` and in `img-src` and `connect-src` of the page's Content-Security-Policy,
and `fetchPhoto_` in `tools/robot.gs` must read `r2-` photos from the Worker. Once live has photos in R2, set `FALLBACK` on the beta's Worker to the live Worker's address.
