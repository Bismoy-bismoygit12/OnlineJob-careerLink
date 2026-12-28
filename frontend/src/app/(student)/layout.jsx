import { RequireRole } from "../../auth";
import Shell from "../../components/Shell";

export default function Layout({ children }) {
  return <RequireRole role="student"><Shell role="student">{children}</Shell></RequireRole>;
}
