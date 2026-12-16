(function (global) {
  const { ALL_AMENITIES, LOCATION_PRESETS, makeRatings, makeUnit } = global.AppSeed;
  const { extractYoutubeId, fileToDataUrl, formatCr } = global.AppUtils;

  function parseBrochureText(text) {
    const out = {};
    if (!text) return out;

    const reraMatch = text.match(/PR\/GJ\/[A-Z0-9/]+/i);
    if (reraMatch) out.reraId = reraMatch[0].toUpperCase();

    const towerMatch = text.match(/(\d+)\s*towers?/i);
    if (towerMatch) out.towers = Number(towerMatch[1]);

    const floorMatch = text.match(/(\d+)\s*(?:floors?|storeys?)/i);
    if (floorMatch) out.floors = Number(floorMatch[1]);

    const unitCountMatch = text.match(/(\d+)\s*(?:units|residences|flats|apartments)/i);
    if (unitCountMatch) out.totalUnits = Number(unitCountMatch[1]);

    const acresMatch = text.match(/(\d+(?:\.\d+)?)\s*acres?/i);
    if (acresMatch) out.acres = Number(acresMatch[1]);

    const yearMatch = text.match(/202[4-9]|203[0-2]/);
    if (yearMatch) out.possessionYear = Number(yearMatch[0]);

    if (/ready\s*to\s*move|oc\s*received/i.test(text)) out.ready = true;
    else if (/under\s*construction/i.test(text)) out.ready = false;

    const bhkMatches = [...text.matchAll(/(\d)\s*BHK/gi)].map((m) => Number(m[1]));
    const uniqueBhks = [...new Set(bhkMatches)].filter((b) => b >= 1 && b <= 6);

    const sqftMatches = [...text.matchAll(/(\d[\d,]{2,4})\s*sq\.?\s*ft/gi)]
      .map((m) => Number(m[1].replace(/,/g, '')))
      .filter((n) => n >= 400 && n <= 12000);

    const priceCrMatches = [...text.matchAll(/₹?\s*(\d+(?:\.\d+)?)\s*Cr/gi)].map((m) =>
      Number(m[1])
    );
    const priceLMatches = [...text.matchAll(/₹?\s*(\d+(?:\.\d+)?)\s*(?:L|Lakhs?)/gi)].map(
      (m) => Number((Number(m[1]) / 100).toFixed(2))
    );
    const allPrices = [...priceCrMatches, ...priceLMatches].filter((p) => p >= 0.2 && p <= 25);

    if (uniqueBhks.length > 0) {
      out.units = uniqueBhks.map((bhk, idx) => {
        const area = sqftMatches[idx] || bhk * 650;
        const carpet = Math.round(area * 0.61);
        const price = allPrices[idx] || Number(((area * 5400) / 10000000).toFixed(2));
        const ppsf = Math.round((price * 10000000) / area);
        return {
          label: `${bhk} BHK`,
          bhk,
          areaSqft: area,
          carpetSqft: carpet,
          priceCr: price,
          pricePerSqft: ppsf,
          saleCount: 4,
          bedroomsStr: '',
        };
      });
    }

    const foundAmenities = ALL_AMENITIES.filter((am) => {
      const key = am.toLowerCase().split(' ')[0];
      return text.toLowerCase().includes(key);
    });
    if (foundAmenities.length > 0) out.amenities = foundAmenities;

    return out;
  }

  class AdminPanelController {
    constructor({
      modalEl,
      getProperties,
      onSaveProperty,
      onUpdatePropertyPhotos,
      onToggleAvailable,
      onDeleteProperty,
      onViewOnMap,
      onResetSeed,
      onImportAll,
      onPickLocation,
      onToast,
    }) {
      this.modalEl = modalEl;
      this.getProperties = getProperties;
      this.onSaveProperty = onSaveProperty;
      this.onUpdatePropertyPhotos = onUpdatePropertyPhotos;
      this.onToggleAvailable = onToggleAvailable;
      this.onDeleteProperty = onDeleteProperty;
      this.onViewOnMap = onViewOnMap;
      this.onResetSeed = onResetSeed;
      this.onImportAll = onImportAll;
      this.onPickLocation = onPickLocation;
      this.onToast = onToast;

      this.activeTab = 'inventory'; // 'inventory' | 'form' | 'ad'
      this.inventoryTypeFilter = 'all';
      this.editingId = null;
      this.photoAdTarget = null;
      this.photoAdChoice1 = 0;
      this.photoAdChoice2 = 1;
      this.shareBaseUrl = localStorage.getItem('longview_share_base_url') || 'https://www.lvcapital.in/properties/';
      this.advisorWhatsapp = localStorage.getItem('longview_advisor_whatsapp') || '+91 79847 21288';
      this.draft = this._emptyDraft();
    }

    openPhotoAd(prop) {
      if (!prop) return;
      this.photoAdTarget = prop;
      this.photoAdChoice1 = 0;
      this.photoAdChoice2 = (prop.photos || []).length > 1 ? 1 : -1;
      this.activeTab = 'ad';
      this.modalEl.classList.remove('hidden');
      this.render();
    }

    _emptyDraft() {
      return {
        id: '',
        name: '',
        developer: '',
        locality: 'PDPU Road, Raysan',
        zone: 'Gandhinagar',
        address: '',
        lat: 23.1592,
        lon: 72.6585,
        type: 'apartment',
        association: 'builder',
        available: true,
        verification: 'verified',
        towers: 2,
        floors: 14,
        totalUnits: 112,
        acres: 2.0,
        ready: false,
        possessionYear: 2027,
        reraId: '',
        officialSite: '',
        officialBrochureUrl: '',
        showUnitAvailability: false,
        customFootprints: null,
        briefOverview: '',
        description: '',
        youtubeInput: '',
        uploadedVideoDataUrl: null,
        uploadedVideoName: null,
        hasExplainerVideo: false,
        photos: [],
        documents: [],
        amenities: ['Clubhouse', 'Gym', '24x7 Security', 'Power Backup', 'Kids play'],
        units: [
          {
            label: '3 BHK',
            bhk: 3,
            areaSqft: 2100,
            carpetSqft: 1280,
            priceCr: 1.15,
            pricePerSqft: 5480,
            saleCount: 4,
            bedroomsStr: '',
            availabilityNote: '',
          },
        ],
        extractorText: '',
      };
    }

    open(tab = 'inventory', editId = null) {
      this.activeTab = tab;
      if (editId) {
        const existing = this.getProperties().find((p) => p.id === editId);
        if (existing) {
          this.editingId = editId;
          this.draft = {
            id: existing.id,
            name: existing.name,
            developer: existing.developer,
            locality: existing.locality,
            zone: existing.zone,
            address: existing.address || '',
            lat: existing.lat,
            lon: existing.lon,
            type: existing.type,
            association: existing.association || 'builder',
            available: existing.available !== false,
            verification: existing.verification || 'verified',
            towers: existing.towers,
            floors: existing.floors,
            totalUnits: existing.totalUnits,
            acres: existing.acres,
            ready: existing.ready,
            possessionYear: existing.possessionYear,
            reraId: existing.reraId || '',
            officialSite: existing.officialSite || '',
            officialBrochureUrl: existing.officialBrochureUrl || '',
            showUnitAvailability: Boolean(existing.showUnitAvailability),
            customFootprints: existing.customFootprints || null,
            briefOverview: existing.briefOverview || '',
            description: existing.description || '',
            youtubeInput: existing.youtubeId || '',
            uploadedVideoDataUrl: existing.uploadedVideoDataUrl || null,
            uploadedVideoName: existing.uploadedVideoName || null,
            hasExplainerVideo: Boolean(existing.hasExplainerVideo),
            photos: [...(existing.photos || [])],
            documents: [...(existing.documents || [])],
            amenities: [...(existing.amenities || [])],
            units: (existing.units || []).map((u) => ({
              label: u.label,
              bhk: u.bhk,
              areaSqft: u.areaSqft,
              carpetSqft: u.carpetSqft,
              priceCr: u.priceCr,
              pricePerSqft: u.pricePerSqft,
              saleCount: u.saleCount,
              bedroomsStr: u.bedrooms ? u.bedrooms.join(', ') : '',
              availabilityNote: u.availabilityNote || '',
            })),
            extractorText: '',
          };
        }
      } else if (tab === 'form' && !this.editingId) {
        this.draft = this._emptyDraft();
      }

      this.modalEl.classList.remove('hidden');
      this.render();
    }

    close() {
      this.modalEl.classList.add('hidden');
    }

    receivePickedCoords({ lat, lon }) {
      this.draft.lat = lat;
      this.draft.lon = lon;
      this.modalEl.classList.remove('hidden');
      this.activeTab = 'form';
      this.render();
      this.onToast(`Pinned coordinates: ${lat}, ${lon}`);
    }

    render() {
      const props = this.getProperties();
      const activeCount = props.filter((p) => p.available !== false).length;

      const headerHtml = `
        <div class="admin-header">
          <div>
            <div class="section-label" style="margin-bottom:4px;">PORTFOLIO OVERVIEW</div>
            <h2 style="margin:0;font-size:20px;font-weight:700;letter-spacing:-0.01em;">Manage Listings <span class="admin-live-count">${activeCount} Live · ${props.length} Total</span></h2>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <button class="cta-btn admin-add-primary" id="btnAdminQuickNew">+ Add Property</button>
            <button class="icon-close" id="btnCloseAdmin">×</button>
          </div>
        </div>
        <div class="admin-tabs">
          <button class="seg-btn ${this.activeTab === 'inventory' ? 'active' : ''}" id="tabAdminInv">Inventory (${props.length})</button>
          <button class="seg-btn ${this.activeTab === 'form' ? 'active' : ''}" id="tabAdminForm">${this.editingId ? 'Edit Property' : 'Add Property Form'}</button>
          ${
            this.photoAdTarget
              ? `<button class="seg-btn ${this.activeTab === 'ad' ? 'active' : ''}" id="tabAdminAd">🖼 Photo Ad (${this.photoAdTarget.name})</button>`
              : ''
          }
        </div>
      `;

      const bodyHtml =
        this.activeTab === 'inventory'
          ? this._renderInventoryTab(props)
          : this.activeTab === 'ad'
            ? this._renderAdTab()
            : this._renderFormTab();

      this.modalEl.querySelector('.admin-card').innerHTML = `${headerHtml}<div class="admin-body">${bodyHtml}</div>`;
      this._bindRendered();
    }

    _renderInventoryTab(props) {
      const typeLabelMap = {
        apartment: 'Flat',
        villa: 'Bungalow',
        tenement: 'Bungalow',
        plot: 'Land',
        commercial: 'Commercial',
      };
      const filteredProps =
        this.inventoryTypeFilter === 'all'
          ? props
          : props.filter(
              (p) =>
                p.type === this.inventoryTypeFilter ||
                (this.inventoryTypeFilter === 'villa' && p.type === 'tenement')
            );
      const rows =
        filteredProps.length === 0
          ? `<div class="helper-text" style="padding:24px;text-align:center;">No properties match this category yet. Click <strong>+ Add Property</strong> to add a Flat, Bungalow, Land, or Commercial listing.</div>`
          : filteredProps
              .map((p) => {
                const avail = p.available !== false;
                const typeBadge = typeLabelMap[p.type] || 'Flat';
                const thumbUrl = p.photos?.[0]?.url;
                const priceRange =
                  p.units?.length > 0
                    ? (() => {
                        const lo = Math.min(...p.units.map((u) => u.priceCr));
                        const hi = Math.max(...p.units.map((u) => u.priceCr));
                        return lo === hi ? formatCr(lo) : `${formatCr(lo)} – ${formatCr(hi)}`;
                      })()
                    : '—';
                const assoc =
                  p.association === 'resale'
                    ? 'Resale'
                    : p.association === 'exclusive'
                      ? 'Exclusive'
                      : 'Builder';
                const hasVid = Boolean(p.youtubeId || p.uploadedVideoDataUrl);
                return `
                  <div class="admin-inv-row ${avail ? '' : 'is-hidden'}">
                    <div class="admin-inv-left">
                      ${
                        thumbUrl
                          ? `<img src="${thumbUrl}" alt="${p.name}" class="admin-inv-thumb" />`
                          : `<div class="admin-inv-thumb placeholder">LC</div>`
                      }
                      <div class="admin-inv-info">
                        <div class="admin-inv-title">
                          <strong>${p.name}</strong>
                          <span class="status-badge ${avail ? 'verified' : 'probably'}">${avail ? 'Live on Map' : 'Hidden'}</span>
                          <span class="status-badge match">${typeBadge} · ${assoc}</span>
                        </div>
                        <div class="table-sub">
                          ${p.developer} · ${p.locality}
                        </div>
                        <div class="admin-inv-meta">
                          <strong>${priceRange}</strong> · ${(p.photos || []).length} photos · ${(p.documents || []).length} docs${hasVid ? ' · Video' : ''}
                        </div>
                      </div>
                    </div>
                    <div class="admin-inv-actions-stack">
                      <div class="admin-inv-actions">
                        <button class="pill-small admin-btn-primary" data-inv-edit="${p.id}">✏ Edit</button>
                        <button class="pill-small ad-accent-btn" data-inv-ad="${p.id}">🖼 Photo Ad</button>
                        <button class="pill-small" data-inv-brochure-png="${p.id}">⬇ Ad PNG</button>
                        <button class="pill-small" data-inv-brochure="${p.id}">📄 Brochure</button>
                      </div>
                      <div class="admin-inv-actions secondary">
                        ${avail ? `<button class="pill-small ghost-btn" data-inv-view="${p.id}">View on Map ↗</button>` : ''}
                        <button class="pill-small ghost-btn" data-inv-toggle="${p.id}">${avail ? 'Hide / Mark Sold' : 'Restore to Map'}</button>
                        <button class="pill-small danger-btn" data-inv-del="${p.id}">Remove</button>
                      </div>
                    </div>
                  </div>`;
              })
              .join('');

      const filterPills = [
        ['all', 'All'],
        ['apartment', 'Flat'],
        ['villa', 'Bungalow'],
        ['plot', 'Land'],
        ['commercial', 'Commercial'],
      ]
        .map(
          ([val, lbl]) =>
            `<button type="button" class="pill-small ${this.inventoryTypeFilter === val ? 'ad-accent-btn' : ''}" data-inv-tfilter="${val}">${lbl}</button>`
        )
        .join('');

      return `
        <div class="admin-toolbar-row">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <span class="section-label" style="margin:0 4px 0 0;">TYPE:</span>
            ${filterPills}
          </div>
          <span class="table-sub">Showing ${filteredProps.length} of ${props.length} listings</span>
        </div>

        <div class="admin-inv-list">${rows}</div>

        <div class="admin-box admin-settings-card">
          <div class="admin-settings-row">
            <div>
              <div class="section-label" style="margin-bottom:2px;">ADVISOR WHATSAPP NUMBER</div>
              <div class="table-sub">Used on client inquiry buttons and 1-page Photo Ads.</div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <input id="inpAdvisorWa" class="admin-inp" style="width:210px;" value="${this.advisorWhatsapp}" placeholder="e.g. +91 98250 12345" />
              <button type="button" class="pill-small ad-accent-btn" id="btnSaveAdvisorWa">Save</button>
            </div>
          </div>
          <div class="admin-footer-bar" style="margin-top:12px;padding-top:12px;">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="pill-small" id="btnAdminNew">+ Add New Property</button>
              <button class="pill-small" id="btnExportJson">Export Backup JSON</button>
              <label class="pill-small" style="cursor:pointer;">
                Import JSON
                <input type="file" id="inpImportJson" accept=".json" style="display:none;" />
              </label>
            </div>
            <button class="text-btn danger" id="btnResetSeed">Reset to Default Schemes</button>
          </div>
        </div>
      `;
    }

    _renderFormTab() {
      const d = this.draft;
      const presetOptions = LOCATION_PRESETS.map(
        (p, idx) => `<option value="${idx}">${p.label}</option>`
      ).join('');

      const unitRows = d.units
        .map(
          (u, idx) => `
          <div class="admin-unit-row" data-unit-idx="${idx}">
            <input type="text" class="admin-inp" data-ufield="label" value="${u.label}" placeholder="Label (e.g. 3 BHK)" />
            <input type="number" class="admin-inp small" data-ufield="bhk" value="${u.bhk}" min="1" max="7" placeholder="BHK" />
            <input type="number" class="admin-inp" data-ufield="areaSqft" value="${u.areaSqft}" placeholder="SBA sq ft" />
            <input type="number" class="admin-inp" data-ufield="carpetSqft" value="${u.carpetSqft}" placeholder="Carpet sq ft" />
            <input type="number" step="0.01" class="admin-inp" data-ufield="priceCr" value="${u.priceCr}" placeholder="Price Cr" />
            <input type="number" class="admin-inp" data-ufield="pricePerSqft" value="${u.pricePerSqft}" placeholder="₹/sq ft" />
            <input type="number" class="admin-inp small" data-ufield="saleCount" value="${u.saleCount}" min="1" placeholder="Qty" />
            <button type="button" class="icon-close" data-del-unit="${idx}" title="Remove unit">×</button>
            ${
              d.showUnitAvailability
                ? `<input type="text" class="admin-inp unit-avail-inp" data-ufield="availabilityNote" value="${u.availabilityNote || ''}" placeholder="Availability note for ${u.label} (e.g. 2 Left in Block G)" />`
                : ''
            }
          </div>`
        )
        .join('');

      const photosHtml = (d.photos || [])
        .map(
          (ph, idx) => `
          <div class="admin-thumb-chip">
            <img src="${ph.url}" alt="" />
            <span>${ph.caption || `Photo ${idx + 1}`}</span>
            <button type="button" data-del-photo="${idx}">×</button>
          </div>`
        )
        .join('');

      const docsHtml = (d.documents || [])
        .map(
          (doc, idx) => `
          <div class="admin-doc-chip">
            <span>📄 ${doc.name} (${doc.sizeLabel})</span>
            <button type="button" data-del-doc="${idx}">×</button>
          </div>`
        )
        .join('');

      const amenityChecks = ALL_AMENITIES.map((am) => {
        const chk = d.amenities.includes(am) ? 'checked' : '';
        return `<label class="admin-am-chk"><input type="checkbox" data-admin-am="${am}" ${chk} /><span>${am}</span></label>`;
      }).join('');

      return `
        <div class="admin-form-grid">
          <div class="admin-box highlight-box">
            <div class="section-label">1. UPLOAD BROCHURE / DOCUMENTS &amp; AUTO-EXTRACT SPECS</div>
            <p class="helper-text">
              Attach PDF brochures, RERA files, or floor plans (clients can download them on the scheme card). Uploading a <code>.txt</code>/<code>.json</code> file or pasting brochure text below can auto-fill fields.
            </p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">
              <label class="pill-small" style="cursor:pointer;">
                + Attach Documents (PDF / Image / TXT)
                <input type="file" id="inpDocFiles" multiple accept=".pdf,.txt,.md,.json,.png,.jpg,.jpeg,.webp" style="display:none;" />
              </label>
              <button type="button" class="pill-small" id="btnExtractSpecs">Auto-Extract from Pasted Text</button>
            </div>
            <div class="admin-chip-wrap">${docsHtml}</div>
            <textarea id="inpExtractorText" class="admin-textarea" rows="2" placeholder="Optional: paste RERA details, brochure text, prices, or sq ft specs here and click Auto-Extract...">${d.extractorText || ''}</textarea>
          </div>

          <div class="admin-two-col">
            <div>
              <label class="admin-label">Scheme / Property Name *</label>
              <input id="fName" class="admin-inp" value="${d.name}" placeholder="e.g. Saral Courtyard" />
            </div>
            <div>
              <label class="admin-label">Developer / Builder</label>
              <input id="fDev" class="admin-inp" value="${d.developer}" placeholder="e.g. Whiteswan Buildcon" />
            </div>
            <div>
              <label class="admin-label">Association / Listing Type</label>
              <select id="fAssoc" class="admin-inp">
                <option value="builder" ${d.association === 'builder' ? 'selected' : ''}>Builder Association</option>
                <option value="resale" ${d.association === 'resale' ? 'selected' : ''}>Resale Availability</option>
                <option value="exclusive" ${d.association === 'exclusive' ? 'selected' : ''}>Exclusive Mandate</option>
              </select>
            </div>
            <div>
              <label class="admin-label">Property Type</label>
              <select id="fType" class="admin-inp">
                <option value="apartment" ${d.type === 'apartment' ? 'selected' : ''}>Flat</option>
                <option value="villa" ${d.type === 'villa' || d.type === 'tenement' ? 'selected' : ''}>Bungalow</option>
                <option value="plot" ${d.type === 'plot' ? 'selected' : ''}>Land</option>
                <option value="commercial" ${d.type === 'commercial' ? 'selected' : ''}>Commercial</option>
              </select>
            </div>
            <div>
              <label class="admin-label">Locality / Road *</label>
              <input id="fLocality" class="admin-inp" value="${d.locality}" placeholder="e.g. PDPU Road, Raysan" />
            </div>
            <div>
              <label class="admin-label">City / Zone</label>
              <input id="fZone" class="admin-inp" value="${d.zone}" placeholder="e.g. Gandhinagar" />
            </div>
          </div>

          <div>
            <label class="admin-label">Full Address / Landmark</label>
            <input id="fAddress" class="admin-inp" value="${d.address}" placeholder="Plot / FP No., Street, Landmark" />
          </div>

          <div class="admin-box">
            <div class="section-header-row">
              <span class="section-label">2. MAP LOCATION (LAT / LON)</span>
              <button type="button" class="text-btn" id="btnPickOnMap">📍 Pick Point Directly on Map</button>
            </div>
            <div class="admin-three-col">
              <div>
                <label class="admin-label">Quick Area Preset</label>
                <select id="fLocPreset" class="admin-inp">
                  <option value="">Choose area preset...</option>
                  ${presetOptions}
                </select>
              </div>
              <div>
                <label class="admin-label">Latitude</label>
                <input id="fLat" type="number" step="0.000001" class="admin-inp" value="${d.lat}" />
              </div>
              <div>
                <label class="admin-label">Longitude</label>
                <input id="fLon" type="number" step="0.000001" class="admin-inp" value="${d.lon}" />
              </div>
            </div>
          </div>

          <div class="admin-four-col">
            <div>
              <label class="admin-label">Towers</label>
              <input id="fTowers" type="number" min="1" class="admin-inp" value="${d.towers}" />
            </div>
            <div>
              <label class="admin-label">Floors</label>
              <input id="fFloors" type="number" min="1" class="admin-inp" value="${d.floors}" />
            </div>
            <div>
              <label class="admin-label">Total Units</label>
              <input id="fTotalUnits" type="number" min="1" class="admin-inp" value="${d.totalUnits}" />
            </div>
            <div>
              <label class="admin-label">Land (Acres)</label>
              <input id="fAcres" type="number" step="0.01" class="admin-inp" value="${d.acres}" />
            </div>
          </div>

          <div class="admin-three-col">
            <div>
              <label class="admin-label">Possession Status</label>
              <select id="fReady" class="admin-inp">
                <option value="true" ${d.ready ? 'selected' : ''}>Ready to Move</option>
                <option value="false" ${!d.ready ? 'selected' : ''}>Under Construction</option>
              </select>
            </div>
            <div>
              <label class="admin-label">Possession Year</label>
              <input id="fYear" type="number" min="2000" max="2035" class="admin-inp" value="${d.possessionYear}" />
            </div>
            <div>
              <label class="admin-label">GujRERA Registration ID</label>
              <input id="fRera" class="admin-inp" value="${d.reraId}" placeholder="PR/GJ/..." />
            </div>
          </div>

          <div class="admin-box">
            <div class="section-header-row">
              <span class="section-label">3. UNIT CONFIGURATIONS (SBA, CARPET, PRICE CR, ₹/SQ FT, QTY)</span>
              <button type="button" class="text-btn" id="btnAddUnitRow">+ Add BHK row</button>
            </div>
            <label class="checkbox-row" style="margin-bottom:8px;">
              <input type="checkbox" id="fShowUnitAvail" ${d.showUnitAvailability ? 'checked' : ''} />
              <span>Enable custom availability tags per unit on client cards for this scheme (leave unchecked for normal display)</span>
            </label>
            <div class="admin-unit-headers">
              <span>Label</span><span>BHK</span><span>SBA</span><span>Carpet</span><span>Price Cr</span><span>₹/sq ft</span><span>Qty</span><span></span>
            </div>
            <div id="adminUnitsWrap">${unitRows}</div>
          </div>

          <div class="admin-box">
            <div class="section-label">4. PHOTOS &amp; DEDICATED VIDEO (OPTIONAL)</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
              <label class="pill-small" style="cursor:pointer;">
                + Upload Photos
                <input type="file" id="inpPhotoFiles" multiple accept="image/*" style="display:none;" />
              </label>
              <input id="fPhotoUrl" class="admin-inp" style="flex:1;min-width:180px;" placeholder="Or paste image URL & click Add" />
              <button type="button" class="pill-small" id="btnAddPhotoUrl">Add URL</button>
            </div>
            <div class="admin-chip-wrap" style="margin-bottom:10px;">${photosHtml}</div>

            <div class="admin-two-col">
              <div>
                <label class="admin-label">Dedicated YouTube URL / Video ID (Optional)</label>
                <input id="fYoutube" class="admin-inp" value="${d.youtubeInput}" placeholder="e.g. https://youtu.be/..." />
              </div>
              <div>
                <label class="admin-label">Or Upload MP4/WebM Video File</label>
                <div style="display:flex;gap:6px;align-items:center;">
                  <label class="pill-small" style="cursor:pointer;">
                    Upload Video
                    <input type="file" id="inpVideoFile" accept="video/mp4,video/webm,video/*" style="display:none;" />
                  </label>
                  <span class="table-sub">${d.uploadedVideoName || 'None attached'}</span>
                  ${d.uploadedVideoDataUrl ? `<button type="button" class="text-btn danger" id="btnClearVideo">Clear</button>` : ''}
                </div>
              </div>
            </div>
            <p class="helper-text" style="margin-top:6px;">
              If no dedicated video is attached or enabled below, the <strong>Video</strong> tab stays hidden on the client card.
            </p>
            <label class="checkbox-row" style="margin-top:6px;">
              <input type="checkbox" id="fHasExplainer" ${d.hasExplainerVideo ? 'checked' : ''} />
              <span>Generate animated Explanatory Walkthrough Video from project specs &amp; photos</span>
            </label>
          </div>

          <div>
            <label class="admin-label">Project Description &amp; Highlights</label>
            <textarea id="fDesc" class="admin-textarea" rows="3" placeholder="Key highlights, ceiling height, parking, builder specs...">${d.description}</textarea>
          </div>

          <div class="admin-two-col">
            <div>
              <label class="admin-label">Official Website (Optional)</label>
              <input id="fSite" class="admin-inp" value="${d.officialSite}" placeholder="https://..." />
            </div>
            <div>
              <label class="admin-label">Original Builder Brochure URL (Optional)</label>
              <input id="fOfficialBrochureUrl" class="admin-inp" value="${d.officialBrochureUrl || ''}" placeholder="https://.../brochure.pdf or documents page" />
            </div>
          </div>

          <div class="admin-box">
            <div class="section-label">5. AMENITIES</div>
            <div class="admin-am-grid">${amenityChecks}</div>
          </div>

          <div class="admin-footer-bar">
            <label class="checkbox-row">
              <input type="checkbox" id="fAvailable" ${d.available ? 'checked' : ''} />
              <span>Available (Show on Map immediately)</span>
            </label>
            <div style="display:flex;gap:10px;">
              <button type="button" class="pill-btn" id="btnCancelForm">Cancel</button>
              <button type="button" class="cta-btn" id="btnSaveForm">${this.editingId ? 'Save Changes' : 'Add Property to Map'}</button>
            </div>
          </div>
        </div>
      `;
    }

    _syncDraftFromInputs() {
      const g = (id) => this.modalEl.querySelector(`#${id}`);
      if (!g('fName')) return;

      this.draft.name = g('fName').value.trim();
      this.draft.developer = g('fDev').value.trim();
      this.draft.association = g('fAssoc').value;
      this.draft.type = g('fType').value;
      this.draft.locality = g('fLocality').value.trim();
      this.draft.zone = g('fZone').value.trim();
      this.draft.address = g('fAddress').value.trim();
      this.draft.lat = Number(g('fLat').value) || 23.1592;
      this.draft.lon = Number(g('fLon').value) || 72.6585;
      this.draft.towers = Math.max(1, Number(g('fTowers').value) || 1);
      this.draft.floors = Math.max(1, Number(g('fFloors').value) || 1);
      this.draft.totalUnits = Math.max(1, Number(g('fTotalUnits').value) || 1);
      this.draft.acres = Number(g('fAcres').value) || 1;
      this.draft.ready = g('fReady').value === 'true';
      this.draft.possessionYear = Number(g('fYear').value) || 2027;
      this.draft.reraId = g('fRera').value.trim();
      this.draft.youtubeInput = g('fYoutube').value.trim();
      this.draft.hasExplainerVideo = Boolean(g('fHasExplainer')?.checked);
      this.draft.description = g('fDesc').value.trim();
      this.draft.officialSite = g('fSite').value.trim();
      this.draft.officialBrochureUrl = g('fOfficialBrochureUrl')?.value.trim() || '';
      this.draft.showUnitAvailability = Boolean(g('fShowUnitAvail')?.checked);
      this.draft.available = g('fAvailable').checked;
      this.draft.extractorText = g('inpExtractorText')?.value || '';

      this.modalEl.querySelectorAll('[data-unit-idx]').forEach((row) => {
        const idx = Number(row.dataset.unitIdx);
        const u = this.draft.units[idx];
        if (!u) return;
        u.label = row.querySelector('[data-ufield="label"]').value;
        u.bhk = Number(row.querySelector('[data-ufield="bhk"]').value) || 3;
        u.areaSqft = Number(row.querySelector('[data-ufield="areaSqft"]').value) || 1500;
        u.carpetSqft = Number(row.querySelector('[data-ufield="carpetSqft"]').value) || 950;
        u.priceCr = Number(row.querySelector('[data-ufield="priceCr"]').value) || 1.0;
        u.pricePerSqft = Number(row.querySelector('[data-ufield="pricePerSqft"]').value) || 5000;
        u.saleCount = Number(row.querySelector('[data-ufield="saleCount"]').value) || 1;
        const availInp = row.querySelector('[data-ufield="availabilityNote"]');
        if (availInp) u.availabilityNote = availInp.value.trim();
      });

      const ams = [];
      this.modalEl.querySelectorAll('[data-admin-am]').forEach((chk) => {
        if (chk.checked) ams.push(chk.dataset.adminAm);
      });
      this.draft.amenities = ams;
    }

    _bindRendered() {
      const q = (id) => this.modalEl.querySelector(`#${id}`);
      q('btnCloseAdmin')?.addEventListener('click', () => this.close());
      q('btnAdminQuickNew')?.addEventListener('click', () => {
        this.editingId = null;
        this.draft = this._emptyDraft();
        this.activeTab = 'form';
        this.render();
      });
      q('tabAdminInv')?.addEventListener('click', () => {
        this.activeTab = 'inventory';
        this.render();
      });
      q('tabAdminForm')?.addEventListener('click', () => {
        this.activeTab = 'form';
        this.editingId = null;
        this.draft = this._emptyDraft();
        this.render();
      });
      q('tabAdminAd')?.addEventListener('click', () => {
        if (!this.photoAdTarget) return;
        this.activeTab = 'ad';
        this.render();
      });

      if (this.activeTab === 'ad') {
        this._bindAdTab();
        return;
      }

      if (this.activeTab === 'inventory') {
        q('btnAdminNew')?.addEventListener('click', () => {
          this.editingId = null;
          this.draft = this._emptyDraft();
          this.activeTab = 'form';
          this.render();
        });

        this.modalEl.querySelectorAll('[data-inv-tfilter]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.inventoryTypeFilter = btn.dataset.invTfilter;
            this.render();
          });
        });

        this.modalEl.querySelectorAll('[data-inv-ad]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const prop = this.getProperties().find((p) => p.id === btn.dataset.invAd);
            if (prop) this.openPhotoAd(prop);
          });
        });

        q('btnSaveAdvisorWa')?.addEventListener('click', () => {
          const val = q('inpAdvisorWa')?.value.trim() || '';
          if (val) {
            this.advisorWhatsapp = val;
            localStorage.setItem('longview_advisor_whatsapp', val);
            this.onToast(`Saved Longview Capital WhatsApp: ${val}`);
          } else {
            this.advisorWhatsapp = '+91 79847 21288';
            localStorage.removeItem('longview_advisor_whatsapp');
            this.onToast('Reset to default Longview Capital WhatsApp (+91 79847 21288).');
            this.render();
          }
        });

        this.modalEl.querySelectorAll('[data-inv-brochure-png]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const prop = this.getProperties().find((p) => p.id === btn.dataset.invBrochurePng);
            if (!prop || !global.AppBrochure?.downloadPhotoAdPng) return;
            this.onToast(`Preparing ${prop.name} Photo Ad PNG...`);
            try {
              const file = await global.AppBrochure.downloadPhotoAdPng(prop, {
                shareBaseUrl: this.shareBaseUrl,
                advisorWhatsapp: this.advisorWhatsapp,
              });
              this.onToast(`Downloaded ${file}`);
            } catch {
              this.onToast('Could not generate Photo Ad PNG.');
            }
          });
        });

        this.modalEl.querySelectorAll('[data-inv-brochure]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const prop = this.getProperties().find((p) => p.id === btn.dataset.invBrochure);
            if (!prop || !global.AppBrochure?.openOrDownloadBuilderBrochure) return;
            this.onToast(`Opening ${prop.name} detailed builder brochure...`);
            try {
              const res = await global.AppBrochure.openOrDownloadBuilderBrochure(prop, {
                shareBaseUrl: this.shareBaseUrl,
              });
              if (res.source === 'uploaded-pdf') {
                this.onToast(`Downloaded builder PDF: ${res.filename}`);
              } else if (res.source === 'builder-url') {
                this.onToast(`Opened official builder brochure / plans page.`);
              } else {
                this.onToast(`Downloaded ${res.filename}`);
              }
            } catch {
              this.onToast('Could not access builder brochure.');
            }
          });
        });

        this.modalEl.querySelectorAll('[data-inv-toggle]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            await this.onToggleAvailable(btn.dataset.invToggle);
            this.render();
          });
        });
        this.modalEl.querySelectorAll('[data-inv-view]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.close();
            this.onViewOnMap(btn.dataset.invView);
          });
        });
        this.modalEl.querySelectorAll('[data-inv-edit]').forEach((btn) => {
          btn.addEventListener('click', () => this.open('form', btn.dataset.invEdit));
        });
        this.modalEl.querySelectorAll('[data-inv-del]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            await this.onDeleteProperty(btn.dataset.invDel);
            this.render();
          });
        });

        q('btnResetSeed')?.addEventListener('click', async () => {
          await this.onResetSeed();
          this.render();
        });

        q('btnExportJson')?.addEventListener('click', () => {
          const json = JSON.stringify(this.getProperties(), null, 2);
          const blob = new Blob([json], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'realtor-portfolio-backup.json';
          a.click();
          URL.revokeObjectURL(url);
          this.onToast('Exported portfolio JSON backup.');
        });

        q('inpImportJson')?.addEventListener('change', async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          try {
            const text = await file.text();
            const parsed = JSON.parse(text);
            if (Array.isArray(parsed)) {
              await this.onImportAll(parsed);
              this.render();
            }
          } catch {
            this.onToast('Invalid JSON backup file.');
          }
        });
        return;
      }

      // Form tab bindings
      q('fLocPreset')?.addEventListener('change', (e) => {
        const idx = e.target.value;
        if (idx === '') return;
        const preset = LOCATION_PRESETS[Number(idx)];
        this._syncDraftFromInputs();
        this.draft.lat = preset.lat;
        this.draft.lon = preset.lon;
        this.draft.locality = preset.locality;
        this.draft.zone = preset.zone;
        this.render();
      });

      q('btnPickOnMap')?.addEventListener('click', () => {
        this._syncDraftFromInputs();
        this.close();
        this.onPickLocation((coords) => this.receivePickedCoords(coords));
      });

      q('fShowUnitAvail')?.addEventListener('change', () => {
        this._syncDraftFromInputs();
        this.render();
      });

      q('btnAddUnitRow')?.addEventListener('click', () => {
        this._syncDraftFromInputs();
        this.draft.units.push({
          label: '4 BHK',
          bhk: 4,
          areaSqft: 3200,
          carpetSqft: 1950,
          priceCr: 1.85,
          pricePerSqft: 5780,
          saleCount: 2,
          bedroomsStr: '',
          availabilityNote: '',
        });
        this.render();
      });

      this.modalEl.querySelectorAll('[data-del-unit]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this._syncDraftFromInputs();
          if (this.draft.units.length > 1) {
            this.draft.units.splice(Number(btn.dataset.delUnit), 1);
            this.render();
          }
        });
      });

      q('inpDocFiles')?.addEventListener('change', async (e) => {
        this._syncDraftFromInputs();
        const files = Array.from(e.target.files || []);
        for (const f of files) {
          const dataUrl = await fileToDataUrl(f);
          const kb = Math.max(1, Math.round(f.size / 1024));
          this.draft.documents.push({
            name: f.name,
            sizeLabel: kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`,
            dataUrl,
          });
          if (!this.draft.name) {
            const cleaned = f.name
              .replace(/\.[^.]+$/, '')
              .replace(/[-_]+/g, ' ')
              .replace(/\b(e?brochure|pdf|final|v\d+)\b/gi, '')
              .replace(/\s+/g, ' ')
              .trim();
            if (cleaned) this.draft.name = cleaned;
          }
          if (f.name.match(/\.(txt|md|json)$/i)) {
            const txt = await f.text();
            this.draft.extractorText = `${this.draft.extractorText}\n${txt}`.trim();
          } else if (/\.pdf$/i.test(f.name)) {
            try {
              const buf = await f.arrayBuffer();
              const rawAscii = new TextDecoder('latin1').decode(new Uint8Array(buf.slice(0, 350000)));
              const readable = (rawAscii.match(/[A-Za-z0-9.,₹:/\- ]{5,}/g) || []).join(' ');
              const parsed = parseBrochureText(readable);
              Object.assign(this.draft, parsed);
            } catch {
              // Binary compressed PDF without plain ASCII metadata
            }
          }
        }
        this.render();
        this.onToast('Brochure attached! Save property to generate its 1-Page Longview Capital Photo Ad.');
      });

      q('btnExtractSpecs')?.addEventListener('click', () => {
        this._syncDraftFromInputs();
        const extracted = parseBrochureText(this.draft.extractorText);
        Object.assign(this.draft, extracted);
        this.render();
        this.onToast('Extracted matching specs from text/documents.');
      });

      this.modalEl.querySelectorAll('[data-del-doc]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this._syncDraftFromInputs();
          this.draft.documents.splice(Number(btn.dataset.delDoc), 1);
          this.render();
        });
      });

      q('inpPhotoFiles')?.addEventListener('change', async (e) => {
        this._syncDraftFromInputs();
        for (const f of Array.from(e.target.files || [])) {
          const url = await fileToDataUrl(f);
          this.draft.photos.push({ url, caption: f.name.replace(/\.[^.]+$/, '') });
        }
        this.render();
      });

      q('btnAddPhotoUrl')?.addEventListener('click', () => {
        this._syncDraftFromInputs();
        const url = q('fPhotoUrl').value.trim();
        if (url) {
          this.draft.photos.push({ url, caption: this.draft.name || 'Project Photo' });
          this.render();
        }
      });

      this.modalEl.querySelectorAll('[data-del-photo]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this._syncDraftFromInputs();
          this.draft.photos.splice(Number(btn.dataset.delPhoto), 1);
          this.render();
        });
      });

      q('inpVideoFile')?.addEventListener('change', async (e) => {
        this._syncDraftFromInputs();
        const file = e.target.files?.[0];
        if (!file) return;
        this.draft.uploadedVideoDataUrl = await fileToDataUrl(file);
        this.draft.uploadedVideoName = file.name;
        this.render();
      });

      q('btnClearVideo')?.addEventListener('click', () => {
        this._syncDraftFromInputs();
        this.draft.uploadedVideoDataUrl = null;
        this.draft.uploadedVideoName = null;
        this.render();
      });

      q('btnCancelForm')?.addEventListener('click', () => {
        this.editingId = null;
        this.activeTab = 'inventory';
        this.render();
      });

      q('btnSaveForm')?.addEventListener('click', async () => {
        this._syncDraftFromInputs();
        if (!this.draft.name) {
          this.onToast('Please enter a Scheme / Property Name.');
          return;
        }

        const slug =
          this.editingId ||
          `${this.draft.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '')}-${Date.now().toString(36).slice(-4)}`;

        const ytId = extractYoutubeId(this.draft.youtubeInput);
        if (this.draft.youtubeInput && !ytId) {
          this.onToast('Could not recognize YouTube video ID. Use a full youtube.com/watch?v=... or youtu.be/... link.');
          return;
        }

        const propertyObj = {
          id: slug,
          name: this.draft.name,
          developer: this.draft.developer || 'Associate Partner',
          locality: this.draft.locality || 'Gandhinagar',
          zone: this.draft.zone || 'Gandhinagar',
          address: this.draft.address,
          lat: this.draft.lat,
          lon: this.draft.lon,
          type: this.draft.type,
          association: this.draft.association,
          available: this.draft.available,
          showUnitAvailability: Boolean(this.draft.showUnitAvailability),
          customFootprints: this.draft.customFootprints || null,
          verification: this.draft.reraId ? 'verified' : 'unchecked',
          towers: this.draft.towers,
          floors: this.draft.floors,
          totalUnits: this.draft.totalUnits,
          acres: this.draft.acres,
          ready: this.draft.ready,
          possessionYear: this.draft.possessionYear,
          reraId: this.draft.reraId,
          rating: 4.6,
          ratingCount: 12,
          reviewCount: 4,
          localityYield: '2.6%',
          amenities: this.draft.amenities,
          units: this.draft.units.map((u) => {
            const parsedBeds = u.bedroomsStr
              ? u.bedroomsStr
                  .split(',')
                  .map((n) => Number(n.trim()))
                  .filter((n) => n > 0)
              : null;
            return makeUnit(
              u.label,
              u.bhk,
              u.areaSqft,
              u.carpetSqft,
              u.priceCr,
              u.pricePerSqft,
              u.saleCount,
              0,
              parsedBeds && parsedBeds.length ? parsedBeds : null,
              this.draft.reraId ? 'GujRERA / Realtor' : 'Realtor Spec',
              u.availabilityNote || ''
            );
          }),
          photos: this.draft.photos,
          youtubeId: ytId,
          uploadedVideoDataUrl: this.draft.uploadedVideoDataUrl,
          uploadedVideoName: this.draft.uploadedVideoName,
          hasExplainerVideo: this.draft.hasExplainerVideo,
          documents: this.draft.documents,
          residentScores: makeRatings(4.6, 0.1, 0.2),
          reviews: [],
          officialSite: this.draft.officialSite,
          officialBrochureUrl: this.draft.officialBrochureUrl || '',
          briefOverview: this.draft.briefOverview || '',
          description:
            this.draft.description ||
            `${this.draft.name} in ${this.draft.locality}, ${this.draft.zone}.`,
        };

        await this.onSaveProperty(propertyObj, Boolean(this.editingId));
        this.editingId = null;
      });
    }

    _renderAdTab() {
      const p = this.photoAdTarget;
      if (!p) return `<div class="helper-text">Select any property to generate a Longview Capital 1-page Photo Ad.</div>`;

      const photos = p.photos || [];
      const optList = photos.map(
        (ph, idx) => `<option value="${idx}">${idx + 1}. ${(ph.caption || `Photo ${idx + 1}`).slice(0, 36)}</option>`
      );

      const p1Options =
        photos.length > 0
          ? optList
              .map((opt, idx) => (idx === this.photoAdChoice1 ? opt.replace('<option ', '<option selected ') : opt))
              .join('')
          : '<option value="0">No photo attached yet (upload below)</option>';

      const defaultShareUrl = global.AppBrochure?.getPropertyShareUrl(p, this.shareBaseUrl) || '';

      return `
        <div class="ad-studio-grid">
          <div class="ad-studio-controls">
            <div class="section-label">LONGVIEW CAPITAL 1-PAGE PHOTO AD STUDIO</div>
            <p class="helper-text" style="margin-top:0;">
              Clean client ad card with one main scheme photo, Longview Capital branding, BHK, Square Yards, Area &amp; direct site link for <strong>${p.name}</strong>.
            </p>

            <div class="admin-box">
              <div style="margin-bottom:10px;">
                <label class="admin-label">Main Scheme Photo</label>
                <select id="adPhotoSelect1" class="admin-inp">${p1Options}</select>
              </div>
              <div style="margin-bottom:10px;">
                <label class="admin-label">Upload / Replace Main Photo</label>
                <label class="pill-small" style="cursor:pointer;display:inline-flex;">
                  + Upload Photo to Property
                  <input type="file" id="inpAdAddPhoto" accept="image/*" multiple style="display:none;" />
                </label>
              </div>
              <div>
                <label class="admin-label">Client Explorer Site URL (Printed on Brochure)</label>
                <input id="inpAdShareUrl" class="admin-inp" value="${this.shareBaseUrl}" placeholder="${defaultShareUrl}" />
              </div>
            </div>

            <div class="ad-actions-stack">
              <button type="button" class="cta-btn" id="btnAdDownloadPng">⬇ Download 1-Page Photo Ad (PNG)</button>
              <button type="button" class="pill-btn" id="btnAdDownloadPdf">📄 Download 1-Page Photo Ad (PDF)</button>
              <button type="button" class="pill-btn" id="btnAdCopyMsg">📋 Copy WhatsApp Message &amp; Link</button>
              <button type="button" class="pill-small" id="btnAdDownloadBrochure">📄 Open / Download Builder Brochure</button>
              <div style="display:flex;gap:8px;margin-top:4px;">
                <button type="button" class="pill-small" id="btnAdViewClient">🗺 Open on Client Map ↗</button>
                <button type="button" class="pill-small" id="btnAdBackInv">← Back to Inventory</button>
              </div>
            </div>
          </div>

          <div class="ad-preview-stage">
            <canvas id="photoAdPreviewCanvas" class="photo-ad-preview-canvas" width="1080" height="1350"></canvas>
          </div>
        </div>
      `;
    }

    _bindAdTab() {
      const p = this.photoAdTarget;
      if (!p || !global.AppBrochure) return;
      const q = (id) => this.modalEl.querySelector(`#${id}`);
      const canvas = q('photoAdPreviewCanvas');

      const redraw = async () => {
        if (!canvas) return;
        await global.AppBrochure.renderPhotoAdCanvas(p, {
          canvas,
          photoIndex1: this.photoAdChoice1,
          photoIndex2: this.photoAdChoice2,
          shareBaseUrl: this.shareBaseUrl,
          advisorWhatsapp: this.advisorWhatsapp,
        });
      };

      redraw();

      q('adPhotoSelect1')?.addEventListener('change', (e) => {
        this.photoAdChoice1 = Number(e.target.value) || 0;
        redraw();
      });

      q('adPhotoSelect2')?.addEventListener('change', (e) => {
        this.photoAdChoice2 = Number(e.target.value);
        redraw();
      });

      q('inpAdShareUrl')?.addEventListener('input', (e) => {
        this.shareBaseUrl = e.target.value.trim();
        localStorage.setItem('longview_share_base_url', this.shareBaseUrl);
        redraw();
      });

      q('inpAdAddPhoto')?.addEventListener('change', async (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        const added = [];
        for (const f of files) {
          const url = await fileToDataUrl(f);
          added.push({ url, caption: f.name.replace(/\.[^.]+$/, '') });
        }
        const nextPhotos = [...added, ...(p.photos || [])];
        if (this.onUpdatePropertyPhotos) {
          const updated = await this.onUpdatePropertyPhotos(p.id, nextPhotos);
          if (updated) this.photoAdTarget = updated;
        } else {
          this.photoAdTarget.photos = nextPhotos;
        }
        this.photoAdChoice1 = 0;
        this.photoAdChoice2 = nextPhotos.length > 1 ? 1 : -1;
        this.render();
        this.onToast(`Added ${added.length} photo(s) to ${p.name}!`);
      });

      q('btnAdDownloadPng')?.addEventListener('click', async () => {
        this.onToast('Exporting 1-Page Photo Ad PNG...');
        try {
          const file = await global.AppBrochure.downloadPhotoAdPng(p, {
            photoIndex1: this.photoAdChoice1,
            photoIndex2: this.photoAdChoice2,
            shareBaseUrl: this.shareBaseUrl,
            advisorWhatsapp: this.advisorWhatsapp,
          });
          this.onToast(`Downloaded ${file}`);
        } catch {
          this.onToast('Could not export Photo Ad PNG.');
        }
      });

      q('btnAdDownloadPdf')?.addEventListener('click', async () => {
        this.onToast('Exporting 1-Page Photo Ad PDF...');
        try {
          const file = await global.AppBrochure.downloadPhotoAdPdf(p, {
            photoIndex1: this.photoAdChoice1,
            photoIndex2: this.photoAdChoice2,
            shareBaseUrl: this.shareBaseUrl,
            advisorWhatsapp: this.advisorWhatsapp,
          });
          this.onToast(`Downloaded ${file}`);
        } catch {
          this.onToast('Could not export Photo Ad PDF.');
        }
      });

      q('btnAdCopyMsg')?.addEventListener('click', () => {
        const text = global.AppBrochure.buildShareText(p, this.shareBaseUrl);
        navigator.clipboard?.writeText(text);
        this.onToast('Copied Longview Capital WhatsApp message + direct property link!');
      });

      q('btnAdDownloadBrochure')?.addEventListener('click', async () => {
        if (!global.AppBrochure?.openOrDownloadBuilderBrochure) return;
        this.onToast(`Opening ${p.name} detailed builder brochure...`);
        const res = await global.AppBrochure.openOrDownloadBuilderBrochure(p, {
          shareBaseUrl: this.shareBaseUrl,
        });
        if (res.source === 'uploaded-pdf') this.onToast(`Downloaded builder PDF: ${res.filename}`);
        else if (res.source === 'builder-url') this.onToast('Opened official builder brochure page.');
        else this.onToast(`Downloaded ${res.filename}`);
      });

      q('btnAdViewClient')?.addEventListener('click', () => {
        this.onViewOnMap(p.id);
      });

      q('btnAdBackInv')?.addEventListener('click', () => {
        this.activeTab = 'inventory';
        this.render();
      });
    }
  }

  global.AppAdmin = { AdminPanelController };
})(window);
