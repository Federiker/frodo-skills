// Before anything is drawn: the look chosen with the theme switch, if any.
try {
  const theme = localStorage.getItem("theme");
  if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
} catch {
  // No storage (a private window, say): the system's look.
}
