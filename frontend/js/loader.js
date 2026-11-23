

(function () {
    "use strict";

 

    const LOGO_SRC = "../css/img/logo-text.png";
    const LOGO_ALT = "Logo školy";

    const SITE_NAME = ["Evidence", "Turnajů", ".eu"];
    const LABEL = "Načítání…";

    const SHOW_DELAY = 300;         
    const MIN_VISIBLE = 1000;        
    const MIN_VISIBLE_ALWAYS = 2000; 
    const BAR_FINISH = 500;        
    const RAMP_MIN = 300;           
    const MAX_WAIT = 8000;           
    const FADE_MS = 400;             

    const STORAGE_KEY = "evtLoaderSeen";


    const ALWAYS = !!(document.currentScript && document.currentScript.hasAttribute("data-always"));
    const minVisible = ALWAYS ? MIN_VISIBLE_ALWAYS : MIN_VISIBLE;



    const MICE = [
      
        '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
            '<circle cx="32" cy="32" r="30" fill="#fff" stroke="#222" stroke-width="2.5"/>' +
            '<polygon points="32,23 40.6,29.2 37.3,39.3 26.7,39.3 23.4,29.2" fill="#222"/>' +
            '<path d="M32 23V5M40.6 29.2 57 24M37.3 39.3 47 54M26.7 39.3 17 54M23.4 29.2 7 24" stroke="#222" stroke-width="2.5" stroke-linecap="round" fill="none"/>' +
        '</svg>',
 
        '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
            '<circle cx="32" cy="32" r="30" fill="#E8772E" stroke="#6B3010" stroke-width="2.5"/>' +
            '<path d="M32 2v60M2 32h60M9 11c14 12 14 30 0 42M55 11c-14 12-14 30 0 42" stroke="#6B3010" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
        '</svg>',
  
        '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
            '<circle cx="32" cy="32" r="30" fill="#fff" stroke="#2B4E9D" stroke-width="2.5"/>' +
            '<g fill="none" stroke="#2B4E9D" stroke-width="2.5" stroke-linecap="round">' +
                '<path d="M32 32C30 20 36 10 50 6"/>' +
                '<path d="M32 32C30 20 36 10 50 6" transform="rotate(120 32 32)"/>' +
                '<path d="M32 32C30 20 36 10 50 6" transform="rotate(240 32 32)"/>' +
                '<path d="M20 8C26 14 28 22 27 29" stroke="#E0A100"/>' +
                '<path d="M20 8C26 14 28 22 27 29" stroke="#E0A100" transform="rotate(120 32 32)"/>' +
                '<path d="M20 8C26 14 28 22 27 29" stroke="#E0A100" transform="rotate(240 32 32)"/>' +
            '</g>' +
        '</svg>',
     
        '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
            '<circle cx="32" cy="32" r="30" fill="#D4E157" stroke="#7F8F12" stroke-width="2.5"/>' +
            '<path d="M7 14c15 7 15 29 0 36M57 14c-15 7-15 29 0 36" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '</svg>',
     
        '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
            '<circle cx="32" cy="32" r="30" fill="#F4F4F4" stroke="#444" stroke-width="2.5"/>' +
            '<g fill="#444">' +
                '<circle cx="32" cy="12" r="2.6"/><circle cx="17" cy="21" r="2.6"/><circle cx="47" cy="21" r="2.6"/>' +
                '<circle cx="11" cy="35" r="2.6"/><circle cx="32" cy="32" r="2.6"/><circle cx="53" cy="35" r="2.6"/>' +
                '<circle cx="21" cy="48" r="2.6"/><circle cx="43" cy="48" r="2.6"/><circle cx="32" cy="55" r="2.6"/>' +
            '</g>' +
        '</svg>',
    ];

  

    const root = document.documentElement;
    let overlay = null;
    let shownAt = 0;
    let hidden = false;
    let timers = [];
    let progress = 0;
    let progressInterval = null;
    let rampInterval = null;    
    let barEl = null;
    let pctEl = null;

    function later(fn, ms) {
        const id = window.setTimeout(fn, ms);
        timers.push(id);
        return id;
    }

    function clearTimers() {
        timers.forEach(window.clearTimeout);
        timers = [];
        if (progressInterval) {
            window.clearInterval(progressInterval);
            progressInterval = null;
        }
    }



    function vykresliProgress() {
        if (!overlay || !barEl) return;
        const hodnota = Math.round(progress);
        overlay.style.setProperty("--ldr-progress", String(progress));
        barEl.setAttribute("aria-valuenow", String(hodnota));
        pctEl.textContent = hodnota + " %";
    }


    function nastavProgress(hodnota) {
        progress = Math.min(100, Math.max(progress, hodnota));
        vykresliProgress();
    }

  
    function dokonciProgress(trvani) {
        if (!overlay) return;
        if (trvani <= 0) {
            nastavProgress(100);
            return;
        }
        const start = progress;
        const t0 = Date.now();
        rampInterval = window.setInterval(function () {
            const k = Math.min(1, (Date.now() - t0) / trvani);
            nastavProgress(start + (100 - start) * k);
            if (k >= 1) {
                window.clearInterval(rampInterval);
                rampInterval = null;
            }
        }, 50);
    }

    function spustProgress() {
        progressInterval = window.setInterval(function () {
            if (progress < 90) nastavProgress(progress + (90 - progress) * 0.07 + 0.3);
        }, 120);
    }

  

    function nactiPrvniNavstevu() {
        try {
            return window.sessionStorage.getItem(STORAGE_KEY) !== "1";
        } catch (e) {
            return true;
        }
    }

    function zapamatujNavstevu() {
        try {
            window.sessionStorage.setItem(STORAGE_KEY, "1");
        } catch (e) {
           
        }
    }



    function vytvorLogo() {
        const obal = document.createElement("div");
        obal.className = "ldr-logo";

        function zastupny() {
            obal.textContent = "";
            const ph = document.createElement("span");
            ph.className = "ldr-logo-ph";
            ph.textContent = "Logo školy";
            obal.append(ph);
        }

        if (!LOGO_SRC) {
            zastupny();
            return obal;
        }

        const img = new Image();
        img.alt = LOGO_ALT;
        img.decoding = "async";
        img.addEventListener("error", zastupny);
        img.src = LOGO_SRC;
        obal.append(img);
        return obal;
    }

    function vytvorOverlay() {
        const el = document.createElement("div");
        el.id = "evt-loader";
        el.setAttribute("role", "status");
        el.setAttribute("aria-live", "polite");
        el.setAttribute("aria-label", "Načítání stránky");

        const inner = document.createElement("div");
        inner.className = "ldr-inner";

        const nazev = document.createElement("div");
        nazev.className = "ldr-name";
        const tridy = ["", "ldr-accent", "ldr-tld"];
        SITE_NAME.forEach(function (text, i) {
            const span = document.createElement("span");
            if (tridy[i]) span.className = tridy[i];
            span.textContent = text;
            nazev.append(span);
        });

      
        const stage = document.createElement("div");
        stage.className = "ldr-stage";
        stage.setAttribute("aria-hidden", "true");
        stage.innerHTML =
            '<div class="ldr-ball"><div class="ldr-spin">' +
            MICE[Math.floor(Math.random() * MICE.length)] +
            '</div></div><div class="ldr-shadow"></div>';

        const bar = document.createElement("div");
        bar.className = "ldr-bar";
        bar.setAttribute("role", "progressbar");
        bar.setAttribute("aria-label", "Průběh načítání");
        bar.setAttribute("aria-valuemin", "0");
        bar.setAttribute("aria-valuemax", "100");
        bar.setAttribute("aria-valuenow", "0");
        const fill = document.createElement("div");
        fill.className = "ldr-bar-fill";
        bar.append(fill);

        const popisek = document.createElement("p");
        popisek.className = "ldr-label";
        popisek.textContent = LABEL + " ";
        const pct = document.createElement("span");
        pct.className = "ldr-pct";
        pct.setAttribute("aria-hidden", "true");
        pct.textContent = "0 %";
        popisek.append(pct);

        barEl = bar;
        pctEl = pct;

        inner.append(vytvorLogo(), nazev, stage, bar, popisek);
        el.append(inner);
        return el;
    }

    function pockejNaBody(cb) {
        if (document.body) {
            cb();
            return;
        }
        const mo = new MutationObserver(function () {
            if (document.body) {
                mo.disconnect();
                cb();
            }
        });
        mo.observe(root, { childList: true });
    }

  

    function ukaz() {
        if (overlay || hidden) return;

        overlay = vytvorOverlay();
        shownAt = Date.now();
        vykresliProgress();
        spustProgress();
        root.classList.add("loader-active");
        root.setAttribute("aria-busy", "true");
        zapamatujNavstevu();

        pockejNaBody(function () {
            if (hidden || !overlay) return;
            document.body.prepend(overlay);
        });
    }

    function odstran() {
        if (rampInterval) {
            window.clearInterval(rampInterval);
            rampInterval = null;
        }
        if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
        overlay = null;
        root.classList.remove("loader-pending", "loader-active");
        root.removeAttribute("aria-busy");
    }

    function skryj(ihned) {
        if (hidden) return;
        hidden = true;
        clearTimers();

        if (!overlay) {
            odstran();
            return;
        }

        const rampa = progress >= 95 ? 0 : RAMP_MIN;
        const zbyva = ihned ? 0 : Math.max(BAR_FINISH + rampa, minVisible - (Date.now() - shownAt));
        if (ihned) nastavProgress(100);
        else dokonciProgress(zbyva - BAR_FINISH);

        window.setTimeout(function () {
            if (!overlay) return;
            const el = overlay;
            root.classList.remove("loader-active", "loader-pending");
            root.removeAttribute("aria-busy");
            el.classList.add("is-hiding");
         
            window.setTimeout(odstran, FADE_MS + 60);
        }, zbyva);
    }

 

    if (ALWAYS || nactiPrvniNavstevu()) {
        root.classList.add("loader-pending"); 
        ukaz();
    } else {
        later(ukaz, SHOW_DELAY);
    }

    if (document.readyState === "complete") {
        skryj(false);
    } else {
        window.addEventListener("load", function () {
            skryj(false);
        });
        later(function () {
            skryj(true);
        }, MAX_WAIT);
    }

   
    window.addEventListener("pageshow", function (e) {
        if (e.persisted) {
            hidden = true;
            clearTimers();
            odstran();
        }
    });
})();