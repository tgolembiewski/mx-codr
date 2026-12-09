# What a film shows, and how it is made

The film-tests skill points here; nothing below changes what you run.

`tests/film.mjs` records the browser while a test runs. The test itself is
unchanged and runs at almost its own speed: a temporary Playwright config
spreads the app's own `playwright.config.ts` and adds only video recording with
Playwright's own annotations. The slowing is done on the video afterwards
(ffmpeg), so a film takes about as long to record as the test takes to run. On
the film:

- a **title card** names the test (and its file) for 2.5 seconds before it starts;
- an animated **pointer** travels to each element and a frame marks it before it
  is clicked or filled;
- every action is shown in **slow motion** (1000 ms by default), so a person can
  follow it; a long wait (a page loading) plays faster;
- the test's title stays in a small label at the bottom while it runs;
- the screen the test ends on, passed or where it failed, stays at least five
  seconds before the test signs out.

Typed values never appear as captions (Playwright's action callouts are switched
off); a password field shows dots, as it does on screen.
