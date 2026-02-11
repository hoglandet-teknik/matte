import { UserProgress, Settings } from '../types';
import { INITIAL_SETTINGS } from '../constants';

const PROGRESS_KEY = 'matteraketen_progress_v1';
const SETTINGS_KEY = 'matteraketen_settings_v1';
const HIGHSCORE_KEY = 'matteraketen_highscores_v1';

export const getProgress = (): UserProgress => {
  const stored = localStorage.getItem(PROGRESS_KEY);
  if (stored) {
    const parsed = JSON.parse(stored);
    // Ensure new fields exist for migration
    if (!parsed.seenKeys) parsed.seenKeys = [];
    if (!parsed.coinLedger) parsed.coinLedger = [];
    if (!parsed.questionOutcomes) parsed.questionOutcomes = {};
    return parsed;
  }
  return {
    stars: 0,
    streak: 0,
    lastLogin: new Date().toISOString(),
    chapterProgress: {},
    badges: [],
    history: [],
    seenKeys: [],
    coinLedger: [],
    questionOutcomes: {}
  };
};

export const saveProgress = (progress: UserProgress) => {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
};

export const getSettings = (): Settings => {
  const stored = localStorage.getItem(SETTINGS_KEY);
  if (stored) return JSON.parse(stored);
  return INITIAL_SETTINGS;
};

export const saveSettings = (settings: Settings) => {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
};

export interface HighScores {
  [gameId: string]: {
    daily: number;
    allTime: number;
    lastDate: string;
  };
}

export const getHighScores = (): HighScores => {
  const stored = localStorage.getItem(HIGHSCORE_KEY);
  return stored ? JSON.parse(stored) : {};
};

export const saveHighScore = (gameId: string, score: number) => {
  const scores = getHighScores();
  const today = new Date().toISOString().split('T')[0];
  
  if (!scores[gameId]) {
    scores[gameId] = { daily: 0, allTime: 0, lastDate: today };
  }

  // Reset daily if new day
  if (scores[gameId].lastDate !== today) {
    scores[gameId].daily = 0;
    scores[gameId].lastDate = today;
  }

  if (score > scores[gameId].daily) scores[gameId].daily = score;
  if (score > scores[gameId].allTime) scores[gameId].allTime = score;

  localStorage.setItem(HIGHSCORE_KEY, JSON.stringify(scores));
  return scores[gameId];
};

export const checkTeacherPassword = (pwd: string): boolean => {
  // Simple "client-side" password for demo purposes.
  return pwd === 'skola123'; 
};