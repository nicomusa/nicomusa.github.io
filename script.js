/* ========================================
   Nico Sebastian Musa — Theme Switcher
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
        var isEn = html.getAttribute('lang') === 'en';
        var labelMap = isEn
            ? { 'light': 'Light', 'dark': 'Dark' }
            : { 'light': 'Hell', 'dark': 'Dunkel' };

        function applyTheme(mode, persist) {
            var normalized = (mode === 'dark') ? 'dark' : 'light';
            html.setAttribute('data-theme', normalized);
            if (persist) {
                saveStoredTheme(normalized);
            }
            if (btn) {
                var label = labelMap[normalized];
                var ariaText = isEn
                    ? 'Color scheme: ' + label + ' – click to switch'
                    : 'Farbschema: ' + label + ' – zum Wechseln klicken';
                var titleText = isEn
                    ? 'Color scheme: ' + label
                    : 'Farbschema: ' + label;
                btn.setAttribute('aria-label', ariaText);
                btn.setAttribute('title', titleText);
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

        // ---- Herz im Footer: kurze Animation bei Klick (auch mehrfach hintereinander) ----
        var heart = document.querySelector('.footer-heart');
        if (heart) {
            heart.addEventListener('click', function() {
                heart.classList.remove('is-beating');
                void heart.offsetWidth; // Reflow, damit die Animation neu startet
                heart.classList.add('is-beating');
            });
            heart.addEventListener('animationend', function() {
                heart.classList.remove('is-beating');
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
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
