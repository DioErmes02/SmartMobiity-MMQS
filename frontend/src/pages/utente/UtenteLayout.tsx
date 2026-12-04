import React from 'react';
import { Outlet } from 'react-router-dom';
import { NavBar } from './components/NavBar';
import { TopBar } from './components/TopBar';
import { CartaIdentitaGate } from './components/CartaIdentitaGate';

export function UtenteLayout() {
  return (
    <div className="relative h-screen w-screen overflow-hidden">
      <TopBar />
      <Outlet />
      <NavBar />
      {/* Blocco app se la carta d'identità è scaduta */}
      <CartaIdentitaGate />
    </div>
  );
}
