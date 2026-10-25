vyzadujRoli("UCITEL", "ADMIN");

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
    tSport.innerHTML = `<option value="" disabled selected>Vyber sport</option>`;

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
    container.innerHTML = "";

    if (!tymy || tymy.length === 0) {
        container.innerHTML = `<p class="text-muted small">Žádné týmy. Přidejte alespoň dva týmy pomocí tlačítka výše.</p>`;
        return;
    }

    tymy.forEach((tym, tymIndex) => {
        const tymBlock = document.createElement("div");
        tymBlock.className = "tym-block mb-3 p-3 border rounded bg-white shadow-sm";
        tymBlock.dataset.tymIndex = tymIndex;

        tymBlock.innerHTML = `
            <div class="d-flex justify-content-between align-items-center mb-2">
                <span class="fw-bold text-primary">Tým #${tymIndex + 1}</span>
                <button type="button" class="btn btn-outline-danger btn-sm btn-smaz-tym">Smazat tým</button>
            </div>
            <div class="row g-2">
                <div class="col-sm-8">
                    <input type="text" class="form-control form-control-sm t-nazev-input" placeholder="Název týmu" value="${tym.nazev || ''}" required>
                    <div class="invalid-feedback">Název týmu je povinný.</div>
                </div>
                <div class="col-sm-4">
                    <input type="text" class="form-control form-control-sm t-trida-input" placeholder="Třída (např. 4.A)" value="${tym.trida || ''}">
                </div>
            </div>
        `;

        container.appendChild(tymBlock);
    });

    pridejEventListeneryKTymum();
}


function pridejEventListeneryKTymum() {
    const container = document.getElementById("tymyContainer");

    container.querySelectorAll(".btn-smaz-tym").forEach(btn => {
        btn.addEventListener("click", (e) => {
            const block = e.target.closest(".tym-block");
            const index = parseInt(block.dataset.tymIndex);
            nactenyTurnaj.tymy.splice(index, 1);
            vykresliTymyForm(nactenyTurnaj.tymy);
        });
    });
}


document.getElementById("btnPridatTym").addEventListener("click", () => {
    if (!nactenyTurnaj.tymy) nactenyTurnaj.tymy = [];
    nactenyTurnaj.tymy.push({ nazev: "", trida: "" });
    vykresliTymyForm(nactenyTurnaj.tymy);
});



async function nactiDataTurnaje() {
    const params = new URLSearchParams(window.location.search);
    const turnajId = params.get("id");
    const formMsg = document.getElementById("formMsg");

    if (!turnajId) {
        formMsg.textContent = "Chybí ID turnaje v URL adresě.";
        formMsg.className = "text-danger mb-3 fw-bold";
        return;
    }

    await getSporty();

    try {
        const response = await fetch(`${API_URL}/turnament/${turnajId}`, {
            credentials: "include"
        });
        const result = await response.json();

        if (!response.ok) {
            formMsg.textContent = result.error || "Nepodařilo se načíst data turnaje.";
            formMsg.className = "text-danger mb-3 fw-bold";
            return;
        }

        nactenyTurnaj = result.data.turnaj;

        if (nactenyTurnaj.stav === "PROBIHA" || nactenyTurnaj.stav === "DOKONCENO") {
            const blokada = document.getElementById("blokadaZprava");
            if (blokada) {
               window.location.href = "../html/pristup-odepren.html";
            }
            document.querySelector("button[type='submit']").disabled = true;
            document.getElementById("btnPridatTym").disabled = true;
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
        formMsg.textContent = "Chyba při komunikaci se serverem.";
        formMsg.className = "text-danger mb-3 fw-bold";
    }
}

nactiDataTurnaje();


const formular = document.getElementById("formular");
const formMsg = document.getElementById("formMsg");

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
        const trida = block.querySelector(".t-trida-input").value.trim();
        
        if (nazev) {
            sbiraneTymy.push({ nazev, trida });
        }
    });

    if (sbiraneTymy.length < 2) {
        formMsg.className = "small mb-3 text-danger fw-bold";
        formMsg.textContent = "Turnaj musí obsahovat alespoň dva platné týmy.";
        submitBtn.innerText = puvodniText;
        submitBtn.disabled = false;
        return;
    }

    const dataKUprave = {
        nazev: document.getElementById("tNazev").value.trim(),
        sport: document.getElementById("tSport").value,
        lokace: document.getElementById("tLokace").value.trim(),
        datum: new Date(document.getElementById("tDatum").value).toISOString(),
        typ: nactenyTurnaj.typ,
        hratOTretiMisto: nactenyTurnaj.hratOTretiMisto,
        pocetSkupin: nactenyTurnaj.pocetSkupin,
        pocetPostupujicich: nactenyTurnaj.pocetPostupujicich,
        tymy: sbiraneTymy
    };

    try {
        formMsg.className = "small mb-3 text-muted fw-bold";
        formMsg.textContent = "Ukládám změny a přegeneruji rozpis...";

        const response = await fetch(`${API_URL}/turnament/${turnajId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify(dataKUprave)
        });

        const result = await response.json();

        if (!response.ok) {
            document.querySelectorAll('.is-invalid').forEach(el => el.classList.remove('is-invalid'));
            document.querySelectorAll('.tym-block').forEach(b => b.classList.remove('border-danger', 'border'));
            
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
                    } else if (parts[0] === "tymy") {
                        if (parts.length >= 3) {
                            const tymIndex = parseInt(parts[1], 10);
                            const tymBlock = document.querySelectorAll(".tym-block")[tymIndex];
                            if (tymBlock) {
                                const typPolozky = parts[2];
                                if (typPolozky === "nazev") {
                                    tymBlock.querySelector(".t-nazev-input")?.classList.add("is-invalid");
                                }
                            }
                        } else {
                            document.querySelectorAll(".tym-block").forEach(b => b.classList.add("border", "border-danger"));
                        }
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
        formMsg.textContent = "Změny byly úspěšně uloženy a rozpis přegenerován! Přesměrovávám...";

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