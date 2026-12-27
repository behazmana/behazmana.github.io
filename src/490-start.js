/* ---------- where to start ----------
   #admin opens the owner's screen (only with a backend). #join opens the signup form as a gate (unless this device already joined).
   A reload keeps the screen you were on. */
const joinUrl = () => location.hash === '#join' || /[?&]join=1(&|$)/.test(location.search);
function gateJoin() {
  if (JOINED && !CONFIG.WAITLIST) { S.stack = [{ s: 'home' }]; HN = 0; BH = 1; replaceH(location.pathname + location.search); return; }   /* while the site is closed, the link always opens the form: this device may have signed up before */
  clearPhotos(); S.stack = [{ s: 'join', gate: 1 }]; BH = 0;
  const st = history.state; HN = st && st.bz && st.n >= 1 ? st.n : 0; replaceH();
  if (HN < 1) { HN = 0; pushH(); }   /* a guard entry: the back button lands on it and stays on the form */
}
/* signed in before (a saved login session on this device) or joined as a maker from this device: the site root with no hash is not for them */
function returning() {
  if (CONFIG.WAITLIST || location.hash || location.search) return false;
  if (JOINED) return true;
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^sb-.+-auth-token$/.test(k)) { const v = JSON.parse(localStorage.getItem(k) || 'null'); if (v && (v.access_token || v.refresh_token || (v.currentSession && v.currentSession.access_token))) return true; } } } catch (e) { /* storage blocked: treat as a first visit */ }
  return false;
}
(function boot() {
  const st = history.state;
  if (mpSlug() !== null) {   /* a maker's personal page, opened straight from a link. After a reload the thank-you screen stays */
    const slug = mpSlug(), kept = st && st.bz && Array.isArray(st.stack) && st.stack[0] && st.stack[0].s === 'mpage' && st.stack[0].slug === slug ? st.stack[0] : null;
    S.stack = [kept && mpSentOK(kept.sent) ? { s: 'mpage', slug, sent: { ...kept.sent } } : { s: 'mpage', slug }]; BH = 1; HN = 0; replaceH();
  }
  else if (CFG_ON && G_BACK) googleLand();
  else if (CFG_ON && adminUrl()) { S.stack = [{ s: 'radmin' }]; BH = 0; HN = st && st.bz ? st.n : 0; replaceH(); }
  else if (CFG_ON && isStandalone() && ownerDevice() && !location.hash && !(st && st.bz)) { S.stack = [{ s: 'radmin' }]; BH = 0; HN = 0; replaceH(location.pathname + location.search + '#admin'); }   /* the app opened from the owner's home screen goes straight to the admin screen */
  else if (joinUrl()) gateJoin();
  else if (wsUrl()) { S.stack = [{ s: 'home' }, { s: 'rmaker', id: wsUrl().id }, wsUrl()]; BH = 1; HN = 0; replaceH(); }
  else if (mkUrl()) { S.stack = [{ s: 'home' }, { s: 'rmaker', id: mkUrl() }]; BH = 1; HN = 0; replaceH(); }
  else if (photoUrl()) { PHOTO_LINK = photoUrl(); S.stack = [{ s: 'home' }]; BH = 1; HN = 0; replaceH(location.pathname + location.search); S.stack = [{ s: 'home' }, { s: 'shop' }]; pushH(); }
  else if (inboxUrl()) { openInbox(); HN = 0; replaceH(); }
  else if (chatUrl()) { openChat(); HN = 0; replaceH(location.pathname + location.search); }
  else if (meUrl()) { S.stack = [{ s: 'home' }, { s: 'mine' }]; BH = 1; HN = 0; replaceH(); }
  else if (st && st.bz && Array.isArray(st.stack) && st.stack.length && st.stack.every(x => x && SCREENS[x.s] && x.s !== 'radmin' && !(x.s === 'join' && x.gate))) { S.stack = st.stack.map(x => ({ ...x })); HN = st.n || 0; BH = st.bh; }
  else if (returning()) { S.stack = [{ s: 'home' }]; HN = 0; BH = 1; replaceH(); S.stack = [{ s: 'home' }, { s: 'shop' }]; pushH(); }   /* someone who already has an account here opens straight on the works feed; back reaches home */
  else { S.stack = [{ s: 'home' }]; HN = 0; BH = 1; replaceH(); }
  if (cur().s === 'joined' && !cur().gate && S.stack.length < 2) S.stack = [{ s: 'home' }];
})();
window.addEventListener('hashchange', () => {
//@@beta
  if (/^#(login|copy)=/.test(location.hash)) { readMailLink(); if (!document.getElementById('sheet').hidden) hideSheet(); showCopy(); if (PENDING_LOGIN && SB) runLogin(); return; }   /* the site was already open when the button in the mail was tapped */
//@@end
  if (mpSlug() !== null && !gated()) { const slug = mpSlug(); if (cur().s !== 'mpage' || cur().slug !== slug) { closeSheet(true); S.stack = [{ s: 'mpage', slug }]; BH = 1; replaceH(); render(true); } else mpRefresh(); return; }
  if (joinUrl() && !gated() && cur().s !== 'joined') { gateJoin(); render(true); return; }
  if (wsUrl() && !gated()) { closeSheet(true); S.stack = [{ s: 'home' }, { s: 'rmaker', id: wsUrl().id }, wsUrl()]; BH = 1; replaceH(); render(true); return; }
  if (mkUrl() && !gated()) { S.stack = [{ s: 'home' }, { s: 'rmaker', id: mkUrl() }]; BH = 1; replaceH(); render(true); return; }
  if (inboxUrl() && !gated()) { closeSheet(true); openInbox(); replaceH(location.pathname + location.search); render(true); return; }
  if (chatUrl() && !gated()) { closeSheet(true); openChat(); replaceH(location.pathname + location.search); render(true); return; }
  if (meUrl() && cur().s !== 'mine' && !gated()) { showMe(); return; }
  if (photoUrl() && !gated()) { PHOTO_LINK = photoUrl(); S.stack = [{ s: 'home' }, { s: 'shop' }]; replaceH(location.pathname + location.search); render(true); openPhotoLink(); return; }
  if (CFG_ON && adminUrl() && cur().s !== 'radmin') { S.stack = [{ s: 'radmin' }]; BH = 0; replaceH(); render(true); if (isOwner() && !AD.loaded) adminLoad(); }
});
//@@live
loadLocalHearts();
//@@beta
loadLocalHearts(); loadLocalCols();
//@@end
realFromCache();
render();
BOOTED = true;
//@@beta
showCopy();
//@@end
/* arriving in the beta from the live admin: open the page or the view that was asked for there */
(function () {
  const m = IS_BETA && /^#bz-(tab|pv)=(home|shop|post|makers|mine|maker|buyer|guest)$/.exec(location.hash); if (!m) return;
  replaceH(location.pathname + location.search);
  if (m[1] === 'tab') { if (m[2] !== 'home') tab(m[2]); return; }
  let n = 0; const t = setInterval(() => { if (isOwner() && pvAllowed()) { clearInterval(t); pvSwitch(m[2]); } else if (++n > 60) clearInterval(t); }, 250);
})();
googleRestore().catch(() => {}).then(() => { loadBackend(); joinCodeBack().catch(() => {}); });
/* a public address for each of the two texts, for Google's sign-in screen: ?page=privacy, ?page=terms. Opened once it is known which sign-in buttons are on */
let PAGE_ASK = (/[?&]page=(privacy|terms)\b/.exec(location.search) || [])[1] || '';
function pageAsk() { const p = PAGE_ASK; PAGE_ASK = ''; if (p) { replaceH(location.pathname); ACT[p](); } }
if (PAGE_ASK) setTimeout(pageAsk, 2500);
</script>
//@@beta
<script src="../admin-taste.js" defer></script>
//@@end
</body>
</html>
