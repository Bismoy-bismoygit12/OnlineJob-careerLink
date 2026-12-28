import { Navigate, Route, Routes } from "react-router";
import { homeFor, RequireRole, useAuth } from "./auth";
import Shell from "./components/Shell";
import Applicants from "./pages/company/Applicants";
import CompanyJobs from "./pages/company/Jobs";
import CompanyOverview from "./pages/company/Overview";
import CompanyProfile from "./pages/company/Profile";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Applications from "./pages/student/Applications";
import Jobs from "./pages/student/Jobs";
import Notifications from "./pages/student/Notifications";
import Profile from "./pages/student/Profile";
import Resume from "./pages/student/Resume";

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to={homeFor(user)} replace /> : <Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<RequireRole role="student" />}>
        <Route element={<Shell role="student" />}>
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

      <Route path="*" element={<Navigate to={homeFor(user)} replace />} />
    </Routes>
  );
}
