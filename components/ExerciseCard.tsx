import React, { useState, useEffect } from 'react';
import { Exercise, ExerciseType } from '../types';
import { Lightbulb, CheckCircle, XCircle, ArrowRight, RotateCcw, ArrowBigRight, ChevronDown, ChevronUp, SkipForward } from 'lucide-react';
import { FractionPie, GeoRect, GeoTriangle, CoordinatePlane } from './Visuals';
import { Workspace } from './Workspace';

interface ExerciseCardProps {
  exercise: Exercise;
  onComplete: (success: boolean) => void;
  onNext: () => void;
  onSkip?: () => void; // Optional skip handler
  speak: (text: string) => void;
}

export const ExerciseCard: React.FC<ExerciseCardProps> = ({ exercise, onComplete, onNext, onSkip, speak }) => {
  const [answer, setAnswer] = useState('');
  const [status, setStatus] = useState<'idle' | 'correct' | 'incorrect'>('idle');
  const [hintLevel, setHintLevel] = useState(0);
  const [showSolution, setShowSolution] = useState(false);

  useEffect(() => {
    // Reset state ONLY when the exercise ID changes
    setAnswer('');
    setStatus('idle');
    setHintLevel(0);
    setShowSolution(false);
    speak(exercise.question);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercise.id]); // Strict dependency on ID prevents reset on parent re-renders

  const processSubmission = () => {
    if (!answer || status !== 'idle') return;
    checkAnswer(answer);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      processSubmission();
    }
  };

  const checkAnswer = (givenAnswer: string) => {
    const normGiven = givenAnswer.trim().replace(/\./g, ',');
    const normCorrect = Array.isArray(exercise.answer) 
      ? exercise.answer.map(a => a.replace(/\./g, ',')) 
      : exercise.answer.replace(/\./g, ',');

    const isCorrect = Array.isArray(normCorrect) 
      ? normCorrect.includes(normGiven)
      : normGiven === normCorrect;

    if (isCorrect) {
      setStatus('correct');
      onComplete(true);
    } else {
      setStatus('incorrect');
      onComplete(false);
    }
  };

  const showHint = () => {
    if (hintLevel < exercise.hints.length) {
      setHintLevel(h => h + 1);
    }
  };

  const renderVisual = () => {
    if (!exercise.visualType) return null;
    switch (exercise.visualType) {
      case 'FRACTION_PIE': return <FractionPie {...exercise.visualData} />;
      case 'GEOMETRY_RECT': return <GeoRect {...exercise.visualData} />;
      case 'GEOMETRY_TRIANGLE': return <GeoTriangle {...exercise.visualData} />;
      case 'COORDINATE_PLANE': return <CoordinatePlane {...exercise.visualData} onSelect={exercise.type === ExerciseType.COORDINATE_PICKER ? (x, y) => { if (status === 'idle') checkAnswer(`${x},${y}`); } : undefined} />;
      default: return null;
    }
  };

  return (
    <div className="bg-white rounded-3xl shadow-xl p-6 md:p-8 max-w-2xl mx-auto border-2 border-gray-100 animate-fade-in-up pb-12">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">{exercise.question}</h2>
        {renderVisual()}
      </div>

      <div className="mb-6 space-y-4">
        {exercise.type === ExerciseType.MULTIPLE_CHOICE && exercise.options && (
          <div className="grid grid-cols-2 gap-4">
            {exercise.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => status === 'idle' && checkAnswer(opt)}
                disabled={status !== 'idle'}
                className={`p-4 rounded-xl font-bold text-lg border-2 transition-transform active:scale-95 disabled:opacity-80
                  ${status === 'idle' ? 'bg-blue-50 hover:bg-blue-100 text-blue-900 border-blue-200' : ''}
                  ${status === 'correct' && (opt === exercise.answer || (Array.isArray(exercise.answer) && exercise.answer.includes(opt))) ? 'bg-green-100 border-green-500 text-green-800' : ''}
                  ${status === 'incorrect' && opt === answer ? 'bg-red-100 border-red-500 text-red-800' : ''}
                `}
              >
                {opt}
              </button>
            ))}
          </div>
        )}

        {exercise.type === ExerciseType.FILL_IN && (
          <form onSubmit={(e) => { e.preventDefault(); }} className="flex flex-col gap-3">
             <input
              type="text" 
              inputMode="decimal"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Skriv ditt svar här..."
              className={`w-full p-4 text-2xl font-bold text-center border-4 rounded-2xl focus:outline-none placeholder-gray-300
                ${status === 'idle' ? 'border-gray-200 focus:border-brand' : ''}
                ${status === 'correct' ? 'border-green-500 bg-green-50 text-green-800' : ''}
                ${status === 'incorrect' ? 'border-red-500 bg-red-50 text-red-800' : ''}
              `}
              disabled={status !== 'idle'}
            />
            {status === 'idle' && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={processSubmission}
                  disabled={!answer}
                  className="flex-1 bg-brand hover:bg-brand-dark text-white font-bold py-4 rounded-2xl text-xl shadow-lg transition-transform active:scale-95 disabled:opacity-50 disabled:shadow-none"
                >
                  Svara
                </button>
                {onSkip && (
                  <button
                    type="button"
                    onClick={onSkip}
                    className="px-4 py-4 border-2 border-gray-200 text-gray-500 font-bold rounded-2xl hover:bg-gray-50 active:scale-95 flex flex-col items-center justify-center text-xs gap-1"
                    title="Hoppa över fråga"
                  >
                    <SkipForward size={20} />
                    Hoppa över
                  </button>
                )}
              </div>
            )}
          </form>
        )}

        {status === 'incorrect' && (
           <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg animate-shake mt-4">
             <div className="flex items-start gap-3">
               <XCircle className="text-red-500 shrink-0 mt-1" />
               <div>
                 <p className="font-bold text-red-700 text-lg">Inte riktigt</p>
                 <p className="text-red-600">
                   Rätt svar är: <span className="font-bold">{Array.isArray(exercise.answer) ? exercise.answer[0] : exercise.answer}</span>
                 </p>
               </div>
             </div>
             
             <button 
               type="button"
               onClick={() => setShowSolution(!showSolution)}
               className="mt-3 text-sm font-bold text-red-700 flex items-center gap-1 hover:underline"
             >
               {showSolution ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}
               Visa hur man löser uppgiften
             </button>

             {showSolution && (
               <div className="mt-3 bg-white p-4 rounded-lg border border-red-100 text-gray-700 text-sm space-y-2">
                 {exercise.detailedSolution && exercise.detailedSolution.length > 0 ? (
                   exercise.detailedSolution.map((step, i) => (
                     <div key={i} className="font-medium text-gray-800 py-1 border-b border-gray-50 last:border-0">{step}</div>
                   ))
                 ) : (
                   <div className="italic text-gray-500">Lösningsförklaring saknas för denna uppgiftstyp.</div>
                 )}
               </div>
             )}

             <div className="flex gap-2 mt-4">
               {onSkip && (
                  <button
                    type="button"
                    onClick={onSkip}
                    className="px-4 py-3 border-2 border-red-200 text-red-700 font-bold rounded-xl hover:bg-red-100 active:scale-95 flex flex-col items-center justify-center text-xs gap-1"
                    title="Hoppa över fråga"
                  >
                    <SkipForward size={20} />
                    Hoppa över
                  </button>
               )}
               <button type="button" onClick={onNext} className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-6 rounded-xl flex items-center justify-center gap-2 shadow-md transition-all active:scale-95">
                 <span>Nästa fråga</span>
                 <ArrowBigRight fill="currentColor" />
               </button>
             </div>
           </div>
        )}

        {status === 'correct' && (
           <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-r-lg animate-bounce-subtle mt-4">
             <div className="flex items-start gap-3 mb-3">
               <CheckCircle className="text-green-500 shrink-0 mt-1" />
               <div>
                 <p className="font-bold text-green-700 text-lg">Rätt!</p>
                 <p className="text-green-600 text-sm mt-1">{exercise.explanation}</p>
               </div>
             </div>
             <button type="button" onClick={onNext} className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-6 rounded-xl flex items-center justify-center gap-2 shadow-md transition-all active:scale-95">
               <span>Nästa fråga</span>
               <ArrowBigRight fill="currentColor" />
             </button>
           </div>
        )}
      </div>

      <div className="flex justify-between items-center border-t pt-4 mb-6">
        <button type="button" onClick={showHint} disabled={status !== 'idle' || hintLevel >= exercise.hints.length} className="flex items-center gap-2 text-yellow-600 font-bold hover:text-yellow-700 disabled:opacity-50">
          <Lightbulb className={hintLevel > 0 ? "fill-yellow-400" : ""} />
          {hintLevel === 0 ? "Ta en ledtråd" : "Nästa ledtråd"}
        </button>
        {hintLevel > 0 && (
          <div className="flex-1 ml-4 bg-yellow-50 p-3 rounded-lg text-sm text-yellow-800 border border-yellow-200">
            <strong>Ledtråd {hintLevel}:</strong> {exercise.hints[hintLevel - 1]}
          </div>
        )}
      </div>

      <Workspace exerciseId={exercise.id} onInsertAnswer={(val) => { if (status === 'idle') setAnswer(val); }} />
    </div>
  );
};