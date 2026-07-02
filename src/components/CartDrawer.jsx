import React from 'react';
import { X, Trash2, ShoppingBag, Plus, Minus } from 'lucide-react';

export default function CartDrawer({ isOpen, onClose, cart, updateQuantity, removeFromCart, onCheckout, isCheckingOut, user, formatPrice }) {
  const [address, setAddress] = React.useState('');

  React.useEffect(() => {
    if (isOpen && user) {
      setAddress(user.address || '');
    }
  }, [isOpen, user]);

  if (!isOpen) return null;

  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const handleCheckoutClick = () => {
    if (user && !address.trim()) {
      alert("Пожалуйста, укажите адрес доставки!");
      return;
    }
    onCheckout(address);
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.4)',
      backdropFilter: 'blur(4px)',
      zIndex: 1000,
      display: 'flex',
      justifyContent: 'flex-end',
      transition: 'opacity var(--transition-normal)'
    }} onClick={onClose}>
      
      <div style={{
        width: '100%',
        maxWidth: '450px',
        backgroundColor: 'var(--card-bg)',
        color: 'var(--text-main)',
        height: '100%',
        boxShadow: 'var(--shadow-xl)',
        display: 'flex',
        flexDirection: 'column',
        animation: 'slideInRight var(--transition-normal)'
      }} onClick={(e) => e.stopPropagation()}>
        
        {/* Header */}
        <div style={{
          padding: '24px',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShoppingBag size={22} className="text-emerald-700" style={{ color: 'var(--primary)' }} />
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>Корзина</h3>
            <span className="badge badge-primary">{cart.length}</span>
          </div>
          <button className="btn btn-text" onClick={onClose} style={{ padding: '4px' }}>
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '24px'
        }}>
          {cart.length === 0 ? (
            <div style={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-muted)',
              textAlign: 'center'
            }}>
              <ShoppingBag size={64} strokeWidth={1} style={{ marginBottom: '16px', color: 'var(--primary-border)' }} />
              <p style={{ fontWeight: 500, fontSize: '1.1rem', marginBottom: '8px' }}>Ваша корзина пуста</p>
              <p style={{ fontSize: '0.85rem' }}>Добавьте товары со страницы каталога, чтобы начать покупки.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {cart.map((item) => (
                <div key={item.id} className="cart-item" style={{
                  display: 'flex',
                  gap: '15px',
                  paddingBottom: '20px',
                  borderBottom: '1px solid var(--border-color)'
                }}>
                  <div className="card-img-wrapper" style={{
                    width: '80px',
                    height: '80px',
                    backgroundColor: 'var(--primary-light)',
                    borderRadius: 'var(--radius-md)',
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '1px solid var(--primary-border)',
                    flexShrink: 0
                  }}>
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={item.name} />
                    ) : (
                      <span style={{ fontSize: '1.8rem' }}>🔌</span>
                    )}
                  </div>

                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                      <h4 style={{ fontSize: '0.95rem', fontWeight: 600, margin: '0 0 4px 0', lineHeight: 1.3 }}>
                        {item.name}
                      </h4>
                      <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '0 0 6px 0' }}>
                        Продавец: {item.sellerName || 'Sulpak Partner'}
                      </p>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      {item.discount > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textDecoration: 'line-through', lineHeight: 1 }}>
                            {formatPrice(item.originalPrice)}
                          </span>
                          <span style={{ fontWeight: 700, color: 'var(--accent-red)', fontSize: '0.95rem', lineHeight: 1.2 }}>
                            {formatPrice(item.price)}
                          </span>
                        </div>
                      ) : (
                        <span style={{ fontWeight: 700, color: 'var(--primary)', fontSize: '0.95rem' }}>
                          {formatPrice(item.price)}
                        </span>
                      )}

                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        border: '1px solid var(--border-color)',
                        borderRadius: 'var(--radius-sm)',
                        overflow: 'hidden',
                        backgroundColor: 'var(--bg-color)'
                      }}>
                        <button 
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          style={{ border: 'none', background: 'none', padding: '4px 8px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                        >
                          <Minus size={12} />
                        </button>
                        <span style={{ padding: '0 8px', fontSize: '0.85rem', fontWeight: 600, minWidth: '24px', textAlign: 'center' }}>
                          {item.quantity}
                        </span>
                        <button 
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          style={{ border: 'none', background: 'none', padding: '4px 8px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                        >
                          <Plus size={12} />
                        </button>
                      </div>

                      <button 
                        onClick={() => removeFromCart(item.id)}
                        style={{
                          border: 'none',
                          background: 'none',
                          color: 'var(--accent-red)',
                          cursor: 'pointer',
                          padding: '6px',
                          borderRadius: '50%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'background var(--transition-fast)'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--accent-red-light)'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div style={{
            padding: '24px',
            borderTop: '1px solid var(--border-color)',
            backgroundColor: 'var(--primary-light)'
          }}>
            {user && (
              <div style={{ marginBottom: '20px' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: '6px', color: 'var(--text-main)' }}>
                  📍 Адрес доставки <span style={{ color: 'var(--accent-red)' }}>*</span>
                </label>
                <textarea
                  className="form-input"
                  rows="2"
                  placeholder="Укажите город, улицу, дом, квартиру..."
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  style={{
                    resize: 'none',
                    fontSize: '0.85rem',
                    padding: '10px 12px',
                    fontFamily: 'inherit',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--primary-border)',
                    backgroundColor: '#ffffff',
                    width: '100%'
                  }}
                  required
                />
              </div>
            )}

            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '20px'
            }}>
              <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Итого:</span>
              <span style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--primary)' }}>
                {formatPrice(total)}
              </span>
            </div>

            <button 
              className="btn btn-primary w-full" 
              style={{ height: '50px', fontSize: '1rem' }}
              onClick={handleCheckoutClick}
              disabled={isCheckingOut}
            >
              {isCheckingOut ? (
                <div className="spinner" style={{ width: '20px', height: '20px', borderWidth: '2px' }}></div>
              ) : (
                'Оформить заказ'
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
