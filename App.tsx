import React, { useState, useEffect, useCallback } from 'react';
import { Layout } from './components/Layout';
import { CHAPTERS, INITIAL_SETTINGS } from './constants';
import { getProgress, saveProgress, getSettings, saveSettings } from './services/storage';
import { generateExercise, generateUniqueExercise, generateDiagnosticTest } from './services/mathGen';
import { CoinService } from './services/CoinService';
import { Exercise, ExerciseType, Difficulty, Chapter, HistoryEntry, UserProgress } from './types';
import { ExerciseCard } from './components/ExerciseCard';
import { ArcadeView } from './components/ArcadeView';
import { Play, ArrowLeft, Trophy, Lock, ClipboardList, History as HistoryIcon, BarChart3, Repeat, Filter, Gamepad2 } from 'lucide-react';

const App: React.FC = () => {
  const [page, setPage] = useState<'home' | 'chapter' | 'exercise' | 'result' | 'history' | 'diagnosis' | 'arcade'>('home');
  const [currentChapter, setCurrentChapter] = useState<Chapter | null>(null);
  const [currentExercise, setCurrentExercise] = useState<Exercise | null>(null);
  const [progress, setProgress] = useState(getProgress());
  const [settings, setSettings] = useState(getSettings());
  const [sessionScore, setSessionScore] = useState(0);
  
  // Diagnosis state
  const [diagQueue, setDiagQueue] = useState<Exercise[]>([]);
  const [diagResults, setDiagResults] = useState<{total: number, correct: number}>({total: 0, correct: 0});

  // History Filter State
  const [historyFilter, setHistoryFilter] = useState<'all' | 'wrong'>('wrong');

  // Initialize Speech Synthesis - WRAPPED IN USECALLBACK TO PREVENT INFINITE LOOPS/RESETS
  const speak = useCallback((text: string) => {
    if (!settings.ttsEnabled) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'sv-SE';
    window.speechSynthesis.speak(utterance);
  }, [settings.ttsEnabled]);

  const toggleSetting = (key: keyof typeof settings) => {
    const newSettings = { ...settings, [key]: !settings[key] };
    setSettings(newSettings);
    saveSettings(newSettings);
  };

  const startChapter = (chapter: Chapter) => {
    setCurrentChapter(chapter);
    setPage('chapter');
    setSessionScore(0);
  };

  const startDiagnosis = () => {
    const questions = generateDiagnosticTest();
    setDiagQueue(questions);
    setDiagResults({total: questions.length, correct: 0});
    setCurrentExercise(questions[0]);
    setCurrentChapter(null); // Mode: Diagnosis
    setPage('exercise');
  };

  const startExercise = () => {
    if (!currentChapter) return;
    
    // Determine level based on progress
    const chapProg = progress.chapterProgress[currentChapter.id] || { level: 1 };
    const level = Math.min(Math.max(chapProg.level, 1), 10) as Difficulty;
    
    // Generate NON-REPEATING question using seenKeys
    const ex = generateUniqueExercise(currentChapter.id, level, progress.seenKeys || []);
    setCurrentExercise(ex);
    setPage('exercise');
  };

  const handleExerciseComplete = (success: boolean) => {
    // 1. Save History with FULL exercise data for replay
    if (currentExercise) {
      const historyEntry: HistoryEntry = {
        id: Date.now().toString(),
        timestamp: Date.now(),
        question: currentExercise.question,
        studentAnswer: success ? 'Correct' : 'Wrong', 
        correctAnswer: Array.isArray(currentExercise.answer) ? currentExercise.answer[0] : currentExercise.answer,
        isCorrect: success,
        chapterId: currentExercise.chapterId || 'unknown',
        level: currentExercise.level || 1,
        timeSpent: 0,
        exercise: currentExercise, // Persist full object
        status: 'completed'
      };
      
      const newHistory = [historyEntry, ...(progress.history || [])].slice(0, 200); // Increased limit
      
      // Update Seen Keys if correct (to prevent repeat)
      const currentSeenKeys = progress.seenKeys || [];
      const newSeenKeys = (success && currentExercise.key && !currentSeenKeys.includes(currentExercise.key))
        ? [...currentSeenKeys, currentExercise.key]
        : currentSeenKeys;

      // START COIN LOGIC
      // Base logic: just history and seenKeys
      let updatedProgress = { ...progress, history: newHistory, seenKeys: newSeenKeys };

      if (success && currentExercise.key) {
        // Earn Coins via Service (handles duplicate checks)
        // Difficulty maps to 1-8 coins
        updatedProgress = CoinService.earnCoins(updatedProgress, currentExercise.key, currentExercise.level || 1);
      } else if (currentExercise.key) {
        // Log wrong answer to outcome map (0 coins)
        updatedProgress = CoinService.logAttempt(updatedProgress, currentExercise.key, 'wrong');
      }
      // END COIN LOGIC
      
      // 2. Update Progress Statistics
      if (currentChapter && success) {
        const currentProg = updatedProgress.chapterProgress[currentChapter.id] || { completed: 0, accuracy: 0, level: 1 };
        const newCount = currentProg.completed + 1;
        
        let newLevel = currentProg.level;
        if (newCount % 3 === 0 && newLevel < 10) newLevel++;

        const newProg = {
          ...updatedProgress,
          chapterProgress: {
            ...updatedProgress.chapterProgress,
            [currentChapter.id]: {
              ...currentProg,
              completed: newCount,
              level: newLevel
            }
          }
        };
        
        setProgress(newProg);
        saveProgress(newProg);
        setSessionScore(s => s + 10); // Keep session score for visual feedback only
      } else {
        // Just save history if incorrect or not chapter mode
        setProgress(updatedProgress);
        saveProgress(updatedProgress);
      }
      
      if (!currentChapter && success) {
         setDiagResults(p => ({ ...p, correct: p.correct + 1 }));
      }
    }
  };

  const handleSkip = () => {
    if (currentExercise) {
      // Log as skipped
      const historyEntry: HistoryEntry = {
        id: Date.now().toString(),
        timestamp: Date.now(),
        question: currentExercise.question,
        studentAnswer: 'Skipped', 
        correctAnswer: Array.isArray(currentExercise.answer) ? currentExercise.answer[0] : currentExercise.answer,
        isCorrect: false,
        chapterId: currentExercise.chapterId || 'unknown',
        level: currentExercise.level || 1,
        timeSpent: 0,
        exercise: currentExercise,
        status: 'skipped'
      };
      
      // Mark as seen so it doesn't reappear immediately
      const currentSeenKeys = progress.seenKeys || [];
      const newSeenKeys = (currentExercise.key && !currentSeenKeys.includes(currentExercise.key))
        ? [...currentSeenKeys, currentExercise.key]
        : currentSeenKeys;
        
      const newHistory = [historyEntry, ...(progress.history || [])].slice(0, 200);
      let updatedProgress = { ...progress, history: newHistory, seenKeys: newSeenKeys };

      // Log skip to coin system (0 coins)
      if (currentExercise.key) {
        updatedProgress = CoinService.logAttempt(updatedProgress, currentExercise.key, 'skipped');
      }
      
      setProgress(updatedProgress);
      saveProgress(updatedProgress);
      
      nextExercise();
    }
  };

  const nextExercise = () => {
    if (currentChapter) {
       startExercise();
    } else if (diagQueue.length > 0) {
       // Diagnosis Mode
       const remaining = diagQueue.slice(1);
       setDiagQueue(remaining);
       if (remaining.length > 0) {
         setCurrentExercise(remaining[0]);
       } else {
         setPage('diagnosis'); 
       }
    } else {
       // Replay mode or fallback
       setPage('history');
    }
  };

  const replayExercise = (entry: HistoryEntry) => {
    setCurrentExercise(entry.exercise);
    const chap = CHAPTERS.find(c => c.id === entry.chapterId) || null;
    setCurrentChapter(chap);
    setPage('exercise');
  };
  
  // Wrapper for Arcade to update progress (spending coins)
  const handleArcadeUpdate = (newProg: UserProgress) => {
    setProgress(newProg);
    saveProgress(newProg);
  };

  // --- VIEWS ---

  const HomeView = () => (
    <div className="flex flex-col lg:flex-row gap-8">
      {/* Left Column: Chapters */}
      <div className="flex-1">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 mb-6">
          <h2 className="text-2xl font-bold mb-2">Hej kompis! 👋</h2>
          <p className="text-gray-600">Vad vill du lära dig idag? Välj ett kapitel nedan.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CHAPTERS.map(chapter => {
            const chapProg = progress.chapterProgress[chapter.id];
            const isLocked = false; 

            return (
              <div 
                key={chapter.id}
                onClick={() => !isLocked && startChapter(chapter)}
                className={`relative overflow-hidden p-6 rounded-3xl transition-all transform hover:scale-[1.02] active:scale-95 cursor-pointer shadow-md ${isLocked ? 'bg-gray-100 opacity-75' : 'bg-white hover:shadow-xl'}`}
              >
                <div className={`absolute top-0 right-0 p-4 rounded-bl-3xl ${chapter.color} opacity-20 w-32 h-32 -mr-8 -mt-8 rounded-full`}></div>
                
                <div className="flex justify-between items-start relative z-10">
                  <div className={`w-14 h-14 rounded-2xl ${chapter.color} flex items-center justify-center text-3xl shadow-inner`}>
                    {chapter.icon}
                  </div>
                  {chapProg && (
                    <div className="flex flex-col items-end">
                       <span className="text-xs font-bold uppercase text-gray-400">Nivå</span>
                       <span className="text-2xl font-black text-brand">{chapProg.level}</span>
                    </div>
                  )}
                </div>

                <h3 className="text-xl font-bold mt-4 mb-1 text-gray-800">{chapter.title}</h3>
                <p className="text-sm text-gray-500 line-clamp-2">{chapter.description}</p>
                
                <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-2 text-sm font-bold text-gray-400">
                   {isLocked ? <Lock size={16} /> : <Play size={16} className="fill-current" />}
                   {isLocked ? 'Låst' : 'Starta'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Column: Quick Links (Diagnostest + History + Arcade) */}
      <div className="w-full lg:w-72 flex flex-col gap-4">
         <button 
           onClick={() => setPage('arcade')}
           className="bg-indigo-900 text-white p-5 rounded-3xl font-bold flex flex-col items-center gap-2 hover:bg-black transition-all shadow-lg transform active:scale-95"
         >
           <Gamepad2 size={32} className="text-purple-300" />
           Spelhall
           <span className="text-xs font-normal opacity-75">Använd dina coins</span>
         </button>

         <button 
           onClick={startDiagnosis}
           className="bg-purple-100 text-purple-800 p-5 rounded-3xl font-bold flex flex-col items-center gap-2 hover:bg-purple-200 transition-colors"
         >
           <BarChart3 size={32} />
           Diagnostest
           <span className="text-xs font-normal opacity-75">Testa dina kunskaper</span>
         </button>

         <button 
           onClick={() => setPage('history')}
           className="bg-gray-100 text-gray-700 p-5 rounded-3xl font-bold flex flex-col items-center gap-2 hover:bg-gray-200 transition-colors"
         >
           <HistoryIcon size={32} />
           Historik
           <span className="text-xs font-normal opacity-75">Se vad du gjort</span>
         </button>
      </div>
    </div>
  );

  const HistoryView = () => {
    // Filter and Group Logic
    const filteredHistory = (progress.history || []).filter(h => historyFilter === 'all' || !h.isCorrect);
    
    // Group by Date string
    const grouped: Record<string, HistoryEntry[]> = {};
    filteredHistory.forEach(h => {
        const date = new Date(h.timestamp).toLocaleDateString('sv-SE', { weekday: 'long', day: 'numeric', month: 'long' });
        if (!grouped[date]) grouped[date] = [];
        grouped[date].push(h);
    });

    return (
      <div className="animate-fade-in pb-20">
         <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
           <div className="flex items-center gap-4">
             <button onClick={() => setPage('home')} className="p-2 bg-white rounded-full shadow-sm">
               <ArrowLeft />
             </button>
             <h1 className="text-2xl font-bold">Din Historik</h1>
           </div>
           
           <div className="flex gap-2 bg-gray-100 p-1 rounded-xl">
             <button 
               onClick={() => setHistoryFilter('all')}
               className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${historyFilter === 'all' ? 'bg-white shadow text-gray-800' : 'text-gray-500'}`}
             >
               Alla
             </button>
             <button 
               onClick={() => setHistoryFilter('wrong')}
               className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${historyFilter === 'wrong' ? 'bg-white shadow text-red-600' : 'text-gray-500'}`}
             >
               Fel svar
             </button>
           </div>
         </div>
         
         {Object.keys(grouped).length === 0 ? (
           <div className="bg-white rounded-3xl p-12 text-center text-gray-500 shadow-sm">
             <Filter className="mx-auto mb-4 opacity-50" size={48} />
             <p className="text-xl font-bold">Inga uppgifter hittades.</p>
             <p>Bra jobbat, eller dags att börja öva!</p>
           </div>
         ) : (
           <div className="space-y-6">
             {Object.entries(grouped).map(([date, items]) => (
               <div key={date}>
                 <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-3 ml-2">{date}</h3>
                 <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden divide-y divide-gray-100">
                   {items.map((entry) => (
                     <div 
                       key={entry.id} 
                       className="p-4 flex items-start gap-4 hover:bg-gray-50 cursor-pointer group transition-colors"
                       onClick={() => replayExercise(entry)}
                     >
                       <div className={`mt-1 w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${entry.status === 'skipped' ? 'bg-gray-100 text-gray-500' : entry.isCorrect ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                         {entry.status === 'skipped' ? '⏩' : (entry.isCorrect ? '✓' : '✕')}
                       </div>
                       <div className="flex-1">
                         <div className="flex justify-between items-center">
                           <span className="text-xs font-bold text-gray-400 uppercase">Kap {entry.chapterId} • Nivå {entry.level}</span>
                           <span className="text-xs text-gray-400">{new Date(entry.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                         </div>
                         <p className="font-medium text-gray-800 mt-1 group-hover:text-brand-dark transition-colors">{entry.question}</p>
                         
                         {!entry.isCorrect && entry.status !== 'skipped' && (
                           <div className="mt-2 text-sm bg-red-50 p-2 rounded text-red-800 inline-block">
                             Rätt svar: <strong>{entry.correctAnswer}</strong>
                           </div>
                         )}
                         {entry.status === 'skipped' && (
                           <div className="mt-2 text-sm bg-gray-50 p-2 rounded text-gray-600 inline-block italic">
                             Hoppades över
                           </div>
                         )}
                       </div>
                       
                       <button 
                         className="self-center p-2 text-brand font-bold text-sm bg-brand-light/10 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1"
                         onClick={(e) => {
                            e.stopPropagation();
                            replayExercise(entry);
                         }}
                       >
                         <Repeat size={16} />
                         {entry.isCorrect ? 'Öva igen' : 'Gör om'}
                       </button>
                     </div>
                   ))}
                 </div>
               </div>
             ))}
           </div>
         )}
      </div>
    );
  };

  const ChapterDetailsView = () => {
    if (!currentChapter) return null;
    const chapProg = progress.chapterProgress[currentChapter.id] || { level: 1, completed: 0 };

    return (
      <div className="animate-fade-in">
        <button onClick={() => setPage('home')} className="flex items-center gap-2 text-gray-500 font-bold mb-4 hover:text-gray-800">
          <ArrowLeft size={20} /> Tillbaka
        </button>

        <div className={`p-8 rounded-3xl text-white mb-6 shadow-lg relative overflow-hidden bg-gradient-to-br from-gray-800 to-gray-900`}>
           <div className={`absolute top-0 right-0 w-64 h-64 rounded-full ${currentChapter.color} opacity-20 blur-3xl -mr-16 -mt-16`}></div>
           <div className="relative z-10">
             <div className="flex items-center gap-4 mb-2">
               <span className="text-4xl">{currentChapter.icon}</span>
               <h1 className="text-3xl md:text-4xl font-bold">{currentChapter.title}</h1>
             </div>
             <p className="text-gray-300 max-w-lg text-lg leading-relaxed">{currentChapter.description}</p>
           </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
           {/* Section 1: Learn */}
           <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
              <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                <span className="bg-blue-100 p-2 rounded-lg text-blue-600">📖</span> 
                Begrepp att kunna
              </h3>
              <ul className="space-y-3">
                {currentChapter.topics.map((topic, i) => (
                  <li key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                    <div className="w-2 h-2 rounded-full bg-blue-400"></div>
                    <span className="font-medium text-gray-700">{topic}</span>
                  </li>
                ))}
              </ul>
           </div>

           {/* Section 2: Action */}
           <div className="flex flex-col gap-4">
              <button 
                onClick={startExercise}
                className="flex-1 bg-brand hover:bg-brand-dark text-white p-6 rounded-3xl shadow-lg hover:shadow-xl transition-all transform hover:scale-[1.02] flex flex-col items-center justify-center gap-2"
              >
                <div className="bg-white/20 p-4 rounded-full">
                  <Play size={40} className="fill-white ml-1" />
                </div>
                <span className="text-2xl font-bold">Börja öva</span>
                <span className="opacity-80 font-medium">Nivå {chapProg.level}</span>
              </button>
           </div>
        </div>
      </div>
    );
  };

  const DiagnosisReport = () => (
    <div className="animate-fade-in text-center max-w-xl mx-auto pt-10">
       <Trophy size={64} className="mx-auto text-yellow-500 mb-4" />
       <h2 className="text-3xl font-bold mb-2">Diagnostest klart!</h2>
       <p className="text-gray-600 mb-8">Här är resultatet av din diagnos.</p>
       
       <div className="bg-white p-8 rounded-3xl shadow-lg mb-8">
          <div className="text-5xl font-black text-brand mb-2">{Math.round((diagResults.correct / diagResults.total) * 100)}%</div>
          <div className="text-gray-400 font-bold uppercase tracking-wider">Rätt svar ({diagResults.correct} av {diagResults.total})</div>
       </div>

       <button onClick={() => setPage('home')} className="bg-gray-800 text-white px-8 py-3 rounded-full font-bold shadow-lg hover:bg-black">
         Tillbaka till start
       </button>
    </div>
  );

  return (
    <Layout 
      settings={settings} 
      toggleSetting={toggleSetting} 
      progress={progress} 
      goHome={() => setPage('home')}
      currentPage={page}
    >
      {page === 'home' && <HomeView />}
      {page === 'chapter' && <ChapterDetailsView />}
      {page === 'history' && <HistoryView />}
      {page === 'diagnosis' && <DiagnosisReport />}
      {page === 'arcade' && <ArcadeView progress={progress} updateProgress={handleArcadeUpdate} onExit={() => setPage('home')} />}
      {page === 'exercise' && currentExercise && (
        <div className="max-w-3xl mx-auto">
          <div className="flex justify-between items-center mb-6 px-2">
             <button onClick={() => setPage(currentChapter ? 'chapter' : 'home')} className="p-2 bg-white rounded-full text-gray-500 shadow-sm hover:bg-gray-100">
               <ArrowLeft />
             </button>
             {currentChapter ? (
               <div className="flex items-center gap-2 font-bold text-gray-600 bg-white px-4 py-2 rounded-full shadow-sm">
                 <span>Nivå {progress.chapterProgress[currentChapter.id]?.level || 1}</span>
               </div>
             ) : (
               <div className="bg-purple-100 text-purple-800 px-4 py-2 rounded-full font-bold text-sm">
                  {currentExercise.chapterId ? `Repetition Kap ${currentExercise.chapterId}` : 'Diagnostest'}
               </div>
             )}
          </div>
          <ExerciseCard 
            exercise={currentExercise} 
            onComplete={handleExerciseComplete}
            onNext={nextExercise}
            onSkip={currentChapter ? handleSkip : undefined} // Only allow skipping in regular practice
            speak={speak}
          />
        </div>
      )}
    </Layout>
  );
};

export default App;