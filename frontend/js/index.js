const MESICE = ["led", "úno", "bře", "dub", "kvě", "čvn", "čvc", "srp", "zář", "říj", "lis", "pro"];

const SPORTY = {
    FOTBAL: "Fotbal",
    FUTSAL: "Futsal",
    BASKETBAL: "Basketbal",
    VOLEJBAL: "Volejbal",
    NOHEJBAL: "Nohejbal",
    FLORBAL: "Florbal",
    HAZENA: "Házená",
    RINGO: "Ringo",
    TENIS: "Tenis",
    OSTATNI: "Ostatní"
};

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
const formatCas = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;


function vykresliAktivniTurnaj(box, t) {
    if (!t) {
        box.style.display = "none";
        return;
    }

    const pct = t.celkemZapasu > 0 ? Math.round((t.odehranoZapasu / t.celkemZapasu) * 100) : 0;
    const stitek = t.stav === "PROBIHA" ? "Právě probíhá" : "Nejbližší turnaj";

    let finale = "Upřesní se";
    if (t.casFinale) {
        const f = new Date(t.casFinale);
        finale = `${f.getDate()}. ${f.getMonth() + 1}. ${formatCas(f)}`;
    }

    box.innerHTML = `
        <div class="home-now">
            <div>
                <span class="home-now-label">${stitek}</span>
                <h2 class="home-now-title">${esc(t.nazev)}</h2>
                <div class="home-progress" role="progressbar" aria-label="Odehrané zápasy turnaje"
                     aria-valuemin="0" aria-valuemax="${t.celkemZapasu}" aria-valuenow="${t.odehranoZapasu}">
                    <span style="width: ${pct}%"></span>
                </div>
            </div>
            <dl class="home-now-facts">
                <div><dt>Odehráno</dt><dd>${t.odehranoZapasu} z ${t.celkemZapasu} zápasů</dd></div>
                <div><dt>Týmů</dt><dd>${t.pocetTymu}</dd></div>
                <div><dt>Finále</dt><dd>${finale}</dd></div>
            </dl>
            <a class="btn btn-primary fw-semibold" href="../html/turnaj-detail.html?id=${t.id}">Otevřít turnaj →</a>
        </div>`;
}



const vysledek = (moje, souper) => (moje > souper ? "is-win" : moje < souper ? "is-loss" : "is-draw");


function radekZapasu(z, odehrano) {
    const t = z.faze.turnaj;
    const datum = new Date((odehrano ? z.dokoncenoV : z.casZapasu) || t.datum);

    let stred;
    let cas = "";

    if (odehrano) {
        const s1 = z.skore1 ?? 0;
        const s2 = z.skore2 ?? 0;
        stred = `<b class="m-chip"><span class="${vysledek(s1, s2)}">${s1}</span> : <span class="${vysledek(s2, s1)}">${s2}</span></b>`;
    } else {
        stred = `<span class="m-vs">vs</span>`;

        if (z.stav === "LIVE") cas = `<b class="m-live">● LIVE</b>`;
        else if (z.casZapasu) cas = `<b>${formatCas(datum)}</b>`;
        else cas = `<span>Čas neurčen</span>`;
    }

    return `
        <li class="m-row">
            <a class="m-link" href="../html/turnaj-detail.html?id=${t.id}">
                <time class="m-date${odehrano ? " is-past" : ""}" datetime="${datum.toISOString()}">
                    <b>${datum.getDate()}</b><span>${MESICE[datum.getMonth()]}</span>
                </time>
                <div class="m-body">
                    <div class="m-top">
                        <span class="m-sport">${esc(SPORTY[t.sport] || t.sport)}</span>
                        <span class="m-tour">${esc(t.nazev)}</span>
                    </div>
                    <div class="m-match${odehrano ? "" : " is-upcoming"}">
                        <span class="m-team m-home">${esc(z.tym1?.nazev || "TBD")}</span>
                        ${stred}
                        <span class="m-team m-away">${esc(z.tym2?.nazev || "TBD")}</span>
                    </div>
                    <div class="m-place">${cas}<span>${esc(t.lokace || "Místo neurčeno")}</span></div>
                </div>
            </a>
        </li>`;
}

function vykresliSeznam(seznam, zapasy, odehrano, prazdnyText) {
    seznam.innerHTML = zapasy?.length
        ? zapasy.map((z) => radekZapasu(z, odehrano)).join("")
        : `<li class="p-4 text-center text-muted">${prazdnyText}</li>`;
}


function spustPas() {
    const pas = document.getElementById("heroBelt");
    const sada = pas?.querySelector(".hero-belt-set");
    const stage = pas?.closest(".hero-stage");
    if (!sada || !stage) return;

    const sablony = [...sada.children];
    sada.remove();
    pas.classList.add("is-ready");

    const RYCHLOST = 55; // px za sekundu
    const klidne = window.matchMedia("(prefers-reduced-motion: reduce)");
    let karty = [];
    let sirkaKarty = 0, vyskaKarty = 0, krok = 0, delka = 0;
    let vlna = 0, amplituda = 0, udoli = 0;
    let posun = 0, minule = 0, frame = 0;

    function sestav() {
        karty.forEach((k) => k.remove());
        karty = [];

        const zkusebni = sablony[0].cloneNode(true);
        pas.appendChild(zkusebni);
        sirkaKarty = zkusebni.offsetWidth;
        vyskaKarty = zkusebni.offsetHeight;
        zkusebni.remove();

        const sirka = stage.clientWidth;
        krok = sirkaKarty * 1.14;
        const pocet = Math.max(sablony.length, Math.ceil((sirka + 2 * sirkaKarty) / krok) + 1);
        delka = pocet * krok;

        for (let i = 0; i < pocet; i++) {
            const karta = sablony[i % sablony.length].cloneNode(true);
            pas.appendChild(karta);
            karty.push(karta);
        }

        // dolu -> nahoru -> dolu: udoli (nejnizsi bod) je na ~22 % sirky, delka vlny ~70 % sirky
        vlna = Math.max(sirka * 0.7, 380);
        udoli = sirka * 0.22 - vlna / 2; // x, kde je kopec
        const jednotka = (x) => (1 + Math.cos((2 * Math.PI * (x - udoli)) / vlna)) / 2;

        let A = Math.min(sirka * 0.13, stage.clientHeight - vyskaKarty * 1.12 - 40);

        // na desktopu nesmi kopec vylezt do nadpisu
        if (getComputedStyle(stage).position === "absolute") {
            const text = document.querySelector(".home-hero-content").getBoundingClientRect();
            const dolu = stage.getBoundingClientRect().bottom;
            const volne = dolu - text.bottom - 36 - vyskaKarty * 1.12 - sirkaKarty * 0.12;
            let nejvyse = 0.05;
            for (let x = 0; x <= text.right; x += 10) nejvyse = Math.max(nejvyse, jednotka(x));
            A = Math.min(A, volne / nejvyse);
        }
        amplituda = Math.max(A, 20);
    }

    function vykresli() {
        for (let i = 0; i < karty.length; i++) {
            const x = ((i * krok + posun) % delka) - sirkaKarty;
            const stred = x + sirkaKarty / 2;
            const u = (2 * Math.PI * (stred - udoli)) / vlna;
            const zdvih = (amplituda * (1 + Math.cos(u))) / 2;
            const sklon = ((amplituda * Math.PI) / vlna) * Math.sin(u);
            const uhel = (Math.atan(sklon) * 180) / Math.PI;
            const hloubka = zdvih / amplituda; // 0 = udoli (blizko), 1 = kopec (daleko)
            const karta = karty[i];

            karta.style.transform = `translate3d(${x.toFixed(1)}px, ${(-zdvih).toFixed(1)}px, 0) rotate(${uhel.toFixed(2)}deg) scale(${(1.12 - 0.3 * hloubka).toFixed(3)})`;
            karta.style.opacity = (1 - 0.25 * hloubka).toFixed(2);
            karta.style.zIndex = String(100 - Math.round(hloubka * 100));
        }
    }

    function tik(cas) {
        const dt = minule ? Math.min(cas - minule, 100) : 0;
        minule = cas;
        posun = (posun + (dt * RYCHLOST) / 1000) % delka;
        vykresli();
        frame = requestAnimationFrame(tik);
    }

    function spust() {
        cancelAnimationFrame(frame);
        minule = 0;
        sestav();
        vykresli();
        if (!klidne.matches) frame = requestAnimationFrame(tik);
    }

    let cekani;
    window.addEventListener("resize", () => {
        clearTimeout(cekani);
        cekani = setTimeout(spust, 150);
    });
    window.addEventListener("load", spust);
    document.fonts?.ready.then(spust);
    klidne.addEventListener?.("change", spust);

    spust();
}


document.addEventListener("DOMContentLoaded", async () => {
    spustPas();

    const nowBox = document.getElementById("homeNowContainer");
    const upcomingList = document.getElementById("upcomingMatchesList");
    const resultsList = document.getElementById("latestResultsList");

    try {
        const res = await fetch(`${API_URL}/turnament/homepage`);
        const { status, data, error } = await res.json();
        if (!res.ok || status !== "success") throw new Error(error || "Chyba načítání");

        vykresliAktivniTurnaj(nowBox, data.aktivniTurnaj);
        vykresliSeznam(upcomingList, data.nadchazejiciZapasy, false, "Momentálně nejsou naplánovány žádné nadcházející zápasy.");
        vykresliSeznam(resultsList, data.posledniVysledky, true, "Zatím nebyly odehrány žádné zápasy.");
    } catch (err) {
        console.error(err);
        nowBox.style.display = "none";
        upcomingList.innerHTML = `<li class="p-4 text-center text-muted">Nepodařilo se načíst aktuální zápasy.</li>`;
        resultsList.innerHTML = `<li class="p-4 text-center text-muted">Nepodařilo se načíst výsledky.</li>`;
    }
});