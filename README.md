# MySecretDiary 📓✨

Selamat datang di **MySecretDiary**, sebuah aplikasi buku harian online pribadi yang dirancang untuk menyimpan setiap pemikiran, perasaan, dan momen berharga dalam hidup Anda dengan aman dan privat. Dibuat dengan teknologi web modern, aplikasi ini menawarkan pengalaman menulis yang mulus dan personal.


---

## ## Fitur Unggulan 🚀

* **🔐 Otentikasi Aman**: Sistem pendaftaran dan login pengguna yang aman menggunakan Firebase Authentication.
* **✍️ Editor Entri**: Tulis, edit, dan hapus entri harian Anda dengan mudah.
* **🏷️ Kategorisasi & Mood**: Kelompokkan entri berdasarkan kategori dan lacak suasana hati (mood) Anda dari waktu ke waktu.
* **🔍 Pencarian & Filter**: Temukan kembali kenangan dengan cepat melalui fitur pencarian judul/isi, serta filter berdasarkan kategori, mood, dan tanggal.
* **📂 Pengarsipan**: Arsipkan entri yang sudah lama agar tampilan utama tetap rapi tanpa harus menghapusnya secara permanen.
* **📱 Desain Responsif**: Tampilan yang nyaman diakses baik dari desktop maupun perangkat mobile.

---

## ## Teknologi yang Digunakan 💻

Proyek ini dibangun menggunakan beberapa teknologi modern, antara lain:

* **Frontend**: HTML5, CSS3, JavaScript (ES6 Modules)
* **Backend & Database**: Google Firebase
    * **Firebase Authentication** untuk manajemen pengguna.
    * **Cloud Firestore** sebagai database NoSQL real-time untuk menyimpan semua entri.
* **Version Control**: Git & GitHub
* **Deployment**: Dideploy secara otomatis ke **Firebase Hosting** menggunakan GitHub Actions.

---

## ## Cara Menjalankan Proyek Secara Lokal

Untuk menjalankan proyek ini di komputermu sendiri, ikuti langkah-langkah berikut:

1.  **Clone repositori ini:**
    ```bash
    git clone [https://github.com/narendradzki/mysecretdiary.git](https://github.com/narendradzki/mysecretdiary.git)
    ```

2.  **Masuk ke direktori proyek:**
    ```bash
    cd mysecretdiary
    ```

3.  **Konfigurasi Firebase:**
    * Buat proyek baru di [Firebase Console](https://console.firebase.google.com/).
    * Salin konfigurasi proyek Firebase Anda ke dalam file `firebase-init.js`. [cite_start]Pastikan file tersebut terlihat seperti ini[cite: 2164]:
        ```javascript
        // Import fungsi yang diperlukan dari Firebase SDK
        import { initializeApp } from "[https://www.gstatic.com/firebasejs/9.10.0/firebase-app.js](https://www.gstatic.com/firebasejs/9.10.0/firebase-app.js)";
        import { getAuth } from "[https://www.gstatic.com/firebasejs/9.10.0/firebase-auth.js](https://www.gstatic.com/firebasejs/9.10.0/firebase-auth.js)";
        import { getFirestore } from "[https://www.gstatic.com/firebasejs/9.10.0/firebase-firestore.js](https://www.gstatic.com/firebasejs/9.10.0/firebase-firestore.js)";

        // Konfigurasi Firebase Anda
        const firebaseConfig = {
            apiKey: "MASUKKAN_API_KEY_ANDA",
            authDomain: "NAMA_PROYEK_ANDA.firebaseapp.com",
            projectId: "NAMA_PROYEK_ANDA",
            storageBucket: "NAMA_PROYEK_ANDA.appspot.com",
            messagingSenderId: "ID_PENGIRIM_ANDA",
            appId: "ID_APLIKASI_ANDA"
        };

        // Inisialisasi Firebase
        const app = initializeApp(firebaseConfig);

        // Ekspor instance Auth dan Firestore
        export const auth = getAuth(app);
        export const db = getFirestore(app);
        ```
    * Atur **Firebase Security Rules** [cite: 2168] di konsol Firebase untuk mengamankan data Anda.

4.  **Buka file `index.html`** di browser Anda, atau gunakan live server untuk pengalaman terbaik.

---
