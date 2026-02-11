
import React, { createContext, useContext, useState, useEffect } from 'react';
import { db, User } from '../lib/db';
import { verifyPassword, hashPassword, generateSalt } from '../lib/crypto';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  changePassword: (password: string) => Promise<void>;
  createStudent: (username: string, displayName: string, password: string) => Promise<void>;
  resetUserPassword: (userId: string, newPassword: string) => Promise<void>;
  updateStudentProfile: (userId: string, displayName: string, username: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      try {
        await db.init();
        const sessionUserId = sessionStorage.getItem('matteraketen_session_user');
        
        if (sessionUserId) {
          const foundUser = await db.getUserById(sessionUserId);
          if (foundUser) {
             setUser(foundUser);
             console.log("Auth: session restored");
             console.log(`Auth: current role = ${foundUser.role}`);
          } else {
             sessionStorage.removeItem('matteraketen_session_user');
             console.log("Auth: no session -> login screen");
             console.log("Auth: current role = none");
          }
        } else {
          console.log("Auth: no session -> login screen");
          console.log("Auth: current role = none");
        }
      } catch (err) {
        console.error("Auth initialization error:", err);
      } finally {
        setIsLoading(false);
      }
    };
    init();
  }, []);

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      const userRecord = await db.getUserByUsername(username);
      if (!userRecord) return false;

      const isValid = await verifyPassword(password, userRecord.salt, userRecord.hash, userRecord.iterations);
      if (isValid) {
        const updatedUser = { ...userRecord, lastLoginAt: Date.now() };
        await db.updateUser(updatedUser);
        
        setUser(updatedUser);
        sessionStorage.setItem('matteraketen_session_user', updatedUser.id);
        console.log(`Auth: login successful for ${username} (${updatedUser.role})`);
        return true;
      }
    } catch (e) {
      console.error(e);
    }
    return false;
  };

  const logout = () => {
    setUser(null);
    sessionStorage.removeItem('matteraketen_session_user');
    window.location.reload(); 
  };

  const changePassword = async (newPassword: string) => {
    if (!user) return;
    const salt = await generateSalt();
    const hash = await hashPassword(newPassword, salt);
    
    const updatedUser = {
      ...user,
      salt,
      hash,
      iterations: 100000,
      mustChangePassword: false
    };
    
    await db.updateUser(updatedUser);
    setUser(updatedUser);
  };

  const createStudent = async (username: string, displayName: string, password: string) => {
      const salt = await generateSalt();
      const hash = await hashPassword(password, salt);
      const newUser: User = {
          id: crypto.randomUUID(),
          username,
          displayName,
          role: 'student',
          salt,
          hash,
          iterations: 100000,
          createdAt: Date.now()
      };
      await db.createUser(newUser);
  };

  const resetUserPassword = async (userId: string, newPassword: string) => {
      const u = await db.getUserById(userId);
      if (u) {
          const salt = await generateSalt();
          const hash = await hashPassword(newPassword, salt);
          u.salt = salt;
          u.hash = hash;
          u.iterations = 100000;
          await db.updateUser(u);
      }
  };

  const updateStudentProfile = async (userId: string, displayName: string, username: string) => {
      const u = await db.getUserById(userId);
      if (u) {
          u.displayName = displayName;
          u.username = username;
          await db.updateUser(u);
      }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, changePassword, createStudent, resetUserPassword, updateStudentProfile }}>
      {children}
    </AuthContext.Provider>
  );
};
