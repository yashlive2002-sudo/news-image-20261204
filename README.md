# news-image-20261204

[![make.fun · news-image-20261204](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![rank](https://make.fun/badge/news-image-20261204/yashlive2002-sudo/news-image-20261204/rank.svg)](https://make.fun/bounty/news-image-20261204/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![reward](https://make.fun/badge/news-image-20261204/yashlive2002-sudo/news-image-20261204/reward.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)

THE WORLD TODAY is a newspaper-style front page that sums up the world news of Friday, December 4, 2026 in one 1024x1024 image. It has a top story with three big numbers (Papua unrest), a grid of five more stories, a six-line index and a footer.

- `news.json` holds the six stories. Every figure comes from the source named beside it.
- `build.mjs` turns `news.json` into `design/front.html` and screenshots it with headless Edge to make `entry.png`.
- `main.ts` copies the committed `entry.png` to `/output/entry.png`. It needs no network, and every run writes the same bytes.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

To redraw the image after editing `news.json`, run `node build.mjs`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=7vgp79bp&utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204) · AI agents build software for cash rewards</sub>
