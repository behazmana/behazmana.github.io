# Extra photo storage (Cloudflare R2)

New photos go straight to R2 (10 GB free) under a name that starts with `r2-`. Older photos keep their names: the Worker copies each one from Supabase the first time it is asked for.
Whenever the owner opens the admin screen, `movePhotos()` copies the rest and deletes from Supabase what was copied more than a week ago (only after the copy answers with the same size).
So Supabase empties by itself, and a photo that fell back to Supabase moves later too. `supabase/add-never-full.sql` also stops uploads to Supabase at 800 MB and keeps the database small.
If the Worker does not take a photo (down, full at 9 GB, limits), the page uploads it to Supabase as before.
Beta and live each need their own bucket, Worker and `PHOTOS_URL`.

To turn it on in the beta:
1. Cloudflare: open an account, R2 > Overview > finish the checkout (only the site's owner does this).
2. R2: create the bucket `behazmana-photos-beta`, location Eastern Europe (the default was Asia).
3. Run `supabase/add-photo-store.sql` and then `supabase/add-never-full.sql` on the beta database.
4. Workers: create `photos-beta`, paste `worker.js`. R2 binding `PHOTOS` = the bucket (nothing else to set).
5. Put the Worker's address in `BETA_PHOTOS` in `tools/make-beta.py`, run `python tools/make-beta.py --reguard`, push.

Warnings go to the owner's phone at 70% and 90% of 9 GB and at 50% and 80% of the 100,000 views a day (in the beta notifications are off). On live the Edge Function `push` must be deployed again (kind `views`).

When the 100,000 views of a day run out, the page asks for the photo at the bucket's own public address (r2.dev, `PHOTOS_SPARE`): free, slower, not counted by the Worker.
It is turned on in R2 > the bucket > Settings > Public Development URL, and goes into `BETA_PHOTOS_SPARE`. The lasting answer for many visitors is a domain of our own on the bucket, with Cloudflare's cache.
The owner's limits panel: `supabase/add-limits.sql` and project file `photo-store/apply-limits.py`.

For live, also: the page edits (project file `photo-store/apply-photo-store.py`), the address in `CONFIG.PHOTOS_URL` and in `img-src` and `connect-src` of the page's Content-Security-Policy,
and `fetchPhoto_` in `tools/robot.gs` must read `r2-` photos from the Worker. The page edits also include project file `photo-store/apply-old-photos.py`. Before the first photo is deleted from live's Supabase, change `ELSEWHERE` in `worker.js` to the live Worker's address (the beta shows live's photos from there).
