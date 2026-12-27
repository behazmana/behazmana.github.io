# מסד הנתונים

קבצים שמדביקים ב-SQL Editor של Supabase. **הסדר המלא לא אומת מול המסד החי**, ולכן לא להריץ מחדש קובץ ישן בלי לבדוק: כמה פעולות מוגדרות ביותר מקובץ אחד.

- `schema.sql`: הבסיס.
- `add-*.sql`: תוספות. מה מהן פעיל רואים במסך הניהול (בדיקת מסד הנתונים).
- תלויות שכתובות בקבצים: `add-photo-tags.sql` לפני `add-robot.sql`. `add-workshop-photos.sql` ו-`add-address.sql` לפני `add-workshops-list.sql`. `add-verified-signup.sql` רק אחרי שהאתר עם קוד ההרשמה פורסם.
- `beta-sync.sql`: **רק בבטא**, אחרי `add-taste-summary.sql`.
