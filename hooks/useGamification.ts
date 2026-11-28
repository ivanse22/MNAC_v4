
import { useState, useEffect, useRef } from 'react';
import { UserProgress, Badge, ToastNotification, Challenge, LeaderboardEntry } from '../types';

const LEVEL_THRESHOLDS = [0, 100, 300, 600, 1000, 1500, 2500, 4000, 6000, 10000];

// Definición extendida de Badges (15 Logros)
export const BADGES_DEF: Badge[] = [
  // Exploración
  { id: 'b1', title: 'Explorador Novato', description: 'Visitaste tus primeras 3 obras.', iconName: 'MapPin', level: 'bronze', isUnlocked: false, xpReward: 50, category: 'exploration' },
  { id: 'b5', title: 'Lector Voraz', description: 'Leíste la ficha completa de 5 obras.', iconName: 'BookOpen', level: 'silver', isUnlocked: false, xpReward: 100, category: 'exploration' },
  { id: 'b6', title: 'Gran Explorador', description: 'Has visitado 20 obras diferentes.', iconName: 'Compass', level: 'gold', isUnlocked: false, xpReward: 300, category: 'exploration' },
  { id: 'b10', title: 'Viajero del Tiempo', description: 'Visitaste la Línea de Tiempo.', iconName: 'Hourglass', level: 'bronze', isUnlocked: false, xpReward: 50, category: 'exploration' },
  { id: 'b11', title: 'Cartógrafo', description: 'Consultaste el Mapa del Museo.', iconName: 'Map', level: 'bronze', isUnlocked: false, xpReward: 50, category: 'exploration' },

  // Colección
  { id: 'b2', title: 'Erudito Románico', description: 'Guardaste 2 obras del Románico.', iconName: 'Shield', level: 'silver', isUnlocked: false, xpReward: 150, category: 'collection' },
  { id: 'b4', title: 'Coleccionista', description: 'Guardaste 5 obras en total.', iconName: 'Bookmark', level: 'gold', isUnlocked: false, xpReward: 200, category: 'collection' },
  { id: 'b9', title: 'Fan del Modernismo', description: 'Guardaste 3 obras modernistas.', iconName: 'Feather', level: 'silver', isUnlocked: false, xpReward: 150, category: 'collection' },
  
  // Maestría (Quiz & AI)
  { id: 'b3', title: 'Curioso Digital', description: 'Usaste el asistente Palau IA.', iconName: 'Sparkles', level: 'bronze', isUnlocked: false, xpReward: 100, category: 'mastery' },
  { id: 'b15', title: 'Experto en Arte', description: 'Completaste 5 preguntas del Quiz.', iconName: 'BrainCircuit', level: 'gold', isUnlocked: false, xpReward: 250, category: 'mastery' },
  { id: 'b8', title: 'Nocturno', description: 'Usaste la app después de las 22:00.', iconName: 'Moon', level: 'platinum', isUnlocked: false, xpReward: 500, category: 'mastery' },

  // Social & Rachas
  { id: 'b12', title: 'Influencer de Arte', description: 'Compartiste tu perfil o un logro.', iconName: 'Share2', level: 'silver', isUnlocked: false, xpReward: 150, category: 'social' },
  { id: 'b13', title: 'Racha de Fuego', description: '3 días seguidos visitando el museo.', iconName: 'Flame', level: 'silver', isUnlocked: false, xpReward: 200, category: 'social' },
  { id: 'b14', title: 'Imparable', description: '7 días seguidos de racha.', iconName: 'Zap', level: 'gold', isUnlocked: false, xpReward: 500, category: 'social' },
  { id: 'b7', title: 'VIP del MNAC', description: 'Alcanzaste el Nivel 5.', iconName: 'Crown', level: 'platinum', isUnlocked: false, xpReward: 1000, category: 'social' },
];

// Desafíos Semanales Mock
const WEEKLY_CHALLENGES: Challenge[] = [
  { id: 'c1', title: 'Semana del Románico', description: 'Visita 3 obras del periodo Románico.', target: 3, current: 0, rewardXP: 300, completed: false, iconName: 'Shield' },
  { id: 'c2', title: 'Pregúntale a Palau', description: 'Haz 2 consultas al asistente IA.', target: 2, current: 0, rewardXP: 150, completed: false, iconName: 'MessageSquare' },
  { id: 'c3', title: 'Caza del Tesoro', description: 'Encuentra la obra "Joven Decadente".', target: 1, current: 0, rewardXP: 500, completed: false, iconName: 'Search' }
];

// Leaderboard Mock
const MOCK_LEADERBOARD: LeaderboardEntry[] = [
  { id: 'u1', name: 'Ana García', avatarId: 'User', xp: 2450, level: 6, rank: 1 },
  { id: 'u2', name: 'Marc P.', avatarId: 'Smile', xp: 2100, level: 5, rank: 2 },
  { id: 'u3', name: 'Laia Art', avatarId: 'Heart', xp: 1850, level: 4, rank: 3 },
  { id: 'u4', name: 'Jordi_99', avatarId: 'Star', xp: 1200, level: 3, rank: 4 },
];

export const useGamification = (role: string | null) => {
  const isEnabled = Boolean(role && role !== 'visitor');

  const [progress, setProgress] = useState<UserProgress>({
    xp: 0,
    level: 1,
    streak: 1,
    lastVisit: new Date().toISOString(),
    avatarId: 'User',
    unlockedBadges: [],
    readArtworks: [],
    savedCount: 0,
    quizScoreTotal: 0,
    challenges: WEEKLY_CHALLENGES
  });

  const progressRef = useRef<UserProgress>(progress);
  progressRef.current = progress;

  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  // Load from Storage (only when gamification is enabled)
  useEffect(() => {
    if (!isEnabled || !role) {
      setToasts(prev => prev.filter(t => t.type !== 'achievement'));
      return;
    }
    const stored = localStorage.getItem(`mnac_progress_${role}`);
    if (stored) {
      const parsed = JSON.parse(stored);
      const merged = { ...progressRef.current, ...parsed, challenges: parsed.challenges || WEEKLY_CHALLENGES };
      progressRef.current = merged;
      setProgress(merged);
      checkStreak(parsed);
    } else {
      localStorage.setItem(`mnac_progress_${role}`, JSON.stringify(progressRef.current));
    }
  }, [role, isEnabled]);

  // Save to Storage on Change
  useEffect(() => {
    if (!isEnabled || !role) return;
    localStorage.setItem(`mnac_progress_${role}`, JSON.stringify(progress));
  }, [progress, role, isEnabled]);

  // --- HELPERS ---

  const checkStreak = (storedProgress: UserProgress) => {
    if (!isEnabled) return;
    const lastVisitDate = new Date(storedProgress.lastVisit).setHours(0,0,0,0);
    const today = new Date().setHours(0,0,0,0);
    const diffTime = Math.abs(today - lastVisitDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      const newStreak = storedProgress.streak + 1;
      updateStreak(newStreak);
      if (newStreak === 3) unlockBadge('b13');
      if (newStreak === 7) unlockBadge('b14');
    } else if (diffDays > 1) {
      updateStreak(1);
    } else {
      updateStreak(storedProgress.streak);
    }
  };

  const updateStreak = (streak: number) => {
    if (!isEnabled) return;
    setProgress(prev => ({
      ...prev,
      streak: streak,
      lastVisit: new Date().toISOString()
    }));
  };

  const addToast = (type: ToastNotification['type'], message: string, subMessage?: string) => {
    if (type === 'achievement' && !isEnabled) return;
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts(prev => [...prev, { id, type, message, subMessage }]);
    setTimeout(() => removeToast(id), 4000);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const computeLevelForXP = (xp: number, currentLevel: number): number => {
    let lvl = currentLevel;
    while (LEVEL_THRESHOLDS[lvl] !== undefined && xp >= LEVEL_THRESHOLDS[lvl]) {
      lvl += 1;
    }
    return lvl;
  };

  const addXP = (amount: number) => {
    if (!isEnabled) return;
    const current = progressRef.current;
    const newXP = current.xp + amount;
    const newLevel = computeLevelForXP(newXP, current.level);

    const nextState: UserProgress = { ...current, xp: newXP, level: newLevel };
    progressRef.current = nextState;
    setProgress(nextState);

    if (newLevel > current.level) {
      addToast('achievement', `¡Has subido al Nivel ${newLevel}!`, 'Nueva insignia de perfil desbloqueada.');
      if (newLevel >= 5 && !current.unlockedBadges.includes('b7')) {
        setTimeout(() => unlockBadge('b7'), 1000);
      }
    }
  };

  const unlockBadge = (badgeId: string) => {
    if (!isEnabled) return;
    const current = progressRef.current;
    if (current.unlockedBadges.includes(badgeId)) return;

    const badge = BADGES_DEF.find(b => b.id === badgeId);
    if (!badge) return;

    const newXP = current.xp + badge.xpReward;
    const newLevel = computeLevelForXP(newXP, current.level);

    const nextState: UserProgress = {
      ...current,
      xp: newXP,
      level: newLevel,
      unlockedBadges: [...current.unlockedBadges, badgeId]
    };
    progressRef.current = nextState;
    setProgress(nextState);

    addToast('achievement', `Logro Desbloqueado: ${badge.title}`, `+${badge.xpReward} XP`);
    if (newLevel > current.level) {
      setTimeout(() => addToast('achievement', `¡Nivel ${newLevel} Alcanzado!`, '¡Sigue así!'), 500);
    }
  };

  const updateChallenge = (challengeId: string, increment = 1) => {
    if (!isEnabled) return;
    const current = progressRef.current;
    let completedChallenge: Challenge | null = null;

    const newChallenges = current.challenges.map(ch => {
      if (ch.id === challengeId && !ch.completed) {
        const newCurrent = Math.min(ch.current + increment, ch.target);
        const isJustCompleted = newCurrent >= ch.target && !ch.completed;
        if (isJustCompleted) {
          completedChallenge = ch;
        }
        return { ...ch, current: newCurrent, completed: newCurrent >= ch.target };
      }
      return ch;
    });

    const nextState: UserProgress = { ...current, challenges: newChallenges };
    progressRef.current = nextState;
    setProgress(nextState);

    if (completedChallenge) {
      const ch = completedChallenge as Challenge;
      addToast('success', `Desafío Completado: ${ch.title}`, `+${ch.rewardXP} XP`);
      setTimeout(() => addXP(ch.rewardXP), 100);
    }
  };

  const setAvatar = (iconName: string) => {
    if (!isEnabled) return;
    setProgress(prev => ({ ...prev, avatarId: iconName }));
    addToast('info', 'Avatar actualizado', 'Tu perfil se ve genial.');
  };

  // --- ACTION TRIGGERS ---

  const trackArtworkVisit = (artId: string) => {
    if (!isEnabled) return;
    const current = progressRef.current;
    if (!current.readArtworks.includes(artId)) {
      const newRead = [...current.readArtworks, artId];
      const nextState = { ...current, readArtworks: newRead };
      progressRef.current = nextState;
      setProgress(nextState);
      addXP(10);

      if (newRead.length === 3) unlockBadge('b1');
      if (newRead.length === 5) unlockBadge('b5');
      if (newRead.length === 20) unlockBadge('b6');

      const hour = new Date().getHours();
      if (hour >= 22 || hour < 5) unlockBadge('b8');
    }
  };

  const trackSaveArtwork = (count: number) => {
    if (!isEnabled) return;
    const nextState = { ...progressRef.current, savedCount: count };
    progressRef.current = nextState;
    setProgress(nextState);
    if (count === 2) unlockBadge('b2');
    if (count === 5) unlockBadge('b4');
    if (count === 3) unlockBadge('b9');
  };

  const trackAiUsage = () => {
    if (!isEnabled) return;
    unlockBadge('b3');
    updateChallenge('c2', 1);
  };

  const trackShare = () => {
    if (!isEnabled) return;
    unlockBadge('b12');
  };

  // Get current user leaderboard entry (dynamic)
  const userRankEntry: LeaderboardEntry = {
    id: 'me',
    name: 'Tú',
    avatarId: progress.avatarId,
    xp: progress.xp,
    level: progress.level,
    rank: 0, // Calculated in UI
    isCurrentUser: true
  };

  return {
    progress,
    badges: BADGES_DEF.map(b => ({ ...b, isUnlocked: progress.unlockedBadges.includes(b.id) })),
    leaderboard: [...MOCK_LEADERBOARD, userRankEntry].sort((a, b) => b.xp - a.xp).map((entry, idx) => ({...entry, rank: idx + 1})),
    challenges: progress.challenges,
    addXP,
    trackArtworkVisit,
    trackSaveArtwork,
    trackAiUsage,
    trackShare,
    setAvatar,
    toasts,
    removeToast,
    addToast
  };
};
