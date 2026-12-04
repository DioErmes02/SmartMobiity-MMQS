import React, { createContext, useContext, useState } from 'react';

export type Ruolo = 'utente' | 'operatore' | 'ap';

interface AuthState {
  token:  string | null;
  ruolo:  Ruolo | null;
  attore: Record<string, unknown> | null;
}

interface AuthContextType extends AuthState {
  login:           (token: string, ruolo: Ruolo, attore: Record<string, unknown>) => void;
  logout:          () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

function leggiStorage(): AuthState {
  return {
    token:  localStorage.getItem('sm_token'),
    ruolo:  localStorage.getItem('sm_ruolo') as Ruolo | null,
    attore: JSON.parse(localStorage.getItem('sm_attore') || 'null'),
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthState>(leggiStorage);

  const login = (token: string, ruolo: Ruolo, attore: Record<string, unknown>) => {
    localStorage.setItem('sm_token',  token);
    localStorage.setItem('sm_ruolo',  ruolo);
    localStorage.setItem('sm_attore', JSON.stringify(attore));
    setAuth({ token, ruolo, attore });
  };

  const logout = () => {
    ['sm_token', 'sm_ruolo', 'sm_attore'].forEach(k => localStorage.removeItem(k));
    setAuth({ token: null, ruolo: null, attore: null });
  };

  return (
    <AuthContext.Provider value={{ ...auth, login, logout, isAuthenticated: !!auth.token }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
