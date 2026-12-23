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

    // ---- Lesefenster für Publikationen ----
    // Zeigen auf das Icon = Vorschau; Klick, Tippen oder Enter = angeheftet (modal).
    // Ohne JavaScript führt das Icon als normaler Link zur Leseseite.
    function initPaperReader(isEn) {
        var links = document.querySelectorAll('.paper-open');
        if (!links.length || !window.fetch || !window.HTMLDialogElement) return;

        var OPEN_DELAY = 250;
        var CLOSE_DELAY = 350;
        var text = isEn
            ? { contents: 'Contents', back: '← Back', page: 'Open as page', close: 'Close', loading: 'Loading …', error: 'The text could not be loaded.', original: 'Open the original', label: 'Publication' }
            : { contents: 'Inhalt', back: '← Zurück', page: 'Als Seite öffnen', close: 'Schließen', loading: 'Wird geladen …', error: 'Der Text konnte nicht geladen werden.', original: 'Original öffnen', label: 'Publikation' };

        var cache = {};
        var active = null;      // Icon des offenen Fensters
        var pinned = false;
        var history = [];       // Lesepositionen vor Sprüngen
        var openTimer = 0;
        var closeTimer = 0;

        var dialog = document.createElement('dialog');
        dialog.className = 'paper-dialog';
        dialog.innerHTML =
            '<div class="paper-bar">' +
            '<button type="button" class="paper-toc-btn"></button>' +
            '<button type="button" class="paper-back" hidden></button>' +
            '<span class="paper-bar-space"></span>' +
            '<a class="paper-page-link" target="_blank" rel="noopener"></a>' +
            '<button type="button" class="paper-close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M5 5l14 14M19 5L5 19"/></svg></button>' +
            '</div><div class="paper-scroll" tabindex="0"></div>';
        document.body.appendChild(dialog);

        var scroller = dialog.querySelector('.paper-scroll');
        var tocBtn = dialog.querySelector('.paper-toc-btn');
        var backBtn = dialog.querySelector('.paper-back');
        var pageLink = dialog.querySelector('.paper-page-link');
        var closeBtn = dialog.querySelector('.paper-close');
        tocBtn.textContent = text.contents;
        backBtn.textContent = text.back;
        pageLink.textContent = text.page;
        closeBtn.setAttribute('aria-label', text.close);
        closeBtn.setAttribute('title', text.close);
        scroller.setAttribute('aria-label', text.label);
        scroller.setAttribute('role', 'region');

        function loadPaper(url) {
            if (!cache[url]) {
                cache[url] = fetch(url).then(function(res) {
                    if (!res.ok) throw new Error('HTTP ' + res.status);
                    return res.text();
                }).then(function(source) {
                    var paper = new DOMParser().parseFromString(source, 'text/html').querySelector('.paper');
                    if (!paper) throw new Error('Kein Lesetext');
                    return document.importNode(paper, true);
                });
                cache[url].catch(function() { delete cache[url]; });
            }
            return cache[url];
        }

        function showStatus(message, href) {
            var p = document.createElement('p');
            p.className = 'paper-status';
            p.setAttribute('role', 'status');
            p.textContent = message;
            if (href) {
                var a = document.createElement('a');
                a.href = href;
                a.target = '_blank';
                a.rel = 'noopener';
                a.textContent = text.original;
                p.appendChild(document.createTextNode(' '));
                p.appendChild(a);
            }
            scroller.replaceChildren(p);
        }

        // Rechts neben dem Icon, fast bildschirmhoch: So liegt das Fenster direkt am Mausweg.
        function place(link) {
            var rect = link.getBoundingClientRect();
            var height = Math.min(window.innerHeight - 32, 860);
            var top = Math.max(16, Math.min(rect.top - 60, window.innerHeight - height - 16));
            dialog.style.setProperty('--paper-top', top + 'px');
            // Rechts zu wenig Platz (Icon mitten im Text): Fenster am rechten Rand über das Icon legen
            var left = rect.right + 4;
            if (window.innerWidth - left - 24 < 560) {
                left = Math.max(16, window.innerWidth - 24 - 820);
            }
            dialog.style.setProperty('--paper-left', Math.round(left) + 'px');
            dialog.style.setProperty('--paper-height', height + 'px');
        }

        function clearTimers() {
            clearTimeout(openTimer);
            clearTimeout(closeTimer);
        }

        function pin() {
            if (pinned) return;
            var top = scroller.scrollTop;
            if (dialog.open) dialog.close();
            pinned = true;
            document.documentElement.classList.add('has-paper-modal');
            dialog.showModal();
            scroller.scrollTop = top;
            scroller.focus({ preventScroll: true });
        }

        function open(link, asPinned) {
            clearTimers();
            if (active !== link) {
                if (active) close(false);
                active = link;
                history = [];
                backBtn.hidden = true;
                tocBtn.hidden = true;
                link.classList.add('is-active');
                pageLink.href = link.href;
                dialog.setAttribute('aria-label', link.getAttribute('aria-label'));
                place(link);
                showStatus(text.loading);
                scroller.scrollTop = 0;
                loadPaper(link.href).then(function(paper) {
                    if (active !== link) return;
                    scroller.replaceChildren(paper);
                    tocBtn.hidden = !paper.querySelector('.paper-toc');
                    scroller.scrollTop = 0;
                }).catch(function() {
                    if (active !== link) return;
                    var original = link.parentNode.querySelector('a[target="_blank"]');
                    showStatus(text.error, original ? original.href : link.href);
                });
            }
            if (asPinned) {
                pin();
            } else if (!dialog.open) {
                // show() würde den Fokus in die Vorschau ziehen; das Attribut öffnet ohne Fokuswechsel.
                dialog.setAttribute('open', '');
            }
        }

        function close(returnFocus) {
            clearTimers();
            if (!active) return;
            var link = active;
            var wasPinned = pinned;
            active = null;
            pinned = false;
            link.classList.remove('is-active');
            document.documentElement.classList.remove('has-paper-modal');
            if (wasPinned) {
                dialog.close();
            } else {
                dialog.removeAttribute('open');
            }
            if (returnFocus && wasPinned) link.focus({ preventScroll: true });
        }

        function scheduleClose() {
            clearTimers();
            if (!pinned) closeTimer = setTimeout(function() { close(false); }, CLOSE_DELAY);
        }

        function jumpTo(target) {
            history.push(scroller.scrollTop);
            backBtn.hidden = false;
            var offset = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
            scroller.scrollTop += offset - 16;
            var marked = scroller.querySelector('.is-target');
            if (marked) marked.classList.remove('is-target');
            if (target.matches('li, .paper-ref')) target.classList.add('is-target');
            target.setAttribute('tabindex', '-1');
            target.focus({ preventScroll: true });
        }

        links.forEach(function(link) {
            link.addEventListener('pointerenter', function(e) {
                if (e.pointerType !== 'mouse' || pinned) return;
                clearTimers();
                if (active === link) return;
                openTimer = setTimeout(function() { open(link, false); }, OPEN_DELAY);
            });
            link.addEventListener('pointerleave', function(e) {
                if (e.pointerType === 'mouse') scheduleClose();
            });
            link.addEventListener('click', function(e) {
                if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                open(link, true);
            });
            link.addEventListener('keydown', function(e) {
                if (e.key === ' ') {
                    e.preventDefault();
                    open(link, true);
                }
            });
        });

        dialog.addEventListener('pointerenter', clearTimers);
        dialog.addEventListener('pointerleave', function(e) {
            if (e.pointerType === 'mouse') scheduleClose();
        });

        dialog.addEventListener('click', function(e) {
            if (e.target === dialog) {
                close(true); // Klick auf den Hintergrund
                return;
            }
            var anchor = e.target.closest('a[href^="#"]');
            if (e.target.closest('.paper-close')) {
                close(true);
                return;
            }
            pin();
            if (anchor) {
                e.preventDefault();
                var target = document.getElementById(anchor.getAttribute('href').slice(1));
                if (target && scroller.contains(target)) jumpTo(target);
            } else if (e.target.closest('.paper-toc-btn')) {
                var toc = scroller.querySelector('.paper-toc');
                if (toc) jumpTo(toc);
            } else if (e.target.closest('.paper-back') && history.length) {
                scroller.scrollTop = history.pop();
                backBtn.hidden = !history.length;
                scroller.focus({ preventScroll: true });
            }
        });

        dialog.addEventListener('cancel', function(e) {
            e.preventDefault();
            close(true);
        });
        // Falls der Browser das Fenster selbst schließt (z. B. wiederholtes Esc)
        dialog.addEventListener('close', function() {
            if (pinned && !dialog.open) close(true);
        });
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape' && active && !pinned) close(false);
        });
        window.addEventListener('scroll', function() {
            if (active && !pinned) close(false);
        }, { passive: true });
        window.addEventListener('resize', function() {
            if (active) place(active);
        });
    }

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

        initPaperReader(isEn);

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
