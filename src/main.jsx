import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '40px', fontFamily: 'sans-serif', color: '#d32f2f', backgroundColor: '#fff5f5', minHeight: '100vh' }}>
          <h1 style={{ fontSize: '1.8rem', marginBottom: '20px', fontWeight: 800 }}>Что-то пошло не так 😢</h1>
          <p style={{ fontWeight: 'bold', fontSize: '1.1rem', marginBottom: '10px' }}>
            {this.state.error && this.state.error.toString()}
          </p>
          <pre style={{ 
            backgroundColor: '#f1f1f1', 
            padding: '20px', 
            borderRadius: '8px', 
            overflowX: 'auto', 
            marginTop: '20px',
            fontSize: '0.9rem',
            lineHeight: 1.4,
            border: '1px solid #e5e7eb'
          }}>
            {this.state.error && this.state.error.stack}
          </pre>
          <button 
            onClick={() => {
              localStorage.removeItem("sulpak_firebase_config");
              window.location.reload();
            }} 
            style={{ 
              marginTop: '20px', 
              padding: '12px 24px', 
              fontSize: '0.95rem', 
              fontWeight: 600,
              cursor: 'pointer', 
              backgroundColor: '#d32f2f', 
              color: '#fff', 
              border: 'none', 
              borderRadius: '6px',
              marginRight: '15px'
            }}
          >
            Сбросить Firebase Config и перезагрузить
          </button>
          <button 
            onClick={() => window.location.reload()} 
            style={{ 
              marginTop: '20px', 
              padding: '12px 24px', 
              fontSize: '0.95rem', 
              fontWeight: 600,
              cursor: 'pointer', 
              backgroundColor: '#374151', 
              color: '#fff', 
              border: 'none', 
              borderRadius: '6px'
            }}
          >
            Перезагрузить страницу
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
