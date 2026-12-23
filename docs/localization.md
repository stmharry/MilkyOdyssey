# Three languages on the White River

The globe on the title screen and **Settings → Language** use the names English, 繁體中文 and 简体中文. Choosing one changes the current page, accessible names and game world. A language change leaves the journey in place. The same menu is available after an offline start.

## Choosing a language

[language.ts](../src/i18n/language.ts) first checks the explicit choice in `milky-odyssey:language`. This key belongs to the browser on this origin. Selecting a profile, restoring a backup, starting another journey and New Game+ all leave it alone. If the browser refuses storage, a selection works in the current tab and a warning explains that it could not be remembered.

Without an explicit choice, the first supported entry in the browser's preferred languages wins. English variants map to `en`. Chinese script preferences outrank region, so `zh-Hant-CN` selects `zh-TW` and `zh-Hans-HK` selects `zh-CN`. Mainland China, Singapore and Malaysia default to Simplified Chinese. Other Chinese tags and the overall fallback use the original Traditional Chinese.

The Vite plugin in [languages.ts](../scripts/languages.ts) puts the resolver, initial copy and retry behavior in the HTML. Startup works even if the game module fails to load. All three manifests share the same app ID, path, launch URL and icons. Existing home-screen icons may retain the label recorded by the device at install time.

## Writing an entry

Keep a line in the catalog for the scene or feature that owns it. The three columns are Traditional Chinese, English and mainland Simplified Chinese, in that order. Use semantic keys that can survive a rewrite. Give the translator the whole sentence, including punctuation and word order.

```ts
import {define} from './core.ts'

export const t=define('counter',{
  debt:['還欠 {n} 蛙幣','Still owe {n} {n|Frog Coin|Frog Coins}','还欠 {n} 蛙币'],
})

t('debt',{n:2})
```

Plain named arguments use `{name}`. For English counts, `{n|singular|plural}` chooses the singular at one and the plural otherwise. The type checker verifies the key and the fields on each call. The catalog test checks all three columns for missing values, malformed braces, mismatched arguments, leftover Chinese in English copy and embedded markup. Keep markup in the component and format user-controlled input as text.

In story code, use a role, stable key or explicit beat for choreography, choices and rewards. Localized text is display data. Use a callback for a point-of-interest label, or update it from the current state in `refresh`. Use `live(() => …)` for fixed-shape read-only tables whose references outlive a language change. Look up the item when rendering. Holding an individual string or a destructured row across a switch will keep its old value. Repaint any lettering on a canvas or mesh when its language changes.

### Names players use

| 繁體中文 | English | 简体中文 |
| --- | --- | --- |
| 奶蛙 | Milky Frog | 奶蛙 |
| 西格瑪奶蛙 | Sigma Frog | 西格玛奶蛙 |
| 蛙幣 | Frog Coin / Frog Coins | 蛙币 |
| 旅途手札 | Journal | 旅途手札 |
| 順路小事 | Odd Jobs | 顺路小事 |
| 山河驛路 | Fast Travel | 山河驿路 |
| 旅裝舖 | Outfitters | 旅装铺 |
| 回聲試煉 | Echo Trial | 回声试炼 |
| 停刻 | Time Stop | 停刻 |

[The roster](../src/i18n/roster.ts) covers the seventeen characters and seven destinations. Keep stage directions and gamepad labels precise. Let the characters take the ridiculous things they do seriously. An example from the Clock Tower runs “One grain of rice has been jogging in place for seven years.”

## Fonts

The renamed WOFF2 subsets are committed so an ordinary build needs no Python tools, remote font requests or original font files. When new writing introduces glyphs, install FontTools with WOFF support and put the following upstream files in a directory outside the repository. Give the local copies these filenames.

| Source | Local input | Use |
| --- | --- | --- |
| [莫大毛筆](https://github.com/max32002/bakudaifont) | `bakudai.ttf` | Traditional titles |
| [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng) | `mashanzheng.ttf` | Simplified titles |
| [Noto Serif TC](https://github.com/google/fonts/tree/main/ofl/notoseriftc) | `notoseriftc.ttf` | Main serif, variable |
| [Noto Sans TC](https://github.com/google/fonts/tree/main/ofl/notosanstc) | `notosanstc.ttf` | Body, variable |
| [Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc) | `notoserifsc.ttf` | Extra serif glyphs and startup, variable |
| [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) | `notosanssc.ttf` | Extra body glyphs, variable |

Run `python3 scripts/fonts.py /path/to/fonts`. It checks the maps, writes only missing code points into the supplementary faces, and generates their disjoint CSS ranges. Use `python3 scripts/fonts.py --check` to verify the committed subsets without the upstream inputs. Keep new brush title characters in the two title strings in the script. The small startup face includes the loading and recovery text independently of the main CSS. Font licenses are under [public/fonts](../public/fonts).

## Repeating the checks

Run `npm run typecheck` and `npm test`. For a focused catalog check use `node --import tsx --test tests/locale.test.ts`.

With `npm run dev -- --port 5182` running, `node tests/arrival.mjs` blocks the entry module and exercises first preference, aliases, unavailable storage, failure and retry. `node tests/locales.mjs` operates the title, Settings, touch buttons and simulated controller. Use `node tests/locale-library.mjs` for backup, import, profile, New Game+ and reload. `node tests/dialogue-fit.mjs` measures captions and choices. It samples conditional branches and cannot establish whether every choice is reachable.

To compare fresh journeys, use a different folder per language. The simulated run sends the game its normal controls and skips drawing. It gives no frame-rate or rendering evidence.

```sh
for lang in zh-TW en zh-CN
do
  GAME_LOCALE="$lang" CHECKPOINTS="test-results/$lang" LOGIC_ONLY=1 node tests/voyage.mjs
done
node tests/locale-journey.mjs
```

Run `LOGIC_ONLY=1 node tests/locale-region.mjs` with `CHECKPOINTS` set to a completed voyage directory. It changes languages with the character still standing at each of seven interactive sites, then checks the new objective, prompts, journal and map. `tests/locale-atlas.mjs` measures SVG label bounds against the rim and all map markers at two viewport sizes. Run these checks in both engines. Leave `WEBKIT_BIN` unset for Chromium, or set it to the Playwright WebKit launcher. Rendered harness runs write the engine and version to their log when `SHOTS` is set.

For a rendered check set `CHECKPOINTS` to a completed folder, unset `LOGIC_ONLY` and choose `GAME_LOCALE`. The six errand scripts are `repeat.mjs`, `receipt.mjs`, `bubble.mjs`, `return-mail.mjs`, `sneeze.mjs` and `second.mjs` in [tests](../tests). Use `tests/travelbook.mjs` for the stamped page. Set `SHOTS` to a fresh directory to keep the images.

For a production build, use `npm run build` then `npm run preview -- --port 4182`. With the same checkpoints run `node tests/locale-retail.mjs` and `node tests/errand-retail.mjs`. They seed a journey and then operate the public controls and service worker. The latter starts with the six errands already stamped. A real upgrade test starts the preview with the previous release in `dist` and runs `node tests/upgrade.mjs`, which builds the new release halfway through.

`CROSS_LOCALE=en ZONE=6 node tests/crossing.mjs` checks the last region. The first load must download no region files. Visiting a region should cache just its scenery, story and language modules. The test switches from Traditional Chinese while offline, inspects the map, then reopens the game offline in the selected language. Use `CROSS_LOCALE=zh-CN` for Simplified Chinese and `ZONE=1` through `ZONE=5` for the other routes.
