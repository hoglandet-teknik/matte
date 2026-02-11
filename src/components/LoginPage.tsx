
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ArrowRight, User, Lock, AlertCircle } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    const success = await login(username, password);
    if (!success) {
      setError('Fel användarnamn eller lösenord');
      setLoading(false);
    }
    // If success, App.tsx will redirect/re-render based on user state
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
      <div className="mb-8 text-center">
        <div className="w-20 h-20 bg-brand rounded-full flex items-center justify-center text-white text-4xl shadow-xl mx-auto mb-4">🚀</div>
        <h1 className="text-3xl font-bold text-gray-800">Matteraketen</h1>
        <p className="text-gray-500">Logga in för att börja lära</p>
      </div>

      <div className="bg-white rounded-3xl shadow-xl p-8 w-full max-w-md border border-gray-100">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Användarnamn</label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input 
                type="text" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-12 pr-4 py-4 rounded-xl border-2 border-gray-200 focus:border-brand focus:outline-none font-bold text-lg"
                placeholder="Ditt användarnamn"
                autoCapitalize="none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Lösenord</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-12 pr-4 py-4 rounded-xl border-2 border-gray-200 focus:border-brand focus:outline-none font-bold text-lg"
                placeholder="••••••••"
              />
            </div>
          </div>

          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-xl flex items-center gap-2 text-sm font-bold">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          <button 
            type="submit" 
            disabled={loading || !username || !password}
            className="mt-4 bg-brand hover:bg-brand-dark text-white font-bold py-4 rounded-xl text-xl shadow-lg transition-transform active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? 'Loggar in...' : 'Logga in'}
            {!loading && <ArrowRight />}
          </button>
        </form>
      </div>
      
      <p className="mt-8 text-gray-400 text-sm">
        Saknar du konto? Be din lärare skapa ett.
      </p>
    </div>
  );
};
