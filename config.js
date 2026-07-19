const SMARTQR_API_URL = "https://script.google.com/macros/s/VOTRE_ID_APPLICATION_WEB_ICI/exec";

const SmartQRApi = {
  async get(action, params = {}) {
    const url = new URL(SMARTQR_API_URL);
    url.searchParams.set('action', action);
    Object.entries(params).forEach(([k, v]) => { if (v !== null) url.searchParams.set(k, v); });
    const res = await fetch(url.toString());
    return res.json();
  },
  async post(action, payload = {}) {
    // Mode text/plain pour contourner les blocages CORS imposés par Apps Script
    const res = await fetch(SMARTQR_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({ action }, payload))
    });
    return res.json();
  }
};