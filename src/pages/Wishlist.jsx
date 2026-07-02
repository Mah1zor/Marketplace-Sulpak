import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, query } from 'firebase/firestore';
import { Heart, ShoppingCart, Check, Star, MessageSquare, ArrowLeft, ShoppingBag } from 'lucide-react';
import ReviewsModal from '../components/ReviewsModal';

export default function Wishlist({ user, addToCart, cart, formatPrice, wishlist, toggleWishlist, setView }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReviewsProduct, setSelectedReviewsProduct] = useState(null);
  const [isReviewsModalOpen, setIsReviewsModalOpen] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'products'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const prods = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setProducts(prods);
      setLoading(false);
    }, (err) => {
      console.error("Error loading products in wishlist page:", err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const likedProducts = products.filter(p => wishlist.includes(p.id));

  const isItemInCart = (id) => cart.some(item => item.id === id);

  return (
    <div className="container animate-fade" style={{ padding: '40px 20px', minHeight: 'calc(100vh - 75px)' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '30px' }}>
        <button 
          onClick={() => setView('home')}
          className="btn btn-secondary"
          style={{
            padding: '10px',
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer'
          }}
          title="Назад в каталог"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h2 style={{ fontSize: '1.8rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
            Избранное <Heart size={22} fill="var(--accent-red)" color="var(--accent-red)" />
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>
            {likedProducts.length > 0
              ? `${likedProducts.length} ${likedProducts.length === 1 ? 'товар' : likedProducts.length < 5 ? 'товара' : 'товаров'} в списке желаемого`
              : 'Список сохранённых товаров, которые вам понравились.'}
          </p>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '300px' }}>
          <div className="spinner"></div>
        </div>
      ) : likedProducts.length === 0 ? (
        /* Empty State */
        <div style={{
          textAlign: 'center',
          padding: '60px 20px',
          backgroundColor: 'var(--card-bg)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-md)',
          maxWidth: '500px',
          margin: '40px auto',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center'
        }}>
          <div style={{
            width: '80px',
            height: '80px',
            borderRadius: '50%',
            backgroundColor: 'var(--accent-red-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '20px'
          }}>
            <Heart size={36} color="var(--accent-red)" />
          </div>
          <h3 style={{ margin: '0 0 10px 0', fontSize: '1.4rem', fontWeight: 800 }}>Список избранного пуст</h3>
          <p style={{ fontSize: '0.95rem', color: 'var(--text-muted)', marginBottom: '25px', lineHeight: 1.5 }}>
            Добавляйте понравившиеся товары, нажав на сердечко в каталоге, чтобы быстро находить их здесь.
          </p>
          <button className="btn btn-primary" onClick={() => setView('home')} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShoppingBag size={18} /> Перейти в каталог
          </button>
        </div>
      ) : (
        <div className="product-grid">
          {likedProducts.map((p) => {
            const inCart = isItemInCart(p.id);
            return (
              <div key={p.id} className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' }}>
                
                {/* Heart Remove Button */}
                <button 
                  onClick={() => toggleWishlist(p.id)}
                  style={{
                    position: 'absolute',
                    top: '12px',
                    right: '12px',
                    background: 'rgba(255, 255, 255, 0.92)',
                    border: 'none',
                    borderRadius: '50%',
                    width: '36px',
                    height: '36px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    zIndex: 3,
                    transition: 'all var(--transition-fast)',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.12)'
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.15)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
                  title="Удалить из избранного"
                >
                  <Heart size={18} fill="var(--accent-red)" color="var(--accent-red)" />
                </button>

                <div className="card-img-wrapper" style={{
                  height: '200px',
                  backgroundColor: 'var(--primary-light)',
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderBottom: '1px solid var(--border-color)',
                  overflow: 'hidden'
                }}>
                  {p.discount > 0 && (
                    <div style={{
                      position: 'absolute',
                      top: '12px',
                      left: '12px',
                      backgroundColor: 'var(--accent-red)',
                      color: '#ffffff',
                      fontSize: '0.78rem',
                      fontWeight: 800,
                      padding: '4px 8px',
                      borderRadius: 'var(--radius-sm)',
                      zIndex: 2,
                      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                    }}>
                      -{p.discount}% СКИДКА
                    </div>
                  )}
                  {p.imageUrl ? (
                    <img src={p.imageUrl} alt={p.name} />
                  ) : (
                    <span style={{ fontSize: '4rem' }}>
                      {p.category === 'Smartphones' ? '📱' : 
                       p.category === 'Laptops' ? '💻' : 
                       p.category === 'Audio' ? '🎧' : '🔌'}
                    </span>
                  )}
                </div>

                <div style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.05em' }}>
                        {p.category}
                      </span>
                      <div 
                        onClick={() => { setSelectedReviewsProduct(p); setIsReviewsModalOpen(true); }}
                        style={{ 
                          display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', fontWeight: 600,
                          cursor: 'pointer', padding: '4px 8px', borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'rgba(253, 224, 71, 0.15)', color: '#a16207',
                          transition: 'background var(--transition-fast)'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(253, 224, 71, 0.3)'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgba(253, 224, 71, 0.15)'}
                        title="Посмотреть отзывы"
                      >
                        <Star size={14} fill="gold" stroke="gold" />
                        <span>{p.rating ? `${p.rating} (${p.ratingCount})` : '0'}</span>
                      </div>
                    </div>

                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '8px', lineHeight: 1.4 }}>{p.name}</h3>
                    
                    <p style={{
                      fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.4, marginBottom: '10px',
                      display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', height: '36px'
                    }}>
                      {p.description || 'Описание товара отсутствует.'}
                    </p>
                    
                    <button type="button"
                      onClick={() => { setSelectedReviewsProduct(p); setIsReviewsModalOpen(true); }}
                      className="btn-text"
                      style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--primary)', display: 'inline-flex',
                        alignItems: 'center', gap: '6px', cursor: 'pointer', padding: 0, border: 'none', background: 'none', marginBottom: '10px' }}
                    >
                      <MessageSquare size={14} /> Отзывы ({p.ratingCount || 0})
                    </button>
                  </div>

                  <div>
                    <div style={{
                      fontSize: '0.78rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-color)',
                      paddingTop: '12px', marginBottom: '12px', display: 'flex', justifyContent: 'space-between'
                    }}>
                      <span>Продавец:</span>
                      <strong style={{ color: 'var(--primary)' }}>{p.sellerName || 'Sulpak Partner'}</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '15px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Цена</span>
                        {p.discount > 0 ? (
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textDecoration: 'line-through', lineHeight: 1 }}>
                              {formatPrice(p.price)}
                            </span>
                            <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-red)', whiteSpace: 'nowrap', lineHeight: 1.2 }}>
                              {formatPrice(p.price * (1 - p.discount / 100))}
                            </span>
                          </div>
                        ) : (
                          <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary)', whiteSpace: 'nowrap' }}>
                            {formatPrice(p.price)}
                          </span>
                        )}
                      </div>

                      <div style={{ flex: 1, maxWidth: '140px' }}>
                        {(!user || user.role === 'buyer') ? (
                          inCart ? (
                            <button className="btn btn-secondary" disabled
                              style={{ padding: '8px 14px', borderRadius: 'var(--radius-md)', width: '100%', height: '38px',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                              <Check size={16} /> В корзине
                            </button>
                          ) : p.stock === 0 ? (
                            <button className="btn btn-secondary" disabled
                              style={{ padding: '8px 14px', borderRadius: 'var(--radius-md)', width: '100%', height: '38px' }}>
                              Ожидается
                            </button>
                          ) : (
                            <button className="btn btn-primary" onClick={() => addToCart(p, 1)}
                              style={{ padding: '8px 14px', borderRadius: 'var(--radius-md)', width: '100%', height: '38px',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                              <ShoppingCart size={16} /> Купить
                            </button>
                          )
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ReviewsModal 
        isOpen={isReviewsModalOpen}
        onClose={() => { setIsReviewsModalOpen(false); setSelectedReviewsProduct(null); }}
        product={selectedReviewsProduct}
        user={user}
      />
    </div>
  );
}
