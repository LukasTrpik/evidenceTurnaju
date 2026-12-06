vyzadujRoli("UCITEL", "ADMIN");

function normalizujTridu(trida) {
    if (!trida) return "";
    const ciste = trida.trim().toUpperCase().replace(/[\s.-]+/g, "");
    const shoda = ciste.match(/^([1-9])([A-Z]+)$/);
    return shoda ? `${shoda[1]}.${shoda[2]}` : trida.trim().toUpperCase();
}

let nactenyTurnaj = null;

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

        if (!response.ok) return;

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

function vykresliTymyForm(tymy) {
    const container = document.getElementById("tymyContainer");
    if (!container) return;

    container.innerHTML = "";

    if (!tymy || tymy.length === 0) {
        container.innerHTML = `<p class="text-muted small text-center py-3">Žádné týmy. Přidejte alespoň dva týmy tlačítkem níže.</p>`;
        return;
    }

    tymy.forEach((tym, tymIndex) => {
        const tymBlock = document.createElement("div");
        tymBlock.className = "tym-block mb-3";
        tymBlock.dataset.tymIndex = tymIndex;

        tymBlock.innerHTML = `
            <div class="tym-header">
                <span class="tym-heading fw-bold text-main">Tým #${tymIndex + 1}</span>
                <button type="button" class="btn btn-remove-team btn-smaz-tym">Smazat tým</button>
            </div>
            <div class="tym-body">
                <div class="row g-2">
                    <div class="col-sm-7">
                        <input type="text" class="form-control form-control-sm t-nazev-input" placeholder="Název týmu *" value="${tym.nazev || ''}" required>
                        <div class="invalid-feedback">Název týmu je povinný.</div>
                    </div>
                    <div class="col-sm-5">
                        <input type="text" class="form-control form-control-sm t-trida-input" placeholder="Třída (např. 4.A)" value="${normalizujTridu(tym.trida)}">
                    </div>
                </div>
                <label class="d-flex align-items-center gap-2 small mt-2 mb-3">
                    <input type="checkbox" class="form-check-input m-0 t-je-nas-tym" ${tym.jeNasTym || tym.trida?.trim() ? "checked" : ""}>
                    <span>Tým naší školy (OA a VOŠ Valašské Meziříčí)</span>
                </label>
            </div>
        `;

        container.appendChild(tymBlock);
    });

    pridejEventListeneryKTymum();
}

function pridejEventListeneryKTymum() {
    const container = document.getElementById("tymyContainer");
    if (!container) return;

    container.querySelectorAll(".btn-smaz-tym").forEach(btn => {
        btn.addEventListener("click", (e) => {
            const block = e.target.closest(".tym-block");
            const index = parseInt(block.dataset.tymIndex);
            nactenyTurnaj.tymy.splice(index, 1);
            vykresliTymyForm(nactenyTurnaj.tymy);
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
        if (!nactenyTurnaj.tymy) nactenyTurnaj.tymy = [];
        nactenyTurnaj.tymy.push({ nazev: "", trida: "", jeNasTym: false });
        vykresliTymyForm(nactenyTurnaj.tymy);
    });
}

async function nactiDataTurnaje() {
    const params = new URLSearchParams(window.location.search);
    const turnajId = params.get("id");
    const formMsg = document.getElementById("formMsg");

    if (!turnajId) {
        if (formMsg) {
            formMsg.textContent = "Chybí ID turnaje v URL adresě.";
            formMsg.className = "text-danger mb-3 fw-bold";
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
                formMsg.className = "text-danger mb-3 fw-bold";
            }
            return;
        }

        nactenyTurnaj = result.data.turnaj;

        if (nactenyTurnaj.stav === "PROBIHA" || nactenyTurnaj.stav === "DOKONCENO") {
            window.location.href = "../html/pristup-odepren.html";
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

    } catch (error) {
        console.error("Chyba při načítání turnaje:", error);
        if (formMsg) {
            formMsg.textContent = "Chyba při komunikaci se serverem.";
            formMsg.className = "text-danger mb-3 fw-bold";
        }
    }
}

nactiDataTurnaje();

const formular = document.getElementById("formular");
const formMsg = document.getElementById("formMsg");

if (formular) {
    formular.addEventListener("submit", async (e) => {
        e.preventDefault();
        
        const submitBtn = formular.querySelector("button[type='submit']");
        const puvodniText = submitBtn.innerText;
        submitBtn.innerText = "Ukládám...";
        submitBtn.disabled = true;

        const params = new URLSearchParams(window.location.search);
        const turnajId = params.get("id");

        const sbiraneTymy = [];
        document.querySelectorAll(".tym-block").forEach(block => {
            const nazev = block.querySelector(".t-nazev-input").value.trim();
            const trida = normalizujTridu(block.querySelector(".t-trida-input").value);
            const jeNasTym = block.querySelector(".t-je-nas-tym").checked;
            
            if (nazev) {
                sbiraneTymy.push({ nazev, trida, jeNasTym });
            }
        });

        if (sbiraneTymy.length < 2) {
            formMsg.className = "small mb-3 text-danger fw-bold";
            formMsg.textContent = "Turnaj musí obsahovat alespoň dva platné týmy.";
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
            pocetSkupin: nactenyTurnaj.pocetSkupin,
            pocetPostupujicich: nactenyTurnaj.pocetPostupujicich,
            tymy: sbiraneTymy
        };

        try {
            formMsg.className = "small mb-3 text-muted fw-bold";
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
                    chybovaZprava = result.error || result.message || "Uložení změn se nezdařilo.";
                }

                formMsg.className = "small mb-3 text-danger fw-bold";
                formMsg.textContent = chybovaZprava;

                if (typeof ukazGlobalniToast === "function") {
                    ukazGlobalniToast(chybovaZprava, "danger");
                }

                submitBtn.innerText = puvodniText;
                submitBtn.disabled = false;
                return;
            }

            formMsg.className = "small mb-3 text-success fw-bold";
            formMsg.textContent = "Změny byly úspěšně uloženy! Přesměrovávám...";

            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Změny byly úspěšně uloženy!", "success");
            }

            setTimeout(() => {
                window.location.href = "../html/turnaje.html"; 
            }, 1500);

        } catch (error) {
            console.error("Chyba při ukládání:", error);
            formMsg.className = "small mb-3 text-danger fw-bold";
            formMsg.textContent = "Nepodařilo se připojit k serveru.";

            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Nepodařilo se připojit k serveru.", "danger");
            }

            submitBtn.innerText = puvodniText;
            submitBtn.disabled = false;
        }
    });
}