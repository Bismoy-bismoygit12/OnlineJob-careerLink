import { Navigate, Route, Routes } from "react-router";
import { homeFor, RequireRole, useAuth } from "./auth";
import Shell from "./components/Shell";
import AdminCompanies from "./pages/admin/Companies";
import AdminOverview from "./pages/admin/Overview";
import AdminStudents from "./pages/admin/Students";
import Applicants from "./pages/company/Applicants";
import CompanyJobs from "./pages/company/Jobs";
import CompanyOverview from "./pages/company/Overview";
import CompanyProfile from "./pages/company/Profile";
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
      <Route path="/login" element={<Login key="user" />} />
      <Route path="/admin/login" element={<Login key="admin" admin />} />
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

      <Route element={<RequireRole role="admin" />}>
        <Route element={<Shell role="admin" />}>
          <Route path="/admin" element={<AdminOverview />} />
          <Route path="/admin/companies" element={<AdminCompanies />} />
          <Route path="/admin/students" element={<AdminStudents />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to={homeFor(user)} replace />} />
    </Routes>
  );
}
