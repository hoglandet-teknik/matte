import { UserProgress, CoinTransaction, QuestionOutcome } from '../types';

// Map difficulty 1-10 to Coin Tiers 1-5
// Level 1-2: 1 Coin
// Level 3-4: 2 Coins
// Level 5-6: 3 Coins
// Level 7-8: 5 Coins
// Level 9-10: 8 Coins
export const calculateCoinReward = (level: number): number => {
  if (level <= 2) return 1;
  if (level <= 4) return 2;
  if (level <= 6) return 3;
  if (level <= 8) return 5;
  return 8;
};

export const CoinService = {
  // Pure function to return updated progress after earning coins
  earnCoins: (progress: UserProgress, questionKey: string, level: number): UserProgress => {
    // Check if coins already awarded for this specific question instance
    const existing = progress.questionOutcomes?.[questionKey];
    
    // If previously answered correct and coins awarded, do not award again
    if (existing && existing.coinsAwarded > 0) {
      return progress; 
    }

    const amount = calculateCoinReward(level);
    const newBalance = (progress.stars || 0) + amount;
    
    const transaction: CoinTransaction = {
      id: Date.now().toString(),
      type: 'earn',
      amount,
      reason: `Klarade nivå ${level}`,
      timestamp: Date.now()
    };

    const outcome: QuestionOutcome = {
      status: 'correct',
      coinsAwarded: amount,
      timestamp: Date.now()
    };

    return {
      ...progress,
      stars: newBalance,
      coinLedger: [transaction, ...(progress.coinLedger || []).slice(0, 49)], // Keep last 50 transactions
      questionOutcomes: {
        ...progress.questionOutcomes,
        [questionKey]: outcome
      }
    };
  },

  // Log a skip or wrong answer (0 coins)
  logAttempt: (progress: UserProgress, questionKey: string, status: 'wrong' | 'skipped'): UserProgress => {
    const outcome: QuestionOutcome = {
      status,
      coinsAwarded: 0,
      timestamp: Date.now()
    };

    return {
      ...progress,
      questionOutcomes: {
        ...progress.questionOutcomes,
        [questionKey]: outcome
      }
    };
  },

  // Pure function to return updated progress after spending coins
  spendCoins: (progress: UserProgress, amount: number, gameName: string): UserProgress | null => {
    if (progress.stars < amount) return null;

    const newBalance = progress.stars - amount;
    
    const transaction: CoinTransaction = {
      id: Date.now().toString(),
      type: 'spend',
      amount,
      reason: `Spelade ${gameName}`,
      timestamp: Date.now()
    };

    return {
      ...progress,
      stars: newBalance,
      coinLedger: [transaction, ...(progress.coinLedger || []).slice(0, 49)]
    };
  },
  
  canAfford: (progress: UserProgress, cost: number): boolean => {
    return (progress.stars || 0) >= cost;
  }
};