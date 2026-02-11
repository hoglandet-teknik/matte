
import { UserProgress } from '../types';
import { generateSalt, hashPassword } from './crypto';

const DB_NAME = 'matteraketen_db';
const DB_VERSION = 1;

export interface User {
  id: string;
  username: string;
  displayName: string;
  role: 'teacher' | 'student';
  salt: string;
  hash: string;
  iterations: number;
  mustChangePassword?: boolean;
  createdAt: number;
  updatedAt?: number;
  lastLoginAt?: number;
}

export const db = {
  async open(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        if (!db.objectStoreNames.contains('users')) {
          const userStore = db.createObjectStore('users', { keyPath: 'id' });
          userStore.createIndex('username', 'username', { unique: true });
        }

        if (!db.objectStoreNames.contains('student_state')) {
          db.createObjectStore('student_state', { keyPath: 'userId' });
        }

        if (!db.objectStoreNames.contains('app_meta')) {
          db.createObjectStore('app_meta', { keyPath: 'key' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  async init(): Promise<void> {
    const database = await this.open();
    return new Promise(async (resolve, reject) => {
      const tx = database.transaction(['app_meta', 'users'], 'readwrite');
      const metaStore = tx.objectStore('app_meta');
      const userStore = tx.objectStore('users');

      const initReq = metaStore.get('initialized');
      
      initReq.onsuccess = async () => {
        if (!initReq.result) {
          // Create default teacher
          const salt = await generateSalt();
          const hash = await hashPassword('123', salt);
          
          const teacher: User = {
            id: crypto.randomUUID(),
            username: 'akrem',
            displayName: 'Lärare Akrem',
            role: 'teacher',
            salt,
            hash,
            iterations: 100000,
            mustChangePassword: true,
            createdAt: Date.now()
          };

          userStore.add(teacher);
          metaStore.put({ key: 'initialized', value: true });
          console.log('Auth: Default teacher (akrem) created.');
        }
        resolve();
      };
      
      initReq.onerror = () => reject(initReq.error);
    });
  },

  async getUserByUsername(username: string): Promise<User | undefined> {
    const database = await this.open();
    return new Promise((resolve, reject) => {
      const tx = database.transaction('users', 'readonly');
      const store = tx.objectStore('users');
      const index = store.index('username');
      const request = index.get(username);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  async getUserById(id: string): Promise<User | undefined> {
    const database = await this.open();
    return new Promise((resolve, reject) => {
      const tx = database.transaction('users', 'readonly');
      const store = tx.objectStore('users');
      const request = store.get(id);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  async createUser(user: User): Promise<void> {
    const database = await this.open();
    return new Promise((resolve, reject) => {
      const tx = database.transaction('users', 'readwrite');
      const store = tx.objectStore('users');
      const request = store.add(user);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  async updateUser(user: User): Promise<void> {
    const database = await this.open();
    return new Promise((resolve, reject) => {
      const tx = database.transaction('users', 'readwrite');
      const store = tx.objectStore('users');
      user.updatedAt = Date.now();
      const request = store.put(user);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  async deleteUser(id: string): Promise<void> {
    const database = await this.open();
    return new Promise((resolve, reject) => {
      const tx = database.transaction(['users', 'student_state'], 'readwrite');
      tx.objectStore('users').delete(id);
      tx.objectStore('student_state').delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async getAllStudents(): Promise<User[]> {
    const database = await this.open();
    return new Promise((resolve, reject) => {
      const tx = database.transaction('users', 'readonly');
      const store = tx.objectStore('users');
      const request = store.getAll();
      request.onsuccess = () => {
        const users = request.result as User[];
        resolve(users.filter(u => u.role === 'student'));
      };
      request.onerror = () => reject(request.error);
    });
  },

  async getStudentState(userId: string): Promise<UserProgress | null> {
    const database = await this.open();
    return new Promise((resolve, reject) => {
      const tx = database.transaction('student_state', 'readonly');
      const store = tx.objectStore('student_state');
      const request = store.get(userId);
      request.onsuccess = () => resolve(request.result ? request.result.progress : null);
      request.onerror = () => reject(request.error);
    });
  },

  async saveStudentState(userId: string, progress: UserProgress): Promise<void> {
    const database = await this.open();
    return new Promise((resolve, reject) => {
      const tx = database.transaction('student_state', 'readwrite');
      const store = tx.objectStore('student_state');
      const request = store.put({ userId, progress, updatedAt: Date.now() });
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },
  
  // Teacher Admin Helper: Get all students with their coin balance and history count
  async getStudentStats(): Promise<any[]> {
    const database = await this.open();
    const students = await this.getAllStudents();
    
    return new Promise((resolve) => {
        const tx = database.transaction('student_state', 'readonly');
        const store = tx.objectStore('student_state');
        
        let processed = 0;
        const stats: any[] = [];
        
        if (students.length === 0) {
            resolve([]);
            return;
        }

        students.forEach(s => {
            const req = store.get(s.id);
            req.onsuccess = () => {
                const data = req.result;
                stats.push({
                    ...s,
                    coins: data?.progress?.stars || 0,
                    historyCount: data?.progress?.history?.length || 0
                });
                processed++;
                if (processed === students.length) resolve(stats);
            };
            req.onerror = () => {
                stats.push({ ...s, coins: 0, historyCount: 0 });
                processed++;
                if (processed === students.length) resolve(stats);
            };
        });
    });
  }
};
