# 每日成语 · Daily Idiom

**Play it: <https://cghyzel.github.io/meiri-chengyu/>**

<img src="docs/demo.gif" width="320" alt="Solving puzzle #1 in four guesses: tiles turn grey, gold and green until 举世闻名 is found, then its meaning and an example sentence appear.">

A daily game for practising written Simplified Chinese: guess the day's four-character idiom (成语) in six tries,
with feedback on characters **and their components**, then write your own sentence with it.

Built spec-first: see [`specs/`](specs/) — vision, numbered requirements (R-01…), design, tasks.
Every requirement is covered by a test named `R-xx: …` or listed in [`specs/manual-checks.md`](specs/manual-checks.md).

## Run

```sh
npm install
npm run dev            # http://localhost:5173  (add ?today=YYYY-MM-DD to test later days and the archive)
npm test               # unit tests
npm run spec:coverage  # which requirements are covered
npm run build          # production build in dist/
```

## Deploy (GitHub Pages)

1. Push this folder to a GitHub repository, branch `main`.
2. In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Each push to `main` runs `.github/workflows/deploy.yml`: tests, spec coverage, build, deploy.
   The site appears at `https://<user>.github.io/<repo>/`.

## Rebuilding the word data

The generated files in `public/data/` are committed. To rebuild them, put the four source files in one folder and run
`RAW_DIR=<folder> npm run data`:

| File | Source | License |
|---|---|---|
| `idiom.json` | [chinese-xinhua](https://github.com/pwxcoo/chinese-xinhua) `data/idiom.json` | MIT |
| `cedict_ts.u8` | [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cedict) | CC BY-SA 4.0 |
| `dictionary.txt` | [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) | LGPL-3.0 |
| `jieba-dict.txt` | [jieba](https://github.com/fxsjy/jieba) `jieba/dict.txt` | MIT |

`public/data/answers.json` contains English definitions derived from CC-CEDICT and is therefore shared under
CC BY-SA 4.0; `chars.json` is derived from Make Me a Hanzi's `dictionary.txt` (LGPL-3.0).

## License

The code, specs and documentation are under the [MIT License](LICENSE).
Third-party data and bundled software keep their own licenses: see [NOTICE](NOTICE) for each source, its copyright,
license and what was changed, and [LICENSES/](LICENSES/) for the full texts. Each file in `public/data/` also carries
its own `license` block. The build publishes all of this with the site under `/licenses/`.
