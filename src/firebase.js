import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

let app = null;
let auth = null;
let db = null;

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

const getSavedConfig = () => {
  try {
    const local = localStorage.getItem("sulpak_firebase_config");
    if (local) return JSON.parse(local);
  } catch (e) {
    console.error("Failed to parse local firebase config", e);
  }
  return null;
};

const getEnvConfig = () => {
  const env = import.meta.env;
  if (env && env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_API_KEY !== "__PLACEHOLDER__") {
    return {
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: env.VITE_FIREBASE_APP_ID
    };
  }
  return null;
};

// Check environment variables -> fallback to hardcoded user config -> fallback to localStorage saved config
const config = getEnvConfig() || defaultFirebaseConfig || getSavedConfig();

export const isFirebaseConfigured = () => {
  return !!config && !!config.apiKey;
};

if (isFirebaseConfigured()) {
  try {
    app = getApps().length === 0 ? initializeApp(config) : getApp();
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (err) {
    console.error("Firebase initialization failed:", err);
  }
}

export const saveFirebaseConfig = (newConfig) => {
  localStorage.setItem("sulpak_firebase_config", JSON.stringify(newConfig));
  window.location.reload();
};

export const clearFirebaseConfig = () => {
  localStorage.removeItem("sulpak_firebase_config");
  window.location.reload();
};

export { app, auth, db };
