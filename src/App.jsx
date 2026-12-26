import { useEffect, useMemo, useState } from 'react'
import { products, shop, text } from './data.js'
import CartDrawer, { BagIcon } from './CartDrawer.jsx'

const formatPrice = value => `${new Intl.NumberFormat('uz-UZ').format(value)} so‘m`

function ProductCard({ item, lang, t, onOpen, favorite, onFavorite, onAdd }) {
  return (
    <article className="product-card">
      <button className="product-image" onClick={() => onOpen(item)} aria-label={`${item.name[lang]} tafsilotlari`}>
        <img src={item.images[0]} alt={item.name[lang]} loading="lazy" />
        <span className="image-tag sale-ribbon">{t.saleBadge}</span>
      </button>
      <button className={`heart ${favorite ? 'active' : ''}`} onClick={() => onFavorite(item.id)} aria-label="Sevimlilarga qo‘shish">{favorite ? '♥' : '♡'}</button>
      <div className="product-info">
        <span className="eyebrow">{item.category[lang]}</span>
        <button className="product-name" onClick={() => onOpen(item)}>{item.name[lang]}</button>
        <div className="product-bottom">
          <div className="price-block"><small>{t.salePrice}</small><strong>{formatPrice(item.price)}</strong></div>
          <button className="quick-add" onClick={() => onAdd(item)} aria-label="Savatchaga qo‘shish">+</button>
        </div>
      </div>
    </article>
  )
}

function ProductModal({ item, lang, t, onClose, onAdd }) {
  const [active, setActive] = useState(0)
  if (!item) return null
  const message = encodeURIComponent(`${t.telegramOrder}: ${item.name[lang]}. ${t.askPrice}. ${t.sizeAsk}`)
  return (
    <div className="overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <section className="product-modal" role="dialog" aria-modal="true" aria-label={item.name[lang]}>
        <button className="modal-close" onClick={onClose}>×</button>
        <div className="modal-gallery">
          <img className="modal-main-image" src={item.images[active]} alt={item.name[lang]} />
          {item.images.length > 1 && <div className="thumbs">{item.images.map((src, i) => <button className={active === i ? 'selected' : ''} key={src} onClick={() => setActive(i)}><img src={src} alt="" /></button>)}</div>}
        </div>
        <div className="modal-copy">
          <span className="eyebrow">{item.category[lang]}</span>
          <h2>{item.name[lang]}</h2>
          <p className="modal-description">{item.description[lang]}</p>
          <div className="price-line"><span>{t.salePrice}</span><strong>{formatPrice(item.price)}</strong><small>{t.priceNote}</small></div>
          <div className="detail-row"><span>{t.color}</span><b>{item.color[lang]}</b></div>
          <div className="detail-row"><span>{t.size}</span><b>{t.sizeAsk}</b></div>
          <button className="gold-button full" onClick={() => onAdd(item)}>{t.addCart}</button>
          <a className="outline-button full" href={`https://t.me/share/url?url=https%3A%2F%2Ft.me%2Fetorpremium&text=${message}`} target="_blank" rel="noreferrer">{t.orderTelegram}</a>
        </div>
      </section>
    </div>
  )
}

export default function App() {
  const [lang, setLang] = useState('uz')
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('featured')
  const [selected, setSelected] = useState(null)
  const [favorites, setFavorites] = useState([])
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('etor-cart') || '[]').flatMap(([id, qty]) => {
        const p = products.find(x => x.id === id)
        return p ? [{ ...p, qty }] : []
      })
    } catch { return [] }
  })
  const [cartOpen, setCartOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [customer, setCustomer] = useState({ name: '', phone: '', address: '', note: '' })
  const [orderStatus, setOrderStatus] = useState({ loading: false, message: '', error: false })
  const t = text[lang]

  useEffect(() => { document.documentElement.lang = lang }, [lang])

  useEffect(() => { try { localStorage.setItem('etor-cart', JSON.stringify(cart.map(x => [x.id, x.qty]))) } catch {} }, [cart])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(timer)
  }, [toast])

  const filtered = useMemo(() => {
    let list = products.filter(p => (category === 'all' || p.cat === category) &&
      `${p.name.uz} ${p.name.ru} ${p.category.uz} ${p.category.ru}`.toLowerCase().includes(query.toLowerCase()))
    if (sort === 'name') list = [...list].sort((a, b) => a.name[lang].localeCompare(b.name[lang]))
    if (sort === 'price-low') list = [...list].sort((a, b) => a.price - b.price)
    if (sort === 'price-high') list = [...list].sort((a, b) => b.price - a.price)
    return list
  }, [category, query, sort, lang])

  const openCart = () => { setToast(null); setOrderStatus({ loading: false, message: '', error: false }); setCartOpen(true) }
  const changeQty = (id, d) => setCart(c => c.map(x => x.id === id ? { ...x, qty: Math.max(1, x.qty + d) } : x))
  const addCart = item => { setToast({ item, key: Date.now() }); setCart(current => {
    const found = current.find(x => x.id === item.id)
    return found ? current.map(x => x.id === item.id ? { ...x, qty: x.qty + 1 } : x) : [...current, { ...item, qty: 1 }]
  }) }
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0)
  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0)
  const toggleFavorite = id => setFavorites(current => current.includes(id) ? current.filter(x => x !== id) : [...current, id])

  const submitOrder = async event => {
    event.preventDefault()
    if (!cart.length) return
    setOrderStatus({ loading: true, message: '', error: false })
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer,
          language: lang,
          items: cart.map(item => ({ id: item.id, name: item.name[lang], quantity: item.qty, price: item.price, image: item.images[0] })),
        }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || t.orderError)
      setOrderStatus({ loading: false, message: t.orderSuccess, error: false })
      setCart([])
      setCustomer({ name: '', phone: '', address: '', note: '' })
    } catch (error) {
      setOrderStatus({ loading: false, message: error.message || t.orderError, error: true })
    }
  }

  return (
    <>
      <div className="intro-curtain" aria-hidden="true"><img src="/images/etor-logo.webp" alt="" /><i /></div>
      <header className="site-header">
        <a className="brand" href="#home" aria-label="ETOR Premium bosh sahifa"><img src="/images/etor-logo.webp" alt="ETOR Premium" /></a>
        <nav className="main-nav"><a href="#catalog">{t.catalog}</a><a href="#story">{t.story}</a><a href="#contact">{t.contact}</a></nav>
        <div className="header-actions">
          <div className="language-switch">{['uz', 'ru'].map(l => <button key={l} className={lang === l ? 'chosen' : ''} onClick={() => setLang(l)}>{l.toUpperCase()}</button>)}</div>
          <button className="icon-action" onClick={openCart} aria-label={t.cartTitle}><BagIcon />{cartCount > 0 && <span>{cartCount}</span>}</button>
        </div>
      </header>

      <main>
        <>
        <section className="hero" id="home">
          <div className="hero-content">
            <span className="overline">{t.heroOverline}</span>
            <h1>{t.heroTitle}<i>{t.heroAccent}</i></h1>
            <p>{t.heroText}</p>
            <div className="hero-actions">
              <a className="gold-button" href="#catalog">{t.discover}<span>↗</span></a>
              <span className="hero-note">ETOR / PREMIUM MENSWEAR</span>
            </div>
          </div>
          <div className="hero-stage">
            <div className="stage-frame">
              <img className="hero-photo" src="/images/look-brown.webp" alt="ETOR Premium erkaklar kiyimlari kolleksiyasi" />
              <div className="stage-label"><span>01 / 06</span><b>{t.collection}</b></div>
            </div>
            <span className="stage-seal">ETOR<br/><small>PREMIUM</small></span>
          </div>
          <div className="hero-index"><span>01</span><i /> {t.collection}</div>
          <div className="hero-watermark" aria-hidden="true">ETOR</div>
        </section>

        <section className="intro-strip">
          <span>ETOR / 2026</span><p>{t.intro}</p><span className="intro-right">EST. WITH TASTE · UZBEKISTAN</span>
        </section>

        <section className="featured-section">
          <div className="section-heading">
            <div><span className="eyebrow">{t.curated}</span><h2>{t.featuredTitle}</h2></div>
            <a href="#catalog" className="text-link">{t.allProducts} ↗</a>
          </div>
          <div className="featured-grid">
            <button className="feature-tile feature-large" onClick={() => setSelected(products.find(p => p.id === 'jacket-leather'))}>
              <img src="/images/jacket-leather-sleeve.webp" alt="" /><span>{t.featureJacket}</span><b>01 / 03</b>
            </button>
            <button className="feature-tile" onClick={() => setSelected(products.find(p => p.id === 'shoes-brown'))}>
              <img src="/images/shoes-brown.webp" alt="" /><span>{t.featureShoes}</span><b>02 / 03</b>
            </button>
            <button className="feature-tile" onClick={() => setSelected(products.find(p => p.id === 'jacket-puffer'))}>
              <img src="/images/jacket-puffer.webp" alt="" /><span>{t.featureOuterwear}</span><b>03 / 03</b>
            </button>
          </div>
        </section>

        <section className="catalog-section" id="catalog">
          <div className="section-heading catalog-heading">
            <div><span className="eyebrow">{t.shopCollection}</span><h2>{t.catalogTitle}</h2></div>
            <span className="count-label">{filtered.length.toString().padStart(2, '0')} {t.items}</span>
          </div>
          <div className="catalog-tools">
            <div className="filters">
              {['all', 'outer', 'bottom', 'shoes', 'knit'].map(c => <button key={c} className={category === c ? 'filter active' : 'filter'} onClick={() => setCategory(c)}>{t[c]}</button>)}
            </div>
            <div className="catalog-controls">
              <label className="search-box"><span>⌕</span><input value={query} onChange={e => setQuery(e.target.value)} placeholder={t.search} /></label>
              <select value={sort} onChange={e => setSort(e.target.value)} aria-label={t.sort}><option value="featured">{t.featuredSort}</option><option value="name">{t.nameSort}</option><option value="price-low">{t.priceSortLow}</option><option value="price-high">{t.priceSortHigh}</option></select>
            </div>
          </div>
          <div className="product-grid">
            {filtered.map(item => <ProductCard key={item.id} item={item} lang={lang} t={t} onOpen={setSelected} favorite={favorites.includes(item.id)} onFavorite={toggleFavorite} onAdd={addCart} />)}
          </div>
          {filtered.length === 0 && <p className="empty-state">{t.noResults}</p>}
        </section>

        <section className="campaign" id="story">
          <div className="campaign-image"><img src="/images/new-store-look.webp" alt="ETOR Premium do‘koni vitrinasidagi kolleksiya" /></div>
          <div className="campaign-copy"><span className="eyebrow">{t.brandNote}</span><h2>{t.campaignTitle}</h2><p>{t.campaignText}</p><a href="#catalog" className="text-link">{t.exploreCollection} ↗</a></div>
        </section>

        <section className="service-row">
          <div><span>01</span><b>{t.serviceOne}</b><p>{t.serviceOneText}</p></div>
          <div><span>02</span><b>{t.serviceTwo}</b><p>{t.serviceTwoText}</p></div>
          <div><span>03</span><b>{t.serviceThree}</b><p>{t.serviceThreeText}</p></div>
        </section>
        </>
      </main>

      <footer id="contact" className="site-footer">
        <div className="footer-top"><a className="brand footer-brand" href="#home" aria-label="ETOR Premium bosh sahifa"><img src="/images/etor-logo.webp" alt="ETOR Premium" /></a><p>{t.footerText}</p><a className="gold-button" href={shop.telegram} target="_blank" rel="noreferrer">Telegram ↗</a></div>
        <div className="footer-bottom"><span>© 2026 ETOR PREMIUM</span><span>{t.hours}</span><div>{shop.phones.map(([name, phone]) => <a key={phone} href={`tel:${phone}`}>{phone}</a>)}</div></div>
      </footer>

      <ProductModal item={selected} lang={lang} t={t} onClose={() => setSelected(null)} onAdd={item => { addCart(item); setSelected(null) }} />

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} lang={lang} t={t} cart={cart} count={cartCount} total={cartTotal} format={formatPrice} changeQty={changeQty} remove={id => setCart(c => c.filter(x => x.id !== id))} customer={customer} setCustomer={setCustomer} status={orderStatus} onSubmit={submitOrder} />
      {toast && !cartOpen && <div className="toast" key={toast.key} role="status"><span>✓ {toast.item.name[lang]}</span><button onClick={openCart}>{t.cartTitle}</button></div>}
    </>
  )
}
