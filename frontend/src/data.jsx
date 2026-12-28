import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { admin, company, student } from "./api";

// Each role works from a few small lists, loaded together and refreshed after every change.
const loaders = {
  student: { profile: student.profile, jobs: () => student.jobs(), applied: student.applied, notifications: student.notifications, resume: student.resume, documents: student.documents },
  company: { profile: company.profile, jobs: company.jobs, applications: company.applications, video: company.video },
  admin: { statistics: admin.statistics, students: admin.students, companies: admin.companies, email: admin.email, ai: admin.ai, video: admin.video },
};

const DataContext = createContext(null);
export const useData = () => useContext(DataContext);

export function DataProvider({ role, children }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const toasts = useRef(null);

  const reload = useCallback(async () => {
    const entries = Object.entries(loaders[role]);
    const values = await Promise.all(entries.map(([, load]) => load()));
    setData(Object.fromEntries(entries.map(([key], i) => [key, values[i]])));
    setError("");
  }, [role]);

  const load = useCallback(() => reload().catch((e) => setError(e.message)), [reload]);
  useEffect(() => void load(), [load]);

  useEffect(() => {
    if (!toast) return;
    // Reopening moves the popover above any sheet opened since
    toasts.current.hidePopover();
    toasts.current.showPopover();
    const timer = setTimeout(() => setToast(null), toast.bad ? 7000 : 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Runs a change, then refreshes. `done` is the message, or makes it from the answer. Resolves to true when the change went through.
  const act = useCallback(
    async (change, done, { reloadOnError = false } = {}) => {
      let answer;
      try {
        answer = await change();
      } catch (e) {
        setToast({ text: e.message, bad: true });
        if (reloadOnError) await load();
        return false;
      }
      if (done) setToast({ text: typeof done === "function" ? done(answer) : done });
      await load();
      return true;
    },
    [load]
  );

  return (
    <DataContext value={{ ...data, ready: Boolean(data), error, load, act }}>
      {children}
      <div className="toasts" role="status" popover="manual" ref={toasts}>
        {toast && <p className={toast.bad ? "toast bad" : "toast"}>{toast.text}</p>}
      </div>
    </DataContext>
  );
}
