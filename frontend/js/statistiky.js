function normalizujTridu(trida) {
    if (!trida) return "";
    const ciste = trida.trim().toUpperCase().replace(/[\s.-]+/g, "");
    const shoda = ciste.match(/^([1-9])([A-Z]+)$/);
    return shoda ? `${shoda[1]}.${shoda[2]}` : trida.trim().toUpperCase();
}

function formatSport(sport) {
    if (!sport) return "";
    const text = sport.toLowerCase();
    return text.charAt(0).toUpperCase() + text.slice(1);
}



const tabulkaZebricku = document.getElementById("tabulkaZeblicekTrid");
const hlavickaAkciZebricku = document.getElementById("hlavickaAkciZebricku");
const editorZebricku = document.getElementById("editorZebricek");
const tlacitkoUpravitZebricek = document.getElementById("btnUpravitZebricek");
const tlacitkoPridatTridu = document.getElementById("btnPridatTridu");
const tlacitkoZrusitUpravyZebricku = document.getElementById("btnZrusitUpravyZebricku");
const tlacitkoUlozitZebricek = document.getElementById("btnUlozitZebricek");

let zebricekTrid = [];
let muzeUpravitZebricek = false;

function zobrazPosledniViteze(turnaje) {
    const tabulka = document.getElementById("tabulkaPosledniVitezi");
    if (!tabulka) return;

    tabulka.replaceChildren();

    if (!turnaje || turnaje.length === 0) {
        const row = tabulka.insertRow();
        const cell = row.insertCell();
        cell.colSpan = 3;
        cell.className = "text-center text-muted py-4";
        cell.textContent = "Zatím nejsou evidováni žádní vítězové.";
        return;
    }

    turnaje.forEach((turnaj) => {
        const row = tabulka.insertRow();
        row.className = "align-middle";

        const tournamentCell = row.insertCell();
        tournamentCell.className = "fw-semibold text-main py-3";
        tournamentCell.textContent = turnaj.nazev || "Neznámý turnaj";

        const sportCell = row.insertCell();
        const sportBadge = document.createElement("span");
        sportBadge.className = "badge bg-light text-dark border";
        sportBadge.textContent = formatSport(turnaj.sport);
        sportCell.append(sportBadge);

        const winnerCell = row.insertCell();
        winnerCell.className = "text-end py-3";
        const winnerName = document.createElement("strong");
        winnerName.textContent = turnaj.vitez?.nazev || "Neznámý tým";
        winnerCell.append(winnerName);

        const normalizedClass = turnaj.vitez?.trida ? normalizujTridu(turnaj.vitez.trida) : "";
        if (normalizedClass) {
            const classLabel = document.createElement("span");
            classLabel.className = "text-muted small";
            classLabel.textContent = ` (${normalizedClass})`;
            winnerCell.append(classLabel);
        }
    });
}

function vypocitejZebricekTrid(turnaje) {
    const statistiky = new Map();

    (turnaje || []).forEach((turnaj) => {
        if (!turnaj.vitez?.trida) return;

        const trida = normalizujTridu(turnaj.vitez.trida);
        if (trida) statistiky.set(trida, (statistiky.get(trida) || 0) + 1);
    });

    return Array.from(statistiky, ([trida, vyhry]) => ({ trida, vyhry }));
}

function vytvorMedaili(pozice) {
    const badge = document.createElement("span");
    badge.className = `rank-badge rank-${pozice <= 3 ? pozice : "default"}`;

    const medaile = {
        1: { src: "../css/img/gold-medal.png", alt: "Zlatá medaile" },
        2: { src: "../css/img/silver-medal.png", alt: "Stříbrná medaile" },
        3: { src: "../css/img/bronze-medal.png", alt: "Bronzová medaile" },
    }[pozice];

    if (medaile) {
        const image = document.createElement("img");
        image.src = medaile.src;
        image.alt = medaile.alt;
        image.className = "stats-header-logo img-fluid";
        badge.append(image, document.createTextNode(" "));
    }

    badge.append(document.createTextNode(`${pozice}.`));
    return badge;
}

function vytvorVstupHodnoty(field, value, label) {
    const input = document.createElement("input");
    input.className = "form-control form-control-sm";
    input.dataset.rankField = field;
    input.setAttribute("aria-label", label);

    if (field === "vyhry") {
        input.type = "number";
        input.min = "0";
        input.max = "1000000";
        input.step = "1";
    } else {
        input.type = "text";
        input.maxLength = 30;
        input.autocomplete = "off";
    }

    input.value = String(value ?? "");
    return input;
}

function zobrazZebricekTrid(rows, editMode = false) {
    tabulkaZebricku.closest("table")?.classList.toggle("is-editing", editMode);
    if (!tabulkaZebricku) return;

    tabulkaZebricku.replaceChildren();
    if (hlavickaAkciZebricku) hlavickaAkciZebricku.hidden = !editMode;

    const serazeneTridy = [...rows].sort((a, b) => {
        const rozdilVyher = b.vyhry - a.vyhry;
        if (rozdilVyher !== 0) return rozdilVyher;
        if (!a.trida) return 1;
        if (!b.trida) return -1;
        return a.trida.localeCompare(b.trida, "cs");
    });

    if (serazeneTridy.length === 0) {
        const row = tabulkaZebricku.insertRow();
        const cell = row.insertCell();
        cell.colSpan = editMode ? 4 : 3;
        cell.className = "text-center text-muted py-4";
        cell.textContent = editMode
            ? "Zatím nejsou přidané žádné třídy. Přidejte první řádek."
            : "Zatím žádná data pro žebříček tříd.";
        return;
    }

    let aktualniPozice = 1;
    let predchoziVyhry = null;

    serazeneTridy.forEach((item, index) => {
        if (item.vyhry !== predchoziVyhry) {
            aktualniPozice = index + 1;
            predchoziVyhry = item.vyhry;
        }

        const row = tabulkaZebricku.insertRow();
        row.className = "align-middle";

        const positionCell = row.insertCell();
        positionCell.className = "py-3";
        positionCell.append(vytvorMedaili(aktualniPozice));

        const classCell = row.insertCell();
        classCell.className = "py-3";
        if (editMode) {
            classCell.append(vytvorVstupHodnoty("trida", item.trida, "Třída"));
        } else {
            const className = document.createElement("strong");
            className.className = "fs-6 text-main";
            className.textContent = item.trida;
            classCell.append(className);
        }

        const winsCell = row.insertCell();
        winsCell.className = "text-end py-3";
        if (editMode) {
            winsCell.append(vytvorVstupHodnoty("vyhry", item.vyhry, `Počet výher pro třídu ${item.trida}`));
        } else {
            const winsBadge = document.createElement("span");
            winsBadge.className = "badge login-btn px-3 py-1 fs-6";
            winsBadge.textContent = String(item.vyhry);
            winsCell.append(winsBadge);
        }

        if (editMode) {
            const actionCell = row.insertCell();
            actionCell.className = "text-end py-3";
            const removeButton = document.createElement("button");
            removeButton.type = "button";
            removeButton.className = "btn btn-sm btn-outline-danger";
            removeButton.dataset.removeRank = "true";
            removeButton.textContent = "Odebrat";
            removeButton.setAttribute("aria-label", `Odebrat třídu ${item.trida}`);
            actionCell.append(removeButton);
        }
    });
}

function prectiUpravovanyZebricek() {
    return Array.from(tabulkaZebricku.querySelectorAll("tr"))
        .filter((row) => row.querySelector('[data-rank-field="trida"]'))
        .map((row) => {
            const trida = row.querySelector('[data-rank-field="trida"]').value.trim();
            const vyhryValue = row.querySelector('[data-rank-field="vyhry"]').value.trim();
            return { trida, vyhry: vyhryValue === "" ? Number.NaN : Number(vyhryValue) };
        });
}

function nastavRezimUpravy(editMode) {
    editorZebricku.hidden = !editMode;
    tlacitkoUpravitZebricek.hidden = !muzeUpravitZebricek || editMode;
    tlacitkoUpravitZebricek.setAttribute("aria-expanded", String(editMode));
    zobrazZebricekTrid(zebricekTrid, editMode);
}

async function nastavOpravneniZebricku() {
    const prihlasenyUzivatel = await getAktualnihoUzivatele();
    const role = prihlasenyUzivatel?.data?.uzivatel?.role;
    muzeUpravitZebricek = role === "ADMIN" || role === "UCITEL";
    tlacitkoUpravitZebricek.hidden = !muzeUpravitZebricek;
}

async function ulozUpravenyZebricek() {
    const upraveneRadky = prectiUpravovanyZebricek();
    if (upraveneRadky.length > 100) {
        ukazGlobalniToast("Žebříček může obsahovat nejvýše 100 tříd.", "warning");
        return;
    }

    const normalizovaneRadky = [];
    const tridy = new Set();
    for (const radek of upraveneRadky) {
        const trida = normalizujTridu(radek.trida);
        if (!trida) {
            ukazGlobalniToast("Vyplňte název každé třídy.", "warning");
            return;
        }
        if (!Number.isInteger(radek.vyhry) || radek.vyhry < 0 || radek.vyhry > 1000000) {
            ukazGlobalniToast("Počet výher musí být celé číslo od 0 do 1 000 000.", "warning");
            return;
        }

        const klicTridy = trida.toLocaleUpperCase("cs-CZ").replace(/[\s.-]+/g, "");
        if (tridy.has(klicTridy)) {
            ukazGlobalniToast(`Třída ${trida} je v žebříčku uvedena vícekrát.`, "warning");
            return;
        }
        tridy.add(klicTridy);
        normalizovaneRadky.push({ trida, vyhry: radek.vyhry });
    }

    try {
        const response = await fetch(`${API_URL}/turnament/class-ranking`, {
            method: "PUT",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ rows: normalizovaneRadky }),
        });

        let data;
        try {
            data = await response.json();
        } catch (error) {
            throw new Error("Server vrátil neplatnou odpověď.");
        }

        if (!response.ok) {
            throw new Error(data?.message || data?.error || "Žebříček se nepodařilo uložit.");
        }
        if (!Array.isArray(data?.data?.rows)) {
            throw new Error("Server nevrátil uložený žebříček.");
        }

        zebricekTrid = data.data.rows;
        nastavRezimUpravy(false);
        ukazGlobalniToast("Žebříček tříd byl uložen.", "success");
    } catch (error) {
        console.error("Nepodařilo se uložit žebříček tříd:", error);
        ukazGlobalniToast(error.message || "Žebříček se nepodařilo uložit.", "danger");
    }
}

async function nactiStatistikyVitezu() {
    void nastavOpravneniZebricku();

    try {
        const response = await fetch(`${API_URL}/turnament/winners`, {
            credentials: "include",
        });

        if (!response.ok) {
            throw new Error(`Načtení vítězů skončilo stavem ${response.status}.`);
        }

        const data = await response.json();
        const turnaje = data?.data?.turnaj || [];

        zobrazPosledniViteze(turnaje);
        zebricekTrid = vypocitejZebricekTrid(turnaje);
        zobrazZebricekTrid(zebricekTrid);

        try {
            const rankingResponse = await fetch(`${API_URL}/turnament/class-ranking`, {
                credentials: "include",
            });
            if (!rankingResponse.ok) {
                throw new Error(`Načtení upraveného žebříčku skončilo stavem ${rankingResponse.status}.`);
            }

            const rankingData = await rankingResponse.json();
            if (rankingData?.data?.manual) {
                if (!Array.isArray(rankingData.data.rows)) {
                    throw new Error("Server vrátil neplatná data žebříčku.");
                }
                zebricekTrid = rankingData.data.rows;
                zobrazZebricekTrid(zebricekTrid);
            }
        } catch (error) {
            console.error("Nepodařilo se načíst upravený žebříček tříd:", error);
            ukazGlobalniToast("Upravený žebříček se nepodařilo načíst. Zobrazuji automatická data.", "danger");
        }
    } catch (error) {
        console.error("Nepodařilo se načíst data pro síň slávy:", error);
        ukazGlobalniToast("Nastala chyba při načítání statistik síně slávy.", "danger");
    }
}

tlacitkoUpravitZebricek.addEventListener("click", () => {
    if (!muzeUpravitZebricek) return;
    nastavRezimUpravy(true);
});

tlacitkoPridatTridu.addEventListener("click", () => {
    const upraveneRadky = prectiUpravovanyZebricek();
    if (upraveneRadky.length >= 100) {
        ukazGlobalniToast("Žebříček může obsahovat nejvýše 100 tříd.", "warning");
        return;
    }

    upraveneRadky.push({ trida: "", vyhry: 0 });
    zobrazZebricekTrid(upraveneRadky, true);
    tabulkaZebricku.querySelector("tr:last-child [data-rank-field='trida']")?.focus();
});

tlacitkoZrusitUpravyZebricku.addEventListener("click", () => nastavRezimUpravy(false));
tlacitkoUlozitZebricek.addEventListener("click", ulozUpravenyZebricek);

tabulkaZebricku.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const removeButton = event.target.closest("[data-remove-rank]");
    if (!removeButton) return;

    const rowIndex = Array.from(tabulkaZebricku.querySelectorAll("tr")).indexOf(removeButton.closest("tr"));
    const upraveneRadky = prectiUpravovanyZebricek();
    if (rowIndex < 0 || rowIndex >= upraveneRadky.length) return;

    upraveneRadky.splice(rowIndex, 1);
    zobrazZebricekTrid(upraveneRadky, true);
});

nactiStatistikyVitezu();

