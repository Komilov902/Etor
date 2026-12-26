const escapeHtml = value => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const token = process.env.TELEGRAM_BOT_TOKEN
  const chatId = process.env.TELEGRAM_CHAT_ID
  if (!token || !chatId) {
    return res.status(503).json({ error: 'Telegram bot sozlanmagan. Server environment variables tekshirilsin.' })
  }

  const body = req.body || {}
  const customer = body.customer || {}
  const items = Array.isArray(body.items) ? body.items : []
  const name = String(customer.name || '').trim().slice(0, 80)
  const phone = String(customer.phone || '').trim().slice(0, 25)
  const address = String(customer.address || '').trim().slice(0, 180)
  const note = String(customer.note || '').trim().slice(0, 300)

  if (name.length < 2 || phone.length < 7 || address.length < 4) return res.status(400).json({ error: 'Ism, telefon va manzilni to‘liq kiriting.' })
  if (!items.length || items.length > 30) return res.status(400).json({ error: 'Savatchadagi mahsulotlar noto‘g‘ri.' })

  const normalizedItems = items.map(item => {
    const image = String(item.image || '')
    const quantity = Number(item.quantity)
    const price = Number(item.price)
    if (!String(item.name || '').trim() || !Number.isInteger(quantity) || quantity < 1 || quantity > 50 || !Number.isInteger(price) || price < 499000 || price > 999000 || !/^\/images\/[a-zA-Z0-9._-]+$/.test(image)) return null
    return { name: String(item.name).trim().slice(0, 100), quantity, price, image }
  })
  if (normalizedItems.some(item => !item)) return res.status(400).json({ error: 'Mahsulot ma’lumotlari noto‘g‘ri.' })

  const message = [
    '🛍 <b>YANGI ETOR PREMIUM BUYURTMASI</b>', '',
    `👤 <b>Mijoz:</b> ${escapeHtml(name)}`,
    `📞 <b>Telefon:</b> ${escapeHtml(phone)}`,
    `📍 <b>Manzil:</b> ${escapeHtml(address)}`, '',
    '<b>Mahsulotlar:</b>',
    ...normalizedItems.map((item, i) => `${i + 1}. ${escapeHtml(item.name)} × ${item.quantity} — ${new Intl.NumberFormat('uz-UZ').format(item.price * item.quantity)} so‘m`),
    '',
    `💳 <b>Jami:</b> ${new Intl.NumberFormat('uz-UZ').format(normalizedItems.reduce((sum, item) => sum + item.price * item.quantity, 0))} so‘m`,
    '',
    `📝 <b>Izoh:</b> ${escapeHtml(note || 'Yo‘q')}`, 
    '', 'ℹ️ O‘lcham va yetkazib berish tafsilotlari mijoz bilan tasdiqlanadi.'
  ].join('\n')

  try {
    const host = req.headers['x-forwarded-host'] || req.headers.host
    const protocol = req.headers['x-forwarded-proto'] || 'https'
    if (!host) throw new Error('Request host aniqlanmadi')
    const baseUrl = `${protocol}://${host}`

    const textResponse = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: message, parse_mode: 'HTML', disable_web_page_preview: true })
    })
    const textResult = await textResponse.json()
    if (!textResponse.ok || !textResult.ok) throw new Error(textResult.description || 'Telegram xabarni qabul qilmadi')

    for (const item of normalizedItems) {
      const imageResponse = await fetch(new URL(item.image, baseUrl))
      if (!imageResponse.ok) throw new Error(`Mahsulot rasmi topilmadi: ${item.image}`)
      const imageBlob = await imageResponse.blob()
      const form = new FormData()
      form.append('chat_id', chatId)
      form.append('photo', imageBlob, item.image.split('/').pop())
      form.append('caption', `${item.name} × ${item.quantity}`)
      const photoResponse = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, { method: 'POST', body: form })
      const photoResult = await photoResponse.json()
      if (!photoResponse.ok || !photoResult.ok) throw new Error(photoResult.description || 'Mahsulot rasmi yuborilmadi')
    }
    return res.status(200).json({ ok: true })
  } catch (error) {
    console.error('Order delivery error:', error)
    return res.status(502).json({ error: 'Buyurtma yoki mahsulot rasmi Telegramga yuborilmadi. Server loglarini tekshiring.' })
  }
}
