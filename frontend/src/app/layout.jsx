import "@fontsource-variable/figtree";
import "./styles.css";
import { AuthProvider } from "../auth";

export const metadata = {
  title: { default: "CareerLink", template: "%s - CareerLink" },
  description: "Find jobs that fit your skills, or find people for your jobs.",
  icons: { icon: { url: "/icon.svg", type: "image/svg+xml" } },
};
export const viewport = { colorScheme: "light dark" };

export default function RootLayout({ children }) {
  return (
    // start.js adds the theme to <html> before React looks at it
    <html lang="en" suppressHydrationWarning>
      <head>
        <script src="/start.js" />
      </head>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
