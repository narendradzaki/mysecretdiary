// Import fungsi yang diperlukan dari Firebase SDK
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.10.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/9.10.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/9.10.0/firebase-firestore.js";

// Konfigurasi Firebase Anda (tetap sama)
const firebaseConfig = {
    apiKey: "AIzaSyADhbrDKeDEdXrxYTQPA1gJ2yxXPbhktV0",
    authDomain: "mysecretd1ary.firebaseapp.com",
    projectId: "mysecretd1ary",
    storageBucket: "mysecretd1ary.appspot.com",
    messagingSenderId: "480360488931",
    appId: "1:480360488931:web:541c0aaf311300fc9b8ad6"
};

// Inisialisasi Firebase
const app = initializeApp(firebaseConfig);

// Ekspor instance Auth dan Firestore untuk digunakan di file lain
export const auth = getAuth(app);
export const db = getFirestore(app);
