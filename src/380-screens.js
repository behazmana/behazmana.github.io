/* ---------- screens ---------- */
const head = (title, extra = '') => `<header class="top g">${S.stack.length > 1 && !gated() ? `<button class="round" data-act="back" aria-label="חזרה">${svg(UI.back)}</button>` : ''}<h1>${title}</h1>${extra}</header>`;
const SHUFFLE_ICON = '<path d="M4 7h3c5 0 5 10 10 10h3"/><path d="M4 17h3c2 0 3-1.5 4-3.5"/><path d="M13.5 9.5c1-1.6 2-2.5 3.500-2.5h3"/><path d="M18 4l3 3-3 3"/><path d="M18 14l3 3-3 3"/>';
const findBtn = () => `<button class="round" data-act="search" aria-label="חיפוש יוצרים">${svg(UI.search)}</button>`;
const legalLinks = (first = '') => `<div class="links-row">${first}<button type="button" class="link" data-act="privacy">מדיניות הפרטיות</button><button type="button" class="link" data-act="terms">תנאי השימוש</button></div>`;
const HOW = [
  ['כותבים בקשה', 'מה, איזה חומר ומתי', 'בקשה'],
  ['אנחנו מוצאים יוצר', 'כל יוצר אושר אצלנו אישית', 'יוצרים'],
  ['מדברים ישירות', 'מול היוצר עצמו', 'ביחד']];
/* the picture above the three steps: a request is written, the site finds a maker, the two talk. Hand-drawn in the site's own colours, sharp corners.
   Drawn in its final state, so it says everything without motion; motionFor() plays a short GSAP timeline once if GSAP can be loaded. */
/* "how it works": a small screen that scrolls from step to step. Without script (or with reduced motion) the three steps stand side by side. ?anim=a keeps the earlier drawing */
const flowCaps = () => '<div class="flow-caps" aria-hidden="true"><span class="f-c1">כותבים בקשה</span><span class="f-c2">בוחרים יוצרים</span><span class="f-c3">מדברים ישירות</span></div>';
const HOW_STEPS = ['כותבים בקשה', 'בוחרים יוצרים', 'מדברים ישירות', 'מתחדשים בהזמנה'];
/* the finished piece: a wrapped box opens and a handmade mug comes up out of it */
const GIFT_SVG = `<svg class="hw-gift" viewBox="30 8 164 156" focusable="false"><rect width="220" height="170" style="fill:var(--ground)"/>
  <rect class="g-in" x="58" y="92" width="104" height="14"/>
  <g class="g-cup">
    <path class="g-steam" d="M98 38c-7-7 7-12 0-20"/><path class="g-steam" d="M118 38c-7-7 7-12 0-20"/>
    <path class="g-handle" d="M134 60h6a13 13 0 0 1 0 26h-8"/>
    <path class="g-mug" d="M84 48h50v36a16 16 0 0 1-16 16h-18a16 16 0 0 1-16-16z"/>
    <path class="g-band" d="M86 62h46v9h-46z"/>
  </g>
  <rect class="g-box" x="58" y="102" width="104" height="58"/><rect class="g-band" x="101" y="102" width="18" height="58"/>
  <g class="g-lid"><rect class="g-box" x="50" y="86" width="120" height="20"/><rect class="g-band" x="101" y="86" width="18" height="20"/><path class="g-band" d="M110 86L86 70v16zM110 86l24-16v16z"/></g>
  <g class="g-sparks"><path class="g-spark" d="M60 50L46 42"/><path class="g-spark" d="M56 74H40"/><path class="g-spark" d="M164 42l14-9"/><path class="g-spark" d="M170 66h15"/></g>
</svg>`;
/* nine different pieces to choose from; the middle one, with the bands, is the mug that arrives at the end */
const HOW_CUPS = [
  '<path d="M4 8h13v2.5a6.5 6.5 0 0 1-13 0z"/><path d="M17 9.5h1a2.5 2.5 0 0 1 0 5h-2M3 20h15"/>',
  '<path d="M9 3h6M10 3v4c-3 1.5-5 4-5 7.5 0 3 1.8 6.5 4 6.5h6c2.2 0 4-3.5 4-6.5 0-3.5-2-6-5-7.5V3"/>',
  '<path d="M3.5 8h17c0 6-3.5 10-8.5 10S3.5 14 3.5 8zM9 18v2h6v-2"/>',
  '<path d="M6.8 10.5h8.4c1.6 1.2 2.4 2.7 2.4 4.3 0 2.7-2.2 4.7-4.8 4.7H9.2c-2.6 0-4.8-2-4.8-4.7 0-1.6.8-3.1 2.4-4.3z"/><path d="M7.6 10.5C7.8 8.6 9.2 7.4 11 7.4s3.2 1.2 3.4 3.1M11 7.4V5.6M17.4 16.4c2.8-.4 2.2-4.4 4.4-6.6l-2.3-.8c-1.2.9-1.4 2.3-2.6 3M4.8 12.6c-4-.9-4 5 .4 4.7"/>',
  '<path d="M5 5h11v10a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><path d="M16 8h1.5a3 3 0 0 1 0 6H16M5 9h11M5 12.5h11"/>',
  '<path d="M7 3h10l-1 7a4 4 0 0 1-8 0zM12 14v6M8 20h8"/>',
  '<path d="M7 5h8c2 3 2.5 6 2 9s-2.5 5-6 5-5.5-2-6-5 0-6 2-9z"/><path d="M17 9c3-.5 4 1 3 3s-2.4 2.6-3.2 2.6"/>',
  '<path d="M6 4h12l-1.6 16H7.6zM6.7 11c1.8-1.4 3.5 1.4 5.3 0s3.5-1.4 5.3 0"/>',
  '<path d="M6 13h12M7.2 13l1.1 7.5h7.4l1.1-7.5M12 13V8.2M12 8.6c0-3 1.9-4.9 5.2-5.1 0 3.2-1.9 5.1-5.2 5.1zM12 11c0-2.4-1.6-3.9-4.6-4 0 2.5 1.6 4 4.6 4z"/>'
];
function howHTML() {
  const ic = (k, on) => `<span class="hw-ic${on ? ' on' : ''}">${svg(UI['c_' + k])}${on ? `<span class="hw-fill">${svg(UI['c_' + k])}</span>` : ''}</span>`;
  const tile = (n, on) => `<span class="hw-tile${on ? ' on' : ''}"><span class="hw-ic">${svg(HOW_CUPS[n])}</span>${on ? `<span class="hw-ring"></span><span class="hw-chk">${svg(UI.tick)}</span>` : ''}</span>`;
  const msg = (who, short, dots) => `<span class="hw-msg ${who}"><span class="hw-bub${short ? ' short' : ''}${dots ? ' pic' : ''}">${dots ? `<span class="hw-shot">${svg(HOW_CUPS[4])}</span>` : '<i></i><i></i>'}</span>${dots ? '<span class="hw-dots"><i></i><i></i><i></i></span>' : ''}</span>`;
  const cap = n => `<b class="hw-cap">${HOW_STEPS[n]}</b>`;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return `<div class="how${still ? ' still' : ''}" role="img" aria-label="${HOW_STEPS.join(', ')}"><div class="hw-win" aria-hidden="true">
      <div class="hw-p hw-1"><span class="hw-slip"><span class="hw-pick">${ic('wood')}${ic('ceramic', 1)}${ic('textile')}</span><i class="hw-line"></i><i class="hw-line"></i><i class="hw-line"></i><i class="hw-line"></i></span>${cap(0)}</div>
      <div class="hw-p hw-2"><span class="hw-tiles">${HOW_CUPS.map((c, n) => tile(n, n === 4)).join('')}</span>${cap(1)}</div>
      <div class="hw-p hw-3"><span class="hw-chat">${msg('them')}${msg('me', 1)}${msg('them', 1, 1)}</span>${cap(2)}</div>
      <div class="hw-p hw-4">${'<span class="hw-bit"></span>'.repeat(18)}${GIFT_SVG}${cap(3)}</div>
    </div><div class="hw-title" aria-hidden="true">${HOW_STEPS.map(t => `<span>${t}</span>`).join('')}</div>
    <div class="hw-steps" aria-hidden="true">${HOW_STEPS.map(() => '<b><i></i></b>').join('')}</div></div>`;
}
/* the hand-over to the creations: a collage of real works, on a dark chocolate ground */
let HW = null, HOMEI = [];
function homeWorks() {
  if (!REAL.list.length) return '';
  const key = REAL.list.map(m => m.id + m.photos.length).join(',');
  if (!HW || HW.key !== key) HW = { key, items: mixPhotos(REAL.list).slice(0, 12) };
  if (HW.items.length < 3) return '';
  const items = HW.items.slice(0, HW.items.length - HW.items.length % 3);   /* whole rows only */
  HOMEI = items.map(x => ({ k: 'p', p: x.p, m: x.m }));
  return `<section class="hworks bleed g" aria-labelledby="h-works"><h2 class="sec-title" id="h-works">מהידיים של היוצרים</h2>
    <div class="hw-grid">${items.map((x, i) => `<button type="button" class="dimg" id="dt-${i}" data-act="dphoto" data-v="${i}" aria-haspopup="dialog" aria-expanded="false" aria-label="${esc('להגדלה, עבודה של ' + x.m.name)}"><img ${smAttrs(x.p)} width="300" height="300" alt="" loading="lazy" decoding="async" draggable="false"></button>`).join('')}</div>
    <button type="button" class="btn paper block" data-act="tab" data-v="shop">לכל היצירות</button></section>`;
}
const FLOW_SVG = `<svg class="flow-svg" viewBox="0 0 360 170" role="img" aria-label="הבקשה נכתבת, בוחרים יוצר מתאים, ומדברים איתו ישירות" focusable="false">
  <rect class="f-bg" width="360" height="170"/>
  <g class="f-b1"><rect class="f-stamp" x="289" y="10" width="22" height="22"/><text class="f-num" x="300" y="26" text-anchor="middle">1</text></g>
  <g class="f-b2"><rect class="f-stamp" x="169" y="10" width="22" height="22"/><text class="f-num" x="180" y="26" text-anchor="middle">2</text></g>
  <g class="f-b3"><rect class="f-stamp" x="49" y="10" width="22" height="22"/><text class="f-num" x="60" y="26" text-anchor="middle">3</text></g>
  <path class="f-arr f-a1" d="M280 21H206M212 16L204 21L212 26"/>
  <path class="f-arr f-a2" d="M160 21H86M92 16L84 21L92 26"/>
  <g class="f-slip"><rect class="f-paper" x="268" y="46" width="64" height="84"/><rect class="f-stamp" x="268" y="46" width="64" height="14"/>
    <rect class="f-ink f-l" x="276" y="70" width="48" height="4"/><rect class="f-ink f-l" x="284" y="82" width="40" height="4"/><rect class="f-ink f-l" x="278" y="94" width="46" height="4"/><rect class="f-ink f-l" x="296" y="106" width="28" height="4"/></g>
  <g class="f-makers">
    <g class="f-m"><rect class="f-tone" x="128" y="44" width="30" height="30"/><path class="f-glyph" d="M135 54H151L148 66H138Z"/></g>
    <g class="f-m"><rect class="f-tone" x="168" y="44" width="30" height="30"/><path class="f-glyph" d="M174 66L183 52L192 66Z"/></g>
    <g class="f-m"><rect class="f-tone" x="208" y="44" width="30" height="30"/><path class="f-glyph" d="M214 52H232M214 59H232M214 66H232" /></g>
    <g class="f-m"><rect class="f-tone" x="148" y="92" width="30" height="30"/><path class="f-glyph" d="M156 100V114M163 100V114M170 100V114"/></g>
    <g class="f-m f-hit"><rect class="f-tone" x="188" y="92" width="30" height="30"/><rect class="f-target" x="188" y="92" width="30" height="30"/><path class="f-glyph2" d="M196 107L203 100L210 107L203 114Z"/></g>
  </g>
  <g class="f-glass"><circle class="f-lens" cx="0" cy="0" r="19"/><path class="f-handle" d="M13.5 13.5L28 28"/></g>
  <g class="f-mini"><rect class="f-paper" x="289" y="68" width="22" height="28"/><rect class="f-stamp" x="289" y="68" width="22" height="6"/></g>
  <g class="f-talk">
    <rect class="f-paper f-bub1" x="46" y="44" width="62" height="30"/><path class="f-paper f-bub1" d="M96 74H104L104 82Z"/>
    <rect class="f-ink f-bub1" x="62" y="53" width="38" height="4"/><rect class="f-ink f-bub1" x="74" y="62" width="26" height="4"/>
    <rect class="f-stamp f-bub2" x="12" y="88" width="62" height="30"/><path class="f-stamp f-bub2" d="M24 118H16L16 126Z"/>
    <rect class="f-onstamp f-bub2" x="28" y="97" width="38" height="4"/><rect class="f-onstamp f-bub2" x="36" y="106" width="30" height="4"/>
    <rect class="f-paper f-who" x="84" y="134" width="20" height="20"/><rect class="f-stamp f-who" x="16" y="134" width="20" height="20"/>
    <path class="f-link f-who" d="M42 144H78"/>
  </g>
</svg>`;
/* the hero photo settles once (scale 1.04 to 1, 1.2 s). A re-render inside that window carries on from where it was instead of starting over. */
let DRIFT_T0 = 0;
function driftAttr() { const now = performance.now(); if (!DRIFT_T0) DRIFT_T0 = now; const t = now - DRIFT_T0; return t < 1150 ? ` data-drift style="animation-delay:-${Math.round(t)}ms"` : ''; }
const fitCraft = m => S.mcraft === 'all' || (S.mcraft === 'workshops' ? !!m.workshops : mcrafts(m).includes(S.mcraft));

const SCREENS = {
  home: () => `<header class="mast zig g"><button type="button" class="round mast-search" data-act="search" aria-label="חיפוש יוצרים">${svg(UI.search)}</button>
      ${mastAuth()}<h1 class="sr">בהזמנה · עבודת יד לפי הזמנה</h1><span class="blogo blogo-primary mast-logo" aria-hidden="true"></span></header>
    <div class="stack g home">
      <section aria-labelledby="h-how"><div class="sec-head"><h2 class="sec-title" id="h-how">איך זה עובד</h2></div>
        ${FLOW_A ? `<div class="tale zig"><div class="flow">${FLOW_SVG}${flowCaps()}</div></div>` : howHTML()}
        <div class="how-cta"><button type="button" class="btn block" data-act="tab" data-v="post">לכתוב בקשה</button></div></section>
      ${homeWorks()}
      ${CONFIG.SELLING ? homeStrip() : ''}
      <section aria-labelledby="h-real"><div class="sec-head"><h2 class="sec-title" id="h-real">יוצרים שהצטרפו</h2></div>
        ${makersBlock(REAL.list, 6)}${REAL.list.length ? '<p class="approved">כל יוצר אושר אצלנו אישית</p>' : ''}</section>
      ${latestReviewsHTML()}
      <div class="bleed"><section class="clayfield g" aria-labelledby="h-reply"><p class="say">יש לכם רעיון?</p>
          <div class="reply"><h2 id="h-reply">ספרו לנו מה תרצו</h2><p>כמה מילים: מה, חומר ומתי. היוצר יציע מחיר.</p><button class="btn" data-act="tab" data-v="post">לכתוב בקשה</button></div></section>
        <footer class="backside g"><span class="blogo blogo-word logo-line" aria-hidden="true"></span><p class="sign">כתבו לנו</p>
          <div class="links-col">${CFG_ON && CH.st !== 'gone' ? '<button type="button" class="link" data-act="chat">לשליחת הודעה</button>' : ''}${mailLink('שלום מבהזמנה')}</div>
          <p>האתר חדש. נשמח לשמוע מכם.</p>
          ${legalLinks('<button type="button" class="link" data-act="vision">מי אנחנו</button>')}<p class="imprint">בהזמנה · עבודת יד, לפי הזמנה</p></footer></div>
    </div>`,

  wait: () => { const reg = JOINED || MYREQ.length || AD.session;
    return `<header class="top g on-dark"><img class="corner-mark" src="{{UP}}logo/mark-slip.svg" width="22" height="28" alt="בהזמנה"><span class="grow"></span><button type="button" class="link sm" data-act="tab" data-v="mine">החשבון שלי</button></header>
    <section class="hero"><div class="photo"><img${driftAttr()} src="{{UP}}img/h/${HERO.k}-880.jpg" srcset="{{UP}}img/h/${HERO.k}-480.jpg 480w, {{UP}}img/h/${HERO.k}-880.jpg 880w" sizes="(max-width: 440px) 100vw, 440px" width="880" height="640" alt="${esc(HERO.alt)}" loading="eager" fetchpriority="high" decoding="async" draggable="false"></div>
      <div class="slip-wrap g"><div class="slip zig"><span class="blogo blogo-primary logo-big" aria-hidden="true"></span>
        <h1>${reg ? 'שמרנו את הפרטים' : 'שומרים לכם מקום'}</h1><p>${reg ? 'שמרנו את הפרטים. נחזור אליכם כשיש התאמה.' : 'האתר עוד לא נפתח. אפשר להירשם כבר עכשיו, ונחזור אליכם כשיש התאמה.'}</p>
        <div class="acts"><button class="btn" data-act="ask">מחפשים יצירה? כתבו לנו</button>${authPair()}</div></div></div><div class="below-slip"></div></section>
    <div class="stack g">
      <section aria-labelledby="h-wait"><div class="sec-head"><h2 class="sec-title" id="h-wait">מה קורה אחר כך</h2></div>
        <div class="tale zig"><div class="tale-row"><div class="what"><b>קוראים בעצמנו</b><span>כל הרשמה של יוצרים.</span></div></div>
          <div class="tale-row"><div class="what"><b>מחפשים התאמה</b><span>לפי תחום, מקום ועבודות.</span></div></div>
          <div class="tale-row"><div class="what"><b>חוזרים אליכם</b><span>במייל או בטלפון.</span></div></div></div></section>
      ${REAL.list.length || realState() === 'loading' ? `<section aria-labelledby="h-who"><div class="sec-head"><h2 class="sec-title" id="h-who">מי כבר איתנו</h2></div>${makersBlock(REAL.list)}</section>` : ''}
      <footer class="backside g"><span class="blogo blogo-word logo-line" aria-hidden="true"></span><p class="sign">כתבו לנו</p>
          <div class="links-col">${mailLink('שלום מבהזמנה')}</div>
          ${legalLinks('<button type="button" class="link" data-act="vision">מי אנחנו</button>')}<p class="imprint">בהזמנה · עבודת יד, לפי הזמנה</p></footer>
    </div>`; },

  makers: () => { const list = REAL.list.filter(fitCraft), crafts = new Set(REAL.list.flatMap(mcrafts));
    return `${head('היוצרים', REAL.list.length ? findBtn() : '')}
    <div class="stack tight g">
      <p class="muted">כולם אושרו אצלנו אישית.</p>
      ${(REAL.list.length > 1 && crafts.size > 1) || REAL.list.some(m => m.workshops) ? `<div class="filters bleed" role="group" aria-label="סינון לפי תחום">${[['all', 'הכל'], ...(REAL.list.some(m => m.workshops) ? [['workshops', 'סדנאות']] : []), ...Object.entries(CRAFTS).filter(([k]) => crafts.has(k)), ...(crafts.has('other') ? [['other', 'אחר']] : [])].map(([k, v]) => `<button data-act="mcraft" data-v="${k}" aria-pressed="${S.mcraft === k}">${v}</button>`).join('')}</div>` : ''}
      ${REAL.list.length && !list.length ? `<p class="empty">עוד אין יוצרים ב${CRAFTS[S.mcraft] || (S.mcraft === 'workshops' ? 'סדנאות' : 'תחום הזה')}.</p>` : makersBlock(list)}
      ${REAL.list.length ? '<button class="btn block" data-act="tab" data-v="post">לכתוב בקשה</button>' : ''}
    </div>`; },

  /* a real maker (approved, from public_makers): full story and photos. Every field goes through esc(). */
  rmaker: ({ id }) => { const m = makerById(id);
    if (!m) return `${head('יוצר')}<div class="stack g">${realState() === 'loading' ? '<p class="muted ldp" role="status">טוענים...</p>' : '<p class="empty">לא מצאנו את היוצר הזה.</p>'}</div>`;
    const face = m.portrait || m.photos[0], works = m.portrait ? m.photos : m.photos.slice(1);   /* old rows have no portrait: their first photo stands in */
    return `${head(`<span class="sr">פרופיל של ${esc(m.name)}</span>`)}<section class="banner" style="${themeVars(m)}">${face ? zoomBtn(m, face, rImg(face, `${m.name}`, BUCKET, true)) : ''}
      <div class="copy g"><h2>${esc(m.name)}</h2><span class="where">${esc(craftsLine(m))}${m.city ? ` · ${esc(m.city)}` : ''}</span></div></section>
    <div class="stack g">
      ${m.address ? `<p class="raddr"><span class="muted">כתובת</span> ${esc(m.address)}</p>` : ''}
      ${profileButtons(m)}
      ${m.story ? `<section><div class="sec-head"><h2 class="sec-title">הסיפור</h2></div><p class="rstory">${esc(m.story)}</p></section>` : ''}
      ${workshopSection(m)}
      ${works.length ? `<section><div class="sec-head"><h2 class="sec-title">מהעבודות</h2></div><div class="strip">${works.map((p, i) => zoomBtn(m, p, rImg(p, `עבודה של ${m.name}, ${i + 1}`))).join('')}</div></section>` : ''}
      ${reviewsHTML(m)}
      <div class="quiet-row">${favLink(m)}${shareBtn(m)}</div>
    </div>`; },

  search: () => `<header class="top g">${S.stack.length > 1 ? `<button class="round" data-act="back" aria-label="חזרה">${svg(UI.back)}</button>` : ''}<h1 class="sr">חיפוש יוצרים</h1>
//@@live
      <form class="search sq" data-form="search" role="search">${svg(UI.search)}<input id="sq" name="q" type="search" value="${esc(S.sq)}" maxlength="80" aria-label="חיפוש יוצרים ויצירות" aria-describedby="sq-status" aria-controls="sq-results" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"><button type="button" class="sq-clear" data-act="sqclear" aria-label="ניקוי החיפוש" ${S.sq ? '' : 'hidden'}>${svg(UI.close)}</button><button type="button" class="mapbtn" data-act="openmap" aria-label="מפת היוצרים">${svg(UI.map)}<span aria-hidden="true">מפה</span></button></form></header>
//@@beta
      <form class="search sq" data-form="search" role="search">${svg(UI.search)}<input id="sq" name="q" type="search" value="${esc(S.sqd ?? S.sq)}" maxlength="80" aria-label="חיפוש יוצרים ויצירות" aria-describedby="sq-status" aria-controls="sq-results" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"><button type="button" class="sq-clear" data-act="sqclear" aria-label="ניקוי החיפוש" ${(S.sqd ?? S.sq) ? '' : 'hidden'}>${svg(UI.close)}</button><button type="button" class="mapbtn" data-act="openmap" aria-label="מפת היוצרים">${svg(UI.map)}<span aria-hidden="true">מפה</span></button></form></header>
//@@end
    <div class="stack tight g"><p class="small muted sq-status" id="sq-status" role="status" aria-live="polite">${esc(searchStatus())}</p><div id="sq-results" class="stack tight" style="padding:0">${searchHTML()}</div></div>`,

  /* joining as a maker. Whoever came here to sign up sees only this form: no tab bar and no way into the site until it is sent. */
//@@live
  join: () => `${head('להצטרף כיוצרים')}
//@@beta
  join: ({ lock } = {}) => `${head('להצטרף כיוצרים')}
//@@end
    <div class="stack tight g">
      <h2 class="display">ספרו לנו עליכם</h2>
//@@live
      <p class="muted">אנחנו קוראים כל הרשמה בעצמנו וחוזרים אליכם.</p>
//@@beta
      <p class="muted">${lock ? 'מלאו את הפרטים, והוסיפו תמונה שלכם ותמונות של העבודות. אחרי השליחה האתר ייפתח לכם.' : 'אנחנו קוראים כל הרשמה בעצמנו וחוזרים אליכם.'}</p>
//@@end
      ${CFG_ON ? '' : '<p class="note" role="note">מצב הדגמה: לא נשלח ולא נשמר דבר.</p>'}
      <form class="f" data-form="join" novalidate>
        ${CFG_ON ? googleHTML('join') : ''}
        <p class="hint">כוכבית (<span aria-hidden="true">*</span><span class="sr">כוכבית</span>) מסמנת שדה חובה.</p>
        <fieldset class="field joinoffer" id="j-offer" ${REAL.workshops ? '' : 'hidden'}><legend class="lbl">מה תרצו להציע?</legend>
          <label class="opt"><input type="checkbox" name="offer_orders" id="j-off-o" checked><span class="grow">עבודות בהזמנה</span></label>
          <label class="opt"><input type="checkbox" name="offer_ws" id="j-off-w"><span class="grow">סדנאות</span></label>
          <span class="hint">אפשר לבחור את שתיהן.</span></fieldset>
        <div class="field"><label for="j-name">שם ${STAR}</label><input class="input" id="j-name" name="name" maxlength="80" autocomplete="name" aria-required="true"></div>
        <div class="field"><label for="j-city">עיר מגורים ${STAR}</label><input class="input" id="j-city" name="city" data-city maxlength="60" autocomplete="off" aria-required="true"></div>
//@@live
        <div class="field addrfield" ${REAL.address ? '' : 'hidden'}><label for="j-addr">כתובת ${STAR}</label><input class="input" id="j-addr" name="address" maxlength="120" autocomplete="street-address" aria-required="true" aria-describedby="j-addr-h"><span class="hint" id="j-addr-h">זה יעזור לקונים למצוא אתכם. הכתובת תופיע בעמוד שלכם. במקום בלי רחובות, מספיק שם היישוב.</span></div>
//@@beta
        <div class="field addrfield" ${REAL.address ? '' : 'hidden'}><label for="j-addr">כתובת ${STAR}</label><input class="input" id="j-addr" name="address" maxlength="120" autocomplete="street-address" aria-required="true" aria-describedby="j-addr-h"><span class="hint" id="j-addr-h">זה יעזור לקונים למצוא אתכם. הכתובת תופיע בעמוד שלכם, והתמונה שלכם תעמוד לידה במפת היוצרים (לא בדיוק על הבית). במקום בלי רחובות, מספיק שם היישוב.</span></div>
//@@end
        <fieldset class="field"><legend class="lbl"><span id="j-craft-l">תחום</span> ${STAR} <span class="m">(אפשר לבחור כמה)</span></legend>
          <div class="tiles">${Object.entries(CRAFTS).map(([k, v]) => `<label class="tile"><input type="checkbox" name="crafts" value="${k}" id="jc-${k}"><span class="face">${svg(UI['c_' + k])}<span class="tl">${v}</span>${svg(UI.tick).replace('<svg ', '<svg class="tick" ')}</span></label>`).join('')}
            <label class="tile"><input type="checkbox" name="crafts" value="other" id="jc-other"><span class="face">${svg(UI.c_other)}<span class="tl">אחר</span>${svg(UI.tick).replace('<svg ', '<svg class="tick" ')}</span></label></div>
          <span class="sr" id="j-other-live" role="status" aria-live="polite"></span></fieldset>
        <div class="field" id="j-other-f" hidden><label for="j-other">איזה תחום? ${STAR}</label><input class="input" id="j-other" name="craft_other" maxlength="40" autocomplete="off" aria-required="true" placeholder="למשל: זכוכית, בדים, נייר"></div>
        <div class="field"><label for="j-email">מייל ${STAR}</label><input class="input" id="j-email" name="email" type="email" dir="ltr" maxlength="120" autocomplete="email" inputmode="email" aria-required="true"></div>
        <div class="field"><label for="j-phone">טלפון ${STAR}</label><input class="input" id="j-phone" name="phone" type="tel" dir="ltr" maxlength="30" autocomplete="tel" inputmode="tel" aria-required="true" aria-describedby="j-contact-h"><span class="hint" id="j-contact-h">נציג באתר את המייל והטלפון אחרי האישור. אפשר לבקש הסרה בכל עת.</span></div>
        <div class="field"><span class="lbl" id="j-pr-l">תמונה שלכם ${STAR}<span class="sr">, חובה</span></span><div class="pt-row"><div class="photos" id="portrait" role="group" aria-labelledby="j-pr-l">${portraitHTML()}</div></div>
          <input type="file" id="j-pfile" accept="image/jpeg,image/png,image/webp" hidden aria-label="בחירת תמונה שלכם">
          <span class="hint">תמונה שלכם, בסדנה או ליד עבודה.</span><span class="hint" id="j-prmsg" role="status" aria-live="polite"></span></div>
//@@live
        <div class="field"><span class="lbl" id="j-ph-l">תמונות של העבודות שלכם <span id="j-ph-req">${STAR}<span class="sr">, חובה</span></span><span class="m" id="j-ph-opt" hidden>(לא חובה)</span></span><div class="photos" id="photos" role="group" aria-labelledby="j-ph-l">${photosHTML()}</div>
//@@beta
        <div class="field"><span class="lbl" id="j-ph-l">תמונות של העבודות שלכם <span id="j-ph-req">${STAR}<span class="sr">, חובה</span></span><span class="m" id="j-ph-opt" hidden>(לא חובה)</span></span><div class="photos" id="photos" role="group" aria-labelledby="j-ph-l">${jWorksHTML()}</div>
//@@end
          <input type="file" id="j-file" accept="image/jpeg,image/png,image/webp" multiple hidden aria-label="בחירת תמונות של העבודות">
//@@live
          <span class="hint">עבודות שהכנתם בעצמכם: אחת לפחות ועד ${MAX_PHOTOS}. צלמו ליד חלון, על רקע פשוט, עבודה אחת במרכז ובלי טקסט או מודעות על התמונה. אנחנו מקטינים אותן ומסירים מהן מיקום ופרטי מצלמה. עד 60MB (JPG, PNG או WebP).</span><span class="hint" id="j-ph-ws" hidden>בסדנה בלבד אפשר לדלג על התמונות האלה. את תמונות הסדנה אפשר להוסיף אחר כך באזור האישי.</span><span class="hint" id="j-pmsg" role="status" aria-live="polite">${JP.length ? photoCount() : ''}</span></div>
//@@beta
          <span class="hint">עבודות שהכנתם בעצמכם: אחת לפחות ועד ${MAX_PHOTOS}. בחרו מהגלריה תמונות יפות וברורות: אור טוב, רקע פשוט, עבודה אחת במרכז ובלי טקסט או מודעות על התמונה. אנחנו מקטינים אותן ומסירים מהן מיקום ופרטי מצלמה. עד 60MB (JPG, PNG או WebP).</span><span class="hint">שם ותיאור עוזרים לקונים למצוא את היצירה בחיפוש. לא חובה.</span><span class="hint" id="j-ph-ws" hidden>בסדנה בלבד אפשר לדלג על התמונות האלה. את תמונות הסדנה אפשר להוסיף אחר כך באזור האישי.</span><span class="hint" id="j-pmsg" role="status" aria-live="polite">${JP.length ? photoCount() : ''}</span></div>
//@@end
        ${socFields('j', [], REAL.socials)}
        ${wsFields('j', {}, REAL.workshops, '', true)}
        <div class="field"><label for="j-story">הסיפור שלכם <span class="m">(לא חובה)</span></label><textarea class="input" id="j-story" name="story" rows="3" maxlength="1000" aria-describedby="j-story-c"></textarea>${storyHint('j-story-c', '')}</div>
        <div class="field"><label class="opt"><input type="checkbox" id="j-consent" name="consent" aria-required="true"><span class="grow">מסכימים לתנאי השימוש ולמדיניות הפרטיות ${STAR}</span></label>
          ${legalLinks()}</div>
        <div class="hp" aria-hidden="true"><label for="j-hp">אל תמלאו את השדה הזה</label><input id="j-hp" name="hp_site" type="text" tabindex="-1" autocomplete="off"></div>
        <p class="form-err" id="j-err" role="alert" hidden></p>
        ${CFG_ON ? `<p class="small muted" id="j-verify">${AD.session && AD.session.user && AD.session.user.email ? `מחוברים עם ${esc(AD.session.user.email)}. אם תכתבו מייל אחר, נאמת אותו עם קוד.` : 'לפני שההרשמה נשלחת נאמת את המייל עם קוד.'}</p>` : ''}
        <button class="btn block" type="submit">שליחת ההרשמה</button>
      </form>
//@@beta
      ${lock ? '<div class="links-row"><button type="button" class="link" data-act="mkbuyer">באתי להזמין, לא ליצור</button><button type="button" class="link" data-act="mkout">התנתקות</button></div>' : ''}
//@@end
    </div>`,

  joined: ({ name = '', demo }) => `${head('<span class="sr">תודה</span>')}
    <div class="stack g"><div class="thanks zig"><span class="stamp">${demo ? 'הדגמה' : 'התקבל'}</span><h2 class="display">תודה${name ? `, ${esc(name)}` : ''}.${demo ? ' זו הייתה הדגמה.' : ''}</h2>
      <p>${demo ? 'שום דבר לא נשלח ולא נשמר.' : 'נקרא בעצמנו ונחזור אליכם. אחרי האישור הפרופיל יעלה לאתר.'}</p>
      ${demo ? `<button class="btn" data-act="seesite">${WAITING() ? 'חזרה לדף הראשי' : 'לאתר'}</button></div>` : `</div>${waCard()}<button class="btn ghost" data-act="seesite">${WAITING() ? 'חזרה לדף הראשי' : 'לאתר'}</button>`}</div>`,

  /* the owner's screen, only at #admin: magic-link login, then what waits for a decision */
  radmin: () => { let body;
    if (AD.failed) body = '<p class="form-err" role="alert">אין חיבור לשרת כרגע. נסו לרענן את הדף.</p>';
    else if (!SB) body = '<p class="muted" role="status">מתחברים...</p>';
    else if (!AD.session) body = `<section class="panel"><h2 class="sec-title">כניסה לבעלים</h2><p>${CONFIG.CODE_LOGIN ? 'נשלח קוד כניסה חד־פעמי בן 8 ספרות' : 'נשלח קישור כניסה חד־פעמי'} אל המייל של הבעלים.${CONFIG.CODE_LOGIN ? '' : ' פותחים אותו במכשיר הזה.'}</p>
        ${AD.msg ? `<p class="${AD.msgErr ? 'form-err' : 'form-ok'}" role="status">${esc(AD.msg)}</p>` : ''}
        ${AD.codeSent && CONFIG.CODE_LOGIN ? `<form class="f" data-form="radcode" novalidate><div class="field"><label for="ad-code">הקוד מהמייל</label><input class="input" id="ad-code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="80" dir="ltr" aria-required="true"></div><button type="submit" class="btn block" ${AD.busy ? 'disabled' : ''}>${AD.busy ? 'בודקים...' : 'כניסה'}</button></form><button class="link" type="button" data-act="radlogin" ${AD.busy ? 'disabled' : ''}>לשלוח קוד חדש</button>` : `<button class="btn" data-act="radlogin" ${AD.busy ? 'disabled' : ''}>${CONFIG.CODE_LOGIN ? 'שליחת קוד כניסה' : 'שליחת קישור כניסה'}</button>`}</section>`;
    else if (!isOwner()) body = '<section class="panel"><h2 class="sec-title">המסך הזה לבעלים בלבד</h2><p>נכנסתם עם מייל שאינו של הבעלים.</p><button class="btn ghost" data-act="radlogout">יציאה</button></section>';
    else if (!AD.loaded && !AD.err) body = '<p class="muted ldp" role="status">טוענים...</p>';
    else body = adminBody();
    return `${head('ניהול')}<div class="stack g">${body}</div>`; }
};

