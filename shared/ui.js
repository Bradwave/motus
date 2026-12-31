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

// Icons. Grid, trace, tangent (the snowboarder), velocity and hand are Material Symbols by Google, Apache License 2.0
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
        <symbol id="i-grid" viewBox="0 -960 960 960"><path fill="currentColor" d="M180-120q-24 0-42-18t-18-42v-600q0-24 18-42t42-18h600q24 0 42 18t18 42v600q0 24-18 42t-42 18H180Zm0-60h160v-160H180v160Zm220 0h160v-160H400v160Zm220 0h160v-160H620v160ZM180-400h160v-160H180v160Zm220 0h160v-160H400v160Zm220 0h160v-160H620v160ZM180-620h160v-160H180v160Zm220 0h160v-160H400v160Zm220 0h160v-160H620v160Z"/></symbol>
        <symbol id="i-trace" viewBox="0 -960 960 960"><path fill="currentColor" d="M354-80q-56 0-106-20.5T159-160q-38-38-58.5-87.5T80-354q0-80 41.5-146T232-598q20-42 53-75t77-55q32-71 97.5-111.5T607-880q56 0 105.5 20.5T800-800q38 39 59 88t21 105q0 84-38.5 146.5T728-362q-20 44-52.5 76.5T598-232q-32 71-97.5 111.5T354-80Zm0-60q45 0 86.5-19.5T508-211q-63 7-120.5-12.5T286-286q-44-43-63-101t-12-121q-33 26-52 67.5T140-354q0 45 16 84t46 68q30 29 68.5 45.5T354-140Zm126-127q45 0 86-19t69-52q-63 7-120-13.5T415-416q-44-45-64-102.5T339-639q-40 38-56 73.5T267-480q0 44 16 83t46 69q29 29 68 45t83 16Zm131-129q17 0 34.5-3.5T683-411q21-59 7-116.5T631-630q-42-42-105.5-57T408-683q-5 17-7.5 35t-2.5 41q0 42 16 81t46 70q30 32 69 46t82 14Zm143-54q34-29 50-67t16-90q0-43-16-81.5T758-757q-31-31-69.5-47T607-820q-49 0-89 16.5T446-752q63-7 122 13.5T673-673q46 45 67 102.5T754-450ZM609-608Z"/></symbol>
        <symbol id="i-tangent" viewBox="0 -960 960 960"><path fill="currentColor" d="M752-60q-8 0-17.5-1T716-64L211-172q-42-9-75.5-36T82-276l-2-8q0-8 6.5-14t14.5-6q6 0 10 3t7 8q17 32 43.5 54t57.5 29l23 5 149-101-33-156q-2-12-.5-27.5T366-515l110-175H358l-73 118-51-31 92-147h222q23 0 37.5 13t19.5 24l21 48q21 48 64.5 80t99.5 35v60q-65-2-120-38t-91-93l-85 136 137 110 40 261 53 11q7 2 14 2.5t14 .5q24 0 49-10t45-29q1-1 13-5 9 0 15 6.5t6 15.5q0 4-2 8t-5 6q-26 24-58 36t-63 12Zm-144-67-33-215-136-97 20 160-135 91 284 61Zm39-647q-30 0-51.5-21.5T574-847q0-30 21.5-51.5T647-920q30 0 51.5 21.5T720-847q0 30-21.5 51.5T647-774Z"/></symbol>
        <symbol id="i-velocity" viewBox="0 -960 960 960"><path fill="currentColor" d="M473.5-303.5Q517-305 537-336l216-339-335 219q-30 20-32 64t21 67q23 23 66.5 21.5ZM478-799q57 0 119 18.5T716-717l-52 37q-45-30-96.5-44.5T477.98-739q-140.47 0-239.23 100.22Q140-538.57 140-396.02 140-351 152.5-305q12.5 46 35.5 85h579q22-36 35-84t13-94q0-42-12.5-90.5T758-578l39-52q38 56 57 112.5T875-404q2 60-12 113t-41 98q-12 23-25.5 28t-33.5 5H192q-17 0-33.5-8.5T134-193q-26-48-40-97.5T80-396q0-83 31.5-156.5t85.5-128Q251-735 323.68-767T478-799Zm-9 331Z"/></symbol>
        <symbol id="i-left" viewBox="0 -960 960 960"><path fill="currentColor" d="M507-40q-93 0-171.5-47.5T209-215L60-463l20-20q16-16 38-17.5t40 11.5l122 90v-411q0-12 8.5-21t21.5-9q12 0 21 9t9 21v528L161-414l98 164q38 69 104 109.5T507-100q113 0 193-78t80-190v-402q0-12 8.5-21t21.5-9q12 0 21 9t9 21v402q0 137-97.5 232.5T507-40Zm-60-450v-400q0-12 9-21t21-9q13 0 21.5 9t8.5 21v400h-60Zm167 0v-360q0-12 8.5-21t21.5-9q12 0 21 9t9 21v360h-60ZM471-295Z"/></symbol>
        <symbol id="i-ball" class="line" viewBox="0 0 24 24"><path d="M3 19C7 19 7 7 11 7M17 11.5C18.5 14 19 17 21 17"/><circle cx="14" cy="8.5" r="3" fill="currentColor"/></symbol>
        <symbol id="i-point" class="line" viewBox="0 0 24 24"><path d="M4 3V20H21"/><path d="M7.5 8H8M11.5 8H12M16 12V12.5M16 16V16.5"/><circle cx="16" cy="8" r="2" fill="currentColor"/></symbol>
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
