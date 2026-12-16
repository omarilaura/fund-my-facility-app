import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import ExplorePage from './pages/ExplorePage';
import FacilityPage from './pages/FacilityPage';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import ImpactPage from './pages/ImpactPage';
import TransparencyPage from './pages/TransparencyPage';
import GovernancePage from './pages/GovernancePage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/explore" element={<ExplorePage />} />
              <Route path="/facilities/:id" element={<FacilityPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/impact" element={<ImpactPage />} />
              <Route path="/transparency" element={<TransparencyPage />} />
              <Route path="/governance" element={<GovernancePage />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}