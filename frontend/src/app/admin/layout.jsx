import AdminGate from "../../views/admin/AdminGate";

export const metadata = {
  title: { default: "Admin", template: "%s - CareerLink admin" },
  robots: { index: false },
};

export default function Layout({ children }) {
  return <AdminGate>{children}</AdminGate>;
}
