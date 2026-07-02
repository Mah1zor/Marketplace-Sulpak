import React from 'react';
import { X, Smartphone, Laptop, Headphones, Home, Shield, Grid, Settings } from 'lucide-react';

export default function CatalogDrawer({ isOpen, onClose, selectedCategory, setSelectedCategory, setView }) {
  if (!isOpen) return null;

  const categories = [
    { id: 'All', name: 'Все категории', icon: Grid },
    { id: 'Smartphones', name: 'Смартфоны', icon: Smartphone },
    { id: 'Laptops', name: 'Ноутбуки', icon: Laptop },
    { id: 'Audio', name: 'Аудиотехника', icon: Headphones },
    { id: 'Home Appliances', name: 'Бытовая техника', icon: Home },
    { id: 'Accessories', name: 'Аксессуары', icon: Shield }
  ];

  const handleCategorySelect = (categoryId) => {
    setSelectedCategory(categoryId);
    setView('home');
    onClose();
  };

  const handleSettingsSelect = () => {
    setView('settings');
    onClose();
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
      justifyContent: 'flex-start',
      transition: 'opacity var(--transition-normal)'
    }} onClick={onClose}>
      
      <div style={{
        width: '100%',
        maxWidth: '320px',
        backgroundColor: 'var(--card-bg)',
        color: 'var(--text-main)',
        height: '100%',
        boxShadow: 'var(--shadow-xl)',
        display: 'flex',
        flexDirection: 'column',
        animation: 'slideInLeft var(--transition-normal)',
        borderRight: '1px solid var(--border-color)'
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
            <span style={{ fontSize: '1.25rem' }}>💻</span>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>Каталог</h3>
          </div>
          <button className="btn btn-text" onClick={onClose} style={{ padding: '4px', cursor: 'pointer' }}>
            <X size={24} />
          </button>
        </div>

        {/* Categories List */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px'
        }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {categories.map((cat) => {
              const IconComponent = cat.icon;
              const isActive = selectedCategory === cat.id;

              return (
                <button
                  key={cat.id}
                  onClick={() => handleCategorySelect(cat.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid transparent',
                    backgroundColor: isActive ? 'var(--primary-light)' : 'transparent',
                    color: isActive ? 'var(--primary)' : 'var(--text-main)',
                    fontWeight: isActive ? 700 : 500,
                    fontSize: '0.95rem',
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'all var(--transition-fast)'
                  }}
                  className="sidebar-category-btn"
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = 'var(--bg-color)';
                      e.currentTarget.style.transform = 'translateX(4px)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = 'transparent';
                      e.currentTarget.style.transform = 'translateX(0)';
                    }
                  }}
                >
                  <IconComponent size={18} style={{ color: isActive ? 'var(--primary)' : 'var(--text-muted)' }} />
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer Settings Area */}
        <div style={{
          padding: '20px',
          borderTop: '1px solid var(--border-color)',
          backgroundColor: 'var(--bg-color)'
        }}>
          <button
            onClick={handleSettingsSelect}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              width: '100%',
              padding: '12px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--card-bg)',
              color: 'var(--text-main)',
              fontWeight: 600,
              fontSize: '0.9rem',
              cursor: 'pointer',
              boxShadow: 'var(--shadow-sm)',
              transition: 'all var(--transition-fast)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'var(--primary-light)';
              e.currentTarget.style.color = 'var(--primary)';
              e.currentTarget.style.borderColor = 'var(--primary-border)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'var(--card-bg)';
              e.currentTarget.style.color = 'var(--text-main)';
              e.currentTarget.style.borderColor = 'var(--border-color)';
            }}
          >
            <Settings size={18} />
            <span>Настройки</span>
          </button>
        </div>

      </div>
    </div>
  );
}
