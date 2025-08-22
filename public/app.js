// Import instance auth dan db dari firebase-init.js
import { auth, db } from './firebase-init.js';
// Import semua fungsi Firebase yang kita butuhkan
import { 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    signOut, 
    onAuthStateChanged, 
    updateProfile as firebaseUpdateProfile,
    sendPasswordResetEmail,
    EmailAuthProvider,
    reauthenticateWithCredential,
    updatePassword
} from "https://www.gstatic.com/firebasejs/9.10.0/firebase-auth.js";
import { 
    collection, 
    addDoc, 
    getDocs, 
    query, 
    where, 
    onSnapshot,
    doc,
    updateDoc,
    deleteDoc,
    getDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/9.10.0/firebase-firestore.js";

document.addEventListener('DOMContentLoaded', () => {
    // --- ELEMEN DOM ---
    const nameInput = document.getElementById('name');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const togglePasswordBtn = document.getElementById('toggle-password');
    const loginBtn = document.getElementById('login-btn');
    const signupBtn = document.getElementById('signup-btn');
    const forgotPasswordLink = document.getElementById('forgot-password-link');
    const forgotPasswordForm = document.getElementById('forgot-password-form');
    const resetEmailInput = document.getElementById('reset-email');
    const resetPasswordBtn = document.getElementById('reset-password-btn');
    const cancelResetBtn = document.getElementById('cancel-reset-btn');
    const authContainer = document.querySelector('.auth-container');
    const diaryContainer = document.querySelector('.diary-layout');
    const userInfo = document.getElementById('user-info');
    const userGreeting = document.getElementById('user-greeting');
    const logoutBtn = document.getElementById('logout-btn');
    const entryTitleInput = document.getElementById('entry-title');
    const entryContentInput = document.getElementById('entry-content');
    const saveEntryBtn = document.getElementById('save-entry-btn');
    const cancelEditBtn = document.getElementById('cancel-edit-btn');
    const entriesList = document.getElementById('entries-list');
    const formTitle = document.getElementById('form-title');
    const searchInput = document.getElementById('search-input');
    const searchBtn = document.getElementById('search-btn');
    const themeToggle = document.getElementById('theme-toggle');
    const entryCategoryInput = document.getElementById('entry-category');
    const categoriesList = document.getElementById('categories-list');
    const entryMoodInput = document.getElementById('entry-mood');
    const categoryFilter = document.getElementById('category-filter');
    const moodFilter = document.getElementById('mood-filter');
    const dateFilter = document.getElementById('date-filter');
    const statusFilter = document.getElementById('status-filter');
    const prevPageBtn = document.getElementById('prev-page');
    const nextPageBtn = document.getElementById('next-page');
    const pageInfo = document.getElementById('page-info');
    const profileBtn = document.getElementById('profile-btn');
    const backBtn = document.getElementById('back-btn');
    const newEntryBtn = document.getElementById('new-entry-btn');

    // Variabel global
    let currentEditId = null;
    let unsubscribe = null;
    let currentUser = null;
    let userEntries = [];
    let currentPage = 1;
    const entriesPerPage = 10;
    let totalPages = 1;

    const moodMap = {
        'happy': { emoji: '😊', text: 'Senang' },
        'sad': { emoji: '😢', text: 'Sedih' },
        'neutral': { emoji: '😐', text: 'Netral' },
        'angry': { emoji: '😠', text: 'Marah' },
        'excited': { emoji: '🤩', text: 'Antusias' }
    };

    // --- FUNGSI NOTIFIKASI & LOADING ---
    function showNotification(message, isSuccess = true, icon = null) {
        const notificationContainer = document.getElementById('notification-container');
        if (!notificationContainer) return;
        const notification = document.createElement('div');
        notification.className = `notification ${isSuccess ? 'notification-success' : 'notification-error'}`;
        let notificationIcon = icon || (isSuccess ? 'fa-check-circle' : 'fa-exclamation-circle');
        notification.innerHTML = `<i class="fas ${notificationIcon}"></i><div class="notification-content"><div class="notification-title">${isSuccess ? 'Sukses!' : 'Error!'}</div><div class="notification-message">${message}</div></div><i class="fas fa-times close-notification"></i>`;
        notificationContainer.appendChild(notification);
        setTimeout(() => { notification.style.opacity = '1'; notification.style.transform = 'translateY(0)'; }, 10);
        const removeNotification = () => {
            notification.style.opacity = '0';
            notification.style.transform = 'translateY(-20px)';
            setTimeout(() => notification.remove(), 300);
        };
        setTimeout(removeNotification, 5000);
        notification.querySelector('.close-notification').addEventListener('click', removeNotification);
    }

    function showLoading() {
        const loadingOverlay = document.getElementById('loading-overlay');
        if(loadingOverlay) loadingOverlay.classList.remove('hidden');
    }

    function hideLoading() {
        const loadingOverlay = document.getElementById('loading-overlay');
        if(loadingOverlay) loadingOverlay.classList.add('hidden');
    }

    // --- FUNGSI UI ---
    const updateUI = (user) => {
        currentUser = user;
        const isAuthPage = window.location.pathname.includes('auth.html');

        if (user) {
            if (isAuthPage) {
                window.location.href = 'diary.html';
                return;
            }
            if(authContainer) authContainer.classList.add('hidden');
            if(diaryContainer) diaryContainer.classList.remove('hidden');
            if(userInfo) userInfo.classList.remove('hidden');
            
            const userName = user.displayName || user.email.split('@')[0];
            if(userGreeting) userGreeting.textContent = `Halo, ${userName}`;
            document.title = `${userName}'s Diary - MySecretDiary`;
            
            fetchUserCategories(user.uid);
            if (typeof unsubscribe === 'function') unsubscribe();
            unsubscribe = fetchEntriesRealtime(user.uid);
            
            if (document.getElementById('profile-name')) document.getElementById('profile-name').textContent = user.displayName || userName;
            if (document.getElementById('profile-email')) document.getElementById('profile-email').textContent = user.email;
            if (document.getElementById('user-name')) document.getElementById('user-name').textContent = user.displayName || userName;
            if (document.getElementById('user-email')) document.getElementById('user-email').textContent = user.email;

        } else {
            if (!isAuthPage && !window.location.pathname.endsWith('/') && !window.location.pathname.endsWith('index.html')) {
                window.location.href = 'auth.html';
                return;
            }
            if(authContainer) authContainer.classList.remove('hidden');
            if(diaryContainer) diaryContainer.classList.add('hidden');
            if(userInfo) userInfo.classList.add('hidden');
            if(userGreeting) userGreeting.textContent = '';
            if(entriesList) entriesList.innerHTML = '';
            document.title = "Masuk - MySecretDiary";
            resetForm();
            if (typeof unsubscribe === 'function') unsubscribe();
        }
    };

    // --- FUNGSI OTENTIKASI ---
    const handleSignUp = async () => {
        const name = nameInput.value.trim();
        const email = emailInput.value.trim();
        const password = passwordInput.value;
        if (!name || !email || !password) return showNotification('Nama, email, dan password tidak boleh kosong!', false);
        if (password.length < 6) return showNotification('Password harus minimal 6 karakter!', false);
        
        showLoading();
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            await firebaseUpdateProfile(userCredential.user, { displayName: name });
            showNotification("Akun berhasil dibuat! Kamu akan dialihkan.", true, 'fa-user-check');
        } catch (error) {
            showNotification("Gagal mendaftar: " + error.message, false);
        } finally {
            hideLoading();
        }
    };

    const handleLogin = async () => {
        const email = emailInput.value.trim();
        const password = passwordInput.value;
        if (!email || !password) return showNotification('Email dan password harus diisi!', false);
        
        showLoading();
        try {
            await signInWithEmailAndPassword(auth, email, password);
            const userName = auth.currentUser.displayName || email.split('@')[0];
            showNotification(`Selamat datang kembali, ${userName}!`, true, 'fa-smile');
        } catch (error) {
            showNotification("Gagal login: " + error.message, false);
        } finally {
            hideLoading();
        }
    };

    const handleLogout = () => {
        showConfirmation('Logout', 'Yakin ingin keluar?', async () => {
            showLoading();
            try {
                await signOut(auth);
            } catch (error) {
                handleError(error);
            } finally {
                hideLoading();
            }
        });
    };

    const handleResetPassword = async () => {
        const email = resetEmailInput.value.trim();
        if (!email) return showNotification('Email harus diisi!', false);
        
        showLoading();
        try {
            await sendPasswordResetEmail(auth, email);
            showNotification("Email reset password telah dikirim! Cek inbox Anda.", true);
            if(forgotPasswordForm) forgotPasswordForm.classList.add('hidden');
            if(authContainer) authContainer.querySelector('.auth-card').classList.remove('hidden');
            if(resetEmailInput) resetEmailInput.value = '';
        } catch (error) {
            showNotification("Gagal mengirim email reset: " + error.message, false);
        } finally {
            hideLoading();
        }
    };

    // --- FUNGSI FIRESTORE ---
    const handleSaveEntry = async () => {
        const title = entryTitleInput.value.trim();
        const content = entryContentInput.innerText.trim();
        const category = entryCategoryInput.value.trim();
        const mood = entryMoodInput.value;
        if (!title || !content) return showNotification("Judul dan isi entri tidak boleh kosong!", false);

        showLoading();
        const collectionRef = collection(db, 'entries');
        const data = { title, content, category, mood, updatedAt: serverTimestamp() };

        try {
            if (currentEditId) {
                const docRef = doc(db, 'entries', currentEditId);
                await updateDoc(docRef, data);
                showNotification("Entri berhasil diperbarui!", true, 'fa-sync-alt');
            } else {
                data.userId = auth.currentUser.uid;
                data.createdAt = serverTimestamp();
                data.archived = false;
                await addDoc(collectionRef, data);
                showNotification("Entri baru berhasil disimpan!", true, 'fa-book-medical');
            }
            resetForm();
        } catch (error) {
            handleError(error);
        } finally {
            hideLoading();
        }
    };
    
    const fetchEntriesRealtime = (userId) => {
        if (!entriesList) return;
        entriesList.innerHTML = '<div class="empty-state"><i class="fas fa-spinner fa-spin"></i><p>Memuat entri...</p></div>';
        
        const entriesQuery = query(collection(db, 'entries'), where('userId', '==', userId));
        
        return onSnapshot(entriesQuery, 
            (querySnapshot) => {
                try {
                    userEntries = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                    console.log("LANGKAH 1: Data diterima dari Firebase:", userEntries);

                    userEntries.sort((a, b) => {
                        const dateA = a.updatedAt?.toDate() || a.createdAt?.toDate() || 0;
                        const dateB = b.updatedAt?.toDate() || b.createdAt?.toDate() || 0;
                        return dateB - dateA; 
                    });
                    
                    if (querySnapshot.empty) {
                        entriesList.innerHTML = '<div class="empty-state"><i class="fas fa-book-open"></i><p>Belum ada entri. Mulai menulis!</p></div>';
                    } else {
                        searchEntries();
                    }
                    
                } catch (error) {
                    console.error("Gagal memproses entri:", error);
                    entriesList.innerHTML = '<div class="empty-state"><i class="fas fa-exclamation-triangle"></i><p>Terjadi kesalahan saat menampilkan entri. Cek console (F12).</p></div>';
                }
            }, 
            (error) => {
                console.error("Error koneksi ke Firebase:", error);
                handleError(error);
                entriesList.innerHTML = '<div class="empty-state"><i class="fas fa-exclamation-triangle"></i><p>Gagal terhubung ke database. Cek console (F12).</p></div>';
            }
        );
    };

    // --- FUNGSI BANTU LAINNYA ---
    const fetchUserCategories = async (userId) => {
        try {
            const q = query(collection(db, 'entries'), where('userId', '==', userId));
            const querySnapshot = await getDocs(q);
            const categoriesSet = new Set();
            querySnapshot.forEach(doc => {
                const category = doc.data().category;
                if (category) categoriesSet.add(category);
            });
            const categories = Array.from(categoriesSet);
            updateCategoryLists(categories);
        } catch (error) {
            handleError(error);
        }
    };

    const updateCategoryLists = (categories) => {
        if (categoriesList) {
            categoriesList.innerHTML = '';
            categories.forEach(cat => {
                const option = document.createElement('option');
                option.value = cat;
                categoriesList.appendChild(option);
            });
        }
        if (categoryFilter) {
            categoryFilter.innerHTML = '<option value="">Semua Kategori</option>';
            categories.forEach(cat => {
                const option = document.createElement('option');
                option.value = cat;
                option.textContent = cat;
                categoryFilter.appendChild(option);
            });
        }
        if (document.getElementById('categories-container')) {
            const container = document.getElementById('categories-container');
            container.innerHTML = '';
            categories.forEach(cat => {
                const li = document.createElement('li');
                li.innerHTML = `<a href="#" data-category="${cat}"><i class="fas fa-tag"></i> ${cat}</a>`;
                container.appendChild(li);
            });
        }
    };
    
    const searchEntries = () => {
        const searchTerm = (searchInput ? searchInput.value : '').toLowerCase().trim();
        const selectedCategory = categoryFilter ? categoryFilter.value : '';
        const selectedMood = moodFilter ? moodFilter.value : '';
        const selectedDate = dateFilter ? dateFilter.value : '';
        const selectedStatus = statusFilter ? statusFilter.value : 'active';

        let filteredEntries = userEntries.filter(entry => {
            const statusMatch = (selectedStatus === 'active' && !entry.archived) ||
                                (selectedStatus === 'archived' && entry.archived) ||
                                selectedStatus === 'all';
            const searchMatch = !searchTerm || 
                                entry.title.toLowerCase().includes(searchTerm) || 
                                entry.content.toLowerCase().includes(searchTerm);
            const categoryMatch = !selectedCategory || entry.category === selectedCategory;
            const moodMatch = !selectedMood || entry.mood === selectedMood;
            
            let dateMatch = true;
            if (selectedDate) {
                const entryDate = (entry.updatedAt?.toDate() || entry.createdAt?.toDate());
                if (entryDate) {
                    const selectedDateObj = new Date(selectedDate);
                    dateMatch = entryDate.toDateString() === selectedDateObj.toDateString();
                } else {
                    dateMatch = false;
                }
            }
            
            return statusMatch && searchMatch && categoryMatch && moodMatch && dateMatch;
        });
        
        console.log("LANGKAH 2: Data setelah difilter:", filteredEntries);
        renderEntries(filteredEntries, searchTerm);
        updatePagination(filteredEntries.length);
    };
    
    const renderEntries = (entries, searchTerm) => {
        if (!entriesList) {
            console.error("ELEMEN #entries-list TIDAK DITEMUKAN!");
            return;
        }
        
        console.log("LANGKAH 3: Data yang akan dirender:", entries);

        if (entries.length === 0) {
            if (userEntries.length > 0) {
                entriesList.innerHTML = '<div class="empty-state"><i class="fas fa-filter"></i><p>Tidak ada entri yang cocok dengan filter</p></div>';
            } else {
                entriesList.innerHTML = '<div class="empty-state"><i class="fas fa-book-open"></i><p>Belum ada entri. Mulai menulis!</p></div>';
            }
            return;
        }

        const startIdx = (currentPage - 1) * entriesPerPage;
        const paginatedEntries = entries.slice(startIdx, startIdx + entriesPerPage);
        
        const finalHTML = paginatedEntries.map(entry => {
            const date = (entry.updatedAt?.toDate() || entry.createdAt?.toDate())?.toLocaleString('id-ID') || 'Baru saja';
            const moodEmoji = moodMap[entry.mood]?.emoji || '';
            const moodText = moodMap[entry.mood]?.text || '';
            let highlightedTitle = entry.title;
            let highlightedContent = entry.content ? entry.content.substring(0, 150) + (entry.content.length > 150 ? '...' : '') : '';

            if (searchTerm) {
                const regex = new RegExp(searchTerm, 'gi');
                highlightedTitle = entry.title.replace(regex, match => `<mark>${match}</mark>`);
                highlightedContent = highlightedContent.replace(regex, match => `<mark>${match}</mark>`);
            }
            
            return `
                <div class="entry-item" data-id="${entry.id}">
                    <div class="entry-header">
                        <h3>${highlightedTitle}</h3>
                        <div class="entry-meta">
                            ${moodEmoji ? `<span class="mood-badge" title="${moodText}">${moodEmoji}</span>` : ''}
                            ${entry.category ? `<span class="category-badge"><i class="fas fa-tag"></i> ${entry.category}</span>` : ''}
                            ${entry.archived ? `<span class="archive-badge"><i class="fas fa-archive"></i> Diarsipkan</span>` : ''}
                        </div>
                    </div>
                    <p>${highlightedContent}</p>
                    <div class="entry-footer">
                        <small><i class="far fa-clock"></i> ${date}</small>
                        <div class="entry-actions">
                            ${!entry.archived ? `<button class="edit-btn icon-btn" title="Edit"><i class="fas fa-edit"></i></button>` : ''}
                            <button class="archive-btn icon-btn" data-action="${entry.archived ? 'unarchive' : 'archive'}" title="${entry.archived ? 'Aktifkan' : 'Arsipkan'}">
                                <i class="fas fa-${entry.archived ? 'trash-restore' : 'archive'}"></i>
                            </button>
                            <button class="delete-btn icon-btn" title="Hapus"><i class="fas fa-trash-alt"></i></button>
                        </div>
                    </div>
                </div>`;
        }).join('');

        console.log("LANGKAH 4: HTML Final yang akan dimasukkan ke halaman:", finalHTML);
        entriesList.innerHTML = finalHTML;
    };

    const toggleArchiveEntry = async (id, archive) => {
        showLoading();
        try {
            const docRef = doc(db, 'entries', id);
            await updateDoc(docRef, { archived: archive });
            showNotification(`Entri berhasil ${archive ? 'diarsipkan' : 'diaktifkan'}!`, true);
        } catch (error) {
            handleError(error);
        } finally {
            hideLoading();
        }
    };

    const deleteEntry = (id) => {
        showConfirmation('Hapus Entri', 'Yakin ingin menghapus entri ini secara permanen?', async () => {
            showLoading();
            try {
                await deleteDoc(doc(db, 'entries', id));
                showNotification("Entri berhasil dihapus!", true, 'fa-trash-alt');
            } catch (error) {
                handleError(error);
            } finally {
                hideLoading();
            }
        });
    };

    const editEntry = async (id) => {
        showLoading();
        try {
            const docRef = doc(db, 'entries', id);
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                const entry = docSnap.data();
                entryTitleInput.value = entry.title;
                entryContentInput.innerText = entry.content;
                entryCategoryInput.value = entry.category || '';
                entryMoodInput.value = entry.mood || '';
                currentEditId = id;
                
                formTitle.innerHTML = '<i class="fas fa-edit"></i> Edit Entri';
                saveEntryBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Update Entri';
                cancelEditBtn.classList.remove('hidden');
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        } catch (error) {
            handleError(error);
        } finally {
            hideLoading();
        }
    };

    const resetForm = () => {
        if (!entryTitleInput) return;
        entryTitleInput.value = '';
        entryContentInput.innerText = '';
        entryCategoryInput.value = '';
        entryMoodInput.value = '';
        currentEditId = null;
        formTitle.innerHTML = '<i class="fas fa-feather-alt"></i> Entri Baru';
        saveEntryBtn.innerHTML = '<i class="fas fa-save"></i> Simpan Entri';
        cancelEditBtn.classList.add('hidden');
    };
    
    // --- FUNGSI PROFILE ---
    const updateUserProfile = async (name, currentPassword, newPassword) => {
        showLoading();
        try {
            const user = auth.currentUser;
            
            if (name && name !== user.displayName) {
                await firebaseUpdateProfile(user, { displayName: name });
            }
            
            if (newPassword) {
                if (newPassword.length < 6) throw new Error('Password baru minimal 6 karakter');
                if (newPassword !== document.getElementById('confirm-password').value) throw new Error('Konfirmasi password tidak cocok');
                
                const credential = EmailAuthProvider.credential(user.email, currentPassword);
                await reauthenticateWithCredential(user, credential);
                
                await updatePassword(user, newPassword);
            }
            
            showNotification('Profil berhasil diperbarui!', true);
            updateUI(user);
        } catch (error) {
            showNotification('Gagal memperbarui profil: ' + error.message, false);
        } finally {
            hideLoading();
        }
    };

    // --- FUNGSI BANTU UMUM ---
    function updatePagination(total) {
        if (!pageInfo) return;
        totalPages = Math.ceil(total / entriesPerPage) || 1;
        pageInfo.textContent = `Halaman ${currentPage} dari ${totalPages}`;
        prevPageBtn.disabled = currentPage === 1;
        nextPageBtn.disabled = currentPage >= totalPages;
    }

    function goToPage(page) {
        if (page < 1 || page > totalPages) return;
        currentPage = page;
        searchEntries();
    }
    
    function showConfirmation(title, message, callback) {
        const confirmationModal = document.getElementById('confirmation-modal');
        if (!confirmationModal) return;
        document.getElementById('confirmation-title').textContent = title;
        document.getElementById('confirmation-message').textContent = message;
        confirmationModal.classList.remove('hidden');
        const confirmActionBtn = document.getElementById('confirm-action');
        const newConfirmActionBtn = confirmActionBtn.cloneNode(true);
        confirmActionBtn.parentNode.replaceChild(newConfirmActionBtn, confirmActionBtn);
        newConfirmActionBtn.addEventListener('click', () => {
            confirmationModal.classList.add('hidden');
            callback();
        });
        document.getElementById('confirm-cancel').onclick = () => confirmationModal.classList.add('hidden');
    }
    
    const handleError = (error) => {
        console.error("Terjadi error:", error);
        showNotification("Terjadi kesalahan: " + error.message, false);
    };
    
    // --- EVENT LISTENERS ---
    if(loginBtn) loginBtn.addEventListener('click', handleLogin);
    if(signupBtn) signupBtn.addEventListener('click', handleSignUp);
    if(logoutBtn) logoutBtn.addEventListener('click', handleLogout);
    if(saveEntryBtn) saveEntryBtn.addEventListener('click', handleSaveEntry);
    if(cancelEditBtn) cancelEditBtn.addEventListener('click', resetForm);
    if(searchBtn) searchBtn.addEventListener('click', searchEntries);
    if(searchInput) searchInput.addEventListener('keyup', (e) => { if(e.key === 'Enter') searchEntries() });
    if(prevPageBtn) prevPageBtn.addEventListener('click', () => goToPage(currentPage - 1));
    if(nextPageBtn) nextPageBtn.addEventListener('click', () => goToPage(currentPage + 1));
    if(forgotPasswordLink) forgotPasswordLink.addEventListener('click', (e) => {
        e.preventDefault();
        forgotPasswordForm.classList.remove('hidden');
        authContainer.querySelector('.auth-card').classList.add('hidden');
    });
    if(resetPasswordBtn) resetPasswordBtn.addEventListener('click', handleResetPassword);
    if(cancelResetBtn) cancelResetBtn.addEventListener('click', () => {
        forgotPasswordForm.classList.add('hidden');
        authContainer.querySelector('.auth-card').classList.remove('hidden');
    });
    if(backBtn) backBtn.addEventListener('click', () => window.history.back());
    if(newEntryBtn) newEntryBtn.addEventListener('click', () => {
        resetForm();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    if(profileBtn) profileBtn.addEventListener('click', () => window.location.href = 'profile.html');

    if(categoryFilter) categoryFilter.addEventListener('change', searchEntries);
    if(moodFilter) moodFilter.addEventListener('change', searchEntries);
    if(dateFilter) dateFilter.addEventListener('change', searchEntries);
    if(statusFilter) statusFilter.addEventListener('change', searchEntries);
    if(togglePasswordBtn) togglePasswordBtn.addEventListener('click', () => {
        const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        passwordInput.setAttribute('type', type);
        togglePasswordBtn.innerHTML = type === 'password' ? '<i class="fas fa-eye"></i>' : '<i class="fas fa-eye-slash"></i>';
    });
    
    if(entriesList) entriesList.addEventListener('click', (e) => {
        const entryItem = e.target.closest('.entry-item');
        if (!entryItem) return;
        const id = entryItem.dataset.id;
        if (e.target.closest('.edit-btn')) editEntry(id);
        else if (e.target.closest('.archive-btn')) toggleArchiveEntry(id, e.target.closest('.archive-btn').dataset.action === 'archive');
        else if (e.target.closest('.delete-btn')) deleteEntry(id);
    });
    
    document.addEventListener('click', (e) => {
        if (e.target.closest('[data-category]')) {
            e.preventDefault();
            const category = e.target.closest('[data-category]').dataset.category;
            if (categoryFilter) {
                categoryFilter.value = category;
                searchEntries();
            }
        }
    });

    if (document.getElementById('save-profile-btn')) {
        document.getElementById('save-profile-btn').addEventListener('click', () => {
            const name = document.getElementById('profile-name-input').value.trim();
            const currentPassword = document.getElementById('current-password').value;
            const newPassword = document.getElementById('new-password').value;
            const confirmPassword = document.getElementById('confirm-password').value;
            
            if (newPassword && newPassword !== confirmPassword) {
                showNotification('Konfirmasi password tidak cocok', false);
                return;
            }
            
            updateUserProfile(name, currentPassword, newPassword);
        });
    }

    // ===================================
    // FUNGSI KHUSUS UNTUK HOMEPAGE
    // ===================================

    function initHomePage() {
        // Toggle FAQ answers
        document.querySelectorAll('.question').forEach(question => {
            question.addEventListener('click', () => {
                const faqCard = question.closest('.faq-card');
                faqCard.classList.toggle('active');
            });
        });
        
        // Smooth scrolling for anchor links
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function(e) {
                e.preventDefault();
                const target = document.querySelector(this.getAttribute('href'));
                if (target) {
                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            });
        });
    }

    // Inisialisasi jika di homepage
    if (document.body.classList.contains('page-home')) {
        initHomePage();
    }
    
    // Listener Utama untuk status otentikasi
    onAuthStateChanged(auth, updateUI);
});
