import React, { useState, useEffect, useRef } from 'react';
import { db } from '../firebase';
import { 
  collection, doc, updateDoc, onSnapshot, deleteDoc, query, where, getDocs, setDoc, addDoc 
} from 'firebase/firestore';
import { 
  Shield, Users, Layers, ShoppingBag, DollarSign, Check, X, ShieldAlert, 
  Search, MessageSquare, Star, Ban, Unlock, Edit3, Trash2, 
  ChevronRight, Package, CornerDownRight, Send, CheckSquare, CheckCircle2 
} from 'lucide-react';

export default function AdminDashboard({ user, formatPrice }) {
  // Navigation & General states
  const [activeTab, setActiveTab] = useState('overview'); // overview, users, products, reviews, orders, messages
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(true);

  // Collections states
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [reviews, setReviews] = useState([]);
  
  // Chat/Messages states
  const [chats, setChats] = useState([]);
  const [selectedChatId, setSelectedChatId] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [adminMessageText, setAdminMessageText] = useState('');
  const [chatSearch, setChatSearch] = useState('');

  // Search & Filter States
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('All');
  
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('All');
  
  const [reviewSearch, setReviewSearch] = useState('');
  const [reviewRatingFilter, setReviewRatingFilter] = useState('All');
  
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');

  // Edit Product Modal States
  const [editingProduct, setEditingProduct] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editDiscount, setEditDiscount] = useState('');
  const [editCategory, setEditCategory] = useState('Smartphones');
  const [editStock, setEditStock] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editCurrency, setEditCurrency] = useState('KZT');

  // Edit Review Modal States
  const [editingReview, setEditingReview] = useState(null);
  const [editReviewRating, setEditReviewRating] = useState(5);
  const [editReviewComment, setEditReviewComment] = useState('');

  // Ban User Modal States
  const [banningUser, setBanningUser] = useState(null);
  const [banReasonText, setBanReasonText] = useState('');

  // Reply Review States
  const [replyText, setReplyText] = useState({}); // { [reviewId]: text }
  const [replyingToReviewId, setReplyingToReviewId] = useState(null);
  const [replySubmitting, setReplySubmitting] = useState(false);

  const categories = ['Smartphones', 'Laptops', 'Audio', 'Home Appliances', 'Accessories'];
  const messagesEndRef = useRef(null);

  // Scroll to bottom of chat helper
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages]);

  useEffect(() => {
    const unsubUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
      const u = [];
      snapshot.forEach((doc) => {
        u.push(doc.data());
      });
      setUsers(u);
    });

    const unsubProducts = onSnapshot(collection(db, 'products'), (snapshot) => {
      const p = [];
      snapshot.forEach((doc) => {
        p.push({ id: doc.id, ...doc.data() });
      });
      setProducts(p);
    });

    const unsubOrders = onSnapshot(collection(db, 'orders'), (snapshot) => {
      const o = [];
      snapshot.forEach((doc) => {
        o.push({ id: doc.id, ...doc.data() });
      });
      setOrders(o);
    });

    const unsubReviews = onSnapshot(collection(db, 'reviews'), (snapshot) => {
      const r = [];
      snapshot.forEach((doc) => {
        r.push({ id: doc.id, ...doc.data() });
      });
      r.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setReviews(r);
      setLoading(false);
    });

    const unsubChats = onSnapshot(collection(db, 'chats'), (snapshot) => {
      const c = [];
      snapshot.forEach((doc) => {
        c.push({ id: doc.id, ...doc.data() });
      });
      c.sort((a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0));
      setChats(c);
    });

    return () => {
      unsubUsers();
      unsubProducts();
      unsubOrders();
      unsubReviews();
      unsubChats();
    };
  }, []);

  // Sync messages in real-time when active chat changes
  useEffect(() => {
    if (!selectedChatId) {
      setChatMessages([]);
      return;
    }

    // Mark as read by Admin
    const chatRef = doc(db, 'chats', selectedChatId);
    updateDoc(chatRef, { unreadByAdmin: false }).catch(err => console.error("Error marking read:", err));

    const q = query(collection(db, 'chats', selectedChatId, 'messages'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = [];
      snapshot.forEach((doc) => {
        msgs.push({ id: doc.id, ...doc.data() });
      });
      msgs.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      setChatMessages(msgs);
    });

    return () => unsubscribe();
  }, [selectedChatId]);

  // Helper: Trigger success notification toast
  const triggerToast = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  // ----- USER MANAGEMENT HANDLERS -----
  const handleApproveSeller = async (userId) => {
    try {
      await updateDoc(doc(db, 'users', userId), { approved: true });
      triggerToast("Заявка продавца успешно одобрена!");
    } catch (err) {
      alert("Ошибка при одобрении продавца: " + err.message);
    }
  };

  const handleRejectSeller = async (userId) => {
    if (window.confirm("Вы уверены, что хотите отказать в одобрении и удалить этот профиль?")) {
      try {
        await deleteDoc(doc(db, 'users', userId));
        triggerToast("Заявка продавца отклонена, профиль удален.");
      } catch (err) {
        alert("Ошибка при удалении профиля: " + err.message);
      }
    }
  };

  const handleChangeRole = async (userId, newRole) => {
    try {
      const updateData = { role: newRole };
      if (newRole === 'seller') {
        updateData.approved = true;
      }
      await updateDoc(doc(db, 'users', userId), updateData);
      triggerToast("Роль пользователя успешно изменена.");
    } catch (err) {
      alert("Не удалось изменить роль: " + err.message);
    }
  };

  const handleToggleBlockUser = async (userId, isCurrentlyBanned) => {
    try {
      await updateDoc(doc(db, 'users', userId), { 
        isBanned: !isCurrentlyBanned,
        banReason: null
      });
      triggerToast(!isCurrentlyBanned ? "Пользователь заблокирован!" : "Пользователь разблокирован!");
    } catch (err) {
      alert("Не удалось обновить статус блокировки: " + err.message);
    }
  };

  const handleConfirmBanSubmit = async (e) => {
    e.preventDefault();
    if (!banningUser) return;

    try {
      await updateDoc(doc(db, 'users', banningUser.uid), { 
        isBanned: true,
        banReason: banReasonText.trim() || null
      });
      triggerToast("Пользователь заблокирован!");
      setBanningUser(null);
      setBanReasonText('');
    } catch (err) {
      alert("Не удалось заблокировать пользователя: " + err.message);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (window.confirm("Вы уверены, что хотите навсегда удалить этого пользователя из базы данных?")) {
      try {
        await deleteDoc(doc(db, 'users', userId));
        triggerToast("Пользователь успешно удален.");
      } catch (err) {
        alert("Ошибка при удалении пользователя: " + err.message);
      }
    }
  };

  // ----- PRODUCT MANAGEMENT HANDLERS -----
  const handleOpenEditProduct = (p) => {
    setEditingProduct(p);
    setEditName(p.name);
    setEditPrice(p.originalPrice ? p.originalPrice.toString() : p.price.toString());
    setEditCurrency(p.originalCurrency || 'KZT');
    setEditDiscount(p.discount ? p.discount.toString() : '0');
    setEditStock(p.stock.toString());
    setEditCategory(p.category);
    setEditImageUrl(p.imageUrl || '');
    setEditDescription(p.description || '');
  };

  const handleUpdateProduct = async (e) => {
    e.preventDefault();
    if (!editingProduct) return;

    try {
      const inputPrice = parseFloat(editPrice);
      let priceInKzt = inputPrice;
      if (editCurrency === 'USD') {
        priceInKzt = inputPrice * 470;
      } else if (editCurrency === 'RUB') {
        priceInKzt = inputPrice * 5.2;
      }

      const changes = [];
      if (editingProduct.name !== editName) {
        changes.push(`название (было: "${editingProduct.name}", стало: "${editName}")`);
      }
      
      const oldPriceText = editingProduct.originalPrice 
        ? `${editingProduct.originalPrice} ${editingProduct.originalCurrency || 'KZT'}`
        : `${editingProduct.price} KZT`;
      const newPriceText = `${inputPrice} ${editCurrency}`;
      if (editingProduct.price !== priceInKzt) {
        changes.push(`цена (была: ${oldPriceText}, стала: ${newPriceText})`);
      }
      
      const oldDiscount = editingProduct.discount || 0;
      const newDiscount = editDiscount ? parseInt(editDiscount) : 0;
      if (oldDiscount !== newDiscount) {
        changes.push(`скидка (была: ${oldDiscount}%, стала: ${newDiscount}%)`);
      }
      
      const oldStock = editingProduct.stock || 0;
      const newStock = parseInt(editStock);
      if (oldStock !== newStock) {
        changes.push(`на складе (было: ${oldStock} шт, стало: ${newStock} шт)`);
      }
      
      if (editingProduct.category !== editCategory) {
        changes.push(`категория (была: "${editingProduct.category}", стала: "${editCategory}")`);
      }
      
      if ((editingProduct.description || '') !== (editDescription || '')) {
        changes.push(`описание изменено`);
      }
      
      if ((editingProduct.imageUrl || '') !== (editImageUrl || '')) {
        changes.push(`изображение изменено`);
      }

      await updateDoc(doc(db, 'products', editingProduct.id), {
        name: editName,
        price: priceInKzt,
        originalPrice: inputPrice,
        originalCurrency: editCurrency,
        discount: newDiscount,
        stock: newStock,
        category: editCategory,
        imageUrl: editImageUrl || null,
        description: editDescription
      });

      if (changes.length > 0 && editingProduct.sellerId && editingProduct.sellerId !== 'sulpak-official') {
        const changesText = changes.join(', ');
        await addDoc(collection(db, 'notifications'), {
          recipientId: editingProduct.sellerId,
          title: '📝 Товар отредактирован администратором',
          message: `Администратор изменил параметры вашего товара "${editingProduct.name}". Изменения: ${changesText}.`,
          createdAt: new Date().toISOString(),
          read: false
        });
      }

      triggerToast("Товар успешно отредактирован!");
      setEditingProduct(null);
    } catch (err) {
      alert("Не удалось обновить товар: " + err.message);
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (window.confirm("Вы уверены, что хотите удалить этот товар из каталога платформы?")) {
      try {
        const prod = products.find(p => p.id === productId);
        await deleteDoc(doc(db, 'products', productId));
        
        if (prod && prod.sellerId && prod.sellerId !== 'sulpak-official') {
          await addDoc(collection(db, 'notifications'), {
            recipientId: prod.sellerId,
            title: '❌ Товар удален',
            message: `Администратор удалил ваш товар "${prod.name}" с платформы.`,
            createdAt: new Date().toISOString(),
            read: false
          });
        }
        triggerToast("Товар успешно удален.");
      } catch (err) {
        alert("Не удалось удалить товар: " + err.message);
      }
    }
  };

  const handleApproveProduct = async (productId) => {
    try {
      const prod = products.find(p => p.id === productId);
      await updateDoc(doc(db, 'products', productId), { approved: true });
      
      if (prod && prod.sellerId && prod.sellerId !== 'sulpak-official') {
        await addDoc(collection(db, 'notifications'), {
          recipientId: prod.sellerId,
          title: '✅ Товар одобрен',
          message: `Администратор одобрил ваш товар "${prod.name}". Теперь он опубликован на платформе!`,
          createdAt: new Date().toISOString(),
          read: false
        });
      }
      triggerToast("Товар успешно одобрен и опубликован!");
    } catch (err) {
      alert("Не удалось одобрить товар: " + err.message);
    }
  };

  // ----- REVIEW MANAGEMENT HANDLERS -----
  const handleOpenEditReview = (r) => {
    setEditingReview(r);
    setEditReviewRating(r.rating);
    setEditReviewComment(r.comment);
  };

  const handleUpdateReview = async (e) => {
    e.preventDefault();
    if (!editingReview) return;

    try {
      const reviewRef = doc(db, 'reviews', editingReview.id);
      await updateDoc(reviewRef, {
        rating: parseInt(editReviewRating),
        comment: editReviewComment.trim()
      });

      // Recalculate average rating
      const q = query(collection(db, 'reviews'), where('productId', '==', editingReview.productId));
      const snapshot = await getDocs(q);
      const allReviews = [];
      snapshot.forEach(docSnap => {
        if (docSnap.id === editingReview.id) {
          allReviews.push({ rating: parseInt(editReviewRating) });
        } else {
          allReviews.push(docSnap.data());
        }
      });

      const totalRating = allReviews.reduce((sum, r) => sum + r.rating, 0);
      const avgRating = allReviews.length > 0 ? parseFloat((totalRating / allReviews.length).toFixed(1)) : 0;

      await updateDoc(doc(db, 'products', editingReview.productId), {
        rating: avgRating,
        ratingCount: allReviews.length
      });

      triggerToast("Отзыв успешно отредактирован!");
      setEditingReview(null);
    } catch (err) {
      alert("Не удалось обновить отзыв: " + err.message);
    }
  };

  const handleDeleteReview = async (review) => {
    if (window.confirm("Вы уверены, что хотите удалить этот отзыв?")) {
      try {
        await deleteDoc(doc(db, 'reviews', review.id));

        // Recalculate average rating
        const q = query(collection(db, 'reviews'), where('productId', '==', review.productId));
        const snapshot = await getDocs(q);
        const allReviews = [];
        snapshot.forEach(docSnap => {
          if (docSnap.id !== review.id) {
            allReviews.push(docSnap.data());
          }
        });

        const totalRating = allReviews.reduce((sum, r) => sum + r.rating, 0);
        const avgRating = allReviews.length > 0 ? parseFloat((totalRating / allReviews.length).toFixed(1)) : 0;

        await updateDoc(doc(db, 'products', review.productId), {
          rating: avgRating,
          ratingCount: allReviews.length
        });

        triggerToast("Отзыв успешно удален.");
      } catch (err) {
        alert("Не удалось удалить отзыв: " + err.message);
      }
    }
  };

  const handleAdminReplySubmit = async (reviewId) => {
    const text = replyText[reviewId];
    if (!text || !text.trim()) {
      alert("Пожалуйста, введите текст ответа!");
      return;
    }

    setReplySubmitting(true);
    try {
      await updateDoc(doc(db, 'reviews', reviewId), {
        sellerReply: `[Администратор]: ${text.trim()}`,
        replyCreatedAt: new Date().toISOString()
      });
      setReplyText(prev => ({ ...prev, [reviewId]: '' }));
      setReplyingToReviewId(null);
      triggerToast("Официальный ответ сохранен!");
    } catch (err) {
      alert("Ошибка при сохранении ответа: " + err.message);
    } finally {
      setReplySubmitting(false);
    }
  };

  // ----- ORDER MANAGEMENT HANDLERS -----
  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), { status: newStatus });
      triggerToast("Статус заказа успешно изменен.");
    } catch (err) {
      alert("Не удалось обновить статус заказа: " + err.message);
    }
  };

  // ----- REAL-TIME CHAT SEND HANDLER -----
  const handleSendAdminMessage = async (e) => {
    e.preventDefault();
    if (!adminMessageText.trim() || !selectedChatId) return;

    const messageText = adminMessageText.trim();
    setAdminMessageText('');

    try {
      const messagesRef = collection(db, 'chats', selectedChatId, 'messages');
      await addDoc(messagesRef, {
        senderId: user.uid,
        senderName: user.name || 'Администратор',
        text: messageText,
        createdAt: new Date().toISOString()
      });

      // Update parent metadata
      const chatRef = doc(db, 'chats', selectedChatId);
      await updateDoc(chatRef, {
        lastMessage: messageText,
        lastMessageSender: user.uid,
        lastMessageAt: new Date().toISOString(),
        unreadByUser: true,
        unreadByAdmin: false
      });
    } catch (err) {
      console.error("Error sending chat message:", err);
      alert("Не удалось отправить сообщение: " + err.message);
    }
  };

  const handleStartChatWithUser = async (targetUser) => {
    try {
      const chatRef = doc(db, 'chats', targetUser.uid);
      await setDoc(chatRef, {
        userId: targetUser.uid,
        userName: targetUser.name || targetUser.email,
        userEmail: targetUser.email,
        userRole: targetUser.role,
        lastMessage: 'Диалог начат администратором',
        lastMessageSender: user.uid,
        lastMessageAt: new Date().toISOString(),
        unreadByUser: false,
        unreadByAdmin: false
      }, { merge: true });

      setSelectedChatId(targetUser.uid);
      setActiveTab('messages');
    } catch (err) {
      console.error("Error starting chat with user:", err);
      alert("Не удалось начать диалог: " + err.message);
    }
  };

  // ----- FILTER CALCULATIONS -----
  const totalRevenue = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const pendingSellers = users.filter(u => u.role === 'seller' && !u.approved);

  // Filtered lists
  const filteredUsers = users.filter(u => {
    const matchesSearch = u.name?.toLowerCase().includes(userSearch.toLowerCase()) || 
                          u.email?.toLowerCase().includes(userSearch.toLowerCase());
    const matchesRole = userRoleFilter === 'All' || u.role === userRoleFilter;
    return matchesSearch && matchesRole;
  });

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name?.toLowerCase().includes(productSearch.toLowerCase()) || 
                          p.description?.toLowerCase().includes(productSearch.toLowerCase()) ||
                          p.sellerName?.toLowerCase().includes(productSearch.toLowerCase());
    const matchesCategory = productCategoryFilter === 'All' || p.category === productCategoryFilter;
    return matchesSearch && matchesCategory;
  });

  const filteredReviews = reviews.filter(r => {
    const matchesSearch = r.productName?.toLowerCase().includes(reviewSearch.toLowerCase()) || 
                          r.buyerName?.toLowerCase().includes(reviewSearch.toLowerCase()) ||
                          r.comment?.toLowerCase().includes(reviewSearch.toLowerCase());
    const matchesRating = reviewRatingFilter === 'All' || r.rating.toString() === reviewRatingFilter;
    return matchesSearch && matchesRating;
  });

  const filteredOrders = orders.filter(o => {
    const matchesSearch = o.id?.toLowerCase().includes(orderSearch.toLowerCase()) ||
                          o.buyerName?.toLowerCase().includes(orderSearch.toLowerCase()) ||
                          o.buyerEmail?.toLowerCase().includes(orderSearch.toLowerCase());
    const matchesStatus = orderStatusFilter === 'All' || o.status === orderStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const isUserBanned = (userId) => {
    const u = users.find(usr => usr.uid === userId);
    return u ? !!u.isBanned : false;
  };

  const normalChats = chats.filter(c => {
    const banned = isUserBanned(c.userId || c.id);
    const matchesSearch = c.userName?.toLowerCase().includes(chatSearch.toLowerCase()) ||
                          c.userEmail?.toLowerCase().includes(chatSearch.toLowerCase());
    return !banned && matchesSearch;
  });

  const bannedChats = chats.filter(c => {
    const banned = isUserBanned(c.userId || c.id);
    const matchesSearch = c.userName?.toLowerCase().includes(chatSearch.toLowerCase()) ||
                          c.userEmail?.toLowerCase().includes(chatSearch.toLowerCase());
    return banned && matchesSearch;
  });

  const selectedChatInfo = chats.find(c => c.id === selectedChatId);

  // Render Star Helper
  const renderStars = (rating) => {
    return (
      <div style={{ display: 'flex', gap: '2px', color: '#ffc107' }}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={13}
            fill={star <= rating ? '#ffc107' : 'none'}
            stroke={star <= rating ? '#ffc107' : '#d1d5db'}
          />
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 'calc(100vh - 75px)', backgroundColor: '#f7f9f6' }}>
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="container animate-fade" style={{ padding: '40px 20px', minHeight: 'calc(100vh - 75px)' }}>
      {/* Toast Alert */}
      {successMsg && (
        <div style={{
          position: 'fixed',
          bottom: '30px',
          right: '30px',
          backgroundColor: 'var(--primary)',
          color: '#ffffff',
          padding: '16px 24px',
          borderRadius: 'var(--radius-md)',
          boxShadow: 'var(--shadow-lg)',
          zIndex: 10000,
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          animation: 'fadeIn var(--transition-fast)'
        }}>
          <Check size={20} />
          {successMsg}
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', flexWrap: 'wrap', gap: '15px' }}>
        <div>
          <h2 style={{ fontSize: '1.8rem', fontWeight: 800, margin: 0 }}>Панель Администратора</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>
            Модерация продавцов, товаров, отзывов, контроль ролей пользователей и чат поддержки.
          </p>
        </div>
        <span className="badge badge-danger" style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', borderRadius: '20px', fontSize: '0.82rem' }}>
          <Shield size={14} /> Администратор: {user.name}
        </span>
      </div>

      {/* Tab Selector */}
      <div style={{
        display: 'flex',
        borderBottom: '1px solid var(--border-color)',
        marginBottom: '30px',
        gap: '10px',
        overflowX: 'auto',
        paddingBottom: '2px'
      }}>
        {[
          { id: 'overview', label: '📊 Обзор', icon: <Layers size={16} /> },
          { id: 'users', label: '👤 Пользователи', icon: <Users size={16} /> },
          { id: 'moderation', label: '🛡️ Модерация', icon: <CheckSquare size={16} /> },
          { id: 'products', label: '📦 Все Товары', icon: <Package size={16} /> },
          { id: 'reviews', label: '💬 Отзывы', icon: <MessageSquare size={16} /> },
          { id: 'orders', label: '📋 Заказы', icon: <ShoppingBag size={16} /> },
          { id: 'messages', label: '✉️ Сообщения', icon: <MessageSquare size={16} /> },
          { id: 'banned-support', label: '🚫 Бан-Поддержка', icon: <Ban size={16} /> }
        ].map(tab => {
          const pendingProductsCount = products.filter(p => p.approved === false).length;
          const hasUnread = tab.id === 'messages' && chats.some(c => c.unreadByAdmin && !isUserBanned(c.userId || c.id));
          const hasBannedUnread = tab.id === 'banned-support' && chats.some(c => c.unreadByAdmin && isUserBanned(c.userId || c.id));
          const hasPending = tab.id === 'moderation' && pendingProductsCount > 0;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 20px',
                border: 'none',
                background: 'none',
                borderBottom: activeTab === tab.id ? '3px solid var(--primary)' : '3px solid transparent',
                color: activeTab === tab.id ? 'var(--primary)' : 'var(--text-muted)',
                fontWeight: 700,
                fontSize: '0.95rem',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                position: 'relative',
                transition: 'all var(--transition-fast)'
              }}
            >
              {tab.icon}
              {tab.label.split(' ')[1]}
              {hasUnread && (
                <span style={{
                  position: 'absolute',
                  top: '6px',
                  right: '6px',
                  width: '8px',
                  height: '8px',
                  backgroundColor: 'var(--accent-red)',
                  borderRadius: '50%'
                }}></span>
              )}
              {hasBannedUnread && (
                <span style={{
                  position: 'absolute',
                  top: '6px',
                  right: '6px',
                  width: '8px',
                  height: '8px',
                  backgroundColor: 'var(--accent-red)',
                  borderRadius: '50%'
                }}></span>
              )}
              {hasPending && (
                <span style={{
                  position: 'absolute',
                  top: '3px',
                  right: '3px',
                  backgroundColor: 'var(--accent-red)',
                  color: '#ffffff',
                  fontSize: '0.62rem',
                  fontWeight: 800,
                  padding: '1px 5px',
                  borderRadius: '10px',
                  minWidth: '15px',
                  textAlign: 'center'
                }}>{pendingProductsCount}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* --------------------- TAB 1: OVERVIEW --------------------- */}
      {activeTab === 'overview' && (
        <div className="animate-fade">
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '20px',
            marginBottom: '40px'
          }}>
            <div className="card" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '15px', backgroundColor: '#ffffff' }}>
              <div style={{ padding: '12px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
                <DollarSign size={24} />
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block' }}>Оборот платформы</span>
                <strong style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--primary)' }}>
                  {formatPrice(totalRevenue)}
                </strong>
              </div>
            </div>

            <div className="card" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '15px', backgroundColor: '#ffffff' }}>
              <div style={{ padding: '12px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
                <Users size={24} />
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block' }}>Пользователей всего</span>
                <strong style={{ fontSize: '1.3rem', fontWeight: 800 }}>
                  {users.length}
                </strong>
              </div>
            </div>

            <div className="card" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '15px', backgroundColor: '#ffffff' }}>
              <div style={{ padding: '12px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
                <Layers size={24} />
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block' }}>Товаров в каталоге</span>
                <strong style={{ fontSize: '1.3rem', fontWeight: 800 }}>
                  {products.length}
                </strong>
              </div>
            </div>

            <div className="card" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '15px', backgroundColor: '#ffffff' }}>
              <div style={{ padding: '12px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
                <MessageSquare size={24} />
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block' }}>Отзывов написано</span>
                <strong style={{ fontSize: '1.3rem', fontWeight: 800 }}>
                  {reviews.length}
                </strong>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '30px', alignItems: 'start' }}>
            <div className="card" style={{ padding: '24px', backgroundColor: '#ffffff' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-red)' }}>
                <ShieldAlert size={20} /> Заявки продавцов ({pendingSellers.length})
              </h3>
              {pendingSellers.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '30px 10px' }}>
                  Нет новых заявок на модерацию. Все продавцы подтверждены.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  {pendingSellers.map((seller) => (
                    <div key={seller.uid} style={{
                      padding: '16px',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--bg-color)'
                    }}>
                      <h4 style={{ fontSize: '0.9rem', fontWeight: 700, margin: '0 0 4px 0' }}>{seller.name}</h4>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '12px' }}>{seller.email}</p>
                      <div style={{ display: 'flex', gap: '10px' }}>
                        <button 
                          className="btn btn-primary" 
                          style={{ padding: '6px 12px', fontSize: '0.75rem', flex: 1, height: '32px' }}
                          onClick={() => handleApproveSeller(seller.uid)}
                        >
                          <Check size={14} /> Одобрить
                        </button>
                        <button 
                          className="btn btn-danger" 
                          style={{ padding: '6px 12px', fontSize: '0.75rem', flex: 1, height: '32px' }}
                          onClick={() => handleRejectSeller(seller.uid)}
                        >
                          <X size={14} /> Отклонить
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card" style={{ padding: '24px', backgroundColor: '#ffffff' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '15px' }}>📜 Быстрый аудит</h3>
              <ul style={{ paddingLeft: '20px', fontSize: '0.88rem', color: 'var(--text-main)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <li>Всего оформлено <strong>{orders.length}</strong> заказов.</li>
                <li>Требуется одобрить <strong>{pendingSellers.length}</strong> новых продавцов.</li>
                <li>Всего товаров в каталоге: <strong>{products.length}</strong> шт.</li>
                <li>Написано отзывов покупателями: <strong>{reviews.length}</strong>.</li>
                <li>Заблокировано пользователей в системе: <strong>{users.filter(u => u.isBanned).length}</strong>.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* --------------------- TAB 2: USERS --------------------- */}
      {activeTab === 'users' && (
        <div className="card animate-fade" style={{ padding: '24px', backgroundColor: '#ffffff' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '20px' }}>
            Управление пользователями ({filteredUsers.length})
          </h3>

          {/* Search and filter controls */}
          <div style={{ display: 'flex', gap: '15px', marginBottom: '20px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
              <Search size={18} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Поиск по имени или email..."
                className="form-input"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                style={{ paddingLeft: '40px' }}
              />
            </div>
            <div style={{ width: '180px' }}>
              <select
                className="form-select"
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
              >
                <option value="All">Все роли</option>
                <option value="buyer">Покупатели</option>
                <option value="seller">Продавцы</option>
                <option value="admin">Администраторы</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '600px', overflowY: 'auto', paddingRight: '5px' }}>
            {filteredUsers.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '30px 10px' }}>
                Пользователи с такими параметрами не найдены.
              </p>
            ) : (
              filteredUsers.map((u) => (
                <div key={u.uid} style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '16px',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: u.isBanned ? 'var(--accent-red-light)' : 'var(--bg-color)',
                  flexWrap: 'wrap',
                  gap: '15px'
                }}>
                  <div>
                    <h4 style={{ fontSize: '0.92rem', fontWeight: 700, margin: '0 0 2px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {u.name} {u.uid === user.uid && <span style={{ color: 'var(--accent-red)', fontSize: '0.75rem' }}>(Вы)</span>}
                      {u.isBanned && <span className="badge badge-danger" style={{ fontSize: '0.65rem', padding: '2px 6px' }}>Забанен</span>}
                    </h4>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block' }}>{u.email}</span>
                    {u.isBanned && u.banReason && (
                      <span style={{ fontSize: '0.74rem', color: 'var(--accent-red)', marginTop: '4px', display: 'block' }}>
                        Причина: <strong>{u.banReason}</strong>
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    {u.role === 'seller' && !u.approved && (
                      <span className="badge badge-danger" style={{ fontSize: '0.65rem' }}>Ожидает активации</span>
                    )}

                    <button
                      className="btn btn-secondary"
                      onClick={() => handleStartChatWithUser(u)}
                      disabled={u.uid === user.uid}
                      style={{
                        padding: '6px 12px',
                        fontSize: '0.75rem',
                        borderRadius: 'var(--radius-sm)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        height: '32px'
                      }}
                    >
                      <MessageSquare size={14} /> Написать
                    </button>

                    <select 
                      className="form-select" 
                      value={u.role}
                      disabled={u.uid === user.uid}
                      onChange={(e) => handleChangeRole(u.uid, e.target.value)}
                      style={{
                        width: '135px',
                        padding: '6px 10px',
                        fontSize: '0.78rem',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: '#ffffff',
                        height: '32px'
                      }}
                    >
                      <option value="buyer">Покупатель</option>
                      <option value="seller">Продавец</option>
                      <option value="admin">Администратор</option>
                    </select>

                    <button
                      className="btn"
                      disabled={u.uid === user.uid}
                      onClick={() => {
                        if (u.isBanned) {
                          handleToggleBlockUser(u.uid, true);
                        } else {
                          setBanningUser(u);
                          setBanReasonText('');
                        }
                      }}
                      style={{
                        padding: '6px 12px',
                        fontSize: '0.75rem',
                        backgroundColor: u.isBanned ? '#e0e0e0' : 'var(--accent-red-light)',
                        color: u.isBanned ? '#424242' : 'var(--accent-red)',
                        border: '1px solid transparent',
                        borderRadius: 'var(--radius-sm)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        height: '32px'
                      }}
                    >
                      {u.isBanned ? <Unlock size={14} /> : <Ban size={14} />}
                      {u.isBanned ? "Разбанить" : "Забанить"}
                    </button>

                    <button
                      className="btn btn-danger"
                      disabled={u.uid === user.uid}
                      onClick={() => handleDeleteUser(u.uid)}
                      style={{
                        padding: '6px 12px',
                        fontSize: '0.75rem',
                        borderRadius: 'var(--radius-sm)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        height: '32px'
                      }}
                    >
                      <Trash2 size={14} /> Удалить
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* --------------------- TAB: MODERATION --------------------- */}
      {activeTab === 'moderation' && (
        <div className="card animate-fade" style={{ padding: '24px', backgroundColor: '#ffffff' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>
              Модерация новых товаров ({products.filter(p => p.approved === false).length})
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {products.filter(p => p.approved === false).length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '50px 20px',
                color: 'var(--text-muted)'
              }}>
                <CheckCircle2 size={48} style={{ color: 'var(--primary)', marginBottom: '15px' }} />
                <h4 style={{ margin: '0 0 8px 0', fontSize: '1.1rem', fontWeight: 700 }}>Все товары проверены</h4>
                <p style={{ fontSize: '0.86rem', margin: 0 }}>На платформе нет новых товаров, ожидающих одобрения.</p>
              </div>
            ) : (
              products.filter(p => p.approved === false).map((p) => (
                <div key={p.id} style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '16px',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--bg-color)',
                  gap: '20px',
                  flexWrap: 'wrap'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1, minWidth: '280px' }}>
                    <div style={{ 
                      width: '80px', 
                      height: '80px', 
                      borderRadius: 'var(--radius-md)', 
                      backgroundColor: '#e5e7eb',
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      backgroundImage: p.imageUrl ? `url(${p.imageUrl})` : 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '2rem',
                      flexShrink: 0
                    }}>
                      {!p.imageUrl && '📦'}
                    </div>
                    <div>
                      <span className="badge" style={{ fontSize: '0.62rem', padding: '2px 8px', textTransform: 'none', backgroundColor: 'var(--accent-red-light)', color: 'var(--accent-red)', border: '1px solid currentColor', marginBottom: '6px' }}>⏳ Ожидает модерации</span>
                      <h4 style={{ fontSize: '0.98rem', fontWeight: 800, margin: '0 0 6px 0', lineHeight: 1.3 }}>{p.name}</h4>
                      
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', color: 'var(--text-muted)', flexWrap: 'wrap', marginBottom: '6px' }}>
                        <span>Категория: <strong>{p.category}</strong></span>
                        <span>|</span>
                        <span>Продавец: <strong>{p.sellerName || 'Неизвестен'}</strong></span>
                        <span>|</span>
                        <span>Остаток: <strong>{p.stock} шт</strong></span>
                      </div>
                      
                      {p.description && (
                        <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {p.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '20px', justifyContent: 'space-between', width: '100%', maxWidth: '300px' }}>
                    <div style={{ textAlign: 'left' }}>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block' }}>Цена продажи:</span>
                      <strong style={{ fontSize: '1.15rem', color: 'var(--primary)' }}>
                        {formatPrice(p.price * (1 - (p.discount || 0) / 100))}
                      </strong>
                      {p.discount > 0 && (
                        <span style={{ fontSize: '0.78rem', textDecoration: 'line-through', color: 'var(--text-muted)', display: 'block' }}>
                          {formatPrice(p.price)} (-{p.discount}%)
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        className="btn btn-primary"
                        onClick={() => handleApproveProduct(p.id)}
                        style={{ padding: '8px 16px', fontSize: '0.8rem', height: '36px', display: 'flex', alignItems: 'center', gap: '6px' }}
                      >
                        <Check size={14} /> Одобрить
                      </button>
                      <button
                        className="btn btn-danger"
                        onClick={() => handleDeleteProduct(p.id)}
                        style={{ padding: '8px 16px', fontSize: '0.8rem', height: '36px', display: 'flex', alignItems: 'center', gap: '6px' }}
                      >
                        <X size={14} /> Отклонить
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* --------------------- TAB 3: PRODUCTS --------------------- */}
      {activeTab === 'products' && (
        <div className="card animate-fade" style={{ padding: '24px', backgroundColor: '#ffffff' }}>
          <div style={{ display: 'flex', justify: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>
              Каталог товаров платформы ({filteredProducts.length})
            </h3>
          </div>

          {/* Search and filters */}
          <div style={{ display: 'flex', gap: '15px', marginBottom: '20px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
              <Search size={18} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Поиск по названию, описанию или продавцу..."
                className="form-input"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                style={{ paddingLeft: '40px' }}
              />
            </div>
            <div style={{ width: '180px' }}>
              <select
                className="form-select"
                value={productCategoryFilter}
                onChange={(e) => setProductCategoryFilter(e.target.value)}
              >
                <option value="All">Все категории</option>
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          {/* Product grid / list */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '600px', overflowY: 'auto', paddingRight: '5px' }}>
            {filteredProducts.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '30px 10px' }}>
                Товары не найдены.
              </p>
            ) : (
              filteredProducts.map((p) => (
                <div key={p.id} style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 16px',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--bg-color)',
                  gap: '15px',
                  flexWrap: 'wrap'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '15px', flex: 1 }}>
                    <div style={{ 
                      width: '60px', 
                      height: '60px', 
                      borderRadius: 'var(--radius-sm)', 
                      backgroundColor: '#e5e7eb',
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      backgroundImage: p.imageUrl ? `url(${p.imageUrl})` : 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.5rem'
                    }}>
                      {!p.imageUrl && '📦'}
                    </div>
                    <div>
                      <h4 style={{ fontSize: '0.9rem', fontWeight: 700, margin: '0 0 3px 0' }}>{p.name}</h4>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.76rem', color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                        <span>Категория: <strong>{p.category}</strong></span>
                        <span>|</span>
                        <span>Продавец: <strong>{p.sellerName || 'Неизвестен'}</strong></span>
                        <span>|</span>
                        <span>На складе: <strong style={{ color: p.stock <= 2 ? 'var(--accent-red)' : 'inherit' }}>{p.stock} шт</strong></span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px', flexWrap: 'wrap' }}>
                        {renderStars(p.rating || 0)}
                        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>({p.ratingCount || 0})</span>
                        <span>•</span>
                        {p.approved === false ? (
                          <span className="badge" style={{ fontSize: '0.62rem', padding: '2px 8px', textTransform: 'none', backgroundColor: 'var(--accent-red-light)', color: 'var(--accent-red)', border: '1px solid currentColor' }}>Ожидает модерации</span>
                        ) : (
                          <span className="badge" style={{ fontSize: '0.62rem', padding: '2px 8px', textTransform: 'none', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', border: '1px solid currentColor' }}>Одобрен</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                    <div style={{ textAlign: 'right' }}>
                      <strong style={{ fontSize: '1.05rem', color: 'var(--primary)', display: 'block' }}>
                        {formatPrice(p.price * (1 - (p.discount || 0) / 100))}
                      </strong>
                      {p.discount > 0 && (
                        <span style={{ fontSize: '0.75rem', textDecoration: 'line-through', color: 'var(--text-muted)' }}>
                          {formatPrice(p.price)}
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <button
                        className="btn btn-secondary"
                        onClick={() => handleOpenEditProduct(p)}
                        style={{ padding: '6px 12px', fontSize: '0.75rem', height: '32px' }}
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        className="btn btn-danger"
                        onClick={() => handleDeleteProduct(p.id)}
                        style={{ padding: '6px 12px', fontSize: '0.75rem', height: '32px' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* --------------------- TAB 4: REVIEWS --------------------- */}
      {activeTab === 'reviews' && (
        <div className="card animate-fade" style={{ padding: '24px', backgroundColor: '#ffffff' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '20px' }}>
            Все отзывы покупателей ({filteredReviews.length})
          </h3>

          {/* Search and filters */}
          <div style={{ display: 'flex', gap: '15px', marginBottom: '20px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
              <Search size={18} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Поиск по отзыву, товару, покупателю..."
                className="form-input"
                value={reviewSearch}
                onChange={(e) => setReviewSearch(e.target.value)}
                style={{ paddingLeft: '40px' }}
              />
            </div>
            <div style={{ width: '180px' }}>
              <select
                className="form-select"
                value={reviewRatingFilter}
                onChange={(e) => setReviewRatingFilter(e.target.value)}
              >
                <option value="All">Все оценки</option>
                <option value="5">⭐⭐⭐⭐⭐ (5)</option>
                <option value="4">⭐⭐⭐⭐ (4)</option>
                <option value="3">⭐⭐⭐ (3)</option>
                <option value="2">⭐⭐ (2)</option>
                <option value="1">⭐ (1)</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', maxHeight: '600px', overflowY: 'auto', paddingRight: '5px' }}>
            {filteredReviews.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '30px 10px' }}>
                Отзывы не найдены.
              </p>
            ) : (
              filteredReviews.map((r) => {
                const prod = products.find(p => p.id === r.productId);
                return (
                  <div key={r.id} style={{
                    padding: '16px',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-color)'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px', marginBottom: '8px' }}>
                      <div>
                        <strong style={{ fontSize: '0.88rem', color: 'var(--text-main)' }}>{r.buyerName}</strong>
                        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginLeft: '10px' }}>
                          {new Date(r.createdAt).toLocaleDateString('ru-RU')}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px' }}>
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Товар: <strong>{r.productName}</strong></span>
                          <span>•</span>
                          {renderStars(r.rating)}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          className="btn btn-secondary"
                          onClick={() => handleOpenEditReview(r)}
                          style={{ padding: '4px 8px', fontSize: '0.7rem', height: '28px' }}
                        >
                          Редактировать
                        </button>
                        <button
                          className="btn btn-danger"
                          onClick={() => handleDeleteReview(r)}
                          style={{ padding: '4px 8px', fontSize: '0.7rem', height: '28px' }}
                        >
                          Удалить
                        </button>
                      </div>
                    </div>

                    {prod && (
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '10px 14px',
                        backgroundColor: '#ffffff',
                        border: '1px solid var(--border-color)',
                        borderRadius: 'var(--radius-md)',
                        marginTop: '8px',
                        marginBottom: '8px',
                        boxShadow: 'var(--shadow-sm)'
                      }}>
                        <div style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: '#e5e7eb',
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                          backgroundImage: prod.imageUrl ? `url(${prod.imageUrl})` : 'none',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1.2rem',
                          flexShrink: 0
                        }}>
                          {!prod.imageUrl && '📦'}
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {prod.name}
                          </div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                            Категория: <strong>{prod.category}</strong> • Цена: <strong style={{ color: 'var(--primary)' }}>{formatPrice(prod.price)}</strong> • Продавец: <strong>{prod.sellerName || 'Неизвестен'}</strong>
                          </div>
                        </div>
                      </div>
                    )}

                    <p style={{ fontSize: '0.86rem', color: '#374151', margin: '8px 0', lineHeight: '1.4', fontStyle: 'italic' }}>
                      "{r.comment}"
                    </p>

                  {/* Seller reply */}
                  {r.sellerReply ? (
                    <div style={{
                      backgroundColor: 'var(--primary-light)',
                      borderLeft: '3px solid var(--primary)',
                      padding: '10px 14px',
                      borderRadius: 'var(--radius-sm)',
                      marginTop: '8px',
                      display: 'flex',
                      gap: '8px',
                      alignItems: 'flex-start'
                    }}>
                      <CornerDownRight size={16} style={{ color: 'var(--primary)', marginTop: '2px', flexShrink: 0 }} />
                      <div style={{ fontSize: '0.8rem' }}>
                        <strong>Ответ:</strong> <span style={{ color: '#374151' }}>{r.sellerReply}</span>
                        <button
                          className="btn-text"
                          onClick={() => {
                            setReplyingToReviewId(r.id);
                            setReplyText(prev => ({ ...prev, [r.id]: r.sellerReply.replace(/^\[Администратор\]:\s*/, '') }));
                          }}
                          style={{ marginLeft: '10px', fontSize: '0.72rem', color: 'var(--primary)', fontWeight: 600, cursor: 'pointer' }}
                        >
                          Изменить ответ
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ marginTop: '5px' }}>
                      {replyingToReviewId === r.id ? (
                        <div style={{ display: 'flex', gap: '8px', marginTop: '8px', alignItems: 'center' }}>
                          <input
                            type="text"
                            placeholder="Напишите официальный ответ от администрации..."
                            className="form-input"
                            value={replyText[r.id] || ''}
                            onChange={(e) => setReplyText(prev => ({ ...prev, [r.id]: e.target.value }))}
                            style={{ height: '32px', fontSize: '0.8rem', padding: '6px 12px' }}
                          />
                          <button
                            className="btn btn-primary"
                            onClick={() => handleAdminReplySubmit(r.id)}
                            disabled={replySubmitting}
                            style={{ height: '32px', padding: '0 12px', fontSize: '0.75rem', whiteSpace: 'nowrap' }}
                          >
                            Отправить
                          </button>
                          <button
                            className="btn btn-secondary"
                            onClick={() => setReplyingToReviewId(null)}
                            style={{ height: '32px', padding: '0 12px', fontSize: '0.75rem' }}
                          >
                            Отмена
                          </button>
                        </div>
                      ) : (
                        <button
                          className="btn-text"
                          onClick={() => setReplyingToReviewId(r.id)}
                          style={{ fontSize: '0.74rem', color: 'var(--primary)', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '3px', marginTop: '6px' }}
                        >
                          <CornerDownRight size={12} /> Ответить официально
                        </button>
                      )}
                    </div>
                  )}

                  {/* Inline reply edit */}
                  {replyingToReviewId === r.id && r.sellerReply && (
                    <div style={{ display: 'flex', gap: '8px', marginTop: '8px', alignItems: 'center' }}>
                      <input
                        type="text"
                        placeholder="Отредактируйте ответ..."
                        className="form-input"
                        value={replyText[r.id] || ''}
                        onChange={(e) => setReplyText(prev => ({ ...prev, [r.id]: e.target.value }))}
                        style={{ height: '32px', fontSize: '0.8rem', padding: '6px 12px' }}
                      />
                      <button
                        className="btn btn-primary"
                        onClick={() => handleAdminReplySubmit(r.id)}
                        disabled={replySubmitting}
                        style={{ height: '32px', padding: '0 12px', fontSize: '0.75rem', whiteSpace: 'nowrap' }}
                      >
                        Сохранить
                      </button>
                      <button
                        className="btn btn-secondary"
                        onClick={() => setReplyingToReviewId(null)}
                        style={{ height: '32px', padding: '0 12px', fontSize: '0.75rem' }}
                      >
                        Отмена
                      </button>
                    </div>
                  )}

                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* --------------------- TAB 5: ORDERS --------------------- */}
      {activeTab === 'orders' && (
        <div className="card animate-fade" style={{ padding: '24px', backgroundColor: '#ffffff' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '20px' }}>
            Управление заказами ({filteredOrders.length})
          </h3>

          {/* Search and filters */}
          <div style={{ display: 'flex', gap: '15px', marginBottom: '20px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
              <Search size={18} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Поиск по ID заказа, покупателю или email..."
                className="form-input"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                style={{ paddingLeft: '40px' }}
              />
            </div>
            <div style={{ width: '180px' }}>
              <select
                className="form-select"
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
              >
                <option value="All">Все статусы</option>
                <option value="Pending">⏳ В обработке</option>
                <option value="Confirmed">📦 Подтвержден</option>
                <option value="Shipped">🚚 Отправлен</option>
                <option value="Delivered">✅ Доставлен</option>
                <option value="Cancelled">❌ Отменен</option>
              </select>
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '30px 10px' }}>
              Заказы не найдены.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', maxHeight: '600px', overflowY: 'auto', paddingRight: '5px' }}>
              {filteredOrders.map((order) => (
                <div key={order.id} style={{
                  padding: '16px',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--bg-color)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '15px'
                }}>
                  <div>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '6px' }}>
                      <strong style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>#{order.id.slice(-8).toUpperCase()}</strong>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {new Date(order.createdAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-main)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <div>👤 <strong>Покупатель:</strong> {order.buyerName} ({order.buyerEmail})</div>
                      <div>📦 <strong>Товары:</strong> {order.items.map(i => `${i.name} (${i.quantity} шт)`).join(', ')}</div>
                      <div>💰 <strong>Сумма:</strong> <strong style={{ color: 'var(--primary)' }}>{formatPrice(order.totalAmount)}</strong></div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <select
                      className="form-select"
                      value={order.status}
                      onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)}
                      style={{
                        fontSize: '0.78rem',
                        padding: '6px 10px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--card-bg)',
                        color: 'var(--text-main)',
                        width: '160px',
                        fontWeight: 600
                      }}
                    >
                      <option value="Pending">⏳ В обработке</option>
                      <option value="Confirmed">📦 Подтвержден</option>
                      <option value="Shipped">🚚 Отправлен</option>
                      <option value="Delivered">✅ Доставлен</option>
                      <option value="Cancelled">❌ Отменен</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* --------------------- TAB 6: MESSAGES/CHAT & BANNED SUPPORT --------------------- */}
      {(activeTab === 'messages' || activeTab === 'banned-support') && (
        <div className="card animate-fade" style={{ 
          height: '620px', 
          display: 'flex', 
          backgroundColor: '#ffffff',
          overflow: 'hidden'
        }}>
          {/* Chat list sidebar */}
          <div style={{ 
            width: '300px', 
            borderRight: '1px solid var(--border-color)', 
            display: 'flex', 
            flexDirection: 'column',
            backgroundColor: 'var(--bg-color)'
          }}>
            <div style={{ padding: '15px' }}>
              <div style={{ position: 'relative' }}>
                <Search size={16} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  placeholder="Поиск диалогов..."
                  className="form-input"
                  value={chatSearch}
                  onChange={(e) => setChatSearch(e.target.value)}
                  style={{ 
                    paddingLeft: '32px', 
                    paddingTop: '8px', 
                    paddingBottom: '8px',
                    fontSize: '0.85rem',
                    borderRadius: 'var(--radius-sm)',
                    height: '36px'
                  }}
                />
              </div>
            </div>
            
            <div style={{ flex: 1, overflowY: 'auto' }}>
              {(() => {
                const currentChatsList = activeTab === 'messages' ? normalChats : bannedChats;
                if (currentChatsList.length === 0) {
                  return (
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'center', padding: '20px 10px' }}>
                      Нет диалогов.
                    </p>
                  );
                }
                return currentChatsList.map((c) => {
                  const isActive = selectedChatId === c.id;
                  return (
                    <div
                      key={c.id}
                      onClick={() => setSelectedChatId(c.id)}
                      style={{
                        padding: '12px 16px',
                        borderBottom: '1px solid var(--border-color)',
                        cursor: 'pointer',
                        backgroundColor: isActive ? 'var(--primary-light)' : '#ffffff',
                        transition: 'background var(--transition-fast)',
                        position: 'relative'
                      }}
                      onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.backgroundColor = 'var(--primary-light)'; }}
                      onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.backgroundColor = '#ffffff'; }}
                    >
                      <div style={{ display: 'flex', justify: 'space-between', alignItems: 'baseline', marginBottom: '4px' }}>
                        <span style={{ 
                          fontSize: '0.86rem', 
                          fontWeight: isActive || c.unreadByAdmin ? 700 : 600,
                          color: 'var(--text-main)',
                          maxWidth: '180px',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>
                          {c.userName}
                        </span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          {new Date(c.lastMessageAt || 0).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ 
                          fontSize: '0.78rem', 
                          color: c.unreadByAdmin ? 'var(--text-main)' : 'var(--text-muted)',
                          fontWeight: c.unreadByAdmin ? 600 : 400,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          maxWidth: '200px'
                        }}>
                          {c.lastMessageSender === user.uid ? 'Вы: ' : ''}{c.lastMessage || 'Нет сообщений'}
                        </span>
                        {c.unreadByAdmin && (
                          <span style={{
                            width: '8px',
                            height: '8px',
                            backgroundColor: 'var(--accent-red)',
                            borderRadius: '50%',
                            flexShrink: 0
                          }}></span>
                        )}
                      </div>
                      <span className={`badge ${c.userRole === 'seller' ? 'badge-primary' : 'badge-muted'}`} style={{ 
                        fontSize: '0.62rem', 
                        padding: '2px 6px', 
                        marginTop: '6px',
                        display: 'inline-block'
                      }}>
                        {c.userRole === 'seller' ? 'Продавец' : 'Покупатель'}
                      </span>
                    </div>
                  );
                })
              })()}
            </div>
          </div>

          {/* Active Chat panel */}
          <div style={{ 
            flex: 1, 
            display: 'flex', 
            flexDirection: 'column', 
            backgroundColor: '#ffffff'
          }}>
            {selectedChatId && selectedChatInfo ? (
              <>
                {/* Chat Header */}
                <div style={{ 
                  padding: '16px 24px', 
                  borderBottom: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-color)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700 }}>
                      {selectedChatInfo.userName}
                    </h4>
                    <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {selectedChatInfo.userEmail} • {selectedChatInfo.userRole === 'seller' ? 'Продавец' : 'Покупатель'}
                    </span>
                  </div>
                  
                  <button 
                    className="btn-text" 
                    onClick={() => setSelectedChatId(null)}
                    style={{ display: 'none', padding: '4px' }} /* Responsive placeholder */
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* Messages Area */}
                <div style={{ 
                  flex: 1, 
                  padding: '24px', 
                  overflowY: 'auto', 
                  backgroundColor: '#f9fafb',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}>
                  {chatMessages.length === 0 ? (
                    <div style={{ 
                      flex: 1, 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center', 
                      color: 'var(--text-muted)',
                      fontSize: '0.85rem'
                    }}>
                      История сообщений пуста. Отправьте первое сообщение!
                    </div>
                  ) : (
                    chatMessages.map((m) => {
                      const isMe = m.senderId === user.uid;
                      return (
                        <div 
                          key={m.id}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: isMe ? 'flex-end' : 'flex-start',
                            maxWidth: '70%',
                            alignSelf: isMe ? 'flex-end' : 'flex-start'
                          }}
                        >
                          <div style={{ 
                            padding: '10px 16px', 
                            borderRadius: 'var(--radius-md)', 
                            backgroundColor: isMe ? 'var(--primary)' : '#ffffff', 
                            color: isMe ? '#ffffff' : 'var(--text-main)',
                            border: isMe ? 'none' : '1px solid var(--border-color)',
                            fontSize: '0.86rem',
                            boxShadow: 'var(--shadow-sm)',
                            wordBreak: 'break-word',
                            borderBottomRightRadius: isMe ? '4px' : 'var(--radius-md)',
                            borderBottomLeftRadius: isMe ? 'var(--radius-md)' : '4px'
                          }}>
                            {m.text}
                          </div>
                          <span style={{ 
                            fontSize: '0.68rem', 
                            color: 'var(--text-muted)', 
                            marginTop: '4px',
                            padding: '0 4px'
                          }}>
                            {new Date(m.createdAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Message Input form */}
                <form 
                  onSubmit={handleSendAdminMessage}
                  style={{ 
                    padding: '16px 24px', 
                    borderTop: '1px solid var(--border-color)',
                    display: 'flex',
                    gap: '12px',
                    backgroundColor: '#ffffff'
                  }}
                >
                  <input
                    type="text"
                    placeholder="Напишите сообщение..."
                    className="form-input"
                    value={adminMessageText}
                    onChange={(e) => setAdminMessageText(e.target.value)}
                    style={{ flex: 1, height: '42px', fontSize: '0.9rem' }}
                  />
                  <button 
                    type="submit" 
                    className="btn btn-primary"
                    disabled={!adminMessageText.trim()}
                    style={{ 
                      width: '42px', 
                      height: '42px', 
                      padding: 0,
                      borderRadius: 'var(--radius-md)',
                      flexShrink: 0
                    }}
                  >
                    <Send size={18} />
                  </button>
                </form>
              </>
            ) : (
              <div style={{ 
                flex: 1, 
                display: 'flex', 
                flexDirection: 'column', 
                alignItems: 'center', 
                justifyContent: 'center',
                color: 'var(--text-muted)',
                backgroundColor: '#f9fafb'
              }}>
                <MessageSquare size={48} strokeWidth={1} style={{ marginBottom: '16px', color: 'var(--primary-border)' }} />
                <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-main)' }}>Диалог не выбран</h4>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem' }}>Выберите переписку слева или напишите пользователю из списка.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* --------------------- MODAL: EDIT PRODUCT --------------------- */}
      {editingProduct && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(5px)',
          zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px'
        }} onClick={() => setEditingProduct(null)}>
          <div style={{
            width: '100%', maxWidth: '600px', backgroundColor: '#ffffff',
            borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-xl)',
            maxHeight: '90vh', overflowY: 'auto', padding: '30px'
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>Редактирование товара (Админ)</h3>
              <button className="btn btn-text" style={{ padding: '4px' }} onClick={() => setEditingProduct(null)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdateProduct}>
              <div className="form-group">
                <label className="form-label">Название товара *</label>
                <input type="text" className="form-input" required value={editName} onChange={(e) => setEditName(e.target.value)} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: '15px' }}>
                <div className="form-group">
                  <label className="form-label">Цена *</label>
                  <input type="number" className="form-input" required min="0" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Валюта</label>
                  <select
                    className="form-select"
                    value={editCurrency}
                    onChange={(e) => setEditCurrency(e.target.value)}
                    style={{ height: '42px' }}
                  >
                    <option value="KZT">₸ KZT</option>
                    <option value="USD">$ USD</option>
                    <option value="RUB">₽ RUB</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Скидка (%)</label>
                  <input type="number" className="form-input" min="0" max="99" value={editDiscount} onChange={(e) => setEditDiscount(e.target.value)} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div className="form-group">
                  <label className="form-label">Количество на складе *</label>
                  <input type="number" className="form-input" required min="0" value={editStock} onChange={(e) => setEditStock(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Категория *</label>
                  <select className="form-select" value={editCategory} onChange={(e) => setEditCategory(e.target.value)}>
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Ссылка на изображение</label>
                <input type="url" className="form-input" placeholder="https://example.com/image.jpg" value={editImageUrl} onChange={(e) => setEditImageUrl(e.target.value)} />
              </div>

              <div className="form-group">
                <label className="form-label">Описание товара</label>
                <textarea className="form-input" rows="4" style={{ resize: 'vertical' }} value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
              </div>

              <div style={{ display: 'flex', gap: '15px', marginTop: '25px' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Сохранить изменения</button>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setEditingProduct(null)}>Отмена</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --------------------- MODAL: EDIT REVIEW --------------------- */}
      {editingReview && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(5px)',
          zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px'
        }} onClick={() => setEditingReview(null)}>
          <div style={{
            width: '100%', maxWidth: '500px', backgroundColor: '#ffffff',
            borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-xl)',
            padding: '30px'
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>Модерация отзыва (Админ)</h3>
              <button className="btn btn-text" style={{ padding: '4px' }} onClick={() => setEditingReview(null)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdateReview}>
              <div className="form-group">
                <label className="form-label">Рейтинг отзыва *</label>
                <select className="form-select" value={editReviewRating} onChange={(e) => setEditReviewRating(e.target.value)}>
                  <option value="5">5 звезд</option>
                  <option value="4">4 звезды</option>
                  <option value="3">3 звезды</option>
                  <option value="2">2 звезды</option>
                  <option value="1">1 звезда</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Комментарий покупателя *</label>
                <textarea className="form-input" required rows="4" style={{ resize: 'vertical' }} value={editReviewComment} onChange={(e) => setEditReviewComment(e.target.value)} />
              </div>

              <div style={{ display: 'flex', gap: '15px', marginTop: '25px' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Сохранить изменения</button>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setEditingReview(null)}>Отмена</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --------------------- MODAL: BAN REASON --------------------- */}
      {banningUser && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(5px)',
          zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px'
        }} onClick={() => setBanningUser(null)}>
          <div style={{
            width: '100%', maxWidth: '500px', backgroundColor: '#ffffff',
            borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-xl)',
            padding: '30px'
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>Блокировка пользователя</h3>
              <button className="btn btn-text" style={{ padding: '4px' }} onClick={() => setBanningUser(null)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleConfirmBanSubmit}>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '15px' }}>
                Вы собираетесь заблокировать пользователя <strong>{banningUser.name}</strong> ({banningUser.email}).
              </p>

              <div className="form-group">
                <label className="form-label">Укажите причину блокировки *</label>
                <textarea 
                  className="form-input" 
                  required 
                  rows="3" 
                  placeholder="Например: Нарушение правил платформы, продажа запрещенных товаров..."
                  style={{ resize: 'vertical' }} 
                  value={banReasonText} 
                  onChange={(e) => setBanReasonText(e.target.value)} 
                />
              </div>

              <div style={{ display: 'flex', gap: '15px', marginTop: '25px' }}>
                <button type="submit" className="btn btn-danger" style={{ flex: 1 }}>Заблокировать</button>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setBanningUser(null)}>Отмена</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
