# A bar over page content

A sticky or fixed header floats over whatever the page scrolls under it. The WebGL renderer cannot sample that, so this path uses neither `liquid-glass.js` nor `LICENSE.zerowing`.

Say this before building: a plain `backdrop-filter: blur()` reads as blur, and a person who asked for liquid glass will say so. What makes it read as glass is the page bending at the rim. That bend is available in Chromium on desktop only. Name which browsers will refract and which will frost, and let the person choose.

| Browser | What the bar shows |
| --- | --- |
| Chromium on desktop (Chrome, Edge) | The page bent at the rim, a frosted middle behind the labels |
| Safari on iPhone and Mac, Firefox | Frosted glass. The script leaves them alone. |
| Chromium on Android | Frosted glass. The script skips phones because the lens has not been run on one. |
| Reduced transparency, more contrast, forced colours | A solid bar |

If the bar must refract in every browser, give it a scene with its own backdrop, as in the skill’s main path. That bar is then no longer see-through.

## Markup and script

Keep the bar’s links and buttons as they are. Copy [page-lens.js](../assets/page-lens.js) into the app’s public assets and call it once the bar exists. It returns `false` and changes nothing where the lens does not run.

```html
<script type="module">
  import { pageLens } from "/assets/page-lens.js";
  pageLens(document.querySelector(".bar"));
</script>
```

`pageLens(bar, { rim: 16, push: 8 })` sets how many pixels of edge bend and how far the outermost pixel is pulled inward. The script builds an inline SVG filter and reads a `data:` image, so a Content Security Policy needs `img-src data:`. Under a strict `script-src`, put the two lines in a file of their own or give the inline script the page’s nonce.

## Stylesheet

The bar is solid first, frosted where backdrop filters exist, and bent only once the script has marked it with `data-page-lens`.

```css
.bar {
  --bar-fill: #1b1e2a;
  background: var(--bar-fill);
  border-radius: 16px;
}

@supports (backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)) {
  .bar {
    background: color-mix(in srgb, var(--bar-fill) 58%, transparent);
    -webkit-backdrop-filter: blur(24px) saturate(180%);
    backdrop-filter: blur(24px) saturate(180%);
  }

  @media (prefers-reduced-transparency: no-preference) and (prefers-contrast: no-preference) and (forced-colors: none) {
    .bar[data-page-lens] {
      backdrop-filter: none;
      transform: translateZ(0);
    }
    .bar[data-page-lens]::before,
    .bar[data-page-lens]::after {
      content: "";
      position: absolute;
      inset: 0;
      z-index: -1;
      border-radius: inherit;
      pointer-events: none;
    }
    .bar[data-page-lens]::before {
      backdrop-filter: url(#page-lens) saturate(180%);
    }
    .bar[data-page-lens]::after {
      backdrop-filter: blur(14px);
      mask-image:
        linear-gradient(to right, transparent 7px, #000 16px, #000 calc(100% - 16px), transparent calc(100% - 7px)),
        linear-gradient(to bottom, transparent 7px, #000 16px, #000 calc(100% - 16px), transparent calc(100% - 7px));
      mask-composite: intersect;
    }
  }
}

@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
  .bar {
    background: var(--bar-fill);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}

@media (forced-colors: active) {
  .bar {
    background: Canvas;
    border: 1px solid CanvasText;
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}
```

The bar needs both pseudo-elements free. With the lens on, it must carry none of `backdrop-filter`, `filter`, `opacity` below 1, `mask`, `clip-path` or `mix-blend-mode`. Any of them makes the bar the backdrop the two layers read, and they then see only the bar’s own fill.

## Why it is built this way

- **Two layers.** A blur applied after the lens blurs the bend away, and the bar looks like plain blur again. So one layer bends the page and a second frosts only the middle, masked off the rim.
- **The frost stays in CSS.** Blurring inside the SVG filter and merging it there doubled the median scroll frame time.
- **Device pixels.** Chromium runs the filter in device pixels. The script multiplies the map’s size and the displacement by `devicePixelRatio`, gives the map a `viewBox`, and redraws when the bar or the window resizes. Without that, the whole bar swirls on a high-density screen.
- **A push well below the rim width.** With 11 px of push on a 14 px rim, about 3 px of page was stretched across the whole rim and showed as vertical streaks. At half the rim width the streaks were gone. The squared ease to zero was then picked by eye over a straight ramp. The script caps `push` at half of `rim`, because past that the eased curve mirrors the page at the edge.
- **`transform` replaces what `backdrop-filter` did.** A bar with a backdrop filter is the containing block for menus placed with `position: absolute` or `fixed` inside it. `translateZ(0)` keeps that, and gives the layers a stacking context, without making the bar their backdrop. Open every menu in both the lens and the solid path and compare where it lands.
- **The gate is in script.** `navigator.userAgentData` exists only in Chromium. With the lens forced on in Safari on the iOS 27.0 simulator, nothing bent and nothing frosted: the page behind the bar stayed straight and sharp. Firefox was not tested. The stylesheet never shows the lens to either.
- **Critical CSS.** A tool that inlines above-the-fold CSS can keep some of the `[data-page-lens]` rules and drop others, because the attribute is absent when it renders the page. In the case seen, the tool kept the two layer rules and dropped the rule on the bar itself. Check its output, and check what the bar renders before the full stylesheet loads.
- **iPhone status bar.** Put the glass on an inset bar inside a transparent sticky wrapper. In Safari on the iOS 27.0 simulator the page then stayed visible behind the clock. A full-width pinned layer with a background made that strip opaque on an earlier build of the same site (iOS 26, not tested again).

## What was run

The script and stylesheet above, exactly as written here, were loaded once on a bare test page in Chromium 156 on macOS: the lens path ran and the page bent at the rim. Everything else below comes from the site the technique was built on, with the same code under other names.

That site was run in Chromium 156 on macOS at a device pixel ratio of 2, in an emulated 1320-pixel viewport, on a 72-pixel-high bar with a 16-pixel radius, in light and dark themes. Pill and circle shapes were not tried. Scrolling a long page, the median frame took 8.3 ms with the plain frost and with the lens. The 95th percentile went from 9.2 ms to 16.7 ms with the lens. With the blur inside the SVG filter the median was 16.6 ms. Safari was seen only on the iOS 27.0 simulator: it showed the frost, and with the gate removed for a test the lens bent nothing there. Firefox, Android, Windows and a real iPhone were not opened. Measure again on the target page and report those numbers.
