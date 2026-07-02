import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { 
  collection, addDoc, doc, query, where, onSnapshot, getDocs, updateDoc 
} from 'firebase/firestore';
import { X, Star, MessageSquare, Send, CornerDownRight } from 'lucide-react';

export default function ReviewsModal({ isOpen, onClose, product, user }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasOrdered, setHasOrdered] = useState(false);
  const [isDelivered, setIsDelivered] = useState(false);
  const [alreadyReviewed, setAlreadyReviewed] = useState(false);
  const [checkingEligibility, setCheckingEligibility] = useState(false);

  // Leave Review form state
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Seller reply state
  const [replyText, setReplyText] = useState({}); // { [reviewId]: text }
  const [replyingTo, setReplyingTo] = useState(null); // reviewId being replied to
  const [replySubmitting, setReplySubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen || !product) return;

    setLoading(true);
    const q = query(collection(db, 'reviews'), where('productId', '==', product.id));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const revs = [];
      snapshot.forEach((doc) => {
        revs.push({ id: doc.id, ...doc.data() });
      });
      // Sort in-memory to avoid needing a composite index in Firestore
      revs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setReviews(revs);
      setLoading(false);
    }, (error) => {
      console.error("Error loading reviews:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [isOpen, product]);

  // Check buyer eligibility
  useEffect(() => {
    if (!isOpen || !product || !user || user.role !== 'buyer') {
      setHasOrdered(false);
      setIsDelivered(false);
      setAlreadyReviewed(false);
      return;
    }

    const checkEligibility = async () => {
      setCheckingEligibility(true);
      try {
        // 1. Check if user ordered the product and if it has been delivered
        const qOrders = query(collection(db, 'orders'), where('buyerId', '==', user.uid));
        const ordersSnap = await getDocs(qOrders);
        let ordered = false;
        let delivered = false;
        ordersSnap.forEach((doc) => {
          const order = doc.data();
          if (order.items.some(item => item.productId === product.id)) {
            ordered = true;
            if (order.status === 'Delivered') {
              delivered = true;
            }
          }
        });
        setHasOrdered(ordered);
        setIsDelivered(delivered);

        // 2. Check if user already reviewed this product
        const qReviews = query(
          collection(db, 'reviews'), 
          where('productId', '==', product.id), 
          where('buyerId', '==', user.uid)
        );
        const reviewsSnap = await getDocs(qReviews);
        setAlreadyReviewed(!reviewsSnap.empty);
      } catch (err) {
        console.error("Error checking review eligibility:", err);
      } finally {
        setCheckingEligibility(false);
      }
    };

    checkEligibility();
  }, [isOpen, product, user]);

  if (!isOpen || !product) return null;

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      alert("Пожалуйста, напишите комментарий!");
      return;
    }

    setSubmitting(true);
    try {
      const newReview = {
        productId: product.id,
        productName: product.name,
        sellerId: product.sellerId,
        buyerId: user.uid,
        buyerName: user.name || user.email,
        rating: rating,
        comment: comment.trim(),
        createdAt: new Date().toISOString()
      };

      // Add review to database
      await addDoc(collection(db, 'reviews'), newReview);

      // Recalculate average rating and update product
      const q = query(collection(db, 'reviews'), where('productId', '==', product.id));
      const snapshot = await getDocs(q);
      const allReviews = [];
      snapshot.forEach(doc => allReviews.push(doc.data()));
      
      const totalRating = allReviews.reduce((sum, r) => sum + r.rating, 0);
      const avgRating = totalRating / allReviews.length;

      await updateDoc(doc(db, 'products', product.id), {
        rating: parseFloat(avgRating.toFixed(1)),
        ratingCount: allReviews.length
      });

      // Clear form
      setComment('');
      setRating(5);
      setAlreadyReviewed(true);
      alert("Отзыв успешно добавлен!");
    } catch (err) {
      console.error("Error leaving review:", err);
      alert("Не удалось отправить отзыв: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReplySubmit = async (reviewId) => {
    const text = replyText[reviewId];
    if (!text || !text.trim()) {
      alert("Введите text ответа!");
      return;
    }

    setReplySubmitting(true);
    try {
      await updateDoc(doc(db, 'reviews', reviewId), {
        sellerReply: text.trim(),
        replyCreatedAt: new Date().toISOString()
      });
      setReplyText(prev => ({ ...prev, [reviewId]: '' }));
      setReplyingTo(null);
      alert("Ответ сохранен!");
    } catch (err) {
      console.error("Error replying to review:", err);
      alert("Не удалось отправить ответ: " + err.message);
    } finally {
      setReplySubmitting(false);
    }
  };

  const avgRatingVal = reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : 0;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)',
      backdropFilter: 'blur(5px)',
      zIndex: 2000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }} onClick={onClose}>
      
      <div style={{
        width: '100%',
        maxWidth: '650px',
        backgroundColor: '#ffffff',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-xl)',
        display: 'flex',
        flexDirection: 'column',
        maxHeight: '90vh',
        animation: 'fadeIn var(--transition-fast)'
      }} onClick={(e) => e.stopPropagation()}>
        
        {/* Header */}
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <h3 style={{ margin: '0 0 4px 0', fontSize: '1.2rem', fontWeight: 700 }}>
              Отзывы о товаре
            </h3>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              {product.name}
            </span>
          </div>
          <button className="btn btn-text" onClick={onClose} style={{ padding: '6px' }}>
            <X size={20} />
          </button>
        </div>

        {/* Modal Content Area */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px'
        }}>
          
          {/* Rating Summary Card */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '24px',
            backgroundColor: 'var(--primary-light)',
            padding: '20px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--primary-border)'
          }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--primary)', lineHeight: 1 }}>
                {avgRatingVal}
              </div>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                из 5 звезд
              </span>
            </div>
            
            <div style={{ height: '50px', width: '1px', backgroundColor: 'var(--primary-border)' }}></div>
            
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '3px', marginBottom: '4px' }}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star 
                    key={s} 
                    size={18} 
                    fill={s <= Math.round(avgRatingVal) ? "gold" : "none"} 
                    stroke={s <= Math.round(avgRatingVal) ? "gold" : "#ccc"} 
                  />
                ))}
              </div>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-main)', fontWeight: 500 }}>
                Всего отзывов: {reviews.length}
              </span>
            </div>
          </div>

          {/* Leave Review Form */}
          {user && user.role === 'buyer' && hasOrdered && isDelivered && !alreadyReviewed && !checkingEligibility && (
            <form onSubmit={handleReviewSubmit} style={{
              padding: '20px',
              backgroundColor: '#f8fafc',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)'
            }}>
              <h4 style={{ margin: '0 0 12px 0', fontSize: '1rem', fontWeight: 700 }}>Оставить отзыв</h4>
              
              {/* Star Picker */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 500 }}>Ваша оценка:</span>
                <div style={{ display: 'flex', gap: '4px' }}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setRating(s)}
                      onMouseEnter={() => setHoverRating(s)}
                      onMouseLeave={() => setHoverRating(0)}
                      style={{ border: 'none', background: 'none', padding: '2px', cursor: 'pointer' }}
                    >
                      <Star 
                        size={22} 
                        fill={s <= (hoverRating || rating) ? "gold" : "none"} 
                        stroke={s <= (hoverRating || rating) ? "gold" : "#94a3b8"} 
                        style={{ transition: 'transform 0.1s' }}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Textarea */}
              <textarea
                className="form-input"
                rows="3"
                placeholder="Поделитесь вашим мнением о товаре..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                style={{
                  width: '100%',
                  fontSize: '0.88rem',
                  padding: '12px',
                  borderRadius: 'var(--radius-md)',
                  marginBottom: '12px',
                  resize: 'none',
                  backgroundColor: '#ffffff',
                  fontFamily: 'inherit'
                }}
                required
              />

              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
                style={{ fontSize: '0.85rem', padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                {submitting ? 'Отправка...' : <>Отправить отзыв <Send size={14} /></>}
              </button>
            </form>
          )}

          {user && user.role === 'buyer' && hasOrdered && !isDelivered && !checkingEligibility && (
            <div style={{
              padding: '16px 20px',
              backgroundColor: 'var(--accent-red-light)',
              color: 'var(--accent-red)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid rgba(211, 47, 47, 0.2)',
              fontSize: '0.9rem',
              fontWeight: 500
            }}>
              ⏳ Вы заказали этот товар, но заказ еще не доставлен. Оставить отзыв можно будет после его доставки и получения.
            </div>
          )}

          {/* reviews loader */}
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '30px 0' }}>
              <div className="spinner" style={{ width: '30px', height: '30px' }}></div>
            </div>
          ) : reviews.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '40px 20px',
              color: 'var(--text-muted)',
              border: '1px dashed var(--border-color)',
              borderRadius: 'var(--radius-md)'
            }}>
              <MessageSquare size={36} style={{ marginBottom: '10px', color: '#ccc', strokeWidth: 1.5 }} />
              <p style={{ fontSize: '0.9rem', margin: 0, fontWeight: 500 }}>У этого товара пока нет отзывов.</p>
              {user && user.role === 'buyer' && !hasOrdered && (
                <p style={{ fontSize: '0.8rem', marginTop: '6px' }}>Отзывы могут оставлять только покупатели, получившие доставленный товар.</p>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {reviews.map((rev) => (
                <div key={rev.id} style={{
                  paddingBottom: '20px',
                  borderBottom: '1px solid var(--border-color)'
                }}>
                  
                  {/* Buyer and stars row */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <div>
                      <strong style={{ fontSize: '0.92rem', color: 'var(--text-main)' }}>{rev.buyerName}</strong>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '10px' }}>
                        {new Date(rev.createdAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: '2px' }}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star 
                          key={s} 
                          size={14} 
                          fill={s <= rev.rating ? "gold" : "none"} 
                          stroke={s <= rev.rating ? "gold" : "#ccc"} 
                        />
                      ))}
                    </div>
                  </div>

                  {/* Comment text */}
                  <p style={{ fontSize: '0.88rem', margin: '0 0 10px 0', color: 'var(--text-main)', lineHeight: 1.4, whiteSpace: 'pre-wrap' }}>
                    {rev.comment}
                  </p>

                  {/* Seller reply container */}
                  {rev.sellerReply ? (
                    <div style={{
                      backgroundColor: 'var(--primary-light)',
                      borderLeft: '3px solid var(--primary)',
                      padding: '12px 16px',
                      borderRadius: '0 var(--radius-md) var(--radius-md) 0',
                      marginLeft: '15px',
                      marginTop: '10px'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                        <CornerDownRight size={14} style={{ color: 'var(--primary)' }} />
                        <strong style={{ fontSize: '0.82rem', color: 'var(--primary)' }}>Ответ продавца</strong>
                        {rev.replyCreatedAt && (
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                            ({new Date(rev.replyCreatedAt).toLocaleDateString('ru-RU')})
                          </span>
                        )}
                      </div>
                      <p style={{ fontSize: '0.82rem', margin: 0, color: 'var(--text-main)', lineHeight: 1.4 }}>
                        {rev.sellerReply}
                      </p>
                      
                      {/* Let seller edit their reply */}
                      {user && user.uid === product.sellerId && replyingTo !== rev.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setReplyingTo(rev.id);
                            setReplyText(prev => ({ ...prev, [rev.id]: rev.sellerReply }));
                          }}
                          className="btn-text"
                          style={{ fontSize: '0.75rem', marginTop: '6px', color: 'var(--primary)', fontWeight: 600, border: 'none', background: 'none', cursor: 'pointer' }}
                        >
                          Редактировать ответ
                        </button>
                      )}
                    </div>
                  ) : (
                    // Reply box for Seller if no reply
                    user && user.uid === product.sellerId && (
                      <div style={{ marginLeft: '15px', marginTop: '10px' }}>
                        {replyingTo === rev.id ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <textarea
                              className="form-input"
                              rows="2"
                              placeholder="Напишите ответ покупателю..."
                              value={replyText[rev.id] || ''}
                              onChange={(e) => setReplyText(prev => ({ ...prev, [rev.id]: e.target.value }))}
                              style={{ width: '100%', fontSize: '0.8rem', padding: '8px', borderRadius: 'var(--radius-sm)' }}
                            />
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button
                                type="button"
                                onClick={() => handleReplySubmit(rev.id)}
                                className="btn btn-primary"
                                disabled={replySubmitting}
                                style={{ fontSize: '0.75rem', padding: '6px 12px' }}
                              >
                                {replySubmitting ? 'Сохранение...' : 'Отправить'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setReplyingTo(null)}
                                className="btn btn-secondary"
                                style={{ fontSize: '0.75rem', padding: '6px 12px', backgroundColor: '#ffffff' }}
                              >
                                Отмена
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setReplyingTo(rev.id)}
                            className="btn btn-primary"
                            style={{ fontSize: '0.75rem', padding: '6px 12px' }}
                          >
                            Ответить на отзыв
                          </button>
                        )}
                      </div>
                    )
                  )}

                </div>
              ))}
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
