(function (global) {
  function loadImageSafe(url) {
    return new Promise((resolve) => {
      if (!url) {
        resolve(null);
        return;
      }
      const img = new Image();
      if (/^https?:/i.test(url)) {
        img.crossOrigin = 'anonymous';
      }
      const timer = setTimeout(() => resolve(null), 7000);
      img.onload = () => {
        clearTimeout(timer);
        resolve(img);
      };
      img.onerror = () => {
        clearTimeout(timer);
        resolve(null);
      };
      img.src = url;
    });
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawImageCover(ctx, img, x, y, w, h, r = 0) {
    ctx.save();
    if (r > 0) {
      drawRoundedRect(ctx, x, y, w, h, r);
      ctx.clip();
    } else {
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
    }

    if (img && img.complete && img.naturalWidth > 0) {
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const boxAspect = w / h;
      let dw, dh, dx, dy;
      if (imgAspect > boxAspect) {
        dh = h;
        dw = dh * imgAspect;
        dx = x + (w - dw) / 2;
        dy = y;
      } else {
        dw = w;
        dh = dw / imgAspect;
        dx = x;
        dy = y + (h - dh) / 2;
      }
      ctx.drawImage(img, dx, dy, dw, dh);
    } else {
      const g = ctx.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, '#132347');
      g.addColorStop(1, '#0b1637');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
  }

  function wrapTextLines(ctx, text, maxWidth, maxLines = 2) {
    if (!text) return [];
    const words = String(text).trim().split(/\s+/);
    const lines = [];
    let current = '';
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) lines.push(current);
        current = w;
        if (lines.length >= maxLines) break;
      }
    }
    if (current && lines.length < maxLines) lines.push(current);
    return lines;
  }

  function slugify(name) {
    return String(name || 'property')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  function dataUrlToBytes(dataUrl) {
    const base64 = dataUrl.split(',')[1] || '';
    const bin = atob(base64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) arr[i] = bin.charCodeAt(i);
    return arr;
  }

  function buildPdfFromCanvases(canvases, pageWidthPt, pageHeightPt) {
    const enc = new TextEncoder();
    const chunks = [];
    const offsets = [];
    let byteLen = 0;

    const pushBytes = (u8) => {
      chunks.push(u8);
      byteLen += u8.length;
    };
    const pushStr = (s) => pushBytes(enc.encode(s));

    pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

    const totalObjs = 2 + canvases.length * 3;
    const pageObjNums = canvases.map((_, idx) => 3 + idx * 3);

    const recordObj = (objNum) => {
      offsets[objNum] = byteLen;
    };

    recordObj(1);
    pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    recordObj(2);
    pushStr(`2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${canvases.length} >>\nendobj\n`);

    canvases.forEach((canvas, idx) => {
      const pageNum = 3 + idx * 3;
      const imgNum = pageNum + 1;
      const contentNum = pageNum + 2;

      const jpegUrl = canvas.toDataURL('image/jpeg', 0.92);
      const jpegBytes = dataUrlToBytes(jpegUrl);
      const pw = pageWidthPt.toFixed(2);
      const ph = pageHeightPt.toFixed(2);

      recordObj(pageNum);
      pushStr(
        `${pageNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 ${imgNum} 0 R >> >> /Contents ${contentNum} 0 R >>\nendobj\n`
      );

      recordObj(imgNum);
      pushStr(
        `${imgNum} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
      );
      pushBytes(jpegBytes);
      pushStr('\nendstream\nendobj\n');

      const streamStr = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q\n`;
      recordObj(contentNum);
      pushStr(
        `${contentNum} 0 obj\n<< /Length ${streamStr.length} >>\nstream\n${streamStr}endstream\nendobj\n`
      );
    });

    const xrefStart = byteLen;
    pushStr(`xref\n0 ${totalObjs + 1}\n0000000000 65535 f \n`);
    for (let i = 1; i <= totalObjs; i += 1) {
      pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
    }
    pushStr(
      `trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`
    );

    return new Blob(chunks, { type: 'application/pdf' });
  }

  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function getPropertyShareUrl(soc, baseUrlOverride) {
    try {
      const originBase = baseUrlOverride && baseUrlOverride.trim()
        ? baseUrlOverride.trim()
        : window.location.origin + window.location.pathname.replace(/admin(\.html)?$/i, 'index.html');
      const u = new URL(originBase, window.location.origin);
      u.searchParams.set('property', soc.id);
      return u.toString();
    } catch {
      return `${window.location.origin}/properties/index.html?property=${encodeURIComponent(soc.id)}`;
    }
  }

  /**
   * Renders a clean, minimalist Longview Capital 1-Page Brochure / Photo Ad (1080x1350):
   * - Longview Capital brand name & mark
   * - Single main hero image of the scheme
   * - Scheme name + locality
   * - BHK options, Square Yards, and Area (Sq ft)
   * - Clean site link at the bottom to explore full details
   */
  async function renderPhotoAdCanvas(soc, options = {}) {
    const W = 1080;
    const H = 1350;
    const canvas = options.canvas || document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const photos = soc.photos || [];
    const idx1 = Math.max(0, Math.min(photos.length - 1, Number(options.photoIndex1 ?? 0)));
    const [logoImg, mainPhoto] = await Promise.all([
      loadImageSafe('./assets/longview-icon.jpg'),
      loadImageSafe(photos[idx1]?.url),
    ]);

    // Clean warm ivory luxury background
    ctx.fillStyle = '#faf8f4';
    ctx.fillRect(0, 0, W, H);

    // 1. TOP BRAND BAR — Longview Capital
    ctx.fillStyle = '#0b1637';
    ctx.fillRect(0, 0, W, 126);
    ctx.fillStyle = '#c48f2d';
    ctx.fillRect(0, 120, W, 6);

    if (logoImg) {
      drawRoundedRect(ctx, 48, 22, 78, 78, 14);
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(48, 22, 78, 78);
      ctx.drawImage(logoImg, 52, 26, 70, 70);
      ctx.restore();
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px Inter, sans-serif';
    ctx.fillText('LONGVIEW CAPITAL', 146, 59);

    ctx.fillStyle = '#f0c987';
    ctx.font = '700 13px Inter, sans-serif';
    ctx.fillText('THINK   ·   INVEST   ·   GROW', 148, 86);

    // 2. ONE MAIN IMAGE OF THE SCHEME
    const padX = 48;
    const innerW = W - padX * 2;
    const photoY = 158;
    const photoH = 540;

    drawImageCover(ctx, mainPhoto, padX, photoY, innerW, photoH, 22);
    ctx.strokeStyle = 'rgba(11, 22, 55, 0.14)';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, padX, photoY, innerW, photoH, 22);
    ctx.stroke();

    if (!mainPhoto) {
      ctx.fillStyle = '#f0c987';
      ctx.font = '700 32px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(soc.name.toUpperCase(), W / 2, photoY + photoH / 2 - 8);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 20px Inter, sans-serif';
      ctx.fillText(soc.locality || soc.zone, W / 2, photoY + photoH / 2 + 28);
      ctx.textAlign = 'left';
    }

    // 3. SCHEME NAME & LOCALITY
    let y = photoY + photoH + 56;
    ctx.fillStyle = '#0b1637';
    ctx.font = '800 46px Inter, sans-serif';
    const titleLines = wrapTextLines(ctx, soc.name, innerW, 2);
    titleLines.forEach((ln) => {
      ctx.fillText(ln, padX, y);
      y += 52;
    });

    ctx.fillStyle = '#9a6814';
    ctx.font = '600 21px Inter, sans-serif';
    ctx.fillText(`${soc.locality}, ${soc.zone}`, padX, y - 6);
    y += 32;

    // 4. SIMPLE UNIT CONFIGURATIONS: BHK · SQUARE YARDS · AREA (SQ FT)
    const units = (soc.units || []).slice(0, 4);
    drawRoundedRect(ctx, padX, y, innerW, 44, 10);
    ctx.fillStyle = '#0b1637';
    ctx.fill();
    ctx.fillStyle = '#f0c987';
    ctx.font = '700 14px Inter, sans-serif';
    const col1Label =
      soc.type === 'plot'
        ? 'LAND PARCEL'
        : soc.type === 'commercial'
          ? 'SPACE / UNIT'
          : 'CONFIGURATION (BHK)';
    ctx.fillText(col1Label, padX + 24, y + 27);
    ctx.fillText('SQUARE YARDS', padX + 430, y + 27);
    ctx.fillText('AREA (SQ FT)', padX + 700, y + 27);
    y += 52;

    const rowH = units.length <= 2 ? 78 : 64;
    units.forEach((u, idx) => {
      drawRoundedRect(ctx, padX, y, innerW, rowH, 12);
      ctx.fillStyle = idx % 2 === 0 ? '#ffffff' : '#f4f0e8';
      ctx.fill();
      ctx.strokeStyle = '#e5dfd3';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const sqYards = Math.round((u.areaSqft || 0) / 9);
      const sqFtStr = (u.areaSqft || 0).toLocaleString('en-IN');
      const hasDupBhk = units.filter((x) => x.bhk === u.bhk).length > 1;
      let cfgText = (u.bhk <= 0 || soc.type === 'plot' || hasDupBhk) && u.label ? String(u.label) : `${u.bhk} BHK`;
      let cfgFontSize = (u.bhk <= 0 || soc.type === 'plot' || hasDupBhk) ? 18 : 22;
      ctx.fillStyle = '#0b1637';
      ctx.font = `700 ${cfgFontSize}px Inter, sans-serif`;
      const maxCfgWidth = 392;
      while (ctx.measureText(cfgText).width > maxCfgWidth && cfgFontSize > 14) {
        cfgFontSize -= 1;
        ctx.font = `700 ${cfgFontSize}px Inter, sans-serif`;
      }
      if (ctx.measureText(cfgText).width > maxCfgWidth) {
        cfgText = cfgText.replace(/\s*\([^)]*\)\s*$/, '').trim();
      }
      while (ctx.measureText(cfgText).width > maxCfgWidth && cfgText.length > 8) {
        cfgText = `${cfgText.slice(0, -2).trim()}…`;
      }
      ctx.fillText(cfgText, padX + 24, y + rowH / 2 + 7);

      ctx.fillStyle = '#9a6814';
      ctx.font = '800 22px Inter, sans-serif';
      ctx.fillText(`${sqYards.toLocaleString('en-IN')} Sq. Yards`, padX + 430, y + rowH / 2 + 7);

      ctx.fillStyle = '#1e293b';
      ctx.font = '700 21px Inter, sans-serif';
      ctx.fillText(`${sqFtStr} Sq. ft.`, padX + 700, y + rowH / 2 + 7);

      y += rowH + 10;
    });

    // 5. SIMPLE CLEAN FOOTER WITH WEBSITE LINK
    const footerY = H - 122;
    drawRoundedRect(ctx, padX, footerY, innerW, 86, 16);
    ctx.fillStyle = '#0b1637';
    ctx.fill();
    ctx.strokeStyle = '#c48f2d';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#f0c987';
    ctx.font = '700 14px Inter, sans-serif';
    ctx.fillText('VIEW FULL DETAILS, PHOTOS & MAP AT LONGVIEW CAPITAL:', padX + 26, footerY + 32);

    const shareUrl = getPropertyShareUrl(soc, options.shareBaseUrl);
    const waPhone = (options.advisorWhatsapp || localStorage.getItem('longview_advisor_whatsapp') || '').trim();
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 18px Inter, sans-serif';
    const footerText = waPhone
      ? `${shareUrl.slice(0, 44)}   ·   WhatsApp: ${waPhone}`
      : shareUrl.slice(0, 68);
    ctx.fillText(footerText, padX + 26, footerY + 63);

    return canvas;
  }

  async function openOrDownloadBuilderBrochure(soc, options = {}) {
    const uploadedPdf = (soc.documents || []).find(
      (doc) => doc.dataUrl && (/\.pdf$/i.test(doc.name || '') || /^data:application\/pdf/i.test(doc.dataUrl))
    );
    if (uploadedPdf && !options.forceGenerated) {
      const a = document.createElement('a');
      a.href = uploadedPdf.dataUrl;
      a.download = uploadedPdf.name || `${slugify(soc.name)}-builder-brochure.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      return { source: 'uploaded-pdf', filename: a.download };
    }

    if (soc.officialBrochureUrl && !options.forceGenerated) {
      window.open(soc.officialBrochureUrl, '_blank', 'noopener');
      return { source: 'builder-url', url: soc.officialBrochureUrl };
    }

    const canvas = await renderPhotoAdCanvas(soc, options);
    const blob = buildPdfFromCanvases([canvas], 540, 675);
    const filename = `${slugify(soc.name)}-longview-spec-sheet.pdf`;
    triggerBlobDownload(blob, filename);
    return { source: 'generated', filename };
  }

  async function downloadPropertyBrochurePdf(soc, options = {}) {
    return openOrDownloadBuilderBrochure(soc, options);
  }

  async function downloadPhotoAdPng(soc, options = {}) {
    const canvas = await renderPhotoAdCanvas(soc, options);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    const filename = `${slugify(soc.name)}-longview-ad.png`;
    triggerBlobDownload(blob, filename);
    return filename;
  }

  async function downloadPhotoAdPdf(soc, options = {}) {
    const canvas = await renderPhotoAdCanvas(soc, options);
    const blob = buildPdfFromCanvases([canvas], 540, 675);
    const filename = `${slugify(soc.name)}-longview-ad.pdf`;
    triggerBlobDownload(blob, filename);
    return filename;
  }

  function buildShareText(soc, shareBaseUrl) {
    const unitLines = (soc.units || [])
      .slice(0, 4)
      .map((u) => `• ${u.bhk > 0 && soc.type !== 'plot' ? `${u.bhk} BHK` : u.label} — ${Math.round((u.areaSqft || 0) / 9).toLocaleString('en-IN')} Sq. Yards (${(u.areaSqft || 0).toLocaleString('en-IN')} Sq. ft.)`);
    const url = getPropertyShareUrl(soc, shareBaseUrl);
    return [
      `*${soc.name}* (${soc.locality}, ${soc.zone})`,
      `Presented by *Longview Capital*`,
      ...unitLines,
      ``,
      `Explore full details, photos & map:`,
      url,
    ].join('\n');
  }

  global.AppBrochure = {
    renderPhotoAdCanvas,
    openOrDownloadBuilderBrochure,
    downloadPropertyBrochurePdf,
    downloadPhotoAdPng,
    downloadPhotoAdPdf,
    buildShareText,
    getPropertyShareUrl,
  };
})(window);
