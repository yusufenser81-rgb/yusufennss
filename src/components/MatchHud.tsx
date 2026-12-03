import React from 'react';
import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  Pause,
  Snowflake,
  Sun,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { WEATHERS } from '../game/data';
import {
  BotProfile,
  GameMode,
  MatchParticipant,
  ShotRecord,
  TurnPhase,
  WeatherId,
  WindState,
} from '../game/types';
import { WindCompass } from './WindCompass';

interface MatchHudProps {
  mode: GameMode;
  distance: number;
  weatherId: WeatherId;
  wind: WindState;
  turnPhase: TurnPhase;
  participants: MatchParticipant[];
  arrowsRemaining: number;
  arrowsPerPlayer: number;
  timeRemainingSec: number;
  drawPower: number;
  reticlePos: { x: number; y: number };
  lastShot: ShotRecord | null;
  activeBot: BotProfile | null;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onStartDraw: () => void;
  onReleaseDraw: () => void;
  onCancelDraw: () => void;
}

function WeatherIcon({ weatherId }: { weatherId: WeatherId }) {
  switch (weatherId) {
    case 'sunny':
      return <Sun className="w-3.5 h-3.5 text-amber-300" />;
    case 'cloudy':
      return <Cloud className="w-3.5 h-3.5 text-slate-300" />;
    case 'rainy':
      return <CloudRain className="w-3.5 h-3.5 text-sky-300" />;
    case 'stormy':
      return <CloudLightning className="w-3.5 h-3.5 text-yellow-300" />;
    case 'foggy':
      return <CloudFog className="w-3.5 h-3.5 text-stone-300" />;
    case 'snowy':
      return <Snowflake className="w-3.5 h-3.5 text-cyan-200" />;
  }
}

export const MatchHud: React.FC<MatchHudProps> = ({
  mode,
  distance,
  weatherId,
  wind,
  turnPhase,
  participants,
  arrowsRemaining,
  arrowsPerPlayer,
  timeRemainingSec,
  drawPower,
  reticlePos,
  lastShot,
  activeBot,
  muted,
  onToggleMute,
  onPause,
  onStartDraw,
  onReleaseDraw,
  onCancelDraw,
}) => {
  const player = participants.find((p) => p.isPlayer);
  const topOpponent = participants
    .filter((p) => !p.isPlayer)
    .sort((a, b) => b.totalScore - a.totalScore)[0];
  const weather = WEATHERS[weatherId];

  const canInteract = turnPhase === 'player_aim' || turnPhase === 'player_drawing';
  const isDrawing = turnPhase === 'player_drawing';
  const showReticle = canInteract;

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between z-20">
      {/* TOP HUD */}
      <div className="p-3 pt-3.5 space-y-2 bg-gradient-to-b from-black/65 via-black/30 to-transparent">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onPause}
            className="pointer-events-auto min-w-[44px] min-h-[44px] rounded-xl bg-stone-950/75 border border-white/15 flex items-center justify-center text-stone-100 active:scale-95 transition-transform"
            aria-label="Duraklat"
          >
            <Pause className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3 bg-stone-950/75 border border-white/12 rounded-xl px-3.5 py-2 text-xs text-stone-100">
            <span className="font-mono-num font-bold text-amber-300">{distance} m</span>
            <span className="text-stone-500">·</span>
            <span className="flex items-center gap-1.5 font-medium whitespace-nowrap">
              <WeatherIcon weatherId={weatherId} />
              {weather.name}
            </span>
            {mode === 'timed' ? (
              <>
                <span className="text-stone-500">·</span>
                <span className="flex items-center gap-1 font-mono-num font-bold text-rose-300">
                  <Timer className="w-3.5 h-3.5" />
                  {timeRemainingSec}s
                </span>
              </>
            ) : (
              <>
                <span className="text-stone-500">·</span>
                <span className="font-mono-num text-stone-200 whitespace-nowrap">
                  Ok {arrowsRemaining}/{arrowsPerPlayer}
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            className="pointer-events-auto min-w-[44px] min-h-[44px] rounded-xl bg-stone-950/75 border border-white/15 flex items-center justify-center text-stone-100 active:scale-95 transition-transform"
            aria-label={muted ? 'Sesi Aç' : 'Sesi Kapat'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-stone-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>

        {/* Score + Wind Row */}
        <div className="flex items-center justify-between gap-2">
          <WindCompass wind={wind} />

          <div className="flex items-center gap-3 bg-stone-950/75 border border-white/12 rounded-xl px-3 py-1.5 text-right">
            <div>
              <div className="text-[10px] text-stone-400">Sen</div>
              <div className="font-mono-num text-base font-bold text-white leading-tight">
                {player?.totalScore ?? 0}
              </div>
            </div>
            {topOpponent && (
              <>
                <div className="w-px h-6 bg-white/15" />
                <div>
                  <div className="text-[10px] text-stone-400 max-w-[64px] truncate">
                    {topOpponent.name}
                  </div>
                  <div className="font-mono-num text-base font-bold text-sky-300 leading-tight">
                    {topOpponent.totalScore}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* CENTER SIGHT RETICLE & CALLOUTS */}
      <div className="relative flex-1">
        {showReticle && (
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            style={{
              left: `${Math.min(92, Math.max(8, reticlePos.x))}%`,
              top: `${Math.min(88, Math.max(12, reticlePos.y))}%`,
            }}
          >
            <div
              className="rounded-full border-2 transition-transform duration-75 flex items-center justify-center"
              style={{
                width: `${44 - drawPower * 16}px`,
                height: `${44 - drawPower * 16}px`,
                borderColor: drawPower > 0.88 ? '#fbbf24' : 'rgba(255,255,255,0.85)',
                boxShadow: '0 0 0 1px rgba(0,0,0,0.55)',
              }}
            >
              <div className="w-1.5 h-1.5 rounded-full bg-rose-500 ring-1 ring-black/60" />
            </div>
          </div>
        )}

        {/* Active Bot Turn Banner */}
        {(turnPhase === 'bot_prepare' || turnPhase === 'bot_aiming') && activeBot && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-stone-950/85 border border-sky-400/30 rounded-xl px-4 py-2 text-center shadow-xl">
            <div className="text-xs font-semibold text-sky-300">{activeBot.name}</div>
            <div className="text-[11px] text-stone-300">
              {turnPhase === 'bot_aiming' ? 'Yayı geriyor ve rüzgârı ölçüyor...' : 'Atış pozisyonu alıyor'}
            </div>
          </div>
        )}

        {/* Tie-breaker Banner */}
        {turnPhase === 'tie_breaker_intro' && (
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-72 bg-stone-950/90 border border-amber-400/50 rounded-2xl px-5 py-4 text-center shadow-2xl">
            <div className="font-display text-2xl font-bold text-amber-400 tracking-wide">
              BERABERLİK ATIŞI
            </div>
            <div className="text-xs text-stone-300 mt-1">
              Liderlik için tek ok altın atışı yapılıyor!
            </div>
          </div>
        )}

        {/* Impact Score Popup */}
        {turnPhase === 'impact_view' && lastShot && (
          <div
            key={`${lastShot.shooterId}_${lastShot.roundIndex}_${lastShot.score}`}
            className="animate-score-pop absolute top-8 left-1/2 -translate-x-1/2 text-center pointer-events-none"
          >
            {lastShot.isBullseye ? (
              <div className="bg-amber-500/95 text-stone-950 px-5 py-2 rounded-2xl shadow-2xl border border-amber-200">
                <div className="font-display text-3xl font-extrabold tracking-wide leading-none">
                  {lastShot.isInnerX ? 'PERFECT! 10X' : 'BULLSEYE! 10'}
                </div>
                <div className="text-[11px] font-bold uppercase tracking-wider mt-0.5">
                  Tam Merkez İsabet
                </div>
              </div>
            ) : lastShot.missed ? (
              <div className="bg-stone-900/90 text-stone-200 px-5 py-2 rounded-2xl shadow-xl border border-white/15">
                <div className="font-display text-2xl font-bold leading-none">ISKA · 0</div>
                <div className="text-[11px] text-stone-400 mt-0.5">
                  {lastShot.hitGround ? 'Ok erken düştü' : 'Hedefi ıskaladı'}
                </div>
              </div>
            ) : (
              <div className="bg-stone-950/88 text-white px-5 py-2 rounded-2xl shadow-xl border border-white/15">
                <div className="font-display text-3xl font-extrabold leading-none text-amber-300">
                  +{lastShot.score} PUAN
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* BOTTOM THUMB CONTROLS */}
      <div className="p-4 pb-5 space-y-3 bg-gradient-to-t from-black/80 via-black/45 to-transparent">
        {/* Player Arrow History Strip */}
        {player && player.scores.length > 0 && mode !== 'timed' && (
          <div className="flex items-center justify-center gap-1.5">
            {Array.from({ length: arrowsPerPlayer }).map((_, idx) => {
              const s = player.scores[idx];
              const hasShot = s !== undefined;
              return (
                <div
                  key={idx}
                  className={`w-7 h-7 rounded-lg font-mono-num text-xs font-bold flex items-center justify-center border ${
                    !hasShot
                      ? 'bg-stone-900/60 border-white/10 text-stone-500'
                      : s === 10
                        ? 'bg-amber-400 text-stone-950 border-amber-200'
                        : s >= 7
                          ? 'bg-rose-600/90 text-white border-rose-400/50'
                          : s >= 1
                            ? 'bg-sky-700/80 text-white border-sky-400/40'
                            : 'bg-stone-800 text-stone-400 border-stone-600'
                  }`}
                >
                  {hasShot ? s : '·'}
                </div>
              );
            })}
          </div>
        )}

        {/* Draw Power Bar */}
        {canInteract && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] px-0.5">
              <span className="text-stone-300 font-medium">Yay Germe Gücü</span>
              <span className="font-mono-num font-bold text-amber-300">
                %{Math.round(drawPower * 100)}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-stone-900/90 border border-white/15 overflow-hidden">
              <div
                className="h-full transition-[width] duration-75 rounded-full"
                style={{
                  width: `${Math.round(drawPower * 100)}%`,
                  background:
                    drawPower > 0.85
                      ? 'linear-gradient(90deg, #f59e0b, #fde047)'
                      : 'linear-gradient(90deg, #38bdf8, #f59e0b)',
                }}
              />
            </div>
          </div>
        )}

        {/* Primary Thumb Action */}
        {canInteract ? (
          <div className="flex items-center gap-2.5">
            {isDrawing && (
              <button
                type="button"
                onClick={onCancelDraw}
                className="pointer-events-auto min-h-[56px] px-4 rounded-2xl bg-stone-900/90 border border-white/20 text-stone-200 font-semibold text-sm flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
              >
                <X className="w-4 h-4" />
                İptal
              </button>
            )}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                onStartDraw();
              }}
              onPointerUp={(e) => {
                e.preventDefault();
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
                onReleaseDraw();
              }}
              onPointerCancel={() => {
                if (isDrawing) onCancelDraw();
              }}
              className={`pointer-events-auto flex-1 min-h-[56px] rounded-2xl font-display text-xl font-bold tracking-wide shadow-xl transition-transform select-none touch-none ${
                isDrawing
                  ? 'bg-amber-400 text-stone-950 scale-[0.98] border-2 border-amber-200'
                  : 'bg-amber-500 hover:bg-amber-400 text-stone-950 border border-amber-300/60 active:scale-[0.98]'
              }`}
            >
              {isDrawing ? 'BIRAK VE ATEŞ ET' : 'YAYI GERMEK İÇİN BASILI TUT'}
            </button>
          </div>
        ) : (
          <div className="text-center text-xs text-stone-300 py-3 font-medium">
            {turnPhase === 'arrow_flight'
              ? 'Ok hedefe ilerliyor...'
              : turnPhase === 'impact_view'
                ? 'İsabet noktası inceleniyor...'
                : 'Sıra bekleniyor...'}
          </div>
        )}

        {turnPhase === 'player_aim' && (
          <div className="text-center text-[11px] text-stone-300/85">
            Nişan almak için ekranda sürükle · Rüzgârı hesaba kat
          </div>
        )}
      </div>
    </div>
  );
};
