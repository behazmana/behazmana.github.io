/* בהזמנה: "מה אנשים אוהבים" in the owner's admin screen. Counts only: which work photos get the most hearts and saves into
   collections, and how many there are. Never who. Data: public.taste_summary() (supabase/add-taste-summary.sql), owner only.
   Uses the page's own globals (SB, isOwner, cur, esc, rImg, photoURL). Puts itself above "בקשות" whenever the admin screen is drawn. */
(function () {
  'use strict';
  var T = { data: null, at: 0, busy: false, err: '' };
  var ready = function () { try { return typeof SB !== 'undefined' && SB && typeof isOwner === 'function' && isOwner() && cur().s === 'radmin'; } catch (e) { return false; } };

  function grid(list, word) {
    if (!list || !list.length) return '<p class="small muted">עוד אין.</p>';
    return '<div class="strip" style="grid-template-columns:repeat(4,1fr)">' + list.map(function (x) {
      var label = x.n + ' ' + word;
      return '<a href="' + esc(location.pathname) + '#maker=' + esc(x.m) + '" target="_blank" rel="noopener" aria-label="' + esc(label) + ', פתיחת היוצר" style="position:relative;display:block">'
        + rImg(x.p, '') + '<span style="position:absolute;inset-inline-start:4px;bottom:4px;background:var(--ink, #1f2619);color:var(--paper, #fff);font-size:12px;line-height:1;padding:4px 6px">' + esc(String(x.n)) + '</span></a>';
    }).join('') + '</div>';
  }

  function html() {
    var d = T.data, body;
    if (T.err) body = '<p class="form-err" role="alert">' + esc(T.err) + '</p>';
    else if (!d) body = '<p class="small muted" role="status">טוענים...</p>';
    else body = '<p class="small muted">' + esc(d.likes + ' לבבות מ־' + d.likers + ' אנשים · ' + d.collections + ' אוספים של ' + d.collectors + ' אנשים, ובהם ' + d.saved + ' תמונות שמורות') + '</p>'
      + '<h3 class="small" style="margin-top:8px">הכי נשמרות באוספים</h3>' + grid(d.top_saved, 'אנשים שמרו')
      + '<h3 class="small" style="margin-top:8px">הכי הרבה לבבות</h3>' + grid(d.top_liked, 'לבבות')
      + '<p class="small muted">רק מספרים, בלי מי. הלבבות והאוספים שלכם לא נספרים.' + (d.from_live ? ' בבטא: המספרים מהאתר החי.' : '') + '</p>';
    return '<section aria-labelledby="a-taste" id="adm-taste"><div class="sec-head"><h2 class="sec-title" id="a-taste">מה אנשים אוהבים</h2></div>'
      + '<div class="panel">' + body + '</div></section>';
  }

  function place() {
    if (!ready()) return;
    var rq = document.getElementById('a-rq'); if (!rq) return;
    var sec = rq.closest('section'), old = document.getElementById('adm-taste');
    if (old && old.nextElementSibling === sec && old.dataset.at === String(T.at) + T.err) return;
    if (old) old.remove();
    sec.insertAdjacentHTML('beforebegin', html());
    document.getElementById('adm-taste').dataset.at = String(T.at) + T.err;
    if (!T.busy && Date.now() - T.at > 5 * 60 * 1000) load();
  }

  async function load() {
    T.busy = true;
    try {
      var r = await SB.rpc('taste_summary');
      if (r.error) T.err = /taste_summary|404|PGRST202/.test(String(r.error.message || r.error.code)) ? 'כדי לראות את זה, צריך להריץ את supabase/add-taste-summary.sql.' : 'הנתונים לא נטענו. נסו לרענן.';
      else { T.data = r.data; T.err = ''; }
    } catch (e) { T.err = 'הנתונים לא נטענו. נסו לרענן.'; }
    T.at = Date.now(); T.busy = false; place();
  }

  new MutationObserver(function () { if (document.getElementById('a-rq') && !document.getElementById('adm-taste')) place(); })
    .observe(document.documentElement, { childList: true, subtree: true });
})();
