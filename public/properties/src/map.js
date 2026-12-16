(function (global) {
  const { CORRIDOR_ROADS, LOCALITY_RINGS, REGION_POIS } = global.AppSeed;
  const { buildTowerFootprints, formatCr, formatDistance, formatRent, haversineKm } = global.AppUtils;

  const DEFAULT_CENTER = [72.6585, 23.1562];

  // Full-color Map Styles:
  // 1) 'satellite' = ESRI World Imagery full-color aerial + ESRI road/reference overlay + our labeled POIs
  // 2) 'streets'   = OpenFreeMap Liberty full-color Google-Maps-like style (colored roads, buildings, parks, water)
  // 3) 'dark' / 'night' = CARTO Dark Matter
  function buildSatelliteStyle() {
    return {
      version: 8,
      glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
      sources: {
        'esri-satellite': {
          type: 'raster',
          tiles: [
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          ],
          tileSize: 256,
          maxzoom: 19,
          attribution: '© Esri, Maxar, Earthstar Geographics',
        },
        'esri-labels': {
          type: 'raster',
          tiles: [
            'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
          ],
          tileSize: 256,
          maxzoom: 19,
        },
      },
      layers: [
        { id: 'esri-sat-layer', type: 'raster', source: 'esri-satellite' },
        {
          id: 'esri-roads-ref',
          type: 'raster',
          source: 'esri-labels',
          paint: { 'raster-opacity': 0.78 },
        },
      ],
    };
  }

  function makeFallbackStyle(mode) {
    const isLight = mode === 'streets' || mode === 'day';
    return {
      version: 8,
      sources: {},
      layers: [
        {
          id: 'background',
          type: 'background',
          paint: {
            'background-color': isLight ? '#efeae0' : mode === 'night' ? '#07090d' : '#0f1319',
          },
        },
      ],
    };
  }

  function getStyleSpec(mode) {
    if (mode === 'satellite') return buildSatelliteStyle();
    if (mode === 'streets' || mode === 'day') {
      return 'https://tiles.openfreemap.org/styles/liberty';
    }
    return 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';
  }

  function makeCirclePolygon(lon, lat, radiusKm, steps = 40) {
    const coords = [];
    const dLat = radiusKm / 111.32;
    const dLon = radiusKm / (111.32 * Math.cos((lat * Math.PI) / 180));
    for (let i = 0; i <= steps; i++) {
      const theta = (i / steps) * 2 * Math.PI;
      coords.push([lon + dLon * Math.cos(theta), lat + dLat * Math.sin(theta)]);
    }
    return [coords];
  }

  class RealtorMapController {
    constructor({ container, societies, onSelectSociety, onStyleSynced }) {
      this.container = container;
      this.societies = societies;
      this.onSelectSociety = onSelectSociety;
      this.onStyleSynced = onStyleSynced;

      // Default to Color Streets ('streets') so surroundings, parks, buildings & roads are full-color!
      this.mapStyleMode = 'streets';
      this.is3D = true;
      this.layersConfig = { glow: true, boundaries: true, names: true, landmarks: true };
      this.selectedId = null;
      this.hoveredId = null;
      this.latestEval = null;
      this.latestMode = 'buy';
      this.popup = null;
      this.mapReady = false;
      this.pickCallback = null;
      this._origBuilding3dFilter = undefined;
      this._initialFramed = false;

      this._initMap();
    }

    _initMap() {
      this.map = new maplibregl.Map({
        container: this.container,
        style: getStyleSpec(this.mapStyleMode),
        center: DEFAULT_CENTER,
        zoom: 14.9,
        pitch: 46,
        bearing: -10,
        antialias: true,
        attributionControl: { compact: true },
      });

      this.map.addControl(
        new maplibregl.ScaleControl({ maxWidth: 100, unit: 'metric' }),
        'bottom-left'
      );

      this.map.once('load', () => {
        const attribEl = this.map.getContainer().querySelector('.maplibregl-ctrl-attrib');
        attribEl?.classList.remove('maplibregl-compact-show');
        attribEl?.removeAttribute('open');
      });

      this.popup = new maplibregl.Popup({
        closeButton: false,
        closeOnClick: false,
        offset: 14,
      });

      const onStyleReady = () => {
        this._ensureCustomLayers();
        this.mapReady = true;
        if (this.latestEval) {
          this.updateData(this.latestEval, this.selectedId, this.latestMode);
        }
        if (!this._initialFramed) {
          this._initialFramed = true;
          if (!this.selectedId && this.societies.filter((s) => s.available !== false).length > 1) {
            this.fitToProperties(this.societies);
          }
        }
      };

      this.map.on('style.load', onStyleReady);
      this.map.on('styledata', () => {
        if (!this.map.getSource('realtor-buildings') && this.map.isStyleLoaded()) {
          onStyleReady();
        }
      });

      this.map.on('click', (e) => {
        if (this.pickCallback) {
          const cb = this.pickCallback;
          this.pickCallback = null;
          this.map.getCanvas().style.cursor = '';
          cb({
            lat: Number(e.lngLat.lat.toFixed(6)),
            lon: Number(e.lngLat.lng.toFixed(6)),
          });
        }
      });

      this.map.on('error', (e) => {
        if (!this.mapReady && e && e.error) {
          console.warn('Basemap style fallback triggered:', e.error.message || e.error);
          this.map.setStyle(makeFallbackStyle(this.mapStyleMode), { diff: false });
        }
      });
    }

    startCoordinatePick(callback) {
      this.pickCallback = callback;
      this.map.getCanvas().style.cursor = 'crosshair';
    }

    cancelCoordinatePick() {
      this.pickCallback = null;
      this.map.getCanvas().style.cursor = '';
    }

    setSocieties(societies) {
      this.societies = societies;
      if (!this.mapReady) return;
      const geo = this._buildDynamicGeoJson();
      this.map.getSource('realtor-buildings')?.setData(geo.buildings);
      this.map.getSource('realtor-centers')?.setData(geo.centers);
      this._syncBaseBuildingExclusion();
      if (this.latestEval) {
        this.updateData(this.latestEval, this.selectedId, this.latestMode);
      }
    }

    _buildDynamicGeoJson() {
      const active = this.societies.filter((s) => s.available !== false);
      const buildingFeatures = [];
      const centerFeatures = [];

      for (const soc of active) {
        const towers = buildTowerFootprints(soc);
        for (const f of towers) buildingFeatures.push(f);

        centerFeatures.push({
          type: 'Feature',
          properties: {
            societyId: soc.id,
            name: soc.name,
            locality: soc.locality,
            score: soc.scoreBreakdown.overall,
          },
          geometry: {
            type: 'Point',
            coordinates: [soc.lon, soc.lat],
          },
        });
      }

      return {
        buildings: { type: 'FeatureCollection', features: buildingFeatures },
        centers: { type: 'FeatureCollection', features: centerFeatures },
      };
    }

    _buildStaticGeoJson() {
      const localityPolygons = LOCALITY_RINGS.map((loc) => ({
        type: 'Feature',
        properties: { name: loc.name },
        geometry: {
          type: 'Polygon',
          coordinates: makeCirclePolygon(loc.lon, loc.lat, loc.radiusKm, 48),
        },
      }));

      const localityLabels = LOCALITY_RINGS.map((loc) => ({
        type: 'Feature',
        properties: { name: loc.name },
        geometry: {
          type: 'Point',
          coordinates: [loc.lon, loc.lat],
        },
      }));

      const poiColorMap = {
        transit: '#2563eb',
        school: '#7c3aed',
        hospital: '#dc2626',
        mall: '#0d9488',
        park: '#16a34a',
      };

      const poiLabelMap = {
        transit: 'Metro / Transit',
        school: 'University / School',
        hospital: 'Hospital / Clinic',
        mall: 'Mall / Market',
        park: 'Park / Green Belt',
      };

      const poiFeatures = [];
      for (const [cat, items] of Object.entries(REGION_POIS)) {
        for (const p of items) {
          poiFeatures.push({
            type: 'Feature',
            properties: {
              category: cat,
              categoryLabel: poiLabelMap[cat] || cat,
              name: p.name,
              short: p.short || p.name,
              color: poiColorMap[cat] || '#3b82f6',
              lat: p.lat,
              lon: p.lon,
            },
            geometry: { type: 'Point', coordinates: [p.lon, p.lat] },
          });
        }
      }

      const roadFeatures = CORRIDOR_ROADS.map((r) => ({
        type: 'Feature',
        properties: { name: r.name },
        geometry: { type: 'LineString', coordinates: r.coords },
      }));

      return {
        localityPolygons: { type: 'FeatureCollection', features: localityPolygons },
        localityLabels: { type: 'FeatureCollection', features: localityLabels },
        pois: { type: 'FeatureCollection', features: poiFeatures },
        roads: { type: 'FeatureCollection', features: roadFeatures },
      };
    }

    _ensureCustomLayers() {
      const map = this.map;
      if (map.getSource('realtor-buildings')) return;

      const dyn = this._buildDynamicGeoJson();
      const stat = this._buildStaticGeoJson();
      const isLightText = this.mapStyleMode === 'dark' || this.mapStyleMode === 'night' || this.mapStyleMode === 'satellite';

      const styleLayers = map.getStyle()?.layers || [];
      const symbolLayer = styleLayers.find((l) => l.type === 'symbol' && l.layout?.['text-font']);
      const textFont = symbolLayer?.layout?.['text-font'] || ['Noto Sans Regular'];

      if (this.mapStyleMode === 'night') {
        map.addLayer({
          id: 'night-tint',
          type: 'background',
          paint: { 'background-color': 'rgba(5, 7, 12, 0.42)' },
        });
      }

      // Highlighted PDPU Road & Highway Corridors + Road Name Labels
      const isSat = this.mapStyleMode === 'satellite';
      map.addSource('realtor-roads', { type: 'geojson', data: stat.roads });
      map.addLayer({
        id: 'realtor-roads-line',
        type: 'line',
        source: 'realtor-roads',
        layout: { visibility: this.layersConfig.landmarks ? 'visible' : 'none' },
        paint: {
          'line-color': isSat ? '#fbbf24' : '#f59e0b',
          'line-width': 3,
          'line-opacity': isSat ? ['interpolate', ['linear'], ['zoom'], 15.8, 0.85, 16.8, 0.15] : 0.45,
          'line-dasharray': [2, 1.5],
        },
      });
      map.addLayer({
        id: 'realtor-road-labels',
        type: 'symbol',
        source: 'realtor-roads',
        layout: {
          visibility: this.layersConfig.landmarks ? 'visible' : 'none',
          'symbol-placement': 'line',
          'text-field': ['get', 'name'],
          'text-font': textFont,
          'text-size': 11,
          'text-letter-spacing': 0.04,
        },
        paint: {
          'text-color': isLightText ? '#fde68a' : '#78350f',
          'text-halo-color': isLightText ? 'rgba(11,14,19,0.92)' : 'rgba(255,255,255,0.95)',
          'text-halo-width': 1.8,
        },
      });

      // Locality Boundary Circles
      map.addSource('realtor-locality-polys', { type: 'geojson', data: stat.localityPolygons });
      map.addLayer({
        id: 'realtor-locality-borders',
        type: 'line',
        source: 'realtor-locality-polys',
        layout: { visibility: this.layersConfig.boundaries ? 'visible' : 'none' },
        paint: {
          'line-color': isLightText ? 'rgba(255, 255, 255, 0.32)' : 'rgba(180, 105, 14, 0.3)',
          'line-width': 1.2,
          'line-dasharray': [3, 3],
        },
      });

      // Soft Glow Halo under properties
      map.addSource('realtor-glow', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'realtor-glow-circles',
        type: 'circle',
        source: 'realtor-glow',
        layout: { visibility: this.layersConfig.glow ? 'visible' : 'none' },
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 18, 15, 36],
          'circle-color': isSat ? '#fbbf24' : '#d97706',
          'circle-opacity': isSat
            ? ['interpolate', ['linear'], ['zoom'], 15.6, ['case', ['==', ['get', 'selected'], true], 0.42, 0.18], 16.4, 0]
            : ['case', ['==', ['get', 'selected'], true], 0.45, 0.2],
          'circle-blur': 0.75,
        },
      });

      // 3D Extruded Property Towers (in Satellite mode, fade completely out when zoomed in to inspect real buildings)
      map.addSource('realtor-buildings', { type: 'geojson', data: dyn.buildings });
      map.addLayer({
        id: 'realtor-buildings-3d',
        type: 'fill-extrusion',
        source: 'realtor-buildings',
        paint: {
          'fill-extrusion-color': '#d97706',
          'fill-extrusion-height': this.is3D ? ['get', 'height'] : 2,
          'fill-extrusion-base': 0,
          'fill-extrusion-vertical-gradient': true,
          'fill-extrusion-opacity': isSat
            ? ['interpolate', ['linear'], ['zoom'], 15.6, 0.82, 16.4, 0]
            : 0.98,
        },
      });

      this._syncBaseBuildingExclusion();

      // Nearby Metro Stations, Universities, Hospitals, Malls & Parks (Labeled on Map!)
      map.addSource('realtor-pois', { type: 'geojson', data: stat.pois });
      map.addLayer({
        id: 'realtor-poi-dots',
        type: 'circle',
        source: 'realtor-pois',
        minzoom: 12.6,
        layout: { visibility: this.layersConfig.landmarks ? 'visible' : 'none' },
        paint: {
          'circle-radius': 6.5,
          'circle-color': ['get', 'color'],
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff',
          'circle-opacity': 0.95,
        },
      });
      map.addLayer({
        id: 'realtor-poi-labels',
        type: 'symbol',
        source: 'realtor-pois',
        minzoom: 12.6,
        layout: {
          visibility: this.layersConfig.landmarks ? 'visible' : 'none',
          'text-field': ['get', 'short'],
          'text-font': textFont,
          'text-size': 10.5,
          'text-offset': [0, 1.25],
          'text-anchor': 'top',
          'text-allow-overlap': false,
        },
        paint: {
          'text-color': isLightText ? '#f8fafc' : '#1e293b',
          'text-halo-color': isLightText ? 'rgba(11,14,19,0.92)' : 'rgba(255,255,255,0.95)',
          'text-halo-width': 1.7,
        },
      });

      // Prominent Clickable Scheme Pins
      map.addSource('realtor-centers', { type: 'geojson', data: dyn.centers });
      map.addLayer({
        id: 'realtor-center-dots',
        type: 'circle',
        source: 'realtor-centers',
        paint: {
          'circle-radius': 11,
          'circle-color': '#f59e0b',
          'circle-stroke-width': 3,
          'circle-stroke-color': '#ffffff',
          'circle-opacity': isSat ? ['interpolate', ['linear'], ['zoom'], 15.8, 0.98, 16.6, 0.28] : 0.98,
          'circle-stroke-opacity': isSat ? ['interpolate', ['linear'], ['zoom'], 15.8, 1, 16.6, 0.55] : 1,
        },
      });

      map.addLayer({
        id: 'realtor-scheme-labels',
        type: 'symbol',
        source: 'realtor-centers',
        layout: {
          'text-field': ['get', 'name'],
          'text-font': textFont,
          'text-size': 12,
          'text-offset': [0, 1.5],
          'text-anchor': 'top',
          'text-padding': 6,
          'text-allow-overlap': false,
          'text-optional': true,
        },
        paint: {
          'text-color': isLightText ? '#ffffff' : '#111827',
          'text-halo-color': isLightText ? 'rgba(11,14,19,0.95)' : 'rgba(255,255,255,0.96)',
          'text-halo-width': 2.2,
        },
      });

      // Locality Area Labels
      map.addSource('realtor-locality-labels', { type: 'geojson', data: stat.localityLabels });
      map.addLayer({
        id: 'realtor-locality-names',
        type: 'symbol',
        source: 'realtor-locality-labels',
        maxzoom: 13.6,
        layout: {
          visibility: this.layersConfig.names ? 'visible' : 'none',
          'text-field': ['get', 'name'],
          'text-font': textFont,
          'text-size': 11,
          'text-letter-spacing': 0.06,
          'text-transform': 'uppercase',
        },
        paint: {
          'text-color': isLightText ? 'rgba(255, 255, 255, 0.72)' : 'rgba(30, 41, 59, 0.65)',
          'text-halo-color': isLightText ? 'rgba(11,14,19,0.88)' : 'rgba(255,255,255,0.9)',
          'text-halo-width': 1.5,
        },
      });

      // Click + Hover on properties
      const interactiveLayers = ['realtor-center-dots', 'realtor-scheme-labels', 'realtor-buildings-3d'];
      for (const layerId of interactiveLayers) {
        map.on('mouseenter', layerId, (e) => {
          if (this.pickCallback) return;
          map.getCanvas().style.cursor = 'pointer';
          const sid = e.features?.[0]?.properties?.societyId;
          if (sid) this._showHoverTooltip(sid, e.lngLat);
        });
        map.on('mouseleave', layerId, () => {
          if (this.pickCallback) return;
          map.getCanvas().style.cursor = '';
          this.popup.remove();
        });
        map.on('click', layerId, (e) => {
          if (this.pickCallback) return;
          e.originalEvent?.stopPropagation?.();
          const sid = e.features?.[0]?.properties?.societyId;
          if (sid) this.onSelectSociety(sid);
        });
      }

      // Hover + Click on Landmarks / Metro Stations to show distances to portfolio schemes
      for (const poiLayer of ['realtor-poi-dots', 'realtor-poi-labels']) {
        map.on('mouseenter', poiLayer, (e) => {
          if (this.pickCallback) return;
          map.getCanvas().style.cursor = 'pointer';
          const props = e.features?.[0]?.properties;
          if (props) this._showPoiTooltip(props, e.lngLat);
        });
        map.on('mouseleave', poiLayer, () => {
          if (this.pickCallback) return;
          map.getCanvas().style.cursor = '';
          this.popup.remove();
        });
        map.on('click', poiLayer, (e) => {
          if (this.pickCallback) return;
          e.originalEvent?.stopPropagation?.();
          const props = e.features?.[0]?.properties;
          if (props) this._showPoiTooltip(props, e.lngLat);
        });
      }
    }

    _syncBaseBuildingExclusion() {
      const map = this.map;
      if (!map || !map.getLayer('building-3d')) return;

      if (this._origBuilding3dFilter === undefined) {
        this._origBuilding3dFilter = map.getFilter('building-3d') || null;
      }

      const active = this.societies.filter((s) => s.available !== false);
      const polyFilters = [];
      const pad = 0.000045; // ~4.5m margin around each tower polygon

      for (const soc of active) {
        const rings = Array.isArray(soc.customFootprints) ? soc.customFootprints : [];
        for (const fp of rings) {
          const pts = fp.ring || fp;
          if (!Array.isArray(pts) || pts.length < 3) continue;
          const lons = pts.map((p) => p[0]);
          const lats = pts.map((p) => p[1]);
          const minLon = Math.min(...lons) - pad;
          const maxLon = Math.max(...lons) + pad;
          const minLat = Math.min(...lats) - pad;
          const maxLat = Math.max(...lats) + pad;
          const polyGeo = {
            type: 'Polygon',
            coordinates: [
              [
                [minLon, minLat],
                [maxLon, minLat],
                [maxLon, maxLat],
                [minLon, maxLat],
                [minLon, minLat],
              ],
            ],
          };
          polyFilters.push(['!', ['within', polyGeo]]);
        }
      }

      if (polyFilters.length === 0) {
        map.setFilter('building-3d', this._origBuilding3dFilter);
        return;
      }

      const combined = this._origBuilding3dFilter
        ? ['all', this._origBuilding3dFilter, ...polyFilters]
        : ['all', ...polyFilters];
      try {
        map.setFilter('building-3d', combined);
      } catch (err) {
        console.warn('Could not filter basemap building-3d layer:', err);
      }
    }

    _showPoiTooltip(props, lngLat) {
      const active = this.societies.filter((s) => s.available !== false);
      const sorted = active
        .map((s) => ({
          id: s.id,
          name: s.name,
          km: haversineKm(Number(props.lat), Number(props.lon), s.lat, s.lon),
        }))
        .sort((a, b) => a.km - b.km);

      let chosen = sorted.filter((d) => d.km <= 3.5).slice(0, 2);
      if (chosen.length === 0 && sorted[0] && sorted[0].km <= 40) {
        chosen = [sorted[0]];
      }
      if (this.selectedId) {
        const sel = chosen.find((d) => d.id === this.selectedId);
        if (sel) chosen = [sel];
      }

      const distLines = chosen
        .map((d) => `<div style="color:#374151;">• ${formatDistance(d.km)} from <strong>${d.name}</strong></div>`)
        .join('');

      this.popup
        .setLngLat(lngLat)
        .setHTML(
          `<div style="font-family:Inter,sans-serif;font-size:11.5px;color:#111;padding:3px 5px;line-height:1.4;">
            <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:${props.color};">${props.categoryLabel}</div>
            <strong>${props.name}</strong>
            ${distLines}
          </div>`
        )
        .addTo(this.map);
    }

    _showHoverTooltip(societyId, lngLat) {
      const soc = this.societies.find((s) => s.id === societyId);
      if (!soc) return;
      const matchObj = this.latestEval?.matching?.find((m) => m.id === societyId);
      const priceLabel = matchObj
        ? this.latestMode === 'rent'
          ? formatRent(matchObj.displayRentK, matchObj.displayRentEstimated)
          : formatCr(matchObj.displayPriceCr)
        : formatCr(soc.units[0]?.priceCr);

      this.popup
        .setLngLat(lngLat)
        .setHTML(
          `<div style="font-family:Inter,sans-serif;font-size:12px;color:#111;padding:3px 5px;line-height:1.35;">
            <strong>${soc.name}</strong><br/>
            <span style="color:#4b5563;">${soc.locality} · ${priceLabel}</span><br/>
            <span style="color:#b45309;font-size:10.5px;font-weight:600;">Click to open property details</span>
          </div>`
        )
        .addTo(this.map);
    }

    setHoveredId(hoveredId) {
      this.hoveredId = hoveredId;
      if (this.latestEval) {
        this.updateData(this.latestEval, this.selectedId, this.latestMode);
      }
    }

    updateData(evalResult, selectedId, mode) {
      this.latestEval = evalResult;
      this.selectedId = selectedId;
      this.latestMode = mode;

      if (!this.mapReady || !this.map.getLayer('realtor-buildings-3d')) return;

      const isLightBasemap = this.mapStyleMode === 'streets' || this.mapStyleMode === 'day';
      const colors = isLightBasemap
        ? {
            selected: '#d97706',
            hovered: '#ea580c',
            verified: '#f59e0b',
            likely: '#fbbf24',
            probably: '#fcd34d',
            unchecked: '#64748b',
            dimmed: '#94a3b8',
          }
        : {
            selected: '#ffffff',
            hovered: '#fde68a',
            verified: '#f59e0b',
            likely: '#fbbf24',
            probably: '#d4a96a',
            unchecked: '#94a3b8',
            dimmed: '#334155',
          };

      const active = this.societies.filter((s) => s.available !== false);
      if (active.length === 0) {
        this.map.getSource('realtor-glow')?.setData({ type: 'FeatureCollection', features: [] });
        return;
      }

      const colorExpr = ['match', ['get', 'societyId']];
      const dotExpr = ['match', ['get', 'societyId']];
      const dotRadiusExpr = ['match', ['get', 'societyId']];
      const glowFeatures = [];

      for (const soc of active) {
        const isSelected = soc.id === selectedId;
        const isHovered = soc.id === this.hoveredId;
        const tier = evalResult.tierById.get(soc.id);

        let c = colors.dimmed;
        if (isSelected) c = colors.selected;
        else if (isHovered) c = colors.hovered;
        else if (tier) c = colors[tier] || colors.unchecked;

        colorExpr.push(soc.id, c);
        dotExpr.push(soc.id, c);
        dotRadiusExpr.push(soc.id, isSelected || isHovered ? 13 : tier ? 10.5 : 6);

        if (tier || isSelected || isHovered) {
          glowFeatures.push({
            type: 'Feature',
            properties: { societyId: soc.id, selected: isSelected || isHovered },
            geometry: { type: 'Point', coordinates: [soc.lon, soc.lat] },
          });
        }
      }

      colorExpr.push(colors.dimmed);
      dotExpr.push(colors.dimmed);
      dotRadiusExpr.push(6);

      this.map.setPaintProperty('realtor-buildings-3d', 'fill-extrusion-color', colorExpr);
      this.map.setPaintProperty('realtor-center-dots', 'circle-color', dotExpr);
      this.map.setPaintProperty('realtor-center-dots', 'circle-radius', dotRadiusExpr);

      this.map.getSource('realtor-glow')?.setData({ type: 'FeatureCollection', features: glowFeatures });
    }

    fitToProperties(list) {
      const active = (list || this.societies).filter((s) => s.available !== false);
      if (active.length === 0) return;
      if (active.length === 1) {
        this.flyToSociety(active[0]);
        return;
      }
      const lons = active.map((m) => m.lon);
      const lats = active.map((m) => m.lat);
      const bounds = [
        [Math.min(...lons) - 0.005, Math.min(...lats) - 0.004],
        [Math.max(...lons) + 0.005, Math.max(...lats) + 0.004],
      ];
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 900;
      this.map.fitBounds(bounds, {
        padding: isMobile ? { top: 70, bottom: 90, left: 30, right: 30 } : { top: 80, bottom: 80, left: 400, right: 420 },
        pitch: this.is3D ? 46 : 0,
        bearing: -10,
        maxZoom: 15.2,
        duration: 900,
      });
    }

    setStyleMode(mode) {
      if (this.mapStyleMode === mode) return;
      this.mapStyleMode = mode;
      this.mapReady = false;
      this._origBuilding3dFilter = undefined;
      this.map.setStyle(getStyleSpec(mode), { diff: false });
      this.onStyleSynced?.(mode);
    }

    setLayerVisibility(key, visible) {
      this.layersConfig[key] = visible;
      if (key === 'landmarks') {
        for (const id of ['realtor-poi-dots', 'realtor-poi-labels', 'realtor-roads-line', 'realtor-road-labels']) {
          if (this.map.getLayer(id)) {
            this.map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
          }
        }
        return;
      }
      const layerMap = {
        glow: 'realtor-glow-circles',
        boundaries: 'realtor-locality-borders',
        names: 'realtor-locality-names',
      };
      const id = layerMap[key];
      if (id && this.map.getLayer(id)) {
        this.map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
      }
    }

    toggle3D() {
      this.is3D = !this.is3D;
      this.map.easeTo({
        pitch: this.is3D ? 46 : 0,
        bearing: this.is3D ? -10 : 0,
        duration: 500,
      });
      if (this.map.getLayer('realtor-buildings-3d')) {
        this.map.setPaintProperty(
          'realtor-buildings-3d',
          'fill-extrusion-height',
          this.is3D ? ['get', 'height'] : 2
        );
      }
      if (this.map.getLayer('building-3d')) {
        this.map.setLayoutProperty('building-3d', 'visibility', this.is3D ? 'visible' : 'none');
      }
      return this.is3D;
    }

    flyToSociety(soc) {
      this.map.flyTo({
        center: [soc.lon, soc.lat],
        zoom: 15.6,
        pitch: this.is3D ? 52 : 0,
        bearing: -12,
        duration: 1000,
        essential: true,
      });
    }

    zoomIn() {
      this.map.zoomIn({ duration: 250 });
    }

    zoomOut() {
      this.map.zoomOut({ duration: 250 });
    }

    locateUser(onDone) {
      if (!navigator.geolocation) {
        onDone('Geolocation is not supported in this browser.');
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          this.map.flyTo({
            center: [pos.coords.longitude, pos.coords.latitude],
            zoom: 13.8,
            duration: 900,
          });
          onDone('Centered on your location.');
        },
        () => onDone('Could not access device location — showing PDPU Road portfolio.')
      );
    }
  }

  global.AppMap = { RealtorMapController };
})(window);
