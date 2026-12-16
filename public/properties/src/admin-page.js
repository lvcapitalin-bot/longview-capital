(function (global) {
  const { SEED_PROPERTIES, hydrateProperty } = global.AppSeed;
  const { loadPortfolio, savePortfolio } = global.AppStorage;
  const { AdminPanelController } = global.AppAdmin;

  const ADMIN_HASH = 'c70556bce5623e356e5aded608cd205d2d741e4c0084dc9d774a98c479594569';
  const SESSION_KEY = 'longview_admin_session_v1';
  const SESSION_TOKEN = 'c70556bce5623e35';

  // Pure-JS SHA-256 (works reliably on HTTP, HTTPS, localhost, and file://)
  function sha256Hex(message) {
    const bytes = new TextEncoder().encode(message);
    const k = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
    ];
    const h = [
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
    ];
    const bitLen = bytes.length * 8;
    const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
    const padded = new Uint8Array(paddedLen);
    padded.set(bytes);
    padded[bytes.length] = 0x80;
    const view = new DataView(padded.buffer);
    view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
    view.setUint32(paddedLen - 4, bitLen >>> 0, false);

    const rotr = (v, n) => (v >>> n) | (v << (32 - n));
    const w = new Uint32Array(64);
    for (let i = 0; i < paddedLen; i += 64) {
      for (let t = 0; t < 16; t += 1) w[t] = view.getUint32(i + t * 4, false);
      for (let t = 16; t < 64; t += 1) {
        const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
        const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, hh] = h;
      for (let t = 0; t < 64; t += 1) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const temp1 = (hh + S1 + ch + k[t] + w[t]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;
        hh = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0;
      h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
      h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0;
      h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
    }
    return h.map((x) => x.toString(16).padStart(8, '0')).join('');
  }

  class StandaloneAdminPage {
    constructor() {
      this.rawProperties = [];
      this.properties = [];
      this.booted = false;
      this.toastEl = document.getElementById('toast');
      this.hostEl = document.getElementById('adminHost');
      this.gateEl = document.getElementById('adminAuthGate');
      this.formEl = document.getElementById('adminAuthForm');
      this.pwEl = document.getElementById('inpAdminPassword');
      this.errEl = document.getElementById('adminAuthError');
      this.lockBtn = document.getElementById('btnAdminLock');
      this.togglePwBtn = document.getElementById('btnTogglePwVis');

      this._initGate();
    }

    _initGate() {
      this.togglePwBtn?.addEventListener('click', () => {
        if (!this.pwEl) return;
        this.pwEl.type = this.pwEl.type === 'password' ? 'text' : 'password';
      });

      this.lockBtn?.addEventListener('click', () => {
        sessionStorage.removeItem(SESSION_KEY);
        this.hostEl?.classList.add('hidden');
        this.lockBtn?.classList.add('hidden');
        this.gateEl?.classList.remove('hidden');
        if (this.pwEl) this.pwEl.value = '';
        this.errEl?.classList.add('hidden');
        this._showToast('Admin panel locked.');
      });

      this.formEl?.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = this.pwEl?.value || '';
        if (sha256Hex(val) === ADMIN_HASH) {
          sessionStorage.setItem(SESSION_KEY, SESSION_TOKEN);
          this.errEl?.classList.add('hidden');
          this._unlockAndBoot();
        } else {
          this.errEl?.classList.remove('hidden');
          this.pwEl?.focus();
          this.pwEl?.select();
        }
      });

      if (sessionStorage.getItem(SESSION_KEY) === SESSION_TOKEN) {
        this._unlockAndBoot();
      } else {
        this.pwEl?.focus();
      }
    }

    _unlockAndBoot() {
      this.gateEl?.classList.add('hidden');
      this.hostEl?.classList.remove('hidden');
      this.lockBtn?.classList.remove('hidden');
      if (!this.booted) {
        this.booted = true;
        this._boot();
      }
    }

    async _boot() {
      this.rawProperties = await loadPortfolio(SEED_PROPERTIES);
      this.properties = this.rawProperties.map(hydrateProperty);

      this.adminCtrl = new AdminPanelController({
        modalEl: this.hostEl,
        getProperties: () => this.properties,
        onSaveProperty: async (rawProp, isEdit) => {
          if (isEdit) {
            this.rawProperties = this.rawProperties.map((p) => (p.id === rawProp.id ? rawProp : p));
          } else {
            this.rawProperties = [rawProp, ...this.rawProperties];
          }
          await this._commit();
          const savedProp = this.properties.find((p) => p.id === rawProp.id) || hydrateProperty(rawProp);
          this._showToast(
            isEdit
              ? `Updated ${savedProp.name} · Photo Ad updated!`
              : `Added ${savedProp.name} to map · 1-Page Photo Ad ready!`
          );
          this.adminCtrl.openPhotoAd(savedProp);
        },
        onUpdatePropertyPhotos: async (id, photos) => {
          this.rawProperties = this.rawProperties.map((p) => (p.id === id ? { ...p, photos } : p));
          await this._commit();
          return this.properties.find((p) => p.id === id) || null;
        },
        onToggleAvailable: async (id) => {
          this.rawProperties = this.rawProperties.map((p) =>
            p.id === id ? { ...p, available: p.available === false } : p
          );
          await this._commit();
          const updated = this.properties.find((p) => p.id === id);
          this._showToast(
            updated?.available ? `${updated.name} is now live on client map` : `${updated?.name} marked sold / hidden`
          );
        },
        onDeleteProperty: async (id) => {
          const target = this.properties.find((p) => p.id === id);
          this.rawProperties = this.rawProperties.filter((p) => p.id !== id);
          await this._commit();
          this._showToast(`Removed ${target?.name || 'property'} from inventory.`);
        },
        onViewOnMap: (id) => {
          window.location.href = `./index.html?property=${encodeURIComponent(id)}`;
        },
        onResetSeed: async () => {
          this.rawProperties = SEED_PROPERTIES;
          await this._commit();
          this._showToast('Reset portfolio to default schemes.');
        },
        onImportAll: async (arr) => {
          this.rawProperties = arr;
          await this._commit();
          this._showToast(`Imported ${arr.length} properties.`);
        },
        onPickLocation: () => {
          this._showToast('Choose a quick area preset or enter Lat / Lon coordinates directly.');
          this.adminCtrl.open('form');
        },
        onToast: (msg) => this._showToast(msg),
      });

      this.adminCtrl.close = () => {
        this.adminCtrl.activeTab = 'inventory';
        this.adminCtrl.editingId = null;
        this.adminCtrl.render();
      };

      const params = new URLSearchParams(window.location.search);
      const editId = params.get('edit');
      this.adminCtrl.open(editId ? 'form' : 'inventory', editId || null);
    }

    async _commit() {
      await savePortfolio(this.rawProperties);
      this.properties = this.rawProperties.map(hydrateProperty);
    }

    _showToast(msg) {
      this.toastEl.textContent = msg;
      this.toastEl.classList.remove('hidden');
      clearTimeout(this._t);
      this._t = setTimeout(() => this.toastEl.classList.add('hidden'), 2800);
    }
  }

  window.addEventListener('DOMContentLoaded', () => new StandaloneAdminPage());
})(window);
