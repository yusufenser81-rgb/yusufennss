import React, { useState } from 'react';
import { Check, Coins, Lock, Sparkles, X } from 'lucide-react';
import { ARENAS, ARROWS, BOWS, OUTFITS, TRAILS } from '../game/data';
import { ArenaId, PlayerProgress, TrailEffectId } from '../game/types';

interface ShopModalProps {
  progress: PlayerProgress;
  onClose: () => void;
  onBuyOrEquipBow: (bowId: string) => void;
  onBuyOrEquipArrow: (arrowId: string) => void;
  onBuyOrEquipOutfit: (outfitId: string) => void;
  onBuyOrEquipTrail: (trailId: TrailEffectId) => void;
  onBuyArena: (arenaId: ArenaId) => void;
}

type ShopTab = 'bows' | 'arrows' | 'outfits' | 'trails' | 'arenas';

export const ShopModal: React.FC<ShopModalProps> = ({
  progress,
  onClose,
  onBuyOrEquipBow,
  onBuyOrEquipArrow,
  onBuyOrEquipOutfit,
  onBuyOrEquipTrail,
  onBuyArena,
}) => {
  const [tab, setTab] = useState<ShopTab>('bows');

  const tabs: Array<{ id: ShopTab; label: string }> = [
    { id: 'bows', label: 'Yaylar' },
    { id: 'arrows', label: 'Oklar' },
    { id: 'outfits', label: 'Kıyafet' },
    { id: 'trails', label: 'Efekt' },
    { id: 'arenas', label: 'Arenalar' },
  ];

  return (
    <div className="absolute inset-0 z-40 bg-stone-950/92 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-wide text-white leading-none">
            EKİPMAN MAĞAZASI
          </h2>
          <p className="text-xs text-stone-400 mt-1">Dengeli turnuva ekipmanları</p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-stone-900 border border-amber-500/30 rounded-xl px-3 py-1.5">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="font-mono-num text-sm font-bold text-amber-300">{progress.gold}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-stone-900 border border-white/10 flex items-center justify-center text-stone-200"
            aria-label="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="grid grid-cols-5 gap-1 p-2 bg-stone-900/80 border-b border-white/10">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`py-2 px-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === t.id
                ? 'bg-amber-500 text-stone-950'
                : 'text-stone-300 hover:bg-white/5'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Item List */}
      <div className="flex-1 overflow-y-auto portrait-scroll p-4 space-y-3">
        {tab === 'bows' &&
          BOWS.map((bow) => {
            const owned = progress.ownedBows.includes(bow.id);
            const equipped = progress.equippedBow === bow.id;
            const canAfford = progress.gold >= bow.price;
            return (
              <div
                key={bow.id}
                className={`rounded-2xl p-3.5 border ${
                  equipped
                    ? 'bg-amber-500/10 border-amber-400/50'
                    : 'bg-stone-900/80 border-white/10'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/30 inline-block"
                        style={{ backgroundColor: bow.primaryColor }}
                      />
                      <h3 className="font-semibold text-sm text-white">{bow.name}</h3>
                    </div>
                    <p className="text-xs text-stone-400 mt-1">{bow.description}</p>
                  </div>
                  <button
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => onBuyOrEquipBow(bow.id)}
                    className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                      equipped
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : owned
                          ? 'bg-stone-800 text-white border border-white/15 hover:bg-stone-700'
                          : canAfford
                            ? 'bg-amber-500 text-stone-950'
                            : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Takılı
                      </>
                    ) : owned ? (
                      'Kuşan'
                    ) : (
                      <>
                        <Coins className="w-3.5 h-3.5" /> {bow.price}
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 mt-3 text-[11px]">
                  <div className="bg-black/30 rounded-lg px-2 py-1.5">
                    <div className="text-stone-400">Hız</div>
                    <div className="font-mono-num font-bold text-stone-100">{bow.baseSpeed} m/s</div>
                  </div>
                  <div className="bg-black/30 rounded-lg px-2 py-1.5">
                    <div className="text-stone-400">Denge</div>
                    <div className="font-mono-num font-bold text-stone-100">
                      %{Math.round(bow.stability * 100)}
                    </div>
                  </div>
                  <div className="bg-black/30 rounded-lg px-2 py-1.5">
                    <div className="text-stone-400">Rüzgâr Kesme</div>
                    <div className="font-mono-num font-bold text-stone-100">
                      %{Math.round(bow.windCut * 100)}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

        {tab === 'arrows' &&
          ARROWS.map((arrow) => {
            const owned = progress.ownedArrows.includes(arrow.id);
            const equipped = progress.equippedArrow === arrow.id;
            const canAfford = progress.gold >= arrow.price;
            return (
              <div
                key={arrow.id}
                className={`rounded-2xl p-3.5 border ${
                  equipped
                    ? 'bg-amber-500/10 border-amber-400/50'
                    : 'bg-stone-900/80 border-white/10'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/30 inline-block"
                        style={{ backgroundColor: arrow.fletchingColor }}
                      />
                      <h3 className="font-semibold text-sm text-white">{arrow.name}</h3>
                    </div>
                    <p className="text-xs text-stone-400 mt-1">{arrow.description}</p>
                    <div className="text-[11px] text-stone-300 mt-2 font-mono-num">
                      +{arrow.speedBonus} m/sn hız · +%{Math.round(arrow.windCutBonus * 100)} rüzgâr direnci
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => onBuyOrEquipArrow(arrow.id)}
                    className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                      equipped
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : owned
                          ? 'bg-stone-800 text-white border border-white/15'
                          : canAfford
                            ? 'bg-amber-500 text-stone-950'
                            : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    {equipped ? 'Takılı' : owned ? 'Kuşan' : `${arrow.price} Altın`}
                  </button>
                </div>
              </div>
            );
          })}

        {tab === 'outfits' &&
          OUTFITS.map((outfit) => {
            const owned = progress.ownedOutfits.includes(outfit.id);
            const equipped = progress.equippedOutfit === outfit.id;
            const canAfford = progress.gold >= outfit.price;
            return (
              <div
                key={outfit.id}
                className={`rounded-2xl p-3.5 border flex items-center justify-between gap-3 ${
                  equipped
                    ? 'bg-amber-500/10 border-amber-400/50'
                    : 'bg-stone-900/80 border-white/10'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl border-2 shrink-0"
                    style={{
                      backgroundColor: outfit.tunicColor,
                      borderColor: outfit.trimColor,
                    }}
                  />
                  <div>
                    <h3 className="font-semibold text-sm text-white">{outfit.name}</h3>
                    <div className="text-xs text-stone-400">Özel okçu kıyafeti</div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!owned && !canAfford}
                  onClick={() => onBuyOrEquipOutfit(outfit.id)}
                  className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 ${
                    equipped
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : owned
                        ? 'bg-stone-800 text-white border border-white/15'
                        : canAfford
                          ? 'bg-amber-500 text-stone-950'
                          : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                  }`}
                >
                  {equipped ? 'Giyili' : owned ? 'Giy' : `${outfit.price} Altın`}
                </button>
              </div>
            );
          })}

        {tab === 'trails' &&
          TRAILS.map((trail) => {
            const owned = progress.ownedTrails.includes(trail.id);
            const equipped = progress.equippedTrail === trail.id;
            const canAfford = progress.gold >= trail.price;
            return (
              <div
                key={trail.id}
                className={`rounded-2xl p-3.5 border flex items-center justify-between gap-3 ${
                  equipped
                    ? 'bg-amber-500/10 border-amber-400/50'
                    : 'bg-stone-900/80 border-white/10'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center border border-white/15"
                    style={{ backgroundColor: '#18181b' }}
                  >
                    <Sparkles className="w-5 h-5" style={{ color: trail.color }} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm text-white">{trail.name}</h3>
                    <div className="text-xs text-stone-400">Ok uçuş parçacık izi</div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!owned && !canAfford}
                  onClick={() => onBuyOrEquipTrail(trail.id)}
                  className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 ${
                    equipped
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : owned
                        ? 'bg-stone-800 text-white border border-white/15'
                        : canAfford
                          ? 'bg-amber-500 text-stone-950'
                          : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                  }`}
                >
                  {equipped ? 'Aktif' : owned ? 'Seç' : `${trail.price} Altın`}
                </button>
              </div>
            );
          })}

        {tab === 'arenas' &&
          Object.values(ARENAS).map((arena) => {
            const unlocked = progress.unlockedArenas.includes(arena.id);
            const canAfford = progress.gold >= arena.price;
            return (
              <div
                key={arena.id}
                className="rounded-2xl p-3.5 border bg-stone-900/80 border-white/10 flex items-center justify-between gap-3"
              >
                <div>
                  <h3 className="font-semibold text-sm text-white">{arena.name}</h3>
                  <p className="text-xs text-stone-400 mt-0.5">{arena.subtitle}</p>
                  {!unlocked && (
                    <div className="text-[11px] text-amber-300/90 mt-1">
                      Seviye {arena.unlockLevel} ile veya altınla açılır
                    </div>
                  )}
                </div>
                {unlocked ? (
                  <span className="text-xs font-semibold text-emerald-300 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 shrink-0">
                    Açık
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuyArena(arena.id)}
                    className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1 ${
                      canAfford
                        ? 'bg-amber-500 text-stone-950'
                        : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5" /> {arena.price} Altın
                  </button>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
};
