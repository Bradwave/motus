// Shared by Motus 1D and 2D: light and dark, colours for the plots, icons, controls panel, full screen.
// Loaded first thing in the body, so theme and icons are ready before the page is drawn.

const $ = id => document.getElementById(id);

const THEME_KEY = 'bradwave-theme'; // same name as in bradwave.github.io
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const C = {}; // colours of the plots, from the stylesheet

{
    const theme = localStorage.getItem(THEME_KEY);
    if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
}
readColours();
darkQuery.addEventListener('change', readColours);

function readColours() {
    const css = getComputedStyle(document.documentElement);
    for (const name of ['bg', 'border', 'muted', 'ink', 'accent', 'thumb']) C[name] = css.getPropertyValue('--' + name).trim();
}

function fade(hex, alpha) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function toggleTheme() {
    const now = document.documentElement.dataset.theme || (darkQuery.matches ? 'dark' : 'light');
    const theme = now === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
    readColours();
}

// Icons
document.body.insertAdjacentHTML('afterbegin', `
    <svg hidden>
        <symbol id="i-panel" class="line" viewBox="0 0 24 24"><path d="M3 4H21V20H3Z"/><path class="pane" d="M3 4H9.5V20H3Z"/></symbol>
        <symbol id="i-close" class="line" viewBox="0 0 24 24"><path d="M5 5L19 19M19 5L5 19"/></symbol>
        <symbol id="i-record" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="currentColor"/></symbol>
        <symbol id="i-stop" viewBox="0 0 24 24"><path d="M5 5H19V19H5Z" fill="currentColor"/></symbol>
        <symbol id="i-play" class="line" viewBox="0 0 24 24"><path d="M7 4L19 12L7 20Z"/></symbol>
        <symbol id="i-pause" class="line" viewBox="0 0 24 24"><path d="M8 5V19M16 5V19"/></symbol>
        <symbol id="i-bin" class="line" viewBox="0 0 24 24"><path d="M4 6H20M9 6V3H15V6M6 6L7 21H17L18 6"/></symbol>
        <symbol id="i-link" class="line" viewBox="0 0 24 24"><path d="M3 5H15V15H3Z"/><path d="M19 9H21V19H9V18"/></symbol>
        <symbol id="i-copy" class="line" viewBox="0 0 24 24"><path d="M8 8H20V20H8Z"/><path d="M4 15V4H15"/></symbol>
        <symbol id="i-check" class="line" viewBox="0 0 24 24"><path d="M4 12.5L10 18L20 6"/></symbol>
        <symbol id="i-full" class="line" viewBox="0 0 24 24"><path d="M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15"/></symbol>
        <symbol id="i-unfull" class="line" viewBox="0 0 24 24"><path d="M9 4V9H4M20 9H15V4M15 20V15H20M4 15H9V20"/></symbol>
        <symbol id="i-moon" class="line" viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></symbol>
        <symbol id="i-sun" class="line" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2V5M12 19V22M2 12H5M19 12H22M4.9 4.9L7.1 7.1M16.9 16.9L19.1 19.1M4.9 19.1L7.1 16.9M16.9 7.1L19.1 4.9"/></symbol>
        ${Object.entries({
            motus: '<circle cx="16" cy="48" r="6"/><circle cx="32" cy="32" r="6"/><circle cx="48" cy="16" r="6"/>',
            '1d': '<path d="M8 32H56M12 24V40"/><circle cx="41" cy="32" r="7" fill="var(--on-accent)"/>',
            '2d': '<path d="M9 52C10 22 24 12 45 24"/><circle cx="45" cy="24" r="7" fill="var(--on-accent)"/>'
        }).map(([name, shape]) => `<symbol id="logo-${name}" viewBox="0 0 64 64"><rect width="64" height="64" fill="var(--accent)"/><g fill="none" stroke="var(--on-accent)" stroke-width="5">${shape}</g></symbol>`).join('')}
    </svg>`);

function setIcon(button, name) {
    button.querySelector('use').setAttribute('href', '#i-' + name);
}

// Controls: on a small screen they start hidden, to leave room to move the ball
function toggleSidebar(hide) {
    document.body.classList.toggle('sidebar-collapsed', hide);
    const button = $('toggle-sidebar-btn');
    const open = !document.body.classList.contains('sidebar-collapsed');
    button.setAttribute('aria-expanded', open);
    button.title = open ? 'Hide controls' : 'Show controls';
    button.setAttribute('aria-label', button.title);
}

function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
}

// iPhones cannot do it: better no button than one that does nothing
addEventListener('DOMContentLoaded', () => { if (!document.fullscreenEnabled) $('fullscreen-button')?.remove(); });

document.addEventListener('fullscreenchange', () => {
    setIcon($('fullscreen-button'), document.fullscreenElement ? 'unfull' : 'full');
});
