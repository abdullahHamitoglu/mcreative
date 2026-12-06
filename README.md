# M Creative — موقع «شركاء في النجاح»

موقع ثابت (HTML وCSS وJS بدون إطار عمل ولا مكتبات خارجية) لشركة M Creative: صفحة هبوط بالعربية (RTL)، وقسم «أعمالنا» وصفحة مشاريع وصفحة لكل مشروع، والمشاريع متزامنة من:

- [muomen.design](https://muomen.design) (مشاريع التصميم)
- [abdullahhammad.com](https://abdullahhammad.com) (مشاريع التطوير)

> ⚠ **المستودع خاص (private) لحين تأكيد ترخيص خطّي KO Sans وLoew للويب.** المجلد `site/assets/fonts/` فيه ملفات الخطوط، والمستودع العام يُعتبر توزيعاً علنياً لها. لا تحوّله إلى عام ولا تنشر الموقع قبل التأكيد.

## البنية

| المسار | المحتوى |
|---|---|
| `site/` | **مجلد الموقع للنشر** (هو الجذر الذي يُخدَّم) |
| `site/index.html` | الصفحة الرئيسية (قسم `#work` يُولَّد بين `<!-- work:start -->` و`<!-- work:end -->`) |
| `site/projects/` | صفحة القائمة وصفحة لكل مشروع (مولّدة، لا تُعدَّل يدوياً) |
| `site/data/` | `projects.json` والحالة وذاكرة الصور |
| `site/assets/` | الـ CSS وJS والخطوط والشعارات وصور المشاريع المحلية |
| `site/scripts/` | سكربتات المزامنة وبناء الصفحات |
| `design.md` | دليل التصميم والهوية والخطة (§١٧ للمشاريع) |
| `brand-style-guide.md` | دليل الهوية البصرية |
| `content/landing-copy-v2.md` | نصوص الصفحة المنقّحة |

## التشغيل المحلي

```bash
cd site && python3 -m http.server
```

ثم افتح `http://127.0.0.1:8000/`.

## مزامنة المشاريع

```bash
cd site && node scripts/sync-projects.mjs
```

المتطلبات: Node (18 أو أحدث) وffmpeg مع libwebp (لتحويل الصور إلى WebP). السكربت:

- يجلب المشاريع المنشورة فقط من المصدرين (طلبات قراءة GET فقط، لا كتابة عليهما) وقت البناء.
- ينزّل الصور محلياً بصيغة WebP، ويولّد `data/projects.json` وصفحات المشاريع وكتلة `#work`.
- إعادة التشغيل آمنة: لا تكرار، يحدّث المعدّل ويحذف المحذوف، وإذا فشل مصدر تبقى آخر نسخة منه.
- `--offline` يعيد بناء الصفحات من `data/projects.json` بدون شبكة.

## تفعيل المزامنة التلقائية (GitHub Action) لاحقاً

الملف الجاهز: `site/.github/workflows/sync-projects.yml` (يومياً 03:17 UTC ويدوياً). **غير مفعّل:** GitHub لا يشغّل إلا ما كان في `.github/workflows/` بجذر المستودع، وهذا الملف داخل `site/`. للتفعيل:

1. انقل الملف إلى `.github/workflows/sync-projects.yml` في جذر المستودع.
2. أضف تحت `jobs.sync` الجزء `defaults: { run: { working-directory: site } }`.
3. بدّل خطوة الـ commit إلى `git add site/data site/projects site/assets/projects site/index.html`.
4. تأكد أن المستودع يسمح لـ Actions بالكتابة (Settings → Actions → Workflow permissions).

## النشر

لم يُنشر الموقع بعد، ولا توجد استضافة مفعّلة. عند النشر يكون مجلد الموقع هو `site/`. ملاحظات قبل النشر: ترخيص الخطوط، تأكيد النطاق (`og:image` يشير إلى `https://mcreative.design/...`)، ووجهة نموذج التواصل (`data-endpoint` في النموذج فارغ حالياً).
