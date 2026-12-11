vyzadujRoli("UCITEL", "ADMIN");

function normalizujTridu(trida) {
    if (!trida) return "";
    const ciste = trida.trim().toUpperCase().replace(/[\s.-]+/g, "");
    const shoda = ciste.match(/^([1-9])([A-Z]+)$/);
    return shoda ? `${shoda[1]}.${shoda[2]}` : trida.trim().toUpperCase();
}

function getLokalniDnesISO() {
    const ted = new Date();
    const rok = ted.getFullYear();
    const mesic = String(ted.getMonth() + 1).padStart(2, "0");
    const den = String(ted.getDate()).padStart(2, "0");
    return `${rok}-${mesic}-${den}`;
}

let nactenyTurnaj = null;
let puvodniPocetTymu = 0;

const datumInput = document.getElementById("tDatum");
if (datumInput) {
    datumInput.setAttribute("min", getLokalniDnesISO());
}

async function getSporty() {
    const tSport = document.getElementById("tSport");
    try {
        const response = await fetch(`${API_URL}/turnament/sports`, {
            credentials: "include",
        });

        if (!response.ok) {
            if (tSport) {
                tSport.innerHTML = `<option value="" disabled selected>Sporty se nepodařilo načíst</option>`;
            }
            return;
        }

        const data = await response.json();
        zobrazSporty(data.data.sporty);
    } catch (error) {
        console.error("Nepodařilo se načíst sporty:", error);
    }
}

function zobrazSporty(sporty) {
    const tSport = document.getElementById("tSport");
    if (!tSport) return;

    tSport.innerHTML = `<option value="" disabled selected>Vyberte sport</option>`;

    sporty.forEach(sport => {
        const option = document.createElement("option");
        option.value = sport;
        const sFormatovanyText = sport.replaceAll("_", " ").toLowerCase();
        option.textContent = sFormatovanyText.charAt(0).toUpperCase() + sFormatovanyText.slice(1);
        tSport.appendChild(option);
    });
}

function jePocetPlatny(pocet) {
    return pocet >= 2 && (pocet & (pocet - 1)) === 0;
}

function jePocetSkupinPlatny(pocet) {
    return pocet === 1 || (pocet & (pocet - 1)) === 0;
}


function synchronizujTymyZDom() {
    if (!nactenyTurnaj) return;
    const bloky = document.querySelectorAll(".tym-block");
    if (bloky.length === 0) return;

    nactenyTurnaj.tymy = Array.from(bloky).map((block, index) => {
        const puvodni = nactenyTurnaj.tymy?.[index] || {};
        return {
            ...puvodni,
            nazev: block.querySelector(".t-nazev-input")?.value ?? "",
            trida: block.querySelector(".t-trida-input")?.value ?? "",
            jeNasTym: block.querySelector(".t-je-nas-tym")?.checked ?? false,
        };
    });
}

function aktualizujVarovaniPregenerovani() {
    const varovaniEl = document.getElementById("pregenerovaniVarovani");
    if (!varovaniEl || !nactenyTurnaj) return;

    const aktualniPocet = document.querySelectorAll(".tym-block").length;
    const zmenenPocet = aktualniPocet !== puvodniPocetTymu;
    const zmenenoTretiMisto = document.getElementById("tOTretiMisto")?.checked !== (nactenyTurnaj.hratOTretiMisto ?? true);

    let zmenenySkupiny = false;
    if (nactenyTurnaj.typ === "SKUPINY_PLAYOFF") {
        const noveSkupiny = Number(document.getElementById("tPocetSkupin")?.value || 0);
        const noviPostupujici = Number(document.getElementById("tPocetPostupujicich")?.value || 0);
        zmenenySkupiny = noveSkupiny !== nactenyTurnaj.pocetSkupin || noviPostupujici !== nactenyTurnaj.pocetPostupujicich;
    }

    if (zmenenPocet || zmenenoTretiMisto || zmenenySkupiny) {
        varovaniEl.classList.remove("d-none");
    } else {
        varovaniEl.classList.add("d-none");
    }
}

function aktualizujSkupinyOptions(preferovaneSkupiny = null, preferovaniPostupujici = null) {
    const teamCount = document.querySelectorAll(".tym-block").length;
    const selectSkupin = document.getElementById("tPocetSkupin");
    const skupinyMsg = document.getElementById("skupinyMsg");

    if (!selectSkupin) return;

    const aktualniVyberSkupin = preferovaneSkupiny ?? Number(selectSkupin.value);
    const platneDelitele = [];

    for (let index = 1; index <= teamCount; index++) {
        if (
            teamCount % index === 0 &&
            teamCount / index >= 2 &&
            jePocetSkupinPlatny(index)
        ) {
            platneDelitele.push(index);
        }
    }

    selectSkupin.innerHTML = platneDelitele
        .map(d => `<option value="${d}" ${d === aktualniVyberSkupin ? "selected" : ""}>${d}</option>`)
        .join("");

    if (skupinyMsg) {
        if (platneDelitele.length === 0 || teamCount < 3) {
            skupinyMsg.textContent = "Pro skupinovou fázi zvolte takový počet týmů, aby je šlo rovnoměrně rozdělit do skupin (např. 4, 6, 8, 12 nebo 16).";
            skupinyMsg.className = "small text-warning fw-semibold mb-3";
        } else {
            skupinyMsg.classList.add("d-none");
        }
    }

    aktualizujPostupujiciOptions(preferovaniPostupujici);
}

function aktualizujPostupujiciOptions(preferovaniPostupujici = null) {
    const teamCount = document.querySelectorAll(".tym-block").length;
    const selectSkupin = document.getElementById("tPocetSkupin");
    const selectPostupujicich = document.getElementById("tPocetPostupujicich");

    if (!selectSkupin || !selectPostupujicich) return;

    const aktualniVyber = preferovaniPostupujici ?? Number(selectPostupujicich.value);
    const pocetSkupin = Number(selectSkupin.value);

    if (!pocetSkupin) {
        selectPostupujicich.innerHTML = "";
        return;
    }

    const tymyNaSkupinu = teamCount / pocetSkupin;
    const platnePocty = [];

    for (let index = 1; index <= tymyNaSkupinu; index++) {
        const celkemPostupujicich = pocetSkupin * index;

        if (
            celkemPostupujicich < teamCount &&
            jePocetPlatny(celkemPostupujicich)
        ) {
            platnePocty.push(index);
        }
    }

    selectPostupujicich.innerHTML = platnePocty
        .map(p => `<option value="${p}" ${p === aktualniVyber ? "selected" : ""}>${p}</option>`)
        .join("");
}

function aktualizujPocetTymuBadge() {
    const badge = document.getElementById("tymCountBadge");
    if (!badge || !nactenyTurnaj) return;

    const pocet = document.querySelectorAll(".tym-block").length;
    const zvolenyTyp = nactenyTurnaj.typ || "PLAYOFF";
    const sklonovani = pocet === 1 ? "tým" : (pocet >= 2 && pocet <= 4 ? "týmy" : "týmů");

    if (zvolenyTyp === "PLAYOFF") {
        const platny = jePocetPlatny(pocet);
        badge.className = platny
            ? "badge rounded-pill px-3 py-2 bg-success bg-opacity-10 text-success fw-semibold"
            : "badge rounded-pill px-3 py-2 bg-warning bg-opacity-10 text-warning fw-semibold";
        badge.textContent = platny
            ? `${pocet} ${sklonovani} - připraveno`
            : `${pocet} ${sklonovani} - pro Playoff zvolte 2, 4, 8 nebo 16`;
    } else {
        const maSkupiny = document.getElementById("tPocetSkupin")?.options.length > 0 && pocet >= 3;
        badge.className = maSkupiny
            ? "badge rounded-pill px-3 py-2 bg-success bg-opacity-10 text-success fw-semibold"
            : "badge rounded-pill px-3 py-2 bg-warning bg-opacity-10 text-warning fw-semibold";
        badge.textContent = maSkupiny
            ? `${pocet} ${sklonovani} - připraveno`
            : `${pocet} ${sklonovani} - doplňte týmy pro skupiny`;
    }
}

function vykresliTymyForm(tymy) {
    const container = document.getElementById("tymyContainer");
    if (!container) return;

    container.innerHTML = "";

    if (!tymy || tymy.length === 0) {
        container.innerHTML = `<p class="text-muted small text-center py-3">Žádné týmy. Přidejte alespoň dva týmy tlačítkem níže.</p>`;
        aktualizujPocetTymuBadge();
        aktualizujVarovaniPregenerovani();
        return;
    }

    const zakazatSmazani = tymy.length <= 2;

    tymy.forEach((tym, tymIndex) => {
        const tymBlock = document.createElement("div");
        tymBlock.className = "tym-block mb-3";
        tymBlock.dataset.tymIndex = tymIndex;

        const bezpecnyNazev = (tym.nazev || "").replace(/"/g, "&quot;");
        const bezpecnaTrida = normalizujTridu(tym.trida).replace(/"/g, "&quot;");

        tymBlock.innerHTML = `
            <div class="tym-header">
                <span class="tym-heading fw-bold text-main">Tým #${tymIndex + 1}</span>
                <button type="button" class="btn btn-remove-team btn-smaz-tym" ${zakazatSmazani ? "disabled" : ""}>Smazat tým</button>
            </div>
            <div class="tym-body">
                <div class="row g-2">
                    <div class="col-sm-7">
                        <input type="text" class="form-control form-control-sm t-nazev-input" placeholder="Název týmu *" value="${bezpecnyNazev}" required>
                        <div class="invalid-feedback">Zadejte název týmu.</div>
                    </div>
                    <div class="col-sm-5">
                        <input type="text" class="form-control form-control-sm t-trida-input" placeholder="Třída (např. 4.A)" value="${bezpecnaTrida}">
                    </div>
                </div>
                <label class="d-flex align-items-center gap-2 small mt-2 mb-1">
                    <input type="checkbox" class="form-check-input m-0 t-je-nas-tym" ${tym.jeNasTym || tym.trida?.trim() ? "checked" : ""}>
                    <span>Tým naší školy (OA a VOŠ Valašské Meziříčí)</span>
                </label>
            </div>
        `;

        container.appendChild(tymBlock);
    });

    pridejEventListeneryKTymum();

    if (nactenyTurnaj?.typ === "SKUPINY_PLAYOFF") {
        aktualizujSkupinyOptions();
    }
    aktualizujPocetTymuBadge();
    aktualizujVarovaniPregenerovani();
}

function pridejEventListeneryKTymum() {
    const container = document.getElementById("tymyContainer");
    if (!container) return;

    container.querySelectorAll(".btn-smaz-tym").forEach(btn => {
        btn.addEventListener("click", (e) => {
            synchronizujTymyZDom();
            const block = e.target.closest(".tym-block");
            const index = parseInt(block.dataset.tymIndex, 10);
            nactenyTurnaj.tymy.splice(index, 1);
            vykresliTymyForm(nactenyTurnaj.tymy);
        });
    });

    container.querySelectorAll(".t-nazev-input").forEach(input => {
        input.addEventListener("input", (e) => {
            if (e.target.classList.contains("is-invalid") && e.target.value.trim() !== "") {
                e.target.classList.remove("is-invalid");
            }
        });
    });

    container.querySelectorAll(".t-trida-input").forEach(input => {
        input.addEventListener("input", (e) => {
            if (!e.target.value.trim()) return;
            const checkbox = e.target.closest(".tym-block")?.querySelector(".t-je-nas-tym");
            if (checkbox) checkbox.checked = true;
        });
        input.addEventListener("blur", (e) => {
            e.target.value = normalizujTridu(e.target.value);
        });
    });
}

const btnPridatTymEl = document.getElementById("btnPridatTym");
if (btnPridatTymEl) {
    btnPridatTymEl.addEventListener("click", () => {
        if (!nactenyTurnaj) nactenyTurnaj = { tymy: [] };
        synchronizujTymyZDom();
        if (!nactenyTurnaj.tymy) nactenyTurnaj.tymy = [];
        nactenyTurnaj.tymy.push({ nazev: "", trida: "", jeNasTym: false });
        vykresliTymyForm(nactenyTurnaj.tymy);
    });
}

document.getElementById("tPocetSkupin")?.addEventListener("change", () => {
    aktualizujPostupujiciOptions();
    aktualizujVarovaniPregenerovani();
});

document.getElementById("tPocetPostupujicich")?.addEventListener("change", aktualizujVarovaniPregenerovani);
document.getElementById("tOTretiMisto")?.addEventListener("change", aktualizujVarovaniPregenerovani);

async function nactiDataTurnaje() {
    const params = new URLSearchParams(window.location.search);
    const turnajId = params.get("id");
    const formMsg = document.getElementById("formMsg");

    if (!turnajId) {
        if (formMsg) {
            formMsg.textContent = "Chybí ID turnaje v URL adrese.";
            formMsg.className = "alert alert-danger small py-2 px-3 mb-3 fw-semibold";
        }
        return;
    }

    await getSporty();

    try {
        const response = await fetch(`${API_URL}/turnament/${turnajId}`, {
            credentials: "include"
        });
        const result = await response.json();

        if (!response.ok) {
            if (formMsg) {
                formMsg.textContent = result.error || "Nepodařilo se načíst data turnaje.";
                formMsg.className = "alert alert-danger small py-2 px-3 mb-3 fw-semibold";
            }
            return;
        }

        nactenyTurnaj = result.data.turnaj;
        puvodniPocetTymu = nactenyTurnaj.tymy?.length || 0;

        if (nactenyTurnaj.stav === "PROBIHA" || nactenyTurnaj.stav === "DOKONCENO") {
            window.location.href = "pristup-odepren.html";
            return;
        }

        document.getElementById("tNazev").value = nactenyTurnaj.nazev || "";
        document.getElementById("tSport").value = nactenyTurnaj.sport || "";
        document.getElementById("tLokace").value = nactenyTurnaj.lokace || "";

        if (nactenyTurnaj.datum) {
            document.getElementById("tDatum").value = nactenyTurnaj.datum.split("T")[0];
        }

        document.getElementById("tTyp").value = nactenyTurnaj.typ || "PLAYOFF";

        if (document.getElementById("tOTretiMisto")) {
            document.getElementById("tOTretiMisto").checked = nactenyTurnaj.hratOTretiMisto ?? nactenyTurnaj.oTretiMisto ?? true;
        }

        vykresliTymyForm(nactenyTurnaj.tymy);

        if (nactenyTurnaj.typ === "SKUPINY_PLAYOFF") {
            document.getElementById("skupinyFields")?.classList.remove("d-none");
            aktualizujSkupinyOptions(nactenyTurnaj.pocetSkupin, nactenyTurnaj.pocetPostupujicich);
        }

    } catch (error) {
        console.error("Chyba při načítání turnaje:", error);
        if (formMsg) {
            formMsg.textContent = "Chyba při komunikaci se serverem.";
            formMsg.className = "alert alert-danger small py-2 px-3 mb-3 fw-semibold";
        }
    }
}

nactiDataTurnaje();

const formular = document.getElementById("formular");
const formMsg = document.getElementById("formMsg");

if (formular) {
    formular.addEventListener("input", (e) => {
        if (e.target.classList.contains("is-invalid")) {
            e.target.classList.remove("is-invalid");
        }
    });

    formular.addEventListener("submit", async (e) => {
        e.preventDefault();

        const submitBtn = formular.querySelector("button[type='submit']");
        const puvodniText = submitBtn.innerText;
        submitBtn.innerText = "Ukládám...";
        submitBtn.disabled = true;

        const params = new URLSearchParams(window.location.search);
        const turnajId = params.get("id");

        let isValid = true;
        const chyby = [];
        formMsg.classList.add("d-none");
        formMsg.innerHTML = "";

        const nazevInput = document.getElementById("tNazev");
        if (nazevInput && nazevInput.value.trim() === "") {
            nazevInput.classList.add("is-invalid");
            chyby.push("Vyplňte název turnaje.");
            isValid = false;
        }

        const sportInput = document.getElementById("tSport");
        if (sportInput && sportInput.value.trim() === "") {
            sportInput.classList.add("is-invalid");
            chyby.push("Vyberte sport ze seznamu.");
            isValid = false;
        }

        if (datumInput && datumInput.value.trim() === "") {
            datumInput.classList.add("is-invalid");
            chyby.push("Vyberte datum konání turnaje.");
            isValid = false;
        }

        const sbiraneTymy = [];
        let chybiNazevTymu = false;

        document.querySelectorAll(".tym-block").forEach(block => {
            const nazevEl = block.querySelector(".t-nazev-input");
            const nazev = nazevEl.value.trim();
            const trida = normalizujTridu(block.querySelector(".t-trida-input").value);
            const jeNasTym = block.querySelector(".t-je-nas-tym").checked;

            if (!nazev) {
                nazevEl.classList.add("is-invalid");
                chybiNazevTymu = true;
                isValid = false;
            } else {
                sbiraneTymy.push({ nazev, trida, jeNasTym });
            }
        });

        if (chybiNazevTymu) {
            chyby.push("Doplňte název u všech zúčastněných týmů.");
        }

        if (sbiraneTymy.length < 2) {
            chyby.push("Turnaj musí obsahovat alespoň 2 týmy.");
            isValid = false;
        }

        if (nactenyTurnaj?.typ === "PLAYOFF" && !jePocetPlatny(sbiraneTymy.length)) {
            chyby.push(`Pro typ Playoff musí být počet týmů 2, 4, 8 nebo 16 (aktuálně máte ${sbiraneTymy.length}).`);
            isValid = false;
        }

        if (nactenyTurnaj?.typ === "SKUPINY_PLAYOFF") {
            if (sbiraneTymy.length < 3 || !document.getElementById("tPocetSkupin")?.value) {
                chyby.push("Pro skupinovou fázi zvolte platný počet týmů dělitelný do skupin (např. 4, 6, 8, 12).");
                isValid = false;
            }
        }

        if (!isValid) {
            formMsg.innerHTML = chyby.map(ch => `<div>${ch}</div>`).join("");
            formMsg.className = "alert alert-danger small py-2 px-3 mb-3";

            const prvniChyba = formular.querySelector(".is-invalid");
            if (prvniChyba) {
                prvniChyba.scrollIntoView({ behavior: "smooth", block: "center" });
                prvniChyba.focus({ preventScroll: true });
            }

            submitBtn.innerText = puvodniText;
            submitBtn.disabled = false;
            return;
        }

        const tOTretiMistoEl = document.getElementById("tOTretiMisto");
        const hratOTretiMisto = tOTretiMistoEl ? tOTretiMistoEl.checked : (nactenyTurnaj.hratOTretiMisto ?? true);

        const dataKUprave = {
            nazev: document.getElementById("tNazev").value.trim(),
            sport: document.getElementById("tSport").value,
            lokace: document.getElementById("tLokace").value.trim(),
            datum: new Date(document.getElementById("tDatum").value).toISOString(),
            typ: nactenyTurnaj.typ,
            hratOTretiMisto: hratOTretiMisto,
            pocetSkupin: nactenyTurnaj.typ === "SKUPINY_PLAYOFF" ? Number(document.getElementById("tPocetSkupin").value) : null,
            pocetPostupujicich: nactenyTurnaj.typ === "SKUPINY_PLAYOFF" ? Number(document.getElementById("tPocetPostupujicich").value) : null,
            tymy: sbiraneTymy
        };

        try {
            formMsg.className = "alert alert-secondary small py-2 px-3 mb-3 fw-semibold";
            formMsg.textContent = "Ukládám změny...";

            const response = await fetch(`${API_URL}/turnament/${turnajId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify(dataKUprave)
            });

            const result = await response.json();

            if (!response.ok) {
                document.querySelectorAll('.is-invalid').forEach(el => el.classList.remove('is-invalid'));

                let chybovaZprava = "";

                if (result.errors && typeof result.errors === "object") {
                    Object.entries(result.errors).forEach(([path, message]) => {
                        if (!message) return;
                        if (!chybovaZprava) chybovaZprava = message;

                        const parts = path.split('.');
                        if (parts[0] === "nazev") {
                            document.getElementById("tNazev")?.classList.add("is-invalid");
                        } else if (parts[0] === "sport") {
                            document.getElementById("tSport")?.classList.add("is-invalid");
                        } else if (parts[0] === "datum") {
                            document.getElementById("tDatum")?.classList.add("is-invalid");
                        }
                    });
                }

                if (!chybovaZprava) {
                    chybovaZprava = result.error || result.message || "Uložení změn se nezdařilo. Zkontrolujte vyplněné údaje.";
                }

                formMsg.className = "alert alert-danger small py-2 px-3 mb-3 fw-semibold";
                formMsg.textContent = chybovaZprava;

                if (typeof ukazGlobalniToast === "function") {
                    ukazGlobalniToast(chybovaZprava, "danger");
                }

                submitBtn.innerText = puvodniText;
                submitBtn.disabled = false;
                return;
            }

            formMsg.className = "alert alert-success small py-2 px-3 mb-3 fw-semibold";
            formMsg.textContent = "Změny byly úspěšně uloženy! Přesměrovávám na přehled turnajů...";

            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Změny byly úspěšně uloženy!", "success");
            }

            setTimeout(() => {
                window.location.href = "turnaje.html";
            }, 1500);

        } catch (error) {
            console.error("Chyba při ukládání:", error);
            formMsg.className = "alert alert-danger small py-2 px-3 mb-3 fw-semibold";
            formMsg.textContent = "Nepodařilo se připojit k serveru. Zkontrolujte připojení a zkuste to znovu.";

            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Nepodařilo se připojit k serveru.", "danger");
            }

            submitBtn.innerText = puvodniText;
            submitBtn.disabled = false;
        }
    });
}