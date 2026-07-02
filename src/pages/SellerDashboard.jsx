import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { 
  collection, addDoc, doc, query, where, onSnapshot, deleteDoc, updateDoc, setDoc, writeBatch 
} from 'firebase/firestore';
import { 
  Plus, Store, Layers, DollarSign, Trash2, CheckCircle2, Clock, AlertTriangle,
  Edit3, Search, Filter, ArrowUpDown, TrendingUp, ShoppingBag, BarChart3, AlertCircle, X,
  ChevronRight, Package, MessageSquare, Star, CornerDownRight, Send, Bell
} from 'lucide-react';
import OrderChatModal from '../components/OrderChatModal';


export default function SellerDashboard({ user, formatPrice }) {
  // Add Product Form States
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [discount, setDiscount] = useState('');
  const [category, setCategory] = useState('Smartphones');
  const [stock, setStock] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [productCurrency, setProductCurrency] = useState('KZT');
  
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

  // Notifications states
  const [notifications, setNotifications] = useState([]);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  // Order Chat States
  const [isOrderChatOpen, setIsOrderChatOpen] = useState(false);
  const [selectedOrderForChat, setSelectedOrderForChat] = useState(null);
  const [selectedItemForChat, setSelectedItemForChat] = useState(null);

  // Listen to seller notifications
  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'notifications'),
      where('recipientId', '==', user.uid)
    );
    const unsub = onSnapshot(q, (snapshot) => {
      const list = [];
      snapshot.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() });
      });
      list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      setNotifications(list);
    });
    return () => unsub();
  }, [user]);

  const handleMarkAllNotificationsRead = async () => {
    try {
      const batch = writeBatch(db);
      notifications.filter(n => !n.read).forEach((n) => {
        batch.update(doc(db, 'notifications', n.id), { read: true });
      });
      await batch.commit();
    } catch (err) {
      console.error("Error marking notifications read:", err);
    }
  };

  // Dashboard general states
  const [myProducts, setMyProducts] = useState([]);
  const [myOrders, setMyOrders] = useState([]);
  const [sellerReviews, setSellerReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  
  // Reviews reply states
  const [sellerReplyText, setSellerReplyText] = useState({});
  const [sellerReplyingTo, setSellerReplyingTo] = useState(null);
  const [sellerReplySubmitting, setSellerReplySubmitting] = useState(false);
  
  // Navigation & Search/Filter States
  const [activeTab, setActiveTab] = useState('overview'); // overview, products, orders, analytics
  
  // Chat/Messages states
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [chatDoc, setChatDoc] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [sellerMessageText, setSellerMessageText] = useState('');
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
      setChatMessages(msgs);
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

  // Scroll to bottom when messages update
  useEffect(() => {
    if (isSupportOpen) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    }
  }, [chatMessages, isSupportOpen]);

  const handleSendSellerMessage = async (e) => {
    e.preventDefault();
    if (!sellerMessageText.trim() || !user) return;

    const textToSend = sellerMessageText.trim();
    setSellerMessageText('');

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
        userRole: user.role || 'seller',
        lastMessage: textToSend,
        lastMessageSender: user.uid,
        lastMessageAt: new Date().toISOString(),
        unreadByAdmin: true,
        unreadByUser: false
      }, { merge: true });
    } catch (err) {
      console.error("Error sending seller message:", err);
      alert("Не удалось отправить сообщение: " + err.message);
    }
  };
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('All');
  const [productSort, setProductSort] = useState('newest');
  
  const [orderStatusFilter, setOrderStatusFilter] = useState('All'); // All, Pending, Shipped, Delivered
  const [showAddProductModal, setShowAddProductModal] = useState(false);

  const categories = ['Smartphones', 'Laptops', 'Audio', 'Home Appliances', 'Accessories'];

  useEffect(() => {
    if (!user || !user.approved) {
      setLoading(false);
      return;
    }

    const qProducts = query(collection(db, 'products'), where('sellerId', '==', user.uid));
    const unsubProducts = onSnapshot(qProducts, (snapshot) => {
      const prods = [];
      snapshot.forEach((doc) => {
        prods.push({ id: doc.id, ...doc.data() });
      });
      setMyProducts(prods);
      setLoading(false);
    }, (err) => {
      console.error("Error fetching products:", err);
      setLoading(false);
    });

    const qOrders = query(collection(db, 'orders'));
    const unsubOrders = onSnapshot(qOrders, (snapshot) => {
      const ords = [];
      snapshot.forEach((doc) => {
        const orderData = doc.data();
        const hasSellerItem = orderData.items.some(item => item.sellerId === user.uid);
        if (hasSellerItem) {
          ords.push({ id: doc.id, ...orderData });
        }
      });
      setMyOrders(ords);
    }, (err) => {
      console.error("Error fetching orders:", err);
    });

    const qReviews = query(collection(db, 'reviews'), where('sellerId', '==', user.uid));
    const unsubReviews = onSnapshot(qReviews, (snapshot) => {
      const revs = [];
      snapshot.forEach((doc) => {
        revs.push({ id: doc.id, ...doc.data() });
      });
      revs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setSellerReviews(revs);
    }, (err) => {
      console.error("Error fetching reviews:", err);
    });

    return () => {
      unsubProducts();
      unsubOrders();
      unsubReviews();
    };
  }, [user]);

  const handleSelfApprove = async () => {
    try {
      await updateDoc(doc(db, 'users', user.uid), { approved: true });
      window.location.reload();
    } catch (err) {
      alert("Не удалось активировать профиль: " + err.message);
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    setSuccessMsg('');
    setFormLoading(true);

    if (!name || !price || !stock) {
      alert("Заполните обязательные поля!");
      setFormLoading(false);
      return;
    }

    try {
      const inputPrice = parseFloat(price);
      let priceInKzt = inputPrice;
      if (productCurrency === 'USD') {
        priceInKzt = inputPrice * 470;
      } else if (productCurrency === 'RUB') {
        priceInKzt = inputPrice * 5.2;
      }

      const productData = {
        name,
        price: priceInKzt,
        originalPrice: inputPrice,
        originalCurrency: productCurrency,
        discount: discount ? parseInt(discount) : 0,
        category,
        stock: parseInt(stock),
        description,
        imageUrl: imageUrl || null,
        sellerId: user.uid,
        sellerName: user.name,
        approved: false,
        createdAt: new Date().toISOString()
      };

      await addDoc(collection(db, 'products'), productData);
      
      setSuccessMsg('Товар успешно добавлен в каталог!');
      setTimeout(() => setSuccessMsg(''), 4000);
      
      // Reset fields
      setName('');
      setPrice('');
      setDiscount('');
      setStock('');
      setDescription('');
      setImageUrl('');
      setProductCurrency('KZT');
      setShowAddProductModal(false);
    } catch (err) {
      console.error(err);
      alert("Ошибка при добавлении товара: " + err.message);
    } finally {
      setFormLoading(false);
    }
  };

  const handleOpenEditModal = (p) => {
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
    setSuccessMsg('');
    setFormLoading(true);

    try {
      const inputPrice = parseFloat(editPrice);
      let priceInKzt = inputPrice;
      if (editCurrency === 'USD') {
        priceInKzt = inputPrice * 470;
      } else if (editCurrency === 'RUB') {
        priceInKzt = inputPrice * 5.2;
      }

      const productRef = doc(db, 'products', editingProduct.id);
      await updateDoc(productRef, {
        name: editName,
        price: priceInKzt,
        originalPrice: inputPrice,
        originalCurrency: editCurrency,
        discount: editDiscount ? parseInt(editDiscount) : 0,
        stock: parseInt(editStock),
        category: editCategory,
        imageUrl: editImageUrl || null,
        description: editDescription
      });

      setSuccessMsg('Данные товара успешно изменены!');
      setTimeout(() => setSuccessMsg(''), 4000);
      setEditingProduct(null);
    } catch (err) {
      console.error(err);
      alert("Не удалось обновить товар: " + err.message);
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteProduct = async (id) => {
    if (window.confirm("Вы уверены, что хотите удалить этот товар из каталога?")) {
      try {
        await deleteDoc(doc(db, 'products', id));
      } catch (err) {
        alert("Не удалось удалить товар: " + err.message);
      }
    }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), { status: newStatus });
      setSuccessMsg('Статус заказа успешно обновлен!');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      alert("Не удалось обновить статус заказа: " + err.message);
    }
  };

  const handleSellerReplySubmit = async (reviewId) => {
    const text = sellerReplyText[reviewId];
    if (!text || !text.trim()) {
      alert("Введите текст ответа!");
      return;
    }

    setSellerReplySubmitting(true);
    try {
      await updateDoc(doc(db, 'reviews', reviewId), {
        sellerReply: text.trim(),
        replyCreatedAt: new Date().toISOString()
      });
      setSellerReplyText(prev => ({ ...prev, [reviewId]: '' }));
      setSellerReplyingTo(null);
      setSuccessMsg('Ответ успешно опубликован!');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      console.error("Error replying to review:", err);
      alert("Не удалось отправить ответ: " + err.message);
    } finally {
      setSellerReplySubmitting(false);
    }
  };

  // Analytics helper calculations
  const deliveredOrders = myOrders.filter(o => o.status === 'Delivered');
  
  const totalRevenue = deliveredOrders.reduce((sum, order) => {
    const sellerItemsTotal = order.items
      .filter(item => item.sellerId === user.uid)
      .reduce((s, item) => s + (item.price * item.quantity), 0);
    return sum + sellerItemsTotal;
  }, 0);

  const averageOrderValue = deliveredOrders.length > 0 ? totalRevenue / deliveredOrders.length : 0;

  const totalUnitsSold = deliveredOrders.reduce((sum, order) => {
    const sellerItemsCount = order.items
      .filter(item => item.sellerId === user.uid)
      .reduce((s, item) => s + item.quantity, 0);
    return sum + sellerItemsCount;
  }, 0);

  const pendingShipmentCount = myOrders.filter(o => o.status === 'Pending').length;
  const shippedCount = myOrders.filter(o => o.status === 'Shipped').length;

  // Calculate revenue by category
  const categoryRevenue = deliveredOrders.reduce((acc, order) => {
    order.items
      .filter(item => item.sellerId === user.uid)
      .forEach(item => {
        const prod = myProducts.find(p => p.id === item.productId);
        const cat = prod ? prod.category : 'Accessories';
        acc[cat] = (acc[cat] || 0) + (item.price * item.quantity);
      });
    return acc;
  }, {});

  // Low stock products alert (stock <= 2)
  const lowStockProducts = myProducts.filter(p => p.stock <= 2);

  // Filtered and Sorted Seller Products
  const filteredProducts = myProducts
    .filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(productSearch.toLowerCase()) || 
                            p.description?.toLowerCase().includes(productSearch.toLowerCase());
      const matchesCategory = productCategoryFilter === 'All' || p.category === productCategoryFilter;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (productSort === 'price-asc') return a.price - b.price;
      if (productSort === 'price-desc') return b.price - a.price;
      if (productSort === 'stock-asc') return a.stock - b.stock;
      if (productSort === 'stock-desc') return b.stock - a.stock;
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });

  // Filtered Orders
  const filteredOrders = myOrders.filter(order => {
    if (orderStatusFilter === 'All') return true;
    return order.status === orderStatusFilter;
  });

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 'calc(100vh - 75px)', backgroundColor: '#f7f9f6' }}>
        <div className="spinner"></div>
      </div>
    );
  }

  // Not approved seller screen
  if (user && !user.approved) {
    return (
      <div className="container animate-fade" style={{ padding: '60px 20px', textAlign: 'center', maxWidth: '700px' }}>
        <div className="card" style={{ padding: '50px 40px', backgroundColor: '#ffffff', border: '1px solid var(--primary-border)', borderRadius: 'var(--radius-lg)' }}>
          <div style={{
            display: 'inline-flex',
            padding: '16px',
            borderRadius: '50%',
            backgroundColor: 'var(--accent-red-light)',
            color: 'var(--accent-red)',
            marginBottom: '20px'
          }}>
            <AlertTriangle size={40} />
          </div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '12px' }}>Кабинет ожидает модерации</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '30px' }}>
            Уважаемый <strong>{user.name}</strong>, ваш аккаунт продавца успешно зарегистрирован, но в данный момент ожидает проверки и одобрения администратором. Вы получите доступ к публикации товаров сразу после одобрения.
          </p>

          <div style={{
            padding: '20px',
            backgroundColor: 'var(--primary-light)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--primary-border)',
            marginBottom: '25px'
          }}>
            <h4 style={{ color: 'var(--primary)', fontWeight: 700, margin: '0 0 6px 0', fontSize: '0.9rem' }}>
              💡 Тестирование (Быстрый обход)
            </h4>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0 0 15px 0', lineHeight: 1.4 }}>
              Для быстрой проверки функционала вы можете мгновенно одобрить свой аккаунт самостоятельно без переключения на админа.
            </p>
            <button className="btn btn-primary" onClick={handleSelfApprove}>
              <CheckCircle2 size={16} /> Активировать кабинет прямо сейчас
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container animate-fade" style={{ padding: '40px 20px', minHeight: 'calc(100vh - 75px)' }}>
      
      {/* Success Notification Alert */}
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
          <CheckCircle2 size={20} />
          {successMsg}
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', flexWrap: 'wrap', gap: '15px' }}>
        <div>
          <h2 style={{ fontSize: '1.8rem', fontWeight: 800, margin: 0 }}>Панель Продавца</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', margin: 0 }}>
            Управляйте своими товарами и отслеживайте поступление заказов в реальном времени.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <button 
            className="btn btn-secondary"
            onClick={() => {
              setIsNotificationsOpen(true);
              handleMarkAllNotificationsRead();
            }}
            style={{ display: 'flex', alignItems: 'center', gap: '8px', position: 'relative' }}
          >
            <Bell size={16} /> Уведомления
            {notifications.filter(n => !n.read).length > 0 && (
              <span style={{
                backgroundColor: 'var(--accent-red)',
                color: '#ffffff',
                fontSize: '0.65rem',
                fontWeight: 800,
                padding: '2px 6px',
                borderRadius: '10px'
              }}>
                {notifications.filter(n => !n.read).length}
              </span>
            )}
          </button>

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
          <span className="badge badge-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', borderRadius: '20px', fontSize: '0.82rem' }}>
            <Store size={14} /> Магазин: {user.name}
          </span>
        </div>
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
          { id: 'products', label: '📦 Мои Товары', icon: <Package size={16} /> },
          { id: 'orders', label: '📋 Заказы', icon: <Clock size={16} /> },
          { id: 'reviews', label: '💬 Отзывы', icon: <MessageSquare size={16} /> },
          { id: 'analytics', label: '📈 Аналитика', icon: <BarChart3 size={16} /> }
        ].map(tab => {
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
            </button>
          );
        })}
      </div>

      {/* --------------------- TAB 1: OVERVIEW --------------------- */}
      {activeTab === 'overview' && (
        <div className="animate-fade">
          {/* Metrics Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '20px',
            marginBottom: '40px'
          }}>
            <div className="card" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px', backgroundColor: '#ffffff' }}>
              <div style={{ padding: '14px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
                <DollarSign size={28} />
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', fontWeight: 500 }}>Выручка (Выполненные)</span>
                <strong style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--primary)' }}>
                  {formatPrice(totalRevenue)}
                </strong>
              </div>
            </div>

            <div className="card" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px', backgroundColor: '#ffffff' }}>
              <div style={{ padding: '14px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
                <Package size={28} />
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', fontWeight: 500 }}>Товаров в каталоге</span>
                <strong style={{ fontSize: '1.4rem', fontWeight: 800 }}>
                  {myProducts.length}
                </strong>
              </div>
            </div>

            <div className="card" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px', backgroundColor: '#ffffff' }}>
              <div style={{ 
                padding: '14px', 
                borderRadius: 'var(--radius-md)', 
                backgroundColor: pendingShipmentCount > 0 ? 'var(--accent-red-light)' : 'var(--primary-light)', 
                color: pendingShipmentCount > 0 ? 'var(--accent-red)' : 'var(--primary)' 
              }}>
                <Clock size={28} />
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', fontWeight: 500 }}>Заказов к отправке</span>
                <strong style={{ fontSize: '1.4rem', fontWeight: 800, color: pendingShipmentCount > 0 ? 'var(--accent-red)' : 'var(--text-main)' }}>
                  {pendingShipmentCount}
                </strong>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '30px', flexWrap: 'wrap' }}>
            {/* Recent Orders Overview */}
            <div className="card" style={{ padding: '24px', backgroundColor: '#ffffff' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0 }}>Последние заказы</h3>
                <button className="btn btn-text" onClick={() => setActiveTab('orders')} style={{ fontSize: '0.85rem', color: 'var(--primary)', fontWeight: 600 }}>
                  Все заказы <ChevronRight size={16} />
                </button>
              </div>

              {myOrders.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
                  <ShoppingBag size={48} strokeWidth={1} style={{ marginBottom: '12px', color: 'var(--primary-border)' }} />
                  <p style={{ fontSize: '0.85rem', margin: 0 }}>Заказы пока отсутствуют.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  {myOrders.slice(0, 3).map((order) => {
                    const sellerItems = order.items.filter(item => item.sellerId === user.uid);
                    const orderTotal = sellerItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
                    return (
                      <div key={order.id} style={{
                        padding: '16px',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-color)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}>
                        <div>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '6px' }}>
                            <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>#{order.id.slice(-8).toUpperCase()}</span>
                            <span className="badge" style={{
                              fontSize: '0.65rem',
                              padding: '2px 6px',
                              backgroundColor: (order.status === 'Delivered' || order.status === 'Confirmed') ? 'var(--primary-light)' : order.status === 'Shipped' ? '#e0f2fe' : 'var(--accent-red-light)',
                              color: (order.status === 'Delivered' || order.status === 'Confirmed') ? 'var(--primary)' : order.status === 'Shipped' ? '#0369a1' : 'var(--accent-red)',
                            }}>
                              {order.status === 'Pending' ? '⏳ Ожидает' : order.status === 'Confirmed' ? '📦 Подтвержден' : order.status === 'Shipped' ? '🚚 Отправлен' : order.status === 'Delivered' ? '✅ Доставлен' : '❌ Отменен'}
                            </span>
                          </div>
                          <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            {sellerItems.map(i => `${i.name} (${i.quantity} шт)`).join(', ')}
                          </p>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <strong style={{ fontSize: '0.95rem', color: 'var(--primary)' }}>{formatPrice(orderTotal)}</strong>
                          <span style={{ display: 'block', fontSize: '0.7rem', color: 'var(--text-muted)' }}>{new Date(order.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Quick Actions & Low Stock Alerts */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="card" style={{ padding: '24px', backgroundColor: '#ffffff' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '15px' }}>Быстрые действия</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <button 
                    onClick={() => { setActiveTab('products'); setShowAddProductModal(true); }}
                    className="btn btn-primary w-full"
                    style={{ fontSize: '0.85rem', padding: '12px' }}
                  >
                    <Plus size={16} /> Добавить новый товар
                  </button>
                  <button 
                    onClick={() => setActiveTab('analytics')}
                    className="btn btn-secondary w-full"
                    style={{ fontSize: '0.85rem', padding: '12px', backgroundColor: '#ffffff' }}
                  >
                    <BarChart3 size={16} /> Открыть аналитику
                  </button>
                </div>
              </div>

              {/* Low Stock Widget */}
              <div className="card" style={{ padding: '24px', backgroundColor: '#ffffff' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px', color: lowStockProducts.length > 0 ? 'var(--accent-red)' : 'var(--text-main)' }}>
                  <AlertCircle size={18} /> Предупреждения о запасах
                </h3>
                {lowStockProducts.length === 0 ? (
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Все товары в достаточном количестве.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {lowStockProducts.map(p => (
                      <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
                        <span style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '140px' }} title={p.name}>
                          {p.name}
                        </span>
                        <span className="badge" style={{ backgroundColor: p.stock === 0 ? 'var(--accent-red-light)' : '#fff3cd', color: p.stock === 0 ? 'var(--accent-red)' : '#856404', padding: '2px 8px', fontSize: '0.7rem' }}>
                          Остаток: {p.stock} шт
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --------------------- TAB 2: PRODUCTS CATALOG --------------------- */}
      {activeTab === 'products' && (
        <div className="animate-fade">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '15px' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>
              Мои товары в каталоге ({myProducts.length})
            </h3>
            <button 
              onClick={() => setShowAddProductModal(true)} 
              className="btn btn-primary"
              style={{ padding: '10px 18px', fontSize: '0.88rem' }}
            >
              <Plus size={16} /> Добавить товар
            </button>
          </div>

          {/* Search, Filter and Sort bar */}
          <div className="card" style={{
            padding: '16px 20px',
            backgroundColor: '#ffffff',
            marginBottom: '25px',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '15px',
            alignItems: 'center',
            justifyContent: 'space-between',
            border: '1px solid var(--border-color)'
          }}>
            <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
              <Search size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Поиск по названию и описанию..."
                className="form-input"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                style={{ paddingLeft: '40px', height: '40px', fontSize: '0.88rem' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', width: '100%', maxWidth: '480px' }}>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '8px', minWidth: '180px' }}>
                <Filter size={16} style={{ color: 'var(--text-muted)' }} />
                <select
                  className="form-select"
                  value={productCategoryFilter}
                  onChange={(e) => setProductCategoryFilter(e.target.value)}
                  style={{ height: '40px', padding: '0 10px', fontSize: '0.85rem' }}
                >
                  <option value="All">Все категории</option>
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat === 'Smartphones' ? 'Смартфоны' : cat === 'Laptops' ? 'Ноутбуки' : cat === 'Audio' ? 'Аудиотехника' : cat === 'Home Appliances' ? 'Бытовая техника' : 'Аксессуары'}</option>
                  ))}
                </select>
              </div>

              <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '8px', minWidth: '180px' }}>
                <ArrowUpDown size={16} style={{ color: 'var(--text-muted)' }} />
                <select
                  className="form-select"
                  value={productSort}
                  onChange={(e) => setProductSort(e.target.value)}
                  style={{ height: '40px', padding: '0 10px', fontSize: '0.85rem' }}
                >
                  <option value="newest">Сначала новые</option>
                  <option value="price-asc">Цена: Дешевле</option>
                  <option value="price-desc">Цена: Дороже</option>
                  <option value="stock-asc">Остаток: Меньше</option>
                  <option value="stock-desc">Остаток: Больше</option>
                </select>
              </div>
            </div>
          </div>

          {/* Products List/Grid */}
          {filteredProducts.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '60px 20px',
              backgroundColor: '#ffffff',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-muted)'
            }}>
              <Search size={48} strokeWidth={1} style={{ marginBottom: '16px', color: 'var(--primary-border)' }} />
              <h3 style={{ margin: '0 0 8px 0', fontSize: '1.1rem', fontWeight: 700 }}>Товары не найдены</h3>
              <p style={{ fontSize: '0.85rem', margin: 0 }}>Попробуйте изменить параметры поиска или фильтрации.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
              {filteredProducts.map((p) => (
                <div key={p.id} className="card" style={{ display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', overflow: 'hidden', height: '100%' }}>
                  <div className="card-img-wrapper" style={{ height: '160px', backgroundColor: 'var(--primary-light)', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative' }}>
                    {p.discount > 0 && (
                      <div style={{
                        position: 'absolute',
                        top: '8px',
                        left: '8px',
                        backgroundColor: 'var(--accent-red)',
                        color: '#ffffff',
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        padding: '2px 6px',
                        borderRadius: 'var(--radius-sm)',
                        zIndex: 2
                      }}>
                        -{p.discount}%
                      </div>
                    )}
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt={p.name} />
                    ) : (
                      <span style={{ fontSize: '3rem' }}>
                        {p.category === 'Smartphones' ? '📱' : p.category === 'Laptops' ? '💻' : p.category === 'Audio' ? '🎧' : p.category === 'Home Appliances' ? '📺' : '🔌'}
                      </span>
                    )}
                    
                    {/* Stock indicator badge */}
                    <span className="badge" style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      fontSize: '0.7rem',
                      padding: '4px 10px',
                      backgroundColor: p.stock === 0 ? 'var(--accent-red-light)' : p.stock <= 2 ? '#fff3cd' : 'var(--primary-light)',
                      color: p.stock === 0 ? 'var(--accent-red)' : p.stock <= 2 ? '#856404' : 'var(--primary)',
                      border: '1px solid currentColor'
                    }}>
                      {p.stock === 0 ? 'Нет на складе' : p.stock <= 2 ? `Мало: ${p.stock} шт` : `В наличии: ${p.stock} шт`}
                    </span>
                  </div>

                  <div style={{ padding: '16px 20px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                        {p.category === 'Smartphones' ? 'Смартфоны' : p.category === 'Laptops' ? 'Ноутбуки' : p.category === 'Audio' ? 'Аудиотехника' : p.category === 'Home Appliances' ? 'Бытовая техника' : 'Аксессуары'}
                      </span>
                      <h4 style={{ fontSize: '0.98rem', fontWeight: 700, margin: '0 0 6px 0', lineHeight: 1.3 }} title={p.name}>
                        {p.name}
                      </h4>
                      {p.approved === false ? (
                        <span className="badge" style={{ fontSize: '0.65rem', marginBottom: '8px', textTransform: 'none', backgroundColor: 'var(--accent-red-light)', color: 'var(--accent-red)', border: '1px solid currentColor' }}>⏳ Ожидает одобрения</span>
                      ) : (
                        <span className="badge" style={{ fontSize: '0.65rem', marginBottom: '8px', textTransform: 'none', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', border: '1px solid currentColor' }}>✅ Одобрен</span>
                      )}
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0 0 15px 0', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', height: '36px' }}>
                        {p.description || 'Описание отсутствует.'}
                      </p>
                    </div>

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
                        {p.discount > 0 ? (
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textDecoration: 'line-through', lineHeight: 1 }}>
                              {formatPrice(p.price)}
                            </span>
                            <span style={{ fontSize: '1.15rem', color: 'var(--accent-red)', fontWeight: 800, lineHeight: 1.2 }}>
                              {formatPrice(p.price * (1 - p.discount / 100))}
                            </span>
                          </div>
                        ) : (
                          <strong style={{ fontSize: '1.15rem', color: 'var(--primary)', fontWeight: 800 }}>
                            {formatPrice(p.price)}
                          </strong>
                        )}
                        <div style={{ display: 'flex', gap: '5px' }}>
                          <button
                            onClick={() => handleOpenEditModal(p)}
                            className="btn btn-secondary"
                            style={{ padding: '8px', minWidth: 'auto', backgroundColor: '#f3f4f6', border: 'none' }}
                            title="Редактировать товар"
                          >
                            <Edit3 size={15} style={{ color: 'var(--text-main)' }} />
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(p.id)}
                            className="btn btn-secondary"
                            style={{ padding: '8px', minWidth: 'auto', backgroundColor: 'var(--accent-red-light)', border: 'none' }}
                            title="Удалить товар"
                          >
                            <Trash2 size={15} style={{ color: 'var(--accent-red)' }} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* --------------------- TAB 3: ORDERS MANAGEMENT --------------------- */}
      {activeTab === 'orders' && (
        <div className="animate-fade">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '15px' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>
              Заказы на ваши товары ({myOrders.length})
            </h3>
            
            {/* Order status filters */}
            <div style={{ display: 'flex', gap: '8px', backgroundColor: '#e5e7eb', padding: '4px', borderRadius: 'var(--radius-md)' }}>
              {['All', 'Pending', 'Shipped', 'Delivered'].map(status => (
                <button
                  key={status}
                  onClick={() => setOrderStatusFilter(status)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 'calc(var(--radius-md) - 2px)',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    border: 'none',
                    background: orderStatusFilter === status ? '#ffffff' : 'none',
                    color: orderStatusFilter === status ? 'var(--primary)' : 'var(--text-muted)',
                    cursor: 'pointer',
                    boxShadow: orderStatusFilter === status ? 'var(--shadow-sm)' : 'none',
                    transition: 'all var(--transition-fast)'
                  }}
                >
                  {status === 'All' ? 'Все' : status === 'Pending' ? 'Ожидают' : status === 'Shipped' ? 'Отправлены' : 'Доставлены'}
                </button>
              ))}
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '60px 20px',
              backgroundColor: '#ffffff',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-muted)'
            }}>
              <ShoppingBag size={48} strokeWidth={1} style={{ marginBottom: '16px', color: 'var(--primary-border)' }} />
              <h3 style={{ margin: '0 0 8px 0', fontSize: '1.1rem', fontWeight: 700 }}>Заказы отсутствуют</h3>
              <p style={{ fontSize: '0.85rem', margin: 0 }}>Заказов с выбранным статусом не обнаружено.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {filteredOrders.map((order) => {
                const sellerItems = order.items.filter(item => item.sellerId === user.uid);
                const orderTotal = sellerItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
                
                return (
                  <div key={order.id} className="card" style={{
                    padding: '24px',
                    backgroundColor: '#ffffff',
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '20px',
                    border: '1px solid var(--border-color)'
                  }}>
                    <div style={{ flex: 1, minWidth: '280px' }}>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-main)' }}>Заказ #{order.id.slice(-8).toUpperCase()}</span>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {new Date(order.createdAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </span>
                        
                        <span className="badge" style={{
                          fontSize: '0.7rem',
                          padding: '3px 10px',
                          backgroundColor: (order.status === 'Delivered' || order.status === 'Confirmed') ? 'var(--primary-light)' : order.status === 'Shipped' ? '#e0f2fe' : 'var(--accent-red-light)',
                          color: (order.status === 'Delivered' || order.status === 'Confirmed') ? 'var(--primary)' : order.status === 'Shipped' ? '#0369a1' : 'var(--accent-red)',
                          border: '1px solid currentColor'
                        }}>
                          {order.status === 'Pending' ? '⏳ В обработке' : order.status === 'Confirmed' ? '📦 Подтвержден' : order.status === 'Shipped' ? '🚚 Отправлен' : order.status === 'Delivered' ? '✅ Доставлен' : '❌ Отменен'}
                        </span>
                      </div>

                      {/* Items List */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '12px 16px', backgroundColor: 'var(--bg-color)', borderRadius: 'var(--radius-md)', marginBottom: '15px' }}>
                        {sellerItems.map((item, idx) => (
                          <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <div style={{ fontSize: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Package size={15} style={{ color: 'var(--text-muted)' }} />
                                <span>{item.name} <strong style={{ color: 'var(--primary)' }}>x {item.quantity}</strong></span>
                              </div>
                              <span style={{ fontWeight: 600 }}>{formatPrice(item.price * item.quantity)}</span>
                            </div>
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
                                background: 'none',
                                alignSelf: 'flex-start'
                              }}
                            >
                              <MessageSquare size={12} /> Чат с покупателем
                            </button>
                          </div>
                        ))}
                      </div>

                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div>👤 <strong>Покупатель:</strong> {order.buyerName || 'Клиент'} ({order.buyerEmail})</div>
                        {order.buyerAddress && <div>📍 <strong>Адрес доставки:</strong> {order.buyerAddress}</div>}
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'flex-end', minWidth: '150px' }}>
                      <div style={{ textAlign: 'right', marginBottom: '15px' }}>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>Сумма за товары:</span>
                        <strong style={{ fontSize: '1.25rem', color: 'var(--primary)', fontWeight: 800 }}>
                          {formatPrice(orderTotal)}
                        </strong>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: '150px' }}>
                        <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>Статус заказа:</label>
                        <select
                          className="form-select"
                          value={order.status}
                          onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)}
                          style={{
                            fontSize: '0.82rem',
                            padding: '8px 12px',
                            height: '38px',
                            borderRadius: 'var(--radius-md)',
                            border: '1px solid var(--border-color)',
                            backgroundColor: '#ffffff',
                            fontWeight: 600,
                            color: (order.status === 'Delivered' || order.status === 'Confirmed') ? 'var(--primary)' : order.status === 'Shipped' ? '#0369a1' : order.status === 'Cancelled' ? 'var(--accent-red)' : 'var(--text-main)',
                            cursor: 'pointer'
                          }}
                        >
                          <option value="Pending" style={{ color: 'var(--text-main)' }}>⏳ В обработке</option>
                          <option value="Confirmed" style={{ color: 'var(--primary)' }}>📦 Подтвержден</option>
                          <option value="Shipped" style={{ color: '#0369a1' }}>🚚 Отправлен</option>
                          <option value="Delivered" style={{ color: 'var(--primary)' }}>✅ Доставлен</option>
                          <option value="Cancelled" style={{ color: 'var(--accent-red)' }}>❌ Отменен</option>
                        </select>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* --------------------- TAB 4: DETAILED ANALYTICS --------------------- */}
      {activeTab === 'analytics' && (
        <div className="animate-fade">
          {/* Stats Cards */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '20px',
            marginBottom: '35px'
          }}>
            <div className="card" style={{ padding: '20px 24px', backgroundColor: '#ffffff' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', fontWeight: 500, marginBottom: '6px' }}>Общая выручка</span>
              <strong style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary)' }}>{formatPrice(totalRevenue)}</strong>
            </div>
            
            <div className="card" style={{ padding: '20px 24px', backgroundColor: '#ffffff' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', fontWeight: 500, marginBottom: '6px' }}>Средний чек заказа</span>
              <strong style={{ fontSize: '1.5rem', fontWeight: 800 }}>{formatPrice(averageOrderValue)}</strong>
            </div>

            <div className="card" style={{ padding: '20px 24px', backgroundColor: '#ffffff' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', fontWeight: 500, marginBottom: '6px' }}>Продано единиц</span>
              <strong style={{ fontSize: '1.5rem', fontWeight: 800 }}>{totalUnitsSold} шт</strong>
            </div>

            <div className="card" style={{ padding: '20px 24px', backgroundColor: '#ffffff' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', fontWeight: 500, marginBottom: '6px' }}>Конверсия заказов</span>
              <strong style={{ fontSize: '1.5rem', fontWeight: 800 }}>{myOrders.length} всего</strong>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px', flexWrap: 'wrap' }}>
            {/* Sales by Category Progress Bars */}
            <div className="card" style={{ padding: '24px', backgroundColor: '#ffffff' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <TrendingUp size={18} style={{ color: 'var(--primary)' }} /> Выручка по категориям
              </h3>

              {totalRevenue === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '20px 0', margin: 0, textAlign: 'center' }}>
                  Продажи отсутствуют. Диаграмма обновится после выполнения заказов.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  {categories.map(cat => {
                    const rev = categoryRevenue[cat] || 0;
                    const percentage = totalRevenue > 0 ? (rev * 100) / totalRevenue : 0;
                    
                    return (
                      <div key={cat}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>
                          <span>{cat === 'Smartphones' ? 'Смартфоны' : cat === 'Laptops' ? 'Ноутбуки' : cat === 'Audio' ? 'Аудиотехника' : cat === 'Home Appliances' ? 'Бытовая техника' : 'Аксессуары'}</span>
                          <span style={{ color: 'var(--text-muted)' }}>{formatPrice(rev)} ({Math.round(percentage)}%)</span>
                        </div>
                        <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--border-color)', borderRadius: '4px', overflow: 'hidden' }}>
                          <div style={{ width: `${percentage}%`, height: '100%', backgroundColor: 'var(--primary)', borderRadius: '4px', transition: 'width 0.5s ease-out' }}></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* General inventory status & warnings */}
            <div className="card" style={{ padding: '24px', backgroundColor: '#ffffff' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Package size={18} style={{ color: 'var(--primary)' }} /> Состояние склада
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '10px', borderBottom: '1px solid var(--border-color)', fontSize: '0.85rem' }}>
                  <span>Всего наименований товаров:</span>
                  <strong>{myProducts.length}</strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '10px', borderBottom: '1px solid var(--border-color)', fontSize: '0.85rem' }}>
                  <span>Общий остаток товаров на складе:</span>
                  <strong>{myProducts.reduce((sum, p) => sum + p.stock, 0)} шт</strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '10px', borderBottom: '1px solid var(--border-color)', fontSize: '0.85rem' }}>
                  <span>Товаров закончилось:</span>
                  <strong style={{ color: myProducts.filter(p => p.stock === 0).length > 0 ? 'var(--accent-red)' : 'var(--text-main)' }}>
                    {myProducts.filter(p => p.stock === 0).length}
                  </strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '10px', borderBottom: '1px solid var(--border-color)', fontSize: '0.85rem' }}>
                  <span>Ожидает отправки клиентам:</span>
                  <strong style={{ color: pendingShipmentCount > 0 ? 'var(--accent-red)' : 'var(--text-main)' }}>
                    {pendingShipmentCount} шт
                  </strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '10px', borderBottom: '1px solid var(--border-color)', fontSize: '0.85rem' }}>
                  <span>Отправлено/в пути к клиентам:</span>
                  <strong style={{ color: '#0369a1' }}>
                    {shippedCount} шт
                  </strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --------------------- TAB 5: REVIEWS --------------------- */}
      {activeTab === 'reviews' && (
        <div className="animate-fade">
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '20px' }}>
            Отзывы о ваших товарах ({sellerReviews.length})
          </h3>
          
          {sellerReviews.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)', backgroundColor: '#ffffff' }}>
              <MessageSquare size={48} strokeWidth={1} style={{ marginBottom: '16px', color: 'var(--primary-border)' }} />
              <p style={{ fontSize: '0.9rem', margin: 0, fontWeight: 500 }}>Отзывов о ваших товарах пока нет.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {sellerReviews.map((rev) => (
                <div key={rev.id} className="card" style={{ padding: '24px', backgroundColor: '#ffffff', border: '1px solid var(--border-color)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
                    <div>
                      <span style={{ fontSize: '0.78rem', color: 'var(--primary)', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                        Товар: {rev.productName}
                      </span>
                      <strong style={{ fontSize: '0.95rem' }}>{rev.buyerName}</strong>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '10px' }}>
                        {new Date(rev.createdAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}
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
                  
                  <p style={{ fontSize: '0.88rem', margin: '0 0 15px 0', color: 'var(--text-main)', lineHeight: 1.4, whiteSpace: 'pre-wrap' }}>
                    {rev.comment}
                  </p>
                  
                  {rev.sellerReply ? (
                    <div style={{
                      backgroundColor: 'var(--primary-light)',
                      borderLeft: '3px solid var(--primary)',
                      padding: '12px 16px',
                      borderRadius: '0 var(--radius-md) var(--radius-md) 0',
                      fontSize: '0.82rem'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', fontWeight: 700, color: 'var(--primary)' }}>
                        <CornerDownRight size={14} />
                        <span>Ваш ответ:</span>
                        {rev.replyCreatedAt && (
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 400 }}>
                            ({new Date(rev.replyCreatedAt).toLocaleDateString('ru-RU')})
                          </span>
                        )}
                      </div>
                      <p style={{ margin: 0, color: 'var(--text-main)' }}>{rev.sellerReply}</p>
                      
                      {sellerReplyingTo !== rev.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setSellerReplyingTo(rev.id);
                            setSellerReplyText(prev => ({ ...prev, [rev.id]: rev.sellerReply }));
                          }}
                          className="btn-text"
                          style={{ fontSize: '0.75rem', marginTop: '6px', color: 'var(--primary)', fontWeight: 600, border: 'none', background: 'none', cursor: 'pointer', padding: 0 }}
                        >
                          Редактировать ответ
                        </button>
                      )}
                    </div>
                  ) : (
                    <div>
                      {sellerReplyingTo === rev.id ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <textarea
                            className="form-input"
                            rows="2"
                            placeholder="Напишите ответ покупателю..."
                            value={sellerReplyText[rev.id] || ''}
                            onChange={(e) => setSellerReplyText(prev => ({ ...prev, [rev.id]: e.target.value }))}
                            style={{ width: '100%', fontSize: '0.82rem', padding: '10px', borderRadius: 'var(--radius-md)', fontFamily: 'inherit' }}
                          />
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              type="button"
                              onClick={() => handleSellerReplySubmit(rev.id)}
                              className="btn btn-primary"
                              disabled={sellerReplySubmitting}
                              style={{ fontSize: '0.75rem', padding: '6px 12px' }}
                            >
                              {sellerReplySubmitting ? 'Сохранение...' : 'Отправить'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setSellerReplyingTo(null)}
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
                          onClick={() => setSellerReplyingTo(rev.id)}
                          className="btn btn-primary"
                          style={{ fontSize: '0.75rem', padding: '6px 12px' }}
                        >
                          Ответить на отзыв
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* --------------------- MODAL: ADD PRODUCT --------------------- */}
      {showAddProductModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '20px',
          animation: 'fadeIn var(--transition-fast)'
        }}>
          <div style={{
            maxWidth: '520px',
            width: '100%',
            backgroundColor: '#ffffff',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-lg)',
            border: '1px solid var(--primary-border)',
            padding: '30px 40px',
            position: 'relative',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <button 
              onClick={() => setShowAddProductModal(false)}
              style={{ position: 'absolute', right: '20px', top: '20px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
            >
              <X size={20} />
            </button>

            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Plus size={20} style={{ color: 'var(--primary)' }} /> Добавить новый товар
            </h3>

            <form onSubmit={handleAddProduct}>
              <div className="form-group">
                <label className="form-label">Название товара <span style={{ color: 'var(--accent-red)' }}>*</span></label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Смартфон Apple iPhone 15 Pro"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 1fr', gap: '15px' }}>
                <div className="form-group">
                  <label className="form-label">Цена <span style={{ color: 'var(--accent-red)' }}>*</span></label>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="650000"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    min="0"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Валюта</label>
                  <select
                    className="form-select"
                    value={productCurrency}
                    onChange={(e) => setProductCurrency(e.target.value)}
                    style={{ height: '42px' }}
                  >
                    <option value="KZT">₸ KZT</option>
                    <option value="USD">$ USD</option>
                    <option value="RUB">₽ RUB</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Скидка (%)</label>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="0"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    min="0"
                    max="99"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">На складе <span style={{ color: 'var(--accent-red)' }}>*</span></label>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="5"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    min="0"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Категория</label>
                <select 
                  className="form-select" 
                  value={category} 
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="Smartphones">Смартфоны</option>
                  <option value="Laptops">Ноутбуки</option>
                  <option value="Audio">Аудиотехника</option>
                  <option value="Home Appliances">Бытовая техника</option>
                  <option value="Accessories">Аксессуары</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Ссылка на картинку (URL)</label>
                <input
                  type="url"
                  className="form-input"
                  placeholder="https://images.unsplash.com/photo-..."
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ marginBottom: '25px' }}>
                <label className="form-label">Описание товара</label>
                <textarea
                  className="form-input"
                  rows="3"
                  placeholder="Опишите технические характеристики, цвет, комплектацию..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  style={{ resize: 'vertical', fontFamily: 'inherit' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '15px' }}>
                <button type="button" onClick={() => setShowAddProductModal(false)} className="btn btn-secondary w-full" style={{ height: '45px', border: 'none', backgroundColor: '#e5e7eb' }}>
                  Отмена
                </button>
                <button type="submit" className="btn btn-primary w-full" style={{ height: '45px' }} disabled={formLoading}>
                  {formLoading ? 'Добавление...' : 'Опубликовать'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --------------------- MODAL: EDIT PRODUCT --------------------- */}
      {editingProduct && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '20px',
          animation: 'fadeIn var(--transition-fast)'
        }}>
          <div style={{
            maxWidth: '520px',
            width: '100%',
            backgroundColor: '#ffffff',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-lg)',
            border: '1px solid var(--primary-border)',
            padding: '30px 40px',
            position: 'relative',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <button 
              onClick={() => setEditingProduct(null)}
              style={{ position: 'absolute', right: '20px', top: '20px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
            >
              <X size={20} />
            </button>

            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Edit3 size={20} style={{ color: 'var(--primary)' }} /> Редактировать товар
            </h3>

            <form onSubmit={handleUpdateProduct}>
              <div className="form-group">
                <label className="form-label">Название товара <span style={{ color: 'var(--accent-red)' }}>*</span></label>
                <input
                  type="text"
                  className="form-input"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 1fr', gap: '15px' }}>
                <div className="form-group">
                  <label className="form-label">Цена <span style={{ color: 'var(--accent-red)' }}>*</span></label>
                  <input
                    type="number"
                    className="form-input"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    min="0"
                    required
                  />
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
                  <input
                    type="number"
                    className="form-input"
                    value={editDiscount}
                    onChange={(e) => setEditDiscount(e.target.value)}
                    min="0"
                    max="99"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">На складе <span style={{ color: 'var(--accent-red)' }}>*</span></label>
                  <input
                    type="number"
                    className="form-input"
                    value={editStock}
                    onChange={(e) => setEditStock(e.target.value)}
                    min="0"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Категория</label>
                <select 
                  className="form-select" 
                  value={editCategory} 
                  onChange={(e) => setEditCategory(e.target.value)}
                >
                  <option value="Smartphones">Смартфоны</option>
                  <option value="Laptops">Ноутбуки</option>
                  <option value="Audio">Аудиотехника</option>
                  <option value="Home Appliances">Бытовая техника</option>
                  <option value="Accessories">Аксессуары</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Ссылка на картинку (URL)</label>
                <input
                  type="url"
                  className="form-input"
                  value={editImageUrl}
                  onChange={(e) => setEditImageUrl(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ marginBottom: '25px' }}>
                <label className="form-label">Описание товара</label>
                <textarea
                  className="form-input"
                  rows="3"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  style={{ resize: 'vertical', fontFamily: 'inherit' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '15px' }}>
                <button type="button" onClick={() => setEditingProduct(null)} className="btn btn-secondary w-full" style={{ height: '45px', border: 'none', backgroundColor: '#e5e7eb' }}>
                  Отмена
                </button>
                <button type="submit" className="btn btn-primary w-full" style={{ height: '45px' }} disabled={formLoading}>
                  {formLoading ? 'Сохранение...' : 'Сохранить изменения'}
                </button>
              </div>
            </form>
          </div>
        </div>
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
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>Связь с администрацией Sulpak</h3>
              <button className="btn btn-text" style={{ padding: '4px' }} onClick={() => setIsSupportOpen(false)}>
                <X size={20} />
              </button>
            </div>

            {/* Chat Messages */}
            <div style={{
              flex: 1, padding: '24px', overflowY: 'auto', backgroundColor: '#f9fafb',
              display: 'flex', flexDirection: 'column', gap: '12px'
            }}>
              {chatMessages.length === 0 ? (
                <div style={{
                  flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'var(--text-muted)', fontSize: '0.86rem'
                }}>
                  Чат с администрацией. Задайте ваш вопрос!
                </div>
              ) : (
                chatMessages.map((m) => {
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
                        {isMe ? 'Вы' : 'Администратор'} • {new Date(m.createdAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Form */}
            <form
              onSubmit={handleSendSellerMessage}
              style={{
                padding: '16px 24px', borderTop: '1px solid var(--border-color)',
                display: 'flex', gap: '10px', backgroundColor: '#ffffff'
              }}
            >
              <input
                type="text"
                placeholder="Задайте ваш вопрос администрации..."
                className="form-input"
                value={sellerMessageText}
                onChange={(e) => setSellerMessageText(e.target.value)}
                style={{ flex: 1, height: '42px', fontSize: '0.9rem' }}
              />
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!sellerMessageText.trim()}
                style={{ width: '42px', height: '42px', padding: 0, borderRadius: 'var(--radius-md)', flexShrink: 0 }}
              >
                <Send size={18} />
              </button>
            </form>
          </div>
        </div>
      )}

      {isNotificationsOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(5px)',
          zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px'
        }} onClick={() => setIsNotificationsOpen(false)}>
          <div style={{
            width: '100%', maxWidth: '600px', backgroundColor: '#ffffff',
            borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-xl)',
            display: 'flex', flexDirection: 'column', maxHeight: '80vh', overflow: 'hidden'
          }} onClick={(e) => e.stopPropagation()}>
            {/* Modal Header */}
            <div style={{
              padding: '20px 24px', borderBottom: '1px solid var(--border-color)',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              backgroundColor: 'var(--bg-color)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Bell size={20} style={{ color: 'var(--primary)' }} />
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>Уведомления</h3>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                {notifications.some(n => !n.read) && (
                  <button 
                    onClick={handleMarkAllNotificationsRead} 
                    className="btn btn-text"
                    style={{ fontSize: '0.8rem', padding: '4px 8px', color: 'var(--primary)', fontWeight: 600 }}
                  >
                    Отметить все как прочитанные
                  </button>
                )}
                <button className="btn btn-text" style={{ padding: '4px' }} onClick={() => setIsNotificationsOpen(false)}>
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Notification List */}
            <div style={{
              flex: 1, padding: '24px', overflowY: 'auto', backgroundColor: '#f9fafb',
              display: 'flex', flexDirection: 'column', gap: '12px'
            }}>
              {notifications.length === 0 ? (
                <div style={{
                  textAlign: 'center', padding: '40px 10px', color: 'var(--text-muted)',
                  fontSize: '0.86rem'
                }}>
                  У вас нет уведомлений. 👍
                </div>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} style={{
                    padding: '16px 20px', borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-color)',
                    backgroundColor: n.read ? '#ffffff' : 'var(--primary-light)',
                    display: 'flex', flexDirection: 'column', gap: '6px',
                    position: 'relative', transition: 'all 0.3s ease',
                    boxShadow: n.read ? 'none' : 'var(--shadow-sm)'
                  }}>
                    {!n.read && (
                      <span style={{
                        position: 'absolute', top: '16px', right: '16px',
                        width: '8px', height: '8px', backgroundColor: 'var(--primary)',
                        borderRadius: '50%'
                      }}></span>
                    )}
                    <strong style={{ fontSize: '0.92rem', color: 'var(--text-main)', display: 'block', paddingRight: '20px' }}>
                      {n.title}
                    </strong>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                      {n.message}
                    </p>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                      {new Date(n.createdAt).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))
              )}
            </div>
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
