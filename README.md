# ETOR Premium — Premium kiyim do‘koni va Telegram buyurtmalar

React + Vite do‘koni. Buyurtmalar Telegram bot orqali belgilangan shaxsiy chatga yuboriladi.

## Yangi premium dizayn

- ETOR Premium logotipi header va footerga qo‘shildi.
- Interfeys videodagi ko‘rinishga yaqinlashtirildi: zaytun-yashil fon, iliq yog‘och ranglari, oltin aksentlar va krem rangli katalog.
- Hero qismida katta editorial sarlavha va vitrina ko‘rinishidagi mahsulot rasmi bor.
- Mobil ekranlarga moslashuv, ruscha/o‘zbekcha til almashtirish, qidiruv, kategoriyalar va mahsulot oynasi saqlangan.
- Katalogga 14 ta yangi mahsulot qo‘shildi; yuborilgan vitrina rasmi kolleksiya bannerida ishlatiladi.
- Barcha mahsulotlarda 499 000–999 000 so‘m oralig‘ida narx, “AKSIYA” yorlig‘i va maxsus narx dizayni bor.
- Savatcha alohida sahifa bo‘lib qoladi; miqdor, mahsulot summasi va umumiy jami hisoblanadi.
- Telegram buyurtmasi mahsulot nomi, soni, narxi, umumiy jami va har bir mahsulotning rasmini yuboradi.


## 1. Botni shaxsiy Telegram chatga bog‘lash

1. Telegramda `@BotFather` ni oching va `/newbot` orqali bot yarating.
2. BotFather bergan tokenni maxfiy saqlang. Uni hech kimga yubormang va GitHub'ga joylamang.
3. Yangi botni ochib **Start** bosing yoki unga `/start` yuboring.
4. O‘zingizning chat ID raqamingizni aniqlash:
   - Brauzerda quyidagi manzilni oching: `https://api.telegram.org/botTOKEN/getUpdates`
   - `TOKEN` o‘rniga BotFather bergan haqiqiy tokenni qo‘ying.
   - Javob ichidan `message` → `chat` → `id` qiymatini oling.
   - Bu raqam buyurtmalar boradigan shaxsiy chat ID bo‘ladi.
   - Agar `result` bo‘sh bo‘lsa, botga yana `/start` yuborib, sahifani yangilang.
5. Tokenni hech qachon ommaviy chat, skrinshot yoki GitHub'ga joylamang.

## 2. Localhost'da ishga tushirish

Loyiha papkasida `.env.local` nomli fayl yarating (`.env.example` emas) va quyidagilarni kiriting:

```env
TELEGRAM_BOT_TOKEN=BotFather_bergan_haqiqiy_token
TELEGRAM_CHAT_ID=Sizning_chat_id
```

Keyin terminalda:

```bash
npm install
npm run dev
```

Vite ko‘rsatgan manzilni oching, odatda `http://localhost:5173`.

Muhim: `.env.local` maxfiy fayl. U `.gitignore` ichida; GitHub'ga yubormang. Tokenni frontend `.js` fayllariga yozmang.

## 3. Buyurtmani sinash

1. Botga Telegram ichida `/start` yuborganingizni tekshiring.
2. Saytni `http://localhost:5173` da oching.
3. Biror mahsulotni savatga qo‘shing.
4. Savatchada ism, telefon va yetkazish manzilini to‘ldiring.
5. **Buyurtmani tasdiqlash** tugmasini bosing.
6. Telegram bot chatida `YANGI ETOR PREMIUM BUYURTMASI` xabari kelishi kerak.

Localhost API `vite.config.js` dagi server middleware orqali ishlaydi. Oddiy `vite preview` API'ni ishga tushirmaydi.

## 4. Vercel'ga joylash

Vercel → Project → Settings → Environment Variables bo‘limida:

- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_CHAT_ID`

ikkalasini ham qo‘shing. So‘ng loyihani redeploy qiling. Production'da `/api/orders` serverless function ishlaydi.

## Buyurtma xabarida nimalar keladi?

- Mijoz ismi, telefon raqami va yetkazish manzili
- Mahsulot nomi, soni va saytdagi narxi
- Umumiy buyurtma summasi
- Har bir mahsulotning asosiy rasmi
- Mijoz izohi

Narxlar sayt katalogida ko‘rsatilgan. O‘lcham va yetkazib berish tafsilotlari operator bilan aniqlashtiriladi. Narxlar biznes tomonidan tasdiqlanishi lozim.

## Eslatma

- Bot sizga yozishi uchun avval o‘zingiz botga `/start` yuborishingiz kerak.
- Bot tokeni va Chat ID maxfiy konfiguratsiya hisoblanadi.
- Hozir buyurtmalar bitta sozlangan Telegram chatga yuboriladi.
- Buyurtma holatlarini boshqarish, admin panel va ma'lumotlar bazasiga saqlash keyingi bosqich.
