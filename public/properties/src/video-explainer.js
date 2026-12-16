(function (global) {
  const { formatCr, formatDistance } = global.AppUtils;

  function buildScenes(soc) {
    const isPlot = soc.type === 'plot';
    const isCommercial = soc.type === 'commercial';
    const photos = soc.photos || [];
    const pickPhoto = (idx) => photos[idx % Math.max(1, photos.length)]?.url || null;
    const validPrices = (soc.units || []).map((u) => u.priceCr).filter((p) => p > 0);
    const minP = validPrices.length ? formatCr(Math.min(...validPrices)) : 'On Request';
    const maxP = validPrices.length ? formatCr(Math.max(...validPrices)) : 'On Request';
    const priceSpan = minP === maxP ? minP : `${minP} – ${maxP}`;
    const bhks = isPlot
      ? (soc.bigha ? `${soc.bigha} Bigha` : 'Land Parcel')
      : isCommercial
        ? 'Commercial Spaces'
        : [...new Set((soc.units || []).map((u) => `${u.bhk} BHK`))].join(' & ');

    const unitLines = (soc.units || []).map((u) =>
      isPlot
        ? `${u.label}: ${formatCr(u.priceCr)} (${Math.round((u.areaSqft || 0) / 9).toLocaleString('en-IN')} Sq. Yd / ${u.areaSqft.toLocaleString('en-IN')} sq ft)`
        : `${u.label}: ${formatCr(u.priceCr)} (${u.areaSqft.toLocaleString('en-IN')} SBA / ${u.carpetSqft.toLocaleString('en-IN')} carpet)`
    );

    const transit = soc.nearest?.transit
      ? `${soc.nearest.transit.name} (${formatDistance(soc.nearest.transit.km)})`
      : 'Major Highway Nearby';
    const school = soc.nearest?.school
      ? `${soc.nearest.school.name} (${formatDistance(soc.nearest.school.km)})`
      : '';
    const hosp = soc.nearest?.hospital
      ? `${soc.nearest.hospital.name} (${formatDistance(soc.nearest.hospital.km)})`
      : '';

    const typeSummary = isPlot
      ? `${bhks} Land Parcel · ${soc.tpScheme || soc.zone}`
      : isCommercial
        ? `${bhks} · ${soc.ready ? 'Ready' : `Possession ${soc.possessionYear}`}`
        : `${bhks} ${soc.type === 'villa' ? 'Villas' : 'Residences'} · ${soc.ready ? 'Ready to Move' : `Possession ${soc.possessionYear}`}`;

    const scaleSummary = isPlot
      ? `${soc.bigha ? `${soc.bigha} Bigha · ` : ''}${soc.acres} Acres · Village Bavaliyari (Dholera SIR)`
      : `${soc.towers} Towers · ${soc.floors} Floors · ${soc.totalUnits} Units · ${soc.acres} Acres`;

    const highlightSub = isPlot
      ? `${soc.tpScheme || 'Dholera SIR'} · Strategic Growth & Expressway Corridor`
      : soc.id.includes('saral')
        ? '75% Open Space · 60,000 sq ft Tropical Central Courtyard'
        : isCommercial
          ? 'High-Visibility Frontage · Modern Commercial Infrastructure'
          : 'Curated Architecture, Open Landscapes & Lifestyle Spaces';

    const scenes = [
      {
        title: '1. Property Overview',
        headline: soc.name,
        sub: `${soc.developer} · ${soc.locality}`,
        bullets: [
          typeSummary,
          scaleSummary,
          soc.reraId ? `Ref: ${soc.reraId.slice(0, 44)}` : 'Verified Longview Capital Portfolio',
        ],
        photoUrl: pickPhoto(0),
      },
      {
        title: '2. Pricing & Area',
        headline: `Pricing: ${priceSpan}`,
        sub: isPlot ? 'Land Measurement (Bigha, Sq. Yards & Sq. ft.)' : 'Super Built-up (SBA) & RERA Carpet Breakdown',
        bullets: unitLines.slice(0, 3),
        photoUrl: pickPhoto(1),
      },
      {
        title: isPlot ? '3. Site & Cadastral Plan' : '3. Highlights & Layout',
        headline: isPlot ? 'Parcel & Corridor Context' : `${soc.name} · ${soc.zone}`,
        sub: highlightSub,
        bullets: [
          (soc.briefOverview || soc.description || '').slice(0, 92),
        ].filter(Boolean),
        photoUrl: pickPhoto(Math.min(4, Math.max(0, photos.length - 1))),
      },
    ];

    if (!isPlot && (soc.amenities || []).length >= 3) {
      scenes.push({
        title: '4. Clubhouse & Amenities',
        headline: `${(soc.amenities || []).length}+ Lifestyle Amenities`,
        sub: 'Wellness, Sports, Security & Open Landscapes',
        bullets: [
          (soc.amenities || []).slice(0, 5).join(' · '),
          (soc.amenities || []).slice(5, 10).join(' · '),
        ].filter(Boolean),
        photoUrl: pickPhoto(Math.min(6, Math.max(0, photos.length - 1))),
      });
    }

    const nearbyBullets = [transit, school, hosp].filter((line) => line && !line.includes('999'));
    scenes.push({
      title: `${scenes.length + 1}. ${soc.locality} Connectivity`,
      headline: 'Nearby Landmarks & Transit',
      sub: soc.address || soc.locality,
      bullets: nearbyBullets.length ? nearbyBullets : [`Direct connectivity across ${soc.zone}`],
      photoUrl: pickPhoto(2),
    });

    scenes.push({
      title: `${scenes.length + 1}. Presented by Longview Capital`,
      headline: `${soc.name} · ${priceSpan}`,
      sub: isPlot
        ? soc.tpScheme || 'Direct Land Mandate'
        : soc.ready
          ? 'Ready to Move'
          : `Expected Possession ${soc.possessionYear}`,
      bullets: [
        isPlot
          ? 'Contact Longview Capital for AnyROR 7/12, TP plan & site visit'
          : 'Contact Longview Capital for floor plans, pricing & site visit',
        'Longview Capital · Think · Invest · Grow',
      ],
      photoUrl: pickPhoto(3),
    });

    return scenes;
  }

  class ExplainerVideoPlayer {
    constructor({ container, soc }) {
      this.container = container;
      this.soc = soc;
      this.scenes = buildScenes(soc);
      this.imageCache = new Map();
      this.logoImg = null;

      this.playing = true;
      this.isPseudoFullscreen = false;
      this.sceneDurationMs = 4600;
      this.totalMs = this.scenes.length * this.sceneDurationMs;
      this.elapsedMs = 0;
      this.lastTick = null;
      this.rafId = null;

      this._preloadImages();
      this._renderShell();
      this._startLoop();
    }

    _preloadImages() {
      const logo = new Image();
      logo.onload = () => {
        this.logoImg = logo;
      };
      logo.src = './assets/longview-icon.jpg';

      for (const s of this.scenes) {
        if (!s.photoUrl || this.imageCache.has(s.photoUrl)) continue;
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => this.imageCache.set(s.photoUrl, img);
        img.src = s.photoUrl;
      }
    }

    _renderShell() {
      const chips = this.scenes
        .map((_, idx) => `<button class="vid-chap-btn" data-vchap="${idx}">${idx + 1}</button>`)
        .join('');

      this.container.innerHTML = `
        <div class="explainer-shell" id="explainerShell">
          <div class="explainer-stage">
            <canvas class="explainer-canvas" width="1280" height="720" oncontextmenu="return false;"></canvas>
            <div class="explainer-badge">LONGVIEW CAPITAL · WALKTHROUGH</div>
            <button class="explainer-fs-overlay" id="btnVidFsOverlay" title="Toggle Fullscreen">⤢ Fullscreen</button>
          </div>
          <div class="explainer-controls">
            <button class="pill-small" id="btnVidPlay">❚❚ Pause</button>
            <div class="vid-chapters">${chips}</div>
            <button class="pill-small" id="btnVidFullscreen" title="Fullscreen video">⤢ Fullscreen</button>
          </div>
          <input type="range" id="vidScrubber" class="single-slider" min="0" max="${this.totalMs}" step="50" value="0" />
        </div>
      `;

      this.shell = this.container.querySelector('#explainerShell');
      this.canvas = this.container.querySelector('.explainer-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.btnPlay = this.container.querySelector('#btnVidPlay');
      this.btnFs = this.container.querySelector('#btnVidFullscreen');
      this.btnFsOverlay = this.container.querySelector('#btnVidFsOverlay');
      this.scrubber = this.container.querySelector('#vidScrubber');

      this.btnPlay.addEventListener('click', () => {
        this.playing = !this.playing;
        this.btnPlay.textContent = this.playing ? '❚❚ Pause' : '▶ Play';
      });

      const enterPseudoFs = () => {
        if (this.isPseudoFullscreen) return;
        this.isPseudoFullscreen = true;
        this._fsPlaceholder = document.createComment('explainer-fs-slot');
        this.shell.parentNode?.insertBefore(this._fsPlaceholder, this.shell);
        document.body.appendChild(this.shell);
        this.shell.classList.add('pseudo-fullscreen');
      };

      const exitPseudoFs = () => {
        if (!this.isPseudoFullscreen) return;
        this.isPseudoFullscreen = false;
        this.shell.classList.remove('pseudo-fullscreen');
        if (this._fsPlaceholder?.parentNode) {
          this._fsPlaceholder.parentNode.insertBefore(this.shell, this._fsPlaceholder);
          this._fsPlaceholder.remove();
        } else if (document.body.contains(this.container)) {
          this.container.appendChild(this.shell);
        }
        this._fsPlaceholder = null;
      };

      this._exitPseudoFs = exitPseudoFs;
      this._enteredNativeFs = false;

      const toggleFs = () => {
        const currentlyFs = this.isPseudoFullscreen || document.fullscreenElement === this.shell;
        if (currentlyFs) {
          this._enteredNativeFs = false;
          exitPseudoFs();
          if (document.fullscreenElement === this.shell && document.exitFullscreen) {
            try {
              Promise.resolve(document.exitFullscreen()).catch(() => {});
            } catch {
              // ignore
            }
          }
          this._syncFsButton();
          return;
        }

        enterPseudoFs();
        this._syncFsButton();

        if (document.fullscreenEnabled && this.shell.requestFullscreen) {
          try {
            Promise.resolve(this.shell.requestFullscreen()).catch(() => {});
          } catch {
            // pseudo-fullscreen is already active
          }
        }
      };

      this.btnFs.addEventListener('click', toggleFs);
      this.btnFsOverlay.addEventListener('click', toggleFs);
      this.canvas.addEventListener('dblclick', toggleFs);

      this._onFsChange = () => {
        if (document.fullscreenElement === this.shell) {
          this._enteredNativeFs = true;
        } else if (this._enteredNativeFs) {
          this._enteredNativeFs = false;
          exitPseudoFs();
        }
        this._syncFsButton();
      };
      document.addEventListener('fullscreenchange', this._onFsChange);

      this._onKeyDown = (e) => {
        if (e.key === 'Escape' && this.isPseudoFullscreen) {
          exitPseudoFs();
          this._syncFsButton();
        }
      };
      document.addEventListener('keydown', this._onKeyDown);

      this.scrubber.addEventListener('input', (e) => {
        this.elapsedMs = Number(e.target.value);
        this._drawFrame();
      });

      this.shell.querySelectorAll('[data-vchap]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.vchap);
          this.elapsedMs = idx * this.sceneDurationMs;
          this._drawFrame();
        });
      });
    }

    _syncFsButton() {
      const isFs = document.fullscreenElement === this.shell || this.isPseudoFullscreen;
      if (this.btnFs) this.btnFs.textContent = isFs ? '⤓ Exit Fullscreen' : '⤢ Fullscreen';
      if (this.btnFsOverlay) this.btnFsOverlay.textContent = isFs ? '⤓ Exit Fullscreen' : '⤢ Fullscreen';
    }

    _startLoop() {
      const tick = (ts) => {
        if (!document.body.contains(this.canvas) || (this.isPseudoFullscreen && !document.body.contains(this.container))) {
          this.destroy();
          return;
        }
        if (this.lastTick == null) this.lastTick = ts;
        const dt = Math.min(100, ts - this.lastTick);
        this.lastTick = ts;

        if (this.playing) {
          this.elapsedMs = (this.elapsedMs + dt) % this.totalMs;
          this.scrubber.value = Math.round(this.elapsedMs);
        }

        const sceneIdx = Math.min(this.scenes.length - 1, Math.floor(this.elapsedMs / this.sceneDurationMs));
        this.shell.querySelectorAll('[data-vchap]').forEach((btn, i) => {
          btn.classList.toggle('active', i === sceneIdx);
        });

        this._drawFrame();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    _drawFrame() {
      const ctx = this.ctx;
      const W = 1280;
      const H = 720;
      const sceneIdx = Math.min(this.scenes.length - 1, Math.floor(this.elapsedMs / this.sceneDurationMs));
      const scene = this.scenes[sceneIdx];
      const localT = (this.elapsedMs % this.sceneDurationMs) / this.sceneDurationMs;

      ctx.fillStyle = '#0d1118';
      ctx.fillRect(0, 0, W, H);

      const img = scene.photoUrl ? this.imageCache.get(scene.photoUrl) : null;
      if (img && img.complete && img.naturalWidth > 0) {
        const scale = 1.04 + localT * 0.09;
        const imgAspect = img.naturalWidth / img.naturalHeight;
        const boxAspect = W / H;
        let dw, dh;
        if (imgAspect > boxAspect) {
          dh = H * scale;
          dw = dh * imgAspect;
        } else {
          dw = W * scale;
          dh = dw / imgAspect;
        }
        const dx = (W - dw) / 2 - (localT - 0.5) * 36;
        const dy = (H - dh) / 2;
        ctx.drawImage(img, dx, dy, dw, dh);
      } else {
        const grad = ctx.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, '#1e293b');
        grad.addColorStop(1, '#0f172a');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }

      const scrim = ctx.createLinearGradient(0, 80, 0, H);
      scrim.addColorStop(0, 'rgba(10, 13, 20, 0.14)');
      scrim.addColorStop(0.45, 'rgba(10, 13, 20, 0.56)');
      scrim.addColorStop(1, 'rgba(10, 13, 20, 0.94)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, W, H);

      // Longview Capital top-right video brand badge
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fillRect(W - 266, 20, 242, 46);
      if (this.logoImg && this.logoImg.complete) {
        ctx.drawImage(this.logoImg, W - 258, 25, 36, 36);
      }
      ctx.fillStyle = '#0b1d3a';
      ctx.font = '700 14px Inter, sans-serif';
      ctx.fillText('LONGVIEW CAPITAL', W - 214, 41);
      ctx.fillStyle = '#b47c24';
      ctx.font = '600 10px Inter, sans-serif';
      ctx.fillText('THINK  •  INVEST  •  GROW', W - 214, 57);
      ctx.restore();

      const alpha = Math.min(1, localT * 4.5);
      ctx.save();
      ctx.globalAlpha = alpha;

      ctx.fillStyle = 'rgba(240, 201, 135, 0.24)';
      ctx.fillRect(48, 304, 340, 38);
      ctx.fillStyle = '#f0c987';
      ctx.font = '600 20px Inter, sans-serif';
      ctx.fillText(scene.title.toUpperCase(), 62, 330);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 46px Inter, sans-serif';
      ctx.fillText(scene.headline, 48, 398);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 24px Inter, sans-serif';
      ctx.fillText(scene.sub, 48, 444);

      ctx.font = '500 24px Inter, sans-serif';
      scene.bullets.forEach((b, i) => {
        ctx.fillStyle = '#f0c987';
        ctx.fillText('▸', 48, 506 + i * 44);
        ctx.fillStyle = '#f1f5f9';
        ctx.fillText(b.slice(0, 74), 78, 506 + i * 44);
      });

      ctx.restore();

      const totalProg = this.elapsedMs / this.totalMs;
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(0, H - 8, W, 8);
      ctx.fillStyle = '#f0c987';
      ctx.fillRect(0, H - 8, W * totalProg, 8);
    }

    destroy() {
      if (this.rafId) cancelAnimationFrame(this.rafId);
      if (this._onFsChange) {
        document.removeEventListener('fullscreenchange', this._onFsChange);
      }
      if (this._onKeyDown) {
        document.removeEventListener('keydown', this._onKeyDown);
      }
      if (this._exitPseudoFs && this.isPseudoFullscreen) {
        this._exitPseudoFs();
        if (!document.body.contains(this.container) && this.shell?.parentNode) {
          this.shell.remove();
        }
      }
    }
  }

  global.AppVideo = { ExplainerVideoPlayer };
})(window);
