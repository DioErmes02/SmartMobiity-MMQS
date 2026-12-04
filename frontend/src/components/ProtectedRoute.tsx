import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth, type Ruolo } from '../contexts/AuthContext';

interface Props {
  ruolo:    Ruolo;
  children: React.ReactNode;
}

export function ProtectedRoute({ ruolo, children }: Props) {
  const { isAuthenticated, ruolo: ruoloAttore } = useAuth();

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (ruoloAttore !== ruolo) return <Navigate to="/login" replace />;

  return <>{children}</>;
}
