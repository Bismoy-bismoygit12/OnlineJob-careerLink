import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import "@fontsource-variable/figtree";
import "../styles.css";
import { AuthProvider, useAuth } from "../auth";
import ErrorBoundary from "../components/ErrorBoundary";
import Shell from "../components/Shell";
import AdminLogin from "./AdminLogin";
import Ai from "./Ai";
import Companies from "./Companies";
import Email from "./Email";
import Overview from "./Overview";
import Students from "./Students";
import Video from "./Video";

function AdminPanel() {
  const { user } = useAuth();
  if (!user) return <AdminLogin />;
  return (
    <Routes>
      <Route element={<Shell role="admin" />}>
        <Route path="/admin" element={<Overview />} />
        <Route path="/admin/companies" element={<Companies />} />
        <Route path="/admin/applicants" element={<Students />} />
        <Route path="/admin/email" element={<Email />} />
        <Route path="/admin/ai" element={<Ai />} />
        <Route path="/admin/video" element={<Video />} />
      </Route>
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <AdminPanel />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>
);
