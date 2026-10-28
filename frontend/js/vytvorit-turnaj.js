vyzadujRoli("UCITEL", "ADMIN");


const dnes = new Date().toISOString().split("T")[0];
const datumInput = document.getElementById("tDatum");
if (datumInput) {
    datumInput.setAttribute("min", dnes);
}

async function getSporty() {
    try{
    const response = await fetch(`${API_URL}/turnament/sports`,{
        credentials: "include",
    });

if (!response.ok) {
            console.error("Nepodařilo se načíst sporty:", response.status);
            return;
        }

        const data = await response.json();
        zobrazSporty(data.data.sporty);

    
    }
    catch (error) {
        console.error("Nepodařilo se načíst sporty:", error);
    }
};

function zobrazSporty(sporty) {
    const tSport = document.getElementById("tSport");

    tSport.innerHTML = `
        <option value="" disabled selected>Vyber sport</option>
    `;

    if (sporty.length === 0) {
        tSport.innerHTML += `
            <option value="" disabled>V seznamu není sport</option>
        `;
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

typ.addEventListener("change", () => {
    if (typ.value === "SKUPINY_PLAYOFF") {
        skupinyFields.classList.remove("d-none");
        aktualizujSkupinyOptions();
      
    } else {
        skupinyFields.classList.add("d-none");
    }
});

function precislujTymy() {
    const tymy = document.querySelectorAll(".tym-block");
    tymy.forEach((tymDiv, index) => {
        tymDiv.querySelector(".tym-heading").textContent = `Tým ${index + 1}`;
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
    div.className = "tym-block";
    div.innerHTML = `
        <div class="d-flex justify-content-between align-items-center mb-2">
            <span class="tym-heading">Tým</span>
            <button type="button" class="btn btn-remove small-btn" data-remove-tym>Smazat tým</button>
        </div>
        <div class="row g-2 mb-2">
            <div class="col-sm-7">
                <input type="text" class="form-control form-control-sm tym-nazev" placeholder="Název týmu">
                <div class="invalid-feedback">Toto pole je povinné.</div>
            </div>
            <div class="col-sm-5">
                <input type="text" class="form-control form-control-sm tym-trida" placeholder="Třída (nepovinné)">
            </div>
        </div>
        <div class="hraci-list"></div>
        <button type="button" class="btn btn-add small-btn" data-add-hrac>+ Přidat hráče</button>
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
        <input type="number" min=1 class="form-control form-control-sm hrac-cislo" placeholder="Č." style="max-width: 70px;">
        <button type="button" class="btn btn-remove small-btn" data-remove-hrac>×</button>
    `;
    tymDiv.querySelector(".hraci-list").appendChild(row);
}

document.getElementById("btnAddTym").addEventListener("click", () => {
    pridatTym();
    precislujTymy();
     if (typ.value === "SKUPINY_PLAYOFF") {
        aktualizujSkupinyOptions();
    }
});

document.getElementById("tymyList").addEventListener("click", (e) => {
    if (e.target.matches("[data-add-hrac]")) {
        pridatHrace(e.target.closest(".tym-block"));
    }
    if (e.target.matches("[data-remove-hrac]")) {
        e.target.closest(".hrac-row").remove();
    }
    if (e.target.matches("[data-remove-tym]")) {
        e.target.closest(".tym-block").remove();
        precislujTymy();
        if (typ.value === "SKUPINY_PLAYOFF") {
              aktualizujMazaniTymu();
            aktualizujSkupinyOptions();
        }
    }
});

pridatTym();
pridatTym();
precislujTymy();

function jePocetPlatny(pocet) {
    return pocet === 1 || (pocet & (pocet - 1)) === 0;
}

function aktualizujSkupinyOptions() {
    const teamCount = document.querySelectorAll(".tym-block").length;
    const selectSkupin = document.getElementById("tPocetSkupin");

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
    const pocetSkupin = Number(
        document.getElementById("tPocetSkupin").value
    );

    const selectPostupujicich = document.getElementById(
        "tPocetPostupujicich"
    );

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

document
    .getElementById("tPocetSkupin")
    .addEventListener("change", aktualizujPostupujiciOptions);




const formular = document.getElementById("formular");
const formMsg = document.getElementById("formMsg");

function getRequiredInputs() {
    return [
        document.getElementById("tNazev"),
        document.getElementById("tSport"),
        document.getElementById("tDatum"),
        ...document.querySelectorAll(".tym-nazev"),
        ...document.querySelectorAll(".hrac-jmeno"),
        ...document.querySelectorAll(".hrac-prijmeni")
    ].filter(Boolean);
}


formular.addEventListener("input", (e) => {
    if (e.target.classList.contains("is-invalid")) {
        e.target.classList.remove("is-invalid");
    }
});


formular.addEventListener("blur", (e) => {
    const target = e.target;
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
    
    if (typ.value === "SKUPINY_PLAYOFF") {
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
        rucniRozlosovani: document.getElementById("tRucniRozlosovani")?.checked || false, 
        tymy: []
    };

    tymyBlocks.forEach(tymDiv => {
        const tymNazev = tymDiv.querySelector(".tym-nazev").value.trim();
        const tymTrida = tymDiv.querySelector(".tym-trida").value.trim();
        
        const soupiska = [];
        tymDiv.querySelectorAll(".hrac-row").forEach(hracRow => {
            soupiska.push({
                jmeno: hracRow.querySelector(".hrac-jmeno").value.trim(),
                prijmeni: hracRow.querySelector(".hrac-prijmeni").value.trim(),
                cislo: hracRow.querySelector(".hrac-cislo").value ? Number(hracRow.querySelector(".hrac-cislo").value) : null
            });
        });

        turnajData.tymy.push({
            nazev: tymNazev,
            trida: tymTrida,
            soupiska: soupiska
        });
    });

   
    try {
        const response = await fetch(`${API_URL}/turnament/create-turnament`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "include",
            body: JSON.stringify(turnajData)
        });

        const result = await response.json();

     if (!response.ok) {
            console.log("Struktura chyby z backendu:", result);

            document.querySelectorAll('.is-invalid').forEach(el => el.classList.remove('is-invalid'));
            document.querySelectorAll('.tym-block').forEach(b => b.classList.remove('border-danger', 'border'));
            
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
            window.location.href = "../html/index.html"; 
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


