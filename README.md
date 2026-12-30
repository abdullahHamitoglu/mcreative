# M Creative — موقع «شركاء في النجاح»

موقع M Creative على **Next.js 16 + Payload CMS 3 + MongoDB**، بثلاث لغات (العربية، الإنجليزية، التركية). التصميم هو المعتمد في [`design.md`](design.md).

> ⚠ **المستودع خاص (private) لحين تأكيد ترخيص خطّي KO Sans وLoew للويب.** المجلد `public/assets/fonts/` فيه ملفات الخطوط، والمستودع العام يُعتبر توزيعاً علنياً لها. لا تحوّله إلى عام ولا تنشر الموقع قبل التأكيد.

## التشغيل المحلي

المتطلبات: Node 22.18 أو أحدث، pnpm، Docker (لقاعدة البيانات).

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
| `src/app/(frontend)/[locale]/` | الصفحات: الرئيسية، `projects`، `projects/[slug]`، `articles`، `articles/[slug]`، `services`، `offers`، `markets`، `about`، `privacy`، `terms` |
| `src/app/(frontend)/site.css` | ملف التصميم المعتمد كما هو. الإضافات في `additions.css` (مبدّل اللغة والصفحات الداخلية) |
| `src/app/(payload)/` | لوحة التحكم وواجهات Payload |
| `src/components/site/` | مكوّنات الواجهة |
| `src/content/` | النصوص الافتراضية لكل لغة، ونصوص الخصوصية والشروط في `legal/` (تعديلها من الكود، مع تحديث `LEGAL_UPDATED`) |
| `src/globals/` و`src/collections/` | نموذج المحتوى في Payload |
| `src/scripts/` | `seed` و`import-projects` |
| `src/emails/` | قوالب الإيميلات: إشعار نموذج التواصل وإعادة تعيين كلمة المرور. الإطار المشترك في `layout.ts` |
| `src/mcp/` | ربط أدوات الذكاء الاصطناعي (MCP) ورفع الصور من خلالها |
| `src/board/` و`src/app/board/` و`public/assets/board/` | لوحات الأفكار الخاصة `/board/<slug>`: تفتح فقط برابط فيه مفتاح، والمفاتيح نفسها ليست في الكود (`key-hashes.json` فيه بصماتها فقط) |
| `public/assets/` | الخطوط والشعارات وصور الهوية |
| `sync/` | سكربت المزامنة ونسخة المشاريع وصورها |

`sitemap.xml` و`robots.txt` يُولَّدان من `src/app/sitemap.ts` و`src/app/robots.ts`. الإضافات الخاصة بالمقالات في `articles.css`.

Tailwind موجود ببادئة `tw:` وبدون preflight حتى لا يغيّر التصميم.

## المحتوى في لوحة التحكم

- **Home Page** و**Site Settings**: نصوص الصفحة الرئيسية والقائمة والفوتر والتواصل. أي حقل فارغ يظهر مكانه النص الافتراضي من `src/content/`.
- **Projects**: المشاريع. فعّل `syncLocked` على مشروع حتى لا يغيّره الاستيراد.
- **Inquiries**: طلبات نموذج التواصل (يراها المستخدم المسجّل فقط). إذا ضُبط `SMTP_HOST` يُرسل إشعار إلى بريد التواصل في Site Settings.
- **Articles**: مقالات تعليمية ترافق منشورات السوشيال ميديا. المحتوى بلوكات (نص Markdown، خطوات، تنبيه، غلط/صح، صورة، «نقدر نساعدك») ويُكتب لكل لغة على حدة. المقال يظهر بلغة فقط إذا اكتمل فيها العنوان والملخص والمحتوى. الحالة الافتراضية `draft`، والمسودة لا تظهر للزوار (لا بالصفحات ولا بـ `/api/articles`). معاينة المسودة: `/{locale}/articles/{slug}?preview=1` لمستخدم مسجّل فقط. رقم واتساب في Site Settings يفعّل زر واتساب بالمقالات، وبدونه يرجع الزر إلى نموذج التواصل. طلبات النموذج من المقال تُحفظ بالموضوع `help` وحقل `source` (`article:<slug>`).
- **Services / Offers / Markets / About**: صفحات داخلية غير موجودة في القائمة الرئيسية. تُضاف من Site Settings عند الحاجة.

`pnpm seed` يملأ الناقص فقط. `pnpm seed --force` يستبدل المحتوى الموجود بالنصوص الافتراضية.

## مزامنة المشاريع

المصدران: [muomen.design](https://muomen.design) (التصميم) و[abdullahhammad.com](https://abdullahhammad.com) (التطوير).

```bash
pnpm sync:projects      # يجلب المشاريع والصور إلى sync/ (قراءة فقط من المصدرين، يحتاج ffmpeg مع libwebp)
pnpm import:projects    # يدخلها إلى Payload
```

الخطوتان آمنتان للتكرار. الاستيراد يحدّث المشروع الموجود بنفس الـ slug، ولا يحذف شيئاً، ولا يغيّر `liveUrl` و`team`. إذا فشل مصدر تبقى آخر نسخة منه.

## الربط بأدوات الذكاء الاصطناعي (MCP)

الموقع فيه خادم MCP على `/api/mcp` من الإضافة الرسمية [`@payloadcms/plugin-mcp`](https://payloadcms.com/docs/plugins/mcp). أي أداة تدعم MCP (Claude وCursor وOpenBot…) تقدر تقرأ محتوى الموقع وتعدّله.

1. في لوحة التحكم: **MCP → API Keys → Create New**.
2. اضغط **Generate new API key** وانسخ المفتاح. يظهر مرة واحدة فقط.
3. راجع الصلاحيات على الجانب ثم **Save**. القراءة والإضافة والتعديل مفعّلة للمحتوى. الحذف وطلبات الزوار والمستخدمون مقفلة حتى تفعّلها.
4. اربط الأداة، مثلاً Claude Code:

```bash
claude mcp add --transport http mcreative https://mcreative.agency/api/mcp --header "Authorization: Bearer <المفتاح>"
```

| المحتوى | المتاح |
|---|---|
| Projects وServices وOffers وMarkets وArticles | قراءة، إضافة، تعديل، حذف |
| Media | قراءة، رفع، استبدال ملف، تعديل النص البديل، حذف |
| Home Page وSite Settings وAbout Page | قراءة، تعديل |
| Inquiries | قراءة، تعديل الحالة، حذف |
| Users | قراءة فقط |

**الصور** (JPEG وPNG وWebP وGIF وAVIF حتى 25MB):

- `uploadMedia`: من رابط `https` عام، أو base64 للصور الصغيرة جداً.
- `createUploadLink`: لملف على جهازك. يعطي رابطاً صالحاً 15 دقيقة، والرفع بالأمر `curl -T "photo.png" "<الرابط>"`.
- مع `id` صورة موجودة، الأداتان تستبدلان ملفها في كل الصفحات التي تستخدمها.

**المقالات عبر MCP:** المقال الجديد يُنشأ `draft` دائماً ويُنشر فقط بطلب صريح. تُكتب العربية أولاً، ثم `update` بـ `locale: "en"` وبعدها `"tr"`، وكل لغة بكل نصوصها وبلوكاتها. الوصف الكامل لأشكال البلوكات في وصف الأداة `createArticles`. المفاتيح الموجودة قبل إضافة المقالات لا تأخذ صلاحيات `articles` تلقائياً: افتح المفتاح وفعّل find وcreate وupdate (والحذف عند الحاجة).

المفتاح يعمل بصلاحية صاحبه، فعامله مثل كلمة المرور. لإيقافه: **Revoke API key**.

## الفحص

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

بعد تعديل الحقول في Payload شغّل `pnpm generate:types`، وبعد إضافة مكوّن للوحة التحكم شغّل `pnpm generate:importmap`، واحفظ الناتج في Git.

## النشر (Dokploy)

الدفع إلى `main` ينشر تلقائياً. قبل النشر:

1. تأكيد ترخيص الخطوط (التحذير أعلاه).
2. متغيّرات البيئة: `PAYLOAD_SECRET` و`DATABASE_URI` و`NEXT_PUBLIC_SERVER_URL` (اختياري، لروابط المشاركة وcanonical. بدونه يُستخدم `https://mcreative.agency`، وقيمة localhost تُتجاهل) و`SMTP_*` للبريد. على السيرفر الحي إعدادات البريد في الملف `/etc/mcreative/smtp.env`، وهو مربوط في Dokploy (Mounts) على `/app/.env.production.local`. بعد تعديله أعد تشغيل التطبيق (Reload).
3. مجلد `media/` على volume دائم، وإلا تضيع الصور المرفوعة مع كل نشر.
4. نسخة احتياطية من قاعدة البيانات، ثم بعد أول نشر: `pnpm seed` و`pnpm import:projects` على الخادم.
