(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;

    /* ======================================================================
       0. Aesthetic Editorial Intro Curtain
       ====================================================================== */
    const introCurtain = document.getElementById('introCurtain');
    const introBarFill = document.getElementById('introBarFill');
    const introPercent = document.getElementById('introPercent');
    const introRingProgress = document.getElementById('introRingProgress');

    if (introCurtain) {
        if (prefersReducedMotion) {
            introCurtain.classList.add('done');
            document.body.classList.add('intro-ready');
        } else {
            const circumference = 2 * Math.PI * 64;
            const duration = 1250;
            const start = performance.now();

            function tickIntro(now) {
                const raw = Math.min(1, (now - start) / duration);
                const eased = 1 - Math.pow(1 - raw, 3);
                const pct = Math.round(eased * 100);

                if (introBarFill) introBarFill.style.width = `${pct}%`;
                if (introPercent) introPercent.textContent = `${String(pct).padStart(2, '0')}%`;
                if (introRingProgress) {
                    introRingProgress.style.strokeDashoffset = String(circumference * (1 - eased));
                }

                if (raw < 1) {
                    requestAnimationFrame(tickIntro);
                } else {
                    window.setTimeout(() => {
                        introCurtain.classList.add('done');
                        document.body.classList.add('intro-ready');
                    }, 160);
                }
            }

            requestAnimationFrame(tickIntro);
        }
    } else {
        document.body.classList.add('intro-ready');
    }

    /* ======================================================================
       1. Theme Persistence & Aesthetic Radial Switch Transition
       ====================================================================== */
    const root = document.documentElement;
    const themeToggle = document.getElementById('themeToggle');
    const savedTheme = localStorage.getItem('portfolio-theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
        root.setAttribute('data-theme', savedTheme);
    }

    function syncThemeToggleState(theme) {
        themeToggle?.setAttribute('aria-checked', String(theme === 'light'));
    }
    syncThemeToggleState(root.getAttribute('data-theme') || 'dark');

    function spawnThemeAura(x, y) {
        const wave = document.createElement('span');
        wave.className = 'theme-aura-wave';
        wave.style.setProperty('--tx', `${x}px`);
        wave.style.setProperty('--ty', `${y}px`);
        document.body.appendChild(wave);
        wave.addEventListener('animationend', () => wave.remove(), { once: true });
    }

    function applyTheme(nextTheme) {
        root.setAttribute('data-theme', nextTheme);
        localStorage.setItem('portfolio-theme', nextTheme);
        syncThemeToggleState(nextTheme);
    }

        function switchTheme(nextTheme, e, afterSwap) {
        const toggleRect = themeToggle.getBoundingClientRect();
        const sparkX = e.clientX || toggleRect.left + toggleRect.width / 2;
        const sparkY = e.clientY || toggleRect.top + toggleRect.height / 2;

        const portraitTarget = document.querySelector('#portraitStage .portrait-frame') || document.getElementById('portraitStage');
        const originRect = portraitTarget ? portraitTarget.getBoundingClientRect() : toggleRect;
        const x = originRect.left + originRect.width / 2;
        const y = originRect.top + originRect.height / 2;

        const swap = () => {
            applyTheme(nextTheme);
            if (afterSwap) afterSwap();
        };

        if (prefersReducedMotion) {
            swap();
            return;
        }

        spawnSparks(sparkX, sparkY);

        if (typeof document.startViewTransition === 'function') {
            const startRadius =
                originRect.bottom < 0
                    ? Math.max(0, -originRect.bottom)
                    : originRect.top > window.innerHeight
                      ? Math.max(0, originRect.top - window.innerHeight)
                      : 0;
            const endRadius = Math.hypot(
                Math.max(x, window.innerWidth - x),
                Math.max(y, window.innerHeight - y)
            );

            root.classList.add('vt-switching');
            const transition = document.startViewTransition(() => {
                swap();
            });

            transition.ready
                .then(() => {
                    document.documentElement.animate(
                        {
                            clipPath: [
                                `circle(${startRadius}px at ${x}px ${y}px)`,
                                `circle(${endRadius}px at ${x}px ${y}px)`
                            ]
                        },
                        {
                            duration: 1750,
                            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                            pseudoElement: '::view-transition-new(root)'
                        }
                    );
                })
                .catch(() => {});

            transition.finished.finally(() => {
                root.classList.remove('vt-switching');
            });
        } else {
            themeToggle.classList.remove('is-sliding');
            void themeToggle.offsetWidth;
            themeToggle.classList.add('is-sliding');
            window.setTimeout(() => themeToggle.classList.remove('is-sliding'), 540);
            swap();
            spawnThemeAura(x, y);
        }
    }

    // Plain click still toggles (a drag suppresses the click that follows it)
    let suppressClick = false;
    themeToggle?.addEventListener('click', (e) => {
        if (suppressClick) {
            suppressClick = false;
            return;
        }
        switchTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light', e);
    });

    // Drag the thumb like a real switch
    if (themeToggle) {
        const thumb = themeToggle.querySelector('.theme-thumb');
        const track = themeToggle.querySelector('.theme-track');
        let pressed = false, dragging = false, startX = 0, pos = 0;

        const metrics = () => ({
            left: track.getBoundingClientRect().left,
            travel: Math.max(1, track.clientWidth - thumb.offsetWidth),
            half: thumb.offsetWidth / 2
        });

        const clearInline = () => {
            thumb.style.removeProperty('transform');
            thumb.style.removeProperty('transition');
            themeToggle.classList.remove('is-dragging');
        };

        themeToggle.addEventListener('pointerdown', (e) => {
            if (e.button !== undefined && e.button !== 0) return;
            pressed = true;
            dragging = false;
            startX = e.clientX;
            themeToggle.setPointerCapture?.(e.pointerId);
        });

        themeToggle.addEventListener('pointermove', (e) => {
            if (!pressed) return;
            if (!dragging && Math.abs(e.clientX - startX) < 4) return;
            dragging = true;
            themeToggle.classList.add('is-dragging');
            const m = metrics();
            pos = Math.min(m.travel, Math.max(0, e.clientX - m.left - m.half));
            thumb.style.transition = 'none';
            thumb.style.transform = `translateX(${pos}px)`;
        });

        themeToggle.addEventListener('pointerup', (e) => {
            if (!pressed) return;
            pressed = false;
            if (!dragging) return; // a plain click: the click handler does the toggle
            dragging = false;
            suppressClick = true;
            setTimeout(() => { suppressClick = false; }, 80);

            const m = metrics();
            const target = pos > m.travel / 2 ? 'light' : 'dark';
            const current = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
            if (target !== current) {
                switchTheme(target, e, clearInline);
            } else {
                clearInline(); // springs back to where it was
            }
        });

        themeToggle.addEventListener('pointercancel', () => {
            pressed = false;
            if (dragging) {
                dragging = false;
                clearInline();
            }
        });
    }


    /* ======================================================================
       2. Scroll Progress, Header State, Back-to-Top, Timeline Spine
       ====================================================================== */
    const siteHeader = document.getElementById('siteHeader');
    const scrollProgressBar = document.getElementById('scrollProgressBar');
    const backToTop = document.getElementById('backToTop');
    const timeline = document.getElementById('educationTimeline');
    const timelineProgress = document.getElementById('timelineProgress');

    let ticking = false;
    function updateScrollEffects() {
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const progress = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;

        if (scrollProgressBar) {
            scrollProgressBar.style.width = `${progress}%`;
        }

        if (siteHeader) {
            siteHeader.classList.toggle('scrolled', scrollTop > 24);
        }

        if (backToTop) {
            backToTop.classList.toggle('visible', scrollTop > 420);
        }

        if (timeline && timelineProgress) {
            const rect = timeline.getBoundingClientRect();
            const viewportFocus = window.innerHeight * 0.72;
            const ratio = Math.min(1, Math.max(0, (viewportFocus - rect.top) / rect.height));
            timelineProgress.style.height = `${ratio * 100}%`;
        }

        ticking = false;
    }

    window.addEventListener(
        'scroll',
        () => {
            if (!ticking) {
                requestAnimationFrame(updateScrollEffects);
                ticking = true;
            }
        },
        { passive: true }
    );
    updateScrollEffects();

    backToTop?.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });

    /* ======================================================================
       3. Active Section Scroll-Spy, Solid Active Pill & Hover Ghost Follower
       ====================================================================== */
    const navLinksWrap = document.getElementById('navLinks');
    const navIndicator = document.getElementById('navIndicator');
    const navGhost = document.getElementById('navGhost');
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('main section[id]');

    let navScrollLock = false;
    let navLockTimer = null;
    let navRectState = null;
    let navAnim = null;

    function positionNavPill(el, targetLink, visible) {
        if (!el || !navLinksWrap || !targetLink) return;
        const wrapRect = navLinksWrap.getBoundingClientRect();
        const linkRect = targetLink.getBoundingClientRect();
        if (linkRect.width === 0) return;
        el.style.transform = `translate3d(${linkRect.left - wrapRect.left}px, -50%, 0)`;
        el.style.width = `${linkRect.width}px`;
        el.style.opacity = visible ? '1' : '0';
    }

    function moveNavIndicator(targetLink, animate = true) {
        if (!navIndicator || !navLinksWrap || !targetLink) return;
        const wrapRect = navLinksWrap.getBoundingClientRect();
        const linkRect = targetLink.getBoundingClientRect();
        if (linkRect.width === 0) return;

        const toX = linkRect.left - wrapRect.left;
        const toW = linkRect.width;

        if (!animate || !navRectState || prefersReducedMotion) {
            navAnim?.cancel();
            navIndicator.style.transform = `translate3d(${toX}px, -50%, 0)`;
            navIndicator.style.width = `${toW}px`;
            navIndicator.style.opacity = '1';
            navRectState = { x: toX, w: toW };
            return;
        }

        const { x: fromX, w: fromW } = navRectState;
        if (Math.abs(toX - fromX) < 1 && Math.abs(toW - fromW) < 1) return;

        navAnim?.cancel();

        const goingRight = toX >= fromX;
        const midX = goingRight
            ? fromX + (toX - fromX) * 0.12
            : fromX + (toX - fromX) * 0.94;
        const midRight = goingRight
            ? fromX + fromW + ((toX + toW) - (fromX + fromW)) * 0.94
            : fromX + fromW + ((toX + toW) - (fromX + fromW)) * 0.12;
        const midW = Math.max(toW, midRight - midX);

        navIndicator.style.transform = `translate3d(${toX}px, -50%, 0)`;
        navIndicator.style.width = `${toW}px`;
        navIndicator.style.opacity = '1';
        navRectState = { x: toX, w: toW };

        navAnim = navIndicator.animate(
            [
                { transform: `translate3d(${fromX}px, -50%, 0)`, width: `${fromW}px`, offset: 0 },
                { transform: `translate3d(${midX}px, -50%, 0)`, width: `${midW}px`, offset: 0.45 },
                { transform: `translate3d(${toX}px, -50%, 0)`, width: `${toW}px`, offset: 1 }
            ],
            {
                duration: 640,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)'
            }
        );
    }

    function syncActiveIndicator(animate = true) {
        const activeLink = document.querySelector('.nav-link.active');
        if (!activeLink) return;
        moveNavIndicator(activeLink, animate);
        if (navGhost && navGhost.style.opacity !== '1') {
            positionNavPill(navGhost, activeLink, false);
        }
    }

    function hideNavGhost() {
        if (!navGhost) return;
        navGhost.style.opacity = '0';
    }

    function releaseNavScrollLock() {
        navScrollLock = false;
        clearTimeout(navLockTimer);
    }

    window.addEventListener('scrollend', releaseNavScrollLock, { passive: true });

    navLinks.forEach((link) => {
        link.addEventListener('mouseenter', () => {
            if (link.classList.contains('active')) {
                hideNavGhost();
            } else {
                positionNavPill(navGhost, link, true);
            }
        });
        link.addEventListener('focus', () => {
            if (!link.classList.contains('active')) {
                positionNavPill(navGhost, link, true);
            }
        });
        link.addEventListener('click', () => {
            navScrollLock = true;
            clearTimeout(navLockTimer);
            navLockTimer = window.setTimeout(releaseNavScrollLock, 900);

            navLinks.forEach((l) => l.classList.toggle('active', l === link));
            moveNavIndicator(link, true);
            hideNavGhost();
        });
    });

    navLinksWrap?.addEventListener('mouseleave', () => {
        hideNavGhost();
        const activeLink = document.querySelector('.nav-link.active');
        if (activeLink) positionNavPill(navGhost, activeLink, false);
    });
    window.addEventListener('resize', () => syncActiveIndicator(false));
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => syncActiveIndicator(false));
    }

    const sectionObserver = new IntersectionObserver(
        (entries) => {
            if (navScrollLock) return;
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const id = entry.target.getAttribute('id');
                navLinks.forEach((link) => {
                    link.classList.toggle('active', link.dataset.section === id);
                });
                syncActiveIndicator();
            });
        },
        { rootMargin: '-40% 0px -50% 0px', threshold: 0 }
    );

    sections.forEach((sec) => sectionObserver.observe(sec));
    requestAnimationFrame(syncActiveIndicator);

    /* ======================================================================
       4. Scroll Reveal & Stat Counter
       ====================================================================== */
    const revealEls = document.querySelectorAll('.reveal-up');

    if (prefersReducedMotion) {
        revealEls.forEach((el) => el.classList.add('is-visible'));
    } else {
        const revealObserver = new IntersectionObserver(
            (entries, observer) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add('is-visible');
                    setTimeout(() => entry.target.classList.add('settled'), 1100);
                    observer.unobserve(entry.target);
                });
            },
            { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
        );

        revealEls.forEach((el) => revealObserver.observe(el));
    }

    const statNumbers = document.querySelectorAll('.stat-number[data-count]');
    const statObserver = new IntersectionObserver(
        (entries, observer) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const el = entry.target;
                const target = Number(el.dataset.count || 0);
                if (prefersReducedMotion || target <= 0) {
                    el.textContent = String(target).padStart(2, '0');
                    observer.unobserve(el);
                    return;
                }
                const duration = 850;
                const start = performance.now();
                function step(now) {
                    const t = Math.min(1, (now - start) / duration);
                    const eased = 1 - Math.pow(1 - t, 3);
                    const value = Math.round(eased * target);
                    el.textContent = String(value).padStart(2, '0');
                    if (t < 1) requestAnimationFrame(step);
                }
                requestAnimationFrame(step);
                observer.unobserve(el);
            });
        },
        { threshold: 0.5 }
    );
    statNumbers.forEach((el) => statObserver.observe(el));

    /* ======================================================================
       5. Cursor Spotlight, Magnetic Buttons & 3D Tilt
       ====================================================================== */
    const spotlight = document.getElementById('cursorSpotlight');
    const portraitStage = document.getElementById('portraitStage');
    const spotlightCards = document.querySelectorAll('.spotlight-card');
    const magneticBtns = document.querySelectorAll('.magnetic-btn');
    const tiltCards = document.querySelectorAll('.bento-card');

    if (isFinePointer && !prefersReducedMotion) {
        let mouseX = window.innerWidth / 2;
        let mouseY = window.innerHeight / 2;
        let spotX = mouseX;
        let spotY = mouseY;
        let rafId = null;

        function animatePointer() {
    spotX += (mouseX - spotX) * 0.11;
    spotY += (mouseY - spotY) * 0.11;
    if (spotlight) spotlight.style.transform = `translate3d(${spotX}px, ${spotY}px, 0) translate(-50%, -50%)`;

    const idle = Math.abs(mouseX - spotX) < 0.1 && Math.abs(mouseY - spotY) < 0.1;
    
    rafId = (!idle && document.visibilityState === 'visible') ? requestAnimationFrame(animatePointer) : null;
}

        window.addEventListener(
            'pointermove',
            (e) => {
                document.body.classList.add('pointer-active');
                mouseX = e.clientX;
                mouseY = e.clientY;
                if (!rafId) rafId = requestAnimationFrame(animatePointer);
            },
            { passive: true }
        );

        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden' && rafId) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
        });

        spotlightCards.forEach((card) => {
            card.addEventListener('pointermove', (e) => {
                const rect = card.getBoundingClientRect();
                card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
                card.style.setProperty('--my', `${e.clientY - rect.top}px`);
            });
        });

        tiltCards.forEach((card) => {
            card.addEventListener('pointermove', (e) => {
                const rect = card.getBoundingClientRect();
                const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -5.5;
                const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 5.5;
                card.style.transform = `perspective(1000px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-3px)`;
            });
            card.addEventListener('pointerleave', () => {
                card.style.transform = '';
            });
        });

        magneticBtns.forEach((btn) => {
            btn.addEventListener('pointermove', (e) => {
                const rect = btn.getBoundingClientRect();
                const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.2;
                const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.2;
                btn.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
            });
            btn.addEventListener('pointerleave', () => {
                btn.style.transform = '';
            });
        });

        if (portraitStage) {
            portraitStage.addEventListener('pointermove', (e) => {
                const rect = portraitStage.getBoundingClientRect();
                const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -12;
                const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 12;
                portraitStage.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
            });
            portraitStage.addEventListener('pointerleave', () => {
                portraitStage.style.transform = '';
            });
        }
    }

    /* ======================================================================
       7. Click Spark Particle Burst
       ====================================================================== */
    function spawnSparks(x, y) {
        if (prefersReducedMotion || (!x && !y)) return;
        const count = 8;
        for (let i = 0; i < count; i++) {
            const spark = document.createElement('span');
            spark.className = 'spark-particle';
            const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
            const distance = 22 + Math.random() * 24;
            spark.style.left = `${x}px`;
            spark.style.top = `${y}px`;
            spark.style.setProperty('--tx', `${Math.cos(angle) * distance}px`);
            spark.style.setProperty('--ty', `${Math.sin(angle) * distance}px`);
            document.body.appendChild(spark);
            window.setTimeout(() => spark.remove(), 580);
        }
    }

    document.querySelectorAll('.btn-primary').forEach((btn) => {
        btn.addEventListener('click', (e) => spawnSparks(e.clientX, e.clientY));
    });

    /* ======================================================================
       8. Text Decode / Scramble Micro-Animation & Hero Role Rotator
       ====================================================================== */
    const scrambleGlyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-';
    function scrambleText(el, finalText, durationMs = 360) {
        if (prefersReducedMotion || !el) {
            if (el) el.textContent = finalText;
            return;
        }
        const totalFrames = Math.max(8, Math.round(durationMs / 28));
        let frame = 0;
        const timer = window.setInterval(() => {
            frame++;
            const progress = frame / totalFrames;
            const revealCount = Math.floor(progress * finalText.length);
            let output = '';
            for (let i = 0; i < finalText.length; i++) {
                if (finalText[i] === ' ') {
                    output += ' ';
                } else if (i < revealCount) {
                    output += finalText[i];
                } else {
                    output += scrambleGlyphs[Math.floor(Math.random() * scrambleGlyphs.length)];
                }
            }
            el.textContent = output;
            if (frame >= totalFrames) {
                window.clearInterval(timer);
                el.textContent = finalText;
            }
        }, 28);
    }

    document.querySelectorAll('.section-index').forEach((el) => {
        const original = el.textContent;
        el.addEventListener('pointerenter', () => scrambleText(el, original, 320));
    });

    const roleRotator = document.getElementById('roleRotator');
const roles = [
    'Engineering Student & Aspiring Software Developer',
    'Kotlin & Android App Developer',
    'Web Developer & UI/UX Enthusiast',
    'AI and Machine Learning Explorer',
];

if (roleRotator && !prefersReducedMotion) {
    const TYPE_MS = 55;     // typing speed per letter
    const DELETE_MS = 28;   // deleting speed per letter
    const HOLD_MS = 1800;   // pause after a role is fully typed
    const GAP_MS = 380;     // pause on empty line before next role

    let roleIdx = 0;
    let text = roles[0];    // matches the text already in your HTML
    let deleting = true;    // first role stays visible, then gets deleted

    roleRotator.classList.add('type-on');

    function tick() {
        if (document.visibilityState === 'hidden') {
            setTimeout(tick, 500);
            return;
        }
        const full = roles[roleIdx];

        if (!deleting) {
            if (text.length < full.length) {
                text = full.slice(0, text.length + 1);
                roleRotator.textContent = text;
                roleRotator.classList.add('typing');
                setTimeout(tick, TYPE_MS + Math.random() * 40);
            } else {
                roleRotator.classList.remove('typing');
                deleting = true;
                setTimeout(tick, HOLD_MS);
            }
        } else {
            if (text.length > 0) {
                text = text.slice(0, -1);
                roleRotator.textContent = text;
                roleRotator.classList.add('typing');
                setTimeout(tick, DELETE_MS);
            } else {
                roleRotator.classList.remove('typing');
                deleting = false;
                roleIdx = (roleIdx + 1) % roles.length;
                setTimeout(tick, GAP_MS);
            }
        }
    }

    setTimeout(tick, 2800); // let the intro and hero reveal finish first
}

    /* ======================================================================
       9. Category Filters (Skills & Projects) with Staggered Pop-In & Liquid Pill Slider
       ====================================================================== */
    function initFilterGroup(pillsWrap, cards) {
        if (!pillsWrap || !cards.length) return;
        const indicator = pillsWrap.querySelector('.filter-indicator');
        const pills = pillsWrap.querySelectorAll('.filter-pill');
        let slideTimer = null;

        function moveIndicator(targetPill, animate = true) {
            if (!indicator || !targetPill) return;
            if (!animate) {
                indicator.style.transition = 'none';
            }
            indicator.style.width = `${targetPill.offsetWidth}px`;
            indicator.style.height = `${targetPill.offsetHeight}px`;
            indicator.style.transform = `translate3d(${targetPill.offsetLeft}px, ${targetPill.offsetTop}px, 0)`;
            indicator.style.opacity = '1';
            if (!animate) {
                void indicator.offsetWidth;
                indicator.style.transition = '';
            }
        }

        function syncIndicator() {
            const activePill = pillsWrap.querySelector('.filter-pill.active');
            if (activePill) moveIndicator(activePill, false);
        }

        window.addEventListener('resize', syncIndicator, { passive: true });
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(syncIndicator);
        }
        syncIndicator();

        pills.forEach((pill) => {
            pill.addEventListener('click', () => {
                const wasActive = pill.classList.contains('active');
                const filter = pill.dataset.filter;
                pills.forEach((p) => {
                    const active = p === pill;
                    p.classList.toggle('active', active);
                    p.setAttribute('aria-selected', String(active));
                });

                if (indicator && !wasActive && !prefersReducedMotion) {
                    indicator.classList.remove('is-sliding');
                    void indicator.offsetWidth;
                    indicator.classList.add('is-sliding');
                    clearTimeout(slideTimer);
                    slideTimer = window.setTimeout(() => {
                        indicator.classList.remove('is-sliding');
                    }, 560);
                }
                moveIndicator(pill, !prefersReducedMotion);

                let visibleIndex = 0;
                cards.forEach((card) => {
                    const categories = (card.dataset.category || '').split(/\s+/);
                    const matches = filter === 'all' || categories.includes(filter);
                    card.classList.toggle('is-hidden', !matches);
                    card.classList.remove('filter-enter');
                    if (matches) {
                        card.classList.add('is-visible');
                        void card.offsetWidth;
                        card.style.animationDelay = `${visibleIndex * 55}ms`;
                        card.classList.add('filter-enter');
                        visibleIndex++;
                    }
                });
            });
        });
    }

    initFilterGroup(document.getElementById('filterPills'), document.querySelectorAll('.skill-card'));
    initFilterGroup(document.getElementById('projectFilterPills'), document.querySelectorAll('.project-card'));

    /* ======================================================================
       10. Mobile Navigation Drawer
       ====================================================================== */
    const menuToggle = document.getElementById('menuToggle');
    const mobileDrawer = document.getElementById('mobileDrawer');
    const mobileLinks = document.querySelectorAll('.mobile-nav-link');

    function setDrawer(open) {
        if (!menuToggle || !mobileDrawer) return;
        menuToggle.setAttribute('aria-expanded', String(open));
        mobileDrawer.setAttribute('aria-hidden', String(!open));
        mobileDrawer.classList.toggle('open', open);
        document.body.style.overflow = open ? 'hidden' : '';
    }

    menuToggle?.addEventListener('click', () => {
        const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
        setDrawer(!isOpen);
    });

    mobileLinks.forEach((link) => {
        link.addEventListener('click', () => setDrawer(false));
    });

    /* ======================================================================
       11. 3D Flip-Over Project Cards
       ====================================================================== */
    const projectCards = document.querySelectorAll('.project-card');

    function setCardFlipped(card, flipped) {
        card.classList.toggle('is-flipped', flipped);
        const front = card.querySelector('.project-face-front');
        const back = card.querySelector('.project-face-back');

        front?.setAttribute('aria-hidden', String(flipped));
        back?.setAttribute('aria-hidden', String(!flipped));

        front?.querySelectorAll('a, button').forEach((el) => {
            el.setAttribute('tabindex', flipped ? '-1' : '0');
        });
        back?.querySelectorAll('a, button').forEach((el) => {
            el.setAttribute('tabindex', flipped ? '0' : '-1');
        });
    }

    projectCards.forEach((card) => {
        card.addEventListener('click', (e) => {
            if (e.target.closest('a, button')) return;
            setCardFlipped(card, !card.classList.contains('is-flipped'));
        });

        card.addEventListener('keydown', (e) => {
            if (e.target !== card) return;
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setCardFlipped(card, !card.classList.contains('is-flipped'));
            }
        });
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            projectCards.forEach((card) => setCardFlipped(card, false));
            setDrawer(false);
        }
    });

    /* ======================================================================
       12. Copy-to-Clipboard & Toast Notification
       ====================================================================== */
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    let toastTimer = null;

    function showToast(msg) {
        if (!toast || !toastMessage) return;
        toastMessage.textContent = msg;
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
    }

    async function copyValue(text, label) {
        try {
            await navigator.clipboard.writeText(text);
            showToast(`${label} copied: ${text}`);
        } catch {
            showToast(`${label}: ${text}`);
        }
    }

    document.querySelectorAll('.copy-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
            const text = btn.dataset.copy;
            const label = btn.dataset.label || 'Value';
            if (!text) return;
            spawnSparks(e.clientX, e.clientY);
            copyValue(text, label);
        });
    });

    /* ======================================================================
       13. Live IST Clock
       ====================================================================== */
    const istClock = document.getElementById('istClock');
    function updateIstClock() {
        if (!istClock) return;
        const formatted = new Intl.DateTimeFormat('en-IN', {
            timeZone: 'Asia/Kolkata',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        }).format(new Date());
        istClock.textContent = `INDIA · ${formatted.toUpperCase()} IST`;
    }
    updateIstClock();
    window.setInterval(updateIstClock, 15000);

    /* Interactive Dot Field */
const dotCanvas = document.getElementById('dotField');
if (dotCanvas) {
    const ctx = dotCanvas.getContext('2d');
    const GAP = 32, RADIUS = 170;
    let w = 0, h = 0, dots = [], raf = null, mx = -9999, my = -9999, color = '#38bdf8';

    const readColor = () => {
        color = getComputedStyle(root).getPropertyValue('--accent').trim() || color;
        ctx.fillStyle = color;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = window.innerWidth;
        h = window.innerHeight;
        dotCanvas.width = w * dpr;
        dotCanvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        dots = [];
        for (let y = GAP / 2; y < h; y += GAP)
            for (let x = GAP / 2; x < w; x += GAP) dots.push({ x, y, ox: 0, oy: 0 });
        readColor();
        kick();
    }

    function frame() {
        ctx.clearRect(0, 0, w, h);
        let moving = false;
        for (const d of dots) {
            const dx = d.x - mx, dy = d.y - my;
            const dist = Math.hypot(dx, dy);
            const t = dist < RADIUS ? 1 - dist / RADIUS : 0;
            const push = t * t * 16;
            const tx = dist ? (dx / dist) * push : 0;
            const ty = dist ? (dy / dist) * push : 0;
            d.ox += (tx - d.ox) * 0.14;
            d.oy += (ty - d.oy) * 0.14;
            if (Math.abs(tx - d.ox) > 0.02 || Math.abs(ty - d.oy) > 0.02) moving = true;
            ctx.globalAlpha = 0.14 + t * 0.7;
            ctx.beginPath();
            ctx.arc(d.x + d.ox, d.y + d.oy, 1.1 + t * 1.8, 0, Math.PI * 2);
            ctx.fill();
        }
        raf = moving ? requestAnimationFrame(frame) : null;
    }

    window.addEventListener('resize', resize, { passive: true });
    new MutationObserver(() => { readColor(); kick(); })
        .observe(root, { attributes: true, attributeFilter: ['data-theme'] });

    if (isFinePointer && !prefersReducedMotion) {
        window.addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; kick(); }, { passive: true });
        root.addEventListener('pointerleave', () => { mx = my = -9999; kick(); });
    }
    resize();
}
})();
