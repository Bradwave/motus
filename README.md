# Motus (1D & 2D)

Interactive physics apps for recording and analyzing 1D and 2D motion in real time, consolidated into one repository with full git history preserved:

- [`1d/`](1d/) — Motus 1D
- [`2d/`](2d/) — Motus 2D

Live at [motus.matephis.com](https://motus.matephis.com/).
Newer unified versions also live in `Bradwave/labs` ([Motus 1D Lab](https://labs.matephis.com/motus1d-lab/), [Motus 2D Lab](https://labs.matephis.com/motus2d-lab/)).

No build and no libraries, except PeerJS in 1D to follow the ball from another device. What the two apps have in common is in [`shared/`](shared/): look (`style.css`), theme and icons (`ui.js`), recording, playback and plots (`motion.js`), phones, fingers and loading (`view.js`, `view.css`, the same files as in stuff), and the custom menus (`dropdown.js`, ready for the first `<select>`). The look comes from [bradwave.github.io](https://bradwave.github.io/); fonts are in `fonts/`.
