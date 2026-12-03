import React, { useState } from 'react';
import {
  Award,
  Coins,
  Compass,
  Lock,
  Play,
  ShoppingBag,
  Swords,
  Timer,
  Trophy,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ARENAS,
  BOWS,
  LEVELS,
  WEATHERS,
  pickBotsForPool,
} from '../game/data';
import {
  ArenaId,
  BotDifficulty,
  GameMode,
  LevelSpec,
  MatchConfig,
  PlayerProgress,
  WeatherId,
} from '../game/types';

interface MainMenuProps {
  progress: PlayerProgress;
  muted: boolean;
  onToggleMute: () => void;
  onOpenShop: () => void;
  onStartMatch: (config: MatchConfig) => void;
}

type MenuTab = 'levels' | 'quick' | 'timed' | 'tournament';

const DISTANCES = [10, 20, 30, 40, 50, 70, 90, 100];

export const MainMenu: React.FC<MainMenuProps> = ({
  progress,
  muted,
  onToggleMute,
  onOpenShop,
  onStartMatch,
}) => {
  const [tab, setTab] = useState<MenuTab>('levels');
  const [levelMode, setLevelMode] = useState<Extract<GameMode, 'bot_match' | 'solo'>>('bot_match');

  // Quick 1v1 Bot Duel settings
  const [customArena, setCustomArena] = useState<ArenaId>('forest');
  const [customWeather, setCustomWeather] = useState<WeatherId | 'random'>('random');
  const [customDistance, setCustomDistance] = useState<number>(30);
  const [customBotDiff, setCustomBotDiff] = useState<BotDifficulty>('medium');

  const equippedBow = BOWS.find((b) => b.id === progress.equippedBow) ?? BOWS[0];
  const playerLevel = Math.floor(progress.xp / 250) + 1;

  const startLevel = (lvl: LevelSpec) => {
    const bots =
      levelMode === 'bot_match' ? pickBotsForPool(lvl.botPool, 1) : [];
    onStartMatch({
      mode: levelMode,
      levelSpec: lvl,
      arenaId: lvl.arena,
      weatherId: lvl.weather,
      distance: lvl.distance,
      arrowsPerPlayer: 3,
      bots,
    });
  };

  const startQuickMatch = () => {
    const arena = ARENAS[customArena];
    const pickedWeather: WeatherId =
      customWeather === 'random'
        ? arena.allowedWeathers[Math.floor(Math.random() * arena.allowedWeathers.length)]
        : customWeather;

    onStartMatch({
      mode: 'bot_match',
      arenaId: customArena,
      weatherId: pickedWeather,
      distance: customDistance,
      arrowsPerPlayer: 3,
      bots: pickBotsForPool([customBotDiff], 1),
    });
  };

  const startTimedMatch = () => {
    const unlocked = progress.unlockedArenas;
    const arenaId = unlocked[Math.floor(Math.random() * unlocked.length)];
    const arena = ARENAS[arenaId];
    const weatherId =
      arena.allowedWeathers[Math.floor(Math.random() * arena.allowedWeathers.length)];
    onStartMatch({
      mode: 'timed',
      arenaId,
      weatherId,
      distance: 30,
      arrowsPerPlayer: 99,
      timeLimitSec: 60,
      bots: [],
    });
  };

  const startTournament = () => {
    onStartMatch({
      mode: 'tournament',
      arenaId: 'forest',
      weatherId: 'sunny',
      distance: 30,
      arrowsPerPlayer: 3,
      bots: pickBotsForPool(['easy'], 1),
      tournamentRound: 1,
    });
  };

  const modeTabs: Array<{ id: MenuTab; label: string; icon: React.ReactNode }> = [
    { id: 'levels', label: 'Seviyeler', icon: <Compass className="w-4 h-4" /> },
    { id: 'quick', label: '1v1 Düello', icon: <Swords className="w-4 h-4" /> },
    { id: 'timed', label: 'Zamanlı', icon: <Timer className="w-4 h-4" /> },
    { id: 'tournament', label: 'Turnuva', icon: <Trophy className="w-4 h-4" /> },
  ];

  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-between bg-gradient-to-b from-stone-950/88 via-stone-950/55 to-stone-950/94">
      {/* TOP BAR */}
      <div className="px-4 pt-4 pb-3 border-b border-white/10">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/icons/icon-192x192.png"
              alt="Wind Archer"
              className="w-10 h-10 rounded-xl border border-amber-400/40 shrink-0 object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="min-w-0">
              <h1 className="font-display text-xl font-extrabold tracking-wide text-white leading-none truncate">
                WIND ARCHER
              </h1>
              <div className="text-[11px] text-stone-300 mt-1 flex items-center gap-1.5">
                <span className="font-mono-num text-amber-300 font-semibold">Sv. {playerLevel}</span>
                <span className="text-stone-500">·</span>
                <span className="truncate max-w-[130px]">{equippedBow.name}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 bg-stone-900/90 border border-amber-500/35 rounded-xl px-2.5 py-1.5">
              <Coins className="w-4 h-4 text-amber-400" />
              <span className="font-mono-num text-sm font-bold text-amber-300">
                {progress.gold}
              </span>
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-stone-900/90 border border-white/15 flex items-center justify-center text-stone-200"
              aria-label={muted ? 'Sesi Aç' : 'Sesi Kapat'}
            >
              {muted ? <VolumeX className="w-4 h-4 text-stone-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-4 gap-1.5 mt-3 bg-stone-900/85 p-1 rounded-xl border border-white/10">
          {modeTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[40px] rounded-lg text-[11px] font-semibold flex flex-col items-center justify-center gap-0.5 transition-colors ${
                tab === t.id
                  ? 'bg-amber-500 text-stone-950'
                  : 'text-stone-300 hover:bg-white/5'
              }`}
            >
              {t.icon}
              <span className="whitespace-nowrap">{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* BODY CONTENT */}
      <div className="flex-1 overflow-y-auto portrait-scroll px-4 py-3 space-y-3">
        {tab === 'levels' && (
          <>
            <div className="flex items-center justify-between gap-2 bg-stone-900/85 border border-white/10 rounded-xl p-1">
              <button
                type="button"
                onClick={() => setLevelMode('bot_match')}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  levelMode === 'bot_match'
                    ? 'bg-stone-100 text-stone-950'
                    : 'text-stone-300'
                }`}
              >
                <Swords className="w-3.5 h-3.5" />
                1v1 Bot Düellosu
              </button>
              <button
                type="button"
                onClick={() => setLevelMode('solo')}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  levelMode === 'solo' ? 'bg-stone-100 text-stone-950' : 'text-stone-300'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                Tek Oyunculu
              </button>
            </div>

            <div className="space-y-2.5">
              {LEVELS.map((lvl) => {
                const unlocked = lvl.level <= progress.levelReached;
                const arena = ARENAS[lvl.arena];
                const weather = WEATHERS[lvl.weather];
                return (
                  <button
                    key={lvl.level}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => startLevel(lvl)}
                    className={`w-full text-left rounded-2xl p-3.5 border transition-transform active:scale-[0.99] flex items-center justify-between gap-3 ${
                      unlocked
                        ? 'bg-stone-900/88 border-white/15 hover:border-amber-400/50'
                        : 'bg-stone-950/65 border-white/5 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num text-xs font-bold text-amber-400">
                          {lvl.level}.
                        </span>
                        <h3 className="font-semibold text-sm text-white truncate">{lvl.name}</h3>
                      </div>
                      <div className="text-xs text-stone-400 mt-1 flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono-num text-stone-200">{lvl.distance} m</span>
                        <span>·</span>
                        <span>{arena.name}</span>
                        <span>·</span>
                        <span>{weather.name}</span>
                      </div>
                      <div className="text-[11px] text-stone-400 mt-1">
                        {levelMode === 'bot_match'
                          ? '1v1 Bot Düellosu · 3 Ok'
                          : `Hedef Barajı: ${lvl.targetScore} puan · 3 Ok`}
                        {' · '}
                        <span className="text-amber-300">+{lvl.rewardGold} Altın</span>
                      </div>
                    </div>

                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        unlocked ? 'bg-amber-500 text-stone-950' : 'bg-stone-800 text-stone-500'
                      }`}
                    >
                      {unlocked ? <Play className="w-4 h-4 fill-current" /> : <Lock className="w-4 h-4" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {tab === 'quick' && (
          <div className="space-y-3 bg-stone-900/88 border border-white/12 rounded-2xl p-4">
            <div>
              <h2 className="font-display text-xl font-bold text-white">1v1 TEKE TEK DÜELLO</h2>
              <p className="text-xs text-stone-400">
                1 bot rakiple teke tek yarış · Her turda 3 atış hakkı.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-300">Arena</label>
              <div className="grid grid-cols-2 gap-1.5">
                {Object.values(ARENAS).map((arena) => {
                  const unlocked = progress.unlockedArenas.includes(arena.id);
                  return (
                    <button
                      key={arena.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => setCustomArena(arena.id)}
                      className={`py-2 px-2.5 rounded-xl text-xs font-medium border text-left truncate flex items-center justify-between ${
                        customArena === arena.id
                          ? 'bg-amber-500 text-stone-950 border-amber-300 font-bold'
                          : unlocked
                            ? 'bg-stone-950/70 text-stone-200 border-white/10'
                            : 'bg-stone-950/40 text-stone-500 border-white/5 cursor-not-allowed'
                      }`}
                    >
                      <span className="truncate">{arena.name}</span>
                      {!unlocked && <Lock className="w-3 h-3 shrink-0 ml-1" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-300">Mesafe</label>
              <div className="grid grid-cols-4 gap-1.5">
                {DISTANCES.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setCustomDistance(d)}
                    className={`py-2 rounded-xl font-mono-num text-xs font-bold border ${
                      customDistance === d
                        ? 'bg-amber-500 text-stone-950 border-amber-300'
                        : 'bg-stone-950/70 text-stone-200 border-white/10'
                    }`}
                  >
                    {d}m
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-300">Hava Durumu</label>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setCustomWeather('random')}
                  className={`py-2 rounded-xl text-xs font-semibold border ${
                    customWeather === 'random'
                      ? 'bg-amber-500 text-stone-950 border-amber-300'
                      : 'bg-stone-950/70 text-stone-200 border-white/10'
                  }`}
                >
                  Rastgele
                </button>
                {(Object.keys(WEATHERS) as WeatherId[]).map((wId) => (
                  <button
                    key={wId}
                    type="button"
                    onClick={() => setCustomWeather(wId)}
                    className={`py-2 rounded-xl text-xs font-semibold border ${
                      customWeather === wId
                        ? 'bg-amber-500 text-stone-950 border-amber-300'
                        : 'bg-stone-950/70 text-stone-200 border-white/10'
                    }`}
                  >
                    {WEATHERS[wId].name}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-300">Rakip Bot Zorluğu (1v1 · 3 Ok)</label>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { id: 'easy', label: 'Kolay' },
                    { id: 'medium', label: 'Orta' },
                    { id: 'hard', label: 'Zor' },
                    { id: 'pro', label: 'Pro' },
                  ] as Array<{ id: BotDifficulty; label: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCustomBotDiff(item.id)}
                    className={`py-2 rounded-xl text-xs font-semibold border ${
                      customBotDiff === item.id
                        ? 'bg-amber-500 text-stone-950 border-amber-300 font-bold'
                        : 'bg-stone-950/70 text-stone-200 border-white/10'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={startQuickMatch}
              className="w-full min-h-[50px] rounded-2xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-display text-xl font-bold tracking-wide flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
            >
              <Play className="w-5 h-5 fill-current" />
              1v1 DÜELLO BAŞLAT
            </button>
          </div>
        )}

        {tab === 'timed' && (
          <div className="rounded-2xl bg-stone-900/90 border border-white/12 p-5 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center text-rose-300">
              <Timer className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-white">ZAMANLI SERİ ATIŞ</h2>
              <p className="text-xs text-stone-300 mt-1 leading-relaxed">
                60 saniye içinde 30 metre mesafeden mümkün olduğunca çok yüksek puanlı ok at.
                Her birkaç atışta rüzgâr değişir!
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="bg-black/35 rounded-xl p-2.5 border border-white/10">
                <div className="text-stone-400">Süre</div>
                <div className="font-mono-num font-bold text-white mt-0.5">60 sn</div>
              </div>
              <div className="bg-black/35 rounded-xl p-2.5 border border-white/10">
                <div className="text-stone-400">Mesafe</div>
                <div className="font-mono-num font-bold text-white mt-0.5">30 m</div>
              </div>
              <div className="bg-black/35 rounded-xl p-2.5 border border-white/10">
                <div className="text-stone-400">Ödül</div>
                <div className="font-mono-num font-bold text-amber-300 mt-0.5">Puana Göre</div>
              </div>
            </div>
            <button
              type="button"
              onClick={startTimedMatch}
              className="w-full min-h-[52px] rounded-2xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-display text-xl font-bold tracking-wide flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
            >
              <Play className="w-5 h-5 fill-current" />
              SÜREYİ BAŞLAT
            </button>
          </div>
        )}

        {tab === 'tournament' && (
          <div className="rounded-2xl bg-stone-900/90 border border-white/12 p-5 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-white">BÜYÜK TURNUVA</h2>
              <p className="text-xs text-stone-300 mt-1 leading-relaxed">
                3 aşamalı eleme serisi. Her turda rakipler güçlenir, mesafe uzar ve hava koşulları
                zorlaşır. Finalde Profesyonel okçularla karşılaş!
              </p>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between bg-black/35 rounded-xl px-3 py-2 border border-white/10">
                <span className="font-semibold text-white">1. Tur · Çeyrek Final</span>
                <span className="text-stone-300 font-mono-num">30m · Orman</span>
              </div>
              <div className="flex items-center justify-between bg-black/35 rounded-xl px-3 py-2 border border-white/10">
                <span className="font-semibold text-white">2. Tur · Yarı Final</span>
                <span className="text-stone-300 font-mono-num">50m · Dağ</span>
              </div>
              <div className="flex items-center justify-between bg-amber-500/15 rounded-xl px-3 py-2 border border-amber-400/35">
                <span className="font-semibold text-amber-300">3. Tur · Büyük Final</span>
                <span className="text-amber-200 font-mono-num">80m · Olimpik</span>
              </div>
            </div>
            <button
              type="button"
              onClick={startTournament}
              className="w-full min-h-[52px] rounded-2xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-display text-xl font-bold tracking-wide flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
            >
              <Award className="w-5 h-5" />
              TURNUVAYA KATIL
            </button>
          </div>
        )}
      </div>

      {/* BOTTOM SHOP & STATS BAR */}
      <div className="p-4 pt-2 border-t border-white/10 flex items-center justify-between gap-3">
        <div className="text-xs text-stone-300 space-y-0.5">
          <div className="font-mono-num font-semibold text-white">
            {progress.matchesWon} Galibiyet · {progress.totalBullseyes} Merkez
          </div>
          <div className="text-[11px] text-stone-400">
            Toplam {progress.totalShots} ok atıldı
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenShop}
          className="min-h-[48px] px-4 rounded-2xl bg-stone-800 hover:bg-stone-700 border border-white/20 text-white font-semibold text-sm flex items-center gap-2 shrink-0 active:scale-[0.98] transition-transform"
        >
          <ShoppingBag className="w-4 h-4 text-amber-400" />
          Ekipman & Mağaza
        </button>
      </div>
    </div>
  );
};
