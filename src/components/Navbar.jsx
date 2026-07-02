import React from 'react';
import { ShoppingCart, LogOut, User, Store, Shield, RefreshCw, Menu, Settings, Heart } from 'lucide-react';
import { clearFirebaseConfig } from '../firebase';

export default function Navbar({ user, cartCount, onCartOpen, onCatalogOpen, currentView, setView, onLogout, wishlistCount }) {
  const handleResetFirebase = () => {
    if (window.confirm("Вы уверены, что хотите сбросить подключение к Firebase? Это сотрет ваши ключи API из локальной памяти.")) {
      clearFirebaseConfig();
    }
  };

  return (
    <nav className="navbar">
      <div className="container flex align-center justify-between">
        
        <div className="flex align-center gap-10">
          <button 
            onClick={onCatalogOpen} 
            className="btn btn-text" 
            title="Открыть каталог"
            style={{ 
              padding: '8px', 
              color: '#ffffff', 
              display: 'flex', 
              alignItems: 'center', 
              cursor: 'pointer',
              transition: 'transform var(--transition-fast)'
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
          >
            <Menu size={24} />
          </button>

          <a href="#" className="navbar-brand" style={{ color: '#ffffff', display: 'flex', alignItems: 'center', gap: '8px' }} onClick={(e) => { e.preventDefault(); setView('home'); }}>
            💻 Sulpak<span style={{ color: '#fde047' }}>.</span>
          </a>
        </div>

        <div className="flex align-center gap-20">
          <a 
            href="#" 
            className="navbar-link"
            style={{ 
              fontWeight: 700, 
              textDecoration: 'none', 
              color: currentView === 'home' ? '#ffffff' : 'rgba(255, 255, 255, 0.75)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'color var(--transition-fast)'
            }}
            onClick={(e) => { e.preventDefault(); onCatalogOpen(); }}
            onMouseEnter={(e) => { if (currentView !== 'home') e.currentTarget.style.color = '#ffffff'; }}
            onMouseLeave={(e) => { if (currentView !== 'home') e.currentTarget.style.color = 'rgba(255, 255, 255, 0.75)'; }}
          >
            📱 Каталог
          </a>

          {user && (
            <>
              {user.role === 'buyer' && (
                <a 
                  href="#" 
                  className="navbar-link"
                  style={{ 
                    fontWeight: 700, 
                    textDecoration: 'none', 
                    color: currentView === 'buyer-orders' ? '#ffffff' : 'rgba(255, 255, 255, 0.75)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    transition: 'color var(--transition-fast)'
                  }}
                  onClick={(e) => { e.preventDefault(); setView('buyer-orders'); }}
                  onMouseEnter={(e) => { if (currentView !== 'buyer-orders') e.currentTarget.style.color = '#ffffff'; }}
                  onMouseLeave={(e) => { if (currentView !== 'buyer-orders') e.currentTarget.style.color = 'rgba(255, 255, 255, 0.75)'; }}
                >
                  📦 Мои Заказы
                </a>
              )}

              {user.role === 'seller' && (
                <a 
                  href="#" 
                  className="navbar-link"
                  style={{ 
                    fontWeight: 700, 
                    textDecoration: 'none', 
                    color: currentView === 'seller-dashboard' ? '#ffffff' : 'rgba(255, 255, 255, 0.75)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    transition: 'color var(--transition-fast)'
                  }}
                  onClick={(e) => { e.preventDefault(); setView('seller-dashboard'); }}
                  onMouseEnter={(e) => { if (currentView !== 'seller-dashboard') e.currentTarget.style.color = '#ffffff'; }}
                  onMouseLeave={(e) => { if (currentView !== 'seller-dashboard') e.currentTarget.style.color = 'rgba(255, 255, 255, 0.75)'; }}
                >
                  🏪 Панель Продавца
                </a>
              )}

              {user.role === 'admin' && (
                <a 
                  href="#" 
                  className="navbar-link"
                  style={{ 
                    fontWeight: 700, 
                    textDecoration: 'none', 
                    color: currentView === 'admin-dashboard' ? '#ffffff' : 'rgba(255, 255, 255, 0.75)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    transition: 'color var(--transition-fast)'
                  }}
                  onClick={(e) => { e.preventDefault(); setView('admin-dashboard'); }}
                  onMouseEnter={(e) => { if (currentView !== 'admin-dashboard') e.currentTarget.style.color = '#ffffff'; }}
                  onMouseLeave={(e) => { if (currentView !== 'admin-dashboard') e.currentTarget.style.color = 'rgba(255, 255, 255, 0.75)'; }}
                >
                  🛡️ Панель Админа
                </a>
              )}
            </>
          )}
        </div>

        <div className="flex align-center gap-10">
          
          <button 
            onClick={() => setView('settings')}
            className="btn btn-text"
            title="Настройки"
            style={{ 
              padding: '8px', 
              color: currentView === 'settings' ? '#ffffff' : 'rgba(255, 255, 255, 0.75)', 
              display: 'flex', 
              alignItems: 'center',
              cursor: 'pointer',
              transition: 'all var(--transition-fast)'
            }}
            onMouseEnter={(e) => e.currentTarget.style.color = '#ffffff'}
            onMouseLeave={(e) => { if (currentView !== 'settings') e.currentTarget.style.color = 'rgba(255, 255, 255, 0.75)'; }}
          >
            <Settings size={18} />
          </button>

          <button 
            onClick={handleResetFirebase} 
            className="btn btn-text" 
            title="Сбросить подключение к Firebase"
            style={{ padding: '8px', color: 'rgba(255, 255, 255, 0.75)', display: 'flex', alignItems: 'center' }}
          >
            <RefreshCw size={16} />
          </button>

          {(!user || user.role === 'buyer') && (
            <>
              <button 
                onClick={() => setView('wishlist')}
                className="btn"
                style={{
                  position: 'relative',
                  padding: '8px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: currentView === 'wishlist' ? 'rgba(255, 255, 255, 0.25)' : 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  color: '#ffffff',
                  cursor: 'pointer',
                  transition: 'all var(--transition-fast)'
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.25)'}
                onMouseLeave={(e) => { if (currentView !== 'wishlist') e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)'; }}
                title="Избранное"
              >
                <Heart size={18} fill={wishlistCount > 0 ? '#fca5a5' : 'none'} color={wishlistCount > 0 ? '#fca5a5' : '#ffffff'} />
                {wishlistCount > 0 && (
                  <span style={{
                    position: 'absolute',
                    top: '-4px',
                    right: '-4px',
                    backgroundColor: 'var(--accent-red)',
                    color: '#fff',
                    fontSize: '0.65rem',
                    fontWeight: 800,
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.3)'
                  }}>
                    {wishlistCount}
                  </span>
                )}
              </button>

              <button 
                className="btn" 
                onClick={onCartOpen}
              style={{
                position: 'relative',
                padding: '8px 16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'rgba(255, 255, 255, 0.15)',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                color: '#ffffff',
                cursor: 'pointer',
                transition: 'all var(--transition-fast)'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.25)'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.15)'}
            >
              <ShoppingCart size={18} />
              <span style={{ fontWeight: 700 }}>{cartCount}</span>
            </button>
            </>
          )}

          {user ? (
            <div className="flex align-center gap-10" style={{
              backgroundColor: 'rgba(255, 255, 255, 0.12)',
              padding: '6px 12px 6px 16px',
              borderRadius: '9999px',
              border: '1px solid rgba(255, 255, 255, 0.2)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {user.role === 'admin' ? (
                  <Shield size={16} style={{ color: '#fca5a5' }} />
                ) : user.role === 'seller' ? (
                  <Store size={16} style={{ color: '#a7f3d0' }} />
                ) : (
                  <User size={16} style={{ color: '#a7f3d0' }} />
                )}
                
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, lineHeight: 1.1, color: '#ffffff' }}>
                    {user.name}
                  </span>
                  <span style={{ fontSize: '0.7rem', color: 'rgba(255, 255, 255, 0.7)', textTransform: 'capitalize', fontWeight: 500 }}>
                    {user.role === 'admin' ? 'Администратор' : user.role === 'seller' ? 'Продавец' : 'Покупатель'}
                  </span>
                </div>
              </div>

              <button 
                onClick={onLogout}
                className="btn btn-text"
                style={{
                  padding: '6px',
                  borderRadius: '50%',
                  color: '#fca5a5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
                title="Выйти"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button 
              className="btn"
              onClick={() => setView('login')}
              style={{
                backgroundColor: '#ffffff',
                color: 'var(--primary)',
                border: '1px solid #ffffff',
                cursor: 'pointer',
                fontWeight: 700,
                transition: 'all var(--transition-fast)'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--primary-light)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#ffffff'; }}
            >
              <User size={16} /> Войти
            </button>
          )}
        </div>

      </div>
    </nav>
  );
}
