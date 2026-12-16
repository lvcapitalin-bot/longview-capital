(function (global) {
  const DB_NAME = 'RealtorFlatFinderDB_v3';
  const STORE_NAME = 'portfolio';
  const PORTFOLIO_KEY = 'properties_v3';

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error('IndexedDB not supported'));
        return;
      }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function syncSeedGeometry(savedList, fallbackSeed) {
    if (!Array.isArray(savedList) || !Array.isArray(fallbackSeed)) return savedList;
    const byId = new Map(fallbackSeed.map((s) => [s.id, s]));
    const updated = savedList.map((item) => {
      const seed = byId.get(item.id);
      if (!seed) return item;
      const next = { ...item };
      if (seed.customFootprints) next.customFootprints = seed.customFootprints;
      if (seed.officialBrochureUrl && !next.officialBrochureUrl) {
        next.officialBrochureUrl = seed.officialBrochureUrl;
      }
      if (seed.briefOverview && !next.briefOverview) {
        next.briefOverview = seed.briefOverview;
      }
      if (item.id === 'vinayak-saral-courtyard') {
        if (Math.abs(item.lat - 23.15611) < 0.0001) {
          next.lat = seed.lat;
          next.lon = seed.lon;
        }
        next.totalUnits = seed.totalUnits;
        if (!item.showUnitAvailability) next.units = seed.units;
        next.photos = seed.photos;
        next.description = seed.description;
        next.reviews = seed.reviews;
      }
      if (item.id === 'survey-413-bavaliary-dholera') {
        next.units = seed.units;
        next.mapPinUrl = seed.mapPinUrl;
        next.description = seed.description;
        next.reviews = seed.reviews;
      }
      if (
        item.id === 'the-palace-pdpu-road' &&
        (Math.abs(item.lon - 72.65539) < 0.0005 || Math.abs(item.lon - 72.654126) < 0.0002)
      ) {
        next.lat = seed.lat;
        next.lon = seed.lon;
      }
      return next;
    });

    // Auto-merge newly added seed properties (e.g. Splendora 1) once into existing IndexedDB portfolios
    const mergeFlagKey = 'realtor_seed_merged_dholera413_v2';
    let alreadyMerged = false;
    try {
      alreadyMerged = Boolean(localStorage.getItem(mergeFlagKey));
    } catch {}
    let mergedNew = false;
    if (!alreadyMerged) {
      const existingIds = new Set(updated.map((p) => p.id));
      for (const seed of fallbackSeed) {
        if (!existingIds.has(seed.id)) {
          updated.push(seed);
          mergedNew = true;
        }
      }
      try {
        localStorage.setItem(mergeFlagKey, '1');
      } catch {}
    }

    return { items: updated, mergedNew };
  }

  async function loadPortfolio(fallbackSeed) {
    try {
      const db = await openDb();
      const loaded = await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const getReq = store.get(PORTFOLIO_KEY);
        getReq.onsuccess = () => {
          resolve(Array.isArray(getReq.result) ? getReq.result : null);
        };
        getReq.onerror = () => resolve(null);
      });
      if (loaded) {
        const { items, mergedNew } = syncSeedGeometry(loaded, fallbackSeed);
        if (mergedNew) {
          await savePortfolio(items);
        }
        return items;
      }
      return fallbackSeed;
    } catch {
      try {
        const raw = localStorage.getItem('realtor_portfolio_fallback_v3');
        if (!raw) return fallbackSeed;
        const { items, mergedNew } = syncSeedGeometry(JSON.parse(raw), fallbackSeed);
        if (mergedNew) {
          localStorage.setItem('realtor_portfolio_fallback_v3', JSON.stringify(items));
        }
        return items;
      } catch {
        return fallbackSeed;
      }
    }
  }

  async function savePortfolio(properties) {
    try {
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const putReq = store.put(properties, PORTFOLIO_KEY);
        putReq.onsuccess = () => resolve();
        putReq.onerror = () => reject(putReq.error);
      });
    } catch {
      localStorage.setItem('realtor_portfolio_fallback_v3', JSON.stringify(properties));
    }
  }

  global.AppStorage = {
    loadPortfolio,
    savePortfolio,
  };
})(window);
