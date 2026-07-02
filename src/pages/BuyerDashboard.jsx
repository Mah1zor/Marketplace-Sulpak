import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, doc, getDoc, writeBatch, addDoc, setDoc, updateDoc } from 'firebase/firestore';
import { ShoppingBag, Calendar, CheckCircle, Clock, Truck, ShieldCheck, MessageSquare, X, Send } from 'lucide-react';
import ReviewsModal from '../components/ReviewsModal';
import OrderChatModal from '../components/OrderChatModal';

export default function BuyerDashboard({ user, formatPrice }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('active'); // 'active' or 'history'
  const [selectedProductForReview, setSelectedProductForReview] = useState(null);
  const [isReviewsOpen, setIsReviewsOpen] = useState(false);

  // Order Chat States
  const [isOrderChatOpen, setIsOrderChatOpen] = useState(false);
  const [selectedOrderForChat, setSelectedOrderForChat] = useState(null);
  const [selectedItemForChat, setSelectedItemForChat] = useState(null);

  // Chat/Messages states
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [chatDoc, setChatDoc] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const messagesEndRef = React.useRef(null);

  // Listen to chat metadata
  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(doc(db, 'chats', user.uid), (docSnap) => {
      if (docSnap.exists()) {
        setChatDoc(docSnap.data());
      }
    });
    return () => unsub();
  }, [user]);

  // Sync messages in real-time when support modal is open
  useEffect(() => {
    if (!user || !isSupportOpen) return;

    const q = query(collection(db, 'chats', user.uid, 'messages'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = [];
      snapshot.forEach((doc) => {
        msgs.push({ id: doc.id, ...doc.data() });
      });
      msgs.sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
      setMessages(msgs);
    });

    return () => unsubscribe();
  }, [user, isSupportOpen]);

  // Mark chat as read when opening Support Modal
  useEffect(() => {
    if (isSupportOpen && user && chatDoc && chatDoc.unreadByUser) {
      updateDoc(doc(db, 'chats', user.uid), { unreadByUser: false })
        .catch(err => console.error("Error resetting unreadByUser:", err));
    }
  }, [isSupportOpen, user, chatDoc]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    if (isSupportOpen) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    }
  }, [messages, isSupportOpen]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim() || !user) return;

    const textToSend = messageText.trim();
    setMessageText('');

    try {
      const messagesRef = collection(db, 'chats', user.uid, 'messages');
      await addDoc(messagesRef, {
        senderId: user.uid,
        senderName: user.name || user.email,
        text: textToSend,
        createdAt: new Date().toISOString()
      });

      // Update parent document
      const chatRef = doc(db, 'chats', user.uid);
      await setDoc(chatRef, {
        userId: user.uid,
        userName: user.name || user.email,
        userEmail: user.email,
        userRole: user.role || 'buyer',
        lastMessage: textToSend,
        lastMessageSender: user.uid,
        lastMessageAt: new Date().toISOString(),
        unreadByAdmin: true,
        unreadByUser: false
      }, { merge: true });
    } catch (err) {
      console.error("Error sending buyer message:", err);
      alert("Не удалось отправить сообщение: " + err.message);
    }
  };

  const activeOrders = orders.filter(o => ['Pending', 'Confirmed', 'Shipped'].includes(o.status));
  const historyOrders = orders.filter(o => ['Delivered', 'Cancelled'].includes(o.status));
  const currentOrders = activeTab === 'active' ? activeOrders : historyOrders;

  const handleCancelOrder = async (order) => {
    if (window.confirm("Вы уверены, что хотите отменить этот заказ? Это вернет товары на склад.")) {
      try {
        const batch = writeBatch(db);
        
        // 1. Restore product stocks
        for (const item of order.items) {
          const productRef = doc(db, 'products', item.productId);
          const productSnap = await getDoc(productRef);
          if (productSnap.exists()) {
            const currentStock = productSnap.data().stock || 0;
            batch.update(productRef, { stock: currentStock + item.quantity });
          }
        }
        
        // 2. Set order status to 'Cancelled'
        const orderRef = doc(db, 'orders', order.id);
        batch.update(orderRef, { status: 'Cancelled' });
        
        await batch.commit();
        alert("Заказ успешно отменен.");
      } catch (err) {
        console.error("Cancel order error:", err);
        alert("Не удалось отменить заказ: " + err.message);
      }
    }
  };

  useEffect(() => {
    if (!user) return;

    const q = query(collection(db, 'orders'), where('buyerId', '==', user.uid));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ords = [];
      snapshot.forEach((doc) => {
        ords.push({ id: doc.id, ...doc.data() });
      });
      ords.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      setOrders(ords);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching orders:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const getStatusIcon = (status) => {
    if (status === 'Delivered') return <CheckCircle size={16} className="text-emerald-700" style={{ color: 'var(--primary)' }} />;
    if (status === 'Shipped') return <Truck size={16} style={{ color: 'var(--secondary)' }} />;
    if (status === 'Confirmed') return <ShieldCheck size={16} style={{ color: 'var(--primary)' }} />;
    if (status === 'Cancelled') return <X size={16} style={{ color: 'var(--accent-red)' }} />;
    return <Clock size={16} style={{ color: 'var(--accent-red)' }} />;
  };

  const translateStatus = (status) => {
    if (status === 'Delivered') return 'Доставлен';
    if (status === 'Shipped') return 'Отправлен';
    if (status === 'Confirmed') return 'Подтвержден';
    if (status === 'Cancelled') return 'Отменен';
    return 'Обрабатывается';
  };

  const getStatusStyle = (status) => {
    if (status === 'Delivered') return { backgroundColor: 'var(--primary-light)', color: 'var(--primary)', border: '1px solid var(--primary-border)' };
    if (status === 'Shipped') return { backgroundColor: '#e0f2fe', color: '#0369a1', border: '1px solid #bae6fd' };
    if (status === 'Confirmed') return { backgroundColor: 'var(--primary-light)', color: 'var(--primary)', border: '1px solid var(--primary-border)' };
    if (status === 'Cancelled') return { backgroundColor: 'var(--accent-red-light)', color: 'var(--accent-red)', border: '1px solid rgba(211, 47, 47, 0.2)' };
    return { backgroundColor: 'var(--accent-red-light)', color: 'var(--accent-red)', border: '1px solid rgba(211, 47, 47, 0.2)' };
  };

  return (
    <div className="container animate-fade" style={{ padding: '40px 20px', minHeight: 'calc(100vh - 75px)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '15px' }}>
        <h2 style={{ fontSize: '1.8rem', fontWeight: 800, margin: 0 }}>Личный кабинет</h2>
        <button 
          className="btn btn-secondary"
          onClick={() => setIsSupportOpen(true)}
          style={{ display: 'flex', alignItems: 'center', gap: '8px', position: 'relative' }}
        >
          <MessageSquare size={16} /> Связаться с поддержкой
          {chatDoc && chatDoc.unreadByUser && (
            <span style={{
              width: '8px',
              height: '8px',
              backgroundColor: 'var(--accent-red)',
              borderRadius: '50%'
            }}></span>
          )}
        </button>
      </div>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginBottom: '30px' }}>
        Управление заказами и история покупок.
      </p>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '200px' }}>
          <div className="spinner"></div>
        </div>
      ) : (
        <>
          {/* Tab selectors */}
          <div style={{
            display: 'flex',
            gap: '10px',
            marginBottom: '30px',
            borderBottom: '1px solid var(--border-color)',
            paddingBottom: '2px',
            overflowX: 'auto'
          }}>
            <button
              onClick={() => setActiveTab('active')}
              style={{
                border: 'none',
                background: 'none',
                fontSize: '0.95rem',
                fontWeight: activeTab === 'active' ? 700 : 500,
                color: activeTab === 'active' ? 'var(--primary)' : 'var(--text-muted)',
                padding: '10px 20px',
                borderBottom: activeTab === 'active' ? '3px solid var(--primary)' : '3px solid transparent',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all var(--transition-fast)'
              }}
            >
              🚚 Отслеживание статуса ({activeOrders.length})
            </button>
            <button
              onClick={() => setActiveTab('history')}
              style={{
                border: 'none',
                background: 'none',
                fontSize: '0.95rem',
                fontWeight: activeTab === 'history' ? 700 : 500,
                color: activeTab === 'history' ? 'var(--primary)' : 'var(--text-muted)',
                padding: '10px 20px',
                borderBottom: activeTab === 'history' ? '3px solid var(--primary)' : '3px solid transparent',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all var(--transition-fast)'
              }}
            >
              📜 История заказов ({historyOrders.length})
            </button>
          </div>

          {currentOrders.length === 0 && (
            <div style={{
              textAlign: 'center',
              padding: '60px 20px',
              backgroundColor: 'var(--card-bg)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-muted)',
              marginBottom: '20px'
            }}>
              <ShoppingBag size={48} strokeWidth={1} style={{ marginBottom: '12px', color: 'var(--primary-border)' }} />
              <h3 style={{ margin: '0 0 6px 0', fontSize: '1.05rem', fontWeight: 700 }}>
                {activeTab === 'active' ? 'Нет активных заказов' : 'История заказов пуста'}
              </h3>
              <p style={{ fontSize: '0.82rem', margin: 0 }}>
                {activeTab === 'active' 
                  ? 'Все ваши заказы уже доставлены или отменены. Вы можете посмотреть их во вкладке истории.' 
                  : 'У вас пока нет завершенных или отмененных покупок.'}
              </p>
            </div>
          )}

          {activeTab !== 'chat' && currentOrders.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {currentOrders.map((order) => (
                <div key={order.id} className="card" style={{ padding: '24px', backgroundColor: 'var(--card-bg)' }}>
                  <div style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingBottom: '16px',
                    borderBottom: '1px solid var(--border-color)',
                    marginBottom: '16px',
                    gap: '15px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                      <div>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block' }}>Заказ</span>
                        <strong style={{ fontSize: '0.9rem' }}>#{order.id.slice(-8).toUpperCase()}</strong>
                      </div>
                      <div style={{ height: '30px', width: '1px', backgroundColor: 'var(--border-color)' }}></div>
                      <div>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block' }}>Дата оформления</span>
                        <span style={{ fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 500 }}>
                          <Calendar size={14} /> {new Date(order.createdAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Сумма</span>
                        <strong style={{ fontSize: '1.15rem', color: 'var(--primary)', fontWeight: 800 }}>
                          {formatPrice(order.totalAmount)}
                        </strong>
                      </div>
                      
                      <span className="badge" style={{
                        ...getStatusStyle(order.status),
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 12px',
                        borderRadius: 'var(--radius-sm)'
                      }}>
                        {getStatusIcon(order.status)}
                        {translateStatus(order.status)}
                      </span>

                      {order.status === 'Pending' && (
                        <button
                          onClick={() => handleCancelOrder(order)}
                          className="btn btn-danger"
                          style={{ padding: '6px 12px', fontSize: '0.8rem', height: '32px', cursor: 'pointer' }}
                        >
                          Отменить заказ
                        </button>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    {order.items.map((item, idx) => (
                      <div key={idx} style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                        <div style={{
                          width: '50px',
                          height: '50px',
                          backgroundColor: 'var(--primary-light)',
                          borderRadius: 'var(--radius-sm)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1.5rem',
                          flexShrink: 0
                        }}>
                          🔌
                        </div>

                        <div style={{ flex: 1 }}>
                          <h4 style={{ fontSize: '0.92rem', fontWeight: 600, margin: '0 0 3px 0' }}>{item.name}</h4>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                              Количество: {item.quantity} шт. | Продавец: {item.sellerName || 'Sulpak Partner'}
                            </span>
                            <div style={{ display: 'flex', gap: '15px', alignItems: 'center', flexWrap: 'wrap', marginTop: '4px' }}>
                              {order.status === 'Delivered' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedProductForReview({
                                      id: item.productId,
                                      name: item.name,
                                      sellerId: item.sellerId
                                    });
                                    setIsReviewsOpen(true);
                                  }}
                                  className="btn-text"
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    fontSize: '0.75rem',
                                    color: 'var(--primary)',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    padding: 0,
                                    border: 'none',
                                    background: 'none'
                                  }}
                                >
                                  <MessageSquare size={12} /> Оставить отзыв
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedOrderForChat(order);
                                  setSelectedItemForChat(item);
                                  setIsOrderChatOpen(true);
                                }}
                                className="btn-text"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  fontSize: '0.75rem',
                                  color: 'var(--secondary)',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  padding: 0,
                                  border: 'none',
                                  background: 'none'
                                }}
                              >
                                <MessageSquare size={12} /> Написать продавцу
                              </button>
                            </div>
                          </div>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <strong style={{ fontSize: '0.92rem', color: 'var(--text-main)' }}>
                            {formatPrice(item.price * item.quantity)}
                          </strong>
                          <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {formatPrice(item.price)} / шт.
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* ===== INTERACTIVE DELIVERY TIMELINE ===== */}
                  {(() => {
                    if (order.status === 'Cancelled') {
                      return (
                        <div style={{
                          marginTop: '20px',
                          padding: '16px 20px',
                          borderRadius: 'var(--radius-md)',
                          backgroundColor: '#fef2f2',
                          border: '1px solid #fecaca',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px'
                        }}>
                          <div style={{
                            width: '36px', height: '36px', borderRadius: '50%',
                            backgroundColor: '#fee2e2', display: 'flex', alignItems: 'center',
                            justifyContent: 'center', color: '#ef4444', flexShrink: 0
                          }}>
                            <X size={18} />
                          </div>
                          <div>
                            <strong style={{ fontSize: '0.88rem', color: '#991b1b' }}>Заказ отменён</strong>
                            <p style={{ margin: '2px 0 0 0', fontSize: '0.78rem', color: '#b91c1c' }}>
                              Этот заказ был отменён. Товары были возвращены на склад.
                            </p>
                          </div>
                        </div>
                      );
                    }

                    const steps = [
                      { key: 'Pending',   label: 'Создан',      icon: <Clock size={16} />,       desc: 'Заказ оформлен' },
                      { key: 'Confirmed', label: 'Подтверждён', icon: <ShieldCheck size={16} />,  desc: 'Продавец подтвердил' },
                      { key: 'Shipped',   label: 'Отправлен',   icon: <Truck size={16} />,        desc: 'Передан в доставку' },
                      { key: 'Delivered', label: 'Доставлен',   icon: <CheckCircle size={16} />,  desc: 'Получен покупателем' }
                    ];
                    const statusOrder = ['Pending', 'Confirmed', 'Shipped', 'Delivered'];
                    const currentIdx = statusOrder.indexOf(order.status);

                    return (
                      <div style={{
                        marginTop: '20px',
                        padding: '20px 16px',
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: 'var(--bg-color)',
                        border: '1px solid var(--border-color)'
                      }}>
                        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: '16px' }}>
                          Статус доставки
                        </span>
                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', position: 'relative' }}>
                          {steps.map((step, i) => {
                            const isCompleted = i <= currentIdx;
                            const isCurrent = i === currentIdx;
                            const dotColor = isCompleted ? 'var(--primary)' : '#d1d5db';
                            const textColor = isCompleted ? 'var(--text-main)' : 'var(--text-muted)';

                            return (
                              <div key={step.key} style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                flex: 1,
                                position: 'relative',
                                zIndex: 2
                              }}>
                                {/* Connector line to the right */}
                                {i < steps.length - 1 && (
                                  <div style={{
                                    position: 'absolute',
                                    top: '18px',
                                    left: '50%',
                                    right: '-50%',
                                    height: '3px',
                                    backgroundColor: i < currentIdx ? 'var(--primary)' : '#e5e7eb',
                                    zIndex: 1,
                                    borderRadius: '2px',
                                    transition: 'background-color 0.5s ease'
                                  }} />
                                )}

                                {/* Circle */}
                                <div style={{
                                  width: '36px',
                                  height: '36px',
                                  borderRadius: '50%',
                                  backgroundColor: isCompleted ? 'var(--primary)' : '#f3f4f6',
                                  border: isCurrent ? '3px solid var(--primary)' : isCompleted ? 'none' : '2px solid #d1d5db',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  color: isCompleted ? '#ffffff' : '#9ca3af',
                                  zIndex: 3,
                                  transition: 'all 0.4s ease',
                                  boxShadow: isCurrent ? '0 0 0 4px rgba(34, 197, 94, 0.15)' : 'none'
                                }}>
                                  {step.icon}
                                </div>

                                {/* Label */}
                                <span style={{
                                  fontSize: '0.75rem',
                                  fontWeight: isCurrent ? 800 : 600,
                                  color: textColor,
                                  marginTop: '8px',
                                  textAlign: 'center',
                                  lineHeight: 1.2
                                }}>
                                  {step.label}
                                </span>

                                {/* Description */}
                                <span style={{
                                  fontSize: '0.68rem',
                                  color: 'var(--text-muted)',
                                  marginTop: '2px',
                                  textAlign: 'center'
                                }}>
                                  {step.desc}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                  {order.buyerAddress && (
                    <div style={{
                      marginTop: '15px',
                      paddingTop: '12px',
                      borderTop: '1px solid var(--border-color)',
                      fontSize: '0.85rem',
                      color: 'var(--text-main)'
                    }}>
                      <strong style={{ color: 'var(--text-main)' }}>📍 Адрес доставки:</strong>{' '}
                      <span style={{ color: 'var(--text-muted)' }}>{order.buyerAddress}</span>
                    </div>
                  )}

                  <div style={{
                    marginTop: '15px',
                    paddingTop: '12px',
                    borderTop: '1px solid var(--border-color)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    color: 'var(--primary)',
                    fontSize: '0.78rem'
                  }}>
                    <ShieldCheck size={16} />
                    <span>Оплата защищена и проведена через Sulpak Secure Payment Gateway API</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {selectedProductForReview && (
        <ReviewsModal 
          isOpen={isReviewsOpen}
          onClose={() => {
            setIsReviewsOpen(false);
            setSelectedProductForReview(null);
          }}
          product={selectedProductForReview}
          user={user}
        />
      )}

      {isSupportOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(5px)',
          zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px'
        }} onClick={() => setIsSupportOpen(false)}>
          <div style={{
            width: '100%', maxWidth: '550px', backgroundColor: '#ffffff',
            borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-xl)',
            display: 'flex', flexDirection: 'column', height: '80vh', overflow: 'hidden'
          }} onClick={(e) => e.stopPropagation()}>
            {/* Modal Header */}
            <div style={{
              padding: '20px 24px', borderBottom: '1px solid var(--border-color)',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              backgroundColor: 'var(--bg-color)'
            }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>Служба поддержки Sulpak</h3>
              <button className="btn btn-text" style={{ padding: '4px' }} onClick={() => setIsSupportOpen(false)}>
                <X size={20} />
              </button>
            </div>

            {/* Chat Messages */}
            <div style={{
              flex: 1, padding: '20px', overflowY: 'auto', backgroundColor: '#f9fafb',
              display: 'flex', flexDirection: 'column', gap: '12px'
            }}>
              {messages.length === 0 ? (
                <div style={{
                  flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'var(--text-muted)', fontSize: '0.86rem'
                }}>
                  Задайте ваш вопрос поддержке, и мы скоро ответим!
                </div>
              ) : (
                messages.map((m) => {
                  const isMe = m.senderId === user.uid;
                  return (
                    <div
                      key={m.id}
                      style={{
                        display: 'flex', flexDirection: 'column',
                        alignItems: isMe ? 'flex-end' : 'flex-start',
                        maxWidth: '75%', alignSelf: isMe ? 'flex-end' : 'flex-start'
                      }}
                    >
                      <div style={{
                        padding: '10px 16px', borderRadius: 'var(--radius-md)',
                        backgroundColor: isMe ? 'var(--primary)' : '#ffffff',
                        color: isMe ? '#ffffff' : 'var(--text-main)',
                        border: isMe ? 'none' : '1px solid var(--border-color)',
                        fontSize: '0.86rem', boxShadow: 'var(--shadow-sm)',
                        wordBreak: 'break-word',
                        borderBottomRightRadius: isMe ? '4px' : 'var(--radius-md)',
                        borderBottomLeftRadius: isMe ? 'var(--radius-md)' : '4px'
                      }}>
                        {m.text}
                      </div>
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '4px', padding: '0 4px' }}>
                        {isMe ? 'Вы' : 'Поддержка'} • {new Date(m.createdAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Form */}
            <form
              onSubmit={handleSendMessage}
              style={{
                padding: '15px 20px', borderTop: '1px solid var(--border-color)',
                display: 'flex', gap: '10px', backgroundColor: '#ffffff'
              }}
            >
              <input
                type="text"
                placeholder="Задайте ваш вопрос..."
                className="form-input"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                style={{ flex: 1, height: '40px', fontSize: '0.9rem' }}
              />
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!messageText.trim()}
                style={{ width: '40px', height: '40px', padding: 0, borderRadius: 'var(--radius-md)', flexShrink: 0 }}
              >
                <Send size={16} />
              </button>
            </form>
          </div>
        </div>
      )}

      {selectedOrderForChat && selectedItemForChat && (
        <OrderChatModal
          isOpen={isOrderChatOpen}
          onClose={() => {
            setIsOrderChatOpen(false);
            setSelectedOrderForChat(null);
            setSelectedItemForChat(null);
          }}
          order={selectedOrderForChat}
          item={selectedItemForChat}
          currentUser={user}
        />
      )}
    </div>
  );
}
