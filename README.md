# صفحه پرداخت و ثبت اطلاعات پیام‌گیر طلوع

این پروژه شامل صفحه استاتیک برای GitHub Pages و یک Cloudflare Worker برای دریافت فرم و ارسال آن به ربات تلگرام شماست.

## فایل‌ها
- `index.html` صفحه فارسی و واکنش‌گرا
- `worker.js` کد Cloudflare Worker
- `wrangler.toml.example` نمونه تنظیمات Wrangler

## ۱) ساخت ربات تلگرام و دریافت شناسه گفتگو
1. در تلگرام به `@BotFather` پیام دهید و ربات بسازید (یا از ربات فعلی استفاده کنید).
2. توکن ربات را نگه دارید و آن را در کد سایت یا GitHub قرار ندهید.
3. ربات را باز کنید و روی Start بزنید.
4. برای به‌دست‌آوردن Chat ID خصوصی، پس از Start یک پیام به ربات بفرستید و در مرورگر این نشانی را باز کنید:
   `https://api.telegram.org/botYOUR_BOT_TOKEN/getUpdates`
5. مقدار `message.chat.id` را پیدا کنید. اگر ربات از قبل پیام‌های زیادی دارد، آخرین پیام را بررسی کنید.

## ۲) انتشار Worker در Cloudflare
1. وارد داشبورد Cloudflare شوید و از Workers & Pages یک Worker جدید بسازید.
2. محتوای فایل `worker.js` را در ویرایشگر Worker جایگزین کنید و Deploy بزنید.
3. در تنظیمات Worker به Settings > Variables بروید و این موارد را اضافه کنید:
   - `BOT_TOKEN` به‌صورت **Secret**: توکن ربات
   - `CHAT_ID` به‌صورت Text: شناسه عددی چت
   - `SITE_ORIGIN` به‌صورت Text: آدرس دقیق سایت GitHub Pages، مانند `https://USERNAME.github.io` یا `https://USERNAME.github.io/REPOSITORY`
4. Worker را دوباره Deploy کنید و آدرس آن را کپی کنید.

## ۳) اتصال صفحه به Worker
در `index.html` این خط را پیدا کنید:
```js
const WORKER_URL = "https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev";
```
آن را با آدرس واقعی Worker جایگزین کنید.

## ۴) انتشار در GitHub Pages
1. یک Repository جدید در GitHub بسازید.
2. فایل `index.html` را در ریشه Repository بارگذاری کنید.
3. از Settings > Pages، گزینه Deploy from a branch را انتخاب کنید.
4. Branch را `main` و پوشه را `/ (root)` قرار دهید و Save کنید.
5. آدرس سایت را در متغیر `SITE_ORIGIN` در Cloudflare دقیقاً مطابق دامنه منتشرشده قرار دهید و Worker را Deploy کنید.

## نکات امنیتی و عملیاتی
- هرگز `BOT_TOKEN` را در GitHub، فایل HTML یا پیام عمومی قرار ندهید.
- کاربر باید ابتدا به ربات Start زده باشد تا ربات بتواند به گفتگوی خصوصی او پیام بدهد؛ این پروژه فرم‌ها را به چت شما ارسال می‌کند.
- برای ارسال به گروه، ربات را به گروه اضافه کنید و `CHAT_ID` گروه را قرار دهید.
- ارسال تصویر در این نسخه تا ۵ مگابایت و فقط JPG/PNG/WEBP پذیرفته می‌شود.
- Worker اعتبارسنجی اولیه، محدودیت اندازه و کنترل Origin دارد؛ برای استفاده پرترافیک، Turnstile و rate limiting هم اضافه کنید.
- این فرم اطلاعات تماس و رسید پرداخت دریافت می‌کند؛ در صفحه سیاست حفظ حریم خصوصی و مدت نگهداری اطلاعات را روشن کنید.
- GitHub Pages فقط فایل‌های استاتیک را میزبانی می‌کند؛ ارسال امن اطلاعات از طریق Worker انجام می‌شود.
