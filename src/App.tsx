import './index.css'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { PopupProvider } from './components/ui/Popup';
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import InterviewResponsePage from './pages/InterviewResponsePage';
import VerifyDetailsPage from './pages/VerifyDetailsPage';
import UserDashboard from './pages/UserDashboard';
import UserProfile from './components/user/UserProfile';
import NotificationsPage from './pages/NotificationsPage';
import JobDetailPage from './pages/JobDetailPage';
import ShareJobRedirect from './pages/ShareJobRedirect';

import VerifiedProfilePage from './pages/VerifiedProfilePage';
import PersonalizedCVPage from './pages/PersonalizedCVPage';
import TrainingModulePage from './pages/TrainingModulePage';
import CareerAssistancePage from './pages/CareerAssistancePage';
import MatchingJobs from './pages/MatchingJobs';
import CompanyPage from './pages/CompanyPage';
import OfferResponsePage from './pages/OfferResponsePage';

function App() {
  return (
    <BrowserRouter>
      <PopupProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/jobs" element={<UserDashboard />} />
          <Route path="/job/:jobId" element={<JobDetailPage />} />
          <Route path="/share/job/:jobId/*" element={<ShareJobRedirect />} />
          <Route path="/my-applications" element={<UserDashboard />} />
          <Route path="/home" element={<UserProfile />} />
          <Route path="/verified-profile" element={<VerifiedProfilePage />} />
          <Route path="/personalized-cv" element={<PersonalizedCVPage />} />
          <Route path="/training-module" element={<TrainingModulePage />} />
          <Route path="/career-assistance" element={<CareerAssistancePage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/interview" element={<InterviewResponsePage />} />
          <Route path="/verify-details" element={<VerifyDetailsPage />} />
          <Route path="/matching-jobs" element={<MatchingJobs />} />
          <Route path="/company/:slug" element={<CompanyPage />} />
          <Route path="/offer/:offerId" element={<OfferResponsePage />} />
          {/* Unknown URLs used to render a blank page. */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </PopupProvider>
    </BrowserRouter>
  );
}

export default App
