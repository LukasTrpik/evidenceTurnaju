import { initGalerie } from "./galerie.js";

let uzivatelMaOpraneniAdmin = false;
let timerInterval = null;
const skoreRequestLock = new Set();

window.vybranyZapasId = null;
window.vybranySetCislo = null;

window.vybranyZapasIdProCas = null;
window.aktualniDatumTurnaje = null;
let posledniNastavenyCas = null;

function escapeHtml(text) {
    if (text === null || text === undefined) return "";
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function pridejMinutyKCasu(casHHMM, minutyNavic) {
    const [h, m] = casHHMM.split(":").map(Number);
    const celkemMinut = (h * 60 + m + minutyNavic) % (24 * 60);
    const noveH = String(Math.floor(celkemMinut / 60)).padStart(2, "0");
    const noveM = String(celkemMinut % 60).padStart(2, "0");
    return `${noveH}:${noveM}`;
}

window.otvoritZmenuCasuJS = function(zapasId, stavajiciCasFormatovany) {
    window.vybranyZapasIdProCas = zapasId;
    const inputCas = document.getElementById("inputCasZapasu");

    if (stavajiciCasFormatovany && stavajiciCasFormatovany !== "Plánováno") {
        inputCas.value = stavajiciCasFormatovany;
    } else if (posledniNastavenyCas) {
        inputCas.value = pridejMinutyKCasu(posledniNastavenyCas, 15);
    } else {
        inputCas.value = "";
    }

    const modal = new bootstrap.Modal(document.getElementById('nastavitCasZapasuModal'));
    modal.show();
    setTimeout(() => inputCas?.focus(), 200);
};

document.getElementById("casQuickPresets")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-posun]");
    if (!btn) return;
    const posun = parseInt(btn.dataset.posun, 10);
    const inputCas = document.getElementById("inputCasZapasu");
    if (!inputCas) return;

    let zaklad = inputCas.value || posledniNastavenyCas;
    if (!zaklad) {
        const ted = new Date();
        const zaokrouhleneMinuty = Math.ceil(ted.getMinutes() / 5) * 5;
        ted.setMinutes(zaokrouhleneMinuty, 0, 0);
        zaklad = `${String(ted.getHours()).padStart(2, "0")}:${String(ted.getMinutes()).padStart(2, "0")}`;
        inputCas.value = zaklad;
    } else {
        inputCas.value = pridejMinutyKCasu(zaklad, posun);
    }
});

document.getElementById("btnVymazatCasZapasu")?.addEventListener("click", () => {
    const inputCas = document.getElementById("inputCasZapasu");
    if (inputCas) inputCas.value = "";
    document.getElementById("btnUlozitCasZapasu")?.click();
});

document.getElementById("inputCasZapasu")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        e.preventDefault();
        document.getElementById("btnUlozitCasZapasu")?.click();
    }
});

document.getElementById("btnUlozitCasZapasu")?.addEventListener("click", async () => {
    if (!window.vybranyZapasIdProCas) return;

    const casHodnota = document.getElementById("inputCasZapasu").value;
    let isoDatumCas = null;

    if (casHodnota && window.aktualniDatumTurnaje) {
        const [hodiny, minuty] = casHodnota.split(":");
        const d = new Date(window.aktualniDatumTurnaje);
        d.setHours(parseInt(hodiny, 10), parseInt(minuty, 10), 0, 0);
        isoDatumCas = d.toISOString();
    }

    const btn = document.getElementById("btnUlozitCasZapasu");
    btn.disabled = true;

    try {
        const response = await fetch(`${API_URL}/match/update-time/${window.vybranyZapasIdProCas}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ casZapasu: isoDatumCas })
        });

        if (response.ok) {
            if (casHodnota) {
                posledniNastavenyCas = casHodnota;
            }
            bootstrap.Modal.getInstance(document.getElementById('nastavitCasZapasuModal'))?.hide();
            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast(casHodnota ? `Čas zápasu nastaven na ${casHodnota}.` : "Plánovaný čas zápasu byl zrušen.", "success");
            }
            nactiDetail();
        } else {
            const data = await response.json();
            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast(data.error || "Nepodařilo se uložit čas.", "danger");
            }
        }
    } catch (error) {
        console.error("Chyba při změně času zápasu:", error);
        if (typeof ukazGlobalniToast === "function") {
            ukazGlobalniToast("Nepodařilo se připojit k serveru.", "danger");
        }
    } finally {
        btn.disabled = false;
    }
});

window.zahajitZapasJS = function(zapasId) {
    window.vybranyZapasId = zapasId;
    const modal = new bootstrap.Modal(document.getElementById('zahajitZapasModal'));
    modal.show();
};

document.getElementById('btnPotvrditZahajeniZapasu')?.addEventListener('click', async function() {
    if (!window.vybranyZapasId) return;
    const btn = this;
    btn.disabled = true;

    try {
        const response = await fetch(`${API_URL}/match/begin-match/${window.vybranyZapasId}`, {
            method: 'PUT',
            credentials: 'include'
        });
        if (response.ok) {
            if (typeof ukazGlobalniToast === "function") ukazGlobalniToast("Zápas byl zahájen.", "success");
            nactiDetail();
            bootstrap.Modal.getInstance(document.getElementById('zahajitZapasModal'))?.hide();
        } else {
            const data = await response.json();
            if (typeof ukazGlobalniToast === "function") ukazGlobalniToast(data.error || "Nepodařilo se zahájit zápas.", "danger");
        }
    } catch (error) {
        console.error("Chyba:", error);
        if (typeof ukazGlobalniToast === "function") ukazGlobalniToast("Nepodařilo se připojit k serveru.", "danger");
    } finally {
        btn.disabled = false;
    }
});

window.ukoncitZapasJS = function(zapasId, jePlayoff, skore1, skore2, maNeuzavrenySet = false) {
    if (maNeuzavrenySet) {
        if (typeof ukazGlobalniToast === "function") {
            ukazGlobalniToast("Nejprve ukončete rozehraný set nebo gem, až poté ukončete celý zápas.", "warning");
        }
        return;
    }

    if (jePlayoff && (skore1 === skore2)) {
        if (typeof ukazGlobalniToast === "function") {
            ukazGlobalniToast("Zápas Play-off nesmí skončit remízou! Přidejte rozhodující bod nebo set.", "warning");
        }
        return;
    }
    window.vybranyZapasId = zapasId;
    const modal = new bootstrap.Modal(document.getElementById('ukoncitZapasModal'));
    modal.show();
};

document.getElementById('btnPotvrditUkonceniZapasu')?.addEventListener('click', async function() {
    if (!window.vybranyZapasId) return;
    const btn = this;
    btn.disabled = true;

    try {
        const response = await fetch(`${API_URL}/match/end-match/${window.vybranyZapasId}`, {
            method: 'PUT',
            credentials: 'include'
        });
        if (response.ok) {
            if (typeof ukazGlobalniToast === "function") ukazGlobalniToast("Zápas byl ukončen a výsledek zapsán.", "success");
            nactiDetail();
            bootstrap.Modal.getInstance(document.getElementById('ukoncitZapasModal'))?.hide();
        } else {
            const data = await response.json();
            if (typeof ukazGlobalniToast === "function") ukazGlobalniToast(data.error || "Nepodařilo se ukončit zápas.", "danger");
        }
    } catch (error) {
        console.error("Chyba:", error);
        if (typeof ukazGlobalniToast === "function") ukazGlobalniToast("Nepodařilo se připojit k serveru.", "danger");
    } finally {
        btn.disabled = false;
    }
});

window.zadatSetJS = function(zapasId, cisloSetu) {
    window.vybranyZapasId = zapasId;
    window.vybranySetCislo = cisloSetu;

    document.getElementById('zadatSetTitle').textContent = `Zápis ${cisloSetu}. setu`;
    const input = document.getElementById('inputSkoreSetu');
    input.value = "";

    const modal = new bootstrap.Modal(document.getElementById('zadatSetModal'));
    modal.show();
    setTimeout(() => input?.focus(), 200);
};

document.getElementById('inputSkoreSetu')?.addEventListener('keydown', (e) => {
    if (e.key === "Enter") {
        e.preventDefault();
        document.getElementById('btnPotvrditSet')?.click();
    }
});

document.getElementById('btnPotvrditSet')?.addEventListener('click', async function() {
    if (!window.vybranyZapasId || !window.vybranySetCislo) return;

    const vysledek = document.getElementById('inputSkoreSetu').value.trim();
    const match = vysledek.match(/^(\d+)[^\d]+(\d+)$/);

    if (!match) {
        if (typeof ukazGlobalniToast === "function") {
            ukazGlobalniToast("Neplatný formát! Zadejte skóre ve formátu např. 25:20.", "warning");
        }
        return;
    }

    const setSkore1 = parseInt(match[1], 10);
    const setSkore2 = parseInt(match[2], 10);

    if (setSkore1 === setSkore2) {
        if (typeof ukazGlobalniToast === "function") {
            ukazGlobalniToast("Set nesmí skončit remízou!", "warning");
        }
        return;
    }

    const btn = this;
    btn.disabled = true;

    try {
        const response = await fetch(`${API_URL}/match/add-set/${window.vybranyZapasId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
                cislo: window.vybranySetCislo,
                skore1: setSkore1,
                skore2: setSkore2
            })
        });

        if (response.ok) {
            if (typeof ukazGlobalniToast === "function") ukazGlobalniToast("Výsledek setu byl uložen.", "success");
            nactiDetail();
            bootstrap.Modal.getInstance(document.getElementById('zadatSetModal'))?.hide();
        } else {
            const data = await response.json();
            if (typeof ukazGlobalniToast === "function") ukazGlobalniToast(data.error || "Nepodařilo se uložit set.", "danger");
        }
    } catch (error) {
        console.error("Chyba:", error);
        if (typeof ukazGlobalniToast === "function") ukazGlobalniToast("Nepodařilo se připojit k serveru.", "danger");
    } finally {
        btn.disabled = false;
    }
});

window.ukoncitSetJS = function(zapasId) {
    window.vybranyZapasId = zapasId;
    const modal = new bootstrap.Modal(document.getElementById('ukoncitSetModal'));
    modal.show();
};

document.getElementById('btnPotvrditUkonceniSetu')?.addEventListener('click', async function() {
    if (!window.vybranyZapasId) return;
    const btn = this;
    btn.disabled = true;

    try {
        const response = await fetch(`${API_URL}/match/finish-set/${window.vybranyZapasId}`, {
            method: 'POST',
            credentials: 'include'
        });

        if (response.ok) {
            if (typeof ukazGlobalniToast === "function") ukazGlobalniToast("Set byl ukončen.", "success");
            nactiDetail();
            bootstrap.Modal.getInstance(document.getElementById('ukoncitSetModal'))?.hide();
        } else {
            const data = await response.json();
            if (typeof ukazGlobalniToast === "function") ukazGlobalniToast(data.error || "Set nelze ukončit (nesmí skončit remízou).", "danger");
        }
    } catch (error) {
        console.error("Chyba:", error);
        if (typeof ukazGlobalniToast === "function") ukazGlobalniToast("Nepodařilo se připojit k serveru.", "danger");
    } finally {
        btn.disabled = false;
    }
});

window.upravitSkoreJS = async function(zapasId, tymCislo, akce, hodnota = 1) {
    if (skoreRequestLock.has(zapasId)) return;
    skoreRequestLock.add(zapasId);

    try {
        const response = await fetch(`${API_URL}/match/update-score/${zapasId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ tym: tymCislo, akce: akce, hodnota: hodnota })
        });

        if (response.ok) {
            const result = await response.json();
            if (result.data && result.data.zapas) {
                aktualizujSkoreVDomu(result.data.zapas);
            }
            nactiDetail();
        } else {
            const data = await response.json();
            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast(data.error || "Nepodařilo se upravit skóre.", "danger");
            }
        }
    } catch (error) {
        console.error("Chyba:", error);
    } finally {
        skoreRequestLock.delete(zapasId);
    }
};

window.upravitBodSetyJS = async function(zapasId, tymCislo, akce) {
    if (skoreRequestLock.has(zapasId)) return;
    skoreRequestLock.add(zapasId);

    try {
        const response = await fetch(`${API_URL}/match/update-set-point/${zapasId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ tym: tymCislo, akce: akce })
        });

        if (response.ok) {
            const result = await response.json();
            if (result.data && result.data.zapas) {
                aktualizujSkoreVDomu(result.data.zapas);
            }
            nactiDetail();
        } else {
            const data = await response.json();
            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast(data.error || "Nepodařilo se upravit body setu.", "danger");
            }
        }
    } catch (error) {
        console.error("Chyba:", error);
    } finally {
        skoreRequestLock.delete(zapasId);
    }
};

function aktualizujSkoreVDomu(zapas) {
    const zapasElement = document.getElementById(`zapas-${zapas.id}`);
    if (!zapasElement) return;

    const skore1El = zapasElement.querySelector('.skore-val-1');
    const skore2El = zapasElement.querySelector('.skore-val-2');
    if (skore1El && skore2El) {
        skore1El.textContent = zapas.skore1 ?? 0;
        skore2El.textContent = zapas.skore2 ?? 0;
    }
}

function prevedTenisoveSkore(body1, body2) {
    if (body1 >= 3 && body2 >= 3) {
        if (body1 === body2) return ["40", "40"];
        if (body1 > body2) return ["A", "40"];
        if (body2 > body1) return ["40", "A"];
    }
    const bodyMap = ["0", "15", "30", "40"];
    return [
        body1 < 4 ? bodyMap[body1] : body1,
        body2 < 4 ? bodyMap[body2] : body2
    ];
}

const NAZVY_FAZI = {
    SKUPINOVA: "Skupinová fáze",
    OSMIFINALE: "Osmifinále",
    CTVRTFINALE: "Čtvrtfinále",
    SEMIFINALE: "Semifinále",
    FINALE: "Finále",
    O_TRETI_MISTO: "Zápas o 3. místo",
};

const KOLA_PLAYOFF = ["OSMIFINALE", "CTVRTFINALE", "SEMIFINALE", "FINALE"];

function zobrazChybu(text) {
    const errorMsg = document.getElementById("errorMessage");
    if (errorMsg) {
        errorMsg.textContent = text;
        errorMsg.classList.remove("d-none");
    }
}

async function nactiDetail() {
    const params = new URLSearchParams(window.location.search);
    const turnajId = params.get("id");

    if (!turnajId) {
        zobrazChybu("Chybí ID turnaje v URL adrese.");
        return;
    }

    try {
        uzivatelMaOpraneniAdmin = await maUzivatelOpraneni("ADMIN", "UCITEL");

        if (uzivatelMaOpraneniAdmin) {
            await nactiSeznamRozhodcich();
        }
        const response = await fetch(`${API_URL}/turnament/${turnajId}`, {
            credentials: "include",
        });

        const result = await response.json();

        if (!response.ok) {
            zobrazChybu(result.error || "Turnaj se nepodařilo načíst.");
            return;
        }

        const turnaj = result.data.turnaj;
        const mapaTymu = new Map(turnaj.tymy.map((t) => [t.id, t]));
        window.aktualniDatumTurnaje = turnaj.datum;

        vykresliHlavicku(turnaj);
        vykresliTymy(turnaj.tymy);
        vykresliZapasy(turnaj.faze, mapaTymu, turnaj);
        vykresliSkupiny(turnaj, mapaTymu);
        vykresliPlayoff(turnaj, mapaTymu);
        seradSekcePrehledu(turnaj);
        vykresliUmisteni(turnaj, mapaTymu);
        vykreslitInformace(turnaj, uzivatelMaOpraneniAdmin);
        initGalerie(turnajId, uzivatelMaOpraneniAdmin);

        spustitCasomiry();
        posledniStavJson = JSON.stringify({ stav: turnaj.stav, faze: turnaj.faze });
        spustitLivePolling(turnaj);

    } catch (error) {
        console.error("Chyba při načítání detailu:", error);
        zobrazChybu("Nastala chyba při komunikaci se serverem.");
    }
}

let livePollingInterval = null;
let posledniStavJson = "";

function spustitLivePolling(turnaj) {
    if (livePollingInterval) clearInterval(livePollingInterval);
    if (turnaj.stav !== "PROBIHA") return;

    livePollingInterval = setInterval(async () => {
        if (document.hidden || document.querySelector(".modal.show")) return;
        if (document.activeElement && document.activeElement.classList.contains("clean-referee-select")) return;
        if (skoreRequestLock.size > 0) return;

        const turnajId = new URLSearchParams(window.location.search).get("id");
        if (!turnajId) return;

        try {
            const response = await fetch(`${API_URL}/turnament/${turnajId}`, {
                credentials: "include",
            });
            if (!response.ok) return;

            const result = await response.json();
            const novyTurnaj = result.data.turnaj;

            const novyHash = JSON.stringify({
                stav: novyTurnaj.stav,
                faze: novyTurnaj.faze
            });

            if (novyHash === posledniStavJson) return;
            posledniStavJson = novyHash;

            const mapaTymu = new Map(novyTurnaj.tymy.map((t) => [t.id, t]));

            vykresliHlavicku(novyTurnaj);
            vykresliZapasy(novyTurnaj.faze, mapaTymu, novyTurnaj);
            vykresliSkupiny(novyTurnaj, mapaTymu);
            vykresliPlayoff(novyTurnaj, mapaTymu);
            seradSekcePrehledu(novyTurnaj);
            vykresliUmisteni(novyTurnaj, mapaTymu);
            aktualizujCasomiry();

            if (novyTurnaj.stav !== "PROBIHA") {
                clearInterval(livePollingInterval);
            }
        } catch (err) {
          
        }
    }, 5000);
}

document.addEventListener("DOMContentLoaded", nactiDetail);

function formatSport(sport) {
    const text = (sport || "").replaceAll("_", " ").toLowerCase();
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : "Sport";
}

function nazevTymu(tymObj, tymId, mapaTymu) {
    if (tymObj && tymObj.nazev) {
        return tymObj.nazev;
    }
    if (tymId && mapaTymu.has(tymId)) {
        return mapaTymu.get(tymId).nazev;
    }
    return "TBD";
}

function skoreText(hodnota, zapas) {
    if (hodnota !== null && hodnota !== undefined) {
        return hodnota;
    }
    if (zapas.stav === "LIVE" || zapas.stav === "DOKONCENO") {
        return 0;
    }
    return "–";
}

function vitezPorazeny(zapas) {
    if (!zapas || zapas.stav !== "DOKONCENO" || !zapas.tym1Id || !zapas.tym2Id) {
        return null;
    }
    const s1 = zapas.skore1 ?? 0;
    const s2 = zapas.skore2 ?? 0;
    if (s1 === s2) return null;

    return s1 > s2
        ? { vitez: zapas.tym1Id, porazeny: zapas.tym2Id }
        : { vitez: zapas.tym2Id, porazeny: zapas.tym1Id };
}

function vykresliHlavicku(turnaj) {
    document.getElementById("dNazev").textContent = turnaj.nazev;
    document.getElementById("dSport").textContent = formatSport(turnaj.sport);

    if (turnaj.datum) {
        const datum = new Date(turnaj.datum);
        document.getElementById("dDatum").textContent = datum.toLocaleDateString("cs-CZ");
    }

    const lokace = document.getElementById("dLokace");
    if (lokace) {
        lokace.textContent = turnaj.lokace || "Nespecifikováno";
    }

    const stavOdznak = document.getElementById("dStav");
    if (turnaj.stav === "DOKONCENO") {
        stavOdznak.textContent = "Ukončeno";
        stavOdznak.className = "badge bg-secondary";
    } else if (turnaj.stav === "PROBIHA") {
        stavOdznak.textContent = "Právě probíhá";
        stavOdznak.className = "badge bg-danger shadow-sm";
    } else {
        stavOdznak.textContent = "Nadcházející";
        stavOdznak.className = "badge bg-primary bg-opacity-10 text-primary border border-primary-subtle";
    }

    const btnUpravitTurnaj = document.getElementById("btnUpravitTurnajHeader");
    if (btnUpravitTurnaj) {
        if (uzivatelMaOpraneniAdmin && turnaj.stav !== "PROBIHA" && turnaj.stav !== "DOKONCENO") {
            btnUpravitTurnaj.href = `upravit-turnaj.html?id=${encodeURIComponent(turnaj.id)}`;
            btnUpravitTurnaj.classList.remove("d-none");
            btnUpravitTurnaj.classList.add("d-inline-flex");
        } else {
            btnUpravitTurnaj.classList.add("d-none");
            btnUpravitTurnaj.classList.remove("d-inline-flex");
        }
    }
}

function seradSekcePrehledu(turnaj) {
    const obal = document.getElementById("overviewSections");
    const playoffSec = document.getElementById("playoffSection");
    const tretiSec = document.getElementById("thirdPlaceContainerWrapper");
    const groupsSec = document.getElementById("groupsWrapper");
    if (!obal || !playoffSec || !tretiSec || !groupsSec) return;

    const faze = turnaj.faze || [];
    const playoffZacalo = KOLA_PLAYOFF.some(typ =>
        faze.some(f => f.typ === typ && f.zapasy && f.zapasy.some(z => z.tym1Id || z.tym2Id))
    );

    if (turnaj.typ === "SKUPINY_PLAYOFF" && !playoffZacalo) {
        obal.append(groupsSec, playoffSec, tretiSec);
    } else {
        obal.append(playoffSec, tretiSec, groupsSec);
    }
}

function vykresliTymy(tymy) {
    const teamsGrid = document.getElementById("teamsGrid");
    const pocetTymu = document.getElementById("dPocetTymu");
    if (pocetTymu) {
        pocetTymu.textContent = tymy ? tymy.length : 0;
    }

    if (!tymy || tymy.length === 0) {
        teamsGrid.innerHTML = `<div class="col-12 text-center text-muted py-4">Turnaj zatím nemá žádné týmy.</div>`;
        return;
    }

    teamsGrid.innerHTML = tymy.map((tym, i) => {
        const soupiska = tym.soupiska && tym.soupiska.length
            ? tym.soupiska.map((hrac) => `
                <div class="text-truncate small py-1 border-bottom border-subtle">
                    ${hrac.cislo ? `<span class="badge bg-secondary me-1">#${escapeHtml(hrac.cislo)}</span>` : ""}${escapeHtml(hrac.jmeno)} ${escapeHtml(hrac.prijmeni)}
                </div>`).join("")
            : `<div class="text-muted small fst-italic">Bez zadané soupisky</div>`;

        return `
            <div class="col">
                <details class="tym-karta card border-0 shadow-sm p-3">
                    <summary class="d-flex align-items-center justify-content-between cursor-pointer">
                        <div class="d-flex align-items-center gap-2 text-truncate">
                            <span class="badge bg-primary rounded-pill">#${i + 1}</span>
                            <span class="fw-bold text-main text-truncate">${escapeHtml(tym.nazev)}</span>
                        </div>
                        <small class="text-muted text-nowrap">${escapeHtml(tym.trida || "")}</small>
                    </summary>
                    <div class="tym-soupiska mt-3 pt-2 border-top">${soupiska}</div>
                </details>
            </div>`;
    }).join("");
}

function radZapasy(zapasy) {
    const stavPriorita = {
        LIVE: 1,
        PRIPRAVENO: 2,
        DOKONCENO: 3
    };

    return [...zapasy].sort((a, b) => {
        const pA = stavPriorita[a.stav] || 2;
        const pB = stavPriorita[b.stav] || 2;
        if (pA !== pB) return pA - pB;

        if (a.kolo !== undefined && b.kolo !== undefined && a.kolo !== b.kolo) {
            return a.kolo - b.kolo;
        }

        if (a.casZapasu && b.casZapasu) {
            const casRozdil = new Date(a.casZapasu) - new Date(b.casZapasu);
            if (casRozdil !== 0) return casRozdil;
        }

        return String(a.id).localeCompare(String(b.id));
    });
}

function zapasRadek(zapas, mapaTymu, turnaj, hrajiciTymy, fazeTyp) {
    const n1 = escapeHtml(nazevTymu(zapas.tym1, zapas.tym1Id, mapaTymu));
    const n2 = escapeHtml(nazevTymu(zapas.tym2, zapas.tym2Id, mapaTymu));
    const sport = (turnaj.sport || "").toUpperCase();
    const jeSetovy = sport === "VOLEJBAL" || sport === "NOHEJBAL" || sport === "TENIS";

    let statusTop = "";
    let body1 = skoreText(zapas.skore1, zapas);
    let body2 = skoreText(zapas.skore2, zapas);
    let infoSetyTop = "";
    let maNeuzavrenySet = false;

    let skore1StyleClass = "score-val-neutral";
    let skore2StyleClass = "score-val-neutral";

    if (zapas.stav === "DOKONCENO") {
        const s1 = zapas.skore1 ?? 0;
        const s2 = zapas.skore2 ?? 0;

        if (s1 > s2) {
            skore1StyleClass = "score-val-winner";
            skore2StyleClass = "score-val-loser";
        } else if (s2 > s1) {
            skore2StyleClass = "score-val-winner";
            skore1StyleClass = "score-val-loser";
        } else {
            skore1StyleClass = "score-val-draw";
            skore2StyleClass = "score-val-draw";
        }
    }

    if (jeSetovy && zapas.stav === "LIVE") {
        let liveSetBody1 = 0;
        let liveSetBody2 = 0;

        if (zapas.sety && zapas.sety.length > 0) {
            const maxCislo = Math.max(...zapas.sety.map(s => s.cislo));
            const aktualniSet = zapas.sety.find(s => s.cislo === maxCislo);
            liveSetBody1 = aktualniSet.skore1;
            liveSetBody2 = aktualniSet.skore2;
        }

        maNeuzavrenySet = liveSetBody1 > 0 || liveSetBody2 > 0;

        if (sport === "TENIS") {
            const [t1, t2] = prevedTenisoveSkore(liveSetBody1, liveSetBody2);
            body1 = t1;
            body2 = t2;
            infoSetyTop = `<div class="text-center w-100 mb-1"><span class="badge bg-primary">Gemy ${zapas.skore1 ?? 0} : ${zapas.skore2 ?? 0}</span></div>`;
        } else {
            body1 = liveSetBody1;
            body2 = liveSetBody2;
            infoSetyTop = `<div class="text-center w-100 mb-1"><span class="badge bg-primary">Sety ${zapas.skore1 ?? 0} : ${zapas.skore2 ?? 0}</span></div>`;
        }
    }

    let selectRozhodciHtml = "";
    if (uzivatelMaOpraneniAdmin) {
        const aktualniRozhodci = (zapas.rozhodci || "").trim();
        const maZnamouZkratku = seznamRozhodcich.some(r => r.zkratka === aktualniRozhodci);

        const options = seznamRozhodcich.map(r => {
            const selected = aktualniRozhodci === r.zkratka ? "selected" : "";
            return `<option value="${escapeHtml(r.zkratka)}" ${selected}>${escapeHtml(r.zkratka)} – ${escapeHtml(r.celeJmeno)}</option>`;
        }).join("");

        const fallbackOption = (aktualniRozhodci && !maZnamouZkratku)
            ? `<option value="${escapeHtml(aktualniRozhodci)}" selected>${escapeHtml(aktualniRozhodci)}</option>`
            : "";

        selectRozhodciHtml = `
            <div class="referee-pill-wrapper">
                <select class="clean-referee-select"
                        data-prev="${escapeHtml(aktualniRozhodci)}"
                        onchange="zmenitRozhodcihoJS('${zapas.id}', this)"
                        title="Vybrat rozhodčího">
                    <option value="" ${!aktualniRozhodci ? "selected" : ""}>RZD</option>
                    ${fallbackOption}
                    ${options}
                </select>
            </div>`;
    } else if (zapas.rozhodci && zapas.rozhodci.trim() !== "") {
        selectRozhodciHtml = `<span class="badge bg-secondary bg-opacity-10 text-secondary">R: ${escapeHtml(zapas.rozhodci)}</span>`;
    }

    if (zapas.stav === "LIVE") {
        const startTime = zapas.zahajenoV || new Date().toISOString();
        statusTop = `
            ${infoSetyTop}
            <div class="d-flex align-items-center justify-content-center gap-2 mb-1">
                <span class="badge bg-danger live-pulse-badge">LIVE</span>
                <span class="match-timer text-danger small fw-bold" data-start="${startTime}">00:00</span>
                ${selectRozhodciHtml}
            </div>`;
    } else if (zapas.stav === "DOKONCENO") {
        statusTop = `
            <div class="d-flex align-items-center justify-content-center gap-2 mb-1">
                <span class="badge bg-secondary">Konec</span>
                ${selectRozhodciHtml}
            </div>`;
    } else {
        const info = zapas.casZapasu
            ? new Date(zapas.casZapasu).toLocaleTimeString("cs-CZ", { hour: '2-digit', minute: '2-digit' })
            : "Plánováno";

        const btnUpravitCas = uzivatelMaOpraneniAdmin && (zapas.stav === "PRIPRAVENO" || !zapas.stav)
            ? `<button type="button" class="btn btn-link btn-sm p-0 ms-1 text-muted border-0 align-middle" onclick="otvoritZmenuCasuJS('${zapas.id}', '${info}')" title="Upravit čas zápasu"><img src="../css/img/pen.svg" alt="Upravit" class="action-svg-icon-sm"></button>`
            : "";

        statusTop = `
            <div class="d-flex align-items-center justify-content-center gap-2 mb-1">
                <span class="badge bg-light text-muted border">
                    ${info}${btnUpravitCas}
                </span>
                ${selectRozhodciHtml}
            </div>`;
    }

    let adminPanel = "";
    if (uzivatelMaOpraneniAdmin && zapas.tym1Id && zapas.tym2Id) {
        if (turnaj.stav !== "PROBIHA" && turnaj.stav !== "DOKONCENO") {
            adminPanel = `
                <div class="mt-2 pt-2 w-100 text-center text-muted small border-top">
                    <em>Turnaj zatím nebyl spuštěn – zápasy bude možné zahájit až po spuštění turnaje.</em>
                </div>`;
        } else if (turnaj.stav === "PROBIHA") {
            const jePlayoff = (fazeTyp !== "SKUPINOVA" && fazeTyp !== "SKUPINY");
            const sk1 = zapas.skore1 ?? 0;
            const sk2 = zapas.skore2 ?? 0;

            if (zapas.stav === "PRIPRAVENO" || !zapas.stav) {
                const tymUzHraje = hrajiciTymy.has(zapas.tym1Id) || hrajiciTymy.has(zapas.tym2Id);
                if (tymUzHraje) {
                    adminPanel = `<div class="mt-2 pt-2 w-100 text-center text-muted small border-top"><em>Jeden z týmů právě hraje jiný zápas.</em></div>`;
                } else {
                    adminPanel = `
                        <div class="mt-2 pt-2 w-100 text-center border-top">
                            <button class="btn btn-sm btn-success-custom fw-bold px-4 py-1" onclick="zahajitZapasJS('${zapas.id}')">Zahájit zápas</button>
                        </div>`;
                }
            } else if (zapas.stav === "LIVE") {
                if (sport === "BASKETBAL") {
                    adminPanel = `
                    <div class="mt-2 pt-2 w-100 d-flex justify-content-between align-items-center border-top gap-1 flex-wrap">
                        <div class="d-flex gap-1">
                            <button class="btn btn-ctrl-btn btn-ctrl-sub" onclick="upravitSkoreJS('${zapas.id}', 1, 'minus', 1)">-</button>
                            <button class="btn btn-ctrl-btn btn-ctrl-add" onclick="upravitSkoreJS('${zapas.id}', 1, 'plus', 1)">+1</button>
                            <button class="btn btn-ctrl-btn btn-ctrl-add" onclick="upravitSkoreJS('${zapas.id}', 1, 'plus', 2)">+2</button>
                            <button class="btn btn-ctrl-btn btn-ctrl-add" onclick="upravitSkoreJS('${zapas.id}', 1, 'plus', 3)">+3</button>
                        </div>
                        <button class="btn btn-sm btn-danger fw-bold px-3 py-1" onclick="ukoncitZapasJS('${zapas.id}', ${jePlayoff}, ${sk1}, ${sk2}, false)">Ukončit</button>
                        <div class="d-flex gap-1">
                            <button class="btn btn-ctrl-btn btn-ctrl-add" onclick="upravitSkoreJS('${zapas.id}', 2, 'plus', 3)">+3</button>
                            <button class="btn btn-ctrl-btn btn-ctrl-add" onclick="upravitSkoreJS('${zapas.id}', 2, 'plus', 2)">+2</button>
                            <button class="btn btn-ctrl-btn btn-ctrl-add" onclick="upravitSkoreJS('${zapas.id}', 2, 'plus', 1)">+1</button>
                            <button class="btn btn-ctrl-btn btn-ctrl-sub" onclick="upravitSkoreJS('${zapas.id}', 2, 'minus', 1)">-</button>
                        </div>
                    </div>`;
                } else if (jeSetovy) {
                    const labelSetu = sport === "TENIS" ? "Ukončit gem" : "Ukončit set";
                    adminPanel = `
                    <div class="mt-2 pt-2 w-100 d-flex justify-content-between align-items-center border-top gap-1 flex-wrap">
                        <div class="d-flex gap-1">
                            <button class="btn btn-ctrl-btn btn-ctrl-sub" onclick="upravitBodSetyJS('${zapas.id}', 1, 'minus')">-</button>
                            <button class="btn btn-ctrl-btn btn-ctrl-add" onclick="upravitBodSetyJS('${zapas.id}', 1, 'plus')">+</button>
                        </div>
                        <div class="d-flex gap-1 align-items-center">
                            <button class="btn btn-sm btn-warning fw-bold px-2 py-1 text-dark" onclick="ukoncitSetJS('${zapas.id}')">${labelSetu}</button>
                            <button class="btn btn-sm btn-danger fw-bold px-3 py-1" onclick="ukoncitZapasJS('${zapas.id}', ${jePlayoff}, ${sk1}, ${sk2}, ${maNeuzavrenySet})">Ukončit zápas</button>
                        </div>
                        <div class="d-flex gap-1">
                            <button class="btn btn-ctrl-btn btn-ctrl-add" onclick="upravitBodSetyJS('${zapas.id}', 2, 'plus')">+</button>
                            <button class="btn btn-ctrl-btn btn-ctrl-sub" onclick="upravitBodSetyJS('${zapas.id}', 2, 'minus')">-</button>
                        </div>
                    </div>`;
                } else {
                    adminPanel = `
                    <div class="mt-2 pt-2 w-100 d-flex justify-content-between align-items-center border-top gap-1">
                        <div class="d-flex gap-1">
                            <button class="btn btn-ctrl-btn btn-ctrl-sub" onclick="upravitSkoreJS('${zapas.id}', 1, 'minus', 1)">-</button>
                            <button class="btn btn-ctrl-btn btn-ctrl-add" onclick="upravitSkoreJS('${zapas.id}', 1, 'plus', 1)">+</button>
                        </div>
                        <button class="btn btn-sm btn-danger fw-bold px-3 py-1" onclick="ukoncitZapasJS('${zapas.id}', ${jePlayoff}, ${sk1}, ${sk2}, false)">Ukončit</button>
                        <div class="d-flex gap-1">
                            <button class="btn btn-ctrl-btn btn-ctrl-add" onclick="upravitSkoreJS('${zapas.id}', 2, 'plus', 1)">+</button>
                            <button class="btn btn-ctrl-btn btn-ctrl-sub" onclick="upravitSkoreJS('${zapas.id}', 2, 'minus', 1)">-</button>
                        </div>
                    </div>`;
                }
            }
        }
    }

    return `
        <div class="zapas-radek card border-0 shadow-sm p-3 mb-3" id="zapas-${zapas.id}">
            <div class="match-grid-container">
                <div class="match-team match-team-left text-truncate text-main fw-bold" title="${n1}">
                    ${n1}
                </div>

                <div class="match-center-block">
                    ${statusTop}
                    <div class="zapas-skore-box px-3 py-1 rounded-3 bg-surface-subtle border text-center">
                        <span class="skore-val-1 ${skore1StyleClass}">${body1}</span>
                        <span class="text-muted mx-1">:</span>
                        <span class="skore-val-2 ${skore2StyleClass}">${body2}</span>
                    </div>
                </div>

                <div class="match-team match-team-right text-truncate text-main fw-bold" title="${n2}">
                    ${n2}
                </div>
            </div>
            ${adminPanel}
        </div>`;
}

function vykresliZapasy(faze, mapaTymu, turnaj) {
    const container = document.getElementById("matchesListContainer");
    let html = "";

    const hrajiciTymy = new Set();
    (faze || []).forEach(f => {
        (f.zapasy || []).forEach(z => {
            if (z.stav === "LIVE") {
                if (z.tym1Id) hrajiciTymy.add(z.tym1Id);
                if (z.tym2Id) hrajiciTymy.add(z.tym2Id);
            }
        });
    });

    (faze || []).forEach((f) => {
        if (!f.zapasy || f.zapasy.length === 0) return;
        const nazevFaze = NAZVY_FAZI[f.typ] || f.typ;
        html += `<h3 class="h6 mt-4 mb-3 text-muted text-uppercase fw-bold">${escapeHtml(nazevFaze)}</h3>`;

        if (f.typ === "SKUPINOVA" && f.skupiny && f.skupiny.length) {
            [...f.skupiny]
                .sort((a, b) => a.nazev.localeCompare(b.nazev))
                .forEach((skupina) => {
                    const zapasy = radZapasy(f.zapasy.filter((z) => z.skupinyId === skupina.id));
                    html += `<div class="small fw-bold text-main mt-3 mb-2">${escapeHtml(skupina.nazev)}</div>`;
                    html += zapasy.map((z) => zapasRadek(z, mapaTymu, turnaj, hrajiciTymy, f.typ)).join("");
                });
        } else {
            html += radZapasy(f.zapasy).map((z) => zapasRadek(z, mapaTymu, turnaj, hrajiciTymy, f.typ)).join("");
        }
    });

    container.innerHTML = html || `<div class="text-muted p-4 text-center card border-0 shadow-sm">Zápasy zatím nebyly vygenerovány.</div>`;
}

function spocitejTabulku(zapasy, tymIds, mapaTymu) {
    const stat = {};

    tymIds.forEach((id) => {
        const tym = mapaTymu.get(id);
        stat[id] = {
            id,
            nazev: tym ? tym.nazev : "TBD",
            trida: tym ? tym.trida : null,
            zapasy: 0,
            vyhry: 0,
            remizy: 0,
            prohry: 0,
            dano: 0,
            obdrzeno: 0,
            body: 0,
            liveBadgeHtml: ""
        };
    });

    zapasy.filter((z) => z.stav === "DOKONCENO" || z.stav === "LIVE").forEach((z) => {
        const a = stat[z.tym1Id];
        const b = stat[z.tym2Id];
        if (!a || !b) return;

        const s1 = z.skore1 ?? 0;
        const s2 = z.skore2 ?? 0;

        if (z.stav === "LIVE") {
            const ziskejBadge = (skoreNase, skoreSouper) => {
                const barva = skoreNase > skoreSouper ? 'bg-success' : (skoreNase < skoreSouper ? 'bg-danger' : 'bg-warning text-dark');
                return `<span class="badge ${barva} ms-2 px-1 py-1" style="font-size: 0.75rem;">${skoreNase}-${skoreSouper}</span>`;
            };
            a.liveBadgeHtml = ziskejBadge(s1, s2);
            b.liveBadgeHtml = ziskejBadge(s2, s1);
        }

        a.zapasy++; b.zapasy++;
        a.dano += s1; a.obdrzeno += s2;
        b.dano += s2; b.obdrzeno += s1;

        if (s1 > s2) { a.vyhry++; a.body += 3; b.prohry++; }
        else if (s2 > s1) { b.vyhry++; b.body += 3; a.prohry++; }
        else { a.remizy++; b.remizy++; a.body += 1; b.body += 1; }
    });

    return Object.values(stat).sort((x, y) =>
        y.body - x.body ||
        (y.dano - y.obdrzeno) - (x.dano - x.obdrzeno) ||
        y.dano - x.dano ||
        x.nazev.localeCompare(y.nazev)
    );
}

function tabulkySkupin(turnaj, mapaTymu) {
    const faze = (turnaj.faze || []).find((f) => f.typ === "SKUPINOVA");
    if (!faze || !faze.skupiny) return [];

    return [...faze.skupiny]
        .sort((a, b) => a.nazev.localeCompare(b.nazev))
        .map((skupina) => {
            const zapasy = (faze.zapasy || []).filter((z) => z.skupinyId === skupina.id);
            const ids = new Set();
            zapasy.forEach((z) => {
                if (z.tym1Id) ids.add(z.tym1Id);
                if (z.tym2Id) ids.add(z.tym2Id);
            });
            return { skupina, zapasy, tabulka: spocitejTabulku(zapasy, [...ids], mapaTymu) };
        });
}

function formatRS(rs) {
    if (rs > 0) return `<span class="text-success fw-bold">+${rs}</span>`;
    if (rs < 0) return `<span class="text-danger fw-bold">${rs}</span>`;
    return "0";
}

function vykresliSkupiny(turnaj, mapaTymu) {
    const obal = document.getElementById("groupsWrapper");
    const container = document.getElementById("groupsContainer");
    const skupiny = tabulkySkupin(turnaj, mapaTymu);

    if (skupiny.length === 0) {
        obal.style.display = "none";
        return;
    }

   obal.style.display = "block";

    const pocetPostup = turnaj.pocetPostupujicich ?? 2;
    const textPostupu = pocetPostup === 1
        ? "Postupuje 1. tým"
        : (pocetPostup <= 4 ? `Postupují první ${pocetPostup} týmy` : `Postupuje prvních ${pocetPostup} týmů`);

    container.innerHTML = skupiny.map(({ skupina, tabulka }) => `
        <div class="card border-0 shadow-sm p-3 overflow-hidden group-table-card">
            <div class="d-flex align-items-center justify-content-between mb-3 border-bottom pb-2">
                <h3 class="h6 fw-bold text-main mb-0">${escapeHtml(skupina.nazev)}</h3>
                <span class="d-inline-flex align-items-center gap-2 text-muted small fw-medium">
                    <span class="rounded-circle bg-success d-inline-block" style="width: 8px; height: 8px;"></span>
                    ${textPostupu}
                </span>
            </div>
            <div class="table-responsive">
                <table class="table table-hover align-middle mb-0 skupina-tabulka">
                    <thead>
                        <tr>
                            <th style="width: 45px;">#</th>
                            <th>Tým</th>
                            <th class="text-center">Z</th>
                            <th class="text-center d-none d-sm-table-cell">V</th>
                            <th class="text-center d-none d-sm-table-cell">R</th>
                            <th class="text-center d-none d-sm-table-cell">P</th>
                            <th class="text-center">G</th>
                            <th class="text-center">RS</th>
                            <th class="text-center fw-bold">B</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${tabulka.map((t,i) => {
                            const jePostupujici = i < (turnaj.pocetPostupujicich ?? 0);
                            return `
                            <tr class="${jePostupujici ? "row-qualifier" : ""}">
                                <td>
                                    <span class="badge ${jePostupujici ? "bg-success text-white" : "bg-secondary bg-opacity-25 text-main"}">
                                        ${i + 1}
                                    </span>
                                </td>
                                <td>
                                    <span class="fw-bold text-main">${escapeHtml(t.nazev)}</span>
                                    ${t.trida ? `<small class="text-muted ms-1">(${escapeHtml(t.trida)})</small>` : ""}
                                    ${t.liveBadgeHtml}
                                </td>
                                <td class="text-center">${t.zapasy}</td>
                                <td class="text-center d-none d-sm-table-cell">${t.vyhry}</td>
                                <td class="text-center d-none d-sm-table-cell">${t.remizy}</td>
                                <td class="text-center d-none d-sm-table-cell">${t.prohry}</td>
                                <td class="text-center">${t.dano}:${t.obdrzeno}</td>
                                <td class="text-center">${formatRS(t.dano - t.obdrzeno)}</td>
                                <td class="text-center fw-bold text-primary group-pts-cell">${t.body}</td>
                            </tr>`;
                        }).join("")}
                    </tbody>
                </table>
            </div>
        </div>`).join("");
}

function bracketZapas(z, mapaTymu) {
    const n1 = escapeHtml(nazevTymu(z.tym1, z.tym1Id, mapaTymu));
    const n2 = escapeHtml(nazevTymu(z.tym2, z.tym2Id, mapaTymu));

    const isLive = z.stav === "LIVE";
    const liveBadge = isLive ? `<span class="badge bg-danger pulse position-absolute" style="top: -8px; right: 8px; font-size: 0.55rem; z-index: 10;">LIVE</span>` : "";

    const vp = vitezPorazeny(z);
    const isT1Winner = vp && vp.vitez === z.tym1Id;
    const isT2Winner = vp && vp.vitez === z.tym2Id;

    return `
        <div class="livesport-match-card position-relative card border shadow-sm">
            ${liveBadge}
            <div class="livesport-team-row p-2 d-flex justify-content-between align-items-center border-bottom ${isT1Winner ? 'livesport-winner' : ''}">
                <span class="text-truncate small ${isT1Winner ? 'fw-bold text-main' : 'text-main'}" title="${n1}">${n1}</span>
                <span class="livesport-score-pill ${isT1Winner ? 'fw-bold text-success' : 'text-muted'}">${skoreText(z.skore1, z)}</span>
            </div>
            <div class="livesport-team-row p-2 d-flex justify-content-between align-items-center ${isT2Winner ? 'livesport-winner' : ''}">
                <span class="text-truncate small ${isT2Winner ? 'fw-bold text-main' : 'text-main'}" title="${n2}">${n2}</span>
                <span class="livesport-score-pill ${isT2Winner ? 'fw-bold text-success' : 'text-muted'}">${skoreText(z.skore2, z)}</span>
            </div>
        </div>`;
}

function velikostPavouka(turnaj) {
    const faze = turnaj.faze || [];

    const prvniKolo = KOLA_PLAYOFF
        .map((typ) => faze.find((f) => f.typ === typ))
        .find((f) => f && f.zapasy && f.zapasy.length);

    if (prvniKolo) {
        return prvniKolo.zapasy.length * 2;
    }

    if (turnaj.typ === "SKUPINY_PLAYOFF") {
        return (turnaj.pocetSkupin ?? 0) * (turnaj.pocetPostupujicich ?? 0);
    }

    return (turnaj.tymy || []).length;
}

function vykresliPlayoff(turnaj, mapaTymu) {
    const container = document.getElementById("playoffContainer");
    const obalTreti = document.getElementById("thirdPlaceContainerWrapper");
    const tretiContainer = document.getElementById("thirdPlaceContainer");
    const faze = turnaj.faze || [];

    const skutecnaKola = KOLA_PLAYOFF
        .map((typ) => faze.find((f) => f.typ === typ))
        .filter((f) => f && f.zapasy && f.zapasy.length);

    let kola;
    let zapasOTreti = null;

    if (skutecnaKola.length > 0) {
        kola = skutecnaKola.map((f) => ({ nazev: NAZVY_FAZI[f.typ], zapasy: f.zapasy }));

        const fazeTreti = faze.find((f) => f.typ === "O_TRETI_MISTO");
        zapasOTreti = fazeTreti && fazeTreti.zapasy ? fazeTreti.zapasy[0] : null;
    } else {
        const velikost = velikostPavouka(turnaj);

        if (velikost < 2) {
            container.innerHTML = `<div class="text-muted p-4 text-center">Playoff zatím není k dispozici.</div>`;
            obalTreti.style.display = "none";
            return;
        }

        const pocetKol = Math.floor(Math.log2(velikost));
        const nazvy = KOLA_PLAYOFF.slice(-pocetKol);

        kola = nazvy.map((typ, r) => ({
            nazev: NAZVY_FAZI[typ],
            zapasy: Array.from({ length: velikost / Math.pow(2, r + 1) }, () => ({})),
        }));

        if (turnaj.hratOTretiMisto && pocetKol >= 2) {
            zapasOTreti = {};
        }
    }

    container.innerHTML = `
        <div class="livesport-bracket-tree p-2">
            ${kola.map((kolo) => `
                <div class="bracket-round-column">
                    <div class="text-muted small fw-bold mb-3 text-center text-uppercase card-meta-label">${escapeHtml(kolo.nazev)}</div>
                    <div class="bracket-matches-list">
                        ${kolo.zapasy.map((z) => `
                            <div class="bracket-match-wrapper">
                                ${bracketZapas(z, mapaTymu)}
                            </div>
                        `).join("")}
                    </div>
                </div>`).join("")}
        </div>`;

    if (zapasOTreti && turnaj.hratOTretiMisto) {
        obalTreti.style.display = "block";
        tretiContainer.innerHTML = bracketZapas(zapasOTreti, mapaTymu);
    } else {
        obalTreti.style.display = "none";
    }
}

function spocitejUmisteni(turnaj, mapaTymu) {
    const faze = turnaj.faze || [];
    const radky = [];

    const pridej = (tymId, od, doPozice, razeni = []) => {
        if (tymId) {
            radky.push({ od, do: doPozice, tymId, razeni });
        }
    };

    const finale = faze.find((f) => f.typ === "FINALE");
    const vpFinale = vitezPorazeny(finale && finale.zapasy ? finale.zapasy[0] : null);
    if (vpFinale) {
        pridej(vpFinale.vitez, 1, 1);
        pridej(vpFinale.porazeny, 2, 2);
    }

    const fazeTreti = faze.find((f) => f.typ === "O_TRETI_MISTO");
    const vpTreti = vitezPorazeny(fazeTreti && fazeTreti.zapasy ? fazeTreti.zapasy[0] : null);
    if (vpTreti) {
        pridej(vpTreti.vitez, 3, 3);
        pridej(vpTreti.porazeny, 4, 4);
    }

    ["OSMIFINALE", "CTVRTFINALE", "SEMIFINALE"].forEach((typ) => {
        const f = faze.find((x) => x.typ === typ);
        if (!f || !f.zapasy) return;

        if (typ === "SEMIFINALE" && turnaj.hratOTretiMisto && fazeTreti) return;

        const m = f.zapasy.length;
        f.zapasy.forEach((z) => {
            const vp = vitezPorazeny(z);
            if (vp) {
                pridej(vp.porazeny, m + 1, 2 * m);
            }
        });
    });

    if (turnaj.typ === "SKUPINY_PLAYOFF") {
        const fazeSkupin = faze.find((f) => f.typ === "SKUPINOVA");
        const skupinyHotove = fazeSkupin && fazeSkupin.zapasy && fazeSkupin.zapasy.length > 0
            && fazeSkupin.zapasy.every((z) => z.stav === "DOKONCENO");

        if (skupinyHotove) {
            const postupuje = turnaj.pocetPostupujicich ?? 0;
            const velikost = (turnaj.pocetSkupin ?? 0) * postupuje;
            const celkem = (turnaj.tymy || []).length;

            tabulkySkupin(turnaj, mapaTymu).forEach(({ tabulka }) => {
                tabulka.forEach((t, i) => {
                    if (i >= postupuje) {
                        pridej(t.id, velikost + 1, celkem, [i, -t.body, -(t.dano - t.obdrzeno)]);
                    }
                });
            });
        }
    }

    return radky.sort((a, b) => {
        if (a.od !== b.od) return a.od - b.od;
        for (let i = 0; i < Math.max(a.razeni.length, b.razeni.length); i++) {
            const rozdil = (a.razeni[i] ?? 0) - (b.razeni[i] ?? 0);
            if (rozdil !== 0) return rozdil;
        }
        return nazevTymu(null, a.tymId, mapaTymu).localeCompare(nazevTymu(null, b.tymId, mapaTymu));
    });
}

function vykresliUmisteni(turnaj, mapaTymu) {
    const container = document.getElementById("standingsGrid");
    const radky = spocitejUmisteni(turnaj, mapaTymu);

    if (radky.length === 0) {
        container.innerHTML = `<div class="text-muted small px-3">Umístění se zobrazí po dohrání zápasů.</div>`;
        return;
    }

    container.innerHTML = radky.map((r) => {
        const tym = mapaTymu.get(r.tymId);
        const popisek = r.od === r.do ? `${r.od}. místo` : `${r.od}.–${r.do}. místo`;

        let cardClass = "hltv-rank-other";
        let colClass = "col-6 col-sm-4 col-md-3";
        let badgeHtml = `<span class="badge bg-secondary bg-opacity-10 text-secondary mb-2">${popisek}</span>`;

        if (r.od === 1) {
            cardClass = "hltv-rank-1";
            colClass = "col-12 col-md-6";
            badgeHtml = `<span class="badge bg-warning text-dark mb-2 px-3 py-1">1. Místo</span>`;
        } else if (r.od === 2) {
            cardClass = "hltv-rank-2";
            colClass = "col-12 col-md-6";
            badgeHtml = `<span class="badge bg-light text-dark border mb-2 px-3 py-1">2. Místo</span>`;
        } else if (r.od === 3 || (r.od === 3 && r.do === 4)) {
            cardClass = "hltv-rank-3";
            colClass = "col-6 col-md-3";
            badgeHtml = `<span class="badge hltv-bronz bg-opacity-10 text-dark mb-2">${popisek}</span>`;
        }

        return `
            <div class="${colClass}">
                <div class="hltv-standing-card ${cardClass} p-3 text-center h-100">
                    <div>${badgeHtml}</div>
                    <div class="fw-bold text-main h6 mb-0 text-truncate">${escapeHtml(tym ? tym.nazev : "TBD")}</div>
                    ${tym && tym.trida ? `<small class="text-muted d-block mt-1">${escapeHtml(tym.trida)}</small>` : ""}
                </div>
            </div>`;
    }).join("");
}

function aktualizujCasomiry() {
    const timers = document.querySelectorAll('.match-timer');
    const now = new Date();
    timers.forEach(timer => {
        const startAttr = timer.getAttribute('data-start');
        if (startAttr) {
            const startTime = new Date(startAttr);
            const diffMs = now - startTime;
            if (diffMs > 0) {
                const totalSeconds = Math.floor(diffMs / 1000);
                const minutes = Math.floor(totalSeconds / 60);
                const seconds = totalSeconds % 60;
                timer.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            }
        }
    });
}

function spustitCasomiry() {
    aktualizujCasomiry();
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(aktualizujCasomiry, 1000);
}

let quill = null;

function inicializujQuill() {
    if (!quill && document.getElementById("editor")) {
        if (window.ImageResize) {
            Quill.register('modules/imageResize', window.ImageResize.default || window.ImageResize);
        }

        quill = new Quill("#editor", {
            theme: "snow",
            placeholder: "Zadejte pravidla, rozpis časů nebo pokyny pro turnaj...",
            modules: {
                toolbar: [
                    [{ header: [1, 2, 3, false] }],
                    ["bold", "italic", "underline", "strike"],
                    [{ color: [] }, { background: [] }],
                    [{ align: [] }],
                    [{ list: "ordered" }, { list: "bullet" }, { list: "check" }],
                    ["blockquote", "link", "image"],
                    ["clean"]
                ],
                imageResize: {
                    displaySize: true
                }
            }
        });
    }
}

function vykreslitInformace(turnaj, jeAdmin) {
    const btnUpravit = document.getElementById("btnUpravitInformace");
    const obsahKontejner = document.getElementById("informaceObsah");

    if (jeAdmin && btnUpravit) {
        btnUpravit.classList.remove("d-none");
    }

    inicializujQuill();

    if (turnaj.informace && turnaj.informace.trim() !== "") {
        obsahKontejner.innerHTML = turnaj.informace;
        if (quill) quill.root.innerHTML = turnaj.informace;
        obsahKontejner.classList.remove("text-center", "text-muted", "fst-italic", "py-5");
    } else {
        obsahKontejner.innerHTML = `<div class="text-muted text-center py-5 fst-italic">Žádné doplňující informace zatím nebyly zadány.</div>`;
        if (quill) quill.root.innerHTML = "";
    }
}

document.getElementById("btnUlozitInformace")?.addEventListener("click", async () => {
    const turnajId = new URLSearchParams(window.location.search).get("id");
    const novyHtmlText = quill ? quill.root.innerHTML : "";
    const btnUlozit = document.getElementById("btnUlozitInformace");

    const puvodniText = btnUlozit.innerText;
    btnUlozit.innerText = "Ukládám...";
    btnUlozit.disabled = true;

    try {
        const response = await fetch(`${API_URL}/turnament/${turnajId}/info`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ informace: novyHtmlText })
        });

        if (response.ok) {
            const modalEl = document.getElementById('upravitInformaceModal');
            const modalInstance = bootstrap.Modal.getInstance(modalEl);
            if (modalInstance) modalInstance.hide();

            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Informace byly úspěšně uloženy.", "success");
            }

            nactiDetail();
        } else {
            const data = await response.json();
            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast(data.error || "Nepodařilo se uložit informace.", "danger");
            }
        }
    } catch (error) {
        console.error("Chyba při ukládání:", error);
        if (typeof ukazGlobalniToast === "function") {
            ukazGlobalniToast("Chyba při komunikaci se serverem.", "danger");
        }
    } finally {
        btnUlozit.innerText = puvodniText;
        btnUlozit.disabled = false;
    }
});

let seznamRozhodcich = [];

async function nactiSeznamRozhodcich() {
    try {
        const response = await fetch(`${API_URL}/turnament/teachers`, {
            credentials: "include"
        });
        const result = await response.json();

        if (response.ok && result.data?.ucitele) {
            const poctyZakladu = new Map();

            seznamRozhodcich = result.data.ucitele.map(u => {
                const prijmeni = (u.prijmeni || "RZD").trim();
                const jmeno = (u.jmeno || "").trim();
                const zaklad = prijmeni.substring(0, 3).toUpperCase();
                const pocet = (poctyZakladu.get(zaklad) || 0) + 1;
                poctyZakladu.set(zaklad, pocet);

                const zkratka = pocet > 1
                    ? `${jmeno ? jmeno.charAt(0).toUpperCase() + "." : ""}${zaklad}`
                    : zaklad;

                return {
                    id: u.id,
                    zkratka: zkratka,
                    celeJmeno: `${jmeno} ${prijmeni}`.trim() || zkratka
                };
            });
        }
    } catch (error) {
        console.error("Chyba při načítání seznamu rozhodčích:", error);
    }
}

window.zmenitRozhodcihoJS = async function(zapasId, selectEl) {
    const novaZkratka = selectEl.value;
    const predchozi = selectEl.dataset.prev || "";
    selectEl.disabled = true;

    try {
        const response = await fetch(`${API_URL}/match/update-referee/${zapasId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ rozhodci: novaZkratka })
        });

        if (response.ok) {
            selectEl.dataset.prev = novaZkratka;
            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast(novaZkratka ? `Rozhodčí ${novaZkratka} byl nastaven.` : "Rozhodčí byl odebrán.", "success");
            }
        } else {
            selectEl.value = predchozi;
            const data = await response.json();
            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast(data.error || "Nepodařilo se uložit rozhodčího.", "danger");
            }
        }
    } catch (error) {
        selectEl.value = predchozi;
        console.error("Chyba při změně rozhodčího:", error);
        if (typeof ukazGlobalniToast === "function") {
            ukazGlobalniToast("Nepodařilo se připojit k serveru.", "danger");
        }
    } finally {
        selectEl.disabled = false;
    }
};