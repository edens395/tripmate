# TripMate

רשת חברתית לשיתוף טיולים בישראל: פוסטים עם טקסט ותמונה, לייקים, תגובות, פרופיל משתמש ופיד בגלילה אינסופית, ועוזרי AI שמתכננים טיול ועוזרים לכתוב פוסטים.

פרויקט סיום בקורס "נושאים מתקדמים בפיתוח מערכות AI ויישומים".

## סטאק

- **שפה:** TypeScript בלבד (שרת ולקוח)
- **שרת:** Node.js + Express, MongoDB (Mongoose), Swagger, Jest + Supertest
- **לקוח:** React + Vite
- **אימות:** JWT + Refresh token, התחברות עם Google
- **תמונות:** נשמרות על דיסק השרת בתיקייה `server/uploads` (לא ב-DB ולא בשירות חיצוני)
- **פרודקשן:** שרת המכללה, HTTPS, PM2, `NODE_ENV=production`, Mongo מקומי עם שם משתמש וסיסמה

## פיצ'רים

| # | פיצ'ר | פירוט |
|---|-------|-------|
| 1 | התחברות | הרשמה ולוגאין, Google, JWT + refresh, זכירת משתמש, התנתקות |
| 2 | פרופיל | תמונה ושם משתמש, הפוסטים של המשתמש, עריכה למשתמש המחובר |
| 3 | פוסטים | טקסט + תמונה, עריכה ומחיקה ע"י הכותב, "הפוסטים שלי", פיד עם paging |
| 4 | תגובות | במסך נפרד, מספר התגובות מוצג בפיד |
| 5 | לייקים | סימון וביטול, ספירה יעילה ב-DB |
| 6 | RAG | embeddings של הפוסטים נשמרים במונגו, חיפוש סמנטי |
| 7 | אייג'נט תכנון טיול | כלים: חיפוש RAG בפוסטים, מזג אוויר, זמן נסיעה |
| 8 | אייג'נט עוזר כתיבה | כיתוב מתמונה, הצעת תגיות, סיכום תגובות |
| 9 | אורקסטרטור + צ'אט | צ'אט חופשי שמנתב לאייג'נט המתאים |

## חלוקת עבודה

| שותף/ה A | שותף/ה B |
|----------|----------|
| אימות (JWT, refresh, Google) | תגובות |
| פרופיל משתמש + עריכה | לייקים |
| פוסטים + העלאת תמונות + פיד עם paging | RAG (embeddings וחיפוש) |
| עיצוב כללי ו-layout | אייג'נטים + אורקסטרטור + מסך צ'אט |
| דיפלוי (HTTPS, PM2, Mongo בשרת) | בדיקות E2E (כולל AI) |

כל אחד כותב unit tests ותיעוד Swagger ל-API שהוא בונה.

## עבודה עם Git

- אין push ישיר ל-`main`. כל פיצ'ר בענף משלו: `feature/auth`, `feature/comments` וכו'.
- כל אחד עובד מהחשבון שלו ב-GitHub ועושה קומיטים קטנים.
- פותחים Pull Request, השותף/ה השני/ה עובר/ת ומאשר/ת, ואז merge.

## מבנה

```
server/
  src/
    app.ts           יצירת אפליקציית Express (נטען גם בטסטים)
    server.ts        חיבור למונגו והרצה (HTTP בפיתוח, HTTPS בפרודקשן)
    config/          db, swagger
    routes/          ראוטים + תיעוד @openapi
    controllers/
    models/
    middleware/
    services/ai/     RAG, אייג'נטים, אורקסטרטור
  tests/             Jest + Supertest
  uploads/           תמונות שהועלו
client/
  src/               אפליקציית React
```

## הרצה מקומית

דרישות: Node.js 22 ומעלה, MongoDB מקומי.

```bash
# שרת
cd server
cp .env.example .env
npm install
npm run dev        # http://localhost:3000, Swagger ב-/api-docs
npm test

# לקוח (בטרמינל נוסף)
cd client
npm install
npm run dev        # http://localhost:5173, בקשות /api עוברות לשרת
```

## דיפלוי (טיוטה)

1. `npm run build` בשרת ובלקוח.
2. ב-`.env` בשרת: `NODE_ENV=production`, נתיבי התעודה `HTTPS_KEY_PATH` ו-`HTTPS_CERT_PATH`, ו-`MONGO_URI` עם שם משתמש וסיסמה.
3. לממש (שותף/ה A): השרת מגיש גם את ה-build של הלקוח, כך שהדומיין נפתח בלי פורט (443).
4. הרצה ברקע: `pm2 start dist/server.js --name tripmate`.
