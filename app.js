document.addEventListener('DOMContentLoaded', function () {
    'use strict';

    /* ---------------------------------------------------------
       1. Respaldo visual RM si falla el retrato
    --------------------------------------------------------- */
    var portraitImages = document.querySelectorAll('.portrait-frame img');
    portraitImages.forEach(function (img) {
        function markMissing() {
            var frame = img.closest('.portrait-frame');
            if (frame) frame.classList.add('is-missing');
        }
        img.addEventListener('error', markMissing);
        if (img.complete && img.naturalWidth === 0) markMissing();
    });

    /* ---------------------------------------------------------
       2. Dial concéntrico SVG en .portrait-ring (36 desktop / 24 móvil)
    --------------------------------------------------------- */
    (function renderPortraitDial() {
        var svg = document.getElementById('portrait-dial');
        if (!svg) return;
        var ns = 'http://www.w3.org/2000/svg';
        var cx = 150, cy = 150, rOuter = 144;

        function buildTicks(parentId, count, majorEvery) {
            var g = document.getElementById(parentId);
            if (!g) return;
            for (var i = 0; i < count; i++) {
                var deg = (i * 360) / count;
                var rad = ((deg - 90) * Math.PI) / 180;
                var isCardinal = deg % 90 === 0;
                var isMajor = i % majorEvery === 0;
                var len = isCardinal ? 11 : (isMajor ? 7 : 4.5);
                var r1 = rOuter - len;
                var x1 = cx + Math.cos(rad) * r1;
                var y1 = cy + Math.sin(rad) * r1;
                var x2 = cx + Math.cos(rad) * rOuter;
                var y2 = cy + Math.sin(rad) * rOuter;
                var line = document.createElementNS(ns, 'line');
                line.setAttribute('x1', x1.toFixed(2));
                line.setAttribute('y1', y1.toFixed(2));
                line.setAttribute('x2', x2.toFixed(2));
                line.setAttribute('y2', y2.toFixed(2));
                line.setAttribute('stroke', isCardinal ? '#C85A32' : '#1E1B18');
                line.setAttribute('stroke-opacity', isCardinal ? '0.82' : (isMajor ? '0.38' : '0.2'));
                line.setAttribute('stroke-width', isCardinal ? '1.8' : (isMajor ? '1.1' : '0.85'));
                line.setAttribute('stroke-linecap', 'round');
                g.appendChild(line);
            }
        }

        buildTicks('dial-ticks-desktop', 36, 3);
        buildTicks('dial-ticks-mobile', 24, 6);

        var innerG = document.getElementById('dial-ticks-inner');
        if (innerG) {
            var rIn = 123;
            for (var k = 0; k < 24; k++) {
                var degIn = k * 15;
                var radIn = ((degIn - 90) * Math.PI) / 180;
                var lenIn = degIn % 90 === 0 ? 6 : 3;
                var lineIn = document.createElementNS(ns, 'line');
                lineIn.setAttribute('x1', (cx + Math.cos(radIn) * (rIn - lenIn)).toFixed(2));
                lineIn.setAttribute('y1', (cy + Math.sin(radIn) * (rIn - lenIn)).toFixed(2));
                lineIn.setAttribute('x2', (cx + Math.cos(radIn) * rIn).toFixed(2));
                lineIn.setAttribute('y2', (cy + Math.sin(radIn) * rIn).toFixed(2));
                lineIn.setAttribute('stroke', '#C85A32');
                lineIn.setAttribute('stroke-opacity', degIn % 90 === 0 ? '0.55' : '0.26');
                lineIn.setAttribute('stroke-width', degIn % 90 === 0 ? '1.1' : '0.75');
                lineIn.setAttribute('stroke-linecap', 'round');
                innerG.appendChild(lineIn);
            }
        }
    })();

    /* ---------------------------------------------------------
       3. Generador QR SVG real (byte-mode nivel M, pad=4) -> LinkedIn
    --------------------------------------------------------- */
    (function renderLinkedInQR() {
        var svg = document.getElementById('linkedin-qr');
        if (!svg) return;
        var QR_EXP = [], QR_LOG = [];
        (function () {
            var x = 1;
            for (var i = 0; i < 255; i++) {
                QR_EXP[i] = x; QR_LOG[x] = i;
                x <<= 1; if (x & 256) x ^= 0x11d;
            }
            for (var j = 255; j < 512; j++) QR_EXP[j] = QR_EXP[j - 255];
        })();
        function gfMul(a, b) { return a && b ? QR_EXP[QR_LOG[a] + QR_LOG[b]] : 0; }
        function rsRem(data, n) {
            var gen = [1];
            for (var i = 0; i < n; i++) {
                var next = new Array(gen.length + 1).fill(0);
                for (var j = 0; j < gen.length; j++) {
                    next[j] ^= gen[j];
                    next[j + 1] ^= gfMul(gen[j], QR_EXP[i]);
                }
                gen = next;
            }
            var res = new Array(n).fill(0);
            for (var k = 0; k < data.length; k++) {
                var f = data[k] ^ res[0];
                res.shift(); res.push(0);
                for (var m = 0; m < n; m++) res[m] ^= gfMul(gen[m + 1], f);
            }
            return res;
        }
        function utf8(s) {
            var out = [];
            for (var i = 0; i < s.length; i++) out.push(s.charCodeAt(i) & 0xff);
            return out;
        }
        var QR_M = [[0, 0, 0], [16, 10, 1], [28, 16, 1], [44, 26, 1], [32, 18, 2], [43, 24, 2], [27, 16, 4]];
        function qrMask(m, x, y) {
            switch (m) {
                case 0: return (x + y) % 2 === 0;
                case 1: return y % 2 === 0;
                case 2: return x % 3 === 0;
                case 3: return (x + y) % 3 === 0;
                case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
                case 5: return ((x * y) % 2) + ((x * y) % 3) === 0;
                case 6: return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
                default: return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
            }
        }
        function qrPenalty(g) {
            var n = g.length, p = 0, dark = 0;
            for (var a = 0; a < n; a++) {
                for (var h = 0; h < 2; h++) {
                    var horiz = h === 0, run = 1;
                    for (var b = 1; b <= n; b++) {
                        var same = b < n && (horiz ? g[a][b] === g[a][b - 1] : g[b][a] === g[b - 1][a]);
                        if (same) run++;
                        else { if (run >= 5) p += run - 2; run = 1; }
                    }
                    for (var b2 = 0; b2 + 10 < n; b2++) {
                        var s = '';
                        for (var k = 0; k < 11; k++) s += (horiz ? g[a][b2 + k] : g[b2 + k][a]) ? '1' : '0';
                        if (s === '10111010000' || s === '00001011101') p += 40;
                    }
                }
            }
            for (var y = 0; y < n; y++) {
                for (var x = 0; x < n; x++) {
                    if (g[y][x]) dark++;
                    if (x < n - 1 && y < n - 1 && g[y][x] === g[y][x + 1] && g[y][x] === g[y + 1][x] && g[y][x] === g[y + 1][x + 1]) p += 3;
                }
            }
            return p + Math.floor(Math.abs((dark * 20) / (n * n) - 10)) * 10;
        }
        function qrMatrix(text) {
            var bytes = utf8(text), ver = 1;
            while (ver <= 6 && 12 + bytes.length * 8 > QR_M[ver][0] * QR_M[ver][2] * 8) ver++;
            if (ver > 6) return null;
            var per = QR_M[ver][0], ecn = QR_M[ver][1], blocks = QR_M[ver][2], cap = per * blocks;
            var bits = [];
            function put(v, len) { for (var i = len - 1; i >= 0; i--) bits.push((v >>> i) & 1); }
            put(4, 4); put(bytes.length, 8);
            for (var bi = 0; bi < bytes.length; bi++) put(bytes[bi], 8);
            put(0, Math.min(4, cap * 8 - bits.length));
            while (bits.length % 8) bits.push(0);
            var data = [];
            for (var i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
            for (var padByte = 0xec; data.length < cap; padByte ^= 0xec ^ 0x11) data.push(padByte);
            var dataBlocks = [], ecBlocks = [];
            for (var b = 0; b < blocks; b++) {
                var chunk = data.slice(b * per, (b + 1) * per);
                dataBlocks.push(chunk);
                ecBlocks.push(rsRem(chunk, ecn));
            }
            var stream = [];
            for (var i2 = 0; i2 < per; i2++) for (var bk = 0; bk < dataBlocks.length; bk++) stream.push(dataBlocks[bk][i2]);
            for (var i3 = 0; i3 < ecn; i3++) for (var bk2 = 0; bk2 < ecBlocks.length; bk2++) stream.push(ecBlocks[bk2][i3]);
            var size = 17 + ver * 4, mods = [], fn = [];
            for (var y = 0; y < size; y++) { mods.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
            function set(x, y, v) { if (x >= 0 && y >= 0 && x < size && y < size) { mods[y][x] = v; fn[y][x] = true; } }
            var finders = [[3, 3], [size - 4, 3], [3, size - 4]];
            for (var fi = 0; fi < finders.length; fi++) {
                var fx = finders[fi][0], fy = finders[fi][1];
                for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
                    var d = Math.max(Math.abs(dx), Math.abs(dy));
                    set(fx + dx, fy + dy, d !== 2 && d !== 4);
                }
            }
            for (var t = 8; t < size - 8; t++) { set(6, t, t % 2 === 0); set(t, 6, t % 2 === 0); }
            if (ver > 1) {
                var c = size - 7;
                for (var dy2 = -2; dy2 <= 2; dy2++) for (var dx2 = -2; dx2 <= 2; dx2++) set(c + dx2, c + dy2, Math.max(Math.abs(dx2), Math.abs(dy2)) !== 1);
            }
            function drawFormat(mask) {
                var rem = mask;
                for (var i4 = 0; i4 < 10; i4++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
                var f = ((mask << 10) | rem) ^ 0x5412;
                var bit = function (idx) { return ((f >>> idx) & 1) === 1; };
                for (var k = 0; k <= 5; k++) set(8, k, bit(k));
                set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
                for (var k2 = 9; k2 < 15; k2++) set(14 - k2, 8, bit(k2));
                for (var k3 = 0; k3 < 8; k3++) set(size - 1 - k3, 8, bit(k3));
                for (var k4 = 8; k4 < 15; k4++) set(8, size - 15 + k4, bit(k4));
                set(8, size - 8, true);
            }
            drawFormat(0);
            var idx = 0;
            for (var right = size - 1; right >= 1; right -= 2) {
                if (right === 6) right = 5;
                for (var vert = 0; vert < size; vert++) {
                    for (var j = 0; j < 2; j++) {
                        var x = right - j;
                        var y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
                        if (!fn[y][x] && idx < stream.length * 8) {
                            mods[y][x] = ((stream[idx >>> 3] >>> (7 - (idx & 7))) & 1) === 1;
                            idx++;
                        }
                    }
                }
            }
            var best = mods, bestScore = Infinity;
            for (var m = 0; m < 8; m++) {
                drawFormat(m);
                var g = mods.map(function (row, ry) {
                    return row.map(function (val, rx) { return fn[ry][rx] ? val : val !== qrMask(m, rx, ry); });
                });
                var sc = qrPenalty(g);
                if (sc < bestScore) { bestScore = sc; best = g; }
            }
            return best;
        }
        var grid = qrMatrix('https://linkedin.com/in/ronald-fabian-moreno-guzman');
        if (!grid) return;
        var n = grid.length, pad = 4, vb = n + pad * 2;
        svg.setAttribute('viewBox', '0 0 ' + vb + ' ' + vb);
        var d = '';
        for (var y = 0; y < n; y++) {
            for (var x = 0; x < n; x++) {
                if (grid[y][x]) d += 'M' + (x + pad) + ' ' + (y + pad) + 'h1v1h-1z';
            }
        }
        var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', d);
        path.setAttribute('fill', '#172223');
        svg.appendChild(path);
    })();

    /* ---------------------------------------------------------
       4. Índice desplegable con manejo de foco y aria-modal
    --------------------------------------------------------- */
    var openIdxBtn = document.getElementById('open-index-btn');
    var closeIdxBtn = document.getElementById('close-index-btn');
    var idxOverlay = document.getElementById('index-overlay');
    var idxLinks = document.querySelectorAll('.index-link');

    function setIndexOpen(open, restoreFocus) {
        if (!idxOverlay || !openIdxBtn) return;
        idxOverlay.classList.toggle('is-open', open);
        idxOverlay.setAttribute('aria-hidden', open ? 'false' : 'true');
        openIdxBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open) {
            if (closeIdxBtn) closeIdxBtn.focus();
        } else if (restoreFocus) {
            openIdxBtn.focus();
        }
    }

    if (openIdxBtn && closeIdxBtn && idxOverlay) {
        openIdxBtn.addEventListener('click', function () { setIndexOpen(true, false); });
        closeIdxBtn.addEventListener('click', function () { setIndexOpen(false, true); });
        idxLinks.forEach(function (link) {
            link.addEventListener('click', function () { setIndexOpen(false, false); });
        });
        window.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && idxOverlay.classList.contains('is-open')) {
                setIndexOpen(false, true);
            }
        });
    }

    /* ---------------------------------------------------------
       5. Barra superior adaptativa (offsetTop cacheado + rAF)
    --------------------------------------------------------- */
    var topbar = document.getElementById('topbar');
    var topbarSec = document.getElementById('topbar-sec');
    var progressEl = document.getElementById('topbar-progress');
    var progressMarker = document.getElementById('topbar-progress-marker');
    var vernierTape = document.getElementById('vernier-tape');
    var sheets = Array.prototype.slice.call(document.querySelectorAll('[data-sec]'));
    var sheetMetrics = [];
    var maxScrollCache = 1;
    var rafPending = false;

    function measureSheets() {
        maxScrollCache = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        sheetMetrics = sheets.map(function (el) {
            return {
                top: el.offsetTop,
                sec: el.getAttribute('data-sec') || 'portada',
                tone: el.getAttribute('data-tone') || 'paper'
            };
        });
    }

    function renderTopbar() {
        rafPending = false;
        var scrollTop = window.scrollY || document.documentElement.scrollTop;
        var ratio = Math.min(1, Math.max(0, scrollTop / maxScrollCache));
        if (progressEl) {
            progressEl.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
        }
        if (progressMarker) {
            progressMarker.style.left = (ratio * 100).toFixed(2) + '%';
        }
        if (vernierTape) {
            vernierTape.style.transform = 'translateX(' + (-(ratio * 320)).toFixed(2) + 'px)';
        }

        var probe = scrollTop + 92;
        var active = sheetMetrics[0];
        for (var i = 0; i < sheetMetrics.length; i++) {
            if (sheetMetrics[i].top <= probe) active = sheetMetrics[i];
        }
        if (active && topbarSec && topbar) {
            topbarSec.textContent = active.sec;
            topbar.classList.toggle('is-night', active.tone === 'night');
        }
    }

    function scheduleTopbar() {
        if (!rafPending) {
            rafPending = true;
            window.requestAnimationFrame(renderTopbar);
        }
    }

    measureSheets();
    renderTopbar();
    window.addEventListener('scroll', scheduleTopbar, { passive: true });
    window.addEventListener('resize', function () {
        measureSheets();
        scheduleTopbar();
    });
    window.addEventListener('load', function () {
        measureSheets();
        scheduleTopbar();
    });

    /* ---------------------------------------------------------
       6. Fichas interactivas de Ecosistema & Herramientas
    --------------------------------------------------------- */
    var tiles = document.querySelectorAll('.tool-tile');
    var toolNote = document.getElementById('tool-note');
    var noteSwapTimer = null;
    var hasFineHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    tiles.forEach(function (tile) {
        function activate() {
            tiles.forEach(function (t) {
                t.classList.remove('is-active');
                t.setAttribute('aria-pressed', 'false');
            });
            tile.classList.add('is-active');
            tile.setAttribute('aria-pressed', 'true');
            if (!toolNote) return;
            var nextNote = tile.getAttribute('data-note') || '';
            if (toolNote.textContent.trim() === nextNote.trim()) return;
            if (noteSwapTimer) window.clearTimeout(noteSwapTimer);
            toolNote.classList.add('is-swapping');
            noteSwapTimer = window.setTimeout(function () {
                toolNote.textContent = nextNote;
                toolNote.classList.remove('is-swapping');
            }, 90);
        }
        if (hasFineHover) {
            tile.addEventListener('mouseenter', activate);
        }
        tile.addEventListener('focus', activate);
        tile.addEventListener('click', activate);
    });

    /* ---------------------------------------------------------
       7. Copiar correo (con fallback) + feedback aria-live
    --------------------------------------------------------- */
    var copyBtn = document.getElementById('copy-email-btn');
    var copyLabel = document.getElementById('copy-email-label');
    var copyFeedback = document.getElementById('copy-email-feedback');
    var copyResetTimer = null;

    function announceCopy(success, email) {
        if (copyResetTimer) window.clearTimeout(copyResetTimer);
        if (success) {
            copyLabel.textContent = '¡Copiado! ' + email;
            if (copyFeedback) copyFeedback.textContent = 'Correo copiado al portapapeles.';
        } else {
            copyLabel.textContent = email;
            if (copyFeedback) copyFeedback.textContent = 'Selecciona y copia manualmente: ' + email;
        }
        copyResetTimer = window.setTimeout(function () {
            copyLabel.textContent = 'Copiar correo: ' + email;
            if (copyFeedback) copyFeedback.textContent = '';
        }, 2600);
    }

    function fallbackCopy(text) {
        try {
            var ta = document.createElement('textarea');
            ta.value = text;
            ta.setAttribute('readonly', '');
            ta.className = 'sr-only';
            document.body.appendChild(ta);
            ta.select();
            var ok = document.execCommand('copy');
            document.body.removeChild(ta);
            return ok;
        } catch (err) {
            return false;
        }
    }

    if (copyBtn && copyLabel) {
        copyBtn.addEventListener('click', function () {
            var email = 'ronaldf18@hotmail.com';
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(email).then(function () {
                    announceCopy(true, email);
                }).catch(function () {
                    announceCopy(fallbackCopy(email), email);
                });
            } else {
                announceCopy(fallbackCopy(email), email);
            }
        });
    }

    /* ---------------------------------------------------------
       8. Guardar PDF: abrir <details> en beforeprint y restaurar
    --------------------------------------------------------- */
    var printButtons = document.querySelectorAll('.js-print-pdf');
    printButtons.forEach(function (btn) {
        btn.addEventListener('click', function () { window.print(); });
    });

    var detailEls = Array.prototype.slice.call(document.querySelectorAll('details.project-details'));
    var prevDetailStates = null;

    window.addEventListener('beforeprint', function () {
        prevDetailStates = detailEls.map(function (d) { return d.open; });
        detailEls.forEach(function (d) { d.open = true; });
    });

    window.addEventListener('afterprint', function () {
        if (!prevDetailStates) return;
        detailEls.forEach(function (d, i) {
            d.open = Boolean(prevDetailStates[i]);
        });
        prevDetailStates = null;
        measureSheets();
        scheduleTopbar();
    });

    detailEls.forEach(function (d) {
        d.addEventListener('toggle', function () {
            measureSheets();
            scheduleTopbar();
        });
    });

    /* ---------------------------------------------------------
       9. Volver arriba & Preferencia reduced motion
    --------------------------------------------------------- */
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var topBtn = document.getElementById('back-top-btn');
    if (topBtn) {
        topBtn.addEventListener('click', function () {
            window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
        });
    }

    /* ---------------------------------------------------------
       10. Animaciones GSAP suaves (respetando reduced motion)
    --------------------------------------------------------- */
    if (!reduceMotion && window.gsap && window.ScrollTrigger) {
        window.gsap.registerPlugin(window.ScrollTrigger);

        window.gsap.from('.gsap-hero', {
            y: 16,
            opacity: 0,
            duration: 0.45,
            ease: 'power3.out',
            stagger: 0.08,
            clearProps: 'transform,opacity'
        });

        window.gsap.utils.toArray('.gsap-reveal').forEach(function (el) {
            window.gsap.from(el, {
                y: 18,
                opacity: 0,
                duration: 0.42,
                ease: 'power3.out',
                clearProps: 'transform,opacity',
                scrollTrigger: {
                    trigger: el,
                    start: 'top 88%',
                    once: true
                }
            });
        });

        window.gsap.utils.toArray('main .pen-stroke').forEach(function (path) {
            if (typeof path.getTotalLength !== 'function') return;
            var len = path.getTotalLength();
            if (!len) return;
            window.gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
            window.gsap.to(path, {
                strokeDashoffset: 0,
                duration: 0.52,
                ease: 'power2.out',
                scrollTrigger: {
                    trigger: path.closest('section') || path,
                    start: 'top 88%',
                    once: true
                }
            });
        });

        /* Nivel 3 — Módulo 1: Doble aro coaxial con rotación opuesta */
        if (document.getElementById('portrait-dial')) {
            window.gsap.to('#portrait-dial', {
                rotation: 35,
                ease: 'none',
                scrollTrigger: {
                    trigger: '#perfil',
                    start: 'top bottom',
                    end: 'bottom top',
                    scrub: 0.25
                }
            });
        }
        if (document.getElementById('portrait-dial-inner')) {
            window.gsap.to('#portrait-dial-inner', {
                rotation: -15,
                ease: 'none',
                scrollTrigger: {
                    trigger: '#perfil',
                    start: 'top bottom',
                    end: 'bottom top',
                    scrub: 0.25
                }
            });
        }

        /* Nivel 3 — Módulo 2: Trazado vivo de ruta + waypoints iluminados */
        if (document.querySelector('.timeline-rail-fill')) {
            window.gsap.fromTo('.timeline-rail-fill',
                { scaleY: 0 },
                {
                    scaleY: 1,
                    ease: 'none',
                    scrollTrigger: {
                        trigger: '#experiencia',
                        start: 'top 65%',
                        end: 'bottom 70%',
                        scrub: 0.25
                    }
                }
            );
        }
        window.gsap.utils.toArray('.waypoint-item').forEach(function (item) {
            window.ScrollTrigger.create({
                trigger: item,
                start: 'top 72%',
                once: true,
                onEnter: function () { item.classList.add('is-reached'); }
            });
        });

        /* Nivel 3 — Módulo 4: Micro-paralaje de flujo laminar en Portada */
        if (document.querySelector('.laminar-flow') && window.matchMedia && window.matchMedia('(min-width: 900px)').matches) {
            window.gsap.to('.laminar-flow', {
                y: -24,
                ease: 'none',
                scrollTrigger: {
                    trigger: '#inicio',
                    start: 'top top',
                    end: 'bottom top',
                    scrub: 0.3
                }
            });
        }
    } else {
        /* Fallback estático para reduced-motion o sin GSAP */
        document.querySelectorAll('.waypoint-item').forEach(function (item) {
            item.classList.add('is-reached');
        });
    }
});
