import React from 'react';
import { Settings, UserProgress } from '../types';
import { BookOpen, Star, User, Settings as SettingsIcon, Volume2, Type } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  settings: Settings;
  toggleSetting: (key: keyof Settings) => void;
  progress: UserProgress;
  goHome: () => void;
  currentPage: string;
}

export const Layout: React.FC<LayoutProps> = ({ children, settings, toggleSetting, progress, goHome, currentPage }) => {
  const baseFont = settings.dyslexiaFont ? 'font-dyslexic' : 'font-sans';
  const contrastClass = settings.highContrast ? 'bg-white text-black contrast-125' : 'bg-gray-50 text-gray-900';

  return (
    <div className={`min-h-screen flex flex-col ${baseFont} ${contrastClass} transition-colors duration-300`}>
      <header className={`p-4 shadow-md flex justify-between items-center sticky top-0 z-50 ${settings.highContrast ? 'bg-black text-yellow-300 border-b-2 border-yellow-300' : 'bg-white'}`}>
        <div className="flex items-center gap-3 cursor-pointer touch-manipulation" onClick={goHome}>
          <div className="w-10 h-10 bg-brand rounded-full flex items-center justify-center text-white text-xl shadow-lg">🚀</div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight">Matteraketen</h1>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-1 bg-yellow-100 px-3 py-1 rounded-full text-yellow-700 font-bold border border-yellow-200">
            <Star size={18} fill="currentColor" />
            <span>{progress.stars}</span>
          </div>

          <div className="flex gap-2">
            <button 
              onClick={() => toggleSetting('ttsEnabled')}
              className={`p-2 rounded-full transition-all ${settings.ttsEnabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'}`}
              aria-label="Läs upp text"
            >
              <Volume2 size={24} />
            </button>
            <button 
              onClick={() => toggleSetting('dyslexiaFont')}
              className={`p-2 rounded-full transition-all ${settings.dyslexiaFont ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-400'}`}
              aria-label="Dyslexivänligt typsnitt"
            >
              <Type size={24} />
            </button>
            <button 
              className="p-2 bg-gray-100 rounded-full hover:bg-gray-200"
              aria-label="Profil"
            >
              <User size={24} className="text-gray-600" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto p-4 md:p-6 pb-24">
        {children}
      </main>

      {/* Mobile Bottom Nav */}
      {currentPage !== 'home' && (
        <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-3 flex justify-around md:hidden z-40 pb-safe">
           <button onClick={goHome} className="flex flex-col items-center gap-1 text-gray-600">
             <BookOpen size={24} />
             <span className="text-xs font-medium">Kapitel</span>
           </button>
           <button className="flex flex-col items-center gap-1 text-gray-600">
             <Star size={24} />
             <span className="text-xs font-medium">{progress.stars} Poäng</span>
           </button>
        </nav>
      )}
    </div>
  );
};
