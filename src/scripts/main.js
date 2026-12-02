const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* Theme toggle (initial theme is set by the inline script in <head>) */
$('#theme-toggle').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('theme', next);
});

/* Digital clock */
const clock = $('#clock');
if (clock) {
    const tick = () => (clock.textContent = new Date().toLocaleTimeString('en-GB'));
    tick();
    setInterval(tick, 1000);
}

/* Scroll reveal */
const revealer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('visible');
        revealer.unobserve(entry.target);
    }
}, { threshold: 0.05 });

$$('section, .hero > *, footer').forEach((el) => {
    el.classList.add('reveal');
    revealer.observe(el);
});

/* Site sound: a soft synthesised tick when the active section changes.
   The speaker button mutes both the tick and the music player. */
const soundToggle = $('#sound-toggle');
let playTick = () => {};
if (soundToggle) {
    let enabled = localStorage.getItem('site-sound') !== 'off';
    let audio;

    const music = $('#music');
    const apply = () => {
        soundToggle.setAttribute('aria-pressed', String(enabled));
        if (music) music.muted = !enabled;
    };
    const setEnabled = (value) => {
        enabled = value;
        localStorage.setItem('site-sound', enabled ? 'on' : 'off');
        apply();
    };
    apply();
    // Pressing play is a clear request to hear something
    music?.addEventListener('play', () => setEnabled(true));

    // Browsers only allow audio after a click, tap or key press
    const unlock = () => {
        audio ??= new AudioContext();
        if (audio.state === 'suspended') audio.resume();
    };
    for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, unlock, { passive: true });

    const tick = (from, to, level) => {
        if (!enabled || audio?.state !== 'running') return;
        const now = audio.currentTime;
        const tone = audio.createOscillator();
        const volume = audio.createGain();
        tone.type = 'triangle';
        tone.frequency.setValueAtTime(from, now);
        tone.frequency.exponentialRampToValueAtTime(to, now + 0.025);
        volume.gain.setValueAtTime(level, now);
        volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
        tone.connect(volume).connect(audio.destination);
        tone.start(now);
        tone.stop(now + 0.035);
    };

    playTick = () => tick(700, 250, 0.14); // new section

    soundToggle.addEventListener('click', () => {
        setEnabled(!enabled);
        unlock();
    });
}

/* Spy-scroll index */
const indexLinks = $$('#index a');
if (indexLinks.length) {
    let activeId;
    const spy = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (!entry.isIntersecting || entry.target.id === activeId) continue;
            if (activeId) playTick(); // stay silent for the section the page opens on
            activeId = entry.target.id;
            indexLinks.forEach((a) => a.classList.toggle('active', a.hash === `#${activeId}`));
        }
    }, { rootMargin: '-40% 0px -55% 0px' });
    indexLinks.forEach((a) => spy.observe($(a.hash)));
}

/* Highlights marquee: duplicate the track for a seamless loop */
const track = $('#marquee-track');
if (track) {
    track.append(...[...track.children].map((card) => {
        const copy = card.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        return copy;
    }));
}

/* Open source contribution tabs */
$$('[data-oss]').forEach((root) => {
    const tabs = $$('[role="tab"]', root);
    const select = (tab) => {
        tabs.forEach((t) => {
            const on = t === tab;
            t.setAttribute('aria-selected', String(on));
            t.tabIndex = on ? 0 : -1;
            $(`[data-panel="${t.dataset.tab}"]`, root).hidden = !on;
        });
    };
    tabs.forEach((tab, i) => {
        tab.addEventListener('click', () => select(tab));
        tab.addEventListener('keydown', (e) => {
            const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
            if (!step) return;
            const next = tabs[(i + step + tabs.length) % tabs.length];
            select(next);
            next.focus();
        });
    });
});
