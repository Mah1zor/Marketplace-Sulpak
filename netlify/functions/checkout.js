import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore, collection, addDoc } from "firebase/firestore";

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
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Method Not Allowed" })
    };
  }

  try {
    const body = JSON.parse(event.body);
    const { buyerId, buyerName, buyerEmail, items, totalAmount, status, createdAt, firebaseConfig, buyerAddress } = body;

    if (!buyerId || !items || !totalAmount) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Missing required order fields" })
      };
    }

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

    const orderDoc = {
      buyerId,
      buyerName,
      buyerEmail,
      buyerAddress: buyerAddress || null,
      items,
      totalAmount,
      status: status || 'Pending',
      createdAt: createdAt || new Date().toISOString()
    };

    const docRef = await addDoc(collection(db, "orders"), orderDoc);

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        success: true,
        orderId: docRef.id,
        message: "Order placed successfully through Sulpak Checkout API"
      })
    };

  } catch (err) {
    console.error("Netlify checkout function error:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Server error processing checkout: " + err.message })
    };
  }
}
