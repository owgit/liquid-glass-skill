// Bends the page behind the rim of a bar that floats over page content, using an SVG
// displacement filter in backdrop-filter. Only Chromium runs an SVG filter there, and the
// lens has only been run on desktop screens, so every other browser returns false and
// keeps the stylesheet's frosted glass. Pair it with the CSS in references/page-glass.md.
// shortcut: one lens per page (fixed filter id), give each bar its own id to add more.
export function pageLens(bar, options) {
    options = options || {};
    var agent = navigator.userAgentData; // a Chromium-only API, used as the engine check
    if (!bar || !agent || agent.mobile || !window.ResizeObserver) return false;

    var rim = options.rim || 16;                        // px of edge that bends
    var push = Math.min(options.push || 8, rim / 2);    // px the edge is pulled inward; above rim / 2 the image flips
    var steps = 8;                                      // gradient stops per rim
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.style.position = 'absolute';
    svg.innerHTML = '<filter id="page-lens" color-interpolation-filters="sRGB"><feImage x="0" y="0" result="map"/>'
        + '<feDisplacementMap in="SourceGraphic" in2="map" xChannelSelector="R" yChannelSelector="G"/></filter>';
    document.body.appendChild(svg);
    var image = svg.querySelector('feImage');
    var bend = svg.querySelector('feDisplacementMap');

    // One channel of the map along one axis: 128 is "no push", above it pulls from the far
    // side and below it from the near side. Full push at each edge, eased (squared) to none
    // a rim's width in, so the bend has no seam and the middle stays flat.
    function ramp(id, vertical, length, red) {
        var stops = '';
        function stop(offset, value) {
            value = Math.round(value);
            stops += '<stop offset="' + offset + '" stop-color="rgb(' + (red ? value + ',0' : '0,' + value) + ',0)"/>';
        }
        var i, ease;
        for (i = 0; i <= steps; i++) {
            ease = (1 - i / steps) * (1 - i / steps);
            stop(i / steps * rim / length, 128 + 127 * ease);
        }
        for (i = steps; i >= 0; i--) {
            ease = (1 - i / steps) * (1 - i / steps);
            stop(1 - i / steps * rim / length, 128 - 128 * ease);
        }
        return '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + (vertical ? 0 : 1) + '" y2="' + (vertical ? 1 : 0) + '">'
            + stops + '</linearGradient>';
    }

    // The map is redrawn at the bar's size: red pushes pixels sideways, green up and down.
    function draw() {
        var width = bar.clientWidth;
        var height = bar.clientHeight;
        if (!width || !height) return;
        var ratio = window.devicePixelRatio || 1; // the filter runs in device pixels
        var full = '<rect width="100%" height="100%" fill="url(#';
        var map = '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height
            + '" viewBox="0 0 ' + width + ' ' + height + '">'
            + ramp('x', false, width, true) + ramp('y', true, height, false)
            + full + 'x)"/>' + full + 'y)" style="mix-blend-mode:screen"/></svg>';
        image.setAttribute('href', 'data:image/svg+xml,' + encodeURIComponent(map));
        image.setAttribute('width', width * ratio);
        image.setAttribute('height', height * ratio);
        bend.setAttribute('scale', 2 * push * ratio);
        bar.setAttribute('data-page-lens', '');
    }

    new ResizeObserver(draw).observe(bar);
    window.addEventListener('resize', draw); // browser zoom changes the pixel ratio, not always the bar
    return true;
}
