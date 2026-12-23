import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  AuthUser,
  getSessionUser,
  logout,
  onAuthChange,
  updateUserProfile,
} from '../services/authService';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  signOut: () => Promise<void>;
  updateProfile: (name: string, bio: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let aktif = true;
    getSessionUser()
      .then((sessionUser) => {
        if (aktif) {
          setUser(sessionUser);
          setLoading(false);
        }
      })
      .catch(() => {
        if (aktif) {
          setLoading(false);
        }
      });
    const unsubscribe = onAuthChange((sessionUser) => {
      if (aktif) {
        setUser(sessionUser);
      }
    });
    return () => {
      aktif = false;
      unsubscribe();
    };
  }, []);

  const signOut = async (): Promise<void> => {
    await logout();
    setUser(null);
  };

  const updateProfile = async (name: string, bio: string): Promise<void> => {
    const updatedUser = await updateUserProfile(name, bio);
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider value={{ user, loading, signOut, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth harus dipakai di dalam AuthProvider.');
  }
  return value;
}
