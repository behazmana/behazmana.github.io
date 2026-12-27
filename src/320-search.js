/* ---------- search: free words across the makers who joined ----------
   Forgiving in Hebrew: niqqud, punctuation and final letters are ignored; a leading ה/ו/ב/ל/מ/ש/כ may be dropped;
   plurals in ים/ות meet their singular; everyday and English words reach a craft ("ארנק" finds makers in leather);
   one wrong, missing, extra or swapped letter is forgiven in words of 4 letters or more ("ארנקק", "אנרק"). */
const FINAL = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
const norm = s => String(s).toLowerCase().replace(/[־\-–_/]/g, ' ').replace(/[֑-ׇ]/g, '').replace(/[׳״'"`]/g, '')
  .replace(/[ךםןףץ]/g, c => FINAL[c]).replace(/[^א-תa-z0-9]+/g, ' ').trim();
const toks = s => norm(s).split(' ').filter(Boolean);
const PREFIXES = ['וכש', 'וה', 'וש', 'וב', 'ול', 'ומ', 'וכ', 'שה', 'שב', 'של', 'שמ', 'מה', 'בה', 'לה', 'כה', 'כש', 'ה', 'ו', 'ב', 'ל', 'מ', 'ש', 'כ'];
const isHe = w => /[א-ת]/.test(w);
function sing(w) {
  const out = [w];
  if (!isHe(w)) { if (w.length > 3 && w.endsWith('s')) out.push(w.slice(0, -1)); return out; }
  if (w.length >= 4 && w.endsWith('ימ')) out.push(w.slice(0, -2));
  if (w.length >= 4 && w.endsWith('ות')) { const b = w.slice(0, -2); out.push(b, b + 'ה', b + 'ת'); if (b.endsWith('א')) out.push(b.slice(0, -1) + 'ת'); }
  return out;
}
//@@beta
const FORMS = new Map();   /* the same words are asked about thousands of times in one search: worked out once */
//@@end
function forms(w) {
//@@beta
  let out = FORMS.get(w); if (out) return out;
//@@end
  const base = [w];
  if (isHe(w)) PREFIXES.forEach(p => { if (w.startsWith(p) && w.length - p.length >= 2) base.push(w.slice(p.length)); });
//@@live
  return new Set(base.flatMap(sing));
//@@beta
  out = new Set(base.flatMap(sing));
  if (FORMS.size > 20000) FORMS.clear();
  FORMS.set(w, out); return out;
//@@end
}
/* true when a and b differ by at most one letter (changed, added, removed, or two neighbours swapped) */
function near(a, b) {
  if (a === b) return true;
  const la = a.length, lb = b.length; if (Math.abs(la - lb) > 1) return false;
  if (la === lb) { let i = 0; while (i < la && a[i] === b[i]) i++; if (a.slice(i + 1) === b.slice(i + 1)) return true;
    return i + 1 < la && a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2); }
  const [s, l] = la < lb ? [a, b] : [b, a]; let i = 0; while (i < s.length && s[i] === l[i]) i++; return s.slice(i) === l.slice(i + 1);
}
const STOPW = new Set(['עם', 'של', 'את', 'או', 'גם', 'על', 'בשביל', 'עבור', 'לי', 'שלי', 'מתנה', 'מתנות', 'for', 'with', 'the', 'a', 'an', 'of', 'and', 'gift', 'אני', 'אנחנו', 'רוצה', 'רוצים', 'מחפש', 'מחפשת', 'מחפשים', 'צריך', 'צריכה', 'משהו', 'איזה', 'איזו', 'כמו', 'מישהו', 'שעושה', 'עושים', 'שמכין', 'כל', 'זה', 'מה'].map(norm));
/* everyday words for each craft: a maker in that craft is found by them even if the words are not in their story */
const CRAFT_WORDS = {
  wood: 'עץ wood wooden נגר נגרות שולחן table קרש board צעצוע toy משחק רהיט מדף קופסה כיסא ספסל',
  leather: 'עור leather ארנק wallet תיק bag purse חגורה belt רצועה strap',
  ceramic: 'קרמיקה חרס חימר ceramic clay pottery ספל כוס מאג mug cup קערה קערית צלחת bowl plate dish אגרטל',
  jewelry: 'תכשיט תכשיטים jewelry jewellery jewel טבעת ring שרשרת תליון necklace pendant עגיל earring צמיד bracelet כסף silver זהב gold',
  metal: 'מתכת ברזל פלדה metal iron steel סכין להב knife blade נפח פמוט מנורה מעקה שער',
  glass: 'זכוכית glass כוס יין גביע ויטראז vitrage נר פמוט זכוכית מנורת זכוכית',
  textile: 'בדים בד טקסטיל סריגה סרוג סורג אריגה אריג רקמה תפירה כרית שמיכה צעיף כובע textile fabric knit weave embroidery',
  paper: 'נייר paper כריכה מחברת אלבום גלויה הזמנה קליגרפיה קיפול אוריגמי כרטיס',
  art: 'ציור צייר ציורים painting art אמנות קנבס canvas פורטרט איור illustration הדפס print'
};
/* ---------- meaning: which words say the same thing, and which belong together ----------
   One line for each idea: "words that mean the same | the wider idea it belongs to | ideas close to it".
   A search for a word finds every word on its line as if it were the same word, finds the narrower ideas under it
   ("ריהוט" finds a table), and offers the close ones further down. Nothing is downloaded or sent anywhere. */
const LEX_SRC = {
  thing: [
    'כלים כלי סרוויס מערכת_כלים כלי_אוכל',
    'שתייה לשתות משקה | כלים',
    'ספל ספלון כוס כוסית מאג מג ספלים כוסות mug cup | שתייה קפה',
    'אספרסו כוסות_אספרסו | ספל קפה',
    'גביע גביעים כוס_יין כוס_קידוש goblet | שתייה יודאיקה | יין',
    'יין בקבוק בקבוקים מדף_יין wine bar בר | שתייה',
    'קנקן כד קנקנים כדים jug pitcher | שתייה | אגרטל',
    'קומקום תיון teapot kettle | שתייה תה | קנקן',
    'תה סט_תה tea | שתייה',
    'קפה קפוצינו אספרסו coffee',
    'צלחת צלוחית פינכה צלחות plate dish | כלים | אוכל',
    'קערה קערית קערות סלדייה bowl | כלים | אוכל',
    'מרק קערת_מרק soup | קערה',
    'סלט קערת_סלט salad | קערה',
    'מגש טס פלטה מגשים tray platter | הגשה צלחת | קרש',
    'הגשה אירוח לארח כלי_הגשה serving | כלים',
    'אוכל אכילה ארוחה מטבח food kitchen | כלים',
    'סיר קדרה תבנית תבניות סירים קדרות_לתנור מכסה pot casserole | כלים בישול',
    'בישול אפייה תנור לאפות לבשל baking cooking | אוכל',
    'קרש בוצר בוצ׳ר קרשים קרש_חיתוך קרשי_חיתוך board | הגשה | אוכל',
    'סכום מזלג כף כפית כפיות מצקת תרווד כפות spoon fork ladle | כלים | אוכל',
    'סכין להב אולר סכינים להבים knife blade | כלים',
    'צנצנת צנצנות מכולה סוכרייה סוכריה מלחייה jar sugar | אחסון מטבח',
    'אחסון איחסון storage',
    'קופסה תיבה ארגז קופסאות תיבות box chest | אחסון',
    'סלסלה סל טנא סלים basket | אחסון | קליעה',
    'רהיט ריהוט רהיטים furniture נגרות_בית',
    'שולחן שולחנות table | רהיט',
    'פינת_אוכל שולחן_אוכל dining | שולחן',
    'שולחן_קפה שולחן_סלון coffee_table | שולחן סלון',
    'שולחן_כתיבה שולחן_עבודה desk | שולחן משרד',
//@@live
    'קונסולה שולחן_כניסה console | שולחן כניסה',
//@@beta
    'קונסולה שולחן_כניסה console | שולחן כניסה | מזנון',
//@@end
    'כיסא כסא שרפרף כסאות chair stool | רהיט',
    'כורסה ספה כורסא armchair sofa | רהיט סלון | כיסא',
    'ספסל ספסלים bench | רהיט | כיסא',
    'מדף כוננית ספרייה מדפים מדף_צף shelf bookcase | רהיט',
    'ארון ארונות cabinet closet | רהיט | אחסון',
    'ויטרינה ארון_זכוכית ארון_כלים display | ארון',
//@@live
    'מזנון שידה קומודה ארונית dresser sideboard | ארון',
//@@beta
    'מזנון שידה קומודה ארונית dresser sideboard | ארון | קונסולה',
//@@end
    'מיטה מיטות עריסה ראש_מיטה bed crib | רהיט שינה',
    'מטבחים ארונות_מטבח kitchen_cabinets | מטבח ארון',
    'סטנדר מעמד_ספר שטענדר lectern | רהיט | יודאיקה ספר',
    'סלון חדר_אורחים living | בית',
    'שינה חדר_שינה bedroom | בית',
    'אמבטיה מקלחת שירותים כיור bathroom | בית',
    'כניסה מבואה entrance | בית',
    'משרד לשולחן office | בית',
    'בית הביתה לבית דירה home house',
    'מראה מראות mirror | נוי',
    'מסגרת מסגרות frame | נוי | תמונה',
    'שעון שעונים clock watch | נוי',
    'תאורה אור light lighting גוף_תאורה',
    'מנורה אהיל נברשת פנס עששית מנורות lamp chandelier | תאורה',
    'נר נרות שעווה candle wax | תאורה | פמוט',
    'פמוט פמוטים נרונים candlestick | תאורה יודאיקה',
    'יודאיקה judaica תשמישי_קדושה',
    'שבת קידוש הבדלה חלה | יודאיקה',
    'חג חגים ראש_השנה פסח סוכות | יודאיקה',
    'חנוכייה חנוכיה חנוכה menorah | יודאיקה חג | פמוט',
    'סביבון סביבונים dreidel | חג צעצוע',
    'מזוזה מזוזות mezuzah | יודאיקה',
    'מגן_דוד star_of_david | יודאיקה',
    'ברכה ברכת_הבית מזמור תפילה blessing | יודאיקה כיתוב',
    'חמסה hamsa | יודאיקה נוי',
    'נטלה נטילת_ידיים נטילה | יודאיקה כלים',
    'נוי קישוט קישוטים דקורציה אקססוריז חפצי_נוי decor decoration',
    'אגרטל ואזה צנצל אגרטלים vase | נוי | פרחים',
    'עציץ אדנית כלניה עציצים planter | נוי גינה',
    'גינה גן מרפסת חצר garden',
    'שלט שילוט שלטים שלט_לדלת sign | נוי כניסה',
    'תחתית תחתיות אריח אריחים coaster tile | נוי כלים',
    'סבונייה סבוניה soap_dish | אמבטיה',
    'מאפרה ashtray | כלים',
    'קטורת מעמד_קטורת incense | נוי',
    'מחזיק מתקן מעמד stand holder',
    'מפתחות מפתח מחזיק_מפתחות keychain | מחזיק | תיק',
    'תכשיט תכשיטים אקססורי jewelry jewellery jewel',
    'טבעת טבעות ring | תכשיט',
    'טבעת_נישואין טבעות_נישואין טבעת_אירוסין טבעת_נישואים טבעות_נישואים טבעות_אירוסין wedding_ring | טבעת | חתונה',
    'שרשרת תליון קולר מחרוזת שרשראות necklace pendant chain | תכשיט',
    'עגיל עגילים חישוק earring | תכשיט',
    'צמיד צמידים אצעדה bracelet bangle | תכשיט',
    'סיכה ברוש brooch pin | תכשיט',
    'נזם פירסינג nose piercing | תכשיט',
    'יהלום יהלומים אבן_חן אבני_חן ספיר פנינה פנינים שיבוץ diamond gem pearl | תכשיט',
    'תיק ילקוט תרמיל תיקים bag backpack satchel',
    'ארנק קלמר פאוץ ארנקים wallet purse pouch | תיק',
    'נרתיק כיסוי עטיפה case sleeve cover',
    'חגורה חגורות אבזם belt buckle | | רצועה',
    'רצועה רצועות strap leash',
    'אוכף אוכפים רתמה רתמות רכיבה saddle | | סוס',
    'נעל נעליים סנדל כפכף מגף נעלים shoe sandal boot',
    'בגד בגדים לבוש חולצה שמלה סינר קימונו apron dress shirt',
    'כובע כובעים כיפה hat kippah | בגד',
    'צעיף שאל מטפחת רדיד scarf shawl | בגד',
    'טקסטיל_לבית',
    'כרית כריות pillow cushion | טקסטיל_לבית',
    'שמיכה כירבולית כרבולית פוך שמיכות blanket quilt | טקסטיל_לבית',
    'מפה מפית ראנר מגבת tablecloth towel | טקסטיל_לבית',
    'שטיח שטיחים rug carpet | טקסטיל_לבית',
    'צעצוע משחק צעצועים משחקים בובה toy game doll | | ילדים',
    'פאזל פאזלים הרכבה puzzle | צעצוע',
    'שיווי_משקל איזון balance | צעצוע',
    'אמנות אומנות art יצירת_אמנות',
    'ציור תמונה ציורים תמונות painting picture תמונה_לסלון | אמנות | הדפס',
    'מופשט אבסטרקט abstract | ציור',
    'נוף נופים שדה גבעה נחל landscape | ציור טבע',
    'דיוקן פורטרט קריקטורה דמות portrait | ציור',
    'טבע_דומם still_life | ציור',
    'שמן צבעי_שמן אקריליק קנבס oil acrylic canvas | ציור',
    'אקוורל צבעי_מים watercolor | ציור',
    'רישום איור סקיצה drawing sketch illustration | ציור',
//@@live
    'הדפס פוסטר כרזה print poster | אמנות',
//@@beta
    'תמונת_קיר תמונות_קיר עבודת_קיר wall_art | ציור',
    'הדפס פוסטר כרזה print poster | אמנות | ציור',
//@@end
    'פסל פסלון פיסול פסלים sculpture statue | אמנות נוי',
    'צילום צלם תצלום photo photography | אמנות',
    'מנדלה mandala | נוי',
    'מחברת יומן פנקס מחברות notebook journal diary | נייר',
    'ספר ספרים book | נייר',
    'אלבום אלבומים album | נייר | מחברת',
    'גלויה כרטיס הזמנה הזמנות card invitation postcard | נייר',
    'זר זרים שזירה bouquet | פרחים',
    'איקבנה סידור_פרחים ikebana | פרחים',
    'פרחים פרח flowers flower | טבע',
    'ורד שושנה rose | פרחים',
    'חמנייה חמניה sunflower | פרחים',
    'צמח צמחים עלה plant | טבע',
    'טבע nature',
    'אילן עץ_החיים tree_of_life | טבע',
    'ים גלים חוף sea beach | טבע',
    'ירח כוכב כוכבים שמיים חלל חללית טיל moon star space | טבע',
    'פרי פירות רימון תות תפוז אפרסמון ענבים fruit | טבע אוכל',
    'חיה חיות בעלי_חיים animal',
    'כלב כלבים כלבלב dog | חיה',
    'חתול חתולים cat | חיה',
    'סוס סוסים horse | חיה',
    'ציפור ציפורים תוכי עוף יונה bird parrot קן | חיה',
    'פרפר פרפרים butterfly | חיה',
    'ארנב ארנבים שפן rabbit bunny | חיה',
    'פיל elephant | חיה',
    'דינוזאור תנין dinosaur crocodile | חיה',
    'חמור אייל צבי סנאי נמר אריה נחש donkey deer squirrel | חיה',
    'לב לבבות heart | אהבה',
    'אהבה זוגיות love',
    'משפחה אבא אמא הורים family',
    'ספורט כדורסל כדורגל כדור sport basketball football',
    'ריקוד רקדנית רקדנים בלט מחול dance ballet',
    'מוזיקה נגן חצוצרה גיטרה כינור music',
    'כיתוב כתובת אותיות לכתוב letters inscription',
    'סבון סבונים קוסמטיקה soap cosmetics',
    'מעקה שער סורג פרגולה railing gate pergola | מתכת',
  ],
  material: [
    'עץ עצים נגרות נגר נגרייה מעץ wood wooden carpentry carpenter',
    'אלון אגוז אורן בוק מייפל אקליפטוס זית דובדבן שיטה שטים oak walnut pine maple olive | עץ',
    'עץ_מלא solid_wood | עץ',
    'קרמיקה חרס חימר פורצלן קדרות קדר קדרית אובניים בניית_יד ceramic ceramics clay pottery porcelain',
    'זיגוג זיגוגים גלזורה סגראפיטו glaze | קרמיקה',
    'חימר_פולימרי פולימרי polymer',
    'עור עורות סנדלר leather',
    'מתכת ברזל פלדה נירוסטה אלומיניום ריתוך נפחות נפח metal iron steel',
    'נחושת פליז ברונזה copper brass bronze | מתכת',
    'כסף זהב צורף צורפות צורפת silver gold goldsmith',
    'זכוכית ויטראז ניפוח פיוזינג glass',
    'בד בדים טקסטיל אריג כותנה פשתן fabric textile cotton linen',
    'סריגה סרוג קרושה צמר מקרמה knit knitting crochet wool macrame | בד',
    'אריגה נול weaving | בד',
    'רקמה רקום embroidery | בד',
    'תפירה תפור תופרת sewing | בד',
    'קליעה קלוע קש ראטן wicker rattan straw',
    'נייר כריכה כורך קרטון עיתון paper bookbinding',
    'קליגרפיה כתיבה_תמה calligraphy lettering | כיתוב',
    'שרף אפוקסי resin epoxy',
    'אבן שיש בטון גרניט stone marble concrete',
    'פסיפס מוזאיקה mosaic',
    'אינטרסיה intarsia תמונה_מעץ | עץ ציור',
  ],
  look: [
    'כחול כחולה תכלת טורקיז אינדיגו blue turquoise',
    'אדום אדומה בורדו ארגמן red burgundy',
    'ירוק ירוקה זיתי מנטה green',
    'לבן לבנה שמנת קרם בז white cream beige',
    'שחור שחורה פחם כהה black',
    'חום חומה שוקולד קרמל brown',
    'צהוב צהובה כתום כתומה חרדל yellow orange',
    'ורוד ורודה סגול סגולה לילך pink purple',
    'אפור אפורה grey gray',
    'צבעוני צבעונית ססגוני colorful',
    'כפרי כפרית טבעי טבעית גולמי גולמית אורגני rustic natural raw',
    'מודרני מודרנית מינימליסטי מינימליסטית נקי פשוט פשוטה modern minimal minimalist',
    'עתיק עתיקה וינטג וינטג׳ רטרו ישן קלאסי מסורתי vintage retro antique classic',
    'אלגנטי אלגנטית יוקרתי יוקרתית עדין עדינה elegant delicate',
    'גדול גדולה ענקי large big',
    'קטן קטנה זעיר מיניאטורה small mini',
    'עגול עגולה אובלי round oval',
    'מלבני מלבנית מרובע square',
    'תבליט עיטור מעוטר גילוף מגולף carving carved',
    'חריטה חרוט לחרוט צריבה צרוב engraving engraved | כיתוב',
    'אישי אישית בהתאמה הקדשה שם שמות מונוגרמה personalized custom name',
    'שימושי שימושית לשימוש יומיומי פונקציונלי useful functional',
    'תיקון לתקן שיפוץ לשפץ שחזור חידוש repair restore',
  ],
  occasion: [
    'חתונה אירוסין נישואים נישואין זוג חופה כלה חתן יום_נישואין wedding engagement | | טבעת גביע',
    'תינוק תינוקת לידה ברית בריתה יולדת baby birth | | צעצוע שמיכה',
    'ילדים ילד ילדה לילדים kids children | | צעצוע',
    'בר_מצווה בת_מצווה מצווה bar_mitzvah | | יודאיקה תכשיט',
    'חנוכת_בית חנוכת_דירה דירה_חדשה housewarming | | נוי כלים מזוזה',
    'יום_הולדת יומולדת הולדת birthday',
    'סוף_שנה מורה גננת teacher | | נוי',
    'פרישה פרידה retirement',
    'מתנה מתנות שי gift present',
    'סדנה סדנאות חוג חוגים שיעור קורס ללמוד workshop class',
  ],
};
let LEX = null;
function lexicon() {
  if (LEX) return LEX;
  const by = new Map(), at = new Map(), add = (k, v) => { if (!at.has(k)) at.set(k, new Set()); at.get(k).add(v); };
  Object.entries(LEX_SRC).forEach(([type, lines]) => lines.forEach(line => {
    const [words, up = [], near = []] = line.split('|').map(x => x.split(' ').filter(Boolean).map(w => w.split('_').map(norm).join('_')));
    const c = { type, words, up, near: new Set(near), kids: new Set() };
    by.set(words[0], c); words.forEach(w => add(w, c));
  }));
  by.forEach(c => {
    c.up = c.up.map(k => by.get(k) || [...(at.get(k) || [])][0]).filter(Boolean); c.up.forEach(u => u.kids.add(c));
    c.near = new Set([...c.near].map(k => by.get(k) || [...(at.get(k) || [])][0]).filter(Boolean));
  });
  by.forEach(c => c.near.forEach(n => n.near.add(c)));   /* closeness goes both ways */
  return (LEX = { at, seen: new Map() });
}
/* two words that are one idea ("קרש חיתוך", "יום הולדת"): the pair that is in the dictionary, or '' */
//@@beta
const PHRASES = new Map();
//@@end
function phraseOf(a, b) {
//@@beta
  const k = a + ' ' + b; let out = PHRASES.get(k);
  if (out === undefined) { out = phraseFind(a, b); if (PHRASES.size > 40000) PHRASES.clear(); PHRASES.set(k, out); }
  return out;
}
function phraseFind(a, b) {
//@@end
  const { at } = lexicon();
  const heads = [a, ...(isHe(a) ? PREFIXES.filter(p => a.startsWith(p) && a.length - p.length >= 2).map(p => a.slice(p.length)) : [])];
  const tails = [...sing(b), ...(b.startsWith('ה') && b.length > 2 ? [b.slice(1)] : [])];
  for (const x of heads.flatMap(h => [h, ...sing(h), ...(h.endsWith('י') && h.length > 3 ? [h.slice(0, -1)] : [])])) for (const y of tails) if (at.has(x + '_' + y)) return x + '_' + y;
  return '';
}
/* the words of a text with those pairs read as one idea. keep: also leave the two words themselves (for the text being searched in) */
function withPhrases(words, keep) {
  const out = [];
  for (let i = 0; i < words.length; i++) {
    const hit = i + 1 < words.length ? phraseOf(words[i], words[i + 1]) : '';
    if (!hit) { out.push(words[i]); continue; }
    out.push(hit); if (keep) out.push(words[i], words[i + 1]); i++;
  }
  return out;
}
/* the ideas a written word stands for. The word as written is trusted first, then its singular and joined forms, and only then with a prefix taken off */
function conceptsOf(word) {
  const { at, seen } = lexicon(); let out = seen.get(word); if (out) return out;
  const shapes = w => { const f = sing(w); if (isHe(w) && w.length >= 4) { if (w.endsWith('ת') && !w.endsWith('ות')) f.push(w.slice(0, -1) + 'ה'); if (w.endsWith('י')) f.push(w.slice(0, -1)); } return f; };
  const look = list => [...new Set(list.flatMap(x => [...(at.get(x) || [])]))];
  out = look([word]);
  if (!out.length) out = look(shapes(word));
  if (!out.length && isHe(word)) out = look(PREFIXES.filter(p => word.startsWith(p) && word.length - p.length >= 2).flatMap(p => shapes(word.slice(p.length))));
  if (seen.size > 20000) seen.clear();
  seen.set(word, out); return out;
}
const STRONG = .8;   /* the same thing, or one kind of it */
/* everything a searched word reaches: each idea with how close it is */
function lexExpand(word) {
  const out = new Map(), put = (c, v) => { if ((out.get(c) || 0) < v) out.set(c, v); };
  let found = conceptsOf(word);
  /* a slip of one letter is still understood */
  if (!found.length && word.length >= 4) found = [...new Set([...lexicon().at].filter(([w]) => w.length >= 4 && near(w, word)).flatMap(([, c]) => [...c]))];
  found.forEach(c => {
    put(c, 1);
    c.kids.forEach(k => { put(k, .85); k.kids.forEach(g => put(g, STRONG)); });
    c.near.forEach(n => put(n, .5));
    c.up.forEach(u => put(u, .3));
  });
  return out;
}
/* how well a written word answers a searched one: 1 the same word, less for related ones, 0 not at all */
function hitStrength(term, word) {
  if (wordHit(term, word) || [...photoForms(word)].some(x => term.alts.has(x))) return 1;
  const exp = term.exp || (term.exp = lexExpand(term.w)); let best = 0;
  if (exp.size) for (const c of conceptsOf(word)) { const v = exp.get(c) || 0; if (v > best) best = v; }
  return best;
}
const bestHit = (term, words) => { let best = 0; for (const w of words) { const v = hitStrength(term, w); if (v > best) { best = v; if (best === 1) break; } } return best; };
function parseQuery(q) {
  const ws = withPhrases(toks(q), false).filter(w => !STOPW.has(w) && w.length >= 2);
  /* a two-letter leftover after a prefix counts only if it is a real word we know: "מעץ" is עץ, but "כלב" is not לב */
  const { at } = lexicon(), real = w => new Set([...forms(w)].filter(x => x === w || at.has(x) || (x.length > 2 && !(at.has(w) && w.endsWith(x)))));
  return ws.map((w, i) => ({ w, alts: real(w), fz: new Set(sing(w)), pre: i === ws.length - 1 ? [w, ...PREFIXES.filter(p => w.startsWith(p) && w.length - p.length >= 3).map(p => w.slice(p.length))] : [] }));
}
const wordHit = (term, word) => {
  const f = forms(word);
  for (const a of term.alts) if (f.has(a)) return true;
  /* one-letter slips are forgiven only between the whole words (or their singulars), never between prefix-stripped fragments: "מנורה" must not find "נועה" */
  const fs = sing(word);
  const known = x => lexicon().at.has(x);
  for (const a of term.fz) if (a.length >= 4) for (const y of fs) if (y.length >= 4 && near(a, y) && !known(a)) return true;
  return term.pre.some(p => p.length >= 4 && word.startsWith(p));
};
/* the best score each query word reaches in a maker's fields (0 = not found at all); .strong says whether it was the thing itself */
function termScores(terms, fields) {
  const fw = fields.map(([t, wt]) => [[...new Set(withPhrases(toks(t), true))], wt]), strong = [];
  const out = terms.map((term, i) => { let best = 0, top = 0; for (const [ws, wt] of fw) { const v = bestHit(term, ws); if (v * wt > best) best = v * wt; if (v > top) top = v; } strong[i] = top >= STRONG; return best; });
  out.strong = strong; return out;
}
function scoreDoc(terms, fields) {
  const ts = termScores(terms, fields);
  return ts.strong.every(Boolean) ? ts.reduce((a, b) => a + b, 0) : 0;
}
function hl(text, terms) {
  if (!terms || !terms.length) return esc(text);
  return String(text).split(/([א-ת֑-ׇa-zA-Z0-9׳״'"]+)/).map((part, i) => {
    if (i % 2 === 0) return esc(part);
    const t = toks(part); return t.length && t.some(w => terms.some(term => hitStrength(term, w) >= STRONG)) ? `<mark>${esc(part)}</mark>` : esc(part);
  }).join('');
}
/* how well one work answers: every searched word it shows adds up, so a blue mug beats a mug and a blue bowl */
function workScore(m, p, terms, weight) {
  const words = withPhrases(toks(`${capOf(m.id, p)} ${noteOf(m.id, p)} ${TAGS.get(p) || ''}`), true);
  return terms.reduce((a, t, i) => { const v = bestHit(t, words); return v >= STRONG ? a + v * (weight ? weight[i] : 1) : a; }, 0);
}
function searchMakers(q) {
  const terms = parseQuery(q);
  if (!terms.length) return { terms, list: [], partial: [] };
  const scored = REAL.list.map(m => ({ m, ts: termScores(terms, [[m.name, 3], [m.city, 2], [craftsLine(m), 2], [worksOf(m).map(p => `${capOf(m.id, p)} ${noteOf(m.id, p)} ${TAGS.get(p) || ''}`).join(' '), 2.5], [m.story, 2], [m.workshops ? WS_WORDS + ' ' + wsWords(m) : '', 2], [mcrafts(m).map(c => CRAFT_WORDS[c] || '').join(' '), .6]]) }));
  /* words of colour, size, style and occasion order the answers but do not push a maker out */
  const must = terms.map(t => { const c = conceptsOf(t.w); return !c.length || c.some(x => x.type !== 'look' && x.type !== 'occasion'); });
  const depth = new Map(scored.map(x => { const v = worksOf(x.m).map(p => workScore(x.m, p, terms)).filter(n => n >= STRONG).sort((a, b) => b - a); return [x.m, v.length ? v.slice(0, 3).reduce((a, b) => a + b, 0) + Math.min(3, Math.log2(1 + v.length)) : 0]; }));
  const sum = x => x.ts.reduce((a, b) => a + b, 0) + depth.get(x.m), all = x => x.ts.strong.every((v, i) => v || (!must[i] && must.some(Boolean)));
  const list = scored.filter(all).sort((a, b) => sum(b) - sum(a)).map(x => x.m);
  /* what is only close (a related thing, or part of the words) comes after, under its own heading */
  const partial = scored.filter(x => !all(x) && x.ts.some(Boolean)).sort((a, b) => b.ts.strong.filter(Boolean).length - a.ts.strong.filter(Boolean).length || sum(b) - sum(a)).map(x => x.m);
  return { terms, list, partial };
}

/* ---------- the backend ---------- */
const CFG_ON = !!(CONFIG.SUPABASE_URL || '').trim() && !!(CONFIG.SUPABASE_ANON_KEY || '').trim();
const SUPA_JS = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';
const BUCKET = 'maker-photos';
let SB = null;                                     // the Supabase client; null with an empty CONFIG, while loading, or if the library cannot load
const REAL = { list: [], loaded: false, failed: false };   // approved makers (public_makers)
const AD = { rv: [], session: null, ro: undefined, lst: 'ok', lpend: [], lappr: [], moreLP: false, moreLA: false, routes: {}, makers: [], approved: [], requests: [], moreM: false, moreR: false, loading: false, loaded: false, err: '', msg: '', busy: false, failed: false };
const okPath = p => typeof p === 'string' && p.length < 200 && /^[A-Za-z0-9_-]+(\/[A-Za-z0-9._-]+){1,2}$/.test(p) && !p.includes('..');
const safeMk = m => m && typeof m === 'object' ? { ...m, portrait: okPath(m.portrait) ? m.portrait : '', photos: Array.isArray(m.photos) ? m.photos.filter(okPath) : [] } : m;   /* a path from the database is checked before it becomes a web address */
const PV_URL = new Map();   /* the owner's preview: pictures that exist only on this screen */
/* the extra photo storage (Cloudflare R2, photo-store/worker.js). A new photo goes straight there under a name that starts with r2-. An older one (any other name)
   is asked for there too: the first time, the Worker copies it from Supabase. movePhotos() then empties Supabase.
   CONFIG.PHOTOS_URL empty = not in use. When it does not take a new photo (down, full), the photo goes to Supabase, and moves later like an older one */
const PHOTOS_URL = String(CONFIG.PHOTOS_URL || '').trim().replace(/\/+$/, '');
/* the spare address: the bucket's own public one (r2.dev). It is slower, and Cloudflare slows it down under load, but it is free and does not count
   in the 100,000 views a day of the Worker. A photo the Worker does not give is asked for there by itself; once that worked, this visit goes straight to it.
   photoURL always gives the regular address, so a link that is saved or sent is never the spare one */
const PHOTOS_SPARE = PHOTOS_URL ? String(CONFIG.PHOTOS_SPARE || '').trim().replace(/\/+$/, '') : '';
let spareOn = false;
const toSpare = u => PHOTOS_SPARE && String(u).startsWith(PHOTOS_URL + '/') ? PHOTOS_SPARE + String(u).slice(PHOTOS_URL.length) : u;
const SB_PHOTOS = CONFIG.SUPABASE_URL.trim().replace(/\/+$/, '') + '/storage/v1/object/public';
/* where to look next for a photo that did not load: the spare address, and for an older photo also Supabase (it may not have moved yet) */
const nextURL = u => {
  const at = PHOTOS_SPARE && u.startsWith(PHOTOS_SPARE + '/') ? PHOTOS_SPARE : PHOTOS_URL && u.startsWith(PHOTOS_URL + '/') ? PHOTOS_URL : ''; if (!at) return '';
  return at === PHOTOS_URL && PHOTOS_SPARE ? toSpare(u) : inR2(u.split('?')[0]) ? '' : SB_PHOTOS + u.slice(at.length);
};
const showURL = u => spareOn ? toSpare(u) : u;
window.addEventListener('error', e => {
  const t = e.target; if (!t || t.tagName !== 'IMG') return;
  const u = t.currentSrc || t.src, to = nextURL(u); if (!to) return;
  e.stopImmediatePropagation();
  if (to.startsWith(PHOTOS_SPARE + '/') && PHOTOS_SPARE) t.addEventListener('load', () => { if ((t.currentSrc || t.src).startsWith(PHOTOS_SPARE + '/')) spareOn = true; }, { once: true });
  t.src = to;
}, true);
const inR2 = p => /\/r2-[^/]+$/.test(String(p));
const r2Send = async (method, bucket, p, body) => {
  if (!PHOTOS_URL) return { error: { message: 'no photo storage' } };
  try {
    const { data } = await SB.auth.getSession(), t = data && data.session && data.session.access_token;
    const r = await fetch(`${PHOTOS_URL}/${bucket}/${p}`, { method, body, headers: t ? { authorization: `Bearer ${t}` } : {}, signal: AbortSignal.timeout ? AbortSignal.timeout(60000) : undefined });
    if (r.ok) return { error: null };
    return { error: { statusCode: String(r.status), message: r.status === 409 ? 'already exists' : 'photo storage ' + r.status } };
  } catch (e) { return { error: { message: String(e && e.message || e) } }; }
};
const r2Put = (bucket, p, blob) => r2Send('PUT', bucket, p, blob);
/* the same two calls as SB.storage.from(bucket), each photo to the place its name says */
const photoStore = bucket => ({
  upload: (p, blob, opts) => inR2(p) ? r2Put(bucket, p, blob) : SB.storage.from(bucket).upload(p, blob, opts),
  remove: async paths => {   /* an older photo may be in both places: first from Supabase, so that it is not copied again */
    const here = paths.filter(p => !inR2(p)), r = here.length ? await SB.storage.from(bucket).remove(here) : { data: [], error: null };
    const there = await Promise.all(paths.filter(p => PHOTOS_URL || inR2(p)).map(p => r2Send('DELETE', bucket, p))), bad = there.find(x => x.error);
    return r.error || !bad ? r : bad;
  }
});
/* one picture with no copies (request, review). Gives { error, path } */
async function uploadOne(bucket, p, blob) {
  if (PHOTOS_URL) { const q = p.replace('/', '/r2-'), r = await r2Put(bucket, q, blob); if (!r.error) return { error: null, path: q }; }
  const { error } = await SB.storage.from(bucket).upload(p, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
  return { error, path: p };
}
/* ============================ LOADING SIGN ============================
   Watches the page and marks what is still waiting: a photo that is on the screen and has not arrived after a moment (.ldg), and a button or a note
   that says it is working (.ldb). A photo already on the phone never gets it. The picture itself is in the CSS (--ld) */
(() => {
  if (!('MutationObserver' in window) || !('IntersectionObserver' in window)) return;
  const WAIT = 280, since = new Map(), BUSY = /^\s*(שולחים|בודקים|שומרים|מעלים|מכינים|טוענים)(\s|\.|$)/;
  const dark = el => {
    for (; el; el = el.parentElement) {
      if (el.matches('.dp.full')) return true;   /* the large photo: its black is drawn beside it, not behind it */
      const m = /^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/.exec(getComputedStyle(el).backgroundColor);
      if (m && (m[4] === undefined || +m[4] > .5)) return m[1] * .3 + m[2] * .59 + m[3] * .11 < 170;
    }
    return false;
  };
  const waiting = i => !!i.getAttribute('src') && !i.complete && !i.naturalWidth;
  const host = i => {
    const t = i.closest('.dtile .dimg'); if (t) return t;
    const big = e => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height) >= 40; };
    return big(i) ? i : i.parentElement && big(i.parentElement) && i.getBoundingClientRect().height < 8 ? i.parentElement : null;
  };
  const off = i => { const h = i._ldh; if (h) { h.classList.remove('ldg', 'ldl'); h.style.removeProperty('--lds'); i._ldh = null; } };
  const check = i => {
    i._ldt = 0; if (!i.isConnected || !waiting(i) || i._ldh) return;
    const h = host(i); if (!h) return; i._ldh = h; h.classList.toggle('ldl', dark(h));
    const r = h.getBoundingClientRect(); h.style.setProperty('--lds', Math.round(Math.max(22, Math.min(58, Math.min(r.width, r.height) * .45))) + 'px'); h.classList.add('ldg');
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    const i = e.target; if (!e.isIntersecting || i._ldt || i._ldh) return; if (!waiting(i)) return;
    const now = performance.now(), k = i.currentSrc || i.src; if (since.size > 400) since.clear(); if (!since.has(k)) since.set(k, now);   /* a screen drawn again does not start the wait again */
    i._ldt = setTimeout(check, Math.max(0, WAIT - (now - since.get(k))), i);
  }));
  const photo = i => { if (waiting(i)) { io.unobserve(i); io.observe(i); } };
  const end = e => { const i = e.target; if (!i || i.tagName !== 'IMG') return;
    if (e.type === 'load') { since.delete(i.currentSrc || i.src); io.unobserve(i); off(i); }
    else setTimeout(() => { if (!waiting(i)) off(i); }, 0); };   /* not found: the page may be trying another copy of it */
  document.addEventListener('load', end, true); document.addEventListener('error', end, true);
  const busy = b => { const on = (b.tagName !== 'BUTTON' || b.disabled) && BUSY.test(b.textContent); if (on === b.classList.contains('ldb')) return;
    b.classList.toggle('ldb', on); b.classList.toggle('ldl', on && dark(b)); };
  const BTN = 'button.btn, [id$="msg"]'; let seen = 0;
  const line = p => { const now = performance.now(); if (now - seen < 400) p.classList.add('now'); if (dark(p)) p.classList.add('ldl'); };
  const scan = n => { const all = (s, f) => { if (n.matches(s)) f(n); n.querySelectorAll(s).forEach(f); }; all('img', photo); all(BTN, busy); all('.ldp', line); };
  new MutationObserver(ms => {
    if (ms.some(m => [...m.removedNodes].some(n => n.nodeType === 1 && (n.matches('.ldp') || n.querySelector('.ldp'))))) seen = performance.now();   /* one waiting line took the place of another: no second fade */
    ms.forEach(m => {
      if (m.type === 'attributes') { const i = m.target; if (i.tagName === 'IMG') photo(i); return; }
      const b = m.target.closest && m.target.closest(BTN); if (b) busy(b);
      m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.isConnected) scan(n); });
    });
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
  if (document.body) scan(document.body);
})();
const photoURL = (p, bucket = BUCKET) => !okPath(p) ? '#' : PV_URL.has(p) ? PV_URL.get(p) : `${PHOTOS_URL && bucket !== 'listing-photos' ? PHOTOS_URL : SB_PHOTOS}/${bucket}/${String(p).split('/').map(encodeURIComponent).join('/')}`;
/* two files for one photo: a full one whose name ends in -2v.jpg, and a small copy beside it ending in -sm.jpg. Only the full path is saved in the database.
   A photo uploaded earlier has no such ending, so only its one file is ever asked for */
const THUMB = new Map();   /* older photos whose small copy was made later: photo -> its copy */
const smallPath = p => THUMB.has(String(p)) ? (THUMB.get(String(p)) === String(p) ? '' : THUMB.get(String(p))) : /-[23]v\.jpg$/.test(String(p)) ? String(p).slice(0, -7) + '-sm.jpg' : '';
/* the tiny copy (about 480px, a few dozen KB) for tiles, rows and round pictures. It exists when the full name ends in -3v.jpg (a newer upload),
   or when the small copy listed for the photo ends in -sm.jpg (the owner's tool made the tiny one beside it). Otherwise there is none and the small copy is shown */
const tinyPath = p => { const t = THUMB.has(String(p)) ? THUMB.get(String(p)) : /-3v\.jpg$/.test(String(p)) ? String(p).slice(0, -7) + '-sm.jpg' : ''; return /-sm\.jpg$/.test(t) ? t.slice(0, -7) + '-xs.jpg' : ''; };
const sizeTag = x => x && x.w && x.h ? `-w${x.w}h${x.h}` : '';
/* [width, height, colour] of a photo: from the list in photo-sizes.js, or from the file name of a newer upload */
function sizeOf(p) {
  const known = window.PHOTO_SIZES && Object.prototype.hasOwnProperty.call(window.PHOTO_SIZES, p) ? window.PHOTO_SIZES[p] : null; if (known) return known;
  const m = /-w(\d{2,5})h(\d{2,5})(?:-[23]v)?\.\w+$/.exec(String(p)); return m ? [+m[1], +m[2], ''] : null;
}
const bothFiles = paths => paths.flatMap(p => [...new Set([p, smallPath(p), tinyPath(p)].filter(Boolean))]);   /* for deleting: all copies go together */
/* lists and grids show the small copy. data-full is the way back to the full file if the small one does not load */
const smAttrs = (p, bucket = BUCKET) => tinyPath(p) ? `src="${esc(showURL(photoURL(tinyPath(p), bucket)))}" data-sm="${esc(showURL(photoURL(smallPath(p), bucket)))}" data-full="${esc(showURL(photoURL(p, bucket)))}"`
  : smallPath(p) ? `src="${esc(showURL(photoURL(smallPath(p), bucket)))}" data-full="${esc(showURL(photoURL(p, bucket)))}"` : `src="${esc(showURL(photoURL(p, bucket)))}"`;
/* a view that opens large: the small copy (often already on the phone) shows at once, and sharpen() puts the full one in its place when it has arrived */
const zoomAttrs = (p, bucket = BUCKET) => smAttrs(p, bucket) + (smallPath(p) ? ' data-hi=""' : '');
function sharpen(img) {
  if (!img || img.dataset.hi === undefined) return; const full = img.dataset.full, mid = img.dataset.sm; delete img.dataset.hi; delete img.dataset.sm; if (!full) return;
  if (mid) { const m = new Image(); m.onload = () => { if (img.dataset.full) img.src = mid; }; m.src = mid; }   /* the tiny copy on screen: the small one comes in between, and never over the full one */
  const hi = new Image();
  hi.onload = () => { delete img.dataset.full; img.src = full; };
  hi.onerror = () => { if (img.dataset.full) img.dataset.hi = ''; };   /* the small copy stays, and the next visit to this photo tries again */
  hi.src = full;
}
document.addEventListener('error', e => { const t = e.target; if (t && t.__bzLive && !t.__bzTried) { t.__bzTried = true; return; } if (t && t.tagName === 'IMG' && t.dataset.sm) { const sm = t.dataset.sm; delete t.dataset.sm; t.src = sm; return; } if (t && t.tagName === 'IMG' && t.dataset.full) { const full = t.dataset.full; delete t.dataset.full; delete t.dataset.hi; t.src = full; } }, true);
/* big = true for a photo that is shown large on the page (the top of a profile, a piece's own page): it takes the full file */
const rImg = (p, alt = '', bucket = BUCKET, big = false) => !okPath(p) ? '<div class="art"></div>' : `<div class="art"><img ${big ? `src="${esc(showURL(photoURL(p, bucket)))}"` : smAttrs(p, bucket)} alt="${esc(alt)}" loading="lazy" decoding="async" draggable="false"></div>`;
const isOwner = () => !!(AD.session && AD.session.user && (CONFIG.ADMIN_EMAIL || '').trim() && String(AD.session.user.email || '').toLowerCase() === CONFIG.ADMIN_EMAIL.trim().toLowerCase());
/* the owner's screen is at #admin; the magic link comes back with ?admin=1 and the login tokens in the hash */
const ownerIn = () => { if (cur().s === 'wait' && isOwner()) { S.stack = [{ s: 'home' }]; BH = 1; replaceH(); render(true); } };   /* the owner, once signed in, gets the whole site instead of the waiting page */
//@@live
const WAIT_OK = ['mpage', 'wait', 'join', 'joined', 'post', 'sent', 'radmin', 'mine', 'mebuyer', 'memaker', 'myws', 'myreqs', 'myreq', 'editreq', 'rmaker', 'workshop', 'wsedit', 'makers', 'match', 'settings', 'editprofile', 'lform', 'lthanks'];   /* the sign-up pages, the person's own account and the makers who joined; not the shop or search */
//@@beta
const WAIT_OK = ['auth', 'mpage', 'wait', 'join', 'joined', 'post', 'sent', 'radmin', 'mine', 'mebuyer', 'memaker', 'myws', 'myreqs', 'myreq', 'editreq', 'rmaker', 'workshop', 'wsedit', 'makers', 'match', 'settings', 'editprofile', 'lform', 'lthanks'];   /* the sign-up pages, the person's own account and the makers who joined; not the shop or search */
//@@end
const WAITING = () => !!CONFIG.WAITLIST && !isOwner();
const G_KEY = 'behazmana.google';
const G_FAILED = /[#?&]error(_code|_description)?=/.test(location.hash + location.search);
const G_BACK = (() => {
  const o = lsGet(G_KEY, x => !!x && typeof x === 'object', null), h = location.hash;
  if (!o || !(Date.now() - o.at < 900000)) return null;
  if (!(h === '' || h === '#' || h === '#join' || /(^#|&)(access_token|error|error_code|error_description)=/.test(h))) return null;
  try { localStorage.removeItem(G_KEY); } catch (e) { /* ignore */ }
  return o;
})();
const adminUrl = () => /(^#admin)|[?&]admin=1/.test(location.hash + location.search) || (/access_token=/.test(location.hash) && !meUrl() && !G_BACK);
const redrawAdmin = () => { if (cur().s === 'radmin') render(); };
const REAL_SCREENS = new Set(['home', 'makers', 'rmaker', 'workshop', 'wait', 'match']);
function realChanged() { if (cur().s === 'post') setTimeout(drawPick, 0); const s = cur().s; if (s === 'shop' && document.activeElement && document.activeElement.id === 'fq') return feedApply(false); if (REAL_SCREENS.has(s)) render(); else if (s === 'search') runSearch(); else if (s === 'map') { if (document.getElementById('mapbox') && !document.querySelector('.mapscr .ffilters') && REAL.list.length) render(); else mapBuild(); } else if (s === 'mpage') mpRefresh(); }

