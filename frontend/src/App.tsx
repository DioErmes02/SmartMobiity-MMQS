import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { I18nProvider } from './i18n';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Login } from './pages/Login';
import { Register } from './pages/Register';

// Utente
import { UtenteLayout }    from './pages/utente/UtenteLayout';
import { UtenteDashboard } from './pages/utente/Dashboard';
import { TrovaPercorsoPage } from './pages/utente/TrovaPercorsoPage';
import { PrenotaMezzoPage }  from './pages/utente/PrenotaMezzoPage';
import { ProfiloPage }       from './pages/utente/ProfiloPage';
import { TariffePianiPage }  from './pages/utente/TariffePianiPage';
import { SegnalazionePage }  from './pages/utente/SegnalazionePage';
import { AvvisiPage }        from './pages/utente/AvvisiPage';

// Operatore
import { OperatoreLayout }        from './pages/operatore/OperatoreLayout';
import { OperatoreZonePage }      from './pages/operatore/ZonePage';
import { DensitaPage }            from './pages/operatore/DensitaPage';
import { FlottaPage }             from './pages/operatore/FlottaPage';
import { TempiServizioPage }      from './pages/operatore/TempiServizioPage';
import { SegnalazioniPage }       from './pages/operatore/SegnalazioniPage';
import { BloccoForzatoPage }      from './pages/operatore/BloccoForzatoPage';
import { DocumentazionePage }     from './pages/operatore/DocumentazionePage';

// AP
import { APLayout }          from './pages/ap/APLayout';
import { APDashboard }       from './pages/ap/Dashboard';
import { CO2Page }           from './pages/ap/CO2Page';
import { CorsePage }         from './pages/ap/CorsePage';
import { PuntiInteressePage }from './pages/ap/PuntiInteressePage';
import { TrattePage }        from './pages/ap/TrattePage';
import { APZonePage }        from './pages/ap/ZonePage';

export default function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/"      element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Area Utente */}
            <Route path="/utente" element={
              <ProtectedRoute ruolo="utente">
                <UtenteLayout />
              </ProtectedRoute>
            }>
              <Route index               element={<UtenteDashboard />} />
              <Route path="percorso"     element={<TrovaPercorsoPage />} />
              <Route path="prenota"      element={<PrenotaMezzoPage />} />
              <Route path="profilo"      element={<ProfiloPage />} />
              <Route path="piani"        element={<TariffePianiPage />} />
              <Route path="segnalazione" element={<SegnalazionePage />} />
              <Route path="avvisi"       element={<AvvisiPage />} />
            </Route>

            {/* Area Operatore */}
            <Route path="/operatore" element={
              <ProtectedRoute ruolo="operatore">
                <OperatoreLayout />
              </ProtectedRoute>
            }>
              <Route index                  element={<Navigate to="/operatore/zone" replace />} />
              <Route path="zone"            element={<OperatoreZonePage />} />
              <Route path="densita"         element={<DensitaPage />} />
              <Route path="flotta"          element={<FlottaPage />} />
              <Route path="tempi"           element={<TempiServizioPage />} />
              <Route path="segnalazioni"     element={<SegnalazioniPage />} />
              <Route path="blocco"           element={<BloccoForzatoPage />} />
              <Route path="documentazione"   element={<DocumentazionePage />} />
            </Route>

            {/* Area AP */}
            <Route path="/ap" element={
              <ProtectedRoute ruolo="ap">
                <APLayout />
              </ProtectedRoute>
            }>
              <Route index      element={<APDashboard />} />
              <Route path="co2"    element={<CO2Page />} />
              <Route path="corse"  element={<CorsePage />} />
              <Route path="punti"  element={<PuntiInteressePage />} />
              <Route path="tratte" element={<TrattePage />} />
              <Route path="zone"   element={<APZonePage />} />
            </Route>

            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </I18nProvider>
  );
}
