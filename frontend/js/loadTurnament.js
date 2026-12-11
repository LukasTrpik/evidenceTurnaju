let vsechnyTurnajeData = [];
let aktivniFiltry = [];
let aktivniHledani = "";
let uzivatelMaOpraneni = false;
let urlParametryAplikovany = false;

function normalizujHledani(text) {
    return String(text ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
}

async function maUzivatelOpraneni(...povoleneRole) {
    try {
        const response = await fetch(`${API_URL}/auth/me`, {
            credentials: "include",
        });

        if (!response.ok) return false;

        const data = await response.json();
        const role = data.data.uzivatel.role;

        return povoleneRole.includes(role);
    } catch (error) {
        console.error("Chyba při ověřování role:", error);
        return false;
    }
}

function getSportDesign(sportNazev) {
    const sport = (sportNazev || "").toLowerCase();

    let design = {
        bgClass: "sport-bg-default",
        silueta: "../css/img/silueta-ostatni.png",
        icon: `<img src="../css/img/ostatni.svg" alt="Ostatní" class="sport-card-icon">`,
        lokaceIcon: `<img src="../css/img/lokace.svg" alt="Lokace" class="lokace-icon">`,
    };

    if (sport.includes("fotbal")) {
        design.bgClass = "sport-bg-fotbal";
        design.silueta = "../css/img/silueta-fotbal.png";
        design.icon = `<img src="../css/img/fotbal.svg" alt="Fotbal" class="sport-card-icon">`;
    } else if (sport.includes("futsal")) {
        design.bgClass = "sport-bg-futsal";
        design.silueta = "../css/img/silueta-futsal.png";
        design.icon = `<img src="../css/img/fotbal.svg" alt="Futsal" class="sport-card-icon">`;
    } else if (sport.includes("basketbal")) {
        design.bgClass = "sport-bg-basketbal";
        design.silueta = "../css/img/silueta-basketbal.png";
        design.icon = `<img src="../css/img/basketbal.svg" alt="Basketbal" class="sport-card-icon">`;
    } else if (sport.includes("volejbal")) {
        design.bgClass = "sport-bg-volejbal";
        design.silueta = "../css/img/silueta-volejbal.png";
        design.icon = `<img src="../css/img/volejbal.svg" alt="Volejbal" class="sport-card-icon">`;
    } else if (sport.includes("nohejbal")) {
        design.bgClass = "sport-bg-nohejbal";
        design.silueta = "../css/img/silueta-nohejbal.png";
        design.icon = `<img src="../css/img/volejbal.svg" alt="Nohejbal" class="sport-card-icon">`;
    } else if (sport.includes("florbal")) {
        design.bgClass = "sport-bg-florbal";
        design.silueta = "../css/img/silueta-florbal.png";
        design.icon = `<img src="../css/img/florbal.svg" alt="Florbal" class="sport-card-icon">`;
    } else if (sport.includes("házená") || sport.includes("hazena")) {
        design.bgClass = "sport-bg-hazena";
        design.silueta = "../css/img/silueta-hazena.png";
        design.icon = `<img src="../css/img/hazena.svg" alt="Házená" class="sport-card-icon">`;
    } else if (sport.includes("ringo")) {
        design.bgClass = "sport-bg-ringo";
        design.silueta = "../css/img/silueta-ringo.png";
        design.icon = `<img src="../css/img/ringo.svg" alt="Ringo" class="sport-card-icon">`;
    } else if (sport.includes("tenis")) {
        design.bgClass = "sport-bg-tenis";
        design.silueta = "../css/img/silueta-tenis.png";
        design.icon = `<img src="../css/img/tenis.svg" alt="Tenis" class="sport-card-icon">`;
    }

    return design;
}

async function getVsechnyTurnaje() {
    const container = document.getElementById("turnajeList");
    const globalMsg = document.getElementById("globalMsg");

    try {
        uzivatelMaOpraneni = await maUzivatelOpraneni("UCITEL", "ADMIN");

        const headerBtn = document.getElementById("btnVytvoritTurnajHeader");
        if (headerBtn && uzivatelMaOpraneni) {
            headerBtn.classList.remove("d-none");
        }

        const response = await fetch(`${API_URL}/turnament`, {
            credentials: "include",
        });

        const data = await response.json();

        if (!response.ok) {
            container.innerHTML = "";
            if (globalMsg) {
                globalMsg.textContent = data.error || "Turnaje se nepodařilo načíst.";
                globalMsg.className = "text-danger fw-bold text-center mt-3";
            }
            return;
        }

        vsechnyTurnajeData = data.data.turnaje || [];

        if (vsechnyTurnajeData.length === 0) {
            container.innerHTML = `<div class="card border-0 shadow-sm p-5 text-center text-muted">Zatím nebyly vytvořeny žádné turnaje.</div>`;
            return;
        }

        const poprve = !urlParametryAplikovany;
        urlParametryAplikovany = true;

        const urlParams = new URLSearchParams(window.location.search);
        if (poprve) {
            const sportZUrl = (urlParams.get("sport") || "").toUpperCase();
            if (/^[A-Z_]+$/.test(sportZUrl)) aktivniFiltry = [sportZUrl];

            const dotazZUrl = (urlParams.get("q") || "").trim();
            if (dotazZUrl) aktivniHledani = dotazZUrl;
        }

        vykresliTurnaje();

        if (poprve) posunNaSekci(urlParams.get("stav"));

    } catch (error) {
        console.error("Chyba při načítání turnajů:", error);
        if (container) container.innerHTML = "";
        if (globalMsg) {
            globalMsg.textContent = "Nastala chyba při komunikaci se serverem.";
            globalMsg.className = "text-danger fw-bold text-center mt-3";
        }
    }
}

function posunNaSekci(stav) {
    const idSekce = {
        PROBIHA: "sekce-probihajici",
        PRIPRAVUJE_SE: "sekce-nadchazejici",
        DOKONCENO: "sekce-ukoncene",
    }[stav];
    const sekce = idSekce && document.getElementById(idSekce);
    if (!sekce) return;
    requestAnimationFrame(() => sekce.scrollIntoView({ behavior: "smooth", block: "start" }));
}

window.zmenFiltr = function(sport) {
    if (sport === "VSECHNY") {
        aktivniFiltry = [];
    } else {
        if (aktivniFiltry.includes(sport)) {
            aktivniFiltry = aktivniFiltry.filter(s => s !== sport);
        } else {
            aktivniFiltry.push(sport);
        }
    }
    vykresliTurnaje();
};

window.zrusitHledani = function() {
    aktivniHledani = "";
    const url = new URL(window.location.href);
    url.searchParams.delete("q");
    window.history.replaceState({}, "", url);
    vykresliTurnaje();
};

function vykresliTurnaje() {
    const container = document.getElementById("turnajeList");
    if (!container) return;

    const unikatniSporty = [...new Set(vsechnyTurnajeData.map(t => t.sport))];

    let html = `<div class="d-flex flex-nowrap flex-md-wrap overflow-x-auto filter-scroll-row gap-2 pb-2 mb-3">`;

    const btnVsechnyClass = aktivniFiltry.length === 0 ? "active" : "";
    html += `<button class="btn btn-filter-pill text-nowrap flex-shrink-0 ${btnVsechnyClass}" onclick="zmenFiltr('VSECHNY')">Všechny sporty</button>`;

    unikatniSporty.forEach(sport => {
        const sportFormat = sport.replaceAll("_", " ").toLowerCase();
        const nazev = sportFormat.charAt(0).toUpperCase() + sportFormat.slice(1);
        const jeAktivni = aktivniFiltry.includes(sport) ? "active" : "";

        html += `<button class="btn btn-filter-pill text-nowrap flex-shrink-0 ${jeAktivni}" onclick="zmenFiltr('${sport}')">${nazev}</button>`;
    });

    html += `</div>`;

    if (aktivniHledani) {
        const bezpecnyDotaz = aktivniHledani.replace(/</g, "&lt;").replace(/>/g, "&gt;");
        html += `
            <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 empty-state-box px-3 py-2 mb-4">
                <span class="small text-muted">Výsledky hledání: <strong class="text-main">„${bezpecnyDotaz}“</strong></span>
                <button type="button" class="btn btn-sm btn-outline-secondary py-0 px-2" onclick="zrusitHledani()">✕ Zrušit</button>
            </div>
        `;
    }

    let filtrovaneTurnaje = aktivniFiltry.length === 0
        ? vsechnyTurnajeData
        : vsechnyTurnajeData.filter(t => aktivniFiltry.includes(t.sport));

    if (aktivniHledani) {
        const slova = normalizujHledani(aktivniHledani).split(/\s+/).filter(Boolean);
        filtrovaneTurnaje = filtrovaneTurnaje.filter(t => {
            const seno = normalizujHledani(`${t.nazev} ${t.sport} ${t.lokace || ""}`);
            return slova.every(slovo => seno.includes(slovo));
        });
    }

    const probihajici = [];
    const nadchazejici = [];
    const ukoncene = [];

    filtrovaneTurnaje.forEach(turnaj => {
        if (turnaj.stav === "DOKONCENO" || turnaj.isFinished === true) {
            ukoncene.push(turnaj);
        } else if (turnaj.stav === "PROBIHA" || turnaj.isOngoing === true) {
            probihajici.push(turnaj);
        } else {
            nadchazejici.push(turnaj);
        }
    });

    probihajici.sort((a, b) => new Date(a.datum) - new Date(b.datum));
    nadchazejici.sort((a, b) => new Date(a.datum) - new Date(b.datum));
    ukoncene.sort((a, b) => new Date(b.datum) - new Date(a.datum));

    const dnes = new Date();
    dnes.setHours(0, 0, 0, 0);
    const zitra = new Date(dnes);
    zitra.setDate(dnes.getDate() + 1);

    const generovatKarty = (seznamTurnaju) => {
        let kartyHtml = `<div class="row row-cols-1 row-cols-md-2 g-3 g-md-4 mb-5">`;

        kartyHtml += seznamTurnaju.map(turnaj => {
            const turnajDatum = new Date(turnaj.datum);
            turnajDatum.setHours(0, 0, 0, 0);

            let zobrazenyTextData = turnajDatum.toLocaleDateString("cs-CZ");
            let barvaDataClass = "text-main";

            const jeDnes = turnajDatum.getTime() === dnes.getTime();
            const jeUkonceny = turnaj.stav === "DOKONCENO" || turnaj.isFinished === true;

            if (jeUkonceny) {
                zobrazenyTextData = "Ukončeno";
                barvaDataClass = "text-muted";
            } else if (jeDnes) {
                zobrazenyTextData = "Dnes";
                barvaDataClass = "text-danger fw-bold";
            } else if (turnajDatum.getTime() === zitra.getTime()) {
                zobrazenyTextData = "Zítra";
                barvaDataClass = "text-warning fw-bold";
            }

            const sportFormat = turnaj.sport.replaceAll("_", " ").toLowerCase();
            const sportNazev = sportFormat.charAt(0).toUpperCase() + sportFormat.slice(1);
            const typ = turnaj.typ === "SKUPINY_PLAYOFF" ? "Skupiny" : "Playoff";
            const lokace = turnaj.lokace ? turnaj.lokace : "Nespecifikováno";
            const pocetTymu = turnaj.tymy ? turnaj.tymy.length : (turnaj.pocetTymu ?? turnaj._count?.tymy ?? "?");

            const style = getSportDesign(turnaj.sport);

            const vitezObj = turnaj.vitez || turnaj.winner || turnaj.poradi?.[0]?.tym || turnaj.poradi?.[0];
            const vitezNazev = typeof vitezObj === "string"
                ? vitezObj
                : (vitezObj?.nazev || turnaj.vitezNazev || null);

            let tlacitkaHtml = "";

            if (jeUkonceny) {
                const vitezBadge = vitezNazev
                    ? `<div class="d-flex align-items-center gap-2 flex-grow-1 min-w-0">
                           <img src="../css/img/trofej.svg" alt="Vítěz" class="flex-shrink-0" style="width: 18px; height: 18px;">
                           <span class="small fw-bold text-main text-truncate" title="Vítěz: ${vitezNazev}">Vítěz: ${vitezNazev}</span>
                       </div>`
                    : `<span class="text-muted small flex-grow-1 fst-italic py-1 ${uzivatelMaOpraneni ? "" : "text-center"}">Turnaj je uzavřen</span>`;

                const smazatBtn = uzivatelMaOpraneni
                    ? `<div class="border-start ps-2 ms-1 d-flex align-items-center">
                           <button class="btn btn-action-delete"
                                   onclick="event.stopPropagation(); otevritModalSmazat('${turnaj.id}')" title="Smazat turnaj">
                               <img src="../css/img/bin.svg" alt="Smazat" class="action-svg-icon">
                           </button>
                       </div>`
                    : "";

                tlacitkaHtml = `
                    <div class="card-footer border-top-0 pt-0 pb-3 px-3 bg-transparent">
                        <div class="d-flex gap-2 align-items-center">
                            ${vitezBadge}
                            ${smazatBtn}
                        </div>
                    </div>
                `;
            } else if (uzivatelMaOpraneni) {
                let hlavniTlacitko = "";

                if (turnaj.stav === "PROBIHA" || turnaj.isOngoing === true) {
                    hlavniTlacitko = `
                        <button class="btn btn-danger btn-sm flex-grow-1 py-2 fw-bold"
                                onclick="event.stopPropagation(); otevritModalUkoncit('${turnaj.id}')">
                            Ukončit turnaj
                        </button>`;
                } else if (jeDnes) {
                    hlavniTlacitko = `
                        <button class="btn btn-success-custom btn-sm flex-grow-1 py-2 fw-bold"
                                onclick="event.stopPropagation(); otevritModalZahajit('${turnaj.id}')">
                            Zahájit turnaj
                        </button>`;
                } else {
                    hlavniTlacitko = `
                        <div class="flex-grow-1 d-flex" onclick="event.stopPropagation();" ontouchstart="event.stopPropagation();" title="Turnaj lze zahájit pouze v den jeho konání">
                            <button type="button" class="btn btn-start-disabled btn-sm w-100 py-2 fw-semibold" disabled>
                                Zahájit turnaj
                            </button>
                        </div>`;
                }

                const jeProbiehajici = turnaj.stav === "PROBIHA";
                const upravitTlacitko = (jeUkonceny || jeProbiehajici) ? "" : `
                    <button class="btn btn-action-edit"
                            onclick="event.stopPropagation(); upravitTurnaj('${turnaj.id}')" title="Upravit turnaj">
                        <img src="../css/img/pen.svg" alt="Upravit" class="action-svg-icon">
                    </button>
                `;

                tlacitkaHtml = `
                    <div class="card-footer border-top-0 pt-0 pb-3 px-3 bg-transparent">
                        <div class="d-flex gap-2 align-items-center">
                            ${hlavniTlacitko}
                            ${upravitTlacitko}
                            <div class="border-start ps-2 ms-1 d-flex align-items-center">
                                <button class="btn btn-action-delete"
                                        onclick="event.stopPropagation(); otevritModalSmazat('${turnaj.id}')" title="Smazat turnaj">
                                    <img src="../css/img/bin.svg" alt="Smazat" class="action-svg-icon">
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            }

            return `
                <div class="col">
                    <div class="card h-100 turnaj-card border-0 shadow-sm" onclick="window.location.href='turnaj-detail.html?id=${turnaj.id}'">

                        <div class="sport-header-banner ${style.bgClass}">
                            <img src="${style.silueta}" alt="" class="sport-silueta-img">
                            <div class="sport-icon-box">
                                ${style.icon}
                            </div>
                            <span class="badge sport-badge-tag">
                                ${sportNazev}
                            </span>
                        </div>

                        <div class="card-body p-3 pb-2">
                            <h3 class="h5 card-title fw-bold mb-1 text-truncate text-main" title="${turnaj.nazev}">
                                ${turnaj.nazev}
                            </h3>
                            <div class="text-muted small d-flex align-items-center gap-1">
                                ${style.lokaceIcon}
                                <span class="text-truncate">${lokace}</span>
                            </div>
                        </div>

                        <div class="card-footer border-top border-bottom p-0 bg-transparent mb-2">
                            <div class="row text-center m-0 align-items-center py-2">
                                <div class="col-5 border-end">
                                    <div class="fw-bold ${barvaDataClass} small">${zobrazenyTextData}</div>
                                    <div class="text-muted text-uppercase card-meta-label">Datum</div>
                                </div>
                                <div class="col-4 border-end">
                                    <div class="fw-bold text-main small">${typ}</div>
                                    <div class="text-muted text-uppercase card-meta-label">Typ</div>
                                </div>
                                <div class="col-3">
                                    <div class="fw-bold text-main small">${pocetTymu}</div>
                                    <div class="text-muted text-uppercase card-meta-label">Týmů</div>
                                </div>
                            </div>
                        </div>

                        ${tlacitkaHtml}
                    </div>
                </div>
            `;
        }).join("");

        kartyHtml += `</div>`;
        return kartyHtml;
    };

    html += `
        <div id="sekce-probihajici" class="turnaje-sekce d-flex align-items-center justify-content-between mb-3 mt-2">
            <h2 class="h4 fw-bold text-main mb-0 d-flex align-items-center gap-2">
                <span class="live-dot"></span>
                Právě probíhající
            </h2>
            <span class="badge bg-danger bg-opacity-10 text-danger rounded-pill px-3 py-2 fw-bold">${probihajici.length}</span>
        </div>
    `;

    if (probihajici.length > 0) {
        html += generovatKarty(probihajici);
    } else {
        html += `
            <div class="p-3 px-4 mb-4 d-flex align-items-center gap-3 empty-state-box">
                <img src="../css/img/trofej.svg" alt="Trofej" class="opacity-50 flex-shrink-0" style="width: 28px; height: 28px;">
                <div>
                    <h3 class="h6 fw-bold text-main mb-0">Zatím se nic nehraje</h3>
                    <p class="text-muted small mb-0">Momentálně neprobíhají žádné turnaje s tímto filtrem.</p>
                </div>
            </div>
        `;
    }

    html += `
        <div id="sekce-nadchazejici" class="turnaje-sekce d-flex align-items-center justify-content-between mb-3">
            <h2 class="h4 fw-bold text-main mb-0">Nadcházející turnaje</h2>
            <span class="badge bg-primary bg-opacity-10 text-primary rounded-pill px-3 py-2 fw-bold">${nadchazejici.length}</span>
        </div>
    `;

    if (nadchazejici.length > 0) {
        html += generovatKarty(nadchazejici);
    } else {
        html += `
            <div class="p-4 mb-4 text-center empty-state-box">
                <div class="text-muted mb-2 opacity-50">
                   <img src="../css/img/trofej.svg" alt="Trofej" class="empty-state-icon">
                </div>
                <h3 class="h6 fw-bold text-main mb-1">Prázdný kalendář</h3>
                <p class="text-muted small mb-0">V tuto chvíli neplánujeme žádné nadcházející turnaje.</p>
            </div>
        `;
    }

    html += `
        <div id="sekce-ukoncene" class="turnaje-sekce d-flex align-items-center justify-content-between mb-3 pt-3 border-top border-subtle">
            <h2 class="h4 fw-bold text-main mb-0">Ukončené turnaje</h2>
            <span class="badge bg-secondary bg-opacity-10 text-secondary rounded-pill px-3 py-2 fw-bold">${ukoncene.length}</span>
        </div>
    `;

    if (ukoncene.length > 0) {
        html += generovatKarty(ukoncene);
    } else {
        html += `
            <div class="p-4 mb-4 text-center empty-state-box">
                <div class="text-muted mb-2 opacity-50">
                   <img src="../css/img/trofej.svg" alt="Trofej" class="empty-state-icon">
                </div>
                <h3 class="h6 fw-bold text-main mb-1">Žádná historie</h3>
                <p class="text-muted small mb-0">Zatím nebyly ukončeny žádné turnaje.</p>
            </div>
        `;
    }

    container.innerHTML = html;
}

getVsechnyTurnaje();

let vybranyTurnajId = null;
let aktivniModal = null;

window.otevritModalZahajit = function(id) {
    vybranyTurnajId = id;
    aktivniModal = new bootstrap.Modal(document.getElementById('zahajitModal'));
    aktivniModal.show();
};

window.otevritModalUkoncit = function(id) {
    vybranyTurnajId = id;
    aktivniModal = new bootstrap.Modal(document.getElementById('ukoncitModal'));
    aktivniModal.show();
};

window.otevritModalSmazat = function(id) {
    vybranyTurnajId = id;
    aktivniModal = new bootstrap.Modal(document.getElementById('smazatModal'));
    aktivniModal.show();
};

window.upravitTurnaj = function(id) {
    window.location.href = `upravit-turnaj.html?id=${id}`;
};

const btnSmazani = document.getElementById('btnPotvrditSmazani');
if (btnSmazani) {
    btnSmazani.addEventListener('click', async function() {
        if (!vybranyTurnajId) return;
        try {
            const response = await fetch(`${API_URL}/turnament/${vybranyTurnajId}`, {
                method: 'DELETE',
                credentials: 'include'
            });

            if (!response.ok) {
                const data = await response.json();
                if (typeof ukazGlobalniToast === "function") {
                    ukazGlobalniToast(data.error || "Turnaj se nepodařilo smazat.", "danger");
                }
                return;
            }

            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Turnaj byl úspěšně smazán.", "success");
            }

            aktivniModal.hide();
            getVsechnyTurnaje();
        } catch (error) {
            console.error("Chyba při mazání turnaje:", error);
            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Nastala chyba při komunikaci se serverem.", "danger");
            }
        }
    });
}

document.getElementById('btnPotvrditZahajeni')?.addEventListener('click', async function() {
    if (!vybranyTurnajId) return;

    try {
        const response = await fetch(`${API_URL}/turnament/${vybranyTurnajId}/start`, {
            method: 'PUT',
            credentials: 'include'
        });

        const data = await response.json();

        if (!response.ok) {
            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast(data.error || "Turnaj se nepodařilo zahájit.", "danger");
            }
            return;
        }

        if (typeof ukazGlobalniToast === "function") {
            ukazGlobalniToast("Turnaj byl úspěšně zahájen.", "success");
        }

        aktivniModal.hide();
        getVsechnyTurnaje();
    } catch (error) {
        console.error("Chyba při zahajování turnaje:", error);
        if (typeof ukazGlobalniToast === "function") {
            ukazGlobalniToast("Nastala chyba při komunikaci se serverem.", "danger");
        }
    }
});

document.getElementById('btnPotvrditUkonceni')?.addEventListener('click', async function() {
    if (!vybranyTurnajId) return;

    try {
        const response = await fetch(`${API_URL}/turnament/${vybranyTurnajId}/end`, {
            method: 'PUT',
            credentials: 'include'
        });

        const data = await response.json();

        if (!response.ok) {
            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast(data.error || "Turnaj se nepodařilo ukončit.", "danger");
            }
            return;
        }

        if (typeof ukazGlobalniToast === "function") {
            ukazGlobalniToast("Turnaj byl úspěšně ukončen.", "success");
        }

        aktivniModal.hide();
        getVsechnyTurnaje();

    } catch (error) {
        console.error("Chyba při ukončování turnaje:", error);
        if (typeof ukazGlobalniToast === "function") {
            ukazGlobalniToast("Nastala chyba při komunikaci se serverem.", "danger");
        }
    }
});