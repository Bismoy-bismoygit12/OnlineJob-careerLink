import { Navigate, Route, Routes } from "react-router";
import { homeFor, RequireRole, useAuth } from "./auth";
import Login from "./pages/Login";
import Register from "./pages/Register";

// Stands in for the pages that are still to be designed.
function Placeholder({ title }) {
  const { user, signOut } = useAuth();
  return (
    <main>
      <h1>{title}</h1>
      <p>Signed in as {user.email}</p>
      <button onClick={signOut}>Log out</button>
    </main>
  );
}

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={<Login key="user" />} />
      <Route path="/admin/login" element={<Login key="admin" admin />} />
      <Route path="/register" element={<Register />} />
      <Route element={<RequireRole role="student" />}>
        <Route path="/jobs" element={<Placeholder title="Jobs" />} />
      </Route>
      <Route element={<RequireRole role="company" />}>
        <Route path="/company" element={<Placeholder title="Company" />} />
      </Route>
      <Route element={<RequireRole role="admin" />}>
        <Route path="/admin" element={<Placeholder title="Admin" />} />
      </Route>
      <Route path="*" element={<Navigate to={homeFor(user)} replace />} />
    </Routes>
  );
}
