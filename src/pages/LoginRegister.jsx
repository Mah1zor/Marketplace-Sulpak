import React, { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { 
  Lock, Mail, User, ShieldAlert, Sparkles, Store, ShoppingCart, 
  Eye, EyeOff, LogIn
} from 'lucide-react';

export default function LoginRegister({ onAuthSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('buyer'); // 'buyer' or 'seller'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Password visibility
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Google authentication states
  const [googleUser, setGoogleUser] = useState(null);
  const [showRoleSelection, setShowRoleSelection] = useState(false);

  useEffect(() => {
    const checkExistingSession = async () => {
      if (auth && auth.currentUser) {
        setLoading(true);
        try {
          const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
          if (!userDoc.exists()) {
            setGoogleUser(auth.currentUser);
            setShowRoleSelection(true);
          } else {
            onAuthSuccess(userDoc.data());
          }
        } catch (err) {
          console.error("Error checking existing session:", err);
        } finally {
          setLoading(false);
        }
      }
    };
    checkExistingSession();
  }, []);

  const handleAuth = async (e) => {
    e.preventDefault();
    setError('');

    if (!isLogin) {
      if (password.length < 6) {
        setError('Пароль должен быть не менее 6 символов.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Пароли не совпадают.');
        return;
      }
    }

    setLoading(true);

    try {
      if (isLogin) {
        const userCred = await signInWithEmailAndPassword(auth, email, password);
        const userDoc = await getDoc(doc(db, 'users', userCred.user.uid));
        
        if (userDoc.exists()) {
          onAuthSuccess(userDoc.data());
        } else {
          const defaultProfile = {
            uid: userCred.user.uid,
            email: userCred.user.email,
            name: userCred.user.email.split('@')[0],
            role: 'buyer',
            approved: true,
            createdAt: new Date().toISOString()
          };
          await setDoc(doc(db, 'users', userCred.user.uid), defaultProfile);
          onAuthSuccess(defaultProfile);
        }
      } else {
        const userCred = await createUserWithEmailAndPassword(auth, email, password);
        const userProfile = {
          uid: userCred.user.uid,
          email: email,
          name: name || email.split('@')[0],
          role: role,
          approved: role === 'seller' ? false : true,
          createdAt: new Date().toISOString()
        };
        
        await setDoc(doc(db, 'users', userCred.user.uid), userProfile);
        onAuthSuccess(userProfile);
      }
    } catch (err) {
      console.error(err);
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError('Неверная почта или пароль.');
      } else if (err.code === 'auth/email-already-in-use') {
        setError('Эта почта уже зарегистрирована.');
      } else if (err.code === 'auth/weak-password') {
        setError('Пароль должен быть не менее 6 символов.');
      } else {
        setError('Произошла ошибка при авторизации: ' + err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setError('');
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(auth, provider);
      const userCred = result.user;
      
      const userDoc = await getDoc(doc(db, 'users', userCred.uid));
      if (userDoc.exists()) {
        onAuthSuccess(userDoc.data());
      } else {
        // If registration was clicked, or role is already chosen on page, we can preset it.
        // But asking via overlay is safer to make sure the user configures it.
        setGoogleUser(userCred);
        setShowRoleSelection(true);
      }
    } catch (err) {
      console.error(err);
      if (err.code === 'auth/popup-closed-by-user') {
        setError('Окно входа Google было закрыто.');
      } else if (err.code === 'auth/popup-blocked') {
        setError('Всплывающее окно было заблокировано. Пожалуйста, разрешите всплывающие окна.');
      } else {
        setError('Ошибка при входе через Google: ' + err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSelectGoogleRole = async (selectedRole) => {
    if (!googleUser) return;
    setError('');
    setLoading(true);
    try {
      const userProfile = {
        uid: googleUser.uid,
        email: googleUser.email,
        name: googleUser.displayName || googleUser.email.split('@')[0],
        role: selectedRole,
        approved: selectedRole === 'seller' ? false : true,
        createdAt: new Date().toISOString()
      };
      
      await setDoc(doc(db, 'users', googleUser.uid), userProfile);
      setShowRoleSelection(false);
      setGoogleUser(null);
      onAuthSuccess(userProfile);
    } catch (err) {
      console.error(err);
      setError('Не удалось сохранить профиль: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (targetRole) => {
    setError('');
    setLoading(true);
    
    let targetEmail = '';
    let targetPassword = 'password123';
    let targetName = '';

    if (targetRole === 'admin') {
      targetEmail = 'admin@sulpak.kz';
      targetName = 'Главный Админ';
    } else if (targetRole === 'seller') {
      targetEmail = 'seller@sulpak.kz';
      targetName = 'ТехноМир Продавец';
    } else {
      targetEmail = 'buyer@sulpak.kz';
      targetName = 'Иван Покупатель';
    }

    try {
      let userCred;
      try {
        userCred = await signInWithEmailAndPassword(auth, targetEmail, targetPassword);
      } catch (loginErr) {
        if (loginErr.code === 'auth/user-not-found' || loginErr.code === 'auth/wrong-password' || loginErr.code === 'auth/invalid-credential') {
          userCred = await createUserWithEmailAndPassword(auth, targetEmail, targetPassword);
        } else {
          throw loginErr;
        }
      }

      const userDocRef = doc(db, 'users', userCred.user.uid);
      const userDoc = await getDoc(userDocRef);
      
      let profile;
      if (userDoc.exists()) {
        profile = userDoc.data();
        if (profile.role !== targetRole) {
          profile.role = targetRole;
          await setDoc(userDocRef, profile, { merge: true });
        }
      } else {
        profile = {
          uid: userCred.user.uid,
          email: targetEmail,
          name: targetName,
          role: targetRole,
          approved: targetRole === 'seller' ? false : true,
          createdAt: new Date().toISOString()
        };
        await setDoc(userDocRef, profile);
      }

      onAuthSuccess(profile);
    } catch (err) {
      console.error(err);
      setError('Не удалось выполнить быстрый вход: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: 'calc(100vh - 75px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 20px',
      backgroundColor: '#f7f9f6',
      backgroundImage: 'radial-gradient(circle at 90% 10%, rgba(211, 47, 47, 0.02) 0%, transparent 50%)'
    }}>
      <div style={{
        maxWidth: '960px',
        width: '100%',
        backgroundColor: '#ffffff',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-lg)',
        border: '1px solid var(--primary-border)',
        display: 'grid',
        gridTemplateColumns: '1.7fr 1.3fr',
        overflow: 'hidden'
      }}>
        
        <div style={{ padding: '45px 50px' }}>
          <div style={{
            display: 'flex',
            backgroundColor: 'var(--bg-color)',
            padding: '4px',
            borderRadius: 'var(--radius-md)',
            marginBottom: '30px'
          }}>
            <button
              onClick={() => setIsLogin(true)}
              style={{
                flex: 1,
                padding: '10px 0',
                border: 'none',
                background: isLogin ? '#ffffff' : 'none',
                borderRadius: 'calc(var(--radius-md) - 2px)',
                fontWeight: 600,
                fontSize: '0.9rem',
                color: isLogin ? 'var(--primary)' : 'var(--text-muted)',
                cursor: 'pointer',
                boxShadow: isLogin ? 'var(--shadow-sm)' : 'none',
                transition: 'all var(--transition-fast)'
              }}
            >
              Вход
            </button>
            <button
              onClick={() => setIsLogin(false)}
              style={{
                flex: 1,
                padding: '10px 0',
                border: 'none',
                background: !isLogin ? '#ffffff' : 'none',
                borderRadius: 'calc(var(--radius-md) - 2px)',
                fontWeight: 600,
                fontSize: '0.9rem',
                color: !isLogin ? 'var(--primary)' : 'var(--text-muted)',
                cursor: 'pointer',
                boxShadow: !isLogin ? 'var(--shadow-sm)' : 'none',
                transition: 'all var(--transition-fast)'
              }}
            >
              Регистрация
            </button>
          </div>

          <h2 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '8px' }}>
            {isLogin ? 'Добро пожаловать в Sulpak' : 'Создайте аккаунт'}
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '30px' }}>
            {isLogin ? 'Введите ваши данные для входа в магазин' : 'Выберите роль и заполните поля для регистрации'}
          </p>

          {error && (
            <div style={{
              backgroundColor: 'var(--accent-red-light)',
              color: 'var(--accent-red)',
              padding: '12px 16px',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.85rem',
              fontWeight: 500,
              marginBottom: '20px',
              border: '1px solid rgba(211, 47, 47, 0.2)'
            }}>
              {error}
            </div>
          )}

          <form onSubmit={handleAuth}>
            {!isLogin && (
              <div className="form-group">
                <label className="form-label">Ваше Имя</label>
                <div style={{ position: 'relative' }}>
                  <User size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Алексей Иванов"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    style={{ paddingLeft: '46px' }}
                    required
                  />
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Электронная Почта</label>
              <div style={{ position: 'relative' }}>
                <Mail size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="email"
                  className="form-input"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{ paddingLeft: '46px' }}
                  required
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '20px' }}>
              <label className="form-label">Пароль</label>
              <div style={{ position: 'relative' }}>
                <Lock size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type={showPassword ? "text" : "password"}
                  className="form-input"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ paddingLeft: '46px', paddingRight: '46px' }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '16px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-muted)',
                    display: 'flex',
                    alignItems: 'center',
                    padding: 0
                  }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {!isLogin && password && password.length < 6 && (
                <p style={{ fontSize: '0.75rem', color: 'var(--accent-red)', marginTop: '4px', fontWeight: 500 }}>
                  Пароль должен быть не менее 6 символов.
                </p>
              )}
            </div>

            {!isLogin && (
              <div className="form-group" style={{ marginBottom: '20px' }}>
                <label className="form-label">Подтвердите Пароль</label>
                <div style={{ position: 'relative' }}>
                  <Lock size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    className="form-input"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    style={{ paddingLeft: '46px', paddingRight: '46px' }}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={{
                      position: 'absolute',
                      right: '16px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      padding: 0
                    }}
                  >
                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {confirmPassword && password !== confirmPassword && (
                  <p style={{ fontSize: '0.75rem', color: 'var(--accent-red)', marginTop: '4px', fontWeight: 500 }}>
                    Пароли не совпадают.
                  </p>
                )}
              </div>
            )}

            {!isLogin && (
              <div className="form-group" style={{ marginBottom: '30px' }}>
                <label className="form-label">Кто вы?</label>
                <select 
                  className="form-select" 
                  value={role} 
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="buyer">🛍️ Я покупатель (Ищу товары)</option>
                  <option value="seller">🏪 Я продавец (Хочу размещать товары)</option>
                </select>
                {role === 'seller' && (
                  <p style={{ fontSize: '0.75rem', color: 'var(--accent-red)', marginTop: '6px', fontWeight: 500 }}>
                    * Внимание: аккаунты продавцов требуют подтверждения администратором после регистрации.
                  </p>
                )}
              </div>
            )}

            <button type="submit" className="btn btn-primary w-full" style={{ height: '48px' }} disabled={loading}>
              {loading ? (
                <div className="spinner" style={{ width: '20px', height: '20px', borderWidth: '2px' }}></div>
              ) : isLogin ? (
                'Войти'
              ) : (
                'Зарегистрироваться'
              )}
            </button>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              margin: '20px 0',
              color: 'var(--text-muted)',
              fontSize: '0.85rem'
            }}>
              <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color)' }}></div>
              <span style={{ padding: '0 10px' }}>или</span>
              <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color)' }}></div>
            </div>

            <button
              type="button"
              className="btn btn-secondary w-full"
              onClick={handleGoogleAuth}
              disabled={loading}
              style={{
                height: '48px',
                backgroundColor: '#ffffff',
                border: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                fontWeight: 600,
                color: 'var(--text-main)',
                transition: 'all var(--transition-fast)'
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0 }}>
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
              </svg>
              Войти через Google
            </button>
          </form>
        </div>

        <div style={{
          backgroundColor: 'var(--primary-light)',
          padding: '45px 35px',
          borderLeft: '1px solid var(--primary-border)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '25px' }}>
            <div style={{
              display: 'inline-flex',
              padding: '8px',
              borderRadius: '50%',
              backgroundColor: '#ffffff',
              color: 'var(--primary)',
              marginBottom: '12px',
              border: '1px solid var(--primary-border)'
            }}>
              <Sparkles size={20} />
            </div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0 0 6px 0', color: 'var(--primary)' }}>Быстрый Старт для Тестов</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.4 }}>
              Используйте предварительно настроенные тестовые аккаунты для моментальной проверки ролей:
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <button 
              className="btn btn-secondary w-full" 
              onClick={() => handleQuickLogin('buyer')}
              disabled={loading}
              style={{ justifyContent: 'flex-start', padding: '12px 16px', backgroundColor: '#ffffff' }}
            >
              <ShoppingCart size={18} style={{ color: 'var(--primary)' }} />
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>Тестовый Покупатель</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Оформить заказ, смотреть каталог</div>
              </div>
            </button>

            <button 
              className="btn btn-secondary w-full" 
              onClick={() => handleQuickLogin('seller')}
              disabled={loading}
              style={{ justifyContent: 'flex-start', padding: '12px 16px', backgroundColor: '#ffffff' }}
            >
              <Store size={18} style={{ color: 'var(--primary)' }} />
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>Тестовый Продавец</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Добавление товаров, личный кабинет</div>
              </div>
            </button>

            <button 
              className="btn btn-secondary w-full" 
              onClick={() => handleQuickLogin('admin')}
              disabled={loading}
              style={{ justifyContent: 'flex-start', padding: '12px 16px', backgroundColor: '#ffffff' }}
            >
              <ShieldAlert size={18} style={{ color: 'var(--accent-red)' }} />
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>Администратор системы</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Одобрение продавцов, общая статистика</div>
              </div>
            </button>
          </div>
        </div>

      </div>

      {showRoleSelection && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '20px',
          animation: 'fadeIn var(--transition-normal)'
        }}>
          <div style={{
            maxWidth: '500px',
            width: '100%',
            backgroundColor: '#ffffff',
            borderRadius: 'var(--radius-lg)',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            border: '1px solid var(--primary-border)',
            padding: '40px',
            textAlign: 'center',
            animation: 'fadeIn var(--transition-normal)'
          }}>
            <div style={{
              display: 'inline-flex',
              padding: '12px',
              borderRadius: '50%',
              backgroundColor: 'var(--primary-light)',
              color: 'var(--primary)',
              marginBottom: '20px'
            }}>
              <Sparkles size={32} />
            </div>
            
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '8px' }}>
              Выберите вашу роль
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '30px', lineHeight: 1.5 }}>
              Для завершения регистрации через Google выберите тип аккаунта. Это определит ваши возможности в магазине Sulpak.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '25px' }}>
              <button
                type="button"
                onClick={() => handleSelectGoogleRole('buyer')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  padding: '20px',
                  borderRadius: 'var(--radius-md)',
                  border: '2px solid var(--primary-border)',
                  backgroundColor: '#ffffff',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all var(--transition-fast)',
                  outline: 'none'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--primary)';
                  e.currentTarget.style.backgroundColor = 'var(--primary-light)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--primary-border)';
                  e.currentTarget.style.backgroundColor = '#ffffff';
                }}
              >
                <div style={{
                  padding: '10px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--primary-light)',
                  color: 'var(--primary)'
                }}>
                  <ShoppingCart size={24} />
                </div>
                <div>
                  <h4 style={{ margin: '0 0 4px 0', fontSize: '1rem', fontWeight: 700 }}>🛍️ Я покупатель</h4>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Искать товары, оформлять заказы, отслеживать покупки
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectGoogleRole('seller')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  padding: '20px',
                  borderRadius: 'var(--radius-md)',
                  border: '2px solid var(--primary-border)',
                  backgroundColor: '#ffffff',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all var(--transition-fast)',
                  outline: 'none'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--primary)';
                  e.currentTarget.style.backgroundColor = 'var(--primary-light)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--primary-border)';
                  e.currentTarget.style.backgroundColor = '#ffffff';
                }}
              >
                <div style={{
                  padding: '10px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--primary-light)',
                  color: 'var(--primary)'
                }}>
                  <Store size={24} />
                </div>
                <div>
                  <h4 style={{ margin: '0 0 4px 0', fontSize: '1rem', fontWeight: 700 }}>🏪 Я продавец</h4>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Добавлять свои товары, управлять продажами, анализировать доход
                  </p>
                </div>
              </button>
            </div>

            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
              * Роль продавца требует последующей активации администратором.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
