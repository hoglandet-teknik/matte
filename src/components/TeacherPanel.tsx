
import React, { useState, useEffect } from 'react';
import { db } from '../lib/db';
import { useAuth } from '../context/AuthContext';
import { UserPlus, Trash2, Key, RefreshCw, X, Check, Save, Edit2, Coins } from 'lucide-react';

export const TeacherPanel: React.FC = () => {
  const { createStudent, resetUserPassword, updateStudentProfile } = useAuth();
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modals
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'resetPwd' | 'none'>('none');
  const [selectedUser, setSelectedUser] = useState<any>(null);

  // Form Fields
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    loadStudents();
  }, []);

  const loadStudents = async () => {
    setLoading(true);
    const list = await db.getStudentStats();
    setStudents(list);
    setLoading(false);
  };

  const openCreate = () => {
      setModalMode('create');
      setUsername(''); setDisplayName(''); setPassword('');
      setSelectedUser(null);
  };

  const openEdit = (s: any) => {
      setModalMode('edit');
      setUsername(s.username);
      setDisplayName(s.displayName);
      setPassword(''); // Not used in edit
      setSelectedUser(s);
  };

  const openResetPwd = (s: any) => {
      setModalMode('resetPwd');
      setPassword('');
      setSelectedUser(s);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
        if (modalMode === 'create') {
            if (!username || !displayName || !password) return;
            await createStudent(username, displayName, password);
        } else if (modalMode === 'edit') {
            if (!username || !displayName) return;
            await updateStudentProfile(selectedUser.id, displayName, username);
        } else if (modalMode === 'resetPwd') {
            if (!password) return;
            await resetUserPassword(selectedUser.id, password);
            alert("Lösenordet har återställts.");
        }
        setModalMode('none');
        loadStudents();
    } catch (err) {
        alert("Ett fel uppstod. Kontrollera att användarnamnet är unikt.");
    }
  };

  const handleDelete = async (id: string, name: string) => {
      if (confirm(`VARNING: Är du säker på att du vill ta bort eleven "${name}"?\n\nAll data (historik, coins, framsteg) kommer raderas permanent.`)) {
          await db.deleteUser(id);
          loadStudents();
      }
  };

  const handleResetCoins = async (s: any) => {
      if (confirm(`Vill du nollställa coins för ${s.displayName}?`)) {
         const currentState = await db.getStudentState(s.id);
         if (currentState) {
             currentState.stars = 0;
             currentState.coinLedger = []; // Clear ledger too
             await db.saveStudentState(s.id, currentState);
             loadStudents();
         }
      }
  };

  return (
    <div className="animate-fade-in p-4 md:p-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
           <h1 className="text-3xl font-bold text-gray-800">Lärarpanel</h1>
           <p className="text-gray-500">Hantera elever och konton</p>
        </div>
        <button 
           onClick={openCreate}
           className="bg-brand hover:bg-brand-dark text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg active:scale-95 transition-transform"
        >
            <UserPlus size={20} /> Lägg till elev
        </button>
      </div>

      {loading ? <div className="text-center py-10 text-gray-400">Laddar elever...</div> : (
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden overflow-x-auto">
           <table className="w-full text-left min-w-[600px]">
               <thead className="bg-gray-50 border-b border-gray-200">
                   <tr>
                       <th className="p-4 font-bold text-gray-600">Namn</th>
                       <th className="p-4 font-bold text-gray-600">Användarnamn</th>
                       <th className="p-4 font-bold text-gray-600">Coins</th>
                       <th className="p-4 font-bold text-gray-600">Aktivitet</th>
                       <th className="p-4 font-bold text-gray-600 text-right">Åtgärder</th>
                   </tr>
               </thead>
               <tbody className="divide-y divide-gray-100">
                   {students.map(s => (
                       <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                           <td className="p-4 font-bold text-gray-800">{s.displayName}</td>
                           <td className="p-4 text-gray-600 font-mono text-sm">{s.username}</td>
                           <td className="p-4">
                               <button onClick={() => handleResetCoins(s)} className="flex items-center gap-1 bg-yellow-100 hover:bg-yellow-200 text-yellow-800 px-2 py-1 rounded-full text-xs font-bold transition-colors" title="Klicka för att nollställa">
                                   {s.coins} ⭐️
                               </button>
                           </td>
                           <td className="p-4 text-sm text-gray-500">{s.historyCount} uppgifter</td>
                           <td className="p-4 flex justify-end gap-2">
                               <button onClick={() => openEdit(s)} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg" title="Redigera">
                                   <Edit2 size={18} />
                               </button>
                               <button onClick={() => openResetPwd(s)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg" title="Byt lösenord">
                                   <Key size={18} />
                               </button>
                               <button onClick={() => handleDelete(s.id, s.displayName)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg" title="Ta bort">
                                   <Trash2 size={18} />
                               </button>
                           </td>
                       </tr>
                   ))}
                   {students.length === 0 && (
                       <tr><td colSpan={5} className="p-12 text-center text-gray-400 font-medium">Inga elever inlagda än.</td></tr>
                   )}
               </tbody>
           </table>
        </div>
      )}

      {/* Modal */}
      {modalMode !== 'none' && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 backdrop-blur-sm animate-fade-in">
              <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl transform transition-all">
                  <h2 className="text-2xl font-bold mb-6">
                      {modalMode === 'create' && 'Lägg till ny elev'}
                      {modalMode === 'edit' && 'Redigera elev'}
                      {modalMode === 'resetPwd' && 'Återställ lösenord'}
                  </h2>
                  
                  <form onSubmit={handleSave} className="space-y-4">
                      {modalMode !== 'resetPwd' && (
                        <>
                          <div>
                              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Visningsnamn</label>
                              <input type="text" className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-brand outline-none" value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="T.ex. Emma S" required />
                          </div>
                          <div>
                              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Användarnamn</label>
                              <input type="text" className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-brand outline-none" value={username} onChange={e=>setUsername(e.target.value)} placeholder="emma123" required />
                          </div>
                        </>
                      )}
                      
                      {modalMode !== 'edit' && (
                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                                {modalMode === 'resetPwd' ? 'Nytt lösenord' : 'Lösenord'}
                            </label>
                            <input type="text" className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-brand outline-none font-mono text-center text-lg" value={password} onChange={e=>setPassword(e.target.value)} placeholder="1234" required />
                        </div>
                      )}

                      <div className="flex justify-end gap-3 mt-8">
                          <button type="button" onClick={() => setModalMode('none')} className="px-5 py-3 text-gray-600 font-bold hover:bg-gray-100 rounded-xl transition-colors">Avbryt</button>
                          <button type="submit" className="px-6 py-3 bg-brand text-white font-bold rounded-xl hover:bg-brand-dark shadow-md active:scale-95 transition-all">Spara</button>
                      </div>
                  </form>
              </div>
          </div>
      )}
    </div>
  );
};
