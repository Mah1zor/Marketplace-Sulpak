import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";

// User's Firebase configuration hardcoded as the default fallback
const defaultFirebaseConfig = {
  apiKey: "AIzaSyAyoLRL53482L0-cez8_PBkrL4odlICk-k",
  authDomain: "marketplace-a59bb.firebaseapp.com",
  projectId: "marketplace-a59bb",
  storageBucket: "marketplace-a59bb.firebasestorage.app",
  messagingSenderId: "154771513638",
  appId: "1:154771513638:web:291f244aeb8db7dde5e1e7",
  measurementId: "G-YHX3CL0C8N"
};

export async function handler(event, context) {
  try {
    const body = event.body ? JSON.parse(event.body) : {};
    const { firebaseConfig } = body;

    const config = {
      apiKey: process.env.VITE_FIREBASE_API_KEY || (firebaseConfig && firebaseConfig.apiKey) || defaultFirebaseConfig.apiKey,
      authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN || (firebaseConfig && firebaseConfig.authDomain) || defaultFirebaseConfig.authDomain,
      projectId: process.env.VITE_FIREBASE_PROJECT_ID || (firebaseConfig && firebaseConfig.projectId) || defaultFirebaseConfig.projectId,
      storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET || (firebaseConfig && firebaseConfig.storageBucket) || defaultFirebaseConfig.storageBucket,
      messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID || (firebaseConfig && firebaseConfig.messagingSenderId) || defaultFirebaseConfig.messagingSenderId,
      appId: process.env.VITE_FIREBASE_APP_ID || (firebaseConfig && firebaseConfig.appId) || defaultFirebaseConfig.appId
    };

    if (!config.apiKey || !config.projectId) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Firebase credentials not configured on server" })
      };
    }

    const app = getApps().length === 0 ? initializeApp(config) : getApp();
    const db = getFirestore(app);

    const usersSnap = await getDocs(collection(db, "users"));
    const productsSnap = await getDocs(collection(db, "products"));
    const ordersSnap = await getDocs(collection(db, "orders"));

    const totalRevenue = [];
    ordersSnap.forEach(doc => {
      const data = doc.data();
      if (data.totalAmount) totalRevenue.push(data.totalAmount);
    });
    
    const sumRevenue = totalRevenue.reduce((a, b) => a + b, 0);

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        usersCount: usersSnap.size,
        productsCount: productsSnap.size,
        ordersCount: ordersSnap.size,
        turnover: sumRevenue
      })
    };

  } catch (err) {
    console.error("Netlify get-stats function error:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Server error fetching stats: " + err.message })
    };
  }
}
