import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

const escapeHtml = value => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')

function localTelegramOrders(env) {
  return {
    name: 'etor-local-telegram-orders',
    configureServer(server) {
      server.middlewares.use('/api/orders', async (req, res) => {
        const sendJson = (status, data) => {
          res.statusCode = status
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(JSON.stringify(data))
        }

        if (req.method !== 'POST') {
          res.setHeader('Allow', 'POST')
          return sendJson(405, { error: 'Method not allowed' })
        }

        const token = env.TELEGRAM_BOT_TOKEN
        const chatId = env.TELEGRAM_CHAT_ID
        if (!token || !chatId) {
          return sendJson(503, {
            error: 'Telegram sozlanmagan. .env.local ichida TELEGRAM_BOT_TOKEN va TELEGRAM_CHAT_ID ni kiriting.'
          })
        }

        try {
          let raw = ''
          for await (const chunk of req) {
            raw += chunk
            if (raw.length > 32_000) {
              return sendJson(413, { error: 'Request juda katta.' })
            }
          }

          const body = JSON.parse(raw || '{}')
          const customer = body.customer || {}
          const items = Array.isArray(body.items) ? body.items : []
          const name = String(customer.name || '').trim().slice(0, 80)
          const phone = String(customer.phone || '').trim().slice(0, 25)
          const address = String(customer.address || '').trim().slice(0, 180)
          const note = String(customer.note || '').trim().slice(0, 300)

          if (name.length < 2 || phone.length < 7 || address.length < 4) {
            return sendJson(400, { error: 'Ism, telefon va manzilni to‘liq kiriting.' })
          }
          if (!items.length || items.length > 30) {
            return sendJson(400, { error: 'Savatchadagi mahsulotlar noto‘g‘ri.' })
          }

          const lines = []
          for (const [index, item] of items.entries()) {
            const productName = String(item.name || '').trim().slice(0, 100)
            const quantity = Number(item.quantity)
            const price = Number(item.price)
            const image = String(item.image || '')
            if (!productName || !Number.isInteger(quantity) || quantity < 1 || quantity > 50 || !Number.isInteger(price) || price < 499000 || price > 999000 || !/^\/images\/[a-zA-Z0-9._-]+$/.test(image)) {
              return sendJson(400, { error: 'Mahsulot ma’lumotlari noto‘g‘ri.' })
            }
            lines.push(`${index + 1}. ${escapeHtml(productName)} × ${quantity} — ${new Intl.NumberFormat('uz-UZ').format(price * quantity)} so‘m`)
          }

          const message = [
            '🛍 <b>YANGI ETOR PREMIUM BUYURTMASI</b>',
            '',
            `👤 <b>Mijoz:</b> ${escapeHtml(name)}`,
            `📞 <b>Telefon:</b> ${escapeHtml(phone)}`,
            `📍 <b>Manzil:</b> ${escapeHtml(address)}`,
            '',
            '<b>Mahsulotlar:</b>',
            ...lines,
            '',
            `💳 <b>Jami:</b> ${new Intl.NumberFormat('uz-UZ').format(items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0))} so‘m`,
            '',
            `📝 <b>Izoh:</b> ${escapeHtml(note || 'Yo‘q')}`,
            '',
            'ℹ️ O‘lcham va yetkazib berish tafsilotlari mijoz bilan tasdiqlanadi.'
          ].join('\n')

          const tgResponse = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: chatId,
              text: message,
              parse_mode: 'HTML',
              disable_web_page_preview: true
            })
          })
          const tgResult = await tgResponse.json()
          if (!tgResponse.ok || !tgResult.ok) {
            console.error('[ETOR Telegram]', tgResult.description || tgResponse.status)
            return sendJson(502, { error: 'Telegram xabarni qabul qilmadi. Token va Chat ID ni tekshiring.' })
          }

          // Har bir mahsulotning asosiy rasmini Telegramga alohida yuboramiz.
          const host = req.headers['x-forwarded-host'] || req.headers.host
          const protocol = req.headers['x-forwarded-proto'] || 'http'
          for (const item of items) {
            const imagePath = String(item.image || '')
            const imageResponse = await fetch(`${protocol}://${host}${imagePath}`)
            if (!imageResponse.ok) throw new Error(`Mahsulot rasmi topilmadi: ${imagePath}`)
            const imageBlob = await imageResponse.blob()
            const photoForm = new FormData()
            photoForm.append('chat_id', chatId)
            photoForm.append('photo', imageBlob, imagePath.split('/').pop())
            photoForm.append('caption', `${String(item.name).slice(0, 100)} × ${Number(item.quantity)}`)
            const photoResponse = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, { method: 'POST', body: photoForm })
            const photoResult = await photoResponse.json()
            if (!photoResponse.ok || !photoResult.ok) throw new Error(photoResult.description || 'Mahsulot rasmi yuborilmadi')
          }
          return sendJson(200, { ok: true })
        } catch (error) {
          console.error('[ETOR order API]', error)
          return sendJson(400, { error: 'So‘rovni o‘qishda xatolik yuz berdi.' })
        }
      })
    }
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), localTelegramOrders(env)]
  }
})
