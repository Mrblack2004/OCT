import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  id: number;
  google_id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'Intern' | 'Admin';
  team?: string;
  picture?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  profileComplete: boolean;
  login: (user: User) => void;
  logout: () => Promise<void>;
  setTeam: (team: string) => Promise<void>;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [profileComplete, setProfileComplete] = useState(false);

  useEffect(() => {
    // Check if user is authenticated on app load
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const response = await fetch('/auth/status', { credentials: 'include' });
      if (response.ok) {
        const data = await response.json();
        if (data.authenticated) {
          setUser(data.user);
          setIsAuthenticated(true);
          setProfileComplete(!!(data.user.phone && data.user.role));
        } else {
          setUser(null);
          setIsAuthenticated(false);
          setProfileComplete(false);
        }
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      setUser(null);
      setIsAuthenticated(false);
      setProfileComplete(false);
    } finally {
      setLoading(false);
    }
  };

  const login = (userData: User) => {
    setUser(userData);
    setIsAuthenticated(true);
    setProfileComplete(!!(userData.phone && userData.role));
  };

  const logout = async () => {
    try {
      await fetch('/auth/logout', { method: 'POST', credentials: 'include' });
      setUser(null);
      setIsAuthenticated(false);
      setProfileComplete(false);
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const setTeam = async (team: string) => {
    try {
      const response = await fetch('/api/user/set-team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ team }),
      });
      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
        setProfileComplete(!!(data.user.phone && data.user.role));
      } else {
        throw new Error('Failed to set team');
      }
    } catch (error) {
      console.error('Set team failed:', error);
      throw error;
    }
  };

  const value: AuthContextType = {
    user,
    isAuthenticated,
    profileComplete,
    login,
    logout,
    setTeam,
    loading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
