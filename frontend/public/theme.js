// Loaded in the head, before first paint, so the theme does not flash
document.documentElement.dataset.theme = localStorage.getItem("careerlink_theme") === "dark" ? "dark" : "light";
