export type ThemeMode = "dark" | "light" | "system";
export type ResolvedTheme = "dark" | "light";

export const THEME_STORAGE_KEY = "otakuatlas-theme";

/**
 * Inline synchronous script injected into <head> before first paint to avoid
 * any dark/light theme flash. Defaults to "dark" when no preference is stored.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var k=${JSON.stringify(
  THEME_STORAGE_KEY,
)};var s=localStorage.getItem(k);var m=(s==="light"||s==="dark"||s==="system")?s:"dark";var r=m==="system"?(window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"):m;var d=document.documentElement;d.classList.remove("dark","light");d.classList.add(r);d.dataset.theme=r;d.dataset.themeMode=m;d.style.colorScheme=r;}catch(e){var d=document.documentElement;d.classList.add("dark");d.dataset.theme="dark";d.dataset.themeMode="dark";d.style.colorScheme="dark";}})();`;
