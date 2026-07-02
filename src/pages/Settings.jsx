import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { Settings as SettingsIcon, Sun, Moon, DollarSign, Bell, User, MapPin, Save, Check } from 'lucide-react';

export default function Settings({ user, setUser, theme, setTheme, currency, setCurrency }) {
  // Profile settings state
  const [profileName, setProfileName] = useState('');
  const [profileAddress, setProfileAddress] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);

  // Notification settings state
  const [orderNotifs, setOrderNotifs] = useState(true);
  const [promoNotifs, setPromoNotifs] = useState(false);
  const [notifSuccess, setNotifSuccess] = useState(false);

  // Initialize from props/user
  useEffect(() => {
    if (user) {
      setProfileName(user.name || '');
      setProfileAddress(user.address || '');
    }
  }, [user]);

  // Initialize notifications from localStorage
  useEffect(() => {
    const localOrder = localStorage.getItem('sulpak_notif_orders');
    const localPromo = localStorage.getItem('sulpak_notif_promos');
    if (localOrder !== null) setOrderNotifs(localOrder === 'true');
    if (localPromo !== null) setPromoNotifs(localPromo === 'true');
  }, []);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!user) return;
    setProfileLoading(true);
    setProfileSuccess(false);

    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        name: profileName,
        address: profileAddress
      });

      // Update global user state in App.jsx
      setUser(prev => ({
        ...prev,
        name: profileName,
        address: profileAddress
      }));

      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err) {
      console.error("Error updating profile:", err);
      alert("Не удалось обновить профиль: " + err.message);
    } finally {
      setProfileLoading(false);
    }
  };

  const handleNotificationsSave = () => {
    localStorage.setItem('sulpak_notif_orders', String(orderNotifs));
    localStorage.setItem('sulpak_notif_promos', String(promoNotifs));
    setNotifSuccess(true);
    setTimeout(() => setNotifSuccess(false), 3000);
  };

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
  };

  return (
    <div className="container animate-fade" style={{ padding: '40px 20px', minHeight: 'calc(100vh - 75px)' }}>
      
      {/* Title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '30px' }}>
        <div style={{
          padding: '10px',
          borderRadius: 'var(--radius-md)',
          backgroundColor: 'var(--primary-light)',
          color: 'var(--primary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <SettingsIcon size={24} />
        </div>
        <div>
          <h2 style={{ fontSize: '1.8rem', fontWeight: 800, margin: 0 }}>Настройки</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>
            Персонализация интерфейса, выбор валюты и управление профилем.
          </p>
        </div>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '30px',
        alignItems: 'start'
      }}>
        
        {/* LEFT COLUMN: Appearance & System Settings */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
          
          {/* Appearance Card */}
          <div className="card" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Sun size={20} style={{ color: 'var(--primary)' }} /> Внешний вид
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              
              {/* Theme Selector */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong style={{ display: 'block', fontSize: '0.95rem' }}>Тема оформления</strong>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Переключение между светлым и темным режимами</span>
                </div>
                
                <button
                  onClick={toggleTheme}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 16px',
                    borderRadius: '9999px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-color)',
                    color: 'var(--text-main)',
                    fontWeight: 600,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    transition: 'all var(--transition-fast)'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--primary)'}
                  onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border-color)'}
                >
                  {theme === 'light' ? (
                    <>
                      <Moon size={16} />
                      <span>Темная тема</span>
                    </>
                  ) : (
                    <>
                      <Sun size={16} style={{ color: '#eab308' }} />
                      <span>Светлая тема</span>
                    </>
                  )}
                </button>
              </div>

              {/* Currency Selector */}
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center',
                borderTop: '1px solid var(--border-color)',
                paddingTop: '20px'
              }}>
                <div>
                  <strong style={{ display: 'block', fontSize: '0.95rem' }}>Валюта цен</strong>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Автоматический пересчет цен по курсу</span>
                </div>

                <div style={{
                  display: 'flex',
                  backgroundColor: 'var(--bg-color)',
                  padding: '4px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-color)'
                }}>
                  {['KZT', 'USD', 'RUB'].map((curr) => {
                    const isActive = currency === curr;
                    const symbols = { KZT: '₸', USD: '$', RUB: '₽' };
                    return (
                      <button
                        key={curr}
                        onClick={() => setCurrency(curr)}
                        style={{
                          border: 'none',
                          background: isActive ? 'var(--primary)' : 'transparent',
                          color: isActive ? '#ffffff' : 'var(--text-main)',
                          padding: '6px 12px',
                          borderRadius: '4px',
                          fontWeight: isActive ? 700 : 500,
                          fontSize: '0.85rem',
                          cursor: 'pointer',
                          transition: 'all var(--transition-fast)'
                        }}
                      >
                        {curr} ({symbols[curr]})
                      </button>
                    );
                  })}
                </div>
              </div>

            </div>
          </div>

          {/* Notifications Card */}
          <div className="card" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Bell size={20} style={{ color: 'var(--primary)' }} /> Уведомления
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              
              {/* Order Updates */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ flex: 1, paddingRight: '15px' }}>
                  <strong style={{ display: 'block', fontSize: '0.95rem' }}>Статус заказов</strong>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Получать пуш-уведомления об изменении статуса доставки</span>
                </div>
                
                <input 
                  type="checkbox"
                  checked={orderNotifs}
                  onChange={(e) => setOrderNotifs(e.target.checked)}
                  style={{
                    width: '38px',
                    height: '20px',
                    cursor: 'pointer'
                  }}
                />
              </div>

              {/* Promo updates */}
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center',
                borderTop: '1px solid var(--border-color)',
                paddingTop: '20px'
              }}>
                <div style={{ flex: 1, paddingRight: '15px' }}>
                  <strong style={{ display: 'block', fontSize: '0.95rem' }}>Акции и рекомендации</strong>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Информировать о выгодных скидках и персональных подборках</span>
                </div>
                
                <input 
                  type="checkbox"
                  checked={promoNotifs}
                  onChange={(e) => setPromoNotifs(e.target.checked)}
                  style={{
                    width: '38px',
                    height: '20px',
                    cursor: 'pointer'
                  }}
                />
              </div>

              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderTop: '1px solid var(--border-color)',
                paddingTop: '20px'
              }}>
                {notifSuccess ? (
                  <span style={{ color: 'var(--primary)', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <Check size={16} /> Сохранено в памяти устройства
                  </span>
                ) : <span />}

                <button 
                  onClick={handleNotificationsSave}
                  className="btn btn-primary"
                  style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                >
                  Применить
                </button>
              </div>

            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: Profile details (if logged in) */}
        <div>
          {user ? (
            <div className="card" style={{ padding: '24px' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <User size={20} style={{ color: 'var(--primary)' }} /> Личный профиль
              </h3>
              
              <form onSubmit={handleProfileSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontWeight: 600 }}>Имя пользователя</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    placeholder="Введите ваше имя"
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontWeight: 600 }}>Электронная почта</label>
                  <input
                    type="email"
                    disabled
                    className="form-input"
                    value={user.email || ''}
                    style={{ opacity: 0.6, cursor: 'not-allowed', backgroundColor: 'var(--border-color)' }}
                  />
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginTop: '4px' }}>
                    Почту нельзя изменить, она привязана к аккаунту Firebase.
                  </span>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontWeight: 600 }}>Адрес доставки по умолчанию</label>
                  <div style={{ position: 'relative' }}>
                    <MapPin size={18} style={{ position: 'absolute', left: '16px', top: '15px', color: 'var(--text-muted)' }} />
                    <textarea
                      className="form-input"
                      rows={3}
                      value={profileAddress}
                      onChange={(e) => setProfileAddress(e.target.value)}
                      placeholder="Укажите город, улицу, дом, квартиру..."
                      style={{ paddingLeft: '46px', resize: 'vertical', minHeight: '80px', fontFamily: 'inherit' }}
                    />
                  </div>
                </div>

                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderTop: '1px solid var(--border-color)',
                  paddingTop: '20px',
                  marginTop: '10px'
                }}>
                  {profileSuccess ? (
                    <span style={{ color: 'var(--primary)', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <Check size={16} /> Профиль успешно обновлен!
                    </span>
                  ) : <span />}

                  <button
                    type="submit"
                    disabled={profileLoading}
                    className="btn btn-primary"
                    style={{
                      padding: '10px 20px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <Save size={16} />
                    <span>{profileLoading ? 'Сохранение...' : 'Сохранить'}</span>
                  </button>
                </div>

              </form>
            </div>
          ) : (
            <div className="card" style={{
              padding: '40px 20px',
              textAlign: 'center',
              backgroundColor: 'var(--card-bg)',
              color: 'var(--text-muted)'
            }}>
              <span style={{ fontSize: '3rem' }}>🔒</span>
              <h3 style={{ margin: '15px 0 8px 0', fontSize: '1.2rem', fontWeight: 700 }}>Профиль не авторизован</h3>
              <p style={{ fontSize: '0.9rem', marginBottom: '20px' }}>Войдите в учетную запись Sulpak, чтобы управлять личной информацией и адресами доставки.</p>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
