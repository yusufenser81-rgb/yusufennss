import {
  ArenaId,
  ArenaSpec,
  ArrowSpec,
  BotDifficulty,
  BotProfile,
  BowSpec,
  LevelSpec,
  OutfitSpec,
  PlayerProgress,
  TrailSpec,
  WeatherId,
  WeatherSpec,
} from './types';

export const ARENAS: Record<ArenaId, ArenaSpec> = {
  forest: {
    id: 'forest',
    name: 'Orman Arenası',
    subtitle: 'Çam ormanları arasında doğal açık hava sahası',
    price: 0,
    unlockLevel: 1,
    skyTop: '#2c6fb8',
    skyBottom: '#a7d3ec',
    groundColor: '#3b6b34',
    groundSecondary: '#2d5427',
    fogColor: '#b5d6e6',
    allowedWeathers: ['sunny', 'cloudy', 'rainy', 'foggy'],
  },
  mountain: {
    id: 'mountain',
    name: 'Dağ Arenası',
    subtitle: 'Yüksek rakımlı kayalık vadi ve sert rüzgârlar',
    price: 350,
    unlockLevel: 3,
    skyTop: '#1f4f8a',
    skyBottom: '#9ec4df',
    groundColor: '#4c6444',
    groundSecondary: '#5f635b',
    fogColor: '#a8c2d6',
    allowedWeathers: ['sunny', 'cloudy', 'foggy', 'stormy'],
  },
  desert: {
    id: 'desert',
    name: 'Çöl Arenası',
    subtitle: 'Sıcak kum tepeleri ve kanyon ufku',
    price: 550,
    unlockLevel: 5,
    skyTop: '#3675b8',
    skyBottom: '#efd1a7',
    groundColor: '#c99e63',
    groundSecondary: '#ab7f46',
    fogColor: '#e4c79d',
    allowedWeathers: ['sunny', 'cloudy', 'stormy'],
  },
  snow: {
    id: 'snow',
    name: 'Kar Arenası',
    subtitle: 'Buzul sırtları ve kar yağışlı kış parkuru',
    price: 750,
    unlockLevel: 6,
    skyTop: '#3b648f',
    skyBottom: '#d7e6f2',
    groundColor: '#dce6ef',
    groundSecondary: '#b6cadc',
    fogColor: '#cfe0ee',
    allowedWeathers: ['snowy', 'cloudy', 'foggy', 'stormy'],
  },
  olympic: {
    id: 'olympic',
    name: 'Olimpik Stadyum',
    subtitle: 'Profesyonel uluslararası okçuluk arenası',
    price: 1100,
    unlockLevel: 7,
    skyTop: '#1b5399',
    skyBottom: '#93c5ea',
    groundColor: '#2e7d3c',
    groundSecondary: '#236630',
    fogColor: '#a4cce6',
    allowedWeathers: ['sunny', 'cloudy', 'rainy', 'stormy'],
  },
};

export const WEATHERS: Record<WeatherId, WeatherSpec> = {
  sunny: {
    id: 'sunny',
    name: 'Güneşli',
    description: 'Açık görüş ve standart uçuş koşulları',
    dragMultiplier: 1.0,
    windMultiplier: 1.0,
    gustiness: 0.08,
    fogDensity: 0.0022,
    ambientIntensity: 0.72,
    sunIntensity: 1.85,
    skyTint: '#ffffff',
  },
  cloudy: {
    id: 'cloudy',
    name: 'Bulutlu',
    description: 'Kapalı gökyüzü ve yumuşak ışık',
    dragMultiplier: 1.02,
    windMultiplier: 1.15,
    gustiness: 0.14,
    fogDensity: 0.0042,
    ambientIntensity: 0.62,
    sunIntensity: 1.05,
    skyTint: '#9fb0c2',
  },
  rainy: {
    id: 'rainy',
    name: 'Yağmurlu',
    description: 'Yağmur ok hızını hafifçe düşürür',
    dragMultiplier: 1.12,
    windMultiplier: 1.25,
    gustiness: 0.2,
    fogDensity: 0.0075,
    ambientIntensity: 0.52,
    sunIntensity: 0.75,
    skyTint: '#6c8094',
  },
  stormy: {
    id: 'stormy',
    name: 'Fırtınalı',
    description: 'Şiddetli ve ani yön değiştiren rüzgârlar',
    dragMultiplier: 1.18,
    windMultiplier: 1.65,
    gustiness: 0.45,
    fogDensity: 0.0095,
    ambientIntensity: 0.42,
    sunIntensity: 0.55,
    skyTint: '#48596b',
  },
  foggy: {
    id: 'foggy',
    name: 'Sisli',
    description: 'Uzak mesafede görüş azalır',
    dragMultiplier: 1.04,
    windMultiplier: 0.85,
    gustiness: 0.06,
    fogDensity: 0.0175,
    ambientIntensity: 0.65,
    sunIntensity: 0.7,
    skyTint: '#b8c4ce',
  },
  snowy: {
    id: 'snowy',
    name: 'Karlı',
    description: 'Yoğun kar yağışı ve soğuk hava direnci',
    dragMultiplier: 1.1,
    windMultiplier: 1.2,
    gustiness: 0.22,
    fogDensity: 0.0085,
    ambientIntensity: 0.75,
    sunIntensity: 0.9,
    skyTint: '#c9d9e8',
  },
};

export const LEVELS: LevelSpec[] = [
  {
    level: 1,
    name: 'Isınma Sahası',
    distance: 10,
    arena: 'forest',
    weather: 'sunny',
    targetScore: 18,
    botCount: 1,
    botPool: ['easy'],
    rewardGold: 120,
    rewardXp: 80,
  },
  {
    level: 2,
    name: 'Orman Rüzgârı',
    distance: 20,
    arena: 'forest',
    weather: 'cloudy',
    targetScore: 20,
    botCount: 1,
    botPool: ['easy'],
    rewardGold: 160,
    rewardXp: 110,
  },
  {
    level: 3,
    name: 'Vadi Geçidi',
    distance: 30,
    arena: 'mountain',
    weather: 'rainy',
    targetScore: 21,
    botCount: 1,
    botPool: ['medium'],
    rewardGold: 220,
    rewardXp: 150,
  },
  {
    level: 4,
    name: 'Sisli Zirve',
    distance: 40,
    arena: 'mountain',
    weather: 'foggy',
    targetScore: 22,
    botCount: 1,
    botPool: ['medium'],
    rewardGold: 280,
    rewardXp: 200,
  },
  {
    level: 5,
    name: 'Kanyon Fırtınası',
    distance: 50,
    arena: 'desert',
    weather: 'stormy',
    targetScore: 23,
    botCount: 1,
    botPool: ['hard'],
    rewardGold: 360,
    rewardXp: 260,
  },
  {
    level: 6,
    name: 'Kuzey Parkuru',
    distance: 70,
    arena: 'snow',
    weather: 'snowy',
    targetScore: 24,
    botCount: 1,
    botPool: ['hard'],
    rewardGold: 460,
    rewardXp: 340,
  },
  {
    level: 7,
    name: 'Olimpik Eleme',
    distance: 90,
    arena: 'olympic',
    weather: 'rainy',
    targetScore: 25,
    botCount: 1,
    botPool: ['pro'],
    rewardGold: 600,
    rewardXp: 440,
  },
  {
    level: 8,
    name: 'Büyük Şampiyona',
    distance: 100,
    arena: 'olympic',
    weather: 'stormy',
    targetScore: 26,
    botCount: 1,
    botPool: ['pro'],
    rewardGold: 850,
    rewardXp: 650,
  },
];

export const BOWS: BowSpec[] = [
  {
    id: 'wood_starter',
    name: 'Klasik Dişbudak Yay',
    description: 'Dengeli başlangıç yayı, doğal ahşap gövde.',
    price: 0,
    baseSpeed: 58,
    stability: 0.45,
    drawSpeed: 1.0,
    windCut: 0.05,
    primaryColor: '#7c4a26',
    accentColor: '#d9b583',
    style: 'wooden',
  },
  {
    id: 'carbon_olympic',
    name: 'Karbon Olimpik Yay',
    description: 'Yüksek denge ve temiz nişan kararlılığı.',
    price: 320,
    baseSpeed: 63,
    stability: 0.68,
    drawSpeed: 1.12,
    windCut: 0.14,
    primaryColor: '#1f2937',
    accentColor: '#38bdf8',
    style: 'recurve',
  },
  {
    id: 'windcutter_compound',
    name: 'Rüzgâr Kesici Makaralı',
    description: 'Yüksek çıkış hızı ve rüzgâr sapmasını azaltan güç.',
    price: 680,
    baseSpeed: 68,
    stability: 0.78,
    drawSpeed: 0.96,
    windCut: 0.24,
    primaryColor: '#374151',
    accentColor: '#f59e0b',
    style: 'compound',
  },
  {
    id: 'champion_gold',
    name: 'Şampiyon Altın Yay',
    description: 'Üst düzey turnuva dengesi, hız ve minimum titreşim.',
    price: 1200,
    baseSpeed: 71,
    stability: 0.9,
    drawSpeed: 1.18,
    windCut: 0.28,
    primaryColor: '#b45309',
    accentColor: '#fde047',
    style: 'royal',
  },
];

export const ARROWS: ArrowSpec[] = [
  {
    id: 'alu_standard',
    name: 'Alüminyum Standart',
    description: 'Güvenilir antrenman ve yarış okları.',
    price: 0,
    speedBonus: 0,
    windCutBonus: 0,
    shaftColor: '#cbd5e1',
    fletchingColor: '#ef4444',
  },
  {
    id: 'carbon_pro',
    name: 'Karbon Pro',
    description: 'Hafif gövde ile +2 m/sn çıkış hızı.',
    price: 220,
    speedBonus: 2,
    windCutBonus: 0.05,
    shaftColor: '#1e293b',
    fletchingColor: '#22c55e',
  },
  {
    id: 'slim_steel',
    name: 'İnce Çelik Yarış',
    description: 'İnce profiliyle yan rüzgâr direncini düşürür.',
    price: 460,
    speedBonus: 3,
    windCutBonus: 0.1,
    shaftColor: '#64748b',
    fletchingColor: '#0ea5e9',
  },
  {
    id: 'golden_feather',
    name: 'Altın Tüylü Ok',
    description: 'En yüksek aerodinamik denge ve parlak tüy.',
    price: 820,
    speedBonus: 4.5,
    windCutBonus: 0.14,
    shaftColor: '#f59e0b',
    fletchingColor: '#fef08a',
  },
];

export const OUTFITS: OutfitSpec[] = [
  {
    id: 'forest_green',
    name: 'Orman Nişancısı',
    price: 0,
    tunicColor: '#2b5838',
    trimColor: '#d9a441',
    pantsColor: '#2d2a26',
  },
  {
    id: 'olympic_navy',
    name: 'Olimpik Lacivert',
    price: 240,
    tunicColor: '#1e3a5f',
    trimColor: '#f8fafc',
    pantsColor: '#0f172a',
  },
  {
    id: 'crimson_hawk',
    name: 'Kızıl Şahin',
    price: 420,
    tunicColor: '#7f1d1d',
    trimColor: '#fbbf24',
    pantsColor: '#1c1917',
  },
  {
    id: 'arctic_white',
    name: 'Kuzey Beyazı',
    price: 600,
    tunicColor: '#cbd5e1',
    trimColor: '#0284c7',
    pantsColor: '#334155',
  },
  {
    id: 'champion_obsidian',
    name: 'Şampiyon Siyah-Altın',
    price: 950,
    tunicColor: '#18181b',
    trimColor: '#f59e0b',
    pantsColor: '#09090b',
  },
];

export const TRAILS: TrailSpec[] = [
  {
    id: 'classic',
    name: 'Klasik Hava İzi',
    price: 0,
    color: '#e2e8f0',
    secondaryColor: '#94a3b8',
  },
  {
    id: 'gold',
    name: 'Altın Kıvılcım',
    price: 300,
    color: '#fbbf24',
    secondaryColor: '#fef08a',
  },
  {
    id: 'ice',
    name: 'Buz Kristali',
    price: 450,
    color: '#38bdf8',
    secondaryColor: '#e0f2fe',
  },
  {
    id: 'fire',
    name: 'Alev İzi',
    price: 650,
    color: '#f97316',
    secondaryColor: '#fde047',
  },
];

export const BOT_ROSTER: Record<BotDifficulty, BotProfile[]> = {
  easy: [
    {
      id: 'bot_emir',
      name: 'Emir K.',
      club: 'Anadolu Kulübü',
      difficulty: 'easy',
      tunicColor: '#4b5563',
      trimColor: '#9ca3af',
      bowColor: '#7c4a26',
    },
    {
      id: 'bot_lara',
      name: 'Lara Y.',
      club: 'Ege Okçuluk',
      difficulty: 'easy',
      tunicColor: '#0f766e',
      trimColor: '#99f6e4',
      bowColor: '#7c4a26',
    },
  ],
  medium: [
    {
      id: 'bot_kaan',
      name: 'Kaan D.',
      club: 'Başkent Yay',
      difficulty: 'medium',
      tunicColor: '#1d4ed8',
      trimColor: '#bfdbfe',
      bowColor: '#334155',
    },
    {
      id: 'bot_defne',
      name: 'Defne A.',
      club: 'Marmara Spor',
      difficulty: 'medium',
      tunicColor: '#6d28d9',
      trimColor: '#ddd6fe',
      bowColor: '#334155',
    },
  ],
  hard: [
    {
      id: 'bot_alp',
      name: 'Alp T.',
      club: 'Bozkır Akademi',
      difficulty: 'hard',
      tunicColor: '#991b1b',
      trimColor: '#fde68a',
      bowColor: '#1f2937',
    },
    {
      id: 'bot_selin',
      name: 'Selin M.',
      club: 'Olimpik Kulüp',
      difficulty: 'hard',
      tunicColor: '#065f46',
      trimColor: '#fcd34d',
      bowColor: '#1f2937',
    },
  ],
  pro: [
    {
      id: 'bot_mete',
      name: 'Mete Şampiyon',
      club: 'Milli Takım',
      difficulty: 'pro',
      tunicColor: '#18181b',
      trimColor: '#f59e0b',
      bowColor: '#b45309',
    },
    {
      id: 'bot_elena',
      name: 'Elena V.',
      club: 'Dünya Serisi',
      difficulty: 'pro',
      tunicColor: '#312e81',
      trimColor: '#fde047',
      bowColor: '#b45309',
    },
  ],
};

export const DIFFICULTY_LABELS: Record<BotDifficulty, string> = {
  easy: 'Kolay',
  medium: 'Orta',
  hard: 'Zor',
  pro: 'Profesyonel',
};

const STORAGE_KEY = 'okculuk_arenasi_progress_v1';

export const DEFAULT_PROGRESS: PlayerProgress = {
  gold: 150,
  xp: 0,
  levelReached: 1,
  unlockedArenas: ['forest'],
  ownedBows: ['wood_starter'],
  ownedArrows: ['alu_standard'],
  ownedOutfits: ['forest_green'],
  ownedTrails: ['classic'],
  equippedBow: 'wood_starter',
  equippedArrow: 'alu_standard',
  equippedOutfit: 'forest_green',
  equippedTrail: 'classic',
  matchesWon: 0,
  totalShots: 0,
  totalBullseyes: 0,
};

export function loadProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      unlockedArenas: parsed.unlockedArenas?.length ? parsed.unlockedArenas : ['forest'],
      ownedBows: parsed.ownedBows?.length ? parsed.ownedBows : ['wood_starter'],
      ownedArrows: parsed.ownedArrows?.length ? parsed.ownedArrows : ['alu_standard'],
      ownedOutfits: parsed.ownedOutfits?.length ? parsed.ownedOutfits : ['forest_green'],
      ownedTrails: parsed.ownedTrails?.length ? parsed.ownedTrails : ['classic'],
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota issues
  }
}

export function pickBotsForPool(pool: BotDifficulty[], count: number): BotProfile[] {
  const result: BotProfile[] = [];
  const usedIds = new Set<string>();
  for (let i = 0; i < count; i++) {
    const diff = pool[i % pool.length];
    const candidates = BOT_ROSTER[diff];
    let picked = candidates[i % candidates.length];
    if (usedIds.has(picked.id)) {
      const alt = candidates.find((c) => !usedIds.has(c.id));
      if (alt) {
        picked = alt;
      } else {
        picked = {
          ...picked,
          id: `${picked.id}_${i}`,
          name: `${picked.name.split(' ')[0]} ${i + 1}`,
        };
      }
    }
    usedIds.add(picked.id);
    result.push(picked);
  }
  return result;
}
