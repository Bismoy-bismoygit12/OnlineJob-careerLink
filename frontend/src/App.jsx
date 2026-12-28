import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router";
import { homeFor, RequireRole, useAuth } from "./auth";
import Shell from "./components/Shell";
import Applicants from "./pages/company/Applicants";
import CompanyJobs from "./pages/company/Jobs";
import CompanyOverview from "./pages/company/Overview";
import CompanyProfile from "./pages/company/Profile";
import Home from "./home/Home";
import ForgotPassword from "./pages/ForgotPassword";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Applications from "./pages/student/Applications";
import Dashboard from "./pages/student/Dashboard";
import Jobs from "./pages/student/Jobs";
import Notifications from "./pages/student/Notifications";
import Profile from "./pages/student/Profile";
import Resume from "./pages/student/Resume";

// The video code is large, so it only loads for a call
const Call = lazy(() => import("./pages/call/Call"));

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to={homeFor(user)} replace /> : <Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/register" element={<Register />} />

      <Route element={<RequireRole role="student" />}>
        <Route element={<Shell role="student" />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/jobs" element={<Jobs />} />
          <Route path="/applications" element={<Applications />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/resume" element={<Resume />} />
          <Route path="/notifications" element={<Notifications />} />
        </Route>
      </Route>

      <Route element={<RequireRole role="company" />}>
        <Route element={<Shell role="company" />}>
          <Route path="/company" element={<CompanyOverview />} />
          <Route path="/company/applicants" element={<Applicants />} />
          <Route path="/company/jobs" element={<CompanyJobs />} />
          <Route path="/company/profile" element={<CompanyProfile />} />
        </Route>
      </Route>

      {/* Both roles open the same call */}
      <Route element={<RequireRole role={user?.role} />}>
        <Route path="/interview/:applicationId" element={<Suspense fallback={<p className="dim call">Loading</p>}><Call /></Suspense>} />
      </Route>

      <Route path="*" element={<Navigate to={homeFor(user)} replace />} />
    </Routes>
  );
}
