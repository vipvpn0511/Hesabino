# نصب دریافت خودکار پیامک (نسخه‌ی تست‌نشده)

1. `SmsSyncPlugin.java` و `SmsReceiver.java` را در `android/app/src/main/java/com/mobaileali/hesabino/` بگذار.
2. در `MainActivity.java` قبل از `super.onCreate(...)` اضافه کن: `registerPlugin(SmsSyncPlugin.class);`
3. در `AndroidManifest.xml` داخل `<manifest>`: `<uses-permission android:name="android.permission.RECEIVE_SMS" />`
   و داخل `<application>`:
   `<receiver android:name=".SmsReceiver" android:exported="true" android:permission="android.permission.BROADCAST_SMS"><intent-filter android:priority="999"><action android:name="android.provider.Telephony.SMS_RECEIVED" /></intent-filter></receiver>`
4. در برنامه: تنظیمات ← «فعال‌سازی دریافت خودکار پیامک» را بزن و اجازه بده.
5. برای هر حساب بانکی در حسابینو، «۴ رقم آخر کارت/حساب» را پر کن تا پیامک به حساب درست برسد.

پیامک‌ها فقط روی گوشی خوانده می‌شوند و هیچ‌جا ارسال نمی‌شوند.
