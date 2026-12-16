(function (global) {
  const { feetToFtIn, formatCr, formatDistance } = global.AppUtils;
  const { ExplainerVideoPlayer } = global.AppVideo || {};

  function renderArchitecturalSvg(soc, tab) {
    if (tab === 'master') {
      const towers = Math.min(soc.towers || 2, 8);
      const rects = Array.from({ length: towers }, (_, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const x = 36 + col * 74;
        const y = towers <= 4 ? 14 : row === 0 ? 12 : 76;
        return `<rect x="${x}" y="${y}" width="40" height="22" rx="4" fill="rgba(240,201,135,0.28)" stroke="#d99a3c" stroke-width="1.4"/>
                <text x="${x + 20}" y="${y + 14}" text-anchor="middle" font-size="9" font-weight="600" fill="var(--svg-accent)" font-family="Inter,sans-serif">T${i + 1}</text>`;
      }).join('');
      const lawnY = towers <= 4 ? 68 : 56;
      return `
        <svg viewBox="0 0 340 112" width="100%" height="112">
          <rect x="8" y="6" width="324" height="100" rx="10" fill="var(--svg-bg)" stroke="var(--svg-border)" stroke-dasharray="4 3"/>
          <rect x="112" y="${lawnY - 12}" width="116" height="24" rx="12" fill="rgba(34,197,94,0.14)" stroke="rgba(34,197,94,0.6)"/>
          <text x="170" y="${lawnY + 3}" text-anchor="middle" font-size="8.5" font-weight="600" fill="var(--svg-green)" font-family="Inter,sans-serif">Central Courtyard</text>
          ${rects}
        </svg>`;
    }

    if (tab === 'floorplan') {
      const sampleUnit = soc.units[0];
      const beds = sampleUnit?.bedrooms || [152, 130, 118];
      const bedBoxes = beds.slice(0, 4).map((sqft, idx) => {
        const w = Math.sqrt(sqft * 1.16);
        const l = sqft / w;
        const x = 18 + idx * 78;
        return `<rect x="${x}" y="18" width="68" height="72" rx="5" fill="rgba(240,201,135,0.16)" stroke="#d99a3c" stroke-width="1.3"/>
                <text x="${x + 34}" y="46" text-anchor="middle" font-size="9.5" font-weight="600" fill="var(--text-primary)" font-family="Inter,sans-serif">Bed ${idx + 1}</text>
                <text x="${x + 34}" y="61" text-anchor="middle" font-size="8.5" font-weight="600" fill="var(--svg-accent)" font-family="Inter,sans-serif">${feetToFtIn(w)}×${feetToFtIn(l)}</text>
                <text x="${x + 34}" y="75" text-anchor="middle" font-size="8" fill="var(--text-secondary)" font-family="Inter,sans-serif">${sqft} sq ft</text>`;
      }).join('');
      return `<svg viewBox="0 0 340 112" width="100%" height="112">${bedBoxes}</svg>`;
    }

    const count = Math.min(soc.towers || 2, 5);
    const bars = Array.from({ length: count }, (_, i) => {
      const h = Math.min(82, Math.max(24, (soc.floors || 12) * 2.8 + (i % 2) * 8));
      const x = 44 + i * 54;
      const y = 96 - h;
      return `<rect x="${x}" y="${y}" width="36" height="${h}" rx="3" fill="rgba(240,201,135,0.22)" stroke="#d99a3c" stroke-width="1.3"/>
              <line x1="${x + 7}" y1="${y + 8}" x2="${x + 29}" y2="${y + 8}" stroke="var(--svg-line)" stroke-width="1.2"/>
              <line x1="${x + 7}" y1="${y + 16}" x2="${x + 29}" y2="${y + 16}" stroke="var(--svg-line)" stroke-width="1.2"/>
              <line x1="${x + 7}" y1="${y + 24}" x2="${x + 29}" y2="${y + 24}" stroke="var(--svg-line)" stroke-width="1.2"/>`;
    }).join('');

    return `
      <svg viewBox="0 0 340 112" width="100%" height="112">
        <line x1="20" y1="96" x2="320" y2="96" stroke="var(--svg-line)" stroke-width="1.2"/>
        ${bars}
        <text x="170" y="108" text-anchor="middle" font-size="8.5" fill="var(--text-secondary)" font-family="Inter,sans-serif">${soc.towers} towers · ${soc.floors} floors · ${soc.acres} acres</text>
      </svg>`;
  }

  function hasDedicatedVideo(soc) {
    return Boolean(soc.hasExplainerVideo || soc.youtubeId || soc.uploadedVideoDataUrl);
  }

  function renderPhotosStage(soc, photoIdx, photoCategory) {
    const allPhotos = soc.photos || [];
    if (allPhotos.length === 0) return `<div class="helper-text">No photographs attached.</div>`;

    const categories = ['All', ...new Set(allPhotos.map((p) => p.category).filter(Boolean))];
    const filtered =
      !photoCategory || photoCategory === 'All'
        ? allPhotos
        : allPhotos.filter((p) => p.category === photoCategory);
    const list = filtered.length > 0 ? filtered : allPhotos;
    const safeIdx = photoIdx % list.length;
    const active = list[safeIdx];

    const catPills =
      categories.length > 1
        ? `<div class="gallery-cat-row">
            ${categories
              .map(
                (cat) =>
                  `<button class="gallery-cat-pill ${(photoCategory || 'All') === cat ? 'active' : ''}" data-pcat="${cat}">${cat} (${cat === 'All' ? allPhotos.length : allPhotos.filter((p) => p.category === cat).length})</button>`
              )
              .join('')}
          </div>`
        : '';

    const thumbs = list
      .map(
        (ph, idx) => `
        <button class="gallery-thumb ${idx === safeIdx ? 'active' : ''}" data-thumb-idx="${idx}" title="${ph.caption || ''}">
          <img src="${ph.url}" alt="${ph.caption || soc.name}" loading="lazy" />
        </button>`
      )
      .join('');

    const isFloorPlan = active.category === 'Floor Plans';

    return `
      ${catPills}
      <div class="photo-stage">
        <div class="photo-hero-wrap" id="btnOpenLightbox" title="Click to enlarge photo">
          <img src="${active.url}" alt="${soc.name} - ${active.caption || soc.locality}" class="scheme-photo${isFloorPlan ? ' contain-fit' : ''}" />
          <button type="button" class="photo-expand-tag" aria-label="Open photo fullscreen">⤢ Fullscreen (${safeIdx + 1}/${list.length})</button>
        </div>
        <div class="photo-caption-bar">
          <span>${active.caption || soc.name}</span>
          ${
            list.length > 1
              ? `<button class="photo-next-btn" id="btnNextPhoto">Next →</button>`
              : ''
          }
        </div>
      </div>
      ${list.length > 1 ? `<div class="gallery-thumb-strip">${thumbs}</div>` : ''}
    `;
  }

  function renderVideoStage(soc, videoMode) {
    const hasCustom = Boolean(soc.uploadedVideoDataUrl);
    const hasYt = Boolean(soc.youtubeId);
    const hasExplainer = Boolean(soc.hasExplainerVideo);

    let mode = videoMode;
    if (!mode) {
      mode = hasExplainer ? 'explainer' : hasCustom ? 'uploaded' : 'youtube';
    }
    if (mode === 'explainer' && !hasExplainer) mode = hasCustom ? 'uploaded' : 'youtube';
    if (mode === 'youtube' && !hasYt) mode = hasExplainer ? 'explainer' : 'uploaded';
    if (mode === 'uploaded' && !hasCustom) mode = hasExplainer ? 'explainer' : 'youtube';

    const switches = [
      hasExplainer
        ? `<button class="preview-tab ${mode === 'explainer' ? 'active' : ''}" data-vmode="explainer">▶ Walkthrough Video</button>`
        : '',
      hasYt
        ? `<button class="preview-tab ${mode === 'youtube' ? 'active' : ''}" data-vmode="youtube">▶ Official YouTube</button>`
        : '',
      hasCustom
        ? `<button class="preview-tab ${mode === 'uploaded' ? 'active' : ''}" data-vmode="uploaded">▶ Site Video</button>`
        : '',
    ]
      .filter(Boolean)
      .join('');

    let playerHtml = '';
    if (mode === 'explainer') {
      playerHtml = `<div id="explainerPlayerMount"></div>`;
    } else if (mode === 'uploaded' && soc.uploadedVideoDataUrl) {
      playerHtml = `
        <div class="video-embed-wrap">
          <video controls muted controlsList="nodownload noplaybackrate" disablePictureInPicture oncontextmenu="return false;" class="uploaded-video-player" src="${soc.uploadedVideoDataUrl}"></video>
          <div class="photo-caption-bar">
            <span>Walkthrough: ${soc.uploadedVideoName || soc.name}</span>
          </div>
        </div>`;
    } else if (mode === 'youtube' && soc.youtubeId) {
      playerHtml = `
        <div class="video-embed-wrap">
          <iframe
            class="yt-embed-frame"
            src="https://www.youtube.com/embed/${soc.youtubeId}?rel=0"
            title="${soc.name} Official Video"
            frameborder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
          ></iframe>
          <div class="photo-caption-bar">
            <span>Official Project Video · ${soc.name}</span>
            <a class="ext-link" href="https://www.youtube.com/watch?v=${soc.youtubeId}" target="_blank" rel="noopener">Open on YouTube ↗</a>
          </div>
        </div>`;
    }

    return `
      <div class="video-mode-bar">${switches}</div>
      ${playerHtml}
    `;
  }

  function formatInrCompact(rupees) {
    if (!Number.isFinite(rupees)) return '—';
    if (rupees >= 10000000) return `₹${(rupees / 10000000).toFixed(2)} Cr`;
    if (rupees >= 100000) return `₹${(rupees / 100000).toFixed(2)} L`;
    return `₹${Math.round(rupees).toLocaleString('en-IN')}`;
  }

  function findMatchingPlanPhoto(soc, u) {
    const plans = (soc.photos || []).filter(
      (p) => p.category === 'Floor Plans' || /floor\s*plan/i.test(p.caption || '')
    );
    if (plans.length === 0) return null;
    const lbl = String(u.label || '').toLowerCase();
    if (lbl.includes('block e')) {
      const m = plans.find((p) => /block\s*e\b/i.test(p.caption || p.url));
      if (m) return m;
    }
    if (lbl.includes('3,700') || lbl.includes('3700')) {
      const m = plans.find((p) => /3,?700/i.test(`${p.caption || ''} ${p.url || ''}`));
      if (m) return m;
    }
    if (lbl.includes('4,100') || lbl.includes('4100')) {
      const m = plans.find((p) => /4,?100/i.test(`${p.caption || ''} ${p.url || ''}`));
      if (m) return m;
    }
    if (lbl.includes('3,294') || lbl.includes('3294')) {
      const m = plans.find((p) => /3,?294/i.test(`${p.caption || ''} ${p.url || ''}`));
      if (m) return m;
    }
    if (lbl.includes('4,455') || lbl.includes('4455')) {
      const m = plans.find((p) => /4,?455/i.test(`${p.caption || ''} ${p.url || ''}`));
      if (m) return m;
    }
    if (lbl.includes('5,103') || lbl.includes('5103')) {
      const m = plans.find((p) => /5,?103/i.test(`${p.caption || ''} ${p.url || ''}`));
      if (m) return m;
    }
    if (lbl.includes('sky villa') || lbl.includes('penthouse')) {
      const m = plans.find((p) => /skyvilla|sky villa|penthouse/i.test(p.caption || p.url));
      if (m) return m;
    }
    const bhkMatch = plans.find((p) =>
      new RegExp(`\\b${u.bhk}\\s*-?\\s*bhk\\b`, 'i').test(`${p.caption || ''} ${p.url || ''}`)
    );
    return bhkMatch || plans[0];
  }

  let activeExplainerInstance = null;

  function renderSocietyDetail({
    soc,
    isStarred,
    isCompared,
    advisorWhatsapp = '',
    previewTab = 'photos',
    photoIndex = 0,
    photoCategory = 'All',
    videoMode = null,
    onClose,
    onToggleStar,
    onToggleCompare,
    onOpenCompare,
    onPreviewTabChange,
    onPhotoCategoryChange,
    onPhotoSelect,
    onNextPhoto,
    onOpenLightbox,
    onOpenPlanUrl,
    onVideoModeChange,
    onCopyRera,
    onToast,
  }) {
    if (activeExplainerInstance) {
      activeExplainerInstance.destroy();
      activeExplainerInstance = null;
    }

    const hasPhotos = (soc.photos || []).length > 0;
    const hasVideo = hasDedicatedVideo(soc);

    let activeTab = previewTab;
    if (activeTab === 'videos' && !hasVideo) activeTab = hasPhotos ? 'photos' : 'elevation';
    if (activeTab === 'photos' && !hasPhotos) activeTab = hasVideo ? 'videos' : 'elevation';

    const assocLabel =
      soc.association === 'resale'
        ? 'Resale Available'
        : soc.association === 'exclusive'
          ? 'Exclusive Mandate'
          : 'Builder Association';

    const isPlot = soc.type === 'plot';
    const isCommercial = soc.type === 'commercial';
    const verBadge =
      soc.verification === 'verified'
        ? `<span class="status-badge verified">${isPlot ? 'Dholera SIR · TP 6A' : 'GujRERA Verified'}</span>`
        : '';

    const assocBadge = `<span class="status-badge match">${assocLabel}</span>`;
    const bhkSet = isPlot
      ? (soc.units || []).map((u) => u.label).join(' · ') || 'Land Parcel'
      : isCommercial
        ? (soc.units || []).map((u) => u.label).join(' · ') || 'Commercial'
        : [...new Set((soc.units || []).map((u) => `${u.bhk} BHK`))].join(' · ');

    // Concise Brief Overview FIRST THING
    const overviewText =
      soc.briefOverview ||
      soc.description ||
      `${soc.name} at ${soc.locality}, ${soc.zone}.`;

    const units = soc.units || [];
    const prices = units.map((u) => u.priceCr).filter((p) => p > 0);
    const minPrice = prices.length ? formatCr(Math.min(...prices)) : 'On Request';
    const maxPrice = prices.length ? formatCr(Math.max(...prices)) : '';
    const priceBanner = minPrice === maxPrice ? minPrice : `${minPrice} – ${maxPrice}`;

    const areasSqft = units.map((u) => u.areaSqft).filter((a) => a > 0);
    const sqYdRange = areasSqft.length
      ? (() => {
          const lo = Math.round(Math.min(...areasSqft) / 9);
          const hi = Math.round(Math.max(...areasSqft) / 9);
          return lo === hi ? `${lo} Sq. Yd` : `${lo}–${hi} Sq. Yd`;
        })()
      : '—';

    // Unit pricing & area cards with optional custom Availability Note (#4)
    const pricingCardsHtml = units
      .map((u) => {
        const sqYards = Math.round((u.areaSqft || 0) / 9);
        const showAvail = Boolean(soc.showUnitAvailability && u.availabilityNote && u.availabilityNote.trim());
        const roomDims =
          u.bedrooms && u.bedrooms.length > 0
            ? u.bedrooms
                .map((sqft) => {
                  const w = Math.sqrt(sqft * 1.16);
                  const l = sqft / w;
                  return `${feetToFtIn(w)}×${feetToFtIn(l)}`;
                })
                .join(' · ')
            : null;

        return `
        <div class="pricing-unit-card prominent">
          <div class="pricing-unit-top">
            <div>
              <div class="pricing-unit-name-lg">${u.label}</div>
              ${showAvail ? `<span class="unit-avail-pill">${u.availabilityNote}</span>` : ''}
            </div>
            <div class="pricing-unit-price">
              <strong class="pricing-unit-cr-lg">${u.priceCr > 0 ? formatCr(u.priceCr) : 'Price on Request'}</strong>
              ${u.pricePerSqft > 0 ? `<span class="table-sub">${isPlot ? `~₹${Math.round(u.pricePerSqft * 9).toLocaleString('en-IN')}/sq yd` : `₹${u.pricePerSqft.toLocaleString('en-IN')}/sq ft`}</span>` : `<span class="table-sub">Direct Mandate</span>`}
            </div>
          </div>
          <div class="unit-area-grid">
            <div class="unit-area-chip"><span>Sq. Yards</span><strong>${sqYards.toLocaleString('en-IN')} Sq. Yd</strong></div>
            <div class="unit-area-chip"><span>${isPlot ? 'Area (Sq ft)' : 'Super Built-up'}</span><strong>${u.areaSqft.toLocaleString('en-IN')} sq ft</strong></div>
            <div class="unit-area-chip"><span>${isPlot ? 'Bigha / Acres' : 'RERA Carpet'}</span><strong>${isPlot ? `${soc.bigha ? `${soc.bigha} Bigha` : `${soc.acres} Ac`} (${soc.acres} Ac)` : `${u.carpetSqft.toLocaleString('en-IN')} sq ft`}</strong></div>
          </div>
          ${!isPlot && !isCommercial && roomDims ? `<div class="unit-room-dims">Bedrooms: ${roomDims}</div>` : ''}
          ${(() => {
            const plan = findMatchingPlanPhoto(soc, u);
            return plan
              ? `<button type="button" class="text-btn unit-plan-btn" data-plan-url="${plan.url}" data-plan-cap="${plan.caption || `${u.label} Plan`}">📐 View ${isPlot ? 'Survey / TP Plan' : isCommercial ? 'Layout Plan' : `${u.bhk} BHK Floor Plan`} →</button>`
              : '';
          })()}
        </div>`;
      })
      .join('');

    const emiUnitOptions = units
      .map((u, idx) => `<option value="${u.priceCr}" ${idx === 0 ? 'selected' : ''}>${u.label} (${formatCr(u.priceCr)})</option>`)
      .join('');

    const maxNearbyKm = isPlot ? 40 : 8;
    const nearbyEntries = [
      ['Metro / Transit', soc.nearest?.transit],
      ['Education', soc.nearest?.school],
      ['Hospital', soc.nearest?.hospital],
      ['Shopping / Hub', soc.nearest?.mall],
      ['Park / Landmark', soc.nearest?.park],
    ]
      .filter(([, item]) => Boolean(item) && item.km <= maxNearbyKm)
      .map(
        ([label, item]) => `
        <div class="nearby-item">
          <div>
            <div>${item.name}</div>
            <div class="nearby-kind">${label}</div>
          </div>
          <div class="nearby-dist">${formatDistance(item.km)}</div>
        </div>`
      )
      .join('');

    const amenityTags = (soc.amenities || [])
      .slice(0, 14)
      .map((am) => `<span class="amenity-chip">${am}</span>`)
      .join('');

    const tabsHtml = [
      hasPhotos ? `<button class="preview-tab ${activeTab === 'photos' ? 'active' : ''}" data-ptab="photos">Photos (${soc.photos.length})</button>` : '',
      hasVideo ? `<button class="preview-tab ${activeTab === 'videos' ? 'active' : ''}" data-ptab="videos">Video</button>` : '',
      !isPlot ? `<button class="preview-tab ${activeTab === 'elevation' ? 'active' : ''}" data-ptab="elevation">Elevation</button>` : '',
      `<button class="preview-tab ${activeTab === 'master' ? 'active' : ''}" data-ptab="master">${isPlot ? 'Parcel Map' : 'Master plan'}</button>`,
      !isPlot ? `<button class="preview-tab ${activeTab === 'floorplan' ? 'active' : ''}" data-ptab="floorplan">Bedrooms</button>` : '',
    ].join('');

    let stageContent = '';
    if (activeTab === 'photos') {
      stageContent = renderPhotosStage(soc, photoIndex, photoCategory);
    } else if (activeTab === 'videos') {
      stageContent = renderVideoStage(soc, videoMode);
    } else {
      stageContent = `<div class="detail-svg-stage">${renderArchitecturalSvg(soc, activeTab)}</div>`;
    }

    const mapsQuery = encodeURIComponent(`${soc.name} ${soc.locality} ${soc.zone}`);
    const cleanPhone = String(advisorWhatsapp || '').replace(/[^\d]/g, '');
    const waText = encodeURIComponent(
      `Hi Longview Capital, I am interested in ${soc.name} (${bhkSet}, ${soc.locality}). Please share site visit availability & unit options.`
    );
    const waHref = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${waText}`
      : `https://wa.me/?text=${waText}`;

    const html = `
      <div class="detail-top-badges">
        <div class="badge-strip">${assocBadge}${verBadge}</div>
        <div class="detail-actions">
          <button class="pill-small ${isCompared ? 'ad-accent-btn' : ''}" id="btnCompareToggle" title="Add to side-by-side comparison">${isCompared ? '✓ Comparing' : '+ Compare'}</button>
          <button class="pill-small detail-save-pill ${isStarred ? 'saved' : ''}" id="btnDetailStar" title="Save to shortlist">${isStarred ? '★ Saved' : '☆ Save'}</button>
          <button class="icon-close" id="btnDetailClose" title="Back to portfolio">×</button>
        </div>
      </div>

      <!-- 1. VISUAL GALLERY / FLOOR PLANS / VIDEO FIRST -->
      <div class="detail-preview-card">
        <div class="detail-preview-tabs">${tabsHtml}</div>
        ${stageContent}
      </div>

      <!-- 2. SCHEME HEADER & BRIEF DESCRIPTION -->
      <h2 class="detail-title-hero">${soc.name}</h2>
      <div class="detail-developer">${soc.developer} · ${soc.locality}, ${soc.zone}</div>

      <section class="overview-lead-box" style="margin-top:10px;">
        <div class="section-label" style="margin-bottom:4px;">BRIEF OVERVIEW</div>
        <p class="overview-lead-text">${overviewText}</p>
      </section>

      <div class="key-kpi-strip">
        <div class="kpi-tile"><span>${isPlot ? 'PARCEL' : 'CONFIGS'}</span><strong>${bhkSet || 'Residences'}</strong></div>
        <div class="kpi-tile"><span>SQ. YARDS</span><strong>${sqYdRange}</strong></div>
        <div class="kpi-tile"><span>${isPlot ? 'ZONE / TP' : 'POSSESSION'}</span><strong>${isPlot ? (soc.tpScheme || 'Dholera SIR') : soc.ready ? `Ready (${soc.possessionYear})` : `Est. ${soc.possessionYear}`}</strong></div>
        <div class="kpi-tile"><span>${isPlot ? 'ACREAGE' : 'SCALE'}</span><strong>${isPlot ? `${soc.bigha || 24} Bigha · ${soc.acres} Ac` : `${soc.towers}T · ${soc.totalUnits} Units`}</strong></div>
      </div>

      <!-- 4. PROMINENT PRICING, AREAS & CONFIGURATIONS -->
      <section class="pricing-highlight-box prominent">
        <div class="pricing-header-row">
          <div>
            <div class="section-label" style="margin-bottom:2px;">${isPlot ? 'AREA &amp; VALUATION' : 'PRICING &amp; EXACT SPECIFICATIONS'}</div>
            <div class="pricing-headline-lg">${priceBanner}</div>
          </div>
          ${prices.length > 0 ? `<button type="button" class="pill-small" id="btnToggleEmiCalc">🧮 EMI Calculator</button>` : ''}
        </div>
        <div class="pricing-cards-stack">${pricingCardsHtml}</div>

        <!-- Expandable Monthly EMI Calculator -->
        <div class="emi-calc-drawer hidden" id="emiCalcDrawer">
          <div class="section-label" style="margin-bottom:8px;">MONTHLY EMI CALCULATOR</div>
          <div class="emi-grid">
            <div>
              <label class="admin-label">Configuration</label>
              <select id="emiUnitSel" class="admin-inp">${emiUnitOptions}</select>
            </div>
            <div>
              <label class="admin-label">Interest Rate (<span id="emiRateVal">8.6</span>% p.a.)</label>
              <input id="emiRateRange" type="range" min="7.0" max="12.0" step="0.1" value="8.6" class="single-slider" />
            </div>
            <div>
              <label class="admin-label">Down Payment (<span id="emiDpVal">20</span>%)</label>
              <input id="emiDpRange" type="range" min="10" max="60" step="5" value="20" class="single-slider" />
            </div>
            <div>
              <label class="admin-label">Tenure (<span id="emiYrsVal">20</span> yrs)</label>
              <input id="emiYrsRange" type="range" min="5" max="30" step="1" value="20" class="single-slider" />
            </div>
          </div>
          <div class="emi-results-row">
            <div><span>Est. Monthly EMI</span><strong id="emiMonthlyOut">—</strong></div>
            <div><span>Loan Amount</span><strong id="emiLoanOut">—</strong></div>
            <div><span>Down Payment</span><strong id="emiDpAmtOut">—</strong></div>
          </div>
        </div>
      </section>

      <!-- 5. CLIENT ACTION BAR (WHATSAPP SITE VISIT & COMPARE) -->
      <div class="client-cta-bar">
        <a class="cta-btn whatsapp-cta" href="${waHref}" target="_blank" rel="noopener" id="btnWhatsappVisit">
          💬 Inquire on WhatsApp / Book Site Visit
        </a>
        <button type="button" class="pill-btn" id="btnOpenCompareNow">⇄ Compare Properties</button>
      </div>

      <!-- 6. EXACT PROJECT SPECS & CONNECTIVITY -->
      <section class="detail-section">
        <div class="section-label">PROJECT SPECIFICATIONS</div>
        <div class="specs-kv-list">
          <div><span>Address</span><strong>${soc.address || soc.locality}</strong></div>
          <div><span>${isPlot ? 'Land Area' : 'Layout Scale'}</span><strong>${isPlot ? `${soc.bigha ? `${soc.bigha} Bigha · ` : ''}${Math.round((units[0]?.areaSqft || 0) / 9).toLocaleString('en-IN')} Sq. Yd · ${soc.acres} Acres` : isCommercial ? `${soc.towers} Towers · ${soc.floors} Floors · ${soc.totalUnits} Spaces · ${soc.acres} Acres` : `${soc.towers} Towers · ${soc.floors} Floors · ${soc.totalUnits} Residences · ${soc.acres} Acres`}</strong></div>
          ${
            soc.reraId
              ? `<div class="rera-kv-row">
                  <span>GujRERA ID</span>
                  <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                    <strong class="rera-id-text">${soc.reraId}</strong>
                    <button class="text-btn" id="btnCopyRera">Copy ID</button>
                  </div>
                </div>`
              : ''
          }
        </div>
      </section>

      <section class="detail-section">
        <div class="section-label">KEY CONNECTIVITY &amp; LANDMARKS</div>
        <div class="nearby-grid">${nearbyEntries}</div>
        <div class="portal-pill-links" style="margin-top:10px;">
          <a class="portal-btn" href="${soc.mapPinUrl || `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}" target="_blank" rel="noopener">${soc.mapPinUrl ? 'Shared Map Pin ↗' : 'Google Maps ↗'}</a>
          <a class="portal-btn" href="https://www.google.com/maps/dir/?api=1&destination=${soc.lat},${soc.lon}" target="_blank" rel="noopener">Directions ↗</a>
          <a class="portal-btn" href="${isPlot ? 'https://anyror.gujarat.gov.in/' : 'https://gujrera.gujarat.gov.in/'}" target="_blank" rel="noopener">${isPlot ? 'AnyROR 7/12 ↗' : 'GujRERA ↗'}</a>
        </div>
      </section>

      ${
        !isPlot && amenityTags
          ? `<section class="detail-section">
              <div class="section-label">HIGHLIGHTED AMENITIES</div>
              <div class="amenity-tags-wrap">${amenityTags}</div>
            </section>`
          : ''
      }
    `;

    return {
      html,
      bind(container) {
        container.querySelector('#btnDetailClose')?.addEventListener('click', () => {
          if (activeExplainerInstance) {
            activeExplainerInstance.destroy();
            activeExplainerInstance = null;
          }
          onClose();
        });
        container.querySelector('#btnDetailStar')?.addEventListener('click', () => onToggleStar(soc.id));
        container.querySelector('#btnCompareToggle')?.addEventListener('click', () => onToggleCompare?.(soc.id));
        container.querySelector('#btnOpenCompareNow')?.addEventListener('click', () => onOpenCompare?.(soc.id));
        container.querySelector('#btnNextPhoto')?.addEventListener('click', onNextPhoto);
        container.querySelector('#btnOpenLightbox')?.addEventListener('click', onOpenLightbox);
        container.querySelector('#btnCopyRera')?.addEventListener('click', () => onCopyRera(soc.reraId));
        container.querySelectorAll('[data-plan-url]').forEach((btn) => {
          btn.addEventListener('click', () =>
            onOpenPlanUrl?.(btn.dataset.planUrl, btn.dataset.planCap)
          );
        });

        container.querySelectorAll('[data-ptab]').forEach((btn) => {
          btn.addEventListener('click', () => onPreviewTabChange(btn.dataset.ptab));
        });
        container.querySelectorAll('[data-pcat]').forEach((btn) => {
          btn.addEventListener('click', () => onPhotoCategoryChange(btn.dataset.pcat));
        });
        container.querySelectorAll('[data-thumb-idx]').forEach((btn) => {
          btn.addEventListener('click', () => onPhotoSelect(Number(btn.dataset.thumbIdx)));
        });
        container.querySelectorAll('[data-vmode]').forEach((btn) => {
          btn.addEventListener('click', () => onVideoModeChange(btn.dataset.vmode));
        });

        // EMI Calculator wiring
        const drawer = container.querySelector('#emiCalcDrawer');
        const btnEmi = container.querySelector('#btnToggleEmiCalc');
        const recalcEmi = () => {
          const priceCr = Number(container.querySelector('#emiUnitSel')?.value) || 1;
          const rateAnnual = Number(container.querySelector('#emiRateRange')?.value) || 8.6;
          const dpPct = Number(container.querySelector('#emiDpRange')?.value) || 20;
          const yrs = Number(container.querySelector('#emiYrsRange')?.value) || 20;

          const rateVal = container.querySelector('#emiRateVal');
          const dpVal = container.querySelector('#emiDpVal');
          const yrsVal = container.querySelector('#emiYrsVal');
          if (rateVal) rateVal.textContent = rateAnnual.toFixed(1);
          if (dpVal) dpVal.textContent = dpPct;
          if (yrsVal) yrsVal.textContent = yrs;

          const priceInr = priceCr * 10000000;
          const dpInr = priceInr * (dpPct / 100);
          const loanPrincipal = priceInr - dpInr;
          const r = rateAnnual / 12 / 100;
          const n = yrs * 12;
          const emi =
            r > 0
              ? (loanPrincipal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1)
              : loanPrincipal / n;

          const mOut = container.querySelector('#emiMonthlyOut');
          const lOut = container.querySelector('#emiLoanOut');
          const dOut = container.querySelector('#emiDpAmtOut');
          if (mOut) mOut.textContent = `${formatInrCompact(emi)}/mo`;
          if (lOut) lOut.textContent = formatInrCompact(loanPrincipal);
          if (dOut) dOut.textContent = formatInrCompact(dpInr);
        };

        btnEmi?.addEventListener('click', () => {
          drawer?.classList.toggle('hidden');
          recalcEmi();
          if (drawer && !drawer.classList.contains('hidden')) {
            drawer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        });
        container.querySelector('#emiUnitSel')?.addEventListener('change', recalcEmi);
        container.querySelector('#emiRateRange')?.addEventListener('input', recalcEmi);
        container.querySelector('#emiDpRange')?.addEventListener('input', recalcEmi);
        container.querySelector('#emiYrsRange')?.addEventListener('input', recalcEmi);

        const mount = container.querySelector('#explainerPlayerMount');
        if (mount && ExplainerVideoPlayer) {
          activeExplainerInstance = new ExplainerVideoPlayer({ container: mount, soc, onToast });
        }
      },
    };
  }

  global.AppDetail = { renderSocietyDetail, hasDedicatedVideo };
})(window);
