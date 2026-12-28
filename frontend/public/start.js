// Runs in the head, before anything shows
try {
  // The theme, so it does not flash
  document.documentElement.dataset.theme = localStorage.getItem("careerlink_theme") === "dark" ? "dark" : "light";
  // People who are logged in skip the front page. The same addresses as homeFor in src/auth.jsx.
  if (location.pathname === "/" && localStorage.getItem("careerlink_token")) {
    const home = { student: "/dashboard", company: "/company" }[JSON.parse(localStorage.getItem("careerlink_user"))?.role];
    if (home) location.replace(home);
  }
} catch {
  // Storage is off or damaged: the page still works
}
