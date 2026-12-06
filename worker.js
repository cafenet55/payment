const corsHeaders = {
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function json(data, status = 200, origin = "*") {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders, "Access-Control-Allow-Origin": origin },
  });
}
function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = env.SITE_ORIGIN || "*";
    const allowOrigin = allowed === "*" || origin === allowed ? (allowed === "*" ? "*" : origin) : "null";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: { ...corsHeaders, "Access-Control-Allow-Origin": allowOrigin } });
    }
    if (request.method !== "POST") return json({ ok: false, error: "Method not allowed" }, 405, allowOrigin);
    if (allowOrigin === "null") return json({ ok: false, error: "Origin not allowed" }, 403, "null");
    if (!env.BOT_TOKEN || !env.CHAT_ID) return json({ ok: false, error: "تنظیمات ربات کامل نیست." }, 500, allowOrigin);

    try {
      const form = await request.formData();
      const firstName = String(form.get("firstName") || "").trim();
      const lastName = String(form.get("lastName") || "").trim();
      const mobile = String(form.get("mobile") || "").trim();
      const alternate = String(form.get("alternate") || "").trim();
      const receiptText = String(form.get("receiptText") || "").trim();
      const messengers = form.getAll("messengers").map(String);
      const file = form.get("receiptImage");

      if (!firstName || !lastName || !mobile) return json({ ok: false, error: "فیلدهای ضروری را تکمیل کنید." }, 400, allowOrigin);
      if (firstName.length > 60 || lastName.length > 80 || mobile.length > 30 || alternate.length > 30 || receiptText.length > 2000) {
        return json({ ok: false, error: "طول یکی از فیلدها بیش از حد مجاز است." }, 400, allowOrigin);
      }
      if ((!file || !file.size) && !receiptText) return json({ ok: false, error: "تصویر یا متن رسید الزامی است." }, 400, allowOrigin);
      if (file && file.size) {
        if (file.size > 5 * 1024 * 1024) return json({ ok: false, error: "حجم تصویر بیش از ۵ مگابایت است." }, 413, allowOrigin);
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return json({ ok: false, error: "فرمت تصویر مجاز نیست." }, 400, allowOrigin);
      }

      const safe = escapeHtml;
      const message = [
        "🟢 <b>فرم جدید پرداخت</b>",
        "",
        `👤 <b>نام:</b> ${safe(firstName)} ${safe(lastName)}`,
        `📱 <b>موبایل:</b> ${safe(mobile)}`,
        `☎️ <b>شماره جایگزین:</b> ${safe(alternate || "ثبت نشده")}`,
        `💬 <b>پیام‌رسان‌ها:</b> ${safe(messengers.join("، ") || "انتخاب نشده")}`,
        `💳 <b>مبلغ:</b> ${safe(String(form.get("paymentAmount") || "200000 تومان"))}`,
        receiptText ? `🧾 <b>متن رسید:</b>\n${safe(receiptText)}` : "🧾 <b>رسید:</b> تصویر پیوست شده است."
      ].join("\n");

      const api = `https://api.telegram.org/bot${env.BOT_TOKEN}`;
      const msgResponse = await fetch(`${api}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: env.CHAT_ID, text: message, parse_mode: "HTML" }),
      });
      const msgResult = await msgResponse.json();
      if (!msgResponse.ok || !msgResult.ok) {
        return json({ ok: false, error: "ارسال پیام به تلگرام ناموفق بود. تنظیمات ربات را بررسی کنید." }, 502, allowOrigin);
      }

      if (file && file.size) {
        const photoData = new FormData();
        photoData.append("chat_id", env.CHAT_ID);
        photoData.append("caption", `رسید واریز - ${firstName} ${lastName}`);
        photoData.append("photo", file, file.name || "receipt");
        const photoResponse = await fetch(`${api}/sendPhoto`, { method: "POST", body: photoData });
        const photoResult = await photoResponse.json();
        if (!photoResponse.ok || !photoResult.ok) {
          return json({ ok: false, error: "پیام ثبت شد اما ارسال تصویر رسید ناموفق بود." }, 502, allowOrigin);
        }
      }
      return json({ ok: true }, 200, allowOrigin);
    } catch (error) {
      return json({ ok: false, error: "خطای داخلی سرور. لطفاً دوباره تلاش کنید." }, 500, allowOrigin);
    }
  },
};
