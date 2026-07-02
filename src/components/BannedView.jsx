import React, { useState, useEffect, useRef } from 'react';
import { db } from '../firebase';
import { collection, query, orderBy, onSnapshot, addDoc, setDoc, doc, updateDoc } from 'firebase/firestore';
import { ShieldAlert, Send, LogOut, MessageSquare } from 'lucide-react';

export default function BannedView({ user, onLogout }) {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [chatDoc, setChatDoc] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (!user) return;

    const messagesQuery = query(
      collection(db, 'chats', user.uid, 'messages'),
      orderBy('createdAt', 'asc')
    );

    const unsubMessages = onSnapshot(messagesQuery, (snapshot) => {
      const msgs = [];
      snapshot.forEach((docSnap) => {
        msgs.push({ id: docSnap.id, ...docSnap.data() });
      });
      setMessages(msgs);
    });

    const unsubChatDoc = onSnapshot(doc(db, 'chats', user.uid), (docSnap) => {
      if (docSnap.exists()) {
        setChatDoc(docSnap.data());
      }
    });

    return () => {
      unsubMessages();
      unsubChatDoc();
    };
  }, [user]);

  useEffect(() => {
    if (chatDoc && chatDoc.unreadByUser) {
      updateDoc(doc(db, 'chats', user.uid), { unreadByUser: false });
    }
  }, [chatDoc, messages, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const textToSend = inputText.trim();
    setInputText('');

    try {
      await addDoc(collection(db, 'chats', user.uid, 'messages'), {
        senderId: user.uid,
        senderName: user.name || user.email,
        text: textToSend,
        createdAt: new Date().toISOString()
      });

      await setDoc(doc(db, 'chats', user.uid), {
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
      console.error("Error sending message:", err);
      alert("Не удалось отправить сообщение: " + err.message);
    }
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      backgroundColor: '#f3f4f6',
      padding: '40px 20px',
      fontFamily: 'Inter, system-ui, sans-serif'
    }}>
      <div style={{
        maxWidth: '800px',
        width: '100%',
        backgroundColor: '#ffffff',
        borderRadius: '16px',
        boxShadow: '0 10px 25px rgba(0, 0, 0, 0.05)',
        border: '1px solid #e5e7eb',
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        minHeight: '550px',
        overflow: 'hidden'
      }}>
        {/* Left Info Pane */}
        <div style={{
          backgroundColor: '#fef2f2',
          padding: '40px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          borderRight: '1px solid #fee2e2'
        }}>
          <div>
            <div style={{
              width: '60px',
              height: '60px',
              borderRadius: '12px',
              backgroundColor: '#fee2e2',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ef4444',
              marginBottom: '24px'
            }}>
              <ShieldAlert size={32} />
            </div>
            
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#991b1b', margin: '0 0 12px 0' }}>
              Аккаунт заблокирован
            </h2>
            
            <p style={{ fontSize: '0.9rem', color: '#7f1d1d', lineHeight: 1.5, margin: '0 0 24px 0' }}>
              Ваш профиль в системе Sulpak Store был заблокирован администратором за нарушение правил платформы.
            </p>

            {user.banReason ? (
              <div style={{
                backgroundColor: '#ffffff',
                border: '1px solid #fca5a5',
                borderRadius: '8px',
                padding: '16px',
                fontSize: '0.86rem',
                color: '#7f1d1d'
              }}>
                <strong>Причина блокировки:</strong>
                <p style={{ margin: '6px 0 0 0', fontStyle: 'italic', color: '#b91c1c' }}>
                  "{user.banReason}"
                </p>
              </div>
            ) : (
              <div style={{
                backgroundColor: '#ffffff',
                border: '1px solid #fee2e2',
                borderRadius: '8px',
                padding: '16px',
                fontSize: '0.86rem',
                color: '#7f1d1d',
                fontStyle: 'italic'
              }}>
                Причина блокировки не указана администратором. Вы можете уточнить детали в чате поддержки справа.
              </div>
            )}
          </div>

          <button 
            onClick={onLogout}
            style={{
              marginTop: '30px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '12px',
              backgroundColor: '#ffffff',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              color: '#374151',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s',
              fontSize: '0.9rem'
            }}
            onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
            onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#ffffff'}
          >
            <LogOut size={16} /> Выйти из аккаунта
          </button>
        </div>

        {/* Right Chat Pane */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%'
        }}>
          {/* Chat Header */}
          <div style={{
            padding: '20px 24px',
            borderBottom: '1px solid #e5e7eb',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}>
            <MessageSquare size={20} style={{ color: 'var(--primary)' }} />
            <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)' }}>
              Чат с поддержкой
            </span>
          </div>

          {/* Chat Messages */}
          <div style={{
            flex: 1,
            padding: '24px',
            overflowY: 'auto',
            backgroundColor: '#f9fafb',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            maxHeight: '380px'
          }}>
            {messages.length === 0 ? (
              <div style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text-muted)',
                fontSize: '0.86rem',
                textAlign: 'center',
                padding: '0 20px'
              }}>
                Напишите сообщение поддержке, чтобы узнать причину блокировки или оспорить решение.
              </div>
            ) : (
              messages.map((m) => {
                const isMe = m.senderId === user.uid;
                return (
                  <div 
                    key={m.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: isMe ? 'flex-end' : 'flex-start',
                      maxWidth: '80%',
                      alignSelf: isMe ? 'flex-end' : 'flex-start'
                    }}
                  >
                    <div style={{
                      padding: '10px 16px',
                      borderRadius: '12px',
                      backgroundColor: isMe ? 'var(--primary)' : '#ffffff',
                      color: isMe ? '#ffffff' : 'var(--text-main)',
                      border: isMe ? 'none' : '1px solid #e5e7eb',
                      fontSize: '0.85rem',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                      wordBreak: 'break-word',
                      borderBottomRightRadius: isMe ? '4px' : '12px',
                      borderBottomLeftRadius: isMe ? '12px' : '4px'
                    }}>
                      {m.text}
                    </div>
                    <span style={{
                      fontSize: '0.68rem',
                      color: 'var(--text-muted)',
                      marginTop: '4px',
                      padding: '0 4px'
                    }}>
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
              padding: '16px 24px',
              borderTop: '1px solid #e5e7eb',
              display: 'flex',
              gap: '10px',
              backgroundColor: '#ffffff'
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
    </div>
  );
}
