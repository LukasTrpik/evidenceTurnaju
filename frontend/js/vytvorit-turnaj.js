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
        if (tSport) {
            tSport.innerHTML = `<option value="" disabled selected>Chyba připojení při načítání sportů</option>`;
        }
    }
}

function zobrazSporty(sporty) {
    const tSport = document.getElementById("tSport");
    if (!tSport) return;

    tSport.innerHTML = `<option value="" disabled selected>Vyberte sport</option>`;

    if (sporty.length === 0) {
        tSport.innerHTML += `<option value="" disabled>Žádné dostupné sporty</option>`;
        return;
    }

    sporty.forEach(sport => {
        const option = document.createElement("option");
        option.value = sport;
        const sFormatovanyText = sport.replaceAll("_", " ").toLowerCase();
        option.textContent = sFormatovanyText.charAt(0).toUpperCase() + sFormatovanyText.slice(1);
        tSport.appendChild(option);
    });
}

getSporty();

const typ = document.getElementById("tTyp");
const skupinyFields = document.getElementById("skupinyFields");
const skupinyMsg = document.getElementById("skupinyMsg");

if (typ && skupinyFields) {
    typ.addEventListener("change", () => {
        if (typ.value === "SKUPINY_PLAYOFF") {
            skupinyFields.classList.remove("d-none");
            aktualizujSkupinyOptions();
        } else {
            skupinyFields.classList.add("d-none");
            if (skupinyMsg) skupinyMsg.classList.add("d-none");
        }
        aktualizujPocetTymuBadge();
    });
}

function precislujTymy() {
    const tymy = document.querySelectorAll(".tym-block");
    tymy.forEach((tymDiv, index) => {
        const heading = tymDiv.querySelector(".tym-heading");
        if (heading) heading.textContent = `Tým #${index + 1}`;
    });
}

function aktualizujMazaniTymu() {
    const tymy = document.querySelectorAll(".tym-block");
    const tlacitka = document.querySelectorAll("[data-remove-tym]");

    tlacitka.forEach(tlacitko => {
        tlacitko.disabled = tymy.length <= 2;
    });
}

function pridatTym() {
    const div = document.createElement("div");
    div.className = "tym-block mb-3";
    div.innerHTML = `
        <div class="tym-header">
            <span class="tym-heading fw-bold text-main">Tým</span>
            <button type="button" class="btn btn-remove-team" data-remove-tym>Smazat tým</button>
        </div>
        <div class="tym-body">
            <div class="row g-2 mb-3">
                <div class="col-sm-7">
                    <input type="text" class="form-control form-control-sm tym-nazev" placeholder="Název týmu *">
                    <div class="invalid-feedback">Zadejte název týmu.</div>
                </div>
                <div class="col-sm-5">
                    <input type="text" class="form-control form-control-sm tym-trida" placeholder="Třída (např. 3.A)">
                </div>
            </div>
            <label class="d-flex align-items-center gap-2 small mt-2 mb-3">
                <input type="checkbox" class="form-check-input m-0 tym-je-nas">
                <span>Tým naší školy (OA a VOŠ Valašské Meziříčí)</span>
            </label>
            <div class="mb-2">
                <span class="text-muted small fw-semibold d-block mb-2">Soupiska hráčů (nepovinné)</span>
                <div class="hraci-list d-flex flex-column gap-2 mb-2"></div>
            </div>
            <button type="button" class="btn btn-add-player" data-add-hrac>+ Přidat hráče</button>
        </div>
    `;

    document.getElementById("tymyList").appendChild(div);
    pridatHrace(div);
    aktualizujMazaniTymu();
}

function pridatHrace(tymDiv) {
    const row = document.createElement("div");
    row.className = "hrac-row";
    row.innerHTML = `
        <input type="text" class="form-control form-control-sm hrac-jmeno" placeholder="Jméno">
        <input type="text" class="form-control form-control-sm hrac-prijmeni" placeholder="Příjmení">
        <input type="number" min="1" max="999" class="form-control form-control-sm hrac-cislo" placeholder="Číslo">
        <button type="button" class="btn btn-remove-player" data-remove-hrac aria-label="Smazat hráče">&times;</button>
    `;
    tymDiv.querySelector(".hraci-list").appendChild(row);
}

const btnAddTym = document.getElementById("btnAddTym");
if (btnAddTym) {
    btnAddTym.addEventListener("click", () => {
        pridatTym();
        precislujTymy();
        if (typ && typ.value === "SKUPINY_PLAYOFF") {
            aktualizujSkupinyOptions();
        }
        aktualizujPocetTymuBadge();
    });
}

const tymyListEl = document.getElementById("tymyList");
if (tymyListEl) {
    tymyListEl.addEventListener("click", (e) => {
        if (e.target.matches("[data-add-hrac]")) {
            pridatHrace(e.target.closest(".tym-block"));
        }
        if (e.target.matches("[data-remove-hrac]")) {
            e.target.closest(".hrac-row").remove();
        }
        if (e.target.matches("[data-remove-tym]")) {
            e.target.closest(".tym-block").remove();
            precislujTymy();
            aktualizujMazaniTymu();
            if (typ && typ.value === "SKUPINY_PLAYOFF") {
                aktualizujSkupinyOptions();
            }
            aktualizujPocetTymuBadge();
        }
    });

    tymyListEl.addEventListener("input", (event) => {
        if (!(event.target instanceof HTMLInputElement) || !event.target.matches(".tym-trida")) return;
        if (!event.target.value.trim()) return;

        const checkbox = event.target.closest(".tym-block")?.querySelector(".tym-je-nas");
        if (checkbox) checkbox.checked = true;
    });
}

function jePocetPlatny(pocet) {
    return pocet >= 2 && (pocet & (pocet - 1)) === 0;
}

function jePocetSkupinPlatny(pocet) {
    return pocet === 1 || (pocet & (pocet - 1)) === 0;
}

function aktualizujSkupinyOptions() {
    const teamCount = document.querySelectorAll(".tym-block").length;
    const selectSkupin = document.getElementById("tPocetSkupin");

    if (!selectSkupin) return;

    let platneDelitele = [];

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
        .map(d => `<option value="${d}">${d}</option>`)
        .join("");

    if (skupinyMsg) {
        if (platneDelitele.length === 0 || teamCount < 3) {
            skupinyMsg.textContent = "Pro skupinovou fázi přidejte další týmy (např. 4, 6, 8, 12 nebo 16 týmů), aby je šlo rovnoměrně rozdělit do skupin.";
            skupinyMsg.className = "small text-warning fw-semibold mb-3";
        } else {
            skupinyMsg.classList.add("d-none");
        }
    }

    aktualizujPostupujiciOptions();
}

function aktualizujPocetTymuBadge() {
    const badge = document.getElementById("tymCountBadge");
    if (!badge) return;

    const pocet = document.querySelectorAll(".tym-block").length;
    const zvolenyTyp = document.getElementById("tTyp")?.value || "PLAYOFF";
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

function aktualizujPostupujiciOptions() {
    const teamCount = document.querySelectorAll(".tym-block").length;
    const selectSkupin = document.getElementById("tPocetSkupin");
    const selectPostupujicich = document.getElementById("tPocetPostupujicich");

    if (!selectSkupin || !selectPostupujicich) return;

    const pocetSkupin = Number(selectSkupin.value);

    if (!pocetSkupin) {
        selectPostupujicich.innerHTML = "";
        return;
    }

    const tymyNaSkupinu = teamCount / pocetSkupin;
    let platnePocty = [];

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
        .map(p => `<option value="${p}">${p}</option>`)
        .join("");
}

const selectSkupinEl = document.getElementById("tPocetSkupin");
if (selectSkupinEl) {
    selectSkupinEl.addEventListener("change", aktualizujPostupujiciOptions);
}

pridatTym();
pridatTym();
precislujTymy();
aktualizujPocetTymuBadge();

const formular = document.getElementById("formular");
const formMsg = document.getElementById("formMsg");

function getRequiredInputs() {
    return [
        document.getElementById("tNazev"),
        document.getElementById("tSport"),
        document.getElementById("tDatum"),
        ...document.querySelectorAll(".tym-nazev"),
    ].filter(Boolean);
}

function validujDatumInput(input) {
    if (!input) return true;
    const hodnota = input.value.trim();
    const feedback = document.getElementById("tDatumFeedback");

    if (!hodnota) {
        if (feedback) feedback.textContent = "Vyberte datum konání turnaje.";
        input.classList.add("is-invalid");
        return false;
    }

    if (hodnota < getLokalniDnesISO()) {
        if (feedback) feedback.textContent = "Datum konání nemůže být v minulosti.";
        input.classList.add("is-invalid");
        return false;
    }

    input.classList.remove("is-invalid");
    return true;
}

if (formular) {
    formular.addEventListener("input", (e) => {
        if (e.target.classList.contains("is-invalid")) {
            e.target.classList.remove("is-invalid");
        }
    });

    formular.addEventListener("blur", (e) => {
        const target = e.target;
        if (target.classList.contains("tym-trida")) {
            target.value = normalizujTridu(target.value);
            return;
        }
        if (target.id === "tDatum") {
            validujDatumInput(target);
            return;
        }
        const isRequired = getRequiredInputs().includes(target);
        if (isRequired) {
            if (target.value.trim() === "") {
                target.classList.add("is-invalid");
            } else {
                target.classList.remove("is-invalid");
            }
        }
    }, true);

    formular.addEventListener("submit", async (e) => {
        e.preventDefault();

        const submitBtn = formular.querySelector("button[type='submit']");
        const puvodniText = submitBtn.innerText;
        submitBtn.innerText = "Ukládám...";
        submitBtn.disabled = true;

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

        if (!validujDatumInput(datumInput)) {
            chyby.push(datumInput?.value.trim() ? "Datum konání nemůže být v minulosti." : "Vyberte datum konání turnaje.");
            isValid = false;
        }

        const tymyBlocks = document.querySelectorAll(".tym-block");
        let chybiNazevTymu = false;
        let neuplnyHrac = false;

        tymyBlocks.forEach((tymDiv) => {
            const tymNazevInput = tymDiv.querySelector(".tym-nazev");
            if (tymNazevInput && tymNazevInput.value.trim() === "") {
                tymNazevInput.classList.add("is-invalid");
                chybiNazevTymu = true;
                isValid = false;
            }

            tymDiv.querySelectorAll(".hrac-row").forEach((hracRow) => {
                const jmenoEl = hracRow.querySelector(".hrac-jmeno");
                const prijmeniEl = hracRow.querySelector(".hrac-prijmeni");
                const cisloEl = hracRow.querySelector(".hrac-cislo");

                const jmeno = jmenoEl.value.trim();
                const prijmeni = prijmeniEl.value.trim();
                const cislo = cisloEl.value.trim();

                if ((jmeno || prijmeni || cislo) && (!jmeno || !prijmeni)) {
                    if (!jmeno) jmenoEl.classList.add("is-invalid");
                    if (!prijmeni) prijmeniEl.classList.add("is-invalid");
                    neuplnyHrac = true;
                    isValid = false;
                }
            });
        });

        if (chybiNazevTymu) {
            chyby.push("Doplňte název u všech přidaných týmů.");
        }

        if (neuplnyHrac) {
            chyby.push("U hráčů na soupisce vyplňte jméno i příjmení, nebo prázdný řádek smažte.");
        }

        if (tymyBlocks.length < 2) {
            chyby.push("Turnaj musí obsahovat alespoň 2 týmy.");
            isValid = false;
        }

        if (typ && typ.value === "PLAYOFF" && !jePocetPlatny(tymyBlocks.length)) {
            chyby.push(`Pro typ Playoff musí být počet týmů 2, 4, 8 nebo 16 (aktuálně máte ${tymyBlocks.length}).`);
            isValid = false;
        }

        if (typ && typ.value === "SKUPINY_PLAYOFF") {
            if (tymyBlocks.length < 3 || !document.getElementById("tPocetSkupin")?.value) {
                chyby.push("Pro skupinovou fázi přidejte alespoň 4 týmy dělitelné do skupin (např. 4, 6, 8, 12).");
                isValid = false;
            }
        }

        if (!isValid) {
            formMsg.innerHTML = chyby.map(ch => `<div> ${ch}</div>`).join("");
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

        const turnajData = {
            nazev: document.getElementById("tNazev").value.trim(),
            sport: document.getElementById("tSport").value,
            lokace: document.getElementById("tLokace").value.trim(),
            datum: new Date(document.getElementById("tDatum").value).toISOString(),
            typ: document.getElementById("tTyp").value,
            pocetSkupin: document.getElementById("tTyp").value === "SKUPINY_PLAYOFF" ? Number(document.getElementById("tPocetSkupin").value) : null,
            pocetPostupujicich: document.getElementById("tTyp").value === "SKUPINY_PLAYOFF" ? Number(document.getElementById("tPocetPostupujicich").value) : null,
            hratOTretiMisto: document.getElementById("tOTretiMisto").checked,
            tymy: []
        };

        tymyBlocks.forEach(tymDiv => {
            const tymNazev = tymDiv.querySelector(".tym-nazev").value.trim();
            const tymTrida = normalizujTridu(tymDiv.querySelector(".tym-trida").value);

            const soupiska = [];
            tymDiv.querySelectorAll(".hrac-row").forEach(hracRow => {
                const jmeno = hracRow.querySelector(".hrac-jmeno").value.trim();
                const prijmeni = hracRow.querySelector(".hrac-prijmeni").value.trim();
                const cislo = hracRow.querySelector(".hrac-cislo").value ? Number(hracRow.querySelector(".hrac-cislo").value) : null;

                if (jmeno && prijmeni) {
                    soupiska.push({ jmeno, prijmeni, cislo });
                }
            });

            turnajData.tymy.push({
                nazev: tymNazev,
                trida: tymTrida,
                jeNasTym: tymDiv.querySelector(".tym-je-nas").checked,
                soupiska: soupiska
            });
        });

        try {
            const response = await fetch(`${API_URL}/turnament/create-turnament`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify(turnajData)
            });

            const result = await response.json();

            if (!response.ok) {
                document.querySelectorAll('.is-invalid').forEach(el => el.classList.remove('is-invalid'));

                let chybovaZprava = "";

                if (result.errors && typeof result.errors === "object") {
                    const errorValues = Object.values(result.errors).filter(val => typeof val === "string" && val.trim() !== "");
                    if (errorValues.length > 0) {
                        chybovaZprava = errorValues[0];
                    }
                }

                if (!chybovaZprava || chybovaZprava === "Zkontrolujte prosím zadaná data.") {
                    if (result.message && result.message !== "Zkontrolujte prosím zadaná data.") {
                        chybovaZprava = result.message;
                    } else if (result.error) {
                        chybovaZprava = result.error;
                    } else {
                        chybovaZprava = "Turnaj se nepodařilo uložit. Zkontrolujte prosím vyplněné údaje a počet týmů.";
                    }
                }

                formMsg.textContent = chybovaZprava;
                formMsg.className = "alert alert-danger small py-2 px-3 mb-3 fw-semibold";

                submitBtn.innerText = puvodniText;
                submitBtn.disabled = false;
                return;
            }

            formMsg.className = "alert alert-success small py-2 px-3 mb-3 fw-semibold";
            formMsg.textContent = "Turnaj byl úspěšně vytvořen! Přesměrovávám na přehled turnajů...";

            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Turnaj byl úspěšně vytvořen!", "success");
            }

            setTimeout(() => {
                window.location.href = "turnaje.html";
            }, 1500);

        } catch (error) {
            formMsg.className = "alert alert-danger small py-2 px-3 mb-3 fw-semibold";
            formMsg.textContent = "Nepodařilo se připojit k serveru. Zkontrolujte připojení a zkuste to znovu.";
            submitBtn.innerText = puvodniText;
            submitBtn.disabled = false;

            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Nepodařilo se připojit k serveru.", "danger");
            }
        }
    });
}