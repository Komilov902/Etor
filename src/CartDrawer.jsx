import { useEffect, useState } from 'react'

export const BagIcon = () => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M5 8h14l-1 13H6L5 8Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg>

const words = {
  uz: { checkout: 'Buyurtmani rasmiylashtirish', back: 'Savatga qaytish', close: 'Yopish' },
  ru: { checkout: 'Оформить заказ', back: 'Назад в корзину', close: 'Закрыть' },
}

export default function CartDrawer({ open, onClose, lang, t, cart, count, total, format, changeQty, remove, customer, setCustomer, status, onSubmit }) {
  const [step, setStep] = useState('bag')
  const w = words[lang]
  useEffect(() => {
    if (!open) return
    setStep('bag')
    const esc = e => e.key === 'Escape' && onClose()
    addEventListener('keydown', esc)
    document.body.style.overflow = 'hidden'
    return () => { removeEventListener('keydown', esc); document.body.style.overflow = '' }
  }, [open])

  const field = (key, label, props) => <label>{label}<input required value={customer[key]} onChange={e => setCustomer(c => ({ ...c, [key]: e.target.value }))} {...props} /></label>
  const done = !cart.length && status.message && !status.error

  return (
    <div className={`drawer-wrap ${open ? 'open' : ''}`} onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={t.cartTitle}>
        <header><h2>{t.cartTitle}{count > 0 && <sup>{count}</sup>}</h2><button onClick={onClose} aria-label={w.close}>×</button></header>
        {!cart.length ? <div className="drawer-empty"><BagIcon /><p role="status">{done ? status.message : t.emptyCart}</p><button className="gold-button" onClick={onClose}>{t.continueShopping}</button></div>
        : step === 'bag' ? <>
          <ul className="drawer-body">{cart.map(item => <li key={item.id}>
            <img src={item.images[0]} alt="" />
            <div>
              <h3>{item.name[lang]}</h3><small>{item.color[lang]}</small>
              <div className="stepper">
                <button disabled={item.qty < 2} onClick={() => changeQty(item.id, -1)} aria-label="−">−</button><b>{item.qty}</b><button onClick={() => changeQty(item.id, 1)} aria-label="+">+</button>
              </div>
            </div>
            <div className="line-end"><strong>{format(item.price * item.qty)}</strong><button onClick={() => remove(item.id)}>{t.remove}</button></div>
          </li>)}</ul>
          <footer><div className="drawer-total"><span>{t.total}</span><strong>{format(total)}</strong></div><button className="gold-button full" onClick={() => setStep('form')}>{w.checkout}</button></footer>
        </> : <form className="drawer-body drawer-form" onSubmit={onSubmit}>
          <button type="button" className="drawer-back" onClick={() => setStep('bag')}>← {w.back}</button>
          {field('name', t.customerName, { minLength: 2, maxLength: 80, autoComplete: 'name', placeholder: t.namePlaceholder })}
          {field('phone', t.customerPhone, { type: 'tel', minLength: 7, maxLength: 25, autoComplete: 'tel', placeholder: '+998 90 123 45 67' })}
          {field('address', t.customerAddress, { minLength: 4, maxLength: 180, placeholder: t.addressPlaceholder })}
          <label>{t.customerNote}<textarea rows="3" maxLength="300" value={customer.note} onChange={e => setCustomer(c => ({ ...c, note: e.target.value }))} placeholder={t.notePlaceholder} /></label>
          <div className="drawer-total"><span>{t.total}</span><strong>{format(total)}</strong></div>
          <button className="gold-button full" disabled={status.loading}>{status.loading ? t.sending : t.confirmOrder}</button>
          {status.error && <p className="order-message error" role="alert">{status.message}</p>}
          <small>{t.cartNote}</small>
        </form>}
      </aside>
    </div>
  )
}
