import React, { useState, useEffect, useRef } from 'react';
import { db } from '../firebase';
import { collection, query, orderBy, onSnapshot, addDoc, setDoc, doc, updateDoc } from 'firebase/firestore';
import { X, Send, MessageSquare, ShoppingBag } from 'lucide-react';

export default function OrderChatModal({ isOpen, onClose, order, item, currentUser }) {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [chatDoc, setChatDoc] = useState(null);
  const messagesEndRef = useRef(null);

  const isBuyer = currentUser.uid === order.buyerId;
  const chatDocId = `${order.id}_${item.productId}`;

  useEffect(() => {
    if (!isOpen || !order || !item || !currentUser) return;

    const messagesQuery = query(
      collection(db, 'order_chats', chatDocId, 'messages'),
      orderBy('createdAt', 'asc')
    );

    const unsubMessages = onSnapshot(messagesQuery, (snapshot) => {
      const msgs = [];
      snapshot.forEach((docSnap) => {
        msgs.push({ id: docSnap.id, ...docSnap.data() });
      });
      setMessages(msgs);
    });

    const unsubChatDoc = onSnapshot(doc(db, 'order_chats', chatDocId), (docSnap) => {
      if (docSnap.exists()) {
        setChatDoc(docSnap.data());
      }
    });

    return () => {
      unsubMessages();
      unsubChatDoc();
    };
  }, [isOpen, order, item, currentUser, chatDocId]);

  useEffect(() => {
    if (!isOpen || !chatDoc) return;

    if (isBuyer && chatDoc.unreadByBuyer) {
      updateDoc(doc(db, 'order_chats', chatDocId), { unreadByBuyer: false }).catch(e => console.error(e));
    } else if (!isBuyer && chatDoc.unreadBySeller) {
      updateDoc(doc(db, 'order_chats', chatDocId), { unreadBySeller: false }).catch(e => console.error(e));
    }
  }, [isOpen, chatDoc, messages, isBuyer, chatDocId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const textToSend = inputText.trim();
    setInputText('');

    try {
      await addDoc(collection(db, 'order_chats', chatDocId, 'messages'), {
        senderId: currentUser.uid,
        senderName: currentUser.name || currentUser.email,
        text: textToSend,
        createdAt: new Date().toISOString()
      });

      await setDoc(doc(db, 'order_chats', chatDocId), {
        orderId: order.id,
        productId: item.productId,
        productName: item.name,
        buyerId: order.buyerId,
        buyerName: order.buyerName,
        sellerId: item.sellerId,
        sellerName: item.sellerName || 'Sulpak Partner',
        lastMessage: textToSend,
        lastMessageSender: currentUser.uid,
        lastMessageAt: new Date().toISOString(),
        unreadByBuyer: !isBuyer,
        unreadBySeller: isBuyer
      }, { merge: true });

    } catch (err) {
      console.error("Error sending message in order chat:", err);
      alert("Не удалось отправить сообщение: " + err.message);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(5px)',
      zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px'
    }} onClick={onClose}>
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
          <div>
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShoppingBag size={18} style={{ color: 'var(--primary)' }} />
              Чат по заказу #{order.id.slice(-8).toUpperCase()}
            </h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>
              Товар: <strong>{item.name}</strong> ({isBuyer ? `Продавец: ${item.sellerName || 'Sulpak Partner'}` : `Покупатель: ${order.buyerName}`})
            </span>
          </div>
          <button className="btn btn-text" style={{ padding: '4px' }} onClick={onClose}>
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
              color: 'var(--text-muted)', fontSize: '0.86rem', textAlign: 'center', padding: '0 20px'
            }}>
              Задайте ваш вопрос {isBuyer ? 'продавцу' : 'покупателю'} касательно этого товара в заказе!
            </div>
          ) : (
            messages.map((m) => {
              const isMe = m.senderId === currentUser.uid;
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
                    {isMe ? 'Вы' : (isBuyer ? 'Продавец' : 'Покупатель')} • {new Date(m.createdAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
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
            placeholder="Напишите сообщение..."
            className="form-input"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            style={{ flex: 1, height: '40px', fontSize: '0.88rem' }}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={!inputText.trim()}
            style={{
              width: '40px',
              height: '40px',
              padding: 0,
              borderRadius: '8px',
              flexShrink: 0
            }}
          >
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}
