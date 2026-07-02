import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, query, addDoc } from 'firebase/firestore';
import { Search, ShoppingCart, Check, Star, Plus, Minus, MessageSquare, Heart } from 'lucide-react';
import ReviewsModal from '../components/ReviewsModal';
const categoryBannerData = {
  All: {
    title: 'Технологии для вашего комфорта',
    description: 'Откройте для себя широкий выбор оригинальной техники в магазине Sulpak по самым лучшим ценам с гарантией.',
    badge: 'Каталог',
    image: 'https://images.unsplash.com/photo-1468495244123-6c6c332eeece?auto=format&fit=crop&w=600&q=80',
  },
  Smartphones: {
    title: 'Смартфоны нового поколения',
    description: 'Будьте всегда на связи с флагманскими смартфонами от ведущих мировых брендов по отличным ценам.',
    badge: 'Телефоны',
    image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80',
  },
  Laptops: {
    title: 'Мощные ноутбуки и ПК',
    description: 'Для работы, учебы и гейминга. Выберите идеальный компьютер под любые задачи с высокой производительностью.',
    badge: 'Ноутбуки & ПК',
    image: 'https://images.unsplash.com/photo-1496181130204-7552cc145cdb?auto=format&fit=crop&w=600&q=80',
  },
  Audio: {
    title: 'Кристально чистый звук',
    description: 'Наушники, беспроводные колонки и аудиосистемы. Погрузитесь в мир качественного звучания и глубоких басов.',
    badge: 'Аудиотехника',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
  },
  'Home Appliances': {
    title: 'Бытовая техника для дома',
    description: 'Сделайте свою жизнь проще с технологичной бытовой техникой для кухни, стирки и уборки дома.',
    badge: 'Бытовая техника',
    image: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=600&q=80',
  },
  Accessories: {
    title: 'Стильные аксессуары',
    description: 'Чехлы, умные часы, зарядные устройства и другие полезные аксессуары для ваших любимых гаджетов.',
    badge: 'Аксессуары',
    image: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=600&q=80',
  }
};

export default function Home({ user, addToCart, cart, selectedCategory, setSelectedCategory, formatPrice, wishlist, toggleWishlist }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [quantities, setQuantities] = useState({});
  const [selectedReviewsProduct, setSelectedReviewsProduct] = useState(null);
  const [isReviewsModalOpen, setIsReviewsModalOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const handleSeedDatabase = async () => {
    setSeeding(true);
    try {
      const mockProducts = [
        // Smartphones
        {
          name: 'iPhone 15 Pro Max',
          price: 650000,
          category: 'Smartphones',
          stock: 12,
          description: 'Флагманский смартфон Apple с титановым корпусом, мощным процессором A17 Pro и профессиональной тройной камерой.',
          imageUrl: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=400&q=80',
          sellerId: 'sulpak-official',
          sellerName: 'Sulpak Official',
          createdAt: new Date().toISOString(),
          rating: 4.7,
          ratingCount: 3
        },
        {
          name: 'Samsung Galaxy S24 Ultra',
          price: 620000,
          category: 'Smartphones',
          stock: 8,
          description: 'Премиальный смартфон Samsung с искусственным интеллектом Galaxy AI, встроенным пером S Pen и зумом 100x.',
          imageUrl: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?auto=format&fit=crop&w=400&q=80',
          sellerId: 'sulpak-official',
          sellerName: 'Sulpak Official',
          createdAt: new Date().toISOString(),
          rating: 4.7,
          ratingCount: 3
        },
        {
          name: 'Xiaomi 14 Ultra',
          price: 550000,
          category: 'Smartphones',
          stock: 5,
          description: 'Фотофлагман Xiaomi с легендарной оптикой Leica, дюймовым сенсором и ультрабыстрой зарядкой 90 Вт.',
          imageUrl: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=400&q=80',
          sellerId: 'sulpak-official',
          sellerName: 'Sulpak Official',
          createdAt: new Date().toISOString(),
          rating: 4.3,
          ratingCount: 3
        },
        // Laptops
        {
          name: 'MacBook Pro 16 M3 Max',
          price: 1800000,
          category: 'Laptops',
          stock: 4,
          description: 'Профессиональный ноутбук Apple для разработчиков и дизайнеров. Экран Liquid Retina XDR, феноменальная автономность.',
          imageUrl: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=400&q=80',
          sellerId: 'sulpak-official',
          sellerName: 'Sulpak Official',
          createdAt: new Date().toISOString(),
          rating: 5.0,
          ratingCount: 3
        },
        {
          name: 'ASUS ROG Zephyrus G16',
          price: 1200000,
          category: 'Laptops',
          stock: 6,
          description: 'Мощный игровой ноутбук с процессором Intel Core Ultra 9 и видеокартой NVIDIA RTX 4080. Экран OLED 240Гц.',
          imageUrl: 'https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=400&q=80',
          sellerId: 'sulpak-official',
          sellerName: 'Sulpak Official',
          createdAt: new Date().toISOString(),
          rating: 4.7,
          ratingCount: 3
        },
        {
          name: 'Lenovo ThinkPad X1 Carbon',
          price: 950000,
          category: 'Laptops',
          stock: 7,
          description: 'Премиальный ультрабук для бизнеса в прочном легком корпусе, с легендарной влагозащищенной клавиатурой и высокой автономностью.',
          imageUrl: 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=400&q=80',
          sellerId: 'sulpak-official',
          sellerName: 'Sulpak Official',
          createdAt: new Date().toISOString(),
          rating: 4.7,
          ratingCount: 3
        },
        // Audio
        {
          name: 'Sony WH-1000XM5',
          price: 180000,
          category: 'Audio',
          stock: 15,
          description: 'Полноразмерные наушники с лучшим на рынке активным шумоподавлением ANC, качественным звуком и 30 часами работы.',
          imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=400&q=80',
          sellerId: 'sulpak-official',
          sellerName: 'Sulpak Official',
          createdAt: new Date().toISOString(),
          rating: 4.7,
          ratingCount: 3
        },
        {
          name: 'Apple AirPods Pro 2',
          price: 125000,
          category: 'Audio',
          stock: 20,
          description: 'Беспроводные наушники с чипом H2, улучшенным шумоподавлением, адаптивным звуком и зарядным кейсом Type-C.',
          imageUrl: 'https://images.unsplash.com/photo-1588449668365-d15e397f6787?auto=format&fit=crop&w=400&q=80',
          sellerId: 'sulpak-official',
          sellerName: 'Sulpak Official',
          createdAt: new Date().toISOString(),
          rating: 5.0,
          ratingCount: 3
        },
        {
          name: 'JBL Charge 5',
          price: 75000,
          category: 'Audio',
          stock: 12,
          description: 'Портативная водонепроницаемая колонка с мощным звуком JBL Original Pro, басовыми излучателями и функцией Powerbank.',
          imageUrl: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=400&q=80',
          sellerId: 'sulpak-official',
          sellerName: 'Sulpak Official',
          createdAt: new Date().toISOString(),
          rating: 4.7,
          ratingCount: 3
        },
        // Home Appliances
        {
          name: 'Dyson V15 Detect',
          price: 380000,
          category: 'Home Appliances',
          stock: 9,
          description: 'Мощный беспроводной пылесос Dyson с лазерной подсветкой пыли, умной регулировкой мощности и ЖК-дисплеем.',
          imageUrl: 'https://images.unsplash.com/photo-1558317374-067fb5f30001?auto=format&fit=crop&w=400&q=80',
          sellerId: 'sulpak-official',
          sellerName: 'Sulpak Official',
          createdAt: new Date().toISOString(),
          rating: 4.7,
          ratingCount: 3
        },
        {
          name: 'DeLonghi Magnifica Start',
          price: 290000,
          category: 'Home Appliances',
          stock: 5,
          description: 'Автоматическая кофемашина с сенсорной панелью управления, встроенной кофемолкой и ручным капучинатором.',
          imageUrl: 'https://images.unsplash.com/photo-1517142089942-ba376cf32a2e?auto=format&fit=crop&w=400&q=80',
          sellerId: 'sulpak-official',
          sellerName: 'Sulpak Official',
          createdAt: new Date().toISOString(),
          rating: 4.7,
          ratingCount: 3
        },
        {
          name: 'Xiaomi Smart Air Purifier 4',
          price: 65000,
          category: 'Home Appliances',
          stock: 14,
          description: 'Умный очиститель воздуха с трехслойным фильтром HEPA, датчиком частиц PM2.5 и управлением через приложение Mi Home.',
          imageUrl: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=400&q=80',
          sellerId: 'sulpak-official',
          sellerName: 'Sulpak Official',
          createdAt: new Date().toISOString(),
          rating: 4.3,
          ratingCount: 3
        },
        // Accessories
        {
          name: 'Apple Watch Series 9',
          price: 220000,
          category: 'Accessories',
          stock: 11,
          description: 'Умные часы с новым мощным процессором S9, ярким экраном Retina и революционным жестом управления Double Tap.',
          imageUrl: 'https://images.unsplash.com/photo-1434494878577-86c23bcb06b9?auto=format&fit=crop&w=400&q=80',
          sellerId: 'sulpak-official',
          sellerName: 'Sulpak Official',
          createdAt: new Date().toISOString(),
          rating: 4.7,
          ratingCount: 3
        },
        {
          name: 'Logitech MX Master 3S',
          price: 55000,
          category: 'Accessories',
          stock: 18,
          description: 'Эргономичная беспроводная мышь с бесшумными кнопками, скоростным колесом прокрутки MagSpeed и сенсором 8000 DPI.',
          imageUrl: 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=400&q=80',
          sellerId: 'sulpak-official',
          sellerName: 'Sulpak Official',
          createdAt: new Date().toISOString(),
          rating: 5.0,
          ratingCount: 3
        },
        {
          name: 'Samsung T7 Shield 2TB',
          price: 95000,
          category: 'Accessories',
          stock: 10,
          description: 'Портативный внешний SSD накопитель в защищенном от падений, воды и пыли корпусе. Скорость чтения до 1050 МБ/с.',
          imageUrl: 'https://images.unsplash.com/photo-1563127831-8e59d90426f0?auto=format&fit=crop&w=400&q=80',
          sellerId: 'sulpak-official',
          sellerName: 'Sulpak Official',
          createdAt: new Date().toISOString(),
          rating: 4.7,
          ratingCount: 3
        }
      ];

      const reviewTemplates = [
        {
          buyerName: 'Александр',
          comments: [
            'Отличный товар, полностью оправдал ожидания! Рекомендую.',
            'Шикарное качество сборки и отличная функциональность.',
            'Очень доволен покупкой. Пользуюсь каждый день!'
          ]
        },
        {
          buyerName: 'Мария',
          comments: [
            'Очень красивая и удобная вещь. Доставили быстро!',
            'Работает безупречно, никаких нареканий нет.',
            'За свои деньги это лучший выбор на рынке.'
          ]
        },
        {
          buyerName: 'Дмитрий',
          comments: [
            'Качество на высоте. Спасибо Sulpak за отличную цену!',
            'Все характеристики соответствуют описанию, очень мощный девайс.',
            'Рекомендую к покупке, отличный гаджет!'
          ]
        }
      ];

      for (const p of mockProducts) {
        // Write product
        const docRef = await addDoc(collection(db, 'products'), {
          name: p.name,
          price: p.price,
          category: p.category,
          stock: p.stock,
          description: p.description,
          imageUrl: p.imageUrl,
          sellerId: p.sellerId,
          sellerName: p.sellerName,
          createdAt: p.createdAt,
          rating: p.rating,
          ratingCount: p.ratingCount
        });

        // Write 3 reviews for this product
        const ratings = [5, 4, 5];
        if (p.rating === 5.0) {
          ratings[1] = 5;
        } else if (p.rating === 4.3) {
          ratings[1] = 4;
          ratings[2] = 4;
        }

        for (let i = 0; i < 3; i++) {
          const template = reviewTemplates[i];
          await addDoc(collection(db, 'reviews'), {
            productId: docRef.id,
            productName: p.name,
            sellerId: p.sellerId,
            buyerId: `mock-buyer-id-${i + 1}`,
            buyerName: template.buyerName,
            rating: ratings[i],
            comment: template.comments[i],
            createdAt: new Date(Date.now() - i * 86400000).toISOString()
          });
        }
      }

      alert("База данных успешно заполнена! Добавлено 15 товаров (по 3 в каждую категорию) и 45 отзывов.");
    } catch (err) {
      console.error("Seeding error:", err);
      alert("Не удалось загрузить товары: " + err.message);
    } finally {
      setSeeding(false);
    }
  };

  const handleIncreaseQty = (productId, stock) => {
    setQuantities(prev => {
      const current = prev[productId] || 1;
      if (current < stock) {
        return { ...prev, [productId]: current + 1 };
      }
      return prev;
    });
  };

  const handleDecreaseQty = (productId) => {
    setQuantities(prev => {
      const current = prev[productId] || 1;
      if (current > 1) {
        return { ...prev, [productId]: current - 1 };
      }
      return prev;
    });
  };

  const categories = ['All', 'Smartphones', 'Laptops', 'Audio', 'Home Appliances', 'Accessories'];

  useEffect(() => {
    const q = query(collection(db, 'products'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const prods = [];
      snapshot.forEach((doc) => {
        prods.push({ id: doc.id, ...doc.data() });
      });
      setProducts(prods);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching products:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filteredProducts = products
    .filter(p => {
      const isApproved = p.approved !== false;
      const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            p.description?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
      return isApproved && matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      if (sortBy === 'rating-desc') return (b.rating || 0) - (a.rating || 0);
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });

  const isItemInCart = (id) => {
    return cart.some(item => item.id === id);
  };

  return (
    <div className="container animate-fade" style={{ padding: '40px 20px' }}>
      
      {/* Category Header Banner */}
      <div style={{
        backgroundColor: 'var(--primary-light)',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--primary-border)',
        padding: '40px 50px',
        marginBottom: '40px',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '40px',
        minHeight: '260px',
        flexWrap: 'wrap'
      }}>
        {/* Floating background gadgets inside the banner (non-grid, scattered layout) */}
        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 0, overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: '10%', left: '15%', fontSize: '4.5rem', opacity: 0.05, transform: 'rotate(-15deg)', filter: 'blur(0.5px)' }}>💻</div>
          <div style={{ position: 'absolute', bottom: '10%', left: '35%', fontSize: '3.5rem', opacity: 0.05, transform: 'rotate(25deg)' }}>📱</div>
          <div style={{ position: 'absolute', top: '35%', left: '50%', fontSize: '3rem', opacity: 0.04, transform: 'rotate(10deg)' }}>🎧</div>
          <div style={{ position: 'absolute', top: '25%', left: '5%', fontSize: '2.5rem', opacity: 0.04, transform: 'rotate(-30deg)' }}>⌚</div>
          <div style={{ position: 'absolute', bottom: '20%', left: '12%', fontSize: '3.8rem', opacity: 0.05, transform: 'rotate(20deg)' }}>🎮</div>
          <div style={{ position: 'absolute', bottom: '15%', left: '55%', fontSize: '3rem', opacity: 0.04, transform: 'rotate(-12deg)' }}>📷</div>
        </div>

        {/* Decorative background pattern inside the banner */}
        <div style={{
          position: 'absolute',
          top: '-20px',
          right: '-20px',
          fontSize: '12rem',
          opacity: 0.05,
          transform: 'rotate(15deg)',
          pointerEvents: 'none',
          userSelect: 'none',
          zIndex: 0
        }}>
          {selectedCategory === 'Smartphones' ? '📱' :
           selectedCategory === 'Laptops' ? '💻' :
           selectedCategory === 'Audio' ? '🎧' :
           selectedCategory === 'Home Appliances' ? '🔌' :
           selectedCategory === 'Accessories' ? '⌚' : '🔋'}
        </div>
        
        <div style={{ flex: '1 1 500px', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', zIndex: 1 }}>
          <span className="badge badge-danger" style={{ marginBottom: '16px' }}>Акция</span>
          <h1 style={{ fontSize: '2.55rem', fontWeight: 800, margin: '0 0 12px 0', lineHeight: 1.2 }}>
            {categoryBannerData[selectedCategory]?.title}
          </h1>
          <p style={{ fontSize: '1.05rem', color: 'var(--text-muted)', maxWidth: '580px', margin: '0 0 25px 0', lineHeight: 1.5 }}>
            {categoryBannerData[selectedCategory]?.description}
          </p>
          <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={() => {
              const el = document.getElementById('catalog-controls');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}>
              Смотреть Каталог
            </button>
            <button className="btn btn-secondary" onClick={handleSeedDatabase} disabled={seeding} style={{ whiteSpace: 'nowrap' }}>
              {seeding ? 'Загрузка...' : '✨ Загрузить демо-товары'}
            </button>
          </div>
        </div>

        {/* Dynamic Category Image */}
        <div className="banner-image-container" style={{
          flex: '0 1 320px',
          width: '100%',
          height: '200px',
          borderRadius: 'var(--radius-md)',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-lg)',
          border: '3px solid #ffffff',
          position: 'relative',
          zIndex: 1
        }}>
          <img
            key={selectedCategory}
            src={categoryBannerData[selectedCategory]?.image}
            alt={selectedCategory}
            className="animate-fade"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover'
            }}
          />
        </div>
      </div>

      <div id="catalog-controls" style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '20px',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '30px'
      }}>
        <div style={{ position: 'relative', maxWidth: '400px', width: '100%' }}>
          <Search size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            className="form-input"
            placeholder="Поиск товаров..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ paddingLeft: '46px' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-muted)' }}>Сортировка:</span>
          <select 
            className="form-select" 
            style={{ width: '180px', padding: '10px 14px' }}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Сначала новые</option>
            <option value="price-asc">Дешевле</option>
            <option value="price-desc">Дороже</option>
            <option value="rating-desc">По рейтингу</option>
          </select>
        </div>
      </div>

      <div style={{
        display: 'flex',
        gap: '10px',
        overflowX: 'auto',
        paddingBottom: '15px',
        marginBottom: '35px',
        borderBottom: '1px solid var(--border-color)'
      }}>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`btn ${selectedCategory === cat ? 'btn-primary' : 'btn-secondary'}`}
            style={{
              whiteSpace: 'nowrap',
              borderRadius: '9999px',
              padding: '8px 18px',
              fontSize: '0.85rem'
            }}
          >
            {cat === 'All' ? 'Все категории' : 
             cat === 'Smartphones' ? 'Смартфоны' :
             cat === 'Laptops' ? 'Ноутбуки' :
             cat === 'Audio' ? 'Аудиотехника' :
             cat === 'Home Appliances' ? 'Бытовая техника' : 'Аксессуары'}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '300px' }}>
          <div className="spinner"></div>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '80px 20px',
          backgroundColor: '#ffffff',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-color)',
          color: 'var(--text-muted)'
        }}>
          <span style={{ fontSize: '3rem' }}>🔍</span>
          <h3 style={{ margin: '15px 0 8px 0', fontSize: '1.2rem', fontWeight: 700 }}>Ничего не найдено</h3>
          <p style={{ fontSize: '0.9rem' }}>Попробуйте изменить поисковый запрос или выбрать другую категорию.</p>
        </div>
      ) : (
        <div className="product-grid">
          {filteredProducts.map((p) => {
            const inCart = isItemInCart(p.id);
            return (
              <div key={p.id} className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                <div className="card-img-wrapper" style={{
                  height: '220px',
                  backgroundColor: 'var(--primary-light)',
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderBottom: '1px solid var(--border-color)',
                  overflow: 'hidden'
                }}>
                  {/* Wishlist Heart Button */}
                  {(!user || user.role === 'buyer') && (
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleWishlist(p.id); }}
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
                      title={wishlist.includes(p.id) ? 'Убрать из избранного' : 'Добавить в избранное'}
                    >
                      <Heart
                        size={18}
                        fill={wishlist.includes(p.id) ? 'var(--accent-red)' : 'none'}
                        color={wishlist.includes(p.id) ? 'var(--accent-red)' : 'var(--text-muted)'}
                      />
                    </button>
                  )}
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
                    <img 
                      src={p.imageUrl} 
                      alt={p.name} 
                    />
                  ) : (
                    <span style={{ fontSize: '4rem' }}>
                      {p.category === 'Smartphones' ? '📱' : 
                       p.category === 'Laptops' ? '💻' : 
                       p.category === 'Audio' ? '🎧' : '🔌'}
                    </span>
                  )}
                  
                  <div style={{ position: 'absolute', top: '12px', left: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {p.price > 500000 && (
                      <span className="badge badge-danger">Premium</span>
                    )}
                    {p.stock <= 2 && p.stock > 0 && (
                      <span className="badge badge-danger" style={{ fontSize: '0.65rem' }}>Мало в наличии</span>
                    )}
                    {p.stock === 0 && (
                      <span className="badge badge-muted" style={{ fontSize: '0.65rem' }}>Нет на складе</span>
                    )}
                  </div>
                </div>

                <div style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.05em' }}>
                        {p.category}
                      </span>
                      <div 
                        onClick={() => {
                          setSelectedReviewsProduct(p);
                          setIsReviewsModalOpen(true);
                        }}
                        style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: '4px', 
                          fontSize: '0.8rem', 
                          fontWeight: 600,
                          cursor: 'pointer',
                          padding: '4px 8px',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'rgba(253, 224, 71, 0.15)',
                          color: '#a16207',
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

                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '8px', lineHeight: 1.4 }}>
                      {p.name}
                    </h3>
                    
                    <p style={{
                      fontSize: '0.82rem',
                      color: 'var(--text-muted)',
                      lineHeight: 1.4,
                      marginBottom: '10px',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      height: '36px'
                    }}>
                      {p.description || 'Описание товара отсутствует.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedReviewsProduct(p);
                        setIsReviewsModalOpen(true);
                      }}
                      className="btn-text"
                      style={{
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        color: 'var(--primary)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        cursor: 'pointer',
                        padding: 0,
                        border: 'none',
                        background: 'none',
                        marginBottom: '10px'
                      }}
                    >
                      <MessageSquare size={14} /> Отзывы и оценки ({p.ratingCount || 0})
                    </button>
                  </div>

                  <div>
                    <div style={{
                      fontSize: '0.78rem',
                      color: 'var(--text-muted)',
                      borderTop: '1px solid var(--border-color)',
                      paddingTop: '12px',
                      marginBottom: '12px',
                      display: 'flex',
                      justifyContent: 'space-between'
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

                      <div style={{ flex: 1, maxWidth: '160px' }}>
                        {(!user || user.role === 'buyer') ? (
                          inCart ? (
                            <button
                              className="btn btn-secondary"
                              style={{
                                padding: '8px 14px',
                                borderRadius: 'var(--radius-md)',
                                width: '100%',
                                height: '38px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '6px'
                              }}
                              disabled
                            >
                              <Check size={16} /> В корзине
                            </button>
                          ) : p.stock === 0 ? (
                            <button
                              className="btn btn-secondary"
                              style={{
                                padding: '8px 14px',
                                borderRadius: 'var(--radius-md)',
                                width: '100%',
                                height: '38px'
                              }}
                              disabled
                            >
                              Ожидается
                            </button>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
                              <button
                                className="btn btn-primary"
                                onClick={() => addToCart(p, quantities[p.id] || 1)}
                                style={{
                                  padding: '8px 14px',
                                  borderRadius: 'var(--radius-md)',
                                  width: '100%',
                                  height: '38px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '6px'
                                }}
                              >
                                <ShoppingCart size={16} /> Купить
                              </button>

                              <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                border: '1px solid var(--border-color)',
                                borderRadius: 'var(--radius-sm)',
                                overflow: 'hidden',
                                backgroundColor: 'var(--bg-color)',
                                height: '30px',
                                width: '100%'
                              }}>
                                <button
                                  type="button"
                                  onClick={() => handleDecreaseQty(p.id)}
                                  style={{ border: 'none', background: 'none', padding: '0 8px', cursor: 'pointer', display: 'flex', alignItems: 'center', height: '100%' }}
                                >
                                  <Minus size={10} />
                                </button>
                                <span style={{ fontSize: '0.75rem', fontWeight: 600, textAlign: 'center', color: 'var(--text-main)' }}>
                                  Кол-во: {quantities[p.id] || 1}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleIncreaseQty(p.id, p.stock)}
                                  disabled={(quantities[p.id] || 1) >= p.stock}
                                  style={{ border: 'none', background: 'none', padding: '0 8px', cursor: 'pointer', display: 'flex', alignItems: 'center', height: '100%', opacity: (quantities[p.id] || 1) >= p.stock ? 0.5 : 1 }}
                                >
                                  <Plus size={10} />
                                </button>
                              </div>
                            </div>
                          )
                        ) : (
                          user.uid === p.sellerId ? (
                            <span className="badge badge-primary" style={{ display: 'block', width: '100%', textAlign: 'center' }}>Ваш товар</span>
                          ) : null
                        )}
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
        onClose={() => {
          setIsReviewsModalOpen(false);
          setSelectedReviewsProduct(null);
        }}
        product={selectedReviewsProduct}
        user={user}
      />

    </div>
  );
}
