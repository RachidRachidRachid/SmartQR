/**
 * ⚙️ CONFIGURATION SMARTQR
 * Remplace la valeur ci-dessous par l'URL de ton Web App Google Apps Script
 * (voir GUIDE-INSTALLATION.md, étape 3).
 * Exemple : "https://script.google.com/macros/s/AKfycbx.../exec"
 */
const SMARTQR_API_URL = "https://script.google.com/macros/s/AKfycbz-i1XbmYAiib4e7aUgIJ8K7Hp1c5xmoWyXeC--qprXV4hCcxsbhrxZwjhM1Q5QTXsq/exec";

const SmartQRApi = {
  async get(action, params = {}) {
    const url = new URL(SMARTQR_API_URL);
    url.searchParams.set('action', action);
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null) url.searchParams.set(k, v); });
    const res = await fetch(url.toString());
    return res.json();
  },
  async post(action, payload = {}) {
    // text/plain évite le preflight CORS bloqué par Apps Script
    const res = await fetch(SMARTQR_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({ action }, payload))
    });
    return res.json();
  }
};

/* ============================================================
   SMARTQR — Couche de personnalisation (images, langues, admin)
   Ajout : gestion d'images produits, menu multilingue (AR/FR/EN),
   en-tête / pied de page paramétriques, édition modulaire du menu.
   Les données visuelles sont stockées en localStorage (origine
   partagée entre index.html et admin.html). Le flux de commande
   reste branché sur l'API Google Apps Script existante.
   ============================================================ */

/* Code admin par défaut (modifiable dans admin.html → Apparence) */
const SMARTQR_ADMIN_DEFAULT_CODE = 'admin';

/* Stockage local des personnalisations */
const SmartQRStore = {
  KEY: 'smartqr_custom_v1',
  load() {
    try { return JSON.parse(localStorage.getItem(this.KEY)) || null; }
    catch (e) { return null; }
  },
  save(data) { localStorage.setItem(this.KEY, JSON.stringify(data)); },
  patch(partial) {
    const d = this.load() || {};
    Object.assign(d, partial);
    this.save(d);
    return d;
  }
};

/* Langues supportées */
const SMARTQR_LANGS = [
  { code: 'fr', label: 'Français', flag: '🇫🇷', dir: 'ltr' },
  { code: 'ar', label: 'العربية', flag: '🇩🇿', dir: 'rtl' },
  { code: 'en', label: 'English', flag: '🇬🇧', dir: 'ltr' }
];

/* Traductions de l'interface */
const SMARTQR_I18N = {
  fr: {
    loading: 'Chargement du menu…',
    menuUnavailable: "Impossible de charger le menu.<br>Vérifie SMARTQR_API_URL dans config.js.",
    noProducts: 'Aucun produit disponible pour le moment.',
    cart: 'Panier', table: 'Table', yourOrder: 'Votre commande',
    total: 'Total', send: 'Envoyer la commande', sending: 'Envoi en cours…',
    remark: 'Une remarque pour la cuisine ? (allergie, cuisson…)',
    emptyCart: 'Votre panier est vide.',
    continue: 'Continuer ma commande',
    received: 'Reçue', kitchen: 'Cuisine', ready: 'Prête', served: 'Servie',
    orderSent: 'Commande envoyée', preparing: 'En préparation en cuisine',
    orderReady: 'Votre commande est prête !', enjoy: 'Bon appétit 🍽️',
    lang: 'Langue', add: '+', minus: '−'
  },
  ar: {
    loading: 'جارٍ تحميل القائمة…',
    menuUnavailable: 'تعذّر تحميل القائمة.<br>تحقّق من SMARTQR_API_URL في config.js.',
    noProducts: 'لا توجد منتجات متاحة حالياً.',
    cart: 'السلة', table: 'طاولة', yourOrder: 'طلبك',
    total: 'الإجمالي', send: 'إرسال الطلب', sending: 'جارٍ الإرسال…',
    remark: 'ملاحظة للمطبخ؟ (حساسية، طريقة الطهي…)',
    emptyCart: 'سلتك فارغة.',
    continue: 'متابعة الطلب',
    received: 'استُلِم', kitchen: 'المطبخ', ready: 'جاهز', served: 'مُقدَّم',
    orderSent: 'تم إرسال الطلب', preparing: 'قيد التحضير في المطبخ',
    orderReady: 'طلبك جاهز!', enjoy: 'بالهناء والشفاء 🍽️',
    lang: 'اللغة', add: '+', minus: '−'
  },
  en: {
    loading: 'Loading menu…',
    menuUnavailable: 'Unable to load the menu.<br>Check SMARTQR_API_URL in config.js.',
    noProducts: 'No products available right now.',
    cart: 'Cart', table: 'Table', yourOrder: 'Your order',
    total: 'Total', send: 'Send order', sending: 'Sending…',
    remark: 'A note for the kitchen? (allergy, cooking…)',
    emptyCart: 'Your cart is empty.',
    continue: 'Continue my order',
    received: 'Received', kitchen: 'Kitchen', ready: 'Ready', served: 'Served',
    orderSent: 'Order sent', preparing: 'Being prepared in the kitchen',
    orderReady: 'Your order is ready!', enjoy: 'Enjoy your meal 🍽️',
    lang: 'Language', add: '+', minus: '−'
  }
};

/* Récupère le champ traduit d'un objet (nom, description…) */
function smartqrField(obj, field, lang) {
  if (!obj) return '';
  const map = { fr: field, ar: field + '_ar', en: field + '_en' };
  return obj[map[lang]] || obj[field] || '';
}

/* Fusionne le menu de l'API avec les overrides locaux (images, emoji, langues) */
function smartqrMergeMenu(apiMenu, ov) {
  if (!ov) return apiMenu || [];
  const ovCats = (ov.categories || []).reduce((m, c) => (m[c.id] = c, m), {});
  const ovProds = (ov.produits || []).reduce((m, p) => (m[p.id] = p, m), {});

  let cats = (apiMenu || []).map(c => {
    const o = ovCats[c.id] || {};
    const baseProds = (c.produits || []).map(p => {
      const op = ovProds[p.id] || {};
      const dispo = op.hasOwnProperty('disponible')
        ? op.disponible
        : (p.disponible !== false && p.Disponible !== false);
      return Object.assign({}, p, op, { disponible: dispo });
    });
    return Object.assign({}, c, o, { produits: baseProds });
  });

  const apiCatIds = new Set((apiMenu || []).map(c => c.id));
  const apiProdIds = new Set((apiMenu || []).flatMap(c => (c.produits || []).map(p => p.id)));
  (ov.categories || []).forEach(c => { if (!apiCatIds.has(c.id)) cats.push(Object.assign({}, c, { produits: [] })); });
  (ov.produits || []).forEach(p => {
    if (!apiProdIds.has(p.id)) {
      let target = cats.find(c => c.id === p.catId) || cats[0];
      if (target) { target.produits = target.produits || []; target.produits.push(p); }
    }
  });

  cats.sort((a, b) => (a.ordre || 0) - (b.ordre || 0));
  cats.forEach(c => (c.produits || []).sort((a, b) => (a.ordre || 0) - (b.ordre || 0)));
  return cats;
}

/* Compression d'image (galerie ou appareil photo) -> dataURL JPEG */
function smartqrCompressImage(file, maxW = 900, quality = 0.72) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('no file'));
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* Échappement HTML */
function smartqrEsc(s) {
  return (s == null ? '' : String(s)).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
