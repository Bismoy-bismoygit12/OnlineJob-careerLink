import { RequireRole } from "../../auth";
import Call from "../../views/call/Call";

export const metadata = { title: "Interview" };

// Both roles open the same call, at /interview?id=
export default function Page() {
  return <RequireRole><Call /></RequireRole>;
}
