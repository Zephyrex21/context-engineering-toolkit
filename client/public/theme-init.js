// Set the theme class before React mounts, so there's no flash of the
      // wrong theme on first paint — same lookup logic as ThemeContext.
      (function () {
        try {
          var stored = localStorage.getItem("context-toolkit-theme");
          var isDark = stored ? stored === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
          if (isDark) document.documentElement.classList.add("dark");
        } catch (e) {}
      })();
