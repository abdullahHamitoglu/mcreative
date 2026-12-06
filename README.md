# M Creative — موقع «شركاء في النجاح»

موقع M Creative على **Next.js 15 + Payload CMS 3 + MongoDB**، بثلاث لغات (العربية، الإنجليزية، التركية). التصميم هو المعتمد في [`design.md`](design.md).

> ⚠ **المستودع خاص (private) لحين تأكيد ترخيص خطّي KO Sans وLoew للويب.** المجلد `public/assets/fonts/` فيه ملفات الخطوط، والمستودع العام يُعتبر توزيعاً علنياً لها. لا تحوّله إلى عام ولا تنشر الموقع قبل التأكيد.

## التشغيل المحلي

المتطلبات: Node 20 أو أحدث، pnpm، Docker (لقاعدة البيانات).

```bash
cp .env.example .env        # ثم ضع قيمة PAYLOAD_SECRET
docker compose up -d        # MongoDB على المنفذ 27017
pnpm install
pnpm seed                   # نصوص الصفحات والخدمات والعروض والأسواق
pnpm import:projects        # المشاريع وصورها من sync/
pnpm dev
```

- الموقع: `http://localhost:3000` (يحوّل إلى `/ar` أو لغة الزائر)
- لوحة التحكم: `http://localhost:3000/admin` (أول زيارة تنشئ حساب المدير)

## البنية

| المسار | المحتوى |
|---|---|
| `src/app/(frontend)/[locale]/` | الصفحات: الرئيسية، `projects`، `projects/[slug]`، `services`، `offers`، `markets`، `about` |
| `src/app/(frontend)/site.css` | ملف التصميم المعتمد كما هو. الإضافات في `additions.css` (مبدّل اللغة والصفحات الداخلية) |
| `src/app/(payload)/` | لوحة التحكم وواجهات Payload |
| `src/components/site/` | مكوّنات الواجهة |
| `src/content/` | النصوص الافتراضية لكل لغة |
| `src/globals/` و`src/collections/` | نموذج المحتوى في Payload |
| `src/scripts/` | `seed` و`import-projects` |
| `public/assets/` | الخطوط والشعارات وصور الهوية |
| `sync/` | سكربت المزامنة ونسخة المشاريع وصورها |

Tailwind موجود ببادئة `tw:` وبدون preflight حتى لا يغيّر التصميم.

## المحتوى في لوحة التحكم

- **Home Page** و**Site Settings**: نصوص الصفحة الرئيسية والقائمة والفوتر والتواصل. أي حقل فارغ يظهر مكانه النص الافتراضي من `src/content/`.
- **Projects**: المشاريع. فعّل `syncLocked` على مشروع حتى لا يغيّره الاستيراد.
- **Inquiries**: طلبات نموذج التواصل (يراها المستخدم المسجّل فقط). إذا ضُبط `SMTP_HOST` يُرسل إشعار إلى بريد التواصل في Site Settings.
- **Services / Offers / Markets / About**: صفحات داخلية غير موجودة في القائمة الرئيسية. تُضاف من Site Settings عند الحاجة.

`pnpm seed` يملأ الناقص فقط. `pnpm seed --force` يستبدل المحتوى الموجود بالنصوص الافتراضية.

## مزامنة المشاريع

المصدران: [muomen.design](https://muomen.design) (التصميم) و[abdullahhammad.com](https://abdullahhammad.com) (التطوير).

```bash
pnpm sync:projects      # يجلب المشاريع والصور إلى sync/ (قراءة فقط من المصدرين، يحتاج ffmpeg مع libwebp)
pnpm import:projects    # يدخلها إلى Payload
```

الخطوتان آمنتان للتكرار. الاستيراد يحدّث المشروع الموجود بنفس الـ slug، ولا يحذف شيئاً، ولا يغيّر `liveUrl` و`team`. إذا فشل مصدر تبقى آخر نسخة منه.

## الفحص

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

بعد تعديل الحقول في Payload شغّل `pnpm generate:types`، وبعد إضافة مكوّن للوحة التحكم شغّل `pnpm generate:importmap`، واحفظ الناتج في Git.

## النشر (Dokploy)

الدفع إلى `main` ينشر تلقائياً. قبل النشر:

1. تأكيد ترخيص الخطوط (التحذير أعلاه).
2. متغيّرات البيئة: `PAYLOAD_SECRET` و`DATABASE_URI` و`NEXT_PUBLIC_SERVER_URL` (النطاق الفعلي، تعتمد عليه روابط المشاركة وcanonical) و`SMTP_*` عند الحاجة.
3. مجلد `media/` على volume دائم، وإلا تضيع الصور المرفوعة مع كل نشر.
4. نسخة احتياطية من قاعدة البيانات، ثم بعد أول نشر: `pnpm seed` و`pnpm import:projects` على الخادم.
