# AGENTS.md — حسابینو (Hesabino)

## اجرا/تست
- برنامه یک PWA ایستا است (بدون build). فایل اصلی `index.html` است؛ منطق در ۱۱ اسکریپت درونی همان فایل است.
- `app.js` و `report.js` در `index.html` بارگذاری نمی‌شوند (اسکریپت‌های قدیمی/مرده هستند) — برای تغییر منطق، اسکریپت‌های درونی `index.html` را ویرایش کن.
- بررسی صحت: `node -e` با `new Function(...)` روی هر بلوک `<script>`؛ پیش‌نمایش با سرور ایستا روی 127.0.0.1:5173.

## تولید آیکون
- آیکون‌های PNG با `node tools/gen-icons.js` ساخته می‌شوند (بدون وابستگی؛ رندر خالص). SVG منبع: `icon.svg`.

## Git
- برنامه توکن گیت‌هاب ندارد: `git_commit`/push/PR تا وقتی کاربر در Source Control وارد نشود رد می‌شود.

## اندروید (Capacitor)
- پروژه بومی `android/` در مخزن است. پلاگین پیامک (`SmsReceiver`/`SmsSyncPlugin`) در `MainActivity` ثبت شده و مجوز `RECEIVE_SMS` + `<receiver>` در `AndroidManifest.xml` هست.
- همگام‌سازی: `npx cap sync android` (دارایی‌های وب از `www/` کپی می‌شوند؛ بعد از هر تغییر در `index.html` دوباره اجرا کن).
- ساخت/امضای APK/AAB در این محیط بدون Android SDK ممکن نیست؛ فقط از طریق `.github/workflows/build.yml` روی GitHub (با Secrets) انجام می‌شود.
- آیکون‌های اندروید (launcher + adaptive) با `node tools/gen-icons.js <size> <outfile> [full|maskable|fg]` تولید می‌شوند.
