import React, { useState, useEffect } from 'react';
import { ArrowLeft, Play, RefreshCw, Timer } from 'lucide-react';

interface MemoryCardsProps {
  onGameOver: (score: number) => void;
  onExit: () => void;
}

const ICONS = ['🍎', '🍌', '🍇', '🍉', '🐶', '🐱', '🐭', '🐹'];

export const MemoryCards: React.FC<MemoryCardsProps> = ({ onGameOver, onExit }) => {
  const [cards, setCards] = useState<string[]>([]);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [started, setStarted] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [timer, setTimer] = useState(0);
  const [moves, setMoves] = useState(0);

  useEffect(() => {
    let interval: any;
    if (started && !isGameOver) {
      interval = setInterval(() => setTimer(t => t + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [started, isGameOver]);

  const startGame = () => {
    // Generate pairs
    const deck = [...ICONS, ...ICONS];
    // Shuffle
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    setCards(deck);
    setFlipped([]);
    setMatched([]);
    setTimer(0);
    setMoves(0);
    setStarted(true);
    setIsGameOver(false);
  };

  const handleCardClick = (index: number) => {
    if (flipped.length === 2 || flipped.includes(index) || matched.includes(index)) return;

    const newFlipped = [...flipped, index];
    setFlipped(newFlipped);

    if (newFlipped.length === 2) {
      setMoves(m => m + 1);
      const [first, second] = newFlipped;
      if (cards[first] === cards[second]) {
        setMatched(prev => [...prev, first, second]);
        setFlipped([]);
        // Check win
        if (matched.length + 2 === cards.length) {
          setTimeout(() => endGame(), 500);
        }
      } else {
        setTimeout(() => setFlipped([]), 1000);
      }
    }
  };

  const endGame = () => {
    setIsGameOver(true);
    // Score based on time (faster is better)
    const baseScore = 100;
    const timePenalty = timer * 2;
    const finalScore = Math.max(10, baseScore - timePenalty);
    onGameOver(finalScore);
  };

  return (
    <div className="relative w-full min-h-[400px] bg-green-800 rounded-xl overflow-hidden p-4 flex flex-col">
      {/* HUD */}
      <div className="flex justify-between items-center mb-4 text-white">
        <button onClick={onExit} className="bg-white/20 p-2 rounded-full hover:bg-white/40">
          <ArrowLeft />
        </button>
        <div className="flex gap-4 font-bold text-lg">
          <div className="flex items-center gap-1"><Timer size={18}/> {timer}s</div>
          <div>Drag: {moves}</div>
        </div>
        <div className="w-8"></div>
      </div>

      <div className="flex-1 grid grid-cols-4 gap-2 md:gap-4 max-w-md mx-auto w-full aspect-square">
        {started && cards.map((icon, i) => {
          const isFlipped = flipped.includes(i) || matched.includes(i);
          return (
            <button
              key={i}
              onClick={() => handleCardClick(i)}
              className={`rounded-lg text-3xl md:text-4xl flex items-center justify-center transition-all duration-300 transform ${isFlipped ? 'bg-white rotate-0' : 'bg-green-600 rotate-y-180 hover:bg-green-500'}`}
              style={{ perspective: '1000px' }}
            >
              {isFlipped ? icon : '❓'}
            </button>
          );
        })}
      </div>

      {(!started || isGameOver) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 text-white p-6 text-center z-10">
          {isGameOver ? (
            <>
              <h2 className="text-3xl font-bold mb-2 text-green-400">Bra jobbat!</h2>
              <p className="text-xl mb-6">Du klarade det på {timer} sekunder.</p>
            </>
          ) : (
            <>
              <h2 className="text-3xl font-bold mb-2 text-yellow-300">Memory</h2>
              <p className="mb-6 opacity-80">Hitta paren så snabbt du kan!</p>
            </>
          )}
          
          <button 
            onClick={startGame}
            className="bg-brand hover:bg-brand-dark text-white px-8 py-4 rounded-full font-bold text-xl shadow-lg transition-transform active:scale-95 flex items-center gap-2"
          >
            {isGameOver ? <RefreshCw /> : <Play />}
            {isGameOver ? 'Spela igen (2 coins)' : 'Starta'}
          </button>
        </div>
      )}
    </div>
  );
};