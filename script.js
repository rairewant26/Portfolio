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
       1. Theme Persistence (Dark / Light)
       ====================================================================== */
    const root = document.documentElement;
    const themeToggle = document.getElementById('themeToggle');
    const savedTheme = localStorage.getItem('portfolio-theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
        root.setAttribute('data-theme', savedTheme);
    }

    themeToggle?.addEventListener('click', (e) => {
        const nextTheme = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        root.setAttribute('data-theme', nextTheme);
        localStorage.setItem('portfolio-theme', nextTheme);
        spawnSparks(e.clientX, e.clientY);
    });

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
       3. Active Section Scroll-Spy & Sliding Nav Pill Indicator
       ====================================================================== */
    const navLinksWrap = document.getElementById('navLinks');
    const navIndicator = document.getElementById('navIndicator');
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('main section[id]');

    function moveNavIndicator(targetLink) {
        if (!navIndicator || !navLinksWrap || !targetLink) return;
        const wrapRect = navLinksWrap.getBoundingClientRect();
        const linkRect = targetLink.getBoundingClientRect();
        if (linkRect.width === 0) return;
        navIndicator.style.left = `${linkRect.left - wrapRect.left}px`;
        navIndicator.style.width = `${linkRect.width}px`;
        navIndicator.style.opacity = '1';
    }

    function syncActiveIndicator() {
        const activeLink = document.querySelector('.nav-link.active');
        if (activeLink) moveNavIndicator(activeLink);
    }

    navLinks.forEach((link) => {
        link.addEventListener('mouseenter', () => moveNavIndicator(link));
        link.addEventListener('click', () => {
            navLinks.forEach((l) => l.classList.toggle('active', l === link));
            moveNavIndicator(link);
        });
    });

    navLinksWrap?.addEventListener('mouseleave', syncActiveIndicator);
    window.addEventListener('resize', syncActiveIndicator);

    const sectionObserver = new IntersectionObserver(
        (entries) => {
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
    const tiltCards = document.querySelectorAll('.project-card, .bento-card');

    if (isFinePointer && !prefersReducedMotion) {
        let mouseX = window.innerWidth / 2;
        let mouseY = window.innerHeight / 2;
        let spotX = mouseX;
        let spotY = mouseY;
        let rafId = null;

        function animatePointer() {
            spotX += (mouseX - spotX) * 0.11;
            spotY += (mouseY - spotY) * 0.11;

            if (spotlight) {
                spotlight.style.transform = `translate3d(${spotX}px, ${spotY}px, 0) translate(-50%, -50%)`;
            }

            if (document.visibilityState === 'visible') {
                rafId = requestAnimationFrame(animatePointer);
            } else {
                rafId = null;
            }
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
        'Web & Python Learner @ KIIT University'
    ];
    let roleIdx = 0;

    if (roleRotator && !prefersReducedMotion) {
        setInterval(() => {
            if (document.visibilityState === 'hidden') return;
            roleRotator.classList.add('switching');
            setTimeout(() => {
                roleIdx = (roleIdx + 1) % roles.length;
                roleRotator.classList.remove('switching');
                scrambleText(roleRotator, roles[roleIdx], 420);
            }, 240);
        }, 3800);
    }

    /* ======================================================================
       9. Skills Category Filter with Staggered Pop-In
       ====================================================================== */
    const filterPills = document.querySelectorAll('.filter-pill');
    const skillCards = document.querySelectorAll('.skill-card');

    filterPills.forEach((pill) => {
        pill.addEventListener('click', () => {
            const filter = pill.dataset.filter;
            filterPills.forEach((p) => {
                const active = p === pill;
                p.classList.toggle('active', active);
                p.setAttribute('aria-selected', String(active));
            });

            let visibleIndex = 0;
            skillCards.forEach((card) => {
                const matches = filter === 'all' || card.dataset.category === filter;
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
       11. Accessible Project Details Modal
       ====================================================================== */
    const projectData = {
        fitpulse: {
            tag: 'PROJECT 01 · MOBILE APP',
            title: 'FitPulse',
            desc: 'An Android application for fitness tracking and health monitoring, designed to help users stay consistent with their daily fitness goals.',
            highlights: [
                'Structured activity & health monitoring dashboard built for clarity.',
                'Native Android experience developed in Kotlin with Android Studio.',
                'Designed around intuitive daily goal tracking and clean UI patterns.'
            ],
            stack: ['Kotlin', 'Android Studio'],
            url: 'https://github.com/7IRE/Fitness-Tracker',
            linkLabel: 'View FitPulse on GitHub'
        },
        weather: {
            tag: 'PROJECT 02 · API INTEGRATION',
            title: 'Real-Time Weather App',
            desc: 'An application providing real-time weather updates and forecasts for any location using live meteorological API integration.',
            highlights: [
                'Fetches real-time weather metrics and forecasts via OpenWeatherMap API.',
                'Supports location-based weather lookup with clean data presentation.',
                'Built natively in Kotlin with Android Studio.'
            ],
            stack: ['Kotlin', 'Android Studio', 'OpenWeatherMap API'],
            url: 'https://github.com/rairewant26/WeatherApp',
            linkLabel: 'View WeatherApp on GitHub'
        },
        gatepass: {
            tag: 'PROJECT 03 · AWS HACKATHON @ KIIT',
            title: 'GatePass 2FA',
            desc: 'A single-entry concert verification platform built on serverless AWS infrastructure that stops ticket cloning and screenshot sharing using signed QR codes and a personal 6-digit PIN.',
            highlights: [
                'Two-factor gate entry pairing an HMAC-SHA256 signed QR payload with a salted, hashed 6-digit attendee PIN.',
                'Atomic check-in powered by DynamoDB conditional writes so simultaneous scans across gates cannot double-admit.',
                'Python 3.12 AWS Lambda & API Gateway backend secured by Amazon Cognito roles and an append-only AuditLog.'
            ],
            stack: ['React', 'Tailwind CSS', 'Python 3.12', 'AWS Lambda', 'DynamoDB', 'Cognito'],
            url: 'https://github.com/rairewant26/Gatepass-Concert',
            linkLabel: 'View GatePass 2FA on GitHub'
        }
    };

    const modal = document.getElementById('projectModal');
    const modalClose = document.getElementById('modalClose');
    const modalTag = document.getElementById('modalTag');
    const modalTitle = document.getElementById('modalTitle');
    const modalDesc = document.getElementById('modalDesc');
    const modalHighlights = document.getElementById('modalHighlights');
    const modalStack = document.getElementById('modalStack');
    const modalLink = document.getElementById('modalLink');
    let lastFocusedEl = null;

    function openModal(key) {
        const data = projectData[key];
        if (!data || !modal) return;
        lastFocusedEl = document.activeElement;

        modalTag.textContent = data.tag;
        modalTitle.textContent = data.title;
        modalDesc.textContent = data.desc;

        modalHighlights.innerHTML = '';
        data.highlights.forEach((item) => {
            const li = document.createElement('li');
            li.textContent = item;
            modalHighlights.appendChild(li);
        });

        modalStack.innerHTML = '';
        data.stack.forEach((tech) => {
            const span = document.createElement('span');
            span.textContent = tech;
            modalStack.appendChild(span);
        });

        modalLink.href = data.url;
        const labelSpan = modalLink.querySelector('span');
        if (labelSpan) labelSpan.textContent = data.linkLabel;

        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        modalClose?.focus();
    }

    function closeModal() {
        if (!modal || !modal.classList.contains('open')) return;
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        if (lastFocusedEl instanceof HTMLElement) {
            lastFocusedEl.focus();
        }
    }

    document.querySelectorAll('.open-modal-btn').forEach((btn) => {
        btn.addEventListener('click', () => openModal(btn.dataset.project));
    });

    modalClose?.addEventListener('click', closeModal);
    modal?.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeModal();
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
})();
