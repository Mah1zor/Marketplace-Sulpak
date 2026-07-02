import React, { useState, useEffect } from 'react';
import { isFirebaseConfigured, auth, db } from './firebase';
import FirebaseSetup from './components/FirebaseSetup';
import Navbar from './components/Navbar';
import CartDrawer from './components/CartDrawer';
import CatalogDrawer from './components/CatalogDrawer';
import Home from './pages/Home';
import LoginRegister from './pages/LoginRegister';
import SellerDashboard from './pages/SellerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import BuyerDashboard from './pages/BuyerDashboard';
import Wishlist from './pages/Wishlist';
import Settings from './pages/Settings';
import BannedView from './components/BannedView';

import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, writeBatch, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';

export default function App() {
  const [configured, setConfigured] = useState(isFirebaseConfigured() && !!auth && !!db);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  
  const [cart, setCart] = useState(() => {
    const localCart = localStorage.getItem('sulpak_cart');
    return localCart ? JSON.parse(localCart) : [];
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  const [wishlist, setWishlist] = useState(() => {
    const localWishlist = localStorage.getItem('sulpak_wishlist');
    return localWishlist ? JSON.parse(localWishlist) : [];
  });

  const [currentView, setView] = useState('home');

  // New elevated state variables
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [currency, setCurrencyState] = useState(() => localStorage.getItem('sulpak_currency') || 'KZT');
  const [theme, setThemeState] = useState(() => localStorage.getItem('sulpak_theme') || 'light');

  const setCurrency = (val) => {
    localStorage.setItem('sulpak_currency', val);
    setCurrencyState(val);
  };

  const setTheme = (val) => {
    localStorage.setItem('sulpak_theme', val);
    setThemeState(val);
  };

  // Sync theme attribute with DOM root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Convert prices dynamically based on selected currency
  const formatPrice = (priceInKzt) => {
    if (currency === 'USD') {
      return `${Math.round(priceInKzt / 470).toLocaleString()} $`;
    }
    if (currency === 'RUB') {
      return `${Math.round(priceInKzt / 5.2).toLocaleString()} ₽`;
    }
    return `${priceInKzt.toLocaleString()} ₸`;
  };

  useEffect(() => {
    localStorage.setItem('sulpak_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('sulpak_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  const toggleWishlist = async (productId) => {
    setWishlist(prev => {
      const exists = prev.includes(productId);
      const updated = exists ? prev.filter(id => id !== productId) : [...prev, productId];
      // Sync with Firestore if logged in
      if (user && user.uid) {
        const userRef = doc(db, 'users', user.uid);
        if (exists) {
          updateDoc(userRef, { wishlist: arrayRemove(productId) }).catch(console.error);
        } else {
          updateDoc(userRef, { wishlist: arrayUnion(productId) }).catch(console.error);
        }
      }
      return updated;
    });
  };

  useEffect(() => {
    if (!configured) {
      setAuthLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (authUser) => {
      setAuthLoading(true);
      if (authUser) {
        try {
          const userDoc = await getDoc(doc(db, 'users', authUser.uid));
          if (userDoc.exists()) {
            const profile = userDoc.data();
            if (profile.isBanned) {
              setUser(profile);
              setView('banned');
              setAuthLoading(false);
              return;
            }
            setUser(profile);
            // Sync wishlist
            const localWl = JSON.parse(localStorage.getItem('sulpak_wishlist') || '[]');
            const firestoreWl = profile.wishlist || [];
            const merged = [...new Set([...firestoreWl, ...localWl])];
            setWishlist(merged);
            localStorage.setItem('sulpak_wishlist', JSON.stringify(merged));
            if (localWl.length > 0 && JSON.stringify(merged) !== JSON.stringify(firestoreWl)) {
              updateDoc(doc(db, 'users', authUser.uid), { wishlist: merged }).catch(console.error);
            }
            
            if (currentView === 'login') {
              if (profile.role === 'admin') setView('admin-dashboard');
              else if (profile.role === 'seller') setView('seller-dashboard');
              else setView('home');
            }
          } else {
            setUser(null);
            setView('login');
          }
        } catch (err) {
          console.error("Error loading user profile:", err);
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, [configured]);

  const addToCart = (product, quantity = 1) => {
    setCart((prevCart) => {
      const existing = prevCart.find((item) => item.id === product.id);
      const maxStock = product.stock || 0;
      const effectivePrice = product.discount > 0 
        ? product.price * (1 - product.discount / 100) 
        : product.price;

      const itemToAdd = { 
        ...product, 
        originalPrice: product.price,
        price: effectivePrice 
      };

      if (existing) {
        return prevCart.map((item) =>
          item.id === product.id ? { ...item, quantity: Math.min(maxStock, item.quantity + quantity) } : item
        );
      }
      return [...prevCart, { ...itemToAdd, quantity: Math.min(maxStock, quantity) }];
    });
    setIsCartOpen(true);
  };

  const updateQuantity = (id, quantity) => {
    if (quantity <= 0) {
      removeFromCart(id);
      return;
    }
    setCart((prevCart) =>
      prevCart.map((item) => {
        if (item.id === id) {
          const maxStock = item.stock || 0;
          return { ...item, quantity: Math.min(maxStock, quantity) };
        }
        return item;
      })
    );
  };

  const removeFromCart = (id) => {
    setCart((prevCart) => prevCart.filter((item) => item.id !== id));
  };

  const handleCheckout = async (deliveryAddress) => {
    if (!user) {
      alert("Пожалуйста, войдите в систему для оформления заказа.");
      setView('login');
      setIsCartOpen(false);
      return;
    }

    setIsCheckingOut(true);

    try {
      // Check if user is banned before creating the order
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists() && userDoc.data().isBanned) {
        alert("Ваш аккаунт заблокирован администратором. Оформление заказа невозможно.");
        await signOut(auth);
        setUser(null);
        setView('login');
        setIsCheckingOut(false);
        setIsCartOpen(false);
        return;
      }

      if (deliveryAddress && deliveryAddress !== user.address) {
        try {
          await updateDoc(doc(db, 'users', user.uid), { address: deliveryAddress });
          setUser(prev => ({ ...prev, address: deliveryAddress }));
        } catch (addrErr) {
          console.error("Failed to save default delivery address:", addrErr);
        }
      }

      const firebaseConfig = JSON.parse(localStorage.getItem('sulpak_firebase_config') || '{}');
      const orderPayload = {
        buyerId: user.uid,
        buyerName: user.name,
        buyerEmail: user.email,
        buyerAddress: deliveryAddress || null,
        items: cart.map(item => ({
          productId: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          sellerId: item.sellerId,
          sellerName: item.sellerName
        })),
        totalAmount: cart.reduce((sum, item) => sum + (item.price * item.quantity), 0),
        status: 'Pending',
        createdAt: new Date().toISOString(),
        firebaseConfig
      };

      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(orderPayload)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Ошибка при оформлении заказа');
      }

      const result = await response.json();
      
      const batch = writeBatch(db);
      for (const item of cart) {
        const productRef = doc(db, 'products', item.id);
        const productSnap = await getDoc(productRef);
        if (productSnap.exists()) {
          const currentStock = productSnap.data().stock || 0;
          batch.update(productRef, { stock: Math.max(0, currentStock - item.quantity) });
        }
      }
      await batch.commit();

      setCart([]);
      setIsCartOpen(false);
      setView('buyer-orders');
      alert(`Заказ #${result.orderId.slice(-8).toUpperCase()} успешно оформлен!`);

    } catch (err) {
      console.error("Checkout error:", err);
      alert("Не удалось оформить заказ: " + err.message);
    } finally {
      setIsCheckingOut(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      setView('home');
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  if (!configured) {
    return <FirebaseSetup />;
  }

  if (authLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', backgroundColor: '#f7f9f6' }}>
        <div className="spinner"></div>
      </div>
    );
  }

  if (user && user.isBanned) {
    return <BannedView user={user} onLogout={handleLogout} />;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      
      <Navbar 
        user={user} 
        cartCount={cart.reduce((sum, item) => sum + item.quantity, 0)} 
        onCartOpen={() => setIsCartOpen(true)}
        onCatalogOpen={() => setIsCatalogOpen(true)}
        currentView={currentView}
        setView={setView}
        onLogout={handleLogout}
        wishlistCount={wishlist.length}
      />

      <main style={{ flex: 1 }}>
        {currentView === 'home' && (
          <Home 
            user={user} 
            addToCart={addToCart} 
            cart={cart}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            formatPrice={formatPrice}
            wishlist={wishlist}
            toggleWishlist={toggleWishlist}
          />
        )}
        
        {currentView === 'login' && (
          <LoginRegister 
            onAuthSuccess={(profile) => {
              setUser(profile);
              if (profile.role === 'admin') setView('admin-dashboard');
              else if (profile.role === 'seller') setView('seller-dashboard');
              else setView('home');
            }} 
          />
        )}

        {currentView === 'settings' && (
          <Settings 
            user={user} 
            setUser={setUser}
            theme={theme}
            setTheme={setTheme}
            currency={currency}
            setCurrency={setCurrency}
          />
        )}

        {currentView === 'wishlist' && (
          <Wishlist
            user={user}
            addToCart={addToCart}
            cart={cart}
            formatPrice={formatPrice}
            wishlist={wishlist}
            toggleWishlist={toggleWishlist}
            setView={setView}
          />
        )}
        {currentView === 'buyer-orders' && <BuyerDashboard user={user} formatPrice={formatPrice} />}
        {currentView === 'seller-dashboard' && <SellerDashboard user={user} formatPrice={formatPrice} />}
        {currentView === 'admin-dashboard' && <AdminDashboard user={user} formatPrice={formatPrice} />}
      </main>

      <CartDrawer 
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        updateQuantity={updateQuantity}
        removeFromCart={removeFromCart}
        onCheckout={handleCheckout}
        isCheckingOut={isCheckingOut}
        user={user}
        formatPrice={formatPrice}
      />

      <CatalogDrawer 
        isOpen={isCatalogOpen}
        onClose={() => setIsCatalogOpen(false)}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        setView={setView}
      />

      <footer style={{
        backgroundColor: 'var(--card-bg)',
        borderTop: '1px solid var(--border-color)',
        padding: '30px 0',
        marginTop: 'auto'
      }}>
        <div className="container flex flex-wrap align-center justify-between gap-20">
          <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            © {new Date().getFullYear()} Sulpak Store. Все права защищены.
          </span>
          <div className="flex gap-20" style={{ fontSize: '0.85rem' }}>
            <a href="#" className="btn-text" onClick={(e) => { e.preventDefault(); setView('home'); }}>Каталог</a>
            <span style={{ color: 'var(--border-color)' }}>|</span>
            <a href="#" className="btn-text">О нас</a>
            <span style={{ color: 'var(--border-color)' }}>|</span>
            <a href="#" className="btn-text">Контакты</a>
          </div>
        </div>
      </footer>

    </div>
  );
}
