import { Navigate } from 'react-router-dom';

// L'AP Dashboard reindirizza alla prima sezione disponibile
export function APDashboard() {
  return <Navigate to="/ap/co2" replace />;
}
