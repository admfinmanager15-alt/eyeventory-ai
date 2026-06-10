const DB_NAME = 'eyeventory-ai-db';
const DB_VERSION = 1;
let db;
let currentUser = null;
let products = [];
let users = [];
let editingId = null;
let currentView = 'dashboard';

const authView = document.getElementById('authView');
const appView = document.getElementById('appView');
const loginForm = document.getElementById('loginForm');
const signupForm = document.getElementById('signupForm');
const authMessage = document.getElementById('authMessage');
const showLoginBtn = document.getElementById('showLoginBtn');
const showSignupBtn = document.getElementById('showSignupBtn');
const userPill = document.getElementById('userPill');
const dashboardBtn = document.getElementById('dashboardBtn');
const inventoryBtn = document.getElementById('inventoryBtn');
const adminBtn = document.getElementById('adminBtn');
const dashboardPanel = document.getElementById('dashboardPanel');
const inventoryPanel = document.getElementById('inventoryPanel');
const adminPanel = document.getElementById('adminPanel');
const productTable = document.getElementById('productTable');
const statsGrid = document.getElementById('statsGrid');
const dashboardSummary = document.getElementById('dashboardSummary');
const dashboardList = document.getElementById('dashboardList');
const stockAlertList = document.getElementById('stockAlertList');
const adminUsersTable = document.getElementById('adminUsersTable');
const adminActivityList = document.getElementById('adminActivityList');
const form = document.getElementById('productForm');
const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const scanBtn = document.getElementById('scanBtn');
const exportBtn = document.getElementById('exportBtn');
const importInput = document.getElementById('importInput');
const resetFormBtn = document.getElementById('resetFormBtn');
const logoutBtn = document.getElementById('logoutBtn');
const replenishBtn = document.getElementById('replenishBtn');
const toast = document.getElementById('toast');
const imageInput = document.getElementById('imageInput');
const imagePreviewBox = document.getElementById('imagePreviewBox');
const imagePreview = document.getElementById('imagePreview');
const imageHint = document.getElementById('imageHint');

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => toast.classList.remove('show'), 2200);
}

function setAuthView(isLoggedIn) {
  authView.classList.toggle('hidden', isLoggedIn);
  appView.classList.toggle('hidden', !isLoggedIn);
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains('users')) {
        const usersStore = database.createObjectStore('users', { keyPath: 'id' });
        usersStore.createIndex('email', 'email', { unique: true });
      }
      if (!database.objectStoreNames.contains('products')) {
        const productsStore = database.createObjectStore('products', { keyPath: 'id' });
        productsStore.createIndex('userId', 'userId', { unique: false });
      }
    };
    request.onsuccess = () => {
      db = request.result;
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
  });
}

function saveSession(user) {
  localStorage.setItem('eyeventory-session', JSON.stringify({ id: user.id, name: user.name, email: user.email }));
}

function updateViewAccess() {
  const isAdmin = currentUser?.role === 'admin';
  adminBtn.classList.toggle('hidden', !isAdmin);
  if (!isAdmin && currentView === 'admin') {
    setCurrentView('dashboard');
  }
}

function setCurrentView(view) {
  currentView = view;
  dashboardBtn.classList.toggle('active', view === 'dashboard');
  inventoryBtn.classList.toggle('active', view === 'inventory');
  adminBtn.classList.toggle('active', view === 'admin');
  dashboardPanel.classList.toggle('hidden', view !== 'dashboard');
  inventoryPanel.classList.toggle('hidden', view !== 'inventory');
  adminPanel.classList.toggle('hidden', view !== 'admin');

  if (view === 'dashboard') {
    renderDashboard();
  } else if (view === 'admin') {
    renderAdminPanel();
  }
}

function clearSession() {
  localStorage.removeItem('eyeventory-session');
}

function getSession() {
  const raw = localStorage.getItem('eyeventory-session');
  return raw ? JSON.parse(raw) : null;
}

function getUserStore() {
  return db.transaction('users', 'readwrite').objectStore('users');
}

function getProductStore() {
  return db.transaction('products', 'readwrite').objectStore('products');
}

function seedDemoData() {
  return new Promise((resolve) => {
    const usersStore = getUserStore();
    const userRequest = usersStore.getAll();
    userRequest.onsuccess = () => {
      let demoUser = null;
      if (userRequest.result.length === 0) {
        demoUser = {
          id: Date.now(),
          name: 'Demo Opticien',
          email: 'demo@eyeventory.ai',
          password: 'demo123',
          role: 'admin'
        };
        usersStore.add(demoUser);
      } else {
        demoUser = userRequest.result[0];
      }
      const productsStore = getProductStore();
      const productRequest = productsStore.getAll();
      productRequest.onsuccess = () => {
        if (productRequest.result.length === 0) {
          const starterProducts = [
            { id: 1, userId: demoUser ? demoUser.id : 0, name: 'Monture Alpha', sku: 'ALPHA-001', category: 'Lunettes de vue', brand: 'OptiLux', stock: 12, price: 180, location: 'Étagère A2', status: 'Disponible', notes: 'Modèle tendance' },
            { id: 2, userId: demoUser ? demoUser.id : 0, name: 'Monture Soleil Bella', sku: 'BELLA-204', category: 'Lunettes de soleil', brand: 'SunStyle', stock: 3, price: 145, location: 'Étagère B1', status: 'Faible stock', notes: 'Très demandé' },
            { id: 3, userId: demoUser ? demoUser.id : 0, name: 'Monture ProVision', sku: 'PROV-310', category: 'Lunettes de vue', brand: 'VisionPro', stock: 8, price: 220, location: 'Réserve', status: 'Disponible', notes: 'Lot récent' }
          ];
          starterProducts.forEach((item) => productsStore.add(item));
        }
        resolve();
      };
    };
  });
}

function loadCurrentUser() {
  const session = getSession();
  if (!session) {
    setAuthView(false);
    return;
  }

  return new Promise((resolve) => {
    const usersStore = db.transaction('users', 'readonly').objectStore('users');
    const request = usersStore.get(session.id);
    request.onsuccess = () => {
      if (request.result) {
        currentUser = request.result;
        userPill.textContent = `Connecté • ${currentUser.name}`;
        setAuthView(true);
        updateViewAccess();
        loadUsers().then(() => loadProducts());
        resolve(true);
      } else {
        clearSession();
        setAuthView(false);
        resolve(false);
      }
    };
  });
}

function loadUsers() {
  return new Promise((resolve) => {
    const usersStore = db.transaction('users', 'readonly').objectStore('users');
    const request = usersStore.getAll();
    request.onsuccess = () => {
      users = request.result || [];
      resolve(users);
    };
  });
}

function loadProducts() {
  return new Promise((resolve) => {
    const transaction = db.transaction('products', 'readonly');
    const store = transaction.objectStore('products');
    if (currentUser?.role === 'admin') {
      const request = store.getAll();
      request.onsuccess = () => {
        products = request.result || [];
        render();
        resolve(products);
      };
    } else {
      const index = store.index('userId');
      const request = index.getAll(currentUser.id);
      request.onsuccess = () => {
        products = request.result || [];
        render();
        resolve(products);
      };
    }
  });
}

function saveProductToDatabase(product) {
  return new Promise((resolve, reject) => {
    const store = getProductStore();
    const request = store.put(product);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function deleteProductFromDatabase(id) {
  return new Promise((resolve, reject) => {
    const store = getProductStore();
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

function setAuthMessage(message, isError = false) {
  authMessage.textContent = message;
  authMessage.style.color = isError ? '#ff7b72' : '#4dc9b2';
}

function handleLogin(event) {
  event.preventDefault();
  const formData = new FormData(loginForm);
  const email = formData.get('email').toString().trim();
  const password = formData.get('password').toString();
  const usersStore = db.transaction('users', 'readonly').objectStore('users');
  const request = usersStore.index('email').get(email);
  request.onsuccess = () => {
    if (request.result && request.result.password === password) {
      currentUser = request.result;
      saveSession(currentUser);
      userPill.textContent = `Connecté • ${currentUser.name}`;
      setAuthView(true);
      updateViewAccess();
      loadUsers().then(() => loadProducts());
      loginForm.reset();
      setAuthMessage('Connexion réussie.');
      showToast('Bienvenue dans Eyeventory AI');
    } else {
      setAuthMessage('Email ou mot de passe incorrect.', true);
    }
  };
}

function handleSignup(event) {
  event.preventDefault();
  const formData = new FormData(signupForm);
  const payload = {
    id: Date.now(),
    name: formData.get('name').toString().trim(),
    email: formData.get('email').toString().trim(),
    password: formData.get('password').toString(),
    role: 'user'
  };

  if (payload.password.length < 6) {
    setAuthMessage('Le mot de passe doit contenir au moins 6 caractères.', true);
    return;
  }

  const usersStore = getUserStore();
  const duplicateRequest = usersStore.index('email').get(payload.email);
  duplicateRequest.onsuccess = () => {
    if (duplicateRequest.result) {
      setAuthMessage('Cet email est déjà utilisé.', true);
      return;
    }
    const addRequest = usersStore.add(payload);
    addRequest.onsuccess = () => {
      currentUser = payload;
      saveSession(currentUser);
      userPill.textContent = `Connecté • ${currentUser.name}`;
      setAuthView(true);
      updateViewAccess();
      loadUsers().then(() => loadProducts());
      signupForm.reset();
      setAuthMessage('Compte créé avec succès.');
      showToast('Compte créé avec succès');
    };
  };
}

function resetForm() {
  form.reset();
  editingId = null;
  form.querySelector('input[name="id"]').value = '';
  document.querySelector('input[name="stock"]').value = '1';
  document.querySelector('input[name="price"]').value = '0';
}

function populateForm(product) {
  editingId = product.id;
  form.querySelector('input[name="id"]').value = product.id;
  form.querySelector('input[name="name"]').value = product.name || '';
  form.querySelector('input[name="sku"]').value = product.sku || '';
  form.querySelector('input[name="category"]').value = product.category || '';
  form.querySelector('input[name="brand"]').value = product.brand || '';
  form.querySelector('input[name="stock"]').value = product.stock || 0;
  form.querySelector('input[name="price"]').value = product.price || 0;
  form.querySelector('input[name="location"]').value = product.location || '';
  form.querySelector('select[name="status"]').value = product.status || 'Disponible';
  form.querySelector('textarea[name="notes"]').value = product.notes || '';
}

function renderStats() {
  const totalStock = products.reduce((sum, item) => sum + Number(item.stock), 0);
  const lowStock = products.filter((item) => Number(item.stock) <= 3).length;
  const categories = new Set(products.map((item) => item.category)).size;
  const totalValue = products.reduce((sum, item) => sum + Number(item.stock) * Number(item.price || 0), 0);

  statsGrid.innerHTML = `
    <div class="stat-box">
      <span>Total produits</span>
      <strong>${products.length}</strong>
    </div>
    <div class="stat-box">
      <span>Stock total</span>
      <strong>${totalStock}</strong>
    </div>
    <div class="stat-box">
      <span>À réapprovisionner</span>
      <strong>${lowStock}</strong>
    </div>
    <div class="stat-box">
      <span>Valeur estimée</span>
      <strong>${totalValue.toFixed(0)} FCFA</strong>
    </div>
  `;
}

function renderCategoryOptions() {
  const categories = [...new Set(products.map((item) => item.category).filter(Boolean))];
  categoryFilter.innerHTML = '<option value="">Toutes catégories</option>' + categories.map((category) => `<option value="${category}">${category}</option>`).join('');
}

function renderDashboard() {
  const totalStock = products.reduce((sum, item) => sum + Number(item.stock), 0);
  const lowStock = products.filter((item) => Number(item.stock) <= 3);
  const totalValue = products.reduce((sum, item) => sum + Number(item.stock) * Number(item.price || 0), 0);
  const recentProducts = [...products].sort((a, b) => b.id - a.id).slice(0, 4);

  dashboardSummary.textContent = `${products.length} produits suivis • ${lowStock.length} alertes de stock • ${totalValue.toFixed(0)} FCFA de valeur estimée.`;
  dashboardList.innerHTML = recentProducts.length
    ? recentProducts.map((item) => `<li>${item.name} · ${item.stock} en stock · ${item.status}</li>`).join('')
    : '<li>Aucun produit enregistré.</li>';
  stockAlertList.innerHTML = lowStock.length
    ? lowStock.map((item) => `<li>${item.name} · ${item.stock} unité(s) restantes</li>`).join('')
    : '<li>Aucune alerte pour le moment.</li>';
}

function renderAdminPanel() {
  adminUsersTable.innerHTML = users.length
    ? users.map((user) => `<tr><td>${user.name}</td><td>${user.email}</td><td>${user.role || 'user'}</td></tr>`).join('')
    : '<tr><td colspan="3">Aucun utilisateur enregistré.</td></tr>';

  const lowStock = products.filter((item) => Number(item.stock) <= 3).length;
  adminActivityList.innerHTML = `
    <li>${products.length} produits suivis au total.</li>
    <li>${users.length} comptes utilisateurs disponibles.</li>
    <li>${lowStock} produit(s) nécessitent une action de réapprovisionnement.</li>
  `;
}

function renderProducts() {
  const term = searchInput.value.trim().toLowerCase();
  const selectedCategory = categoryFilter.value;

  const filtered = products.filter((item) => {
    const matchesText = [item.name, item.sku, item.category, item.brand, item.location, item.status].join(' ').toLowerCase().includes(term);
    const matchesCategory = !selectedCategory || item.category === selectedCategory;
    return matchesText && matchesCategory;
  });

  if (filtered.length === 0) {
    productTable.innerHTML = '<tr><td colspan="7">Aucun produit trouvé.</td></tr>';
    return;
  }

  productTable.innerHTML = filtered.map((item) => `
    <tr>
      <td>${item.name}</td>
      <td>${item.sku}</td>
      <td>${item.stock}</td>
      <td>${Number(item.price || 0).toFixed(0)} FCFA</td>
      <td>${item.location}</td>
      <td>${item.status}</td>
      <td>
        <button class="action-btn" data-action="edit" data-id="${item.id}">Éditer</button>
        <button class="action-btn danger" data-action="delete" data-id="${item.id}">Supprimer</button>
      </td>
    </tr>
  `).join('');
}

async function handleProductSubmit(event) {
  event.preventDefault();
  const formData = new FormData(form);
  const payload = {
    id: editingId || Date.now(),
    userId: currentUser.id,
    name: formData.get('name').toString().trim(),
    sku: formData.get('sku').toString().trim(),
    category: formData.get('category').toString().trim() || 'Sans catégorie',
    brand: formData.get('brand').toString().trim() || 'Non défini',
    stock: Number(formData.get('stock')) || 0,
    price: Number(formData.get('price')) || 0,
    location: formData.get('location').toString().trim() || 'Non défini',
    status: formData.get('status').toString().trim(),
    notes: formData.get('notes').toString().trim()
  };

  if (editingId) {
    await saveProductToDatabase(payload);
    showToast('Produit mis à jour.');
  } else {
    await saveProductToDatabase(payload);
    products.unshift(payload);
    showToast('Produit ajouté.');
  }

  await loadProducts();
  resetForm();
}

function handleProductTableClick(event) {
  const actionButton = event.target.closest('button[data-action]');
  if (!actionButton) return;

  const id = Number(actionButton.dataset.id);
  const action = actionButton.dataset.action;
  const product = products.find((item) => item.id === id);

  if (!product) return;

  if (action === 'edit') {
    populateForm(product);
    showToast(`Édition de ${product.name}`);
  }

  if (action === 'delete') {
    if (window.confirm(`Supprimer ${product.name} ?`)) {
      deleteProductFromDatabase(id).then(() => {
        products = products.filter((item) => item.id !== id);
        render();
        showToast('Produit supprimé.');
      });
    }
  }
}

function analyzeImage(file) {
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const context = canvas.getContext('2d');
      context.drawImage(img, 0, 0);
      const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
      let red = 0;
      let green = 0;
      let blue = 0;
      let brightness = 0;
      for (let i = 0; i < data.length; i += 4) {
        red += data[i];
        green += data[i + 1];
        blue += data[i + 2];
        brightness += (data[i] + data[i + 1] + data[i + 2]) / 3;
      }
      const pixels = data.length / 4;
      const avgR = red / pixels;
      const avgG = green / pixels;
      const avgB = blue / pixels;
      const avgBrightness = brightness / pixels;
      const fileName = file.name.toLowerCase();
      const isSun = fileName.includes('sun') || fileName.includes('soleil') || (avgR > avgG + 18 && avgR > avgB + 18) || avgBrightness < 120;
      const category = isSun ? 'Lunettes de soleil' : 'Lunettes de vue';
      const suggestion = isSun ? 'Monture soleil détectée' : 'Monture de vue détectée';
      imagePreview.src = reader.result;
      imagePreviewBox.classList.remove('hidden');
      imageHint.textContent = `${suggestion} • couleur dominante: rgb(${Math.round(avgR)}, ${Math.round(avgG)}, ${Math.round(avgB)})`;
      form.querySelector('input[name="name"]').value = `Monture ${category === 'Lunettes de soleil' ? 'Soleil' : 'Vue'} détectée`;
      form.querySelector('input[name="category"]').value = category;
      form.querySelector('textarea[name="notes"]').value = `Analyse image assistée : luminosité moyenne ${Math.round(avgBrightness)}. Catégorie proposée : ${category}.`;
      showToast('Analyse d’image effectuée.');
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function handleAuthToggle(target) {
  showLoginBtn.classList.toggle('active', target === 'login');
  showSignupBtn.classList.toggle('active', target === 'signup');
  loginForm.classList.toggle('hidden', target !== 'login');
  signupForm.classList.toggle('hidden', target !== 'signup');
}

showLoginBtn.addEventListener('click', () => handleAuthToggle('login'));
showSignupBtn.addEventListener('click', () => handleAuthToggle('signup'));
loginForm.addEventListener('submit', handleLogin);
signupForm.addEventListener('submit', handleSignup);
logoutBtn.addEventListener('click', () => {
  clearSession();
  currentUser = null;
  users = [];
  setAuthView(false);
  products = [];
  render();
  showToast('Déconnecté');
});
form.addEventListener('submit', handleProductSubmit);
productTable.addEventListener('click', handleProductTableClick);
searchInput.addEventListener('input', renderProducts);
categoryFilter.addEventListener('change', renderProducts);
dashboardBtn.addEventListener('click', () => setCurrentView('dashboard'));
inventoryBtn.addEventListener('click', () => setCurrentView('inventory'));
adminBtn.addEventListener('click', () => setCurrentView('admin'));
resetFormBtn.addEventListener('click', resetForm);

replenishBtn.addEventListener('click', async () => {
  const lowItems = products.filter((item) => Number(item.stock) <= 3);
  if (!lowItems.length) {
    showToast('Aucun stock faible à réapprovisionner.');
    return;
  }

  for (const item of lowItems) {
    await saveProductToDatabase({ ...item, stock: 8, status: 'Disponible' });
  }
  await loadProducts();
  showToast(`${lowItems.length} produit(s) réapprovisionné(s).`);
});

scanBtn.addEventListener('click', async () => {
  const suggested = {
    id: Date.now(),
    userId: currentUser.id,
    name: 'Monture scan IA',
    sku: 'SCAN-' + Math.floor(1000 + Math.random() * 9000),
    category: 'Monture détectée',
    brand: 'AI Vision',
    stock: 1,
    price: 190,
    location: 'Scanner mobile',
    status: 'Disponible',
    notes: 'Produit ajouté via simulation de scan.'
  };
  await saveProductToDatabase(suggested);
  products.unshift(suggested);
  render();
  showToast('Produit ajouté à partir du scan.');
});

exportBtn.addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(products, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'eyeventory-inventory.json';
  link.click();
  URL.revokeObjectURL(url);
  showToast('Inventaire exporté.');
});

importInput.addEventListener('change', async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const imported = JSON.parse(reader.result);
      if (Array.isArray(imported)) {
        for (const item of imported) {
          await saveProductToDatabase({ ...item, userId: currentUser.id });
        }
        await loadProducts();
        showToast('Inventaire importé.');
      } else {
        showToast('Format de fichier invalide.');
      }
    } catch (error) {
      showToast('Erreur lors de l’import.');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
});

imageInput.addEventListener('change', (event) => {
  const file = event.target.files?.[0];
  if (file) {
    analyzeImage(file);
  }
});

function render() {
  renderStats();
  renderCategoryOptions();
  renderProducts();
  renderDashboard();
  renderAdminPanel();
}

openDatabase().then(async () => {
  await seedDemoData();
  await loadCurrentUser();
  handleAuthToggle('login');
  await loadUsers();
  setCurrentView('dashboard');
  render();
}).catch((error) => {
  console.error(error);
  setAuthMessage('Impossible d’initialiser la base locale.', true);
});
