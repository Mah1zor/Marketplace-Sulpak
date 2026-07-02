import React, { useState } from 'react';
import { saveFirebaseConfig } from '../firebase';
import { Settings, ShieldCheck, Database, Key, Check } from 'lucide-react';

export default function FirebaseSetup() {
  const [apiKey, setApiKey] = useState('');
  const [authDomain, setAuthDomain] = useState('');
  const [projectId, setProjectId] = useState('');
  const [storageBucket, setStorageBucket] = useState('');
  const [messagingSenderId, setMessagingSenderId] = useState('');
  const [appId, setAppId] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!apiKey || !authDomain || !projectId || !appId) {
      setError('Пожалуйста, заполните обязательные поля (API Key, Auth Domain, Project ID, App ID)');
      return;
    }

    saveFirebaseConfig({
      apiKey,
      authDomain,
      projectId,
      storageBucket,
      messagingSenderId,
      appId
    });
  };

  const stepsInfo = [
    {
      title: "Создайте проект Firebase",
      desc: "Перейдите в консоль Firebase, создайте новый проект и назовите его Sulpak.",
      icon: <Database size={20} className="text-emerald-700" />
    },
    {
      title: "Включите Auth и Firestore",
      desc: "Включите Аутентификацию (вход по Почте/Паролю) и создайте базу данных Cloud Firestore в тестовом режиме.",
      icon: <ShieldCheck size={20} className="text-emerald-700" />
    },
    {
      title: "Зарегистрируйте Web App",
      desc: "Добавьте веб-приложение в проект Firebase и скопируйте полученные ключи конфигурации.",
      icon: <Key size={20} className="text-emerald-700" />
    }
  ];

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 20px',
      backgroundColor: '#f4f7f5',
      backgroundImage: 'radial-gradient(circle at 10% 20%, rgba(46, 125, 50, 0.03) 0%, transparent 90%)'
    }}>
      <div className="animate-fade" style={{
        maxWidth: '900px',
        width: '100%',
        backgroundColor: '#ffffff',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-lg)',
        border: '1px solid var(--primary-border)',
        display: 'grid',
        gridTemplateColumns: '1.2fr 1.8fr',
        overflow: 'hidden'
      }}>
        <div style={{
          backgroundColor: 'var(--primary-light)',
          padding: '40px',
          borderRight: '1px solid var(--primary-border)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)', marginBottom: '30px' }}>
              <Settings className="animate-spin-slow" size={28} />
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800, margin: 0 }}>Настройка Sulpak</h2>
            </div>
            
            <p style={{ color: 'var(--text-main)', fontSize: '0.95rem', marginBottom: '30px', opacity: 0.9 }}>
              Для подключения магазина к <strong>реальной</strong> базе данных, пожалуйста, выполните эти простые шаги в панели управления Firebase:
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {stepsInfo.map((s, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '15px' }}>
                  <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    backgroundColor: '#ffffff',
                    border: '1px solid var(--primary-border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    {s.icon}
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: 600, margin: '0 0 4px 0', color: 'var(--primary)' }}>
                      Шаг {idx + 1}: {s.title}
                    </h4>
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.4 }}>
                      {s.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ marginTop: '40px', paddingTop: '20px', borderTop: '1px solid var(--primary-border)' }}>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>
              После сохранения конфигурация запишется в локальное хранилище браузера (localStorage) для мгновенной работы.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '40px' }}>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '10px' }}>Конфигурация Firebase</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '25px' }}>
            Скопируйте объект `firebaseConfig` из вашей консоли:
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

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div className="form-group" style={{ gridColumn: 'span 2' }}>
              <label className="form-label">API Key <span style={{ color: 'var(--accent-red)' }}>*</span></label>
              <input
                type="text"
                className="form-input"
                placeholder="AIzaSy..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Auth Domain <span style={{ color: 'var(--accent-red)' }}>*</span></label>
              <input
                type="text"
                className="form-input"
                placeholder="sulpak-app.firebaseapp.com"
                value={authDomain}
                onChange={(e) => setAuthDomain(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Project ID <span style={{ color: 'var(--accent-red)' }}>*</span></label>
              <input
                type="text"
                className="form-input"
                placeholder="sulpak-app"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Storage Bucket</label>
              <input
                type="text"
                className="form-input"
                placeholder="sulpak-app.appspot.com"
                value={storageBucket}
                onChange={(e) => setStorageBucket(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Messaging Sender ID</label>
              <input
                type="text"
                className="form-input"
                placeholder="1234567890"
                value={messagingSenderId}
                onChange={(e) => setMessagingSenderId(e.target.value)}
              />
            </div>

            <div className="form-group" style={{ gridColumn: 'span 2' }}>
              <label className="form-label">App ID <span style={{ color: 'var(--accent-red)' }}>*</span></label>
              <input
                type="text"
                className="form-input"
                placeholder="1:1234567890:web:abcdef123456"
                value={appId}
                onChange={(e) => setAppId(e.target.value)}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary w-full" style={{ marginTop: '15px', height: '48px' }}>
            <Check size={18} /> Сохранить и подключиться
          </button>
        </form>
      </div>
    </div>
  );
}
