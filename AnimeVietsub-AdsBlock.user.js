// ==UserScript==
// @name         AnimeVietsub AdsBlock Pro
// @namespace    https://github.com/quanghuy2203/Animevietsub-block-ads
// @version      3.0.4
// @description  Block banners, popups and overlays
// @match        *://*/*
// @run-at       document-start
// @grant        unsafeWindow
// @updateURL    https://raw.githubusercontent.com/quanghuy2203/Animevietsub-block-ads/main/AnimeVietsub-AdsBlock.user.js
// @downloadURL  https://raw.githubusercontent.com/quanghuy2203/Animevietsub-block-ads/main/AnimeVietsub-AdsBlock.user.js
// ==/UserScript==

(function () {
    'use strict';

    // Tu dong nhan dien ten mien
    if (!/^(www\.)?animevietsub\.[a-z.]+$/i.test(location.hostname)) return;

    // Khong anh huong Auto Verify
    if (location.pathname.includes('xac-minh.php')) return;

    const ads = /uk88|bom88|3bet|yo88|debet|gemwin|rikvip|win79|zbet|hdbet|vin88|1xbet|kubet|fun88|bet88|popads|adsterra|doubleclick|googlesyndication/i;

    const selectors = [
        '.ads',
        '.adsbox',
        '.adsbygoogle',
        '.ad-banner',
        '.ads-banner',
        '.floating-ad',
        '.sticky-ad',
        '.popup-ad',
        '.banner-ads',
        '.ads-container',
        '#ads',
        '#popup-ads',
        '#banner-ads',
        '#overlay-ads',
        '[data-ad-slot]',
        '[id^="ads_"]',
        '[class^="ads-"]',
        '[class*=" ads-"]',
        '.ads-overlay',
        '#ads-overlay'
    ];

    function hide(el) {
        if (!el) return;

        if (el.style.getPropertyValue('display') === 'none' &&
            el.style.getPropertyPriority('display') === 'important') return;

        el.style.setProperty('display', 'none', 'important');
        el.style.setProperty('visibility', 'hidden', 'important');
        el.style.setProperty('pointer-events', 'none', 'important');
    }

    // Chan popup mo tab moi, ke ca popup duoc goi tu ma trang
    const pageWindow = typeof unsafeWindow !== 'undefined'
        ? unsafeWindow
        : window;

    const blockedOpen = () => null;
    try {
        pageWindow.open = blockedOpen;
        window.open = blockedOpen;
    } catch (_) {
        // Mot so trinh duyet khong cho phep ghi de window.open
    }

    // Chan link mo sang website quang cao khi click o bat ky vi tri nao
    function isExternalAdUrl(value) {
        if (!value) return false;

        try {
            const url = new URL(value, location.href);
            return ads.test(value) ||
                (url.origin !== location.origin &&
                    /^(https?:)?\/\//i.test(value));
        } catch (_) {
            return ads.test(String(value));
        }
    }

    function blockAdNavigation(event) {
        const target = event.target?.closest?.('a[href]');
        const href = target?.href || '';

        if (href && isExternalAdUrl(href)) {
            event.preventDefault();
            event.stopImmediatePropagation();
        }
    }

    window.addEventListener('click', blockAdNavigation, true);
    document.addEventListener('click', blockAdNavigation, true);

    // CSS chan quang cao
    function addStyle() {
        if (document.getElementById('avs-adblock-css')) return;

        const style = document.createElement('style');

        style.id = 'avs-adblock-css';

        style.textContent = `
            ${selectors.join(',')} {
                display: none !important;
                visibility: hidden !important;
                pointer-events: none !important;
            }
        `;

        (document.head || document.documentElement)
            .appendChild(style);
    }

    function clean() {

        addStyle();

        // Quang cao thong thuong
        document.querySelectorAll(
            selectors.join(',')
        ).forEach(hide);

        // Quang cao theo thuong hieu
        document.querySelectorAll(
            'a[href], img, iframe[src]'
        ).forEach(el => {

            const info = [
                el.getAttribute('href'),
                el.getAttribute('src'),
                el.getAttribute('data-src'),
                el.getAttribute('alt'),
                el.getAttribute('title'),
                el.getAttribute('srcset')
            ].join(' ');

            if (ads.test(info)) {
                hide(el.closest('a') || el);
            }
        });

        // Banner ngang
        document.querySelectorAll('img').forEach(img => {

            const w = img.naturalWidth;
            const h = img.naturalHeight;

            if (!w || !h) return;

            if (w >= 300 && w / h >= 4) {
                hide(img.closest('a') || img);
            }
        });

        // Popup va quang cao noi
        document.querySelectorAll(
            'div, aside, section'
        ).forEach(el => {

            const s = getComputedStyle(el);

            if (s.position !== 'fixed') return;
            if (s.display === 'none') return;

            // Bao ve trinh phat va bieu mau
            if (el.querySelector(
                'video, input, textarea, select'
            )) return;

            const r = el.getBoundingClientRect();
            const z = parseInt(s.zIndex) || 0;

            const images = [...el.querySelectorAll('img')];

            const banner = images.some(img =>
                img.naturalHeight > 0 &&
                img.naturalWidth / img.naturalHeight >= 3
            );

            const hasClose = [...el.querySelectorAll(
                'button, span, a, div'
            )].some(e =>
                /^[×✕✖x]$/i.test(e.textContent.trim())
            );

            const fullscreen =
                r.width >= innerWidth * 0.9 &&
                r.height >= innerHeight * 0.9;

            // Quang cao banner noi
            if (banner) {
                hide(el);
                return;
            }

            // Popup anh vuong, anh dong
            if (z >= 100 && images.length && hasClose) {
                hide(el);
                return;
            }

            // Lop phu den khong co noi dung
            if (
                z >= 100 &&
                fullscreen &&
                !el.children.length &&
                s.backgroundColor !== 'rgba(0, 0, 0, 0)'
            ) {
                hide(el);
            }
        });

        // Lop phu quang cao da biet
        document.querySelectorAll(
            '.popup-overlay, .ads-overlay, #ads-overlay'
        ).forEach(hide);
    }

    // Chan click vao lien ket quang cao
    document.addEventListener('click', e => {

        const a = e.target.closest?.('a[href]');

        if (a && ads.test(a.href)) {
            e.preventDefault();
            e.stopImmediatePropagation();
        }

    }, true);

    function start() {

        clean();

        let timer;

        // Theo doi quang cao chen dong
        const observer = new MutationObserver(() => {
            clearTimeout(timer);
            timer = setTimeout(clean, 150);
        });

        observer.observe(document.documentElement, {
            childList: true,
            subtree: true
        });

        // Kiem tra khi anh tai xong
        document.addEventListener('load', e => {
            if (e.target.tagName === 'IMG') {
                clearTimeout(timer);
                timer = setTimeout(clean, 150);
            }
        }, true);

        // Quet lai dinh ky
        setInterval(clean, 2000);

        console.log('[AVS] AdsBlock Pro 3.0.4 active');
    }

    if (document.readyState === 'loading') {
        document.addEventListener(
            'DOMContentLoaded', start
        );
    } else {
        start();
    }

})();
