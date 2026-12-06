/* ============================================================
   恰湘记 · script.js
   零依赖 · 约 220 行原生 JS
============================================================ */
(() => {
    'use strict';

    // ---------- 0. 滚动位置缓存（退避）----------
    let scrollRaf = null;
    const onScroll = (handler) => {
        window.addEventListener('scroll', () => {
            if (scrollRaf) cancelAnimationFrame(scrollRaf);
            scrollRaf = requestAnimationFrame(handler);
        }, { passive: true });
    };

    // ---------- 1. Header 滚动阴影 ----------
    const header = document.querySelector('.site-header');
    if (header) {
        onScroll(() => {
            header.classList.toggle('is-scrolled', window.scrollY > 20);
        });
    }

    // ---------- 2. 平滑锚点滚动（垫片为 nav 高度）----------
    document.querySelectorAll('a[href^="#"]').forEach(link => {
        const targetId = link.getAttribute('href');
        if (!targetId || targetId === '#' || targetId.length < 2) return;
        link.addEventListener('click', (e) => {
            const target = document.querySelector(targetId);
            if (!target) return;
            e.preventDefault();
            const navH = header ? header.offsetHeight : 0;
            const top  = target.getBoundingClientRect().top + window.scrollY - navH - 12;
            window.scrollTo({ top, behavior: 'smooth' });
        });
    });

    // ---------- 3. 滚动显现 ----------
    const revealItems = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window && revealItems.length) {
        const io = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-visible');
                obs.unobserve(entry.target);
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        revealItems.forEach(el => io.observe(el));
    } else {
        revealItems.forEach(el => el.classList.add('is-visible'));
    }

    // ---------- 4. 加购与购物车角标 ----------
    const addBtns    = document.querySelectorAll('.add-btn');
    const cartCount  = document.querySelector('.cart-count');
    const cartInd    = document.querySelector('.cart-indicator');
    const CART_KEY   = 'chaxiangji_cart_count';
    let   cartN      = 0;
    // 预览/无痕/沙箱环境可能禁用 localStorage，读取失败不能中断后续绑定
    try {
        cartN = parseInt(localStorage.getItem(CART_KEY) || '0', 10);
        if (!Number.isFinite(cartN) || cartN < 0) cartN = 0;
    } catch (e) {
        cartN = 0;
    }

    function saveCart() {
        try {
            localStorage.setItem(CART_KEY, String(cartN));
        } catch (e) { /* 存储不可用时只保留内存计数 */ }
    }

    function renderCart() {
        if (cartCount) cartCount.textContent = cartN;
        if (cartInd) cartInd.classList.toggle('is-visible', cartN > 0);
    }
    renderCart();

    addBtns.forEach(btn => {
        if (cartN > 0 && btn.classList.contains('is-added')) {
            btn.textContent = '✓';
        }
        btn.addEventListener('click', () => {
            const added = btn.classList.toggle('is-added');
            btn.textContent = added ? '✓' : '+';
            cartN += added ? 1 : -1;
            cartN = Math.max(0, cartN);
            saveCart();
            renderCart();
            // 触觉反馈
            btn.animate([
                { transform: 'scale(1.15)' },
                { transform: 'scale(1)' }
            ], { duration: 240, easing: 'cubic-bezier(.22,1,.36,1)' });
        });
    });

    // ---------- 5. 首屏食物：仅点击触发，2 秒后回到静态初始状态 ----------
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    document.querySelectorAll('.fh-decor').forEach(food => {
        const playMotion = () => {
            if (reduceMotion.matches || food.classList.contains('is-clicked')) return;
            food.classList.add('is-clicked');
        };
        const resetMotion = (event) => {
            if (event.animationName === 'fh-food-click') food.classList.remove('is-clicked');
        };
        food.addEventListener('click', playMotion);
        food.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            playMotion();
        });
        food.addEventListener('animationend', resetMotion);
        food.addEventListener('animationcancel', resetMotion);
    });

    // ---------- 6. 尾屏食材：冷启动延迟兜底 ----------
    // 少数环境首次解析样式时无法把变量用于动画时序，会统一回退成 0s，
    // 导致 5 个食材同相位飞出。仅在检测到延迟全为 0 时按类名补齐预设负延迟。
    const footerDelayMap = {
        'footer-tofu': '0s',
        'footer-chili-dried': '-1.3s',
        'footer-chili-fresh': '-2.6s',
        'footer-shrimp': '-3.9s',
        'footer-tofu-block': '-5.2s'
    };
    const footerFoods = Array.from(document.querySelectorAll('.footer-decor'));
    if (footerFoods.length === 5) {
        const allDelaysZero = footerFoods.every(
            food => parseFloat(getComputedStyle(food).animationDelay) === 0
        );
        if (allDelaysZero) {
            footerFoods.forEach(food => {
                const matched = Object.keys(footerDelayMap).find(name => food.classList.contains(name));
                if (matched) food.style.animationDelay = footerDelayMap[matched];
            });
        }
    }

    // ---------- 7. 图片加载失败兜底 ----------
    // 说明：不使用「opacity:0 + 等 load 事件」的假淡入，
    // 因为图片命中缓存时 load 事件早于脚本执行，会导致图片永久透明。
    document.querySelectorAll('img').forEach(img => {
        if (img.complete && img.naturalWidth === 0) {
            // 已确认加载失败：隐藏破图图标，保留 alt 文本样式由 CSS 控制
            img.closest('.card-image, .hero-image-wrapper, .story-image, .video-bg')
                ?.classList.add('img-fallback');
        }
        img.addEventListener('error', () => {
            img.closest('.card-image, .hero-image-wrapper, .story-image, .video-bg')
                ?.classList.add('img-fallback');
        }, { once: true });
    });

})();
