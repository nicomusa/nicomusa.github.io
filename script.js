/* ========================================
   Nico Sebastian Musa — Theme & Mobile Nav
   Externes Script (kein Inline-JS) —
   erlaubt strenge Content-Security-Policy.
   ======================================== */
(function() {
    'use strict';

    var THEME_KEY = 'theme-preference';
    var html = document.documentElement;
    var colorSchemeQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

    function readStoredTheme() {
        try {
            var value = localStorage.getItem(THEME_KEY);
            return (value === 'dark' || value === 'light') ? value : null;
        } catch (err) {
            return null;
        }
    }

    function saveStoredTheme(mode) {
        try {
            localStorage.setItem(THEME_KEY, mode);
        } catch (err) {
            // Speicher blockiert (z. B. strikter Privatmodus) — Theme gilt nur für diese Sitzung.
        }
    }

    function resolveInitialTheme() {
        var stored = readStoredTheme();
        if (stored) return stored;
        return (colorSchemeQuery && colorSchemeQuery.matches) ? 'dark' : 'light';
    }

    // ---- Theme so früh wie möglich setzen (kein Flash) ----
    html.setAttribute('data-theme', resolveInitialTheme());

    function init() {
        // ---- Theme Toggle ----
        var btn = document.getElementById('themeToggle');
        var labelMap = { 'light': 'Hell', 'dark': 'Dunkel' };

        function applyTheme(mode, persist) {
            var normalized = (mode === 'dark') ? 'dark' : 'light';
            html.setAttribute('data-theme', normalized);
            if (persist) {
                saveStoredTheme(normalized);
            }
            if (btn) {
                var label = labelMap[normalized];
                btn.setAttribute('aria-label', 'Farbschema: ' + label + ' – zum Wechseln klicken');
                btn.setAttribute('title', 'Farbschema: ' + label);
                btn.setAttribute('aria-pressed', normalized === 'dark' ? 'true' : 'false');
            }
        }

        applyTheme(resolveInitialTheme(), false);

        if (btn) {
            btn.addEventListener('click', function() {
                var current = html.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
                applyTheme(current === 'dark' ? 'light' : 'dark', true);
            });
        }

        // OS-Farbschema live übernehmen, solange keine manuelle Wahl gespeichert ist
        if (colorSchemeQuery) {
            var handleSchemeChange = function(e) {
                if (!readStoredTheme()) {
                    applyTheme(e.matches ? 'dark' : 'light', false);
                }
            };
            if (typeof colorSchemeQuery.addEventListener === 'function') {
                colorSchemeQuery.addEventListener('change', handleSchemeChange);
            } else if (typeof colorSchemeQuery.addListener === 'function') {
                colorSchemeQuery.addListener(handleSchemeChange);
            }
        }

        // ---- Mobile Nav Toggle ----
        var menuBtn = document.getElementById('mobileMenuBtn');
        var mobileNav = document.getElementById('mobileNav');
        if (menuBtn && mobileNav) {
            var menuText = menuBtn.querySelector('.menu-text');
            menuBtn.addEventListener('click', function(e) {
                e.preventDefault();
                var isOpen = mobileNav.classList.toggle('is-open');
                menuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
                if (menuText) menuText.textContent = isOpen ? 'Schließen' : 'Menü';
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
