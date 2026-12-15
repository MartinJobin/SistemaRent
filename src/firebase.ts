import {initializeApp} from '@firebase/app';
import {getAuth} from '@firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyBtOMwuUgPZcWFAb8MAy0g7y6Bw-BsRvz4',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'renttitania.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'renttitania',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'renttitania.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '156762531423',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:156762531423:web:58dda10fd9612823fc1dea',
};

const app=initializeApp(firebaseConfig);
export const firebaseAuth=getAuth(app);
