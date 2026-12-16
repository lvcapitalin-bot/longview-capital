(function (global) {
  const {
    ALL_AMENITIES,
    QUICK_AMENITIES,
    SEED_PROPERTIES,
    hydrateProperty,
  } = global.AppSeed;
  const { loadPortfolio } = global.AppStorage;
  const { renderSocietyDetail } = global.AppDetail;
  const { createDefaultState, evaluateSocieties } = global.AppFilter;
  const { RealtorMapController } = global.AppMap;
  const { downloadCsv, formatCr, formatRent, sqftToVaar } = global.AppUtils;

  const STORAGE_LIST_KEY = 'realtor_shortlist_v1';
  const ADVISOR_WA_KEY = 'longview_advisor_whatsapp';
  const DEFAULT_ADVISOR_WA = '+91 79847 21288';

  const LOCATION_VIEW_CENTERS = {
    Gandhinagar: { center: [72.6585, 23.162], zoom: 13.4 },
    Ahmedabad: { center: [72.505, 23.068], zoom: 12.2 },
    Dholera: { center: [72.1172, 22.0752], zoom: 13.8 },
    Ambli: { center: [72.47929, 23.02904], zoom: 15.2 },
    Gota: { center: [72.533471, 23.110696], zoom: 15.1 },
    'PDPU Road': { center: [72.6585, 23.1562], zoom: 15.1 },
    Raysan: { center: [72.659, 23.158], zoom: 14.8 },
    Koba: { center: [72.651, 23.152], zoom: 14.6 },
    'GIFT City': { center: [72.685, 23.1605], zoom: 14.5 },
  };

  class ClientFlatFinderApp {
    constructor() {
      this.rawProperties = [];
      this.properties = [];
      this.state = createDefaultState();
      this.myList = this._loadMyList();
      this.compareSet = new Set();
      this.selectedSocietyId = null;
      this.detailPreviewTab = 'photos';
      this.photoIndex = 0;
      this.photoCategory = 'All';
      this.videoMode = null;
      this.rightOpen = true;
      this.bareMode = false;
      this.mobileView = 'map';
      this.lightboxCustomUrl = null;
      this.latestEval = null;

      this._initTheme();
      this._cacheDom();
      this._boot();
    }

    async _boot() {
      const saved = await loadPortfolio(SEED_PROPERTIES);
      this.rawProperties = saved;
      this.properties = this.rawProperties.map(hydrateProperty);

      this._initMap();
      this._renderLocationPills();
      this._renderAmenities();
      this._bindEvents();
      this._setMobileView('map');
      this._setRightPanelOpen(true);
      this._updateAll(true);
      this._readUrlParams();
      this._renderPortfolioFeed();
      this._updateStatusBar();
    }

    _cacheDom() {
      this.dom = {
        appShell: document.getElementById('app'),
        mapHintPill: document.getElementById('mapHintPill'),
        btnDismissHint: document.getElementById('btnDismissHint'),
        searchInput: document.getElementById('searchInput'),
        searchClearBtn: document.getElementById('searchClearBtn'),
        locationFilterPills: document.getElementById('locationFilterPills'),
        btnFitAll: document.getElementById('btnFitAll'),
        associationPills: document.getElementById('associationPills'),
        typeGrid: document.getElementById('typeGrid'),
        bhkRow: document.getElementById('bhkRow'),
        bedModeAny: document.getElementById('bedModeAny'),
        bedModeArea: document.getElementById('bedModeArea'),
        bedroomAreaControls: document.getElementById('bedroomAreaControls'),
        unitVaar: document.getElementById('unitVaar'),
        unitSqft: document.getElementById('unitSqft'),
        bedroomSlider: document.getElementById('bedroomSlider'),
        bedroomReadout: document.getElementById('bedroomReadout'),
        chkProbablyFits: document.getElementById('chkProbablyFits'),
        sizeMin: document.getElementById('sizeMin'),
        sizeMax: document.getElementById('sizeMax'),
        sizeReadout: document.getElementById('sizeReadout'),
        sizeRangeFill: document.getElementById('sizeRangeFill'),
        budgetLabel: document.getElementById('budgetLabel'),
        budgetMin: document.getElementById('budgetMin'),
        budgetMax: document.getElementById('budgetMax'),
        budgetReadout: document.getElementById('budgetReadout'),
        budgetRangeFill: document.getElementById('budgetRangeFill'),
        rateMaxSlider: document.getElementById('rateMaxSlider'),
        rateReadout: document.getElementById('rateReadout'),
        possessionPills: document.getElementById('possessionPills'),
        quickAmenities: document.getElementById('quickAmenities'),
        moreAmenitiesDrawer: document.getElementById('moreAmenitiesDrawer'),
        amenitySearch: document.getElementById('amenitySearch'),
        amenityChecklist: document.getElementById('amenityChecklist'),
        nearbyPills: document.getElementById('nearbyPills'),
        activeFilterSummary: document.getElementById('activeFilterSummary'),
        btnResetFilters: document.getElementById('btnResetFilters'),
        myListCountLabel: document.getElementById('myListCountLabel'),
        shortlistEmptyHint: document.getElementById('shortlistEmptyHint'),
        shortlistActiveBar: document.getElementById('shortlistActiveBar'),
        btnToggleShortlistFilter: document.getElementById('btnToggleShortlistFilter'),
        btnWhatsappShortlist: document.getElementById('btnWhatsappShortlist'),
        btnClearShortlist: document.getElementById('btnClearShortlist'),
        btnToggleMoreFilters: document.getElementById('btnToggleMoreFilters'),
        moreFiltersDrawer: document.getElementById('moreFiltersDrawer'),
        moreFiltersArrow: document.getElementById('moreFiltersArrow'),
        mobileBottomNav: document.getElementById('mobileBottomNav'),
        mobBtnMap: document.getElementById('mobBtnMap'),
        mobBtnList: document.getElementById('mobBtnList'),
        mobBtnDetail: document.getElementById('mobBtnDetail'),
        btnZoomToResults: document.getElementById('btnZoomToResults'),
        matchingCount: document.getElementById('matchingCount'),
        sortSelect: document.getElementById('sortSelect'),
        resultsContainer: document.getElementById('resultsContainer'),
        rightPanel: document.getElementById('rightPanel'),
        researchLogView: document.getElementById('researchLogView'),
        researchLogFeed: document.getElementById('researchLogFeed'),
        societyDetailView: document.getElementById('societyDetailView'),
        btnCloseRightLog: document.getElementById('btnCloseRightLog'),
        mapControls: document.getElementById('mapControls'),
        btnCompareTop: document.getElementById('btnCompareTop'),
        btnSatellite: document.getElementById('btnSatellite'),
        btnResearchLog: document.getElementById('btnResearchLog'),
        btnHidePanels: document.getElementById('btnHidePanels'),
        btnMapStyle: document.getElementById('btnMapStyle'),
        mapStylePopover: document.getElementById('mapStylePopover'),
        chkLayerLandmarks: document.getElementById('chkLayerLandmarks'),
        chkLayerGlow: document.getElementById('chkLayerGlow'),
        chkLayerBoundaries: document.getElementById('chkLayerBoundaries'),
        chkLayerNames: document.getElementById('chkLayerNames'),
        btnMyLocation: document.getElementById('btnMyLocation'),
        btnWholeCity: document.getElementById('btnWholeCity'),
        btnToggle3D: document.getElementById('btnToggle3D'),
        btnZoomIn: document.getElementById('btnZoomIn'),
        btnZoomOut: document.getElementById('btnZoomOut'),
        statusSummaryText: document.getElementById('statusSummaryText'),
        compareModal: document.getElementById('compareModal'),
        compareBody: document.getElementById('compareBody'),
        btnCloseCompare: document.getElementById('btnCloseCompare'),
        lightboxModal: document.getElementById('lightboxModal'),
        lightboxImg: document.getElementById('lightboxImg'),
        lightboxCaption: document.getElementById('lightboxCaption'),
        btnCloseLightbox: document.getElementById('btnCloseLightbox'),
        btnLbPrev: document.getElementById('btnLbPrev'),
        btnLbNext: document.getElementById('btnLbNext'),
        toast: document.getElementById('toast'),
      };
    }

    _initTheme() {
      document.documentElement.setAttribute('data-theme', 'light');
    }

    _loadMyList() {
      try {
        const raw = localStorage.getItem(STORAGE_LIST_KEY);
        return new Set(raw ? JSON.parse(raw) : []);
      } catch {
        return new Set();
      }
    }

    _saveMyList() {
      localStorage.setItem(STORAGE_LIST_KEY, JSON.stringify([...this.myList]));
    }

    _readUrlParams() {
      const params = new URLSearchParams(window.location.search);
      const listParam = params.get('list');
      if (listParam) {
        for (const id of listParam.split(',')) {
          if (this.properties.some((s) => s.id === id)) this.myList.add(id);
        }
        this._saveMyList();
      }
      const socParam = params.get('property');
      if (socParam && this.properties.some((s) => s.id === socParam)) {
        this.selectSociety(socParam, true);
      }
    }

    _initMap() {
      this.mapCtrl = new RealtorMapController({
        container: 'map',
        societies: this.properties,
        onSelectSociety: (id) => this.selectSociety(id, true),
        onStyleSynced: (mode) => this._syncMapStyleActive(mode),
      });
      this._syncMapStyleActive('streets');
    }

    _bindEvents() {
      this.dom.btnDismissHint.addEventListener('click', () => {
        this.dom.mapHintPill.classList.add('hidden');
      });

      this.dom.searchInput.addEventListener('input', (e) => {
        this.state.search = e.target.value;
        this.dom.searchClearBtn.textContent = this.state.search ? '×' : '/';
        this.dom.searchClearBtn.dataset.hasText = this.state.search ? 'true' : 'false';
        this._updateAll();
      });
      this.dom.searchClearBtn.addEventListener('click', () => {
        if (this.state.search) {
          this.state.search = '';
          this.dom.searchInput.value = '';
          this.dom.searchClearBtn.textContent = '/';
          this.dom.searchClearBtn.dataset.hasText = 'false';
          this._updateAll();
        } else {
          this.dom.searchInput.focus();
        }
      });

      this.dom.btnFitAll?.addEventListener('click', () => this.mapCtrl.fitToProperties(this.properties));

      this.dom.associationPills.querySelectorAll('[data-assoc]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.state.association = btn.dataset.assoc;
          this._syncFilterButtons();
          this._updateAll();
        });
      });

      this.dom.typeGrid.querySelectorAll('[data-type]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const t = btn.dataset.type;
          if (t === 'all') {
            this.state.types.clear();
          } else if (this.state.types.has(t)) {
            this.state.types.delete(t);
          } else {
            this.state.types.add(t);
          }
          this._syncFilterButtons();
          this._updateAll();
        });
      });

      this.dom.bhkRow.querySelectorAll('.chip-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const b = Number(btn.dataset.bhk);
          if (this.state.bhks.has(b)) this.state.bhks.delete(b);
          else this.state.bhks.add(b);
          this._syncFilterButtons();
          this._updateAll();
        });
      });

      this.dom.bedModeAny.addEventListener('click', () => {
        this.state.bedMode = 'any';
        this._syncBedroomControls();
        this._updateAll();
      });
      this.dom.bedModeArea.addEventListener('click', () => {
        this.state.bedMode = 'area';
        this._syncBedroomControls();
        this._updateAll();
      });
      this.dom.unitVaar.addEventListener('click', () => {
        this.state.bedUnit = 'vaar';
        this._syncBedroomControls();
      });
      this.dom.unitSqft.addEventListener('click', () => {
        this.state.bedUnit = 'sqft';
        this._syncBedroomControls();
      });
      this.dom.bedroomSlider.addEventListener('input', (e) => {
        this.state.bedMinSqft = Number(e.target.value);
        this._syncBedroomControls();
        this._updateAll();
      });
      this.dom.chkProbablyFits.addEventListener('change', (e) => {
        this.state.includeProbably = e.target.checked;
        this._updateAll();
      });

      const syncSize = (changed) => {
        let lo = Number(this.dom.sizeMin.value);
        let hi = Number(this.dom.sizeMax.value);
        if (lo > hi) {
          if (changed === 'min') hi = lo;
          else lo = hi;
          this.dom.sizeMin.value = lo;
          this.dom.sizeMax.value = hi;
        }
        this.state.sizeMin = lo;
        this.state.sizeMax = hi;
        this._syncSlidersUI();
        this._updateAll();
      };
      const bringThumbForward = (sliderA, sliderB) => {
        const activate = (active, other) => {
          active.style.zIndex = '4';
          other.style.zIndex = '2';
        };
        sliderA.addEventListener('pointerdown', () => activate(sliderA, sliderB));
        sliderB.addEventListener('pointerdown', () => activate(sliderB, sliderA));
        sliderA.addEventListener('focus', () => activate(sliderA, sliderB));
        sliderB.addEventListener('focus', () => activate(sliderB, sliderA));
      };
      bringThumbForward(this.dom.sizeMin, this.dom.sizeMax);
      bringThumbForward(this.dom.budgetMin, this.dom.budgetMax);

      this.dom.sizeMin.addEventListener('input', () => syncSize('min'));
      this.dom.sizeMax.addEventListener('input', () => syncSize('max'));

      const syncBudget = (changed) => {
        let lo = Number(this.dom.budgetMin.value);
        let hi = Number(this.dom.budgetMax.value);
        if (lo > hi) {
          if (changed === 'min') hi = lo;
          else lo = hi;
          this.dom.budgetMin.value = lo;
          this.dom.budgetMax.value = hi;
        }
        this.state.budgetMin = lo;
        this.state.budgetMax = hi;
        this._syncSlidersUI();
        this._updateAll();
      };
      this.dom.budgetMin.addEventListener('input', () => syncBudget('min'));
      this.dom.budgetMax.addEventListener('input', () => syncBudget('max'));

      this.dom.rateMaxSlider.addEventListener('input', (e) => {
        this.state.maxRatePpsf = Number(e.target.value);
        this._syncSlidersUI();
        this._updateAll();
      });

      this.dom.possessionPills.querySelectorAll('[data-poss]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.state.possession = btn.dataset.poss;
          this._syncFilterButtons();
          this._updateAll();
        });
      });

      this.dom.amenitySearch.addEventListener('input', () => this._renderAmenityChecklist());

      this.dom.nearbyPills.querySelectorAll('.filter-pill').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.nearby;
          if (this.state.nearby.has(key)) this.state.nearby.delete(key);
          else this.state.nearby.add(key);
          this._syncFilterButtons();
          this._updateAll();
        });
      });

      this.dom.btnResetFilters.addEventListener('click', () => this.resetFilters());

      this.dom.btnToggleShortlistFilter?.addEventListener('click', () => {
        this.state.myListOnly = !this.state.myListOnly;
        this._updateAll();
      });
      this.dom.btnWhatsappShortlist?.addEventListener('click', () => this._sendShortlistWhatsapp());
      this.dom.btnClearShortlist?.addEventListener('click', () => {
        this.myList.clear();
        this.state.myListOnly = false;
        this._saveMyList();
        this._updateAll();
        this._showToast('Shortlist cleared.');
      });
      this.dom.btnToggleMoreFilters?.addEventListener('click', () => {
        const isHidden = this.dom.moreFiltersDrawer?.classList.toggle('hidden');
        if (this.dom.moreFiltersArrow) {
          this.dom.moreFiltersArrow.textContent = isHidden
            ? 'Possession · Size · Nearby ▾'
            : 'Hide extra ▴';
        }
      });
      this.dom.mobileBottomNav?.querySelectorAll('[data-mobview]').forEach((btn) => {
        btn.addEventListener('click', () => this._setMobileView(btn.dataset.mobview));
      });
      document.querySelectorAll('[data-mob-back]').forEach((btn) => {
        btn.addEventListener('click', () => this._setMobileView('map'));
      });
      this.dom.btnZoomToResults.addEventListener('click', () => {
        if (this.latestEval?.matching) {
          this.mapCtrl.fitToProperties(this.latestEval.matching);
          this._setMobileView('map');
        }
      });

      this.dom.sortSelect.addEventListener('change', (e) => {
        this.state.sortBy = e.target.value;
        this._updateAll();
      });

      this.dom.btnCompareTop?.addEventListener('click', () => this._openCompareModal());
      this.dom.btnSatellite.addEventListener('click', () => this._toggleSatellite());
      this.dom.btnResearchLog.addEventListener('click', () => this._openPortfolioFeed());
      this.dom.btnHidePanels.addEventListener('click', () => this._toggleBareMode());
      this.dom.btnCloseRightLog.addEventListener('click', () => this._setRightPanelOpen(false));

      this.dom.btnMapStyle.addEventListener('click', (e) => {
        e.stopPropagation();
        this.dom.mapStylePopover.classList.toggle('hidden');
      });
      document.addEventListener('click', (e) => {
        if (!this.dom.mapStylePopover.contains(e.target) && e.target !== this.dom.btnMapStyle) {
          this.dom.mapStylePopover.classList.add('hidden');
        }
      });
      this.dom.mapStylePopover.querySelectorAll('.style-choice').forEach((btn) => {
        btn.addEventListener('click', () => {
          const style = btn.dataset.style;
          this._syncMapStyleActive(style);
          this.mapCtrl.setStyleMode(style);
        });
      });

      this.dom.chkLayerLandmarks.addEventListener('change', (e) =>
        this.mapCtrl.setLayerVisibility('landmarks', e.target.checked)
      );
      this.dom.chkLayerGlow.addEventListener('change', (e) =>
        this.mapCtrl.setLayerVisibility('glow', e.target.checked)
      );
      this.dom.chkLayerBoundaries.addEventListener('change', (e) =>
        this.mapCtrl.setLayerVisibility('boundaries', e.target.checked)
      );
      this.dom.chkLayerNames.addEventListener('change', (e) =>
        this.mapCtrl.setLayerVisibility('names', e.target.checked)
      );

      this.dom.btnMyLocation.addEventListener('click', () =>
        this.mapCtrl.locateUser((msg) => this._showToast(msg))
      );
      this.dom.btnWholeCity.addEventListener('click', () => this.mapCtrl.fitToProperties(this.properties));
      this.dom.btnToggle3D.addEventListener('click', () => {
        const is3D = this.mapCtrl.toggle3D();
        this.dom.btnToggle3D.textContent = is3D ? '3D' : '2D';
      });
      this.dom.btnZoomIn.addEventListener('click', () => this.mapCtrl.zoomIn());
      this.dom.btnZoomOut.addEventListener('click', () => this.mapCtrl.zoomOut());

      this.dom.btnCloseLightbox.addEventListener('click', () =>
        this.dom.lightboxModal.classList.add('hidden')
      );
      this.dom.btnCloseCompare?.addEventListener('click', () =>
        this.dom.compareModal.classList.add('hidden')
      );
      this.dom.compareModal?.addEventListener('click', (e) => {
        if (e.target === this.dom.compareModal) {
          this.dom.compareModal.classList.add('hidden');
        }
      });
      this.dom.lightboxModal.addEventListener('click', (e) => {
        if (e.target === this.dom.lightboxModal) {
          this.dom.lightboxModal.classList.add('hidden');
        }
      });
      this.dom.btnLbPrev.addEventListener('click', () => this._stepLightbox(-1));
      this.dom.btnLbNext.addEventListener('click', () => this._stepLightbox(1));

      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (!this.dom.lightboxModal?.classList.contains('hidden')) {
          this.dom.lightboxModal.classList.add('hidden');
        } else if (!this.dom.compareModal?.classList.contains('hidden')) {
          this.dom.compareModal.classList.add('hidden');
        }
      });
    }

    _getFilteredPhotosForCurrent() {
      const soc = this.properties.find((s) => s.id === this.selectedSocietyId);
      if (!soc) return [];
      const all = soc.photos || [];
      if (!this.photoCategory || this.photoCategory === 'All') return all;
      const filt = all.filter((p) => p.category === this.photoCategory);
      return filt.length > 0 ? filt : all;
    }

    _openLightbox() {
      this.lightboxCustomUrl = null;
      const list = this._getFilteredPhotosForCurrent();
      if (list.length === 0) return;
      const idx = this.photoIndex % list.length;
      this.dom.lightboxImg.src = list[idx].url;
      this.dom.lightboxCaption.textContent = `${list[idx].caption || ''} (${idx + 1}/${list.length})`;
      this.dom.btnLbPrev.style.visibility = 'visible';
      this.dom.btnLbNext.style.visibility = 'visible';
      this.dom.lightboxModal.classList.remove('hidden');
    }

    _openSinglePlanLightbox(url, caption) {
      if (!url) return;
      this.lightboxCustomUrl = url;
      this.dom.lightboxImg.src = url;
      this.dom.lightboxCaption.textContent = caption || 'Floor Plan';
      this.dom.btnLbPrev.style.visibility = 'hidden';
      this.dom.btnLbNext.style.visibility = 'hidden';
      this.dom.lightboxModal.classList.remove('hidden');
    }

    _stepLightbox(delta) {
      if (this.lightboxCustomUrl) return;
      const list = this._getFilteredPhotosForCurrent();
      if (list.length === 0) return;
      this.photoIndex = (this.photoIndex + delta + list.length) % list.length;
      const item = list[this.photoIndex];
      this.dom.lightboxImg.src = item.url;
      this.dom.lightboxCaption.textContent = `${item.caption || ''} (${this.photoIndex + 1}/${list.length})`;
      this._renderSelectedDetail();
    }

    resetFilters() {
      this.state = createDefaultState();
      this.dom.searchInput.value = '';
      this.dom.searchClearBtn.textContent = '/';
      this.dom.searchClearBtn.dataset.hasText = 'false';
      this.dom.sizeMin.value = 0;
      this.dom.sizeMax.value = 8000;
      this.dom.rateMaxSlider.value = 16000;
      this.dom.budgetLabel.textContent = 'BUDGET';
      this.dom.budgetMin.min = 0;
      this.dom.budgetMin.max = 20;
      this.dom.budgetMin.step = 0.25;
      this.dom.budgetMax.min = 0;
      this.dom.budgetMax.max = 20;
      this.dom.budgetMax.step = 0.25;
      this.dom.budgetMin.value = 0;
      this.dom.budgetMax.value = 20;

      this._syncFilterButtons();
      this._syncBedroomControls();
      this._syncSlidersUI();
      this._renderLocationPills();
      this._renderAmenities();
      this._updateAll();
    }

    _renderLocationPills() {
      if (!this.dom.locationFilterPills) return;
      const presetLocs = ['Gandhinagar', 'Ahmedabad', 'Dholera', 'PDPU Road', 'Ambli', 'Gota', 'GIFT City'];
      const dynZones = [];
      for (const p of this.properties.filter((x) => x.available !== false)) {
        if (p.zone && !presetLocs.some((l) => p.zone.toLowerCase().includes(l.toLowerCase()))) {
          dynZones.push(p.zone);
        }
      }
      const allLocs = [...new Set([...presetLocs, ...dynZones])];
      this.dom.locationFilterPills.innerHTML = [
        `<button class="filter-pill ${this.state.locationFilter === 'all' ? 'active' : ''}" data-loc="all">All</button>`,
        ...allLocs.map(
          (loc) =>
            `<button class="filter-pill ${this.state.locationFilter === loc ? 'active' : ''}" data-loc="${loc}">${loc}</button>`
        ),
      ].join('');

      if (this.dom.activeLocLabel) {
        this.dom.activeLocLabel.textContent =
          this.state.locationFilter === 'all' ? 'All Areas' : this.state.locationFilter;
      }

      this.dom.locationFilterPills.querySelectorAll('[data-loc]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const loc = btn.dataset.loc;
          this.state.locationFilter = loc;
          this._renderLocationPills();
          this._updateAll();
          if (loc === 'all') {
            this.mapCtrl.fitToProperties(this.properties);
          } else if (this.latestEval?.matching?.length > 0) {
            this.mapCtrl.fitToProperties(this.latestEval.matching);
          } else if (LOCATION_VIEW_CENTERS[loc]) {
            this.mapCtrl.map.flyTo({
              center: LOCATION_VIEW_CENTERS[loc].center,
              zoom: LOCATION_VIEW_CENTERS[loc].zoom,
              duration: 900,
            });
            this._showToast(`No listings currently in ${loc} — showing ${loc} on map.`);
          }
        });
      });
    }

    _syncFilterButtons() {
      this.dom.associationPills.querySelectorAll('[data-assoc]').forEach((btn) => {
        btn.classList.toggle('active', this.state.association === btn.dataset.assoc);
      });
      this.dom.typeGrid.querySelectorAll('[data-type]').forEach((btn) => {
        const t = btn.dataset.type;
        btn.classList.toggle('active', t === 'all' ? this.state.types.size === 0 : this.state.types.has(t));
      });
      this.dom.bhkRow.querySelectorAll('.chip-btn').forEach((btn) => {
        btn.classList.toggle('active', this.state.bhks.has(Number(btn.dataset.bhk)));
      });
      this.dom.possessionPills.querySelectorAll('[data-poss]').forEach((btn) => {
        btn.classList.toggle('active', this.state.possession === btn.dataset.poss);
      });
      this.dom.nearbyPills.querySelectorAll('.filter-pill').forEach((btn) => {
        btn.classList.toggle('active', this.state.nearby.has(btn.dataset.nearby));
      });
      this.dom.quickAmenities.querySelectorAll('[data-amenity]').forEach((btn) => {
        btn.classList.toggle('active', this.state.amenities.has(btn.dataset.amenity));
      });

      const isDirty =
        this.state.search !== '' ||
        this.state.locationFilter !== 'all' ||
        this.state.association !== 'all' ||
        this.state.bhks.size > 0 ||
        this.state.bedMode !== 'any' ||
        this.state.sizeMin > 0 ||
        this.state.sizeMax < 8000 ||
        this.state.budgetMin > 0 ||
        this.state.budgetMax < 20 ||
        this.state.maxRatePpsf < 16000 ||
        this.state.possession !== 'any' ||
        this.state.amenities.size > 0 ||
        this.state.nearby.size > 0 ||
        this.state.myListOnly ||
        this.state.types.size > 0;
      this.dom.btnResetFilters.classList.toggle('hidden', !isDirty);

      // Update More Filters badge count
      let advCount = 0;
      if (this.state.association !== 'all') advCount += 1;
      if (this.state.bedMode !== 'any') advCount += 1;
      if (this.state.sizeMin > 0 || this.state.sizeMax < 8000) advCount += 1;
      if (this.state.maxRatePpsf < 16000) advCount += 1;
      if (this.state.possession !== 'any') advCount += 1;
      advCount += this.state.amenities.size + this.state.nearby.size;
      const toggleLabel = this.dom.btnToggleMoreFilters?.querySelector('span:first-child');
      if (toggleLabel) {
        toggleLabel.textContent =
          advCount > 0 ? `⚙ More Filters (${advCount})` : '⚙ More Filters';
      }
    }

    _syncBedroomControls() {
      const isArea = this.state.bedMode === 'area';
      this.dom.bedModeAny.classList.toggle('active', !isArea);
      this.dom.bedModeArea.classList.toggle('active', isArea);
      this.dom.bedroomAreaControls.classList.toggle('hidden', !isArea);

      this.dom.unitVaar.classList.toggle('active', this.state.bedUnit === 'vaar');
      this.dom.unitSqft.classList.toggle('active', this.state.bedUnit === 'sqft');

      const sqft = this.state.bedMinSqft;
      const vaar = sqftToVaar(sqft).toFixed(1);
      this.dom.bedroomReadout.textContent =
        this.state.bedUnit === 'vaar'
          ? `at least ${vaar} vaar (${sqft} sq ft)`
          : `at least ${sqft} sq ft (${vaar} vaar)`;
    }

    _syncSlidersUI() {
      const sMin = this.state.sizeMin;
      const sMax = this.state.sizeMax;
      this.dom.sizeRangeFill.style.left = `${(sMin / 8000) * 100}%`;
      this.dom.sizeRangeFill.style.width = `${((sMax - sMin) / 8000) * 100}%`;
      this.dom.sizeReadout.textContent =
        sMin === 0 && sMax === 8000
          ? 'Any sq ft'
          : sMax === 8000
            ? `${sMin.toLocaleString('en-IN')}+ sq ft`
            : `${sMin.toLocaleString('en-IN')} – ${sMax.toLocaleString('en-IN')} sq ft`;

      const maxCap = 20;
      const bMin = this.state.budgetMin;
      const bMax = this.state.budgetMax;
      this.dom.budgetRangeFill.style.left = `${(bMin / maxCap) * 100}%`;
      this.dom.budgetRangeFill.style.width = `${((bMax - bMin) / maxCap) * 100}%`;
      this.dom.budgetReadout.textContent =
        bMin === 0 && bMax === 20 ? 'Any price' : `₹${bMin} – ₹${bMax} Cr`;

      this.dom.rateReadout.textContent =
        this.state.maxRatePpsf >= 16000
          ? 'Any rate'
          : `Up to ₹${this.state.maxRatePpsf.toLocaleString('en-IN')}/sq ft`;
    }

    _renderAmenities() {
      const moreCount = ALL_AMENITIES.length - QUICK_AMENITIES.length;
      const quickHtml = QUICK_AMENITIES.map(
        (am) =>
          `<button class="filter-pill ${this.state.amenities.has(am) ? 'active' : ''}" data-amenity="${am}">${am}</button>`
      ).join('');
      this.dom.quickAmenities.innerHTML =
        quickHtml +
        `<button class="filter-pill ghost" id="btnMoreAmenities">More (${moreCount})</button>`;

      this.dom.quickAmenities.querySelectorAll('[data-amenity]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const am = btn.dataset.amenity;
          if (this.state.amenities.has(am)) this.state.amenities.delete(am);
          else this.state.amenities.add(am);
          this._syncFilterButtons();
          this._renderAmenityChecklist();
          this._updateAll();
        });
      });

      this.dom.quickAmenities.querySelector('#btnMoreAmenities').addEventListener('click', () => {
        this.dom.moreAmenitiesDrawer.classList.toggle('hidden');
        this._renderAmenityChecklist();
      });

      this._renderAmenityChecklist();
    }

    _renderAmenityChecklist() {
      const query = this.dom.amenitySearch.value.trim().toLowerCase();
      const counts = new Map();
      for (const soc of this.properties.filter((p) => p.available !== false)) {
        for (const am of soc.amenities || []) {
          counts.set(am, (counts.get(am) || 0) + 1);
        }
      }

      const filtered = ALL_AMENITIES.filter((am) => am.toLowerCase().includes(query));
      this.dom.amenityChecklist.innerHTML = filtered
        .map((am) => {
          const checked = this.state.amenities.has(am) ? 'checked' : '';
          return `
            <div class="amenity-check-item">
              <label>
                <input type="checkbox" data-amcheck="${am}" ${checked} />
                <span>${am}</span>
              </label>
              <span class="amenity-count">${counts.get(am) || 0}</span>
            </div>`;
        })
        .join('');

      this.dom.amenityChecklist.querySelectorAll('[data-amcheck]').forEach((chk) => {
        chk.addEventListener('change', (e) => {
          const am = e.target.dataset.amcheck;
          if (e.target.checked) this.state.amenities.add(am);
          else this.state.amenities.delete(am);
          this._syncFilterButtons();
          this._updateAll();
        });
      });
    }

    _updateAll(skipMap = false) {
      if (this.myList.size === 0 && this.state.myListOnly) {
        this.state.myListOnly = false;
      }

      this._syncFilterButtons();
      this._syncBedroomControls();
      this._syncSlidersUI();

      this.latestEval = evaluateSocieties(this.properties, this.state, this.myList);
      const { matching, counts } = this.latestEval;

      const savedCount = this.myList.size;
      if (this.dom.myListCountLabel) {
        this.dom.myListCountLabel.textContent = savedCount === 0 ? '0 saved' : `${savedCount} saved`;
      }
      this.dom.shortlistEmptyHint?.classList.toggle('hidden', savedCount > 0);
      this.dom.shortlistActiveBar?.classList.toggle('hidden', savedCount === 0);
      if (this.dom.btnToggleShortlistFilter) {
        this.dom.btnToggleShortlistFilter.classList.toggle('active', this.state.myListOnly);
        this.dom.btnToggleShortlistFilter.textContent = this.state.myListOnly
          ? `★ Showing Saved (${savedCount})`
          : `★ Saved only (${savedCount})`;
      }

      if (this.dom.matchingCount) {
        this.dom.matchingCount.textContent = `(${counts.total.toLocaleString('en-IN')})`;
      }

      this._renderResults(matching);

      if (!skipMap && this.mapCtrl) {
        this.mapCtrl.updateData(this.latestEval, this.selectedSocietyId, this.state.mode);
      }

      if (this.selectedSocietyId) {
        this._renderSelectedDetail();
      }
    }

    _renderResults(matching) {
      if (matching.length === 0) {
        this.dom.resultsContainer.innerHTML = `<p class="helper-text">No properties match all active criteria. Try relaxing a filter.</p>`;
        return;
      }

      this.dom.resultsContainer.innerHTML = matching
        .map((soc) => {
          const priceText = formatCr(soc.displayPriceCr);
          const isSaved = this.myList.has(soc.id);
          const isSelected = soc.id === this.selectedSocietyId;
          const assocTag =
            soc.type === 'plot'
              ? 'Land Parcel'
              : soc.type === 'commercial'
                ? 'Commercial'
                : soc.association === 'resale'
                  ? 'Resale'
                  : 'New Project';
          const rateMeta =
            soc.displayPpsf > 0
              ? `₹${soc.displayPpsf.toLocaleString('en-IN')}/sq ft`
              : soc.bigha
                ? `${soc.bigha} Bigha (${soc.acres} Ac)`
                : `${Math.round((soc.displayAreaSqft || 0) / 9).toLocaleString('en-IN')} Sq. Yd`;
          const criteriaLine =
            soc.criteriaChecks?.length > 0
              ? `<div class="result-criteria">✓ ${soc.criteriaChecks.slice(0, 3).join(' · ')}</div>`
              : '';

          return `
            <div class="result-row ${isSelected ? 'selected' : ''}" data-socid="${soc.id}">
              <div class="result-main">
                <div class="result-name">${soc.name}</div>
                <div class="result-sub">${soc.locality} · ${assocTag} · ${rateMeta}</div>
                ${criteriaLine}
              </div>
              <div class="result-right">
                <div class="result-price">${priceText}</div>
                <button type="button" class="result-save-btn ${isSaved ? 'saved' : ''}" data-save-soc="${soc.id}" title="${isSaved ? 'Remove from shortlist' : 'Save to shortlist'}">
                  ${isSaved ? '★ Saved' : '☆ Save'}
                </button>
              </div>
            </div>`;
        })
        .join('');

      this.dom.resultsContainer.querySelectorAll('[data-save-soc]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = btn.dataset.saveSoc;
          if (this.myList.has(id)) this.myList.delete(id);
          else this.myList.add(id);
          this._saveMyList();
          this._updateAll();
        });
      });

      this.dom.resultsContainer.querySelectorAll('[data-socid]').forEach((el) => {
        el.addEventListener('click', () => this.selectSociety(el.dataset.socid, true));
        el.addEventListener('mouseenter', () => this.mapCtrl?.setHoveredId(el.dataset.socid));
        el.addEventListener('mouseleave', () => this.mapCtrl?.setHoveredId(null));
      });
    }

    selectSociety(societyId, fly = true) {
      const soc = this.properties.find((s) => s.id === societyId && s.available !== false);
      if (!soc) return;
      this.selectedSocietyId = societyId;
      this.photoIndex = 0;
      this.photoCategory = 'All';
      this.videoMode = null;
      this.detailPreviewTab = (soc.photos || []).length > 0 ? 'photos' : 'elevation';
      this.dom.mapHintPill.classList.add('hidden');
      this._setRightPanelOpen(true);
      this._setMobileView('detail');
      this._renderSelectedDetail();
      if (this.latestEval) {
        this._renderResults(this.latestEval.matching);
        this.mapCtrl.updateData(this.latestEval, societyId, this.state.mode);
      }
      if (fly) {
        this.mapCtrl.flyToSociety(soc);
      }
    }

    _renderSelectedDetail() {
      const soc = this.properties.find((s) => s.id === this.selectedSocietyId);
      if (!soc) return;

      this.dom.researchLogView.classList.add('hidden');
      this.dom.societyDetailView.classList.remove('hidden');

      const matchRecord = this.latestEval?.matching?.find((m) => m.id === soc.id) || null;
      const advisorWhatsapp = localStorage.getItem(ADVISOR_WA_KEY) || DEFAULT_ADVISOR_WA;
      const rendered = renderSocietyDetail({
        soc,
        matchRecord,
        state: this.state,
        isStarred: this.myList.has(soc.id),
        isCompared: this.compareSet.has(soc.id),
        advisorWhatsapp,
        previewTab: this.detailPreviewTab,
        photoIndex: this.photoIndex,
        photoCategory: this.photoCategory,
        videoMode: this.videoMode,
        onClose: () => {
          this.selectedSocietyId = null;
          this.dom.societyDetailView.classList.add('hidden');
          this.dom.researchLogView.classList.remove('hidden');
          this.mapCtrl.updateData(this.latestEval, null, this.state.mode);
          this._renderResults(this.latestEval.matching);
          if (window.innerWidth <= 900) this._setMobileView('map');
        },
        onToggleStar: (id) => {
          if (this.myList.has(id)) this.myList.delete(id);
          else this.myList.add(id);
          this._saveMyList();
          this._updateAll();
        },
        onToggleCompare: (id) => {
          if (this.compareSet.has(id)) this.compareSet.delete(id);
          else this.compareSet.add(id);
          this._syncCompareButton();
          this._renderSelectedDetail();
        },
        onOpenCompare: (id) => {
          if (id) this.compareSet.add(id);
          this._openCompareModal();
        },
        onPreviewTabChange: (tab) => {
          this.detailPreviewTab = tab;
          this._renderSelectedDetail();
        },
        onPhotoCategoryChange: (cat) => {
          this.photoCategory = cat;
          this.photoIndex = 0;
          this._renderSelectedDetail();
        },
        onPhotoSelect: (idx) => {
          this.photoIndex = idx;
          this._renderSelectedDetail();
        },
        onNextPhoto: () => {
          this.photoIndex += 1;
          this._renderSelectedDetail();
        },
        onOpenLightbox: () => this._openLightbox(),
        onOpenPlanUrl: (url, cap) => this._openSinglePlanLightbox(url, cap),
        onVideoModeChange: (vmode) => {
          this.videoMode = vmode;
          this._renderSelectedDetail();
        },
        onCopyRera: (rera) => {
          navigator.clipboard?.writeText(rera);
          this._showToast(`Copied GujRERA ID: ${rera}`);
        },
        onToast: (msg) => this._showToast(msg),
      });

      this.dom.societyDetailView.innerHTML = rendered.html;
      rendered.bind(this.dom.societyDetailView);
    }

    _renderPortfolioFeed() {
      const active = this.properties.filter((p) => p.available !== false);
      if (active.length === 0) {
        this.dom.researchLogFeed.innerHTML = `<p class="helper-text">No active properties right now.</p>`;
        return;
      }

      this.dom.researchLogFeed.innerHTML = active
        .map((soc) => {
          const minPrice = Math.min(...soc.units.map((u) => u.priceCr));
          const maxPrice = Math.max(...soc.units.map((u) => u.priceCr));
          const priceSpan = minPrice === maxPrice ? formatCr(minPrice) : `${formatCr(minPrice)} – ${formatCr(maxPrice)}`;
          const isPlot = soc.type === 'plot';
          const isComm = soc.type === 'commercial';
          const bhks = isPlot
            ? `${soc.bigha ? `${soc.bigha} Bigha` : 'Land Parcel'} (${soc.acres} Ac)`
            : isComm
              ? 'Commercial / Office'
              : [...new Set(soc.units.map((u) => `${u.bhk} BHK`))].join(', ');
          const thumb = soc.photos?.[0]?.url;
          const statusLine = isPlot
            ? `${soc.tpScheme || 'Dholera SIR'} · ${soc.developer}`
            : `${soc.developer} · ${soc.ready ? 'Ready to Move' : `Possession ${soc.possessionYear}`}`;
          return `
            <div class="log-entry" data-log-soc="${soc.id}">
              ${thumb ? `<img src="${thumb}" alt="${soc.name}" class="feed-thumb" loading="lazy" />` : ''}
              <div class="log-meta"><span>${bhks}</span><span>${soc.locality}</span></div>
              <div class="log-title">${soc.name} · ${priceSpan}</div>
              <div class="log-detail">
                ${statusLine} · ${(soc.photos || []).length} photos
              </div>
            </div>`;
        })
        .join('');

      this.dom.researchLogFeed.querySelectorAll('[data-log-soc]').forEach((el) => {
        el.addEventListener('click', () => this.selectSociety(el.dataset.logSoc, true));
      });
    }

    _openPortfolioFeed() {
      this.selectedSocietyId = null;
      this.dom.societyDetailView.classList.add('hidden');
      this.dom.researchLogView.classList.remove('hidden');
      this._setRightPanelOpen(!this.rightOpen || !this.dom.researchLogView.classList.contains('hidden'));
      if (window.innerWidth <= 900) this._setMobileView('detail');
    }

    _setMobileView(view) {
      this.mobileView = view;
      if (view === 'detail' && window.innerWidth <= 900) {
        this._setRightPanelOpen(true);
      }
      this.dom.appShell.classList.remove('mob-view-map', 'mob-view-list', 'mob-view-detail');
      this.dom.appShell.classList.add(`mob-view-${view}`);
      this.dom.mobileBottomNav?.querySelectorAll('[data-mobview]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.mobview === view);
      });
      if (view === 'map') {
        setTimeout(() => this.mapCtrl?.map?.resize(), 120);
      }
    }

    _sendShortlistWhatsapp() {
      const advisorWhatsapp = localStorage.getItem(ADVISOR_WA_KEY) || DEFAULT_ADVISOR_WA;
      const cleanPhone = String(advisorWhatsapp).replace(/[^\d]/g, '');
      const starred = this.properties.filter((p) => this.myList.has(p.id) && p.available !== false);
      const list = starred.length > 0 ? starred : (this.latestEval?.matching || this.properties).slice(0, 3);
      if (list.length === 0) {
        this._showToast('No properties available to send.');
        return;
      }
      const lines = list.map((p) => `• ${p.name} (${p.locality})`);
      const msg = encodeURIComponent(
        `Hi Longview Capital, I shortlisted these properties and would like pricing/site-visit details:\n${lines.join('\n')}`
      );
      const href = cleanPhone ? `https://wa.me/${cleanPhone}?text=${msg}` : `https://wa.me/?text=${msg}`;
      window.open(href, '_blank', 'noopener');
    }

    _setRightPanelOpen(open) {
      this.rightOpen = open;
      this.dom.rightPanel.classList.toggle('collapsed', !open);
      this.dom.mapControls.classList.toggle('shifted', open && !this.bareMode);
    }

    _toggleBareMode() {
      this.bareMode = !this.bareMode;
      this.dom.appShell.classList.toggle('bare', this.bareMode);
      this.dom.btnHidePanels.textContent = this.bareMode ? 'Show panels' : 'Hide panels';
      this.dom.mapControls.classList.toggle('shifted', this.rightOpen && !this.bareMode);
    }

    _toggleSatellite() {
      const nextMode = this.mapCtrl.mapStyleMode === 'satellite' ? 'streets' : 'satellite';
      this._syncMapStyleActive(nextMode);
      this.mapCtrl.setStyleMode(nextMode);
      this._showToast(
        nextMode === 'satellite' ? 'Switched to Satellite Imagery view' : 'Switched to Color Streets view'
      );
    }

    _syncMapStyleActive(style) {
      this.dom.mapStylePopover.querySelectorAll('.style-choice').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.style === style);
      });
      if (this.dom.btnSatellite) {
        const isSat = style === 'satellite';
        this.dom.btnSatellite.classList.toggle('active', isSat);
        this.dom.btnSatellite.textContent = isSat ? '🗺 Color Map' : '🛰 Satellite';
      }
    }

    _syncCompareButton() {
      if (!this.dom.btnCompareTop) return;
      const count = this.compareSet.size;
      this.dom.btnCompareTop.textContent = count > 0 ? `⇄ Compare (${count})` : '⇄ Compare';
      this.dom.btnCompareTop.classList.toggle('active', count > 0);
    }

    _openCompareModal() {
      const active = this.properties.filter((p) => p.available !== false);
      if (active.length === 0) {
        this._showToast('No available properties to compare.');
        return;
      }

      const selectedList = active.filter((p) => this.compareSet.has(p.id));

      const pickerHtml = `
        <div class="cmp-picker-panel">
          <div class="cmp-picker-top">
            <span class="section-label" style="margin:0;">SELECT PROPERTIES TO COMPARE (${selectedList.length}/4 SELECTED)</span>
            ${selectedList.length > 0 ? `<button type="button" class="text-btn" id="btnCmpClearAll">Clear selection</button>` : ''}
          </div>
          <div class="cmp-picker-chips">
            ${active
              .map((p) => {
                const picked = this.compareSet.has(p.id);
                return `
                  <button type="button" class="cmp-pick-chip ${picked ? 'selected' : ''}" data-cmp-pick="${p.id}">
                    <span class="cmp-pick-check">${picked ? '✓' : '+'}</span>
                    <span>${p.name}</span>
                  </button>`;
              })
              .join('')}
          </div>
        </div>
      `;

      let tableOrEmptyHtml = '';
      if (selectedList.length === 0) {
        tableOrEmptyHtml = `
          <div class="cmp-empty-state">
            <div style="font-weight:600;margin-bottom:4px;">No properties selected yet</div>
            <div class="helper-text" style="margin:0;">Pick 2 or more properties above to compare pricing, sizes, and locations side by side.</div>
          </div>`;
      } else if (selectedList.length === 1) {
        tableOrEmptyHtml = `
          <div class="cmp-empty-state">
            <div style="font-weight:600;margin-bottom:4px;">Selected: ${selectedList[0].name}</div>
            <div class="helper-text" style="margin:0;">Select at least <strong>1 more property</strong> above to start comparing.</div>
          </div>`;
      } else {
        const headersHtml = selectedList
          .map((p) => {
            const thumb = p.photos?.[0]?.url;
            return `
              <th>
                <div class="cmp-head-card">
                  <button type="button" class="cmp-head-remove" data-cmp-remove="${p.id}" title="Remove from compare">×</button>
                  ${thumb ? `<img src="${thumb}" alt="${p.name}" class="cmp-thumb" />` : ''}
                  <div class="cmp-name">${p.name}</div>
                  <div class="table-sub">${p.locality}</div>
                  <button type="button" class="pill-small" data-cmp-view="${p.id}" style="margin-top:6px;">Open on Map →</button>
                </div>
              </th>`;
          })
          .join('');

        const row = (label, fn) => `
          <tr>
            <td class="cmp-row-label">${label}</td>
            ${selectedList.map((p) => `<td>${fn(p)}</td>`).join('')}
          </tr>`;

        const formatRange = (arr, fmt) => {
          if (!arr.length) return '—';
          const lo = Math.min(...arr);
          const hi = Math.max(...arr);
          return lo === hi ? fmt(lo) : `${fmt(lo)} – ${fmt(hi)}`;
        };

        tableOrEmptyHtml = `
          <div class="cmp-scroll-hint">← Scroll horizontally to compare columns →</div>
          <div class="cmp-table-wrap">
            <table class="cmp-table">
              <thead>
                <tr>
                  <th>Specification</th>
                  ${headersHtml}
                </tr>
              </thead>
              <tbody>
                ${row('Price Range', (p) => `<strong>${formatRange((p.units || []).map((u) => u.priceCr), formatCr)}</strong>`)}
                ${row('Rate / sq ft', (p) => formatRange((p.units || []).map((u) => u.pricePerSqft), (v) => `₹${Math.round(v).toLocaleString('en-IN')}`))}
                ${row('Configurations', (p) => p.type === 'plot' ? `${p.bigha ? `${p.bigha} Bigha` : 'Land Parcel'}` : p.type === 'commercial' ? 'Commercial / Office' : [...new Set((p.units || []).map((u) => `${u.bhk} BHK`))].join(', ') || '—')}
                ${row('Area (Sq. Yards)', (p) => formatRange((p.units || []).map((u) => Math.round((u.areaSqft || 0) / 9)), (v) => `${v.toLocaleString('en-IN')} Sq. Yd`))}
                ${row('Area (Sq ft / SBA)', (p) => formatRange((p.units || []).map((u) => u.areaSqft), (v) => `${v.toLocaleString('en-IN')} sq ft`))}
                ${row('RERA Carpet / Acreage', (p) => p.type === 'plot' ? `${p.acres} Acres` : formatRange((p.units || []).map((u) => u.carpetSqft), (v) => `${v.toLocaleString('en-IN')} sq ft`))}
                ${row('Possession', (p) => p.type === 'plot' ? (p.tpScheme || 'Ready Parcel') : (p.ready ? `Ready To Move (${p.possessionYear})` : `Expected ${p.possessionYear}`))}
                ${row('Scale', (p) => p.type === 'plot' ? `${p.bigha ? `${p.bigha} Bigha · ` : ''}${p.acres} Acres` : `${p.towers} Towers · ${p.floors} Floors · ${p.totalUnits} Units`)}
                ${row('Nearest Transit', (p) => (p.nearest?.transit ? `${p.nearest.transit.name} (${p.nearest.transit.km.toFixed(1)} km)` : '—'))}
                ${row('Landmarks', (p) => (p.nearest?.school ? `${p.nearest.school.name}` : p.locality))}
              </tbody>
            </table>
          </div>
        `;
      }

      this.dom.compareBody.innerHTML = `${pickerHtml}${tableOrEmptyHtml}`;

      this.dom.compareBody.querySelector('#btnCmpClearAll')?.addEventListener('click', () => {
        this.compareSet.clear();
        this._syncCompareButton();
        if (this.selectedSocietyId) this._renderSelectedDetail();
        this._openCompareModal();
      });

      this.dom.compareBody.querySelectorAll('[data-cmp-pick]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.cmpPick;
          if (this.compareSet.has(id)) {
            this.compareSet.delete(id);
          } else {
            if (this.compareSet.size >= 4) {
              this._showToast('Compare up to 4 properties at a time.');
              return;
            }
            this.compareSet.add(id);
          }
          this._syncCompareButton();
          if (this.selectedSocietyId) this._renderSelectedDetail();
          this._openCompareModal();
        });
      });

      this.dom.compareBody.querySelectorAll('[data-cmp-remove]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.compareSet.delete(btn.dataset.cmpRemove);
          this._syncCompareButton();
          if (this.selectedSocietyId) this._renderSelectedDetail();
          this._openCompareModal();
        });
      });

      this.dom.compareBody.querySelectorAll('[data-cmp-view]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.dom.compareModal.classList.add('hidden');
          this.selectSociety(btn.dataset.cmpView, true);
        });
      });

      this.dom.compareModal.classList.remove('hidden');
    }

    _exportSocietiesCsv() {
      const rowsSource = this.latestEval?.matching || [];
      const headers = ['Name', 'Developer', 'Locality', 'Zone', 'GujRERA ID', 'Possession', 'Price (Cr)', 'Rate (INR/sq ft)'];
      const rows = rowsSource.map((s) => [
        s.name,
        s.developer,
        s.locality,
        s.zone,
        s.reraId,
        s.ready ? `Ready (${s.possessionYear})` : `UC (${s.possessionYear})`,
        s.displayPriceCr,
        s.displayPpsf,
      ]);
      downloadCsv('pdpu-road-properties.csv', headers, rows);
      this._showToast(`Exported ${rows.length} properties CSV.`);
    }

    _exportUnitsCsv() {
      const headers = ['Scheme', 'Locality', 'Unit', 'BHK', 'SBA (sq ft)', 'Carpet (sq ft)', 'Price (Cr)', 'Rate (INR/sq ft)'];
      const rows = [];
      for (const s of this.properties.filter((p) => p.available !== false)) {
        for (const u of s.units) {
          rows.push([s.name, s.locality, u.label, u.bhk, u.areaSqft, u.carpetSqft, u.priceCr, u.pricePerSqft]);
        }
      }
      downloadCsv('pdpu-road-unit-pricing.csv', headers, rows);
      this._showToast(`Exported ${rows.length} unit specs CSV.`);
    }

    _updateStatusBar() {
      if (this.dom.statusSummaryText) {
        this.dom.statusSummaryText.textContent = 'Interactive Property Showcase';
      }
    }

    _showToast(msg) {
      this.dom.toast.textContent = msg;
      this.dom.toast.classList.remove('hidden');
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => this.dom.toast.classList.add('hidden'), 2800);
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    new ClientFlatFinderApp();
  });
})(window);
