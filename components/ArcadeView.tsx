import React, { useState, useEffect } from 'react';
import { UserProgress } from '../types';
import { CoinService } from '../services/CoinService';
import { getHighScores, saveHighScore, HighScores } from '../services/storage';
import { ArrowLeft, Gamepad2, History, Star, Lock, Trophy } from 'lucide-react';
import { FruitSlice } from './games/FruitSlice';
import { StackTower } from './games/StackTower';
import { SpaceDefender } from './games/SpaceDefender';
import { RocketDash } from './games/RocketDash';

interface ArcadeViewProps {
  progress: UserProgress;
  updateProgress: (newProg: UserProgress) => void;
  onExit: () => void;
}

type GameType = 'none' | 'fruit' | 'stack' | 'space' | 'rocket';

export const ArcadeView: React.FC<ArcadeViewProps> = ({ progress, updateProgress, onExit }) => {
  const [activeGame, setActiveGame] = useState<GameType>('none');
  const [highScores, setHighScores] = useState<HighScores>({});

  useEffect(() => {
    setHighScores(getHighScores());
  }, []);

  const handleStartGame = (game: GameType, cost: number, name: string) => {
    if (CoinService.canAfford(progress, cost)) {
      const newProg = CoinService.spendCoins(progress, cost, name);
      if (newProg) {
        updateProgress(newProg);
        setActiveGame(game);
      }
    } else {
      alert(`Du behöver ${cost} coins för att spela detta spel.`);
    }
  };

  const handleGameOver = (gameId: string, score: number) => {
    const updated = saveHighScore(gameId, score);
    setHighScores(prev => ({ ...prev, [gameId]: updated }));
  };

  const renderGame = () => {
    switch (activeGame) {
      case 'fruit': return <FruitSlice onGameOver={(s) => handleGameOver('fruit', s)} onExit={() => setActiveGame('none')} />;
      case 'stack': return <StackTower onGameOver={(s) => handleGameOver('stack', s)} onExit={() => setActiveGame('none')} />;
      case 'space': return <SpaceDefender onGameOver={(s) => handleGameOver('space', s)} onExit={() => setActiveGame('none')} />;
      case 'rocket': return <RocketDash onGameOver={(s) => handleGameOver('rocket', s)} onExit={() => setActiveGame('none')} />;
      default: return null;
    }
  };

  if (activeGame !== 'none') {
    return (
      <div className="animate-fade-in max-w-3xl mx-auto">
         {renderGame()}
      </div>
    );
  }

  const games = [
    { id: 'fruit', name: 'Fruit Slice', desc: 'Svep för att dela frukten!', cost: 3, color: 'bg-orange-500', icon: '🍉' },
    { id: 'space', name: 'Space Defender', desc: 'Skjut ner fienderna!', cost: 4, color: 'bg-indigo-600', icon: '🚀' },
    { id: 'rocket', name: 'Rocket Dash', desc: 'Spring, hoppa och glid!', cost: 5, color: 'bg-sky-600', icon: '🏃' },
    { id: 'stack', name: 'Stack Tower', desc: 'Bygg högsta tornet!', cost: 2, color: 'bg-pink-500', icon: '🏗️' },
  ];

  return (
    <div className="animate-fade-in pb-20">
      <div className="flex flex-col md:flex-row items-center justify-between mb-8 gap-4">
        <div className="flex items-center gap-4">
          <button onClick={onExit} className="p-2 bg-white rounded-full shadow-sm hover:bg-gray-100">
             <ArrowLeft />
          </button>
          <h1 className="text-3xl font-black text-gray-800 flex items-center gap-2">
            <Gamepad2 className="text-purple-500" /> Spelhall
          </h1>
        </div>
        
        <div className="bg-yellow-100 border-2 border-yellow-300 text-yellow-800 px-6 py-3 rounded-full font-black text-xl flex items-center gap-2 shadow-sm">
          <Star className="fill-yellow-500 text-yellow-600" />
          {progress.stars} Coins
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-2 gap-6 mb-12">
        {games.map(g => {
          const canAfford = CoinService.canAfford(progress, g.cost);
          const hs = highScores[g.id] || { daily: 0, allTime: 0 };
          
          return (
            <div key={g.id} className={`${g.color} text-white p-6 rounded-3xl shadow-lg relative overflow-hidden transition-transform hover:scale-[1.02] active:scale-95`}>
              <div className="absolute top-0 right-0 p-4 opacity-10 text-9xl -mr-10 -mt-10 select-none">{g.icon}</div>
              
              <div className="relative z-10 flex flex-col h-full justify-between">
                <div>
                  <div className="text-4xl mb-4">{g.icon}</div>
                  <h3 className="text-3xl font-black mb-1">{g.name}</h3>
                  <p className="opacity-90 font-medium mb-6 text-lg">{g.desc}</p>
                </div>

                <div className="bg-black/20 rounded-xl p-3 mb-4 flex justify-between items-center backdrop-blur-sm">
                  <div className="text-xs font-bold uppercase tracking-wider opacity-70">Bästa idag</div>
                  <div className="font-mono font-bold text-xl">{hs.daily}</div>
                </div>
                
                <button 
                  onClick={() => handleStartGame(g.id as GameType, g.cost, g.name)}
                  disabled={!canAfford}
                  className={`w-full py-4 rounded-2xl font-black text-lg flex items-center justify-center gap-2 shadow-lg ${canAfford ? 'bg-white text-gray-900 hover:bg-gray-100' : 'bg-black/30 text-gray-400 cursor-not-allowed'}`}
                >
                  {!canAfford && <Lock size={20} />}
                  {canAfford ? 'Spela' : 'Låst'}
                  <span className={`text-sm ml-1 px-2 py-0.5 rounded-full ${canAfford ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-700 text-gray-300'}`}>
                    {g.cost} 🟡
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-700 mb-4 flex items-center gap-2">
            <Trophy size={20} className="text-yellow-500" /> Rekord (All-Time)
          </h3>
          <div className="space-y-3">
             {games.map(g => (
               <div key={g.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-xl">
                 <div className="font-bold text-gray-600">{g.name}</div>
                 <div className="font-mono font-bold text-xl text-brand-dark">
                   {highScores[g.id]?.allTime || 0}
                 </div>
               </div>
             ))}
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-700 mb-4 flex items-center gap-2">
            <History size={20} /> Senaste transaktioner
          </h3>
          <div className="space-y-3">
            {progress.coinLedger && progress.coinLedger.length > 0 ? (
              progress.coinLedger.slice(0, 5).map(t => (
                <div key={t.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-xl">
                  <div>
                    <div className="font-bold text-gray-800">{t.reason}</div>
                    <div className="text-xs text-gray-500">{new Date(t.timestamp).toLocaleString()}</div>
                  </div>
                  <div className={`font-black ${t.type === 'earn' ? 'text-green-500' : 'text-red-500'}`}>
                    {t.type === 'earn' ? '+' : '-'}{t.amount}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center text-gray-400 py-4">Inga transaktioner än.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};