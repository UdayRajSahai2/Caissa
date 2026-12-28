import { BOARD_STORAGE_KEY } from "@/lib/board-contrast";

export const THEME_STORAGE_KEY = "caissa-theme";

export type ThemeChoice = "system" | "light" | "dark";

export const themeInitScript = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="light"||t==="dark"){document.documentElement.setAttribute("data-theme",t);}if(localStorage.getItem("${BOARD_STORAGE_KEY}")==="contrast"){document.documentElement.setAttribute("data-board","contrast");}}catch(e){}})();`;
