(function (global) {
  function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function formatDistance(km) {
    if (km < 1) return `${Math.round(km * 1000)} m`;
    return `${km.toFixed(1)} km`;
  }

  function formatCr(cr) {
    if (cr == null || Number.isNaN(cr) || Number(cr) <= 0) return 'On Request';
    if (cr < 1) return `₹${Math.round(cr * 100)} L`;
    return `₹${Number(cr).toFixed(2).replace(/\.00$/, '')} Cr`;
  }

  function formatRent(kPerMonth, estimated = false) {
    if (kPerMonth == null || Number.isNaN(kPerMonth)) return '—';
    const prefix = estimated ? '~' : '';
    if (kPerMonth >= 100) {
      return `${prefix}₹${(kPerMonth / 100).toFixed(2).replace(/\.00$/, '')} L/mo`;
    }
    return `${prefix}₹${Math.round(kPerMonth)}k/mo`;
  }

  function sqftToVaar(sqft) {
    return sqft / 9;
  }

  function feetToFtIn(feetFloat) {
    const ft = Math.floor(feetFloat);
    const inches = Math.round((feetFloat - ft) * 12);
    if (inches === 12) return `${ft + 1}'0"`;
    return `${ft}'${inches}"`;
  }

  function extractYoutubeId(input) {
    if (!input) return null;
    const trimmed = String(input).trim();
    if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;
    const m = trimmed.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : null;
  }

  function expandRingFromCenter(pts, scale = 1.07) {
    if (!Array.isArray(pts) || pts.length < 3) return pts;
    const isClosed =
      pts.length > 3 &&
      pts[0][0] === pts[pts.length - 1][0] &&
      pts[0][1] === pts[pts.length - 1][1];
    const unique = isClosed ? pts.slice(0, -1) : pts;
    const avgLon = unique.reduce((s, p) => s + p[0], 0) / unique.length;
    const avgLat = unique.reduce((s, p) => s + p[1], 0) / unique.length;
    const expanded = unique.map(([lon, lat]) => [
      Number((avgLon + (lon - avgLon) * scale).toFixed(6)),
      Number((avgLat + (lat - avgLat) * scale).toFixed(6)),
    ]);
    expanded.push(expanded[0]);
    return expanded;
  }

  function buildTowerFootprints(society) {
    if (Array.isArray(society.customFootprints) && society.customFootprints.length > 0) {
      const h =
        society.type === 'plot'
          ? 3
          : society.type === 'tenement' || society.type === 'villa'
            ? 14
            : Math.max(33, (society.floors || 14) * 3.8);
      return society.customFootprints.map((fp) => ({
        type: 'Feature',
        properties: {
          societyId: society.id,
          name: society.name,
          height: Math.max(3, Math.round(fp.height || h)),
        },
        geometry: {
          type: 'Polygon',
          coordinates: [expandRingFromCenter(fp.ring || fp, 1.07)],
        },
      }));
    }

    const features = [];
    const count = Math.max(1, Math.min(society.towers || 2, 10));
    const baseLat = society.lat;
    const baseLon = society.lon;
    const isLowRise =
      society.type === 'villa' || society.type === 'plot' || society.type === 'tenement';

    const cols = Math.ceil(Math.sqrt(count));
    const spacingLat = isLowRise ? 0.00038 : 0.00034;
    const spacingLon = isLowRise ? 0.0004 : 0.00036;
    const halfSpanLat = isLowRise ? 0.00012 : 0.00011;
    const halfSpanLon = isLowRise ? 0.00013 : 0.00012;

    let hash = 0;
    for (let i = 0; i < society.id.length; i++) {
      hash = (hash * 31 + society.id.charCodeAt(i)) | 0;
    }
    const angle = ((hash % 30) - 15) * (Math.PI / 180);
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    for (let i = 0; i < count; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const cx = (c - (cols - 1) / 2) * spacingLon;
      const cy = (r - (Math.ceil(count / cols) - 1) / 2) * spacingLat;

      const corners = [
        [-halfSpanLon, -halfSpanLat],
        [halfSpanLon, -halfSpanLat],
        [halfSpanLon, halfSpanLat],
        [-halfSpanLon, halfSpanLat],
        [-halfSpanLon, -halfSpanLat],
      ].map(([dx, dy]) => {
        const rx = dx * cosA - dy * sinA + cx;
        const ry = dx * sinA + dy * cosA + cy;
        return [Number((baseLon + rx).toFixed(6)), Number((baseLat + ry).toFixed(6))];
      });

      const towerHeight =
        society.type === 'plot'
          ? 3
          : society.type === 'tenement' || society.type === 'villa'
            ? 12 + (i % 2) * 2
            : (society.floors || 14) * 3.2 + ((i + hash) % 3) * 2;

      features.push({
        type: 'Feature',
        properties: {
          societyId: society.id,
          name: society.name,
          height: Math.max(3, Math.round(towerHeight)),
        },
        geometry: {
          type: 'Polygon',
          coordinates: [corners],
        },
      });
    }
    return features;
  }

  function downloadCsv(filename, headers, rows) {
    const escape = (val) => {
      const str = String(val ?? '');
      if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
      return str;
    };
    const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  global.AppUtils = {
    haversineKm,
    formatDistance,
    formatCr,
    formatRent,
    sqftToVaar,
    feetToFtIn,
    extractYoutubeId,
    buildTowerFootprints,
    downloadCsv,
    fileToDataUrl,
  };
})(window);
