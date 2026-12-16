(function (global) {
  const { haversineKm } = global.AppUtils;

  const LOCATION_PRESETS = [
    { label: 'PDPU Road, Raysan (Gandhinagar)', lat: 23.156606, lon: 72.661726, locality: 'PDPU Road, Raysan', zone: 'Gandhinagar' },
    { label: 'Royal Street, off PDPU Road (Koba/Raysan)', lat: 23.15502, lon: 72.65474, locality: 'PDPU Road / Royal Street', zone: 'Gandhinagar' },
    { label: 'GIFT City (Gandhinagar)', lat: 23.160018, lon: 72.689246, locality: 'GIFT City', zone: 'Gandhinagar' },
    { label: 'Kudasan (Gandhinagar)', lat: 23.1842, lon: 72.6345, locality: 'Kudasan', zone: 'Gandhinagar' },
    { label: 'Sargasan (Gandhinagar)', lat: 23.1924, lon: 72.6132, locality: 'Sargasan', zone: 'Gandhinagar' },
    { label: 'Iscon–Ambli Road (Behind D-Mart, Ahmedabad)', lat: 23.029036, lon: 72.479292, locality: 'Iscon–Ambli Road, Ambli', zone: 'Ahmedabad' },
    { label: 'SG Highway / Gota (Nr. Boxpark, Ahmedabad)', lat: 23.110696, lon: 72.533471, locality: 'Nr. Boxpark, SG Highway, Gota', zone: 'Ahmedabad' },
    { label: 'SG Highway / Gota (Aristo Aatmantan)', lat: 23.106444, lon: 72.534568, locality: 'Iconic Rd, SG Highway, Gota', zone: 'Ahmedabad' },
    { label: 'Village Bavaliary, Dholera SIR (Survey 413)', lat: 22.0752, lon: 72.117202, locality: 'Village Bavaliary (TP 6A)', zone: 'Dholera SIR' },
    { label: 'Vaishnodevi / Shantigram', lat: 23.1495, lon: 72.5415, locality: 'Shantigram', zone: 'North-West Ahmedabad' },
    { label: 'Sindhu Bhavan Road (SBR)', lat: 23.0412, lon: 72.4965, locality: 'Sindhu Bhavan Road', zone: 'West Ahmedabad' },
    { label: 'Science City, Ahmedabad', lat: 23.0762, lon: 72.4995, locality: 'Science City', zone: 'North-West Ahmedabad' },
    { label: 'South Bopal, Ahmedabad', lat: 23.0215, lon: 72.4675, locality: 'South Bopal', zone: 'South-West Ahmedabad' },
    { label: 'Shela, Ahmedabad', lat: 23.0032, lon: 72.4605, locality: 'Shela', zone: 'South-West Ahmedabad' },
  ];

  const REGION_POIS = {
    transit: [
      { name: 'PDPU (PDEU) Metro Station', short: '🚇 PDPU Metro', lat: 23.15486, lon: 72.6612, kind: 'Metro (GIFT Line)' },
      { name: 'GNLU Metro Interchange', short: '🚇 GNLU Metro', lat: 23.15447, lon: 72.64747, kind: 'Metro (Yellow/GIFT)' },
      { name: 'GIFT City Metro Station', short: '🚇 GIFT City Metro', lat: 23.1621, lon: 72.6838, kind: 'Metro (GIFT Line)' },
      { name: 'Raysan Metro Station', short: '🚇 Raysan Metro', lat: 23.1668, lon: 72.6512, kind: 'Metro (Yellow Line)' },
      { name: 'Randesan Metro Station', short: '🚇 Randesan Metro', lat: 23.1755, lon: 72.6485, kind: 'Metro (Yellow Line)' },
      { name: 'Koba Circle Metro Station', short: '🚇 Koba Circle Metro', lat: 23.1408, lon: 72.6336, kind: 'Metro (Yellow Line)' },
      { name: 'Infocity Metro Station', short: '🚇 Infocity Metro', lat: 23.1932, lon: 72.6328, kind: 'Metro (Yellow Line)' },
      { name: 'Motera Stadium Metro', short: '🚇 Motera Metro', lat: 23.0954, lon: 72.5966, kind: 'Metro (Red/Yellow)' },
      { name: 'Ambli Gam BRTS Stop', short: '🚌 Ambli BRTS', lat: 23.0282, lon: 72.4773, kind: 'BRTS (Ambli–Bopal)' },
      { name: 'Vakil Saheb Bridge (SP Ring Rd)', short: '🌉 Vakil Saheb Bridge', lat: 23.0293, lon: 72.4761, kind: 'SP Ring Rd Flyover' },
      { name: 'Ambli Road Railway Station', short: '🚉 Ambli Rd Station', lat: 23.0468, lon: 72.4872, kind: 'Railway Station' },
      { name: 'Thaltej Metro Station (Blue Line)', short: '🚇 Thaltej Metro', lat: 23.0501, lon: 72.5150, kind: 'Metro (Blue Line)' },
      { name: 'Iskon Cross Road / SG Highway', short: '🛣 Iskon Cross Rd', lat: 23.0273, lon: 72.5076, kind: 'SG Hwy / BRTS' },
      { name: 'Gota Cross Road / SG Highway', short: '🛣 Gota Cross Rd', lat: 23.1006, lon: 72.5393, kind: 'BRTS / SG Hwy' },
      { name: 'Vaishnodevi Circle (SP Ring Rd)', short: '🛣 Vaishnodevi Circle', lat: 23.1375, lon: 72.5432, kind: 'SP Ring Rd' },
      { name: 'Ahmedabad–Dholera Expy (NH 751 · Bavaliary)', short: '🛣 Dholera Expy (NH 751)', lat: 22.0748, lon: 72.1095, kind: 'Expressway NE-8' },
      { name: 'Adhelai Junction (NH 751)', short: '🛣 Adhelai Junction', lat: 22.0513, lon: 72.1115, kind: 'Expressway Access' },
      { name: 'Dholera International Airport (Navagam)', short: '✈ Dholera Intl Airport', lat: 22.3569, lon: 72.3033, kind: 'Greenfield Airport' },
    ],
    park: [
      { name: 'Raysan Riverfront & Green Belt', short: '🌳 Raysan Green Belt', lat: 23.1598, lon: 72.6698 },
      { name: 'GIFT City Central Park', short: '🌳 GIFT Central Park', lat: 23.1605, lon: 72.6832 },
      { name: 'Koba–Sabarmati Nature Park', short: '🌳 Koba Nature Park', lat: 23.1455, lon: 72.6442 },
      { name: 'Dholakuva Urban Park', short: '🌳 Dholakuva Park', lat: 23.1862, lon: 72.6388 },
      { name: 'Shantigram Central Park & Lake', short: '🌳 Shantigram Lake', lat: 23.1538, lon: 72.5378 },
      { name: 'Ambli Lakefront & R3 Green Zone', short: '🌳 Ambli Lake & R3', lat: 23.0289, lon: 72.4820 },
      { name: 'Sindhu Bhavan Oxygen Park', short: '🌳 SBR Oxygen Park', lat: 23.0422, lon: 72.4955 },
      { name: 'BAPS Mandir & Jagatpur Greens', short: '🌳 BAPS Jagatpur', lat: 23.1128, lon: 72.5338 },
      { name: 'Velavadar Blackbuck National Park Corridor', short: '🦌 Blackbuck Nat. Park', lat: 22.0432, lon: 72.0205 },
    ],
    school: [
      { name: 'PDEU (Pandit Deendayal Energy Univ.)', short: '🎓 PDEU Campus', lat: 23.155435, lon: 72.663823 },
      { name: 'GNLU (Gujarat National Law Univ.)', short: '🎓 GNLU Campus', lat: 23.153478, lon: 72.660731 },
      { name: 'IAR (Inst. of Advanced Research)', short: '🎓 IAR University', lat: 23.147834, lon: 72.67097 },
      { name: 'Kidzee Raysan (Petrol Pump Rd)', short: '🏫 Kidzee Raysan', lat: 23.162203, lon: 72.652681 },
      { name: 'EuroKids Pre-School (PDPU Rd)', short: '🏫 EuroKids PDPU Rd', lat: 23.16102, lon: 72.6448 },
      { name: 'Mahapragya Vidhya Niketan (Koba)', short: '🏫 Mahapragya School', lat: 23.150699, lon: 72.631351 },
      { name: 'Jamnabai Narsee School GIFT City', short: '🏫 Jamnabai GIFT City', lat: 23.1642, lon: 72.6815 },
      { name: 'Delhi Public School (DPS) Gandhinagar', short: '🏫 DPS Gandhinagar', lat: 23.1398, lon: 72.6256 },
      { name: 'Ambli Primary & Swastik School', short: '🏫 Swastik School', lat: 23.0255, lon: 72.4865 },
      { name: 'Delhi Public School (DPS) Bopal', short: '🏫 DPS Bopal', lat: 23.0212, lon: 72.4660 },
      { name: 'Nirma University (SG Highway)', short: '🎓 Nirma University', lat: 23.1286, lon: 72.5446 },
      { name: 'Hiramani School (SG Highway)', short: '🏫 Hiramani School', lat: 23.1202, lon: 72.5418 },
      { name: 'Bavaliyari Primary School & Village Center', short: '🏫 Bavaliyari School', lat: 22.0756, lon: 72.1162 },
    ],
    hospital: [
      { name: 'SMVS Swaminarayan Hospital', short: '🏥 SMVS Hospital', lat: 23.177416, lon: 72.640915 },
      { name: 'Apollo Pharmacy (PDPU Rd, Raysan)', short: '💊 Apollo Pharmacy', lat: 23.160379, lon: 72.637395 },
      { name: 'Apollo Hospital Bhat', short: '🏥 Apollo Hospital Bhat', lat: 23.1092, lon: 72.6246 },
      { name: 'Aashka Multispeciality Hospital', short: '🏥 Aashka Hospital', lat: 23.1912, lon: 72.6164 },
      { name: 'Adwait Hospital (Nr. D-Mart Ambli)', short: '🏥 Adwait Hospital', lat: 23.0291, lon: 72.4777 },
      { name: 'KIMS Hospital Ambli', short: '🏥 KIMS Ambli', lat: 23.0235, lon: 72.4852 },
      { name: 'Zydus Hospital (SG Highway)', short: '🏥 Zydus Hospital', lat: 23.0569, lon: 72.5173 },
      { name: 'KD Hospital (Vaishnodevi SG Hwy)', short: '🏥 KD Hospital', lat: 23.1445, lon: 72.5458 },
      { name: 'Sola Civil Hospital (SG Hwy)', short: '🏥 Sola Civil', lat: 23.0815, lon: 72.5236 },
      { name: 'Dholera CHC & Medical Center', short: '🏥 Dholera Medical Center', lat: 22.2485, lon: 72.1920 },
    ],
    mall: [
      { name: 'Sarthak Pulse Mall (PDEU Cross Rd)', short: '🛍 Sarthak Pulse Mall', lat: 23.160845, lon: 72.634697 },
      { name: 'GIFT City Club & Plaza', short: '🏛 GIFT City Club', lat: 23.160018, lon: 72.689246 },
      { name: 'Kutchen Mart (Raysan)', short: '🛒 Kutchen Mart', lat: 23.159486, lon: 72.649189 },
      { name: 'Shreejini Supermarket (Raysan)', short: '🛒 Shreejini Mart', lat: 23.161721, lon: 72.636785 },
      { name: 'City Pulse Multiplex Kudasan', short: '🛍 City Pulse Kudasan', lat: 23.1795, lon: 72.6342 },
      { name: 'D-Mart Ambli (City Gold Mall)', short: '🛒 D-Mart Ambli', lat: 23.0287, lon: 72.4783 },
      { name: 'TRP Mall Bopal', short: '🛍 TRP Mall Bopal', lat: 23.0242, lon: 72.4712 },
      { name: 'Iscon Mega Mall / Palladium Zone', short: '🛍 Iscon / SG Hwy', lat: 23.0285, lon: 72.5065 },
      { name: 'BOXPARK Food & Leisure Hub', short: '🍴 BOXPARK SG Hwy', lat: 23.10914, lon: 72.53390 },
      { name: 'Agarwal Mall (Gota / SG Hwy)', short: '🛍 Agarwal Mall Gota', lat: 23.1038, lon: 72.5415 },
      { name: 'Dholera SIR ABCD Building & Activation Hub', short: '🏛 Dholera ABCD Hub', lat: 22.2125, lon: 72.1912 },
    ],
  };

  const CORRIDOR_ROADS = [
    {
      name: 'PDPU Road / Knowledge Corridor',
      coords: [
        [72.6347, 23.1608],
        [72.6448, 23.1610],
        [72.6492, 23.1595],
        [72.6554, 23.1558],
        [72.6607, 23.1546],
        [72.6638, 23.1554],
        [72.6710, 23.1565],
        [72.6838, 23.1612],
      ],
    },
    {
      name: 'Gandhinagar–Ahmedabad Hwy (SH-71)',
      coords: [
        [72.6313, 23.1408],
        [72.6347, 23.1608],
        [72.6409, 23.1774],
      ],
    },
    {
      name: 'Raysan – Metro Link Road',
      coords: [
        [72.6475, 23.1545],
        [72.6512, 23.1668],
      ],
    },
    {
      name: 'Sardar Patel Ring Rd (Vakil Saheb Bridge)',
      coords: [
        [72.4748, 23.0225],
        [72.4758, 23.0285],
        [72.4765, 23.0335],
      ],
    },
    {
      name: '18m TP Road (R3 & Ambli Lake Frontage)',
      coords: [
        [72.4787, 23.0265],
        [72.4793, 23.0290],
        [72.4800, 23.0322],
      ],
    },
    {
      name: 'Iscon–Ambli Road (Rajpath–Bopal Link)',
      coords: [
        [72.4758, 23.0284],
        [72.4793, 23.0288],
        [72.4885, 23.0276],
        [72.5076, 23.0273],
      ],
    },
    {
      name: 'SG Highway / NH 147 (Gota – Vaishnodevi)',
      coords: [
        [72.5326, 23.1045],
        [72.5345, 23.1107],
        [72.5378, 23.1205],
        [72.5432, 23.1375],
      ],
    },
    {
      name: 'Ahmedabad–Dholera Expressway (NH 751)',
      coords: [
        [72.1040, 22.0420],
        [72.1095, 22.0748],
        [72.1185, 22.1050],
        [72.1320, 22.1420],
      ],
    },
  ];

  const LOCALITY_RINGS = [
    { name: 'PDPU Road & Knowledge Corridor', lat: 23.1642, lon: 72.6585, radiusKm: 1.4 },
    { name: 'GIFT City', lat: 23.161, lon: 72.685, radiusKm: 1.5 },
    { name: 'Raysan & PDEU Cross Rd', lat: 23.164, lon: 72.638, radiusKm: 1.3 },
    { name: 'Iscon–Ambli & Vakil Bridge', lat: 23.0290, lon: 72.4792, radiusKm: 1.2 },
    { name: 'SG Highway · Gota (Boxpark)', lat: 23.1107, lon: 72.5335, radiusKm: 1.3 },
    { name: 'Bavaliary · Dholera SIR (TP 6A)', lat: 22.0752, lon: 72.1172, radiusKm: 1.8 },
  ];

  const QUICK_AMENITIES = [
    'Clubhouse',
    'Pool',
    'Gym',
    'Jogging track',
    'Kids play',
    'Badminton',
    'Mini Theatre',
    'Banquet Hall',
  ];

  const ALL_AMENITIES = [
    'Clubhouse',
    'Gym',
    'Pool',
    'Kids play',
    'Jogging track',
    '24x7 Security',
    'Power Backup',
    'Visitor Parking',
    'Landscaped Garden',
    'CCTV',
    'Rain Water Harvesting',
    'Multipurpose Hall',
    'Indoor Games',
    'Senior Citizen Sitout',
    'Badminton',
    'Basketball Court',
    'Tennis',
    'Squash',
    'Box Cricket',
    'Skating Rink',
    'Mini Theatre',
    'Library',
    'Banquet Hall',
    'Private Elevator / Foyer',
    'EV Charging',
    'Solar Power',
    'Yoga Deck',
    'Lotus Pond & Bridge',
    'Creche',
    'Fire Safety',
    'Gated Community',
    'Co-working Lounge',
    'Gazebo & Lounge',
    'Party Lawn',
    'Volleyball Court',
    'Sky Lounge',
  ];

  function makeUnit(
    label,
    bhk,
    areaSqft,
    carpetSqft,
    priceCr,
    pricePerSqft,
    saleCount,
    rentCount,
    bedrooms = null,
    source = 'Official Specs',
    availabilityNote = ''
  ) {
    const annualYield = bhk <= 2 ? 0.029 : bhk === 3 ? 0.0265 : 0.0235;
    const estRentK = Math.round((priceCr * 10000000 * annualYield) / 12 / 1000);
    const minBedEstSqft = bedrooms
      ? Math.min(...bedrooms)
      : Math.round(Math.max(105, Math.min(230, areaSqft * (bhk <= 2 ? 0.11 : bhk === 3 ? 0.092 : 0.075))));

    return {
      label,
      bhk,
      areaSqft: Number(areaSqft),
      carpetSqft: Number(carpetSqft),
      priceCr: Number(priceCr),
      pricePerSqft: Number(pricePerSqft),
      saleCount: Number(saleCount || 1),
      rentK: estRentK,
      rentCount: Number(rentCount || 0),
      rentEstimated: Number(rentCount || 0) === 0,
      bedrooms,
      minBedEstSqft,
      source,
      availabilityNote: availabilityNote || '',
    };
  }

  function makeRatings(base = 4.6, sportBoost = 0.1, greenBoost = 0.2) {
    const clamp = (v) => Number(Math.max(3.1, Math.min(5.0, v)).toFixed(1));
    return {
      water: clamp(base + 0.2),
      power: clamp(base + 0.2),
      'power backup': clamp(base + 0.2),
      security: clamp(base + 0.3),
      maintenance: clamp(base),
      construction: clamp(base + 0.1),
      parking: clamp(base),
      sports: clamp(base - 0.1 + sportBoost),
      'green areas': clamp(base + 0.1 + greenBoost),
      'shops nearby': clamp(base - 0.1),
      staff: clamp(base),
      sewage: clamp(base),
    };
  }

  const SEED_PROPERTIES = [
    {
      id: 'vinayak-saral-courtyard',
      name: 'Vinayak Saral Courtyard',
      developer: 'Whiteswan Buildcon / Dev Vinayak Group',
      locality: 'PDPU Road, Opp. GNLU, Raysan',
      zone: 'Gandhinagar',
      address: 'FP No. 90 + 95, TP No. 18, PDPU University Road, Opp. GNLU University, Raysan, Gandhinagar 382421',
      lat: 23.156606,
      lon: 72.661726,
      customFootprints: [
        [[72.661679, 23.155898], [72.661487, 23.155992], [72.661616, 23.156215], [72.661808, 23.156121], [72.661679, 23.155898]],
        [[72.661876, 23.156224], [72.661684, 23.156318], [72.661813, 23.156540], [72.662005, 23.156446], [72.661876, 23.156224]],
        [[72.662089, 23.156578], [72.661897, 23.156672], [72.662026, 23.156894], [72.662218, 23.156800], [72.662089, 23.156578]],
        [[72.662278, 23.156930], [72.662086, 23.157024], [72.662215, 23.157246], [72.662407, 23.157152], [72.662278, 23.156930]],
        [[72.661780, 23.157218], [72.661882, 23.157394], [72.662124, 23.157276], [72.662022, 23.157099], [72.661780, 23.157218]],
        [[72.661131, 23.156174], [72.660939, 23.156268], [72.661068, 23.156490], [72.661260, 23.156397], [72.661131, 23.156174]],
        [[72.661260, 23.156438], [72.661068, 23.156532], [72.661197, 23.156754], [72.661389, 23.156660], [72.661260, 23.156438]],
      ],
      type: 'apartment',
      association: 'builder',
      available: true,
      hasExplainerVideo: true,
      showUnitAvailability: false,
      verification: 'verified',
      towers: 7,
      floors: 8,
      totalUnits: 210,
      acres: 4.22,
      ready: true,
      possessionYear: 2025,
      reraId: 'PR/GJ/GANDHINAGAR/GANDHINAGAR/AUDA/MAA07612/A2M/EX1/020725/310826',
      rating: 4.7,
      ratingCount: 38,
      reviewCount: 16,
      localityYield: '2.9%',
      amenities: [
        'Clubhouse',
        'Gym',
        'Pool',
        'Kids play',
        'Jogging track',
        'Badminton',
        'Basketball Court',
        'Box Cricket',
        'Skating Rink',
        'Lotus Pond & Bridge',
        'Mini Theatre',
        'Library',
        'Yoga Deck',
        'Creche',
        'Indoor Games',
        'Senior Citizen Sitout',
        '24x7 Security',
        'CCTV',
        'Power Backup',
        'Landscaped Garden',
        'Visitor Parking',
        'Gated Community',
      ],
      units: [
        makeUnit('2 BHK Residences (Blocks G & H)', 2, 1650, 729, 0.85, 5150, 14, 6, [143, 120], 'Official Floor Plans'),
        makeUnit('3 BHK Residences (Blocks A, B, C & D)', 3, 2340, 1058, 1.24, 5300, 18, 5, [156, 149, 113], 'Official Floor Plans'),
        makeUnit('3 BHK Signature Wing (Block E)', 3, 2520, 1092, 1.48, 5870, 8, 2, [155, 149, 111], 'Official Floor Plans'),
      ],
      photos: [
        {
          url: 'https://ik.imagekit.io/urk2bcjrq/vinayak_courtyard//slider/entrance-fountain-1024x576.jpg',
          caption: 'Grand Entrance Plaza & Water Fountain',
          category: 'Exterior',
        },
        {
          url: 'https://ik.imagekit.io/urk2bcjrq/vinayak_courtyard//gallery/1024/entry-view-alt.jpg',
          caption: 'Arrival Drop-off & Architectural Elevation',
          category: 'Exterior',
        },
        {
          url: 'https://ik.imagekit.io/urk2bcjrq/vinayak_courtyard//gallery/1024/dusk-view.jpg',
          caption: 'Evening Elevation & Courtyard Lighting',
          category: 'Exterior',
        },
        {
          url: 'https://ik.imagekit.io/urk2bcjrq/vinayak_courtyard//gallery/1024/vinayak-courtyard-resort-living.webp',
          caption: 'Resort-Style Township Overview',
          category: 'Exterior',
        },
        {
          url: 'https://ik.imagekit.io/urk2bcjrq/vinayak_courtyard//slider/lily-pond.jpg',
          caption: '60,000 sq ft Tropical Courtyard & Lily Pond',
          category: 'Landscape',
        },
        {
          url: 'https://ik.imagekit.io/urk2bcjrq/vinayak_courtyard//gallery/1024/garden-view.jpg',
          caption: 'Central Landscaped Garden & Walkways',
          category: 'Landscape',
        },
        {
          url: 'https://ik.imagekit.io/urk2bcjrq/vinayak_courtyard//gallery/1024/garden-seating-deck.jpg',
          caption: 'Shaded Garden Seating Pavilion',
          category: 'Landscape',
        },
        {
          url: 'https://ik.imagekit.io/urk2bcjrq/vinayak_courtyard//gallery/1024/lake-alter.jpg',
          caption: 'Lotus Pond & Wooden Bridge Deck',
          category: 'Landscape',
        },
        {
          url: 'https://ik.imagekit.io/urk2bcjrq/vinayak_courtyard//gallery/1024/lake-seatting-deck.jpg',
          caption: 'Waterfront Lounge & Seating Deck',
          category: 'Landscape',
        },
        {
          url: 'https://ik.imagekit.io/urk2bcjrq/vinayak_courtyard//gallery/1024/terrace-view.jpg',
          caption: 'Sky Terrace & Leisure Deck',
          category: 'Amenities',
        },
        {
          url: 'https://ik.imagekit.io/urk2bcjrq/vinayak_courtyard//gallery/1024/gym.jpg',
          caption: 'Modern Air-Conditioned Gymnasium',
          category: 'Amenities',
        },
        {
          url: 'https://ik.imagekit.io/urk2bcjrq/vinayak_courtyard//gallery/1024/bedminton-court.jpg',
          caption: 'Dedicated Badminton Court',
          category: 'Amenities',
        },
        {
          url: 'https://ik.imagekit.io/urk2bcjrq/vinayak_courtyard//gallery/1024/basketball-view.jpg',
          caption: 'Outdoor Basketball Court',
          category: 'Amenities',
        },
        {
          url: 'https://ik.imagekit.io/urk2bcjrq/vinayak_courtyard//gallery/1024/skating-rink.jpg',
          caption: 'Kids Skating Rink & Track',
          category: 'Amenities',
        },
        {
          url: 'https://ik.imagekit.io/urk2bcjrq/vinayak_courtyard//gallery/1024/cricket-pitch.jpg',
          caption: 'Box Cricket & Practice Pitch',
          category: 'Amenities',
        },
        {
          url: 'https://ik.imagekit.io/urk2bcjrq/vinayak_courtyard//gallery/1024/yoga-and-zumba.jpg',
          caption: 'Yoga, Meditation & Zumba Studio',
          category: 'Amenities',
        },
        {
          url: 'https://ik.imagekit.io/urk2bcjrq/vinayak_courtyard//plans/3-bhk-unit-floor-plan-block-a-b-c-d.webp',
          caption: '3 BHK Unit Floor Plan — Blocks A, B, C & D',
          category: 'Floor Plans',
        },
        {
          url: 'https://ik.imagekit.io/urk2bcjrq/vinayak_courtyard//plans/3-bhk-unit-floor-plan-block-e.webp',
          caption: '3 BHK Unit Floor Plan — Block E',
          category: 'Floor Plans',
        },
        {
          url: 'https://ik.imagekit.io/urk2bcjrq/vinayak_courtyard//plans/2-bhk-unit-floor-plan-block-g-h.webp',
          caption: '2 BHK Unit Floor Plan — Blocks G & H',
          category: 'Floor Plans',
        },
        {
          url: 'https://ik.imagekit.io/urk2bcjrq/vinayak_courtyard//plans/typical_floor_plan.webp',
          caption: 'Typical Floor Plan (Floors 1 to 7 · Blocks A–E, G–H)',
          category: 'Floor Plans',
        },
        {
          url: 'https://ik.imagekit.io/urk2bcjrq/vinayak_courtyard//plans/ground_floor_plan.webp',
          caption: 'Master Ground Floor & Amenity Layout (+ Block I Shops)',
          category: 'Floor Plans',
        },
        {
          url: 'https://ik.imagekit.io/urk2bcjrq/vinayak_courtyard//plans/eight_floor_plan.webp',
          caption: '8th Floor Penthouse Terrace Plan',
          category: 'Floor Plans',
        },
      ],
      youtubeId: 'OBADcBwWxmk',
      uploadedVideoDataUrl: null,
      uploadedVideoName: null,
      documents: [],
      residentScores: makeRatings(4.6, 0.2, 0.3),
      reviews: [
        {
          author: 'Official Floor Plan Breakdown',
          role: 'OC Received',
          date: '2025',
          text: '7 residential towers (Blocks A–D & E: 150 × 3 BHK; Blocks G–H: 60 × 2 BHK — 210 residences total including 14 penthouses on Floor 8) + 11 retail shops in Commercial Block I. 60,000 sq ft central courtyard.',
        },
      ],
      officialSite: 'https://vinayakcourtyard.com/',
      officialBrochureUrl: 'https://www.vinayakcourtyard.com/layouts',
      briefOverview:
        'Ready-to-move resort-style 2 & 3 BHK residences directly opposite GNLU & steps from PDPU Metro, anchored by a 60,000 sq ft tropical central courtyard.',
      description:
        'Ready-to-move resort-style 2 & 3 BHK residential community by Whiteswan Buildcon & Dev Vinayak Group on PDPU Road directly opposite GNLU University, Gandhinagar. Comprises 7 residential towers (Blocks A, B, C, D & E for 3 BHK; Blocks G & H for 2 BHK — 210 residences across 8 floors) + Commercial Block I (11 shops), 60,000 sq ft tropical central courtyard, lotus pond, mini theatre, and 50+ amenities.',
    },
    {
      id: 'the-palace-pdpu-road',
      name: 'The Palace',
      developer: 'Polaris Group & Sunwoods Group',
      locality: 'Royal Street, PDPU Road, Koba',
      zone: 'Gandhinagar',
      address: 'Royal Street, Nr. GIFT City, PDEU / PDPU Road, Koba–Raysan, Gandhinagar 382421',
      lat: 23.15502,
      lon: 72.65474,
      customFootprints: [
        [[72.654574, 23.155364], [72.654780, 23.155240], [72.654567, 23.154963], [72.654355, 23.155093], [72.654574, 23.155364]],
        [[72.655020, 23.155152], [72.655197, 23.155054], [72.654997, 23.154797], [72.654833, 23.154892], [72.655020, 23.155152]],
      ],
      type: 'apartment',
      association: 'builder',
      available: true,
      hasExplainerVideo: true,
      showUnitAvailability: false,
      verification: 'verified',
      towers: 2,
      floors: 20,
      totalUnits: 102,
      acres: 1.79,
      ready: false,
      possessionYear: 2028,
      reraId: 'PR/GJ/GANDHINAGAR/GANDHINAGAR/Others/RAA11816/220523',
      rating: 4.8,
      ratingCount: 21,
      reviewCount: 9,
      localityYield: '2.2%',
      amenities: [
        'Clubhouse',
        'Pool',
        'Gym',
        'Banquet Hall',
        'Private Elevator / Foyer',
        'Basketball Court',
        'Jogging track',
        'Indoor Games',
        'Kids play',
        'Senior Citizen Sitout',
        'Landscaped Garden',
        '24x7 Security',
        'CCTV',
        'Power Backup',
        'Rain Water Harvesting',
        'Fire Safety',
        'Visitor Parking',
        'Gated Community',
      ],
      units: [
        makeUnit('4 BHK Royal Residence (Tower A)', 4, 5310, 2950, 2.75, 5180, 12, 0, null, 'GujRERA / Official'),
        makeUnit('5 BHK Sky Villa (Tower B)', 5, 6057, 3672, 3.32, 5480, 8, 0, null, 'GujRERA / Official'),
      ],
      photos: [
        {
          url: 'https://ik.imagekit.io/lda6uqcdt9/thepalace/homepage/intro.jpg',
          caption: 'Classical Roman-Inspired Twin Tower Elevation',
          category: 'Exterior',
        },
        {
          url: 'https://ik.imagekit.io/lda6uqcdt9/thepalace/homepage/bg23.jpg',
          caption: '20-Storey Twin Towers · Royal Street, PDPU Road',
          category: 'Exterior',
        },
        {
          url: 'https://ik.imagekit.io/lda6uqcdt9/thepalace/homepage/bg24.jpg',
          caption: '22-ft Double-Height Living & Sky Decks',
          category: 'Exterior',
        },
        {
          url: 'https://ik.imagekit.io/lda6uqcdt9/thepalace/homepage/pano21.jpg',
          caption: 'Panoramic Skyline View Facing GIFT City',
          category: 'Exterior',
        },
        {
          url: 'https://ik.imagekit.io/lda6uqcdt9/thepalace/gallery/architecture.jpg',
          caption: 'Classical Facade & Grand Entrance Columns',
          category: 'Exterior',
        },
        {
          url: 'https://ik.imagekit.io/lda6uqcdt9/thepalace/gallery/interior.jpg',
          caption: 'Double-Height Living Room & Private Foyer',
          category: 'Interiors',
        },
        {
          url: 'https://ik.imagekit.io/lda6uqcdt9/thepalace/gallery/amenities.jpg',
          caption: 'Podium Lifestyle Deck & Central Greens',
          category: 'Amenities',
        },
        {
          url: 'https://ik.imagekit.io/lda6uqcdt9/thepalace/plan/general.jpg',
          caption: 'Master Layout & Typical Floor Distribution',
          category: 'Floor Plans',
        },
        {
          url: 'https://ik.imagekit.io/lda6uqcdt9/thepalace/plan/4bhk.jpg',
          caption: '4 BHK Royal Residence Floor Plan (5,310 SBA)',
          category: 'Floor Plans',
        },
        {
          url: 'https://ik.imagekit.io/lda6uqcdt9/thepalace/plan/5bhk.jpg',
          caption: '5 BHK Grand Floor Plan (6,057 SBA)',
          category: 'Floor Plans',
        },
        {
          url: 'https://ik.imagekit.io/lda6uqcdt9/thepalace/plan/5bhk-skyvilla.jpg',
          caption: '5 BHK Royal Sky Villa Duplex Plan',
          category: 'Floor Plans',
        },
        {
          url: 'https://ik.imagekit.io/lda6uqcdt9/thepalace/gallery/gallery27.jpg',
          caption: 'Swimming Pool & Poolside Deck',
          category: 'Amenities',
        },
        {
          url: 'https://ik.imagekit.io/lda6uqcdt9/thepalace/gallery/gallery6.jpg',
          caption: 'Clubhouse Lounge & Reception',
          category: 'Amenities',
        },
        {
          url: 'https://ik.imagekit.io/lda6uqcdt9/thepalace/gallery/gallery8.jpg',
          caption: 'Royal Banquet & Celebration Hall',
          category: 'Amenities',
        },
        {
          url: 'https://ik.imagekit.io/lda6uqcdt9/thepalace/gallery/gallery10.jpg',
          caption: 'Fitness Center & Gym Studio',
          category: 'Amenities',
        },
        {
          url: 'https://ik.imagekit.io/lda6uqcdt9/thepalace/gallery/gallery12.jpg',
          caption: 'Indoor Games & Recreation Lounge',
          category: 'Amenities',
        },
        {
          url: 'https://ik.imagekit.io/lda6uqcdt9/thepalace/gallery/gallery14.jpg',
          caption: 'Landscaped Podium Sit-outs',
          category: 'Amenities',
        },
        {
          url: 'https://ik.imagekit.io/lda6uqcdt9/thepalace/gallery/gallery16.jpg',
          caption: 'Sports & Basketball Court',
          category: 'Amenities',
        },
        {
          url: 'https://ik.imagekit.io/lda6uqcdt9/thepalace/gallery/gallery18.jpg',
          caption: 'Children Play Park & Podium Greens',
          category: 'Amenities',
        },
        {
          url: 'https://ik.imagekit.io/lda6uqcdt9/thepalace/gallery/gallery21.jpg',
          caption: 'Grand 33-ft Entrance Lobby',
          category: 'Interiors',
        },
        {
          url: 'https://ik.imagekit.io/lda6uqcdt9/thepalace/gallery/gallery24.jpg',
          caption: 'Luxury Suite & Master Bedroom Concept',
          category: 'Interiors',
        },
      ],
      youtubeId: 'cm5HSLWe5Hw',
      uploadedVideoDataUrl: null,
      uploadedVideoName: null,
      documents: [],
      residentScores: makeRatings(4.7, 0.1, 0.2),
      reviews: [
        {
          author: 'Architecture & Layout Brief',
          role: 'GujRERA RAA11816',
          date: '2025',
          text: 'Located between GNLU Metro and PDPU Campus on Royal Street off PDPU Road. Low-density 102-unit twin towers with 33-ft foyer, 22-ft double-height living spaces, private elevators, and 3–4 car parks.',
        },
      ],
      officialSite: 'https://thepalaceluxury.in/',
      officialBrochureUrl: 'https://www.polarisgroup.in/the-palace/documents.html',
      briefOverview:
        'Low-density twin 20-storey high-rises featuring 4 & 5 BHK residences with 22-ft double-height living rooms, private lift foyers, and skyline views toward GIFT City.',
      description:
        'Ultra-luxury 4 & 5 BHK apartments and Royal Sky Villas by Polaris Sunwoods Developers LLP on Royal Street off PDPU Road, Gandhinagar. Low-density 2-tower high-rise (102 units, 70% open space, March 2028 expected possession) featuring 22-ft double-height living rooms, private lift foyers, and classical Roman-inspired architecture.',
    },
    {
      id: 'splendora-1-iscon-ambli',
      name: 'Splendora 1',
      developer: 'Sahastra Group (KVR Showcase)',
      locality: 'Iscon–Ambli Road (Behind D-Mart), Ambli',
      zone: 'Ahmedabad',
      address: 'Splendora-1, Behind D-Mart Ambli (City Gold Mall), 18m T.P.S. Road, Moje Ambli, Ahmedabad 380058',
      lat: 23.029036,
      lon: 72.479292,
      customFootprints: [
        // Block B (South Tower — behind D-Mart Ambli)
        [[72.47890, 23.02898], [72.47916, 23.02892], [72.47920, 23.02875], [72.47894, 23.02881], [72.47890, 23.02898]],
        // Block A (North Tower)
        [[72.47899, 23.02932], [72.47925, 23.02926], [72.47929, 23.02909], [72.47903, 23.02915], [72.47899, 23.02932]],
      ],
      type: 'apartment',
      association: 'builder',
      available: true,
      hasExplainerVideo: true,
      showUnitAvailability: true,
      verification: 'verified',
      towers: 2,
      floors: 21,
      totalUnits: 164,
      acres: 0.95,
      ready: false,
      possessionYear: 2029,
      reraId: 'PR/GJ/AHMEDABAD/DASKROI/Ahmedabad Municipal Corporation/RAA14673/130125/311229',
      rating: 4.6,
      ratingCount: 19,
      reviewCount: 7,
      localityYield: '2.7%',
      amenities: [
        'Clubhouse',
        'Pool',
        'Gym',
        'Kids play',
        'Basketball Court',
        'Skating Rink',
        'Volleyball Court',
        'Mini Theatre',
        'Library',
        'Banquet Hall',
        'Gazebo & Lounge',
        'Party Lawn',
        'Yoga Deck',
        'Indoor Games',
        'Senior Citizen Sitout',
        'Landscaped Garden',
        '24x7 Security',
        'CCTV',
        'Power Backup',
        'Rain Water Harvesting',
        'Fire Safety',
        'Visitor Parking',
        'EV Charging',
        'Solar Power',
        'Gated Community',
      ],
      units: [
        makeUnit(
          '3 BHK · Block B East (R3 Facing)',
          3,
          2475,
          1185,
          1.75,
          7070,
          8,
          0,
          [187, 154, 143],
          'GujRERA Block B Plans',
          'Block B Available · East Facing (x01/x02) · R3 Open Green & Ambli Lake Facing'
        ),
        makeUnit(
          '3 BHK · Block B West (Vakil Bridge Facing)',
          3,
          2475,
          1185,
          1.71,
          6909,
          8,
          0,
          [187, 154, 143],
          'GujRERA Block B Plans',
          'Block B Available · West Facing (x03/x04) · Vakil Saheb Bridge & SP Ring Rd Facing'
        ),
      ],
      photos: [
        {
          url: './assets/splendora-1/elevation-hero.jpg',
          caption: 'Twin 21-Storey Elevation · Iscon–Ambli Road',
          category: 'Exterior',
        },
        {
          url: './assets/splendora-1/elevation-twin-towers.jpg',
          caption: 'Block A & Block B Front Architectural Elevation',
          category: 'Exterior',
        },
        {
          url: './assets/splendora-1/entrance-gate.jpg',
          caption: 'Grand Entrance Gate & Security Cabin · 18m TP Rd',
          category: 'Exterior',
        },
        {
          url: './assets/splendora-1/construction-site.jpg',
          caption: 'Active Site Construction Progress (Ambli)',
          category: 'Exterior',
        },
        {
          url: './assets/splendora-1/landscape-seat-chill.jpg',
          caption: 'Seat & Chill Landscaped Podium Garden',
          category: 'Landscape',
        },
        {
          url: './assets/splendora-1/interior-living.jpg',
          caption: '3 BHK Living & Dining Concept (11\'8" × 18\'0" Living)',
          category: 'Interiors',
        },
        {
          url: './assets/splendora-1/amenity-theatre.jpg',
          caption: 'Private Residents Home Theatre · 35+ Lifestyle Amenities',
          category: 'Amenities',
        },
        {
          url: './assets/splendora-1/plan-block-b-3bhk.jpg',
          caption: '3 BHK Block B Unit Floor Plan (110.07 sq m / 1,185 sq ft RERA Carpet)',
          category: 'Floor Plans',
        },
        {
          url: './assets/splendora-1/plan-typical-floor.jpg',
          caption: 'Typical Floor Plan · Block B East (x01/x02) & West (x03/x04)',
          category: 'Floor Plans',
        },
        {
          url: './assets/splendora-1/plan-first-floor.jpg',
          caption: '1st Floor Podium Plan (Blocks B & A)',
          category: 'Floor Plans',
        },
        {
          url: './assets/splendora-1/plan-site-layout.jpg',
          caption: 'Master Site Layout Plan · 18m TP Rd, R3 Frontage & D-Mart Side',
          category: 'Floor Plans',
        },
      ],
      youtubeId: 'CKjdkbVKpyg',
      uploadedVideoDataUrl: null,
      uploadedVideoName: null,
      documents: [
        {
          name: 'Splendora 1 Official Brochure (GujRERA).pdf',
          size: 7970000,
          url: './assets/splendora-1-rera-brochure.pdf',
        },
        {
          name: 'KVR - Splendora 1 Amenities Brochure.pdf',
          size: 2587454,
          url: './assets/splendora-1-amenities.pdf',
        },
      ],
      residentScores: makeRatings(4.6, 0.2, 0.1),
      reviews: [
        {
          author: 'Block B Inventory Brief',
          role: 'East–West Facing Units · RAA14673',
          date: '2026',
          text: 'Available units are in Block B (South tower directly behind D-Mart Ambli). Every floor offers East-facing units (x01/x02 overlooking 18m TP Road, R3 open green zone & Ambli Lake) and West-facing units (x03/x04 overlooking Vakil Saheb Bridge & SP Ring Road). 2-level cellar + hollow plinth parking (494 bays) & 3 lifts per tower.',
        },
      ],
      officialSite: 'https://www.sahastragroup.in/projects/1',
      officialBrochureUrl: './assets/splendora-1-rera-brochure.pdf',
      briefOverview:
        'Available 3 BHK units in Block B (2,475 sq ft / 275 Sq. Yd) featuring East–West orientations with both R3 Green Zone / Ambli Lake facing and Vakil Saheb Bridge facing options behind D-Mart, Iscon–Ambli.',
      description:
        'Twin 21-storey 3 BHK residential towers (4,579 Sq. Yd plot, 164 residences, 2-level cellar + hollow plinth parking with 494 bays, 3 lifts per block) on 18m TP Road behind D-Mart, Iscon–Ambli, Ahmedabad. Active inventory in Block B covers both East–West orientations: East-facing R3 open green zone & Ambli Lake view units (x01/x02) and West-facing D-Mart / Vakil Saheb Bridge & SP Ring Road view units (x03/x04). Expected possession Dec 2029 (GujRERA RAA14673).',
    },
    {
      id: 'tremont-terra-gota',
      name: 'Tremont Terra',
      developer: 'Tremont Group · Architect: Mansi Shah',
      locality: 'Nr. Boxpark, SG Highway, Gota',
      zone: 'Ahmedabad',
      address: 'Survey No. 79/1/2, TPS No. 57, Nr. Boxpark, Sarkhej–Gandhinagar Highway (NH 147), Gota–Chharodi, Ahmedabad 382481',
      lat: 23.110696,
      lon: 72.533471,
      customFootprints: [
        // Tower A (West/NW Tower) & Tower B (East/SE Tower) aligned along SG Highway / TPS 57 plot
        { height: 122, ring: [[72.53310, 23.11088], [72.53340, 23.11082], [72.53334, 23.11056], [72.53304, 23.11062], [72.53310, 23.11088]] },
        { height: 122, ring: [[72.53352, 23.11079], [72.53380, 23.11073], [72.53374, 23.11047], [72.53346, 23.11053], [72.53352, 23.11079]] },
      ],
      type: 'apartment',
      association: 'builder',
      available: true,
      hasExplainerVideo: true,
      showUnitAvailability: false,
      verification: 'verified',
      towers: 2,
      floors: 33,
      totalUnits: 182,
      acres: 1.65,
      ready: false,
      possessionYear: 2027,
      reraId: 'PR/GJ/AHMEDABAD/AHMEDABAD CITY/Ahmedabad Municipal Corporation/RAA15698/180825/311235',
      rating: 4.8,
      ratingCount: 24,
      reviewCount: 8,
      localityYield: '2.5%',
      amenities: [
        'Sky Lounge',
        'Clubhouse',
        'Pool',
        'Gym',
        'Private Elevator / Foyer',
        'Banquet Hall',
        'Kids play',
        'Jogging track',
        'Landscaped Garden',
        'Indoor Games',
        'Mini Theatre',
        'Yoga Deck',
        'Senior Citizen Sitout',
        '24x7 Security',
        'CCTV',
        'Power Backup',
        'Rain Water Harvesting',
        'Fire Safety',
        'Visitor Parking',
        'EV Charging',
        'Gated Community',
      ],
      units: [
        makeUnit(
          '4 BHK · Tower B (3,700 sq ft SBA)',
          4,
          3700,
          1559,
          2.16,
          5850,
          10,
          0,
          [206, 192, 165, 148],
          'Official Fact Sheet & Plans'
        ),
        makeUnit(
          '4 BHK · Tower A (4,100 sq ft SBA)',
          4,
          4100,
          1713,
          2.40,
          5850,
          12,
          0,
          [216, 175, 143, 180],
          'Official Fact Sheet & Plans'
        ),
        makeUnit(
          '5 BHK Duplex Penthouse · Tower B',
          5,
          6470,
          2662,
          3.78,
          5850,
          2,
          0,
          [192, 176, 148, 192, 176],
          'Official Fact Sheet & Plans'
        ),
        makeUnit(
          '5 BHK Duplex Penthouse · Tower A',
          5,
          6750,
          2960,
          3.95,
          5850,
          2,
          0,
          [192, 176, 148, 192, 176],
          'Official Fact Sheet & Plans'
        ),
      ],
      photos: [
        {
          url: './assets/tremont-terra/elevation-twin-towers.jpg',
          caption: 'Twin 33-Storey Iconic Towers · SG Highway, Nr. Boxpark',
          category: 'Exterior',
        },
        {
          url: './assets/tremont-terra/fact-sheet.jpg',
          caption: 'Official Fact Sheet · 33 Storeys, 182 Units, Tower A & B Specs',
          category: 'Exterior',
        },
        {
          url: './assets/tremont-terra/usp-sheet.jpg',
          caption: 'USPs · Personal Lift & Foyer, 70% Open Space, 33rd Floor Sky Lounge',
          category: 'Exterior',
        },
        {
          url: './assets/tremont-terra/sky-lounge-landscape.jpg',
          caption: '33rd Floor Rooftop Sky Lounge & SG Highway Skyline',
          category: 'Amenities',
        },
        {
          url: './assets/tremont-terra/interior-living.jpg',
          caption: '4 BHK Grand Living & Dining Room (11\' Ceiling Height)',
          category: 'Interiors',
        },
        {
          url: './assets/tremont-terra/interior-balcony.jpg',
          caption: 'Expansive Deck Balcony & Open Views',
          category: 'Interiors',
        },
        {
          url: './assets/tremont-terra/plan-4bhk-3700.jpg',
          caption: '4 BHK Floor Plan · Tower B (3,700 sq ft SBA / 1,559 sq ft RERA Carpet)',
          category: 'Floor Plans',
        },
        {
          url: './assets/tremont-terra/plan-4bhk-4100.jpg',
          caption: '4 BHK Floor Plan · Tower A (4,100 sq ft SBA / 1,713 sq ft RERA Carpet)',
          category: 'Floor Plans',
        },
        {
          url: './assets/tremont-terra/plan-5bhk-penthouse-lower.jpg',
          caption: '5 BHK Duplex Penthouse Floor Plan · Lower Level',
          category: 'Floor Plans',
        },
        {
          url: './assets/tremont-terra/plan-5bhk-penthouse-upper.jpg',
          caption: '5 BHK Duplex Penthouse Floor Plan · Upper Terrace Level',
          category: 'Floor Plans',
        },
        {
          url: './assets/tremont-terra/plan-master-layout.jpg',
          caption: 'Master Site Layout Plan · 8,000 Sq. Yd Plot, 70% Open Space',
          category: 'Floor Plans',
        },
        {
          url: './assets/tremont-terra/plan-location-map.jpg',
          caption: 'Location Map · SG Highway Frontage Nr. Boxpark',
          category: 'Floor Plans',
        },
      ],
      youtubeId: '_ga2Y-scHvI',
      uploadedVideoDataUrl: null,
      uploadedVideoName: null,
      documents: [
        {
          name: 'Tremont Terra Brochure.pdf',
          size: 21494794,
          url: './assets/tremont-terra-brochure.pdf',
        },
      ],
      residentScores: makeRatings(4.8, 0.2, 0.2),
      reviews: [
        {
          author: 'Architecture & Specs Brief',
          role: 'Mansi Shah Architects · RAA15698',
          date: '2026',
          text: '8,000 Sq. Yd plot with 75m frontage on 36m SG Highway road (R2 Zone) near Boxpark, Gota. Purely residential 33-storey twin towers (182 units total: Tower A 4 units/floor, Tower B 2 units/floor) with private lift & foyer for each flat, no common walls, 11-ft ceiling height, 3-level basement with 3 car parks per unit, and 33rd-floor Sky Lounge.',
        },
      ],
      officialSite: 'https://tremontinfra.com/',
      officialBrochureUrl: './assets/tremont-terra-brochure.pdf',
      briefOverview:
        '33-storey ultra-luxury all-4 BHK & 5 BHK Duplex Penthouse twin towers (~8,000 Sq. Yd, 70% open space) right off SG Highway near Boxpark, with private lifts, no common walls & 33rd-floor Sky Lounge.',
      description:
        'Purely residential iconic twin 33-storey towers by Tremont Group (designed by Mansi Shah Architects) on ~8,000 Sq. Yd with 75m frontage off 36m SG Highway near Boxpark, Gota–Chharodi. Features 182 exclusive residences (Tower B 3,700 sq ft SBA @ 2 units/floor; Tower A 4,100 sq ft SBA @ 4 units/floor; 5 BHK Duplex Penthouses 6,470–6,750 sq ft + private terrace), personal lift + foyer per home, 11-ft floor height, 3 basement levels (3 reserved car parks each), 30+ lifestyle amenities & 33rd-floor Sky Lounge. Target possession Mid 2027 (42 months; GujRERA RAA15698).',
    },
    {
      id: 'aristo-aatmantan-gota',
      name: 'Aristo Aatmantan',
      developer: 'Shankus–Aristo Lifespaces · Design: 99 Studio',
      locality: 'Iconic Rd, SG Highway, Gota',
      zone: 'Ahmedabad',
      address: 'Aristo The Opus & Aatmantan, Next to Rangat Green Memories, SG Highway (NH 147), Gota, Ahmedabad 382481',
      lat: 23.106444,
      lon: 72.534568,
      customFootprints: [
        { height: 112, ring: [[72.53450, 23.10648], [72.53478, 23.10642], [72.53473, 23.10618], [72.53445, 23.10624], [72.53450, 23.10648]] },
        { height: 112, ring: [[72.53495, 23.10642], [72.53523, 23.10636], [72.53518, 23.10612], [72.53490, 23.10618], [72.53495, 23.10642]] },
        { height: 112, ring: [[72.53540, 23.10635], [72.53568, 23.10629], [72.53563, 23.10605], [72.53535, 23.10611], [72.53540, 23.10635]] },
      ],
      type: 'apartment',
      association: 'builder',
      available: true,
      hasExplainerVideo: true,
      showUnitAvailability: true,
      verification: 'verified',
      towers: 3,
      floors: 32,
      totalUnits: 248,
      acres: 3.31,
      ready: false,
      possessionYear: 2027,
      reraId: 'PR/GJ/AHMEDABAD/AHMEDABAD CITY/Ahmedabad Municipal Corporation/MAA13756/010724/311228',
      rating: 4.8,
      ratingCount: 31,
      reviewCount: 11,
      localityYield: '2.6%',
      amenities: [
        'Clubhouse',
        'Pool',
        'Gym',
        'Private Elevator / Foyer',
        'Banquet Hall',
        'Kids play',
        'Jogging track',
        'Landscaped Garden',
        'Indoor Games',
        'Mini Theatre',
        'Library',
        'Yoga Deck',
        'Senior Citizen Sitout',
        '24x7 Security',
        'CCTV',
        'Power Backup',
        'Rain Water Harvesting',
        'Fire Safety',
        'Visitor Parking',
        'EV Charging',
        'Gated Community',
      ],
      units: [
        makeUnit(
          '4 BHK · 3,294 sq ft',
          4,
          3294,
          1581,
          2.14,
          6500,
          10,
          0,
          [192, 176, 154, 143],
          'Factsheet & GujRERA Plans',
          'Available in 3,294 sq ft (366 Sq. Yd)'
        ),
        makeUnit(
          '4 BHK · 4,455 sq ft',
          4,
          4455,
          2138,
          2.90,
          6509,
          8,
          0,
          [216, 187, 165, 154],
          'Factsheet & GujRERA Plans',
          'Available in 4,455 sq ft (495 Sq. Yd)'
        ),
        makeUnit(
          '4 BHK · 5,103 sq ft',
          4,
          5103,
          2449,
          3.32,
          6506,
          6,
          0,
          [228, 198, 176, 165],
          'Factsheet & GujRERA Plans',
          'Available in 5,103 sq ft (567 Sq. Yd)'
        ),
      ],
      photos: [
        {
          url: './assets/aristo-aatmantan/elevation-official.jpg',
          caption: 'Three 32-Storey Iconic Towers · SG Highway, Gota',
          category: 'Exterior',
        },
        {
          url: './assets/aristo-aatmantan/cam-exterior.jpg',
          caption: 'Aerial Perspective · SG Highway Frontage (180+140 Ft)',
          category: 'Exterior',
        },
        {
          url: './assets/aristo-aatmantan/elevation-towers.jpg',
          caption: 'Full Elevation · Shankus–Aristo Lifespaces',
          category: 'Exterior',
        },
        {
          url: './assets/aristo-aatmantan/amenities-podium.jpg',
          caption: 'Duplex Floor Lobby & Amenity Podium (3294 / 4455 / 5103)',
          category: 'Amenities',
        },
        {
          url: './assets/aristo-aatmantan/interior-luxe.jpg',
          caption: 'Double-Height Living Room & Luxury Master Suite (11\'2" Ceiling)',
          category: 'Interiors',
        },
        {
          url: './assets/aristo-aatmantan/plan-3294.jpg',
          caption: '4 BHK Isometric Floor Plan · 3,294 sq ft (366 Sq. Yd)',
          category: 'Floor Plans',
        },
        {
          url: './assets/aristo-aatmantan/plan-4455.jpg',
          caption: '4 BHK Isometric Floor Plan · 4,455 sq ft (495 Sq. Yd)',
          category: 'Floor Plans',
        },
        {
          url: './assets/aristo-aatmantan/plan-5103.jpg',
          caption: '4 BHK Isometric Floor Plan · 5,103 sq ft (567 Sq. Yd)',
          category: 'Floor Plans',
        },
        {
          url: './assets/aristo-aatmantan/plan-3294-2d.jpg',
          caption: '4 BHK Cluster CAD Plan · 3,294 sq ft (GujRERA)',
          category: 'Floor Plans',
        },
        {
          url: './assets/aristo-aatmantan/plan-4455-2d.jpg',
          caption: '4 BHK 2D Plan · 4,455 sq ft Variant',
          category: 'Floor Plans',
        },
        {
          url: './assets/aristo-aatmantan/plan-5103-2d.jpg',
          caption: '4 BHK 2D Plan · 5,103 sq ft Variant',
          category: 'Floor Plans',
        },
      ],
      youtubeId: 'TmF6BGSCT74',
      uploadedVideoDataUrl: null,
      uploadedVideoName: null,
      documents: [
        {
          name: 'KVR Aatmantan Factsheet & Brochure.pdf',
          size: 37067110,
          url: './assets/aristo-aatmantan-factsheet.pdf',
        },
      ],
      residentScores: makeRatings(4.8, 0.2, 0.2),
      reviews: [
        {
          author: 'Architecture & Inventory Brief',
          role: '99 Studio · R2 Zone · MAA13756',
          date: '2026',
          text: '16,000 Sq. Yd flagship corner plot with 180+140 ft frontage on 80m Road + SG Highway, Gota. 3 towers of 32 storeys (248 all-4 BHK units, 2–3 units/floor, 11\'2" ceiling height, 3 basement parking levels with 3 bays/unit). Units available across all 3 sizes: 3,294, 4,455 & 5,103 sq ft.',
        },
      ],
      officialSite: 'https://www.shankusaristo.com/aatmantan',
      officialBrochureUrl: './assets/aristo-aatmantan-factsheet.pdf',
      briefOverview:
        '32-storey 3-tower all-4 BHK flagship by Shankus–Aristo Lifespaces & 99 Studio (~16,000 Sq. Yd on SG Highway, Gota). Units available across all 3 signature sizes: 3,294, 4,455 & 5,103 sq ft.',
      description:
        'Iconic 32-storey, 3-tower luxury residential landmark by Shankus–Aristo Lifespaces (designed by 99 Studio) spanning ~16,000 Sq. Yd with 180+140 ft dual frontage on 80m Road & SG Highway, Gota. Features 248 all-4 BHK residences (2–3 flats per floor), 11\'2" slab height, private personal lifts, double-height living concepts, 3 basement levels (3 car parks included), and 48% SBU efficiency. Inventory available in all 3 sizes: 3,294, 4,455 & 5,103 sq ft. Target possession Mid 2027 (GujRERA MAA13756).',
    },
    {
      id: 'survey-413-bavaliary-dholera',
      name: 'Survey No. 413 · 24 Bigha Land',
      developer: 'Longview Capital Land Mandate',
      locality: 'Village Bavaliary (TP 6A), Dholera SIR',
      zone: 'Dholera SIR',
      address: 'Survey No. 413 (TP 6A · Airport City & CFS Hub Sector), Village Bavaliyari, Taluka Dholera, Ahmedabad District, Gujarat 382455',
      lat: 22.0752,
      lon: 72.117202,
      mapPinUrl: 'https://goo.gl/maps/27xLH7TjwLHKpoWs7?g_st=awb',
      bigha: 24,
      tpScheme: 'TP 6A · Airport City & CFS Hub',
      customFootprints: [
        // ~24 Bigha (~9.6 Acres) bulk land parcel polygon near Bavaliary / NH-751 Expressway
        { height: 3, ring: [[72.11625, 22.07605], [72.11815, 22.07605], [72.11815, 22.07435], [72.11625, 22.07435], [72.11625, 22.07605]] },
      ],
      type: 'plot',
      association: 'exclusive',
      available: true,
      hasExplainerVideo: true,
      showUnitAvailability: true,
      verification: 'verified',
      towers: 1,
      floors: 1,
      totalUnits: 1,
      acres: 9.6,
      ready: true,
      possessionYear: 2026,
      reraId: 'TP 6A · Survey 413 (AnyROR Village Code 068)',
      rating: 4.7,
      ratingCount: 14,
      reviewCount: 4,
      localityYield: 'Land Banking',
      amenities: [
        'Gated Community',
      ],
      units: [
        makeUnit(
          '24 Bigha Land Parcel',
          0,
          418176,
          418176,
          0,
          0,
          1,
          0,
          null,
          'TP 6A / AnyROR Bavaliyari',
          'Available · 24 Bigha (~46,464 Sq. Yd) · Price on Request (Direct Mandate)'
        ),
      ],
      photos: [
        {
          url: './assets/bavaliary-413/satellite-bavaliary.jpg',
          caption: 'Satellite View · Village Bavaliary (Dholera SIR) Parcel Vicinity',
          category: 'Exterior',
        },
        {
          url: './assets/bavaliary-413/corridor-nh751-dholera.jpg',
          caption: 'Ahmedabad–Dholera Expressway (NH 751) & Adhelai Connectivity',
          category: 'Exterior',
        },
        {
          url: './assets/bavaliary-413/tp6a-survey-413-plan.jpg',
          caption: 'Dholera SIR TP 6A Cadastral Plan · Survey No. 413 (DGDCR)',
          category: 'Floor Plans',
        },
      ],
      youtubeId: null,
      uploadedVideoDataUrl: null,
      uploadedVideoName: null,
      documents: [],
      residentScores: makeRatings(4.7, 0.0, 0.3),
      reviews: [
        {
          author: 'DSIRDA / TP 6A Land Brief',
          role: 'Survey No. 413 · Village Bavaliyari (068)',
          date: '2026',
          text: '24 Bigha (~46,464 Sq. Yards / ~9.60 Acres at standard Gujarat revenue 1 Bigha = 1,936 Sq. Yd) land parcel at Survey No. 413, Village Bavaliyari (Dholera SIR). Mapped in DSIRDA TP 6 / TP 6A (Airport City & CFS Hub zone; verify exact FP boundaries & 7/12 AnyROR village code 068 with the shared Google Maps pin). Immediate access to Ahmedabad–Dholera Expressway (NH 751) near Adhelai (~10 km aerial to Activation Area, ~21 km to ABCD Building, ~37 km to Dholera Intl Airport).',
        },
      ],
      officialSite: 'https://dholeramap.com/village/bavaliyari/surveys',
      officialBrochureUrl: 'https://goo.gl/maps/27xLH7TjwLHKpoWs7?g_st=awb',
      briefOverview:
        '24 Bigha (~46,464 Sq. Yd / ~9.60 Acres) bulk investment land parcel at Survey No. 413, Village Bavaliary (TP 6A — Dholera SIR), right off Ahmedabad–Dholera Expressway (NH 751).',
      description:
        '24 Bigha (~46,464 Sq. Yards / ~4,18,176 sq ft / ~9.60 Acres at standard Gujarat 1 Bigha = 1,936 Sq. Yd) strategic land parcel at Survey No. 413, Village Bavaliyari, Dholera SIR (AnyROR Village Code 068). Falls under DSIRDA Town Planning Scheme TP 6 / TP 6A (Airport City & CFS Hub zone) immediately off Ahmedabad–Dholera Expressway (NH 751) near Adhelai. Pinned at Village Bavaliary with direct access to the shared Google Maps pin (`Shared Map Pin ↗`) for exact plot verification.',
    },
  ];

  function hydrateProperty(raw) {
    const nearest = {};
    const countsWithin1Km = {};

    for (const [cat, list] of Object.entries(REGION_POIS)) {
      let best = null;
      let bestKm = Infinity;
      let count1Km = 0;

      for (const poi of list) {
        const km = haversineKm(raw.lat, raw.lon, poi.lat, poi.lon);
        if (km <= 1.0) count1Km += 1;
        if (km < bestKm) {
          bestKm = km;
          best = { ...poi, km };
        }
      }
      nearest[cat] = best;
      countsWithin1Km[cat] = count1Km;
    }

    const rating = Number(raw.rating || 4.5);
    const residents10 = Number(((rating / 5) * 10).toFixed(1));
    const parkPts = nearest.park.km <= 0.5 ? 2.2 : nearest.park.km <= 1.2 ? 1.6 : 1.0;
    const transitPts = nearest.transit.km <= 1.5 ? 2.3 : nearest.transit.km <= 3.0 ? 1.6 : 0.9;
    const schoolPts = nearest.school.km <= 1.0 ? 2.0 : nearest.school.km <= 2.5 ? 1.4 : 0.8;
    const hospPts = nearest.hospital.km <= 2.0 ? 1.8 : nearest.hospital.km <= 4.0 ? 1.3 : 0.7;
    const mallPts = nearest.mall.km <= 1.5 ? 1.7 : nearest.mall.km <= 3.0 ? 1.2 : 0.7;
    const nearby10 = Number(Math.min(10, parkPts + transitPts + schoolPts + hospPts + mallPts).toFixed(1));

    const amCount = (raw.amenities || []).length;
    const amenity10 = Number(Math.min(10, 4.2 + (amCount / 16) * 5.8).toFixed(1));
    const overallScore = Number((residents10 * 0.5 + nearby10 * 0.3 + amenity10 * 0.2).toFixed(1));

    const units = raw.units || [];
    const saleListings = units.reduce((acc, u) => acc + (u.saleCount || 0), 0);
    const rentListings = units.reduce((acc, u) => acc + (u.rentCount || 0), 0);

    return {
      ...raw,
      available: raw.available !== false,
      showUnitAvailability: Boolean(raw.showUnitAvailability),
      officialBrochureUrl: raw.officialBrochureUrl || '',
      briefOverview: raw.briefOverview || raw.description || '',
      association: raw.association || 'builder',
      documents: raw.documents || [],
      photos: raw.photos || [],
      residentScores: raw.residentScores || makeRatings(rating),
      reviews: raw.reviews || [],
      nearest,
      countsWithin1Km,
      scoreBreakdown: {
        overall: overallScore,
        residents: residents10,
        nearby: nearby10,
        amenities: amenity10,
      },
      saleListings,
      rentListings,
    };
  }

  global.AppSeed = {
    SEED_PROPERTIES,
    LOCATION_PRESETS,
    REGION_POIS,
    CORRIDOR_ROADS,
    LOCALITY_RINGS,
    QUICK_AMENITIES,
    ALL_AMENITIES,
    hydrateProperty,
    makeUnit,
    makeRatings,
  };
})(window);
