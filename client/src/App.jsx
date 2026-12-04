import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Layout from './components/Layout.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Today from './pages/Today.jsx';
import Goals from './pages/Goals.jsx';
import Insights from './pages/Insights.jsx';
import WhatIf from './pages/WhatIf.jsx';
import Verify from './pages/Verify.jsx';
import Coach from './pages/Coach.jsx';
import { Spinner } from './ui.jsx';

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Routes><Route path="*" element={<AuthPage />} /></Routes>;
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Today />} />
        <Route path="goals" element={<Goals />} />
        <Route path="insights" element={<Insights />} />
        <Route path="whatif" element={<WhatIf />} />
        <Route path="verify" element={<Verify />} />
        <Route path="coach" element={<Coach />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}