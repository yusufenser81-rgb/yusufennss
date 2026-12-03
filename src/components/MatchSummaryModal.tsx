import React from 'react';
import { Award, Coins, RotateCcw, ArrowRight, Home, Zap } from 'lucide-react';
import { DIFFICULTY_LABELS } from '../game/data';
import { GameMode, MatchParticipant } from '../game/types';

interface MatchSummaryModalProps {
  mode: GameMode;
  participants: MatchParticipant[];
  playerWon: boolean;
  rewardGold: number;
  rewardXp: number;
  targetThreshold?: number;
  tournamentRound?: number;
  canAdvanceTournament: boolean;
  hasNextLevel: boolean;
  onNext: () => void;
  onReplay: () => void;
  onMainMenu: () => void;
}

export const MatchSummaryModal: React.FC<MatchSummaryModalProps> = ({
  mode,
  participants,
  playerWon,
  rewardGold,
  rewardXp,
  targetThreshold,
  tournamentRound,
  canAdvanceTournament,
  hasNextLevel,
  onNext,
  onReplay,
  onMainMenu,
}) => {
  const sorted = [...participants].sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if ((b.tieBreakerScore ?? -1) !== (a.tieBreakerScore ?? -1)) {
      return (b.tieBreakerScore ?? -1) - (a.tieBreakerScore ?? -1);
    }
    return b.bullseyes - a.bullseyes;
  });

  const player = participants.find((p) => p.isPlayer);
  const playerRank = sorted.findIndex((p) => p.isPlayer) + 1;
  const winner = sorted[0];

  const title =
    mode === 'tournament' && playerWon && tournamentRound === 3
      ? 'TURNUVA ŞAMPİYONU!'
      : playerWon
        ? 'ZAFER SENİN!'
        : mode === 'solo'
          ? 'HEDEF GEÇİLEMEDİ'
          : `${playerRank}. SIRADA BİTİRDİN`;

  return (
    <div className="absolute inset-0 z-40 bg-stone-950/90 flex flex-col justify-between p-4 overflow-y-auto portrait-scroll">
      <div className="space-y-4 mt-2">
        {/* Outcome Header */}
        <div
          className={`rounded-2xl p-4 text-center border ${
            playerWon
              ? 'bg-amber-500/15 border-amber-400/50'
              : 'bg-stone-900/90 border-white/10'
          }`}
        >
          <div className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center bg-stone-950/70 border border-white/15 mb-2">
            <Award className={`w-7 h-7 ${playerWon ? 'text-amber-400' : 'text-stone-400'}`} />
          </div>
          <h2 className="font-display text-3xl font-extrabold tracking-wide text-white leading-none">
            {title}
          </h2>
          <p className="text-xs text-stone-300 mt-1.5">
            {mode === 'solo' && targetThreshold
              ? `Hedef barajı: ${targetThreshold} puan · Kazanan: ${player?.totalScore ?? 0} puan`
              : `Maç Birincisi: ${winner?.name} (${winner?.totalScore} puan)`}
          </p>
        </div>

        {/* Rewards Earned */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-stone-900/90 border border-white/10 p-3 flex items-center gap-3">
            <Coins className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <div className="text-[11px] text-stone-400">Kazanılan Altın</div>
              <div className="font-mono-num text-lg font-bold text-amber-300">+{rewardGold}</div>
            </div>
          </div>
          <div className="rounded-xl bg-stone-900/90 border border-white/10 p-3 flex items-center gap-3">
            <Zap className="w-5 h-5 text-sky-400 shrink-0" />
            <div>
              <div className="text-[11px] text-stone-400">Deneyim (XP)</div>
              <div className="font-mono-num text-lg font-bold text-sky-300">+{rewardXp}</div>
            </div>
          </div>
        </div>

        {/* Player Shot-by-Shot Breakdown */}
        {player && (
          <div className="rounded-2xl bg-stone-900/85 border border-white/10 p-3.5">
            <div className="flex items-center justify-between text-xs mb-2.5">
              <span className="font-semibold text-stone-200">Atış Puanların</span>
              <span className="font-mono-num font-bold text-amber-300">
                Toplam: {player.totalScore}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {player.scores.map((s, idx) => (
                <div
                  key={idx}
                  className={`w-8 h-8 rounded-lg font-mono-num text-xs font-bold flex items-center justify-center ${
                    s === 10
                      ? 'bg-amber-400 text-stone-950'
                      : s >= 7
                        ? 'bg-rose-600 text-white'
                        : s >= 1
                          ? 'bg-sky-700 text-white'
                          : 'bg-stone-800 text-stone-400'
                  }`}
                >
                  {s}
                </div>
              ))}
              {player.tieBreakerScore !== null && (
                <div className="px-2 h-8 rounded-lg font-mono-num text-xs font-bold flex items-center justify-center bg-amber-500/25 text-amber-300 border border-amber-400/50">
                  Ek: {player.tieBreakerScore}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Standings Table */}
        <div className="rounded-2xl bg-stone-900/85 border border-white/10 overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-white/10 text-xs font-semibold text-stone-300">
            Sıralama Tablosu
          </div>
          <div className="divide-y divide-white/5">
            {sorted.map((p, idx) => (
              <div
                key={p.id}
                className={`flex items-center justify-between px-3.5 py-2.5 text-xs ${
                  p.isPlayer ? 'bg-amber-500/10' : ''
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono-num font-bold w-5 text-stone-400">#{idx + 1}</span>
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: p.tunicColor }}
                  />
                  <div className="truncate">
                    <span className={`font-semibold ${p.isPlayer ? 'text-amber-300' : 'text-white'}`}>
                      {p.name}
                    </span>
                    {!p.isPlayer && p.difficulty && (
                      <span className="text-stone-400 ml-1.5">
                        · {DIFFICULTY_LABELS[p.difficulty]}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0 font-mono-num">
                  {p.tieBreakerScore !== null && (
                    <span className="text-[11px] text-amber-300">Ek:{p.tieBreakerScore}</span>
                  )}
                  <span className="text-stone-400">{p.bullseyes}x10</span>
                  <span className="font-bold text-sm text-white w-8 text-right">{p.totalScore}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Action Buttons */}
      <div className="space-y-2.5 pt-4">
        {canAdvanceTournament ? (
          <button
            type="button"
            onClick={onNext}
            className="w-full min-h-[52px] rounded-2xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-display text-xl font-bold tracking-wide flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
          >
            SONRAKİ TUR ({(tournamentRound ?? 1) + 1}/3)
            <ArrowRight className="w-5 h-5" />
          </button>
        ) : hasNextLevel && playerWon ? (
          <button
            type="button"
            onClick={onNext}
            className="w-full min-h-[52px] rounded-2xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-display text-xl font-bold tracking-wide flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
          >
            SONRAKİ SEVİYE
            <ArrowRight className="w-5 h-5" />
          </button>
        ) : null}

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onReplay}
            className="min-h-[48px] rounded-xl bg-stone-800 hover:bg-stone-700 border border-white/15 text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
          >
            <RotateCcw className="w-4 h-4" />
            Tekrar Oyna
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="min-h-[48px] rounded-xl bg-stone-900 hover:bg-stone-800 border border-white/15 text-stone-200 font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
          >
            <Home className="w-4 h-4" />
            Ana Menü
          </button>
        </div>
      </div>
    </div>
  );
};
