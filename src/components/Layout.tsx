
import React, { useState, useRef, useEffect } from 'react';
import { Settings, UserProgress } from '../types';
import { useAuth } from '../context/AuthContext';
import { BookOpen, Star, User as UserIcon, Volume2, Type, LogOut, Shield, Key, ChevronDown } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  settings: Settings;
  toggleSetting: (key: keyof Settings) => void;
  progress: UserProgress | null;
  goHome: () => void;
  currentPage: string;
}

export const Layout: React.FC<LayoutProps> = ({ children, settings, toggleSetting, progress, goHome, currentPage }) => {
  const { user, logout } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const baseFont = settings.dyslexiaFont ? 'font-dyslexic' : 'font-sans';
  const contrastClass = settings.highContrast ? 'bg-white text-black contrast-125' : 'bg-gray-50 text-gray-900';
  const isTeacher = user?.role === 'teacher';

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMenuAction = (action: () => void) => {
      action();
      setIsMenuOpen(false);
  };

  return (
    <div className={`min-h-screen flex flex-col ${baseFont} ${contrastClass} transition-colors duration-300`}>
      <header className={`p-4 shadow-md flex justify-between items-center sticky top-0 z-50 ${settings.highContrast ? 'bg-black text-yellow-300 border-b-2 border-yellow-300' : 'bg-white'}`}>
        <div className="flex items-center gap-3 cursor-pointer touch-manipulation" onClick={goHome}>
          <div className="w-10 h-10 bg-brand rounded-full flex items-center justify-center text-white text-xl shadow-lg">🚀</div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight hidden md:block">Matteraketen</h1>
        </div>

        <div className="flex items-center gap-3 md:gap-4">
          {!isTeacher && progress && (
             <div className="flex items-center gap-1 bg-yellow-100 px-3 py-1 rounded-full text-yellow-700 font-bold border border-yellow-200">
               <Star size={18} fill="currentColor" />
               <span>{progress.stars}</span>
             </div>
          )}
          {isTeacher && (
             <div className="flex items-center gap-1 bg-indigo-100 px-3 py-1 rounded-full text-indigo-700 font-bold border border-indigo-200">
               <Shield size={18} />
               <span>Lärare</span>
             </div>
          )}

          <div className="flex gap-2 items-center">
            <button 
              onClick={() => toggleSetting('ttsEnabled')}
              className={`p-2 rounded-full transition-all hidden md:block ${settings.ttsEnabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'}`}
              title="Läs upp text"
            >
              <Volume2 size={24} />
            </button>
            
            {/* User Menu */}
            <div className="relative" ref={menuRef}>
                <button 
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    setIsMenuOpen(prev => !prev);
                  }}
                  className="flex items-center gap-2 p-1 pr-3 bg-gray-100 rounded-full hover:bg-gray-200 border border-gray-200 transition-colors touch-manipulation"
                >
                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-sm text-gray-600 overflow-hidden">
                      <UserIcon size={18} />
                  </div>
                  <span className="font-bold text-sm text-gray-700 max-w-[100px] truncate hidden md:block">
                    {user?.displayName || 'Konto'}
                  </span>
                  <ChevronDown size={14} className="text-gray-400" />
                </button>
                
                {/* Dropdown */}
                {isMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden z-[60] animate-fade-in-up">
                      <div className="px-4 py-3 bg-gray-50 border-b border-gray-100">
                          <p className="text-sm font-bold text-gray-800 truncate">{user?.displayName}</p>
                          <p className="text-xs text-gray-500 truncate">@{user?.username} • {isTeacher ? 'Lärare' : 'Elev'}</p>
                      </div>
                      
                      <div className="p-1">
                        {isTeacher && (
                            <button 
                                onClick={() => handleMenuAction(() => { window.location.hash = '#teacher'; })} 
                                className="w-full text-left px-3 py-2 text-sm font-bold text-indigo-600 hover:bg-indigo-50 rounded-lg flex items-center gap-2 mb-1"
                            >
                                <Shield size={16} /> Lärarpanel
                            </button>
                        )}
                        
                        <button 
                            onClick={() => handleMenuAction(() => { window.location.hash = '#changepass'; })} 
                            className="w-full text-left px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg flex items-center gap-2"
                        >
                            <Key size={16} /> Byt lösenord
                        </button>
                        
                        <div className="h-px bg-gray-100 my-1"></div>
                        
                        <button 
                            onClick={() => handleMenuAction(logout)} 
                            className="w-full text-left px-3 py-2 text-sm font-bold text-red-600 hover:bg-red-50 rounded-lg flex items-center gap-2"
                        >
                            <LogOut size={16} /> Logga ut
                        </button>
                      </div>
                  </div>
                )}
            </div>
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
           {!isTeacher && progress && (
             <button className="flex flex-col items-center gap-1 text-gray-600">
               <Star size={24} />
               <span className="text-xs font-medium">{progress.stars} Poäng</span>
             </button>
           )}
        </nav>
      )}
    </div>
  );
};
