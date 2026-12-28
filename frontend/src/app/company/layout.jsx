import { RequireRole } from "../../auth";
import Shell from "../../components/Shell";

export default function Layout({ children }) {
  return <RequireRole role="company"><Shell role="company">{children}</Shell></RequireRole>;
}
