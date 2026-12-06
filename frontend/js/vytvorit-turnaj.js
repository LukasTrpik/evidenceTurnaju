vyzadujRoli("UCITEL", "ADMIN");

function normalizujTridu(trida) {
    if (!trida) return "";
    const ciste = trida.trim().toUpperCase().replace(/[\s.-]+/g, "");
    const shoda = ciste.match(/^([1-9])([A-Z]+)$/);
    return shoda ? `${shoda[1]}.${shoda[2]}` : trida.trim().toUpperCase();
}

const dnes = new Date().toISOString().split("T")[0];
const datumInput = document.getElementById("tDatum");
if (datumInput) {
    datumInput.setAttribute("min", dnes);
}

async function getSporty() {
    try {
        const response = await fetch(`${API_URL}/turnament/sports`, {
            credentials: "include",
        });

        if (!response.ok) {
            console.error("Nepodařilo se načíst sporty:", response.status);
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

if (typ && skupinyFields) {
    typ.addEventListener("change", () => {
        if (typ.value === "SKUPINY_PLAYOFF") {
            skupinyFields.classList.remove("d-none");
            aktualizujSkupinyOptions();
        } else {
            skupinyFields.classList.add("d-none");
        }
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
                    <div class="invalid-feedback">Název týmu je povinný.</div>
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
        <input type="number" min="1" class="form-control form-control-sm hrac-cislo" placeholder="Číslo">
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
            if (typ && typ.value === "SKUPINY_PLAYOFF") {
                aktualizujMazaniTymu();
                aktualizujSkupinyOptions();
            }
        }
    });

    tymyListEl.addEventListener("input", (event) => {
        if (!(event.target instanceof HTMLInputElement) || !event.target.matches(".tym-trida")) return;
        if (!event.target.value.trim()) return;

        const checkbox = event.target.closest(".tym-block")?.querySelector(".tym-je-nas");
        if (checkbox) checkbox.checked = true;
    });
}

pridatTym();
pridatTym();
precislujTymy();

function jePocetPlatny(pocet) {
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
            jePocetPlatny(index)
        ) {
            platneDelitele.push(index);
        }
    }

    selectSkupin.innerHTML = platneDelitele
        .map(d => `<option value="${d}">${d}</option>`)
        .join("");

    aktualizujPostupujiciOptions();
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
        formMsg.innerHTML = ""; 
        formMsg.className = "small mb-3 text-danger fw-bold";

        const requiredInputs = getRequiredInputs();

        requiredInputs.forEach(input => {
            if (input.value.trim() === "") {
                input.classList.add("is-invalid");
                isValid = false;
            } else {
                input.classList.remove("is-invalid");
            }
        });

        const tymyBlocks = document.querySelectorAll(".tym-block");
        if (tymyBlocks.length < 2) {
            formMsg.innerHTML += "Turnaj musí obsahovat alespoň 2 týmy.<br>";
            isValid = false;
        }
        
        if (typ && typ.value === "SKUPINY_PLAYOFF") {
            if (tymyBlocks.length < 3) {
                formMsg.innerHTML += "Turnaj musí obsahovat alespoň 3 týmy.<br>";
                isValid = false;
            }
        }

        if (!isValid) {
            formMsg.innerHTML += "Prosím, opravte chyby ve formuláři.";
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
                
                if (jmeno || prijmeni) {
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
                        chybovaZprava = "Zkontrolujte data ve formuláři. Pro typ Play-off musí být počet týmů mocninou dvou (např. 2, 4, 8, 16).";
                    }
                }

                formMsg.textContent = chybovaZprava;
                formMsg.className = "small mb-3 text-danger fw-bold";

                submitBtn.innerText = puvodniText;
                submitBtn.disabled = false;
                return;
            }

            formMsg.className = "small mb-3 text-success fw-bold";
            formMsg.textContent = "Turnaj byl úspěšně vytvořen! Přesměrovávám...";

            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Turnaj byl úspěšně vytvořen!", "success");
            }

            setTimeout(() => {
                window.location.href = "../html/turnaje.html"; 
            }, 1500);

        } catch (error) {
            formMsg.className = "small mb-3 text-danger fw-bold";
            formMsg.textContent = "Nepodařilo se připojit k serveru.";
            submitBtn.innerText = puvodniText;
            submitBtn.disabled = false;

            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Nepodařilo se připojit k serveru.", "danger");
            }
        }
    });
}