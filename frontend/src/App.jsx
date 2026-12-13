import { useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import ReportIncident from "./pages/ReportIncident";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import RouteHistory from "./pages/RouteHistory";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import AdminPanel from "./pages/AdminPanel";
import Landing from "./pages/Landing";
import Dashboard from "./pages/Dashboard";
import RoutePlanner from "./pages/RoutePlanner";
import RiskPrediction from "./pages/RiskPrediction";
import NotFound from "./pages/NotFound";
import RequireRole from "./components/RequireRole";
import SmoothScroll from "./motion/SmoothScroll";
import { Navigate } from "react-router-dom";
function AppLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setIsSidebarOpen((open) => !open);
  };

  const closeSidebar = () => {
    setIsSidebarOpen(false);
  };

  return (
    <div className="app-shell">
      <SmoothScroll />
      <Navbar onMenuClick={toggleSidebar} />

      <div className="app-shell__body">
        <Sidebar
          isOpen={isSidebarOpen}
          onClose={closeSidebar}
        />

        <main className="app-shell__content">
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/field-officer/login" element={<Navigate to="/login" replace />} />
            <Route
              path="/admin"
              element={
                <RequireRole role="ADMIN">
                  <AdminPanel />
                </RequireRole>
              }
            />
            <Route
              path="/field-officer/report"
              element={
                <RequireRole role="FIELD_OFFICER">
                  <ReportIncident />
                </RequireRole>
              }
            />
            <Route
              path="/dashboard"
              element={
                <RequireRole role="FIELD_OFFICER">
                  <Dashboard />
                </RequireRole>
              }
            />
            <Route path="/route-planner" element={<RoutePlanner />} />
            <Route path="/risk-prediction" element={<RiskPrediction />} />
            <Route path="/route-history" element={<RouteHistory />} />
            <Route path="*" element={<NotFound />} />
            
          </Routes>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}

export default App;