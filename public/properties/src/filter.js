(function (global) {
  const NEARBY_THRESHOLDS_KM = {
    park: 0.5,
    transit: 1.5,
    school: 1.0,
    hospital: 2.0,
    mall: 1.5,
  };

  function createDefaultState() {
    return {
      search: '',
      locationFilter: 'all',
      mode: 'buy',
      association: 'all', // 'all' | 'builder' | 'resale' | 'exclusive'
      types: new Set(), // empty = show all property types (apartments, plots, villas, tenements)
      bhks: new Set(),
      bedMode: 'any',
      bedMinSqft: 126,
      bedUnit: 'vaar',
      includeProbably: true,
      sizeMin: 0,
      sizeMax: 8000,
      budgetMin: 0,
      budgetMax: 20,
      maxRatePpsf: 16000,
      possession: 'any',
      amenities: new Set(),
      nearby: new Set(),
      myListOnly: false,
      sortBy: 'best',
    };
  }

  function unitBedroomStatus(unit, soc, state) {
    if (state.bedMode === 'any') {
      return soc.verification === 'verified'
        ? 'verified'
        : soc.verification === 'ai'
          ? 'likely'
          : 'unchecked';
    }

    const req = state.bedMinSqft;
    if (unit.bedrooms && unit.bedrooms.length > 0) {
      const smallest = Math.min(...unit.bedrooms);
      if (smallest >= req) {
        return soc.verification === 'verified' ? 'verified' : 'likely';
      }
      return 'fail';
    }

    if (unit.minBedEstSqft >= req) {
      return state.includeProbably ? 'probably' : 'fail';
    }
    return 'fail';
  }

  function evaluateSocieties(allProperties, state, myListSet) {
    const activeProperties = allProperties.filter((p) => p.available !== false);
    const q = state.search.trim().toLowerCase();
    const isRent = state.mode === 'rent';

    const matching = [];
    const matchingIds = new Set();
    const tierById = new Map();

    let verifiedCount = 0;
    let likelyCount = 0;
    let probablyCount = 0;
    let uncheckedCount = 0;

    for (const soc of activeProperties) {
      if (q) {
        const hay = `${soc.name} ${soc.developer} ${soc.locality} ${soc.zone} ${soc.address || ''} ${soc.reraId || ''}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }

      if (state.locationFilter && state.locationFilter !== 'all') {
        const locHay = `${soc.locality} ${soc.zone} ${soc.address || ''}`.toLowerCase();
        if (!locHay.includes(state.locationFilter.toLowerCase())) continue;
      }

      if (state.association !== 'all' && soc.association !== state.association) continue;
      if (state.types.size > 0) {
        const matchesType =
          state.types.has(soc.type) || (soc.type === 'tenement' && state.types.has('villa'));
        if (!matchesType) continue;
      }

      if (state.possession === 'ready' && !soc.ready) continue;
      if (state.possession === '2026' && !soc.ready && soc.possessionYear > 2026) continue;
      if (state.possession === '2028' && !soc.ready && soc.possessionYear > 2028) continue;

      if (state.myListOnly && !myListSet.has(soc.id)) continue;

      let hasAllAmenities = true;
      for (const am of state.amenities) {
        if (!(soc.amenities || []).includes(am)) {
          hasAllAmenities = false;
          break;
        }
      }
      if (!hasAllAmenities) continue;

      let passesNearby = true;
      for (const cat of state.nearby) {
        const dist = soc.nearest[cat]?.km ?? Infinity;
        if (dist > NEARBY_THRESHOLDS_KM[cat]) {
          passesNearby = false;
          break;
        }
      }
      if (!passesNearby) continue;

      const passingUnits = [];
      let bestTier = null;

      for (const unit of soc.units || []) {
        if (state.bhks.size > 0) {
          const bhkKey = unit.bhk >= 5 ? 5 : unit.bhk;
          if (!state.bhks.has(bhkKey)) continue;
        }

        if (unit.areaSqft < state.sizeMin || (state.sizeMax < 8000 && unit.areaSqft > state.sizeMax)) continue;
        if (state.maxRatePpsf < 16000 && (unit.pricePerSqft <= 0 || unit.pricePerSqft > state.maxRatePpsf)) continue;

        if (isRent) {
          if (unit.rentK < state.budgetMin || (state.budgetMax < 300 && unit.rentK > state.budgetMax)) {
            continue;
          }
        } else {
          const isUnpriced = !unit.priceCr || unit.priceCr <= 0;
          if (isUnpriced) {
            if (state.budgetMin > 0 || state.budgetMax < 20) continue;
          } else if (unit.priceCr < state.budgetMin || (state.budgetMax < 20 && unit.priceCr > state.budgetMax)) {
            continue;
          }
        }

        const tier = unitBedroomStatus(unit, soc, state);
        if (tier === 'fail') continue;

        passingUnits.push({ ...unit, tier });
        const rank = { verified: 1, likely: 2, probably: 3, unchecked: 4 };
        if (!bestTier || rank[tier] < rank[bestTier]) {
          bestTier = tier;
        }
      }

      if (passingUnits.length === 0) continue;

      if (bestTier === 'verified') verifiedCount += 1;
      else if (bestTier === 'likely') likelyCount += 1;
      else if (bestTier === 'probably') probablyCount += 1;
      else uncheckedCount += 1;

      const sortedByPrice = [...passingUnits].sort((a, b) => a.priceCr - b.priceCr);
      const medianUnit = sortedByPrice[Math.floor(sortedByPrice.length / 2)];

      const criteriaChecks = [];
      if (state.association !== 'all') criteriaChecks.push(soc.association === 'resale' ? 'Resale' : 'Builder Tie-up');
      if (state.bhks.size > 0) criteriaChecks.push(soc.type === 'plot' ? 'Land / Plot' : soc.type === 'commercial' ? 'Commercial' : `${[...new Set(passingUnits.map((u) => u.bhk))].join('/')} BHK`);
      if (state.bedMode === 'area') criteriaChecks.push(`Bedroom ≥ ${state.bedMinSqft} sq ft`);
      if (state.sizeMin > 0 || state.sizeMax < 8000) criteriaChecks.push(`${medianUnit.areaSqft.toLocaleString('en-IN')} sq ft`);
      if (state.budgetMin > 0 || state.budgetMax < (isRent ? 300 : 20)) criteriaChecks.push('In budget');
      if (state.maxRatePpsf < 16000) criteriaChecks.push(`≤ ₹${state.maxRatePpsf.toLocaleString('en-IN')}/sq ft`);
      if (state.possession !== 'any') criteriaChecks.push(soc.ready ? 'Ready now' : `Possession ${soc.possessionYear}`);
      if (state.amenities.size > 0) criteriaChecks.push(`${state.amenities.size} amenities`);

      matchingIds.add(soc.id);
      tierById.set(soc.id, bestTier);
      matching.push({
        ...soc,
        matchTier: bestTier,
        passingUnits,
        criteriaChecks,
        displayPriceCr: medianUnit.priceCr,
        displayRentK: medianUnit.rentK,
        displayRentEstimated: medianUnit.rentEstimated,
        displayAreaSqft: medianUnit.areaSqft,
        displayPpsf: medianUnit.pricePerSqft,
      });
    }

    const tierOrder = { verified: 0, likely: 1, probably: 2, unchecked: 3 };
    matching.sort((a, b) => {
      if (state.sortBy === 'score') return b.scoreBreakdown.overall - a.scoreBreakdown.overall;
      if (state.sortBy === 'rating') return b.rating - a.rating || b.ratingCount - a.ratingCount;
      if (state.sortBy === 'priceAsc') return isRent ? a.displayRentK - b.displayRentK : a.displayPriceCr - b.displayPriceCr;
      if (state.sortBy === 'listings') {
        return (isRent ? b.rentListings : b.saleListings) - (isRent ? a.rentListings : a.saleListings);
      }
      if (state.bedMode === 'area') {
        const diff = tierOrder[a.matchTier] - tierOrder[b.matchTier];
        if (diff !== 0) return diff;
      }
      return b.scoreBreakdown.overall - a.scoreBreakdown.overall;
    });

    return {
      activeCount: activeProperties.length,
      matching,
      matchingIds,
      tierById,
      counts: {
        total: matching.length,
        verified: verifiedCount,
        likely: likelyCount,
        probably: probablyCount,
        unchecked: uncheckedCount,
      },
    };
  }

  global.AppFilter = {
    NEARBY_THRESHOLDS_KM,
    createDefaultState,
    evaluateSocieties,
  };
})(window);
