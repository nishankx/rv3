import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { TopBar } from './components/TopBar';
import { DemoControls } from './components/DemoControls';
import { GuidedDemoTour } from './components/GuidedDemoTour';
import { LandingPage } from './pages/LandingPage';
import { CitizenReportPage } from './pages/CitizenReportPage';
import { CitizenComplaintsPage } from './pages/CitizenComplaintsPage';
import { PublicMapPage } from './pages/PublicMapPage';
import { OfficerDashboardPage } from './pages/OfficerDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { TicketDetailPage } from './pages/TicketDetailPage';

export function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#FAF8F4] text-[#162A2F] pb-24">
        <TopBar />
        <main>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/citizen" element={<CitizenReportPage />} />
            <Route path="/citizen/complaints" element={<CitizenComplaintsPage />} />
            <Route path="/citizen/map" element={<PublicMapPage />} />
            <Route path="/officer" element={<OfficerDashboardPage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/ticket/:id" element={<TicketDetailPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <DemoControls />
        <GuidedDemoTour />
      </div>
    </BrowserRouter>
  );
}

export default App;
