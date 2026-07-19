/**
 * ⚙️ CONFIGURATION SMARTQR
 * Remplace la valeur ci-dessous par l'URL de ton Web App Google Apps Script
 * (voir GUIDE-INSTALLATION.md, étape 3).
 * Exemple : "https://script.google.com/macros/s/AKfycbx.../exec"
 */
const SMARTQR_API_URL = "https://script.google.com/macros/s/AKfycbxA7QRIQLYt1feKWzcWT8Js_6LdKzqTkEKoDOBg_7eS0cbx9g1Gg2NhIB7SlQCnond0/exec";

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
