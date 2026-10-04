vyzadujRoli("UCITEL", "ADMIN");


let API = "http://localhost:5001";

async function getSporty() {
    try{
    const response = await fetch(`${API}/turnament/sports`,{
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
                <input type="text" class="form-control form-control-sm tym-nazev" placeholder="Název týmu" required>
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
        <input type="text" class="form-control form-control-sm hrac-jmeno" placeholder="Jméno" required>
        <input type="text" class="form-control form-control-sm hrac-prijmeni" placeholder="Příjmení" required>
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




