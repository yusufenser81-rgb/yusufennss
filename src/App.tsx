import { useCallback, useEffect, useRef, useState } from 'react';
import { Home, Play, RotateCcw } from 'lucide-react';
import { MainMenu } from './components/MainMenu';
import { MatchHud } from './components/MatchHud';
import { MatchSummaryModal } from './components/MatchSummaryModal';
import { ShopModal } from './components/ShopModal';
import { SplashScreen } from './components/SplashScreen';
import { soundEngine } from './game/audio';
import {
  ArcheryViewport,
  ViewportStateBridge,
} from './game/ArcheryViewport';
import {
  ARENAS,
  ARROWS,
  BOWS,
  LEVELS,
  OUTFITS,
  TRAILS,
  WEATHERS,
  loadProgress,
  pickBotsForPool,
  saveProgress,
} from './game/data';
import {
  SimulationStepResult,
  computeBotShot,
  generateWind,
  simulateArrowFlight,
  solveAimForTarget,
} from './game/physics';
import {
  ArenaId,
  BotProfile,
  MatchConfig,
  MatchParticipant,
  PlayerProgress,
  ShotRecord,
  TrailEffectId,
  TurnPhase,
  WindState,
} from './game/types';

const ZERO_WIND: WindState = {
  speedKmh: 0,
  angleDeg: 0,
  vx: 0,
  vz: 0,
  label: 'Sakin',
  strengthLabel: 'Hafif',
};

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [showSplash, setShowSplash] = useState(true);
  const [muted, setMuted] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [paused, setPaused] = useState(false);

  const [matchConfig, setMatchConfig] = useState<MatchConfig | null>(null);
  const [turnPhase, setTurnPhase] = useState<TurnPhase>('menu');
  const [wind, setWind] = useState<WindState>(ZERO_WIND);
  const [participants, setParticipants] = useState<MatchParticipant[]>([]);
  const [currentRound, setCurrentRound] = useState(0);
  const [arrowsRemaining, setArrowsRemaining] = useState(3);
  const [timeRemainingSec, setTimeRemainingSec] = useState(60);

  const [drawPower, setDrawPower] = useState(0);
  const [aimYaw, setAimYaw] = useState(0);
  const [aimPitch, setAimPitch] = useState(0);
  const [reticlePos, setReticlePos] = useState({ x: 50, y: 45 });

  const [lastShot, setLastShot] = useState<ShotRecord | null>(null);
  const [activeBot, setActiveBot] = useState<BotProfile | null>(null);
  const [matchRewards, setMatchRewards] = useState({ gold: 0, xp: 0, playerWon: false });

  // Refs for real-time loops & async turn timeouts
  const bridgeRef = useRef<ViewportStateBridge>({
    arenaId: 'forest',
    weatherId: 'sunny',
    distance: 30,
    turnPhase: 'menu',
    wind: ZERO_WIND,
    playerBowId: progress.equippedBow,
    playerArrowId: progress.equippedArrow,
    playerOutfitId: progress.equippedOutfit,
    playerTrailId: progress.equippedTrail,
    activeBot: null,
    botTargetAim: null,
    drawPower: 0,
    aimYaw: 0,
    aimPitch: 0,
    activeFlight: null,
    clearArrowsSignal: 0,
  });

  const drawRafRef = useRef<number>(0);
  const drawStartRef = useRef<number>(0);
  const drawPowerRef = useRef<number>(0);
  const swayRef = useRef({ x: 0, y: 0 });
  const timeoutsRef = useRef<number[]>([]);
  const matchConfigRef = useRef<MatchConfig | null>(null);
  const participantsRef = useRef<MatchParticipant[]>([]);
  const windRef = useRef<WindState>(ZERO_WIND);
  const roundRef = useRef(0);
  const isTieBreakerRef = useRef(false);
  const timeRemainingRef = useRef(60);

  matchConfigRef.current = matchConfig;
  participantsRef.current = participants;
  windRef.current = wind;
  roundRef.current = currentRound;
  timeRemainingRef.current = timeRemainingSec;

  // Keep bridgeRef synced with React state
  useEffect(() => {
    bridgeRef.current.arenaId = matchConfig?.arenaId ?? 'forest';
    bridgeRef.current.weatherId = matchConfig?.weatherId ?? 'sunny';
    bridgeRef.current.distance = matchConfig?.distance ?? 30;
    bridgeRef.current.turnPhase = turnPhase;
    bridgeRef.current.wind = wind;
    bridgeRef.current.playerBowId = progress.equippedBow;
    bridgeRef.current.playerArrowId = progress.equippedArrow;
    bridgeRef.current.playerOutfitId = progress.equippedOutfit;
    bridgeRef.current.playerTrailId = progress.equippedTrail;
    bridgeRef.current.activeBot = activeBot;
    bridgeRef.current.drawPower = drawPower;
    bridgeRef.current.aimYaw = aimYaw;
    bridgeRef.current.aimPitch = aimPitch;
  }, [matchConfig, turnPhase, wind, progress, activeBot, drawPower, aimYaw, aimPitch]);

  const clearScheduledTimeouts = useCallback(() => {
    timeoutsRef.current.forEach((id) => window.clearTimeout(id));
    timeoutsRef.current = [];
  }, []);

  const scheduleTimeout = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timeoutsRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    return () => {
      clearScheduledTimeouts();
      cancelAnimationFrame(drawRafRef.current);
      soundEngine.stopAmbient();
    };
  }, [clearScheduledTimeouts]);

  const updateAndSaveProgress = useCallback((updater: (prev: PlayerProgress) => PlayerProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveProgress(next);
      return next;
    });
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const finishMatch = useCallback(
    (finalParticipants: MatchParticipant[]) => {
      const cfg = matchConfigRef.current;
      if (!cfg) return;

      soundEngine.stopAmbient();
      setTurnPhase('match_over');

      const player = finalParticipants.find((p) => p.isPlayer)!;
      const sorted = [...finalParticipants].sort((a, b) => {
        if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
        if ((b.tieBreakerScore ?? -1) !== (a.tieBreakerScore ?? -1)) {
          return (b.tieBreakerScore ?? -1) - (a.tieBreakerScore ?? -1);
        }
        return b.bullseyes - a.bullseyes;
      });
      const playerWon =
        cfg.mode === 'solo' && cfg.levelSpec
          ? player.totalScore >= cfg.levelSpec.targetScore
          : cfg.mode === 'timed'
            ? player.totalScore >= 35
            : sorted[0]?.isPlayer ?? false;

      let rewardGold = 40 + player.totalScore * 2 + player.bullseyes * 15;
      let rewardXp = 30 + player.totalScore * 2;
      if (cfg.levelSpec && playerWon) {
        rewardGold = cfg.levelSpec.rewardGold + player.bullseyes * 20;
        rewardXp = cfg.levelSpec.rewardXp;
      } else if (cfg.mode === 'tournament' && playerWon) {
        const roundMult = cfg.tournamentRound ?? 1;
        rewardGold += roundMult * 180;
        rewardXp += roundMult * 120;
      }

      if (playerWon) {
        soundEngine.playWin();
      } else {
        soundEngine.playLose();
      }

      setMatchRewards({ gold: rewardGold, xp: rewardXp, playerWon });

      updateAndSaveProgress((prev) => {
        let nextLevelReached = prev.levelReached;
        if (cfg.levelSpec && playerWon && cfg.levelSpec.level >= prev.levelReached) {
          nextLevelReached = Math.min(LEVELS.length, cfg.levelSpec.level + 1);
        }
        const unlockedArenas = new Set<ArenaId>(prev.unlockedArenas);
        Object.values(ARENAS).forEach((arena) => {
          if (nextLevelReached >= arena.unlockLevel) {
            unlockedArenas.add(arena.id);
          }
        });

        return {
          ...prev,
          gold: prev.gold + rewardGold,
          xp: prev.xp + rewardXp,
          levelReached: nextLevelReached,
          unlockedArenas: Array.from(unlockedArenas),
          matchesWon: prev.matchesWon + (playerWon ? 1 : 0),
          totalShots: prev.totalShots + player.scores.length + (player.tieBreakerScore !== null ? 1 : 0),
          totalBullseyes: prev.totalBullseyes + player.bullseyes,
        };
      });
    },
    [updateAndSaveProgress]
  );

  // Timed mode countdown
  useEffect(() => {
    if (!matchConfig || matchConfig.mode !== 'timed') return;
    if (paused || turnPhase === 'menu' || turnPhase === 'match_over') return;

    const timer = window.setInterval(() => {
      setTimeRemainingSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [matchConfig, paused, turnPhase]);

  // Trigger timed mode end when clock hits 0 and not mid-flight
  useEffect(() => {
    if (
      matchConfig?.mode === 'timed' &&
      timeRemainingSec <= 0 &&
      (turnPhase === 'player_aim' || turnPhase === 'player_drawing')
    ) {
      cancelAnimationFrame(drawRafRef.current);
      setDrawPower(0);
      finishMatch(participantsRef.current);
    }
  }, [matchConfig, timeRemainingSec, turnPhase, finishMatch]);

  const startMatch = useCallback(
    (config: MatchConfig) => {
      clearScheduledTimeouts();
      cancelAnimationFrame(drawRafRef.current);
      soundEngine.unlock();

      const outfit = OUTFITS.find((o) => o.id === progress.equippedOutfit) ?? OUTFITS[0];
      const weather = WEATHERS[config.weatherId];
      const initialWind = generateWind(weather, config.distance);

      const initialParticipants: MatchParticipant[] = [
        {
          id: 'player',
          name: 'Sen',
          isPlayer: true,
          tunicColor: outfit.tunicColor,
          trimColor: outfit.trimColor,
          scores: [],
          totalScore: 0,
          bullseyes: 0,
          tieBreakerScore: null,
        },
        ...config.bots.map((b) => ({
          id: b.id,
          name: b.name,
          isPlayer: false,
          difficulty: b.difficulty,
          tunicColor: b.tunicColor,
          trimColor: b.trimColor,
          scores: [],
          totalScore: 0,
          bullseyes: 0,
          tieBreakerScore: null,
        })),
      ];

      isTieBreakerRef.current = false;
      setMatchConfig(config);
      setParticipants(initialParticipants);
      setWind(initialWind);
      setCurrentRound(0);
      setArrowsRemaining(config.arrowsPerPlayer);
      setTimeRemainingSec(config.timeLimitSec ?? 60);
      setDrawPower(0);
      setAimYaw((Math.random() - 0.5) * 0.012);
      setAimPitch((Math.random() - 0.5) * 0.01);
      setLastShot(null);
      setActiveBot(null);
      setPaused(false);
      setShopOpen(false);
      bridgeRef.current.activeFlight = null;
      bridgeRef.current.clearArrowsSignal += 1;
      setTurnPhase('player_aim');

      soundEngine.startAmbient(config.weatherId, initialWind.speedKmh);
    },
    [clearScheduledTimeouts, progress.equippedOutfit]
  );

  const runBotTurnsOrAdvance = useCallback(
    (updatedParticipants: MatchParticipant[], tiedIds?: string[]) => {
      const cfg = matchConfigRef.current;
      if (!cfg) return;

      const botsToShoot = tiedIds
        ? cfg.bots.filter((b) => tiedIds.includes(b.id))
        : cfg.bots;

      const weather = WEATHERS[cfg.weatherId];

      const stepBot = (botIdx: number, currentList: MatchParticipant[]) => {
        if (botIdx >= botsToShoot.length) {
          // Round finished! Check if match over or tie-breaker needed
          setActiveBot(null);
          bridgeRef.current.botTargetAim = null;

          if (isTieBreakerRef.current) {
            // Evaluate tie-breaker scores
            const maxTotal = Math.max(...currentList.map((p) => p.totalScore));
            const topGroup = currentList.filter((p) => p.totalScore === maxTotal);
            const maxTie = Math.max(...topGroup.map((p) => p.tieBreakerScore ?? 0));
            const stillTied = topGroup.filter((p) => (p.tieBreakerScore ?? 0) === maxTie);

            if (stillTied.length > 1 && stillTied.some((p) => p.isPlayer)) {
              // Another tie-breaker arrow
              setTurnPhase('tie_breaker_intro');
              scheduleTimeout(() => {
                setTurnPhase('player_aim');
              }, 1400);
              return;
            }
            finishMatch(currentList);
            return;
          }

          const nextRound = roundRef.current + 1;
          if (nextRound >= cfg.arrowsPerPlayer) {
            // Check for tie at 1st place in competitive modes
            if (cfg.bots.length > 0) {
              const maxScore = Math.max(...currentList.map((p) => p.totalScore));
              const leaders = currentList.filter((p) => p.totalScore === maxScore);
              if (leaders.length > 1 && leaders.some((p) => p.isPlayer)) {
                isTieBreakerRef.current = true;
                const nextWind = generateWind(weather, cfg.distance);
                setWind(nextWind);
                setTurnPhase('tie_breaker_intro');
                scheduleTimeout(() => {
                  setTurnPhase('player_aim');
                }, 1600);
                return;
              }
            }
            finishMatch(currentList);
            return;
          }

          // Advance to next round & shift wind realistically
          const nextWind = generateWind(weather, cfg.distance);
          setWind(nextWind);
          setCurrentRound(nextRound);
          setArrowsRemaining(cfg.arrowsPerPlayer - nextRound);
          setDrawPower(0);
          setTurnPhase('player_aim');
          return;
        }

        const bot = botsToShoot[botIdx];
        setActiveBot(bot);
        setTurnPhase('bot_prepare');

        scheduleTimeout(() => {
          const shotPlan = computeBotShot(
            bot.difficulty,
            cfg.distance,
            windRef.current,
            weather
          );
          setTurnPhase('bot_aiming');
          soundEngine.playDraw();
          bridgeRef.current.botTargetAim = {
            yaw: shotPlan.aimYaw,
            pitch: shotPlan.aimPitch,
            draw: shotPlan.drawPower,
          };

          scheduleTimeout(() => {
            const sim = simulateArrowFlight({
              aimYaw: shotPlan.aimYaw,
              aimPitch: shotPlan.aimPitch,
              initialSpeed: shotPlan.initialSpeed,
              wind: windRef.current,
              weather,
              windCut: 0.1,
              distance: cfg.distance,
            });

            soundEngine.playRelease(shotPlan.drawPower);
            soundEngine.playFlightWhistle(sim.flightTime);

            bridgeRef.current.activeFlight = {
              simulation: sim,
              shaftColor: '#cbd5e1',
              fletchingColor: bot.trimColor,
              trailId: 'classic',
              shooterName: bot.name,
              isPlayer: false,
              onComplete: (completedSim: SimulationStepResult) => {
                const record: ShotRecord = {
                  shooterId: bot.id,
                  roundIndex: roundRef.current,
                  score: completedSim.score,
                  isBullseye: completedSim.isBullseye,
                  isInnerX: completedSim.isInnerX,
                  hitX: completedSim.hitX,
                  hitY: completedSim.hitY,
                  missed: completedSim.missed,
                  hitGround: completedSim.hitGround,
                };
                setLastShot(record);
                setTurnPhase('impact_view');

                const nextList = currentList.map((p) => {
                  if (p.id !== bot.id) return p;
                  if (isTieBreakerRef.current) {
                    return {
                      ...p,
                      tieBreakerScore: completedSim.score,
                      bullseyes: p.bullseyes + (completedSim.isBullseye ? 1 : 0),
                    };
                  }
                  return {
                    ...p,
                    scores: [...p.scores, completedSim.score],
                    totalScore: p.totalScore + completedSim.score,
                    bullseyes: p.bullseyes + (completedSim.isBullseye ? 1 : 0),
                  };
                });
                setParticipants(nextList);

                scheduleTimeout(() => {
                  stepBot(botIdx + 1, nextList);
                }, 900);
              },
            };
            setTurnPhase('arrow_flight');
          }, 580);
        }, 380);
      };

      stepBot(0, updatedParticipants);
    },
    [finishMatch, scheduleTimeout]
  );

  const handleAimChange = useCallback((deltaYaw: number, deltaPitch: number) => {
    setAimYaw((prev) => Math.max(-0.24, Math.min(0.24, prev + deltaYaw)));
    setAimPitch((prev) => Math.max(-0.18, Math.min(0.24, prev + deltaPitch)));
  }, []);

  const handleReticleProject = useCallback(
    (sx: number, sy: number, swayX: number, swayY: number) => {
      setReticlePos({ x: sx, y: sy });
      swayRef.current = { x: swayX, y: swayY };
    },
    []
  );

  const startDraw = useCallback(() => {
    if (turnPhase !== 'player_aim' || paused) return;
    soundEngine.unlock();
    soundEngine.playDraw();
    setTurnPhase('player_drawing');
    drawStartRef.current = performance.now();
    drawPowerRef.current = 0.12;
    setDrawPower(0.12);

    const bow = BOWS.find((b) => b.id === progress.equippedBow) ?? BOWS[0];
    const chargeMs = 950 / bow.drawSpeed;

    const animateDraw = (now: number) => {
      const elapsed = now - drawStartRef.current;
      const power = Math.min(1, 0.12 + (elapsed / chargeMs) * 0.88);
      drawPowerRef.current = power;
      setDrawPower(power);
      if (power < 1) {
        drawRafRef.current = requestAnimationFrame(animateDraw);
      }
    };
    drawRafRef.current = requestAnimationFrame(animateDraw);
  }, [turnPhase, paused, progress.equippedBow]);

  const cancelDraw = useCallback(() => {
    cancelAnimationFrame(drawRafRef.current);
    drawPowerRef.current = 0;
    setDrawPower(0);
    if (turnPhase === 'player_drawing') {
      setTurnPhase('player_aim');
    }
  }, [turnPhase]);

  const releaseDraw = useCallback(() => {
    if (turnPhase !== 'player_drawing') return;
    cancelAnimationFrame(drawRafRef.current);

    const cfg = matchConfigRef.current;
    if (!cfg) return;

    const bow = BOWS.find((b) => b.id === progress.equippedBow) ?? BOWS[0];
    const arrow = ARROWS.find((a) => a.id === progress.equippedArrow) ?? ARROWS[0];
    const weather = WEATHERS[cfg.weatherId];

    const finalPower = Math.max(0.2, drawPowerRef.current);
    const maxSpeed = bow.baseSpeed + arrow.speedBonus;
    const initialSpeed = maxSpeed * (0.45 + 0.55 * finalPower);
    const windCut = bow.windCut + arrow.windCutBonus;

    // Compute zeroed sight pitch so neutral reticle corresponds to calm full-draw center
    const zeroPitch = solveAimForTarget(
      cfg.distance,
      maxSpeed,
      ZERO_WIND,
      weather,
      windCut,
      0,
      0,
      1
    ).aimPitch;

    const shotYaw = aimYaw + swayRef.current.x;
    const shotPitch = zeroPitch + aimPitch + swayRef.current.y;

    const sim = simulateArrowFlight({
      aimYaw: shotYaw,
      aimPitch: shotPitch,
      initialSpeed,
      wind: windRef.current,
      weather,
      windCut,
      distance: cfg.distance,
    });

    soundEngine.playRelease(finalPower);
    soundEngine.playFlightWhistle(sim.flightTime);
    drawPowerRef.current = 0;
    setDrawPower(0);

    bridgeRef.current.activeFlight = {
      simulation: sim,
      shaftColor: arrow.shaftColor,
      fletchingColor: arrow.fletchingColor,
      trailId: progress.equippedTrail,
      shooterName: 'Sen',
      isPlayer: true,
      onComplete: (completedSim: SimulationStepResult) => {
        const record: ShotRecord = {
          shooterId: 'player',
          roundIndex: roundRef.current,
          score: completedSim.score,
          isBullseye: completedSim.isBullseye,
          isInnerX: completedSim.isInnerX,
          hitX: completedSim.hitX,
          hitY: completedSim.hitY,
          missed: completedSim.missed,
          hitGround: completedSim.hitGround,
        };
        setLastShot(record);
        setTurnPhase('impact_view');

        const updatedParticipants = participantsRef.current.map((p) => {
          if (!p.isPlayer) return p;
          if (isTieBreakerRef.current) {
            return {
              ...p,
              tieBreakerScore: completedSim.score,
              bullseyes: p.bullseyes + (completedSim.isBullseye ? 1 : 0),
            };
          }
          return {
            ...p,
            scores: [...p.scores, completedSim.score],
            totalScore: p.totalScore + completedSim.score,
            bullseyes: p.bullseyes + (completedSim.isBullseye ? 1 : 0),
          };
        });
        setParticipants(updatedParticipants);

        if (cfg.mode === 'timed') {
          scheduleTimeout(() => {
            if (timeRemainingRef.current <= 0) {
              finishMatch(updatedParticipants);
              return;
            }
            if ((updatedParticipants[0]?.scores.length ?? 0) % 3 === 0) {
              setWind(generateWind(weather, cfg.distance));
            }
            setTurnPhase('player_aim');
          }, 800);
          return;
        }

        scheduleTimeout(() => {
          if (isTieBreakerRef.current) {
            const maxTotal = Math.max(...updatedParticipants.map((p) => p.totalScore));
            const tiedIds = updatedParticipants
              .filter((p) => p.totalScore === maxTotal && !p.isPlayer)
              .map((p) => p.id);
            runBotTurnsOrAdvance(updatedParticipants, tiedIds);
          } else {
            runBotTurnsOrAdvance(updatedParticipants);
          }
        }, 1250);
      },
    };
    setTurnPhase('arrow_flight');
  }, [
    turnPhase,
    drawPower,
    aimYaw,
    aimPitch,
    progress,
    finishMatch,
    runBotTurnsOrAdvance,
    scheduleTimeout,
  ]);

  // Shop handlers
  const handleBuyOrEquipBow = (bowId: string) => {
    const bow = BOWS.find((b) => b.id === bowId);
    if (!bow) return;
    updateAndSaveProgress((prev) => {
      if (prev.ownedBows.includes(bowId)) {
        return { ...prev, equippedBow: bowId };
      }
      if (prev.gold < bow.price) return prev;
      return {
        ...prev,
        gold: prev.gold - bow.price,
        ownedBows: [...prev.ownedBows, bowId],
        equippedBow: bowId,
      };
    });
  };

  const handleBuyOrEquipArrow = (arrowId: string) => {
    const arrow = ARROWS.find((a) => a.id === arrowId);
    if (!arrow) return;
    updateAndSaveProgress((prev) => {
      if (prev.ownedArrows.includes(arrowId)) {
        return { ...prev, equippedArrow: arrowId };
      }
      if (prev.gold < arrow.price) return prev;
      return {
        ...prev,
        gold: prev.gold - arrow.price,
        ownedArrows: [...prev.ownedArrows, arrowId],
        equippedArrow: arrowId,
      };
    });
  };

  const handleBuyOrEquipOutfit = (outfitId: string) => {
    const outfit = OUTFITS.find((o) => o.id === outfitId);
    if (!outfit) return;
    updateAndSaveProgress((prev) => {
      if (prev.ownedOutfits.includes(outfitId)) {
        return { ...prev, equippedOutfit: outfitId };
      }
      if (prev.gold < outfit.price) return prev;
      return {
        ...prev,
        gold: prev.gold - outfit.price,
        ownedOutfits: [...prev.ownedOutfits, outfitId],
        equippedOutfit: outfitId,
      };
    });
  };

  const handleBuyOrEquipTrail = (trailId: TrailEffectId) => {
    const trail = TRAILS.find((t) => t.id === trailId);
    if (!trail) return;
    updateAndSaveProgress((prev) => {
      if (prev.ownedTrails.includes(trailId)) {
        return { ...prev, equippedTrail: trailId };
      }
      if (prev.gold < trail.price) return prev;
      return {
        ...prev,
        gold: prev.gold - trail.price,
        ownedTrails: [...prev.ownedTrails, trailId],
        equippedTrail: trailId,
      };
    });
  };

  const handleBuyArena = (arenaId: ArenaId) => {
    const arena = ARENAS[arenaId];
    updateAndSaveProgress((prev) => {
      if (prev.unlockedArenas.includes(arenaId) || prev.gold < arena.price) return prev;
      return {
        ...prev,
        gold: prev.gold - arena.price,
        unlockedArenas: [...prev.unlockedArenas, arenaId],
      };
    });
  };

  const handleNextProgression = () => {
    if (!matchConfig) return;
    if (matchConfig.mode === 'tournament' && (matchConfig.tournamentRound ?? 1) < 3) {
      const nextRound = (matchConfig.tournamentRound ?? 1) + 1;
      if (nextRound === 2) {
        startMatch({
          mode: 'tournament',
          arenaId: 'mountain',
          weatherId: 'cloudy',
          distance: 50,
          arrowsPerPlayer: 3,
          bots: pickBotsForPool(['hard'], 1),
          tournamentRound: 2,
        });
      } else {
        startMatch({
          mode: 'tournament',
          arenaId: 'olympic',
          weatherId: 'stormy',
          distance: 80,
          arrowsPerPlayer: 3,
          bots: pickBotsForPool(['pro'], 1),
          tournamentRound: 3,
        });
      }
      return;
    }

    if (matchConfig.levelSpec) {
      const nextLvl = LEVELS.find((l) => l.level === matchConfig.levelSpec!.level + 1);
      if (nextLvl) {
        startMatch({
          mode: matchConfig.mode,
          levelSpec: nextLvl,
          arenaId: nextLvl.arena,
          weatherId: nextLvl.weather,
          distance: nextLvl.distance,
          arrowsPerPlayer: 3,
          bots:
            matchConfig.mode === 'bot_match'
              ? pickBotsForPool(nextLvl.botPool, 1)
              : [],
        });
      }
    }
  };

  const handleReturnToMenu = () => {
    clearScheduledTimeouts();
    cancelAnimationFrame(drawRafRef.current);
    soundEngine.stopAmbient();
    bridgeRef.current.activeFlight = null;
    bridgeRef.current.clearArrowsSignal += 1;
    setPaused(false);
    setMatchConfig(null);
    setTurnPhase('menu');
  };

  const canAdvanceTournament =
    matchConfig?.mode === 'tournament' &&
    matchRewards.playerWon &&
    (matchConfig.tournamentRound ?? 1) < 3;

  const hasNextLevel =
    Boolean(matchConfig?.levelSpec) &&
    matchConfig!.levelSpec!.level < LEVELS.length;

  return (
    <div className="w-full h-[100dvh] bg-stone-950 flex items-center justify-center overflow-hidden">
      {/* 9:16 Portrait Game Frame */}
      <div className="relative w-full h-full sm:h-[min(100dvh,880px)] sm:aspect-[9/16] sm:w-auto sm:max-w-full sm:rounded-3xl sm:border sm:border-white/15 sm:shadow-2xl overflow-hidden bg-stone-900">
        {/* Dedicated Three.js 3D Viewport */}
        <ArcheryViewport
          bridgeRef={bridgeRef}
          onAimChange={handleAimChange}
          onReticleProject={handleReticleProject}
          interactive={!paused && (turnPhase === 'player_aim' || turnPhase === 'player_drawing')}
        />

        {/* Active Match HUD */}
        {matchConfig && turnPhase !== 'menu' && turnPhase !== 'match_over' && (
          <MatchHud
            mode={matchConfig.mode}
            distance={matchConfig.distance}
            weatherId={matchConfig.weatherId}
            wind={wind}
            turnPhase={turnPhase}
            participants={participants}
            arrowsRemaining={arrowsRemaining}
            arrowsPerPlayer={matchConfig.arrowsPerPlayer}
            timeRemainingSec={timeRemainingSec}
            drawPower={drawPower}
            reticlePos={reticlePos}
            lastShot={lastShot}
            activeBot={activeBot}
            muted={muted}
            onToggleMute={toggleMute}
            onPause={() => setPaused(true)}
            onStartDraw={startDraw}
            onReleaseDraw={releaseDraw}
            onCancelDraw={cancelDraw}
          />
        )}

        {/* Main Menu */}
        {turnPhase === 'menu' && !shopOpen && (
          <MainMenu
            progress={progress}
            muted={muted}
            onToggleMute={toggleMute}
            onOpenShop={() => setShopOpen(true)}
            onStartMatch={startMatch}
          />
        )}

        {/* Equipment & Arena Shop */}
        {shopOpen && (
          <ShopModal
            progress={progress}
            onClose={() => setShopOpen(false)}
            onBuyOrEquipBow={handleBuyOrEquipBow}
            onBuyOrEquipArrow={handleBuyOrEquipArrow}
            onBuyOrEquipOutfit={handleBuyOrEquipOutfit}
            onBuyOrEquipTrail={handleBuyOrEquipTrail}
            onBuyArena={handleBuyArena}
          />
        )}

        {/* Pause Overlay */}
        {paused && matchConfig && turnPhase !== 'match_over' && (
          <div className="absolute inset-0 z-40 bg-stone-950/85 flex items-center justify-center p-6">
            <div className="w-full max-w-xs rounded-2xl bg-stone-900 border border-white/15 p-5 space-y-3 text-center">
              <h2 className="font-display text-2xl font-bold text-white tracking-wide">
                OYUN DURAKLATILDI
              </h2>
              <button
                type="button"
                onClick={() => setPaused(false)}
                className="w-full min-h-[48px] rounded-xl bg-amber-500 text-stone-950 font-bold text-sm flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-current" />
                Devam Et
              </button>
              <button
                type="button"
                onClick={() => startMatch(matchConfig)}
                className="w-full min-h-[48px] rounded-xl bg-stone-800 border border-white/15 text-white font-semibold text-sm flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Yeniden Başlat
              </button>
              <button
                type="button"
                onClick={handleReturnToMenu}
                className="w-full min-h-[48px] rounded-xl bg-stone-950 border border-white/10 text-stone-300 font-semibold text-sm flex items-center justify-center gap-2"
              >
                <Home className="w-4 h-4" />
                Ana Menü
              </button>
            </div>
          </div>
        )}

        {/* Match Summary Screen */}
        {turnPhase === 'match_over' && matchConfig && (
          <MatchSummaryModal
            mode={matchConfig.mode}
            participants={participants}
            playerWon={matchRewards.playerWon}
            rewardGold={matchRewards.gold}
            rewardXp={matchRewards.xp}
            targetThreshold={matchConfig.levelSpec?.targetScore}
            tournamentRound={matchConfig.tournamentRound}
            canAdvanceTournament={canAdvanceTournament}
            hasNextLevel={hasNextLevel}
            onNext={handleNextProgression}
            onReplay={() => startMatch(matchConfig)}
            onMainMenu={handleReturnToMenu}
          />
        )}

        {/* Branded Launch Splash Screen */}
        {showSplash && <SplashScreen onDone={() => setShowSplash(false)} />}
      </div>
    </div>
  );
}
