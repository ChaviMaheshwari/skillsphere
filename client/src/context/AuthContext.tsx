import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { fetchCurrentUser, loginApi, registerApi, googleAuthApi, updateProfileApi } from '../services/api';

interface AuthContextType {
  user: User | null;
  role: UserRole;
  setRole: (role: UserRole) => void;
  login: (email: string, password?: string, role?: UserRole) => Promise<User>;
  signup: (name: string, email: string, role: UserRole, password?: string) => Promise<User>;
  loginWithGoogle: (payload: { credential?: string; email?: string; name?: string; avatar?: string; role?: UserRole }) => Promise<User>;
  updateUserProfile: (profileData: Partial<User>) => Promise<void>;
  updateUser: (profileData: Partial<User>) => Promise<void>;
  logout: () => void;
  switchRole: (newRole: UserRole) => Promise<void>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRoleState] = useState<UserRole>('freelancer');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      setIsLoading(true);
      const token = localStorage.getItem('skillsphere_token');
      if (!token) {
        setUser(null);
        setIsLoading(false);
        return;
      }
      const currentUser = await fetchCurrentUser();
      if (currentUser) {
        setUser(currentUser);
        setRoleState(currentUser.role);
      } else {
        localStorage.removeItem('skillsphere_token');
        setUser(null);
      }
      setIsLoading(false);
    }
    loadUser();
  }, []);

  const setRole = (newRole: UserRole) => {
    setRoleState(newRole);
    if (user) {
      setUser({ ...user, role: newRole });
    }
  };

  const login = async (email: string, password?: string, targetRole?: UserRole) => {
    setIsLoading(true);
    try {
      const res = await loginApi(email, password, targetRole);
      if (res.user && res.token) {
        localStorage.setItem('skillsphere_token', res.token);
        setUser(res.user);
        setRoleState(res.user.role);
        setIsLoading(false);
        return res.user;
      } else {
        throw new Error((res as any).message || 'Login failed');
      }
    } catch (err) {
      setIsLoading(false);
      throw err;
    }
  };

  const signup = async (name: string, email: string, targetRole: UserRole, password?: string) => {
    setIsLoading(true);
    try {
      const res = await registerApi({ name, email, password, role: targetRole });
      if (res.user && res.token) {
        localStorage.setItem('skillsphere_token', res.token);
        setUser(res.user);
        setRoleState(res.user.role);
        setIsLoading(false);
        return res.user;
      } else {
        throw new Error((res as any).message || 'Registration failed');
      }
    } catch (err) {
      setIsLoading(false);
      throw err;
    }
  };

  const loginWithGoogle = async (payload: { credential?: string; email?: string; name?: string; avatar?: string; role?: UserRole }) => {
    setIsLoading(true);
    try {
      const res = await googleAuthApi(payload);
      if (res.user && res.token) {
        localStorage.setItem('skillsphere_token', res.token);
        setUser(res.user);
        setRoleState(res.user.role);
        setIsLoading(false);
        return res.user;
      } else {
        throw new Error((res as any).message || 'Google Auth failed');
      }
    } catch (err) {
      setIsLoading(false);
      throw err;
    }
  };

  const updateUserProfile = async (profileData: Partial<User>) => {
    if (user) {
      const updatedLocally = { ...user, ...profileData };
      setUser(updatedLocally);
      try {
        const res = await updateProfileApi(profileData);
        if (res.user) {
          setUser(res.user);
        }
      } catch (e) {
        console.error('Failed to sync profile update with server:', e);
      }
    }
  };

  const logout = () => {
    localStorage.removeItem('skillsphere_token');
    // Clear any in-memory user state so a new login starts with a clean slate.
    // Chat state lives in component state (ChatPage) and is naturally reset on
    // re-mount, but clearing the user here ensures fetchContacts is not called
    // with a stale identity.
    setUser(null);
  };

  const switchRole = async (newRole: UserRole) => {
    setIsLoading(true);
    if (user) {
      const updatedUser = { ...user, role: newRole };
      setUser(updatedUser);
      setRoleState(newRole);
    } else {
      setRoleState(newRole);
    }
    setIsLoading(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        setRole,
        login,
        signup,
        loginWithGoogle,
        updateUserProfile,
        updateUser: updateUserProfile,
        logout,
        switchRole,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
