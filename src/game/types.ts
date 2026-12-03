export type GameMode = 'solo' | 'bot_match' | 'timed' | 'tournament';

export type ArenaId = 'forest' | 'mountain' | 'desert' | 'snow' | 'olympic';

export type WeatherId = 'sunny' | 'cloudy' | 'rainy' | 'stormy' | 'foggy' | 'snowy';

export type BotDifficulty = 'easy' | 'medium' | 'hard' | 'pro';

export type TrailEffectId = 'classic' | 'gold' | 'ice' | 'fire';

export interface BowSpec {
  id: string;
  name: string;
  description: string;
  price: number;
  baseSpeed: number; // m/s at 100% draw
  stability: number; // 0.3 - 0.95 (reduces sway)
  drawSpeed: number; // multiplier for draw charge rate
  windCut: number; // 0 - 0.35 aerodynamic resistance to wind
  primaryColor: string;
  accentColor: string;
  style: 'wooden' | 'recurve' | 'compound' | 'royal';
}

export interface ArrowSpec {
  id: string;
  name: string;
  description: string;
  price: number;
  speedBonus: number;
  windCutBonus: number;
  shaftColor: string;
  fletchingColor: string;
}

export interface OutfitSpec {
  id: string;
  name: string;
  price: number;
  tunicColor: string;
  trimColor: string;
  pantsColor: string;
}

export interface TrailSpec {
  id: TrailEffectId;
  name: string;
  price: number;
  color: string;
  secondaryColor: string;
}

export interface ArenaSpec {
  id: ArenaId;
  name: string;
  subtitle: string;
  price: number;
  unlockLevel: number;
  skyTop: string;
  skyBottom: string;
  groundColor: string;
  groundSecondary: string;
  fogColor: string;
  allowedWeathers: WeatherId[];
}

export interface WeatherSpec {
  id: WeatherId;
  name: string;
  description: string;
  dragMultiplier: number;
  windMultiplier: number;
  gustiness: number;
  fogDensity: number;
  ambientIntensity: number;
  sunIntensity: number;
  skyTint: string;
}

export interface WindState {
  speedKmh: number;
  angleDeg: number; // 0 = tailwind (+away from archer -> -Z), 90 = left-to-right (+X), 180 = headwind (+Z), 270 = right-to-left (-X)
  vx: number; // m/s lateral (+X right, -X left)
  vz: number; // m/s depth (-Z tailwind, +Z headwind)
  label: string;
  strengthLabel: string;
}

export interface LevelSpec {
  level: number;
  name: string;
  distance: number; // meters
  arena: ArenaId;
  weather: WeatherId;
  targetScore: number; // solo threshold
  botCount: number;
  botPool: BotDifficulty[];
  rewardGold: number;
  rewardXp: number;
}

export interface BotProfile {
  id: string;
  name: string;
  club: string;
  difficulty: BotDifficulty;
  tunicColor: string;
  trimColor: string;
  bowColor: string;
}

export interface ShotRecord {
  shooterId: string;
  roundIndex: number;
  score: number;
  isBullseye: boolean;
  isInnerX: boolean;
  hitX: number; // local target X in meters
  hitY: number; // local target Y in meters
  missed: boolean;
  hitGround: boolean;
}

export interface MatchParticipant {
  id: string;
  name: string;
  isPlayer: boolean;
  difficulty?: BotDifficulty;
  tunicColor: string;
  trimColor: string;
  scores: number[];
  totalScore: number;
  bullseyes: number;
  tieBreakerScore: number | null;
}

export interface PlayerProgress {
  gold: number;
  xp: number;
  levelReached: number;
  unlockedArenas: ArenaId[];
  ownedBows: string[];
  ownedArrows: string[];
  ownedOutfits: string[];
  ownedTrails: TrailEffectId[];
  equippedBow: string;
  equippedArrow: string;
  equippedOutfit: string;
  equippedTrail: TrailEffectId;
  matchesWon: number;
  totalShots: number;
  totalBullseyes: number;
}

export interface MatchConfig {
  mode: GameMode;
  levelSpec?: LevelSpec;
  arenaId: ArenaId;
  weatherId: WeatherId;
  distance: number;
  arrowsPerPlayer: number;
  timeLimitSec?: number;
  bots: BotProfile[];
  tournamentRound?: number; // 1, 2, 3
}

export type TurnPhase =
  | 'menu'
  | 'player_aim'
  | 'player_drawing'
  | 'arrow_flight'
  | 'impact_view'
  | 'bot_prepare'
  | 'bot_aiming'
  | 'tie_breaker_intro'
  | 'match_over';
