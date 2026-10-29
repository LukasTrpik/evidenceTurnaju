vyzadujRoli("ADMIN");


window.nactiKody = nactiKody;
window.nactiZadosti = nactiZadosti;

const generateCode = document.getElementById("generateCode");

if (generateCode) {
    generateCode.addEventListener("click", async (e) => {
        e.preventDefault(); 
        
        const puvodniText = generateCode.innerText;
        generateCode.innerText = "Generuji...";
        generateCode.disabled = true;

        try {
            const response = await fetch(`${API_URL}/teacher-requests/generovat-kod`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include" 
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Kód se nepodařilo vygenerovat");
            }

            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Kód byl úspěšně vygenerován.", "success");
            }

        } catch (error) {
            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast(error.message, "danger");
            }
        }
        
        generateCode.innerText = puvodniText;
        generateCode.disabled = false;
        nactiKody();
    });
}

async function nactiKody() {
    const seznam = document.getElementById("seznamKodu");
    if (!seznam) return;

    try {
        const response = await fetch(`${API_URL}/teacher-requests/get-codes`, {
            method: "GET",
            headers: { "Content-Type": "application/json" },
            credentials: "include"
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Chyba při načítání kódů");
        }

        const kody = result.data.kody;
        seznam.innerHTML = ""; 

        if (kody.length === 0) {
            seznam.innerHTML = `<li class="list-group-item text-center text-muted py-4">Zatím nejsou k dispozici žádné nepoužité kódy.</li>`;
            return;
        }

        kody.forEach((polozka, index) => {
            const datum = new Date(polozka.createdAt).toLocaleDateString("cs-CZ", {
                day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
            });

            seznam.innerHTML += `
                <li class="list-group-item d-flex justify-content-between align-items-center py-3 px-4">
                    <div>
                        <span class="code-badge text-security-disc" id="kodText-${index}" style="-webkit-text-security: disc;">${polozka.kod}</span>
                        <div class="text-muted small mt-1">Vytvořeno: ${datum}</div>
                        
                        <!-- Opravené tlačítko pro smazání kódu -->
                        <button type="button" class="btn btn-remove-team mt-2" 
                            data-bs-toggle="modal" 
                            data-bs-target="#universalDeleteModal"
                            data-delete-url="${API_URL}/teacher-requests/codes/${polozka.id}"
                            data-delete-message="Opravdu chcete smazat tento kód?"
                            data-action-type="kod">
                            Smazat kód
                        </button>
                    </div>
                    
                    <button type="button" class="password-toggle-btn position-relative" style="top: 0; right: 0; transform: none;" onclick="
                        const el = document.getElementById('kodText-${index}');
                        const eye = document.getElementById('eyeIcon-${index}');
                        const eyeOff = document.getElementById('eyeOffIcon-${index}');
                        if (el.style.getPropertyValue('-webkit-text-security') === 'none') {
                            el.style.setProperty('-webkit-text-security', 'disc');
                            eye.classList.remove('d-none');
                            eyeOff.classList.add('d-none');
                        } else {
                            el.style.setProperty('-webkit-text-security', 'none');
                            eye.classList.add('d-none');
                            eyeOff.classList.remove('d-none');
                        }
                    ">
                        <img src="../css/img/psHide.svg" id="eyeIcon-${index}" alt="Zobrazit kód" class="eye-icon-img">
                        <img src="../css/img/psShow.svg" id="eyeOffIcon-${index}" alt="Skrýt kód" class="eye-icon-img d-none">
                    </button>
                </li>
            `;
        });

    } catch (error) {
        console.error("Nepodařilo se načíst kódy:", error);
        seznam.innerHTML = `<li class="list-group-item text-danger text-center py-3">Nepodařilo se načíst kódy.</li>`;
    }
}

function badgeTrida(stav) {
    if (stav === "PRIJMUTA") return "badge-prijmuta";
    if (stav === "ODMITNUTA") return "badge-odmitnuta";
    return "badge-probiha";
}

function formatDatum(iso) {
    return new Date(iso).toLocaleString("cs-CZ");
}

async function nactiZadosti() {
    const container = document.getElementById("zadostiList");
    const globalMsg = document.getElementById("globalMsg");
    if (!container) return;

    if (globalMsg) {
        globalMsg.textContent = "";
        globalMsg.className = "small mb-3";
    }

    try {
        const response = await fetch(`${API_URL}/teacher-requests`, {
            credentials: "include",
        });
        const data = await response.json();

        if (!response.ok) {
            container.innerHTML = "";
            if (globalMsg) {
                globalMsg.textContent = data.error || "Žádosti se nepodařilo načíst."; globalMsg.classList.add("text-danger");
            }
            return;
        }

        const zadosti = data.data.zadosti;

        if (zadosti.length === 0) {
            container.innerHTML = `<div class="card border-0 shadow-sm p-4 text-center text-muted">Žádné žádosti o roli učitele.</div>`;
            return;
        }

        container.innerHTML = "";

        zadosti.forEach((zadost) => {
            const card = document.createElement("div");
            card.className = "zadost-card";
            const celeJmenoZadatele = zadost.uzivatel.prijmeni ? `${zadost.uzivatel.jmeno} ${zadost.uzivatel.prijmeni}` : zadost.uzivatel.jmeno;
            
            const akceHtml = zadost.stav === "PROBIHA"
                ? `
                    <div class="d-flex gap-2 mt-3 pt-2 border-top">
                        <button class="btn btn-schvalit btn-sm px-3 fw-semibold" data-schvalit="${zadost.id}">✓ Schválit</button>
                        <button class="btn btn-zamitnout btn-sm px-3 fw-semibold" data-zamitnout="${zadost.id}">✕ Zamítnout</button>
                    </div>
                `
                : "";

            const smazatTlacitko = zadost.stav === "PRIJMUTA" || zadost.stav === "ODMITNUTA"
                ? `<button type="button" class="btn btn-remove-team mt-3" 
                    data-bs-toggle="modal" 
                    data-bs-target="#universalDeleteModal"
                    data-delete-url="${API_URL}/teacher-requests/${zadost.id}"
                    data-delete-message="Opravdu chcete smazat tuto žádost?"
                    data-action-type="zadost">
                    Smazat žádost
                </button>`
                : "";

            card.innerHTML = `
                <div class="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-1">
                    <div>
                        <h3 class="zadost-card-title mb-0">${celeJmenoZadatele}</h3>
                        <div class="text-muted small">${zadost.uzivatel.email}</div>
                    </div>
                    <span class="badge badge-stav ${badgeTrida(zadost.stav)}">${zadost.stav}</span>
                </div>

                ${zadost.zprava 
                    ? `<div class="zadost-card-message">${zadost.zprava}</div>` 
                    : `<p class="text-muted small my-2"><em>Žádost neobsahuje průvodní zprávu.</em></p>`
                }

                <div class="d-flex flex-wrap align-items-center gap-2 date-text mt-2">
                    <span>Odesláno: ${formatDatum(zadost.createdAt)}</span>
                    ${zadost.vyrizeno ? `<span>•</span><span>Vyřízeno: ${formatDatum(zadost.vyrizeno)}</span>` : ""}
                </div>
                
                ${smazatTlacitko}
                ${akceHtml}
            `;

            container.appendChild(card);
        });

    } catch (error) {
        console.error("Chyba při načítání žádostí:", error);
        container.innerHTML = `<div class="card border-0 shadow-sm p-4 text-center text-danger">Nepodařilo se připojit k serveru.</div>`;
    }
}


const zadostiListEl = document.getElementById("zadostiList");
if (zadostiListEl) {
    zadostiListEl.addEventListener("click", async (e) => {
        if (e.target.matches("[data-schvalit]")) {
            const btn = e.target;
            btn.innerText = "Zpracovávám...";
            btn.disabled = true;
            const id = btn.dataset.schvalit;
            
            try {
                const response = await fetch(`${API_URL}/teacher-requests/${id}/approve`, {
                    method: "PUT",
                    credentials: "include",
                });
                const data = await response.json();

                if (!response.ok) {
                    if (typeof ukazGlobalniToast === "function") ukazGlobalniToast(data.error || "Schválení se nezdařilo.", "danger");
                    btn.innerText = "Schválit";
                    btn.disabled = false;
                    return;
                }
                
                if (typeof ukazGlobalniToast === "function") ukazGlobalniToast("Žádost byla schválena.", "success");
                nactiZadosti();
            } catch (error) {
                if (typeof ukazGlobalniToast === "function") ukazGlobalniToast("Chyba připojení.", "danger");
                btn.innerText = "Schválit";
                btn.disabled = false;
            }
        }

        if (e.target.matches("[data-zamitnout]")) {
            const btn = e.target;
            btn.innerText = "Zpracovávám...";
            btn.disabled = true;
            const id = btn.dataset.zamitnout;
            
            try {
                const response = await fetch(`${API_URL}/teacher-requests/${id}/reject`, {
                    method: "PUT",
                    credentials: "include",
                });
                const data = await response.json();

                if (!response.ok) {
                    if (typeof ukazGlobalniToast === "function") ukazGlobalniToast(data.error || "Zamítnutí se nezdařilo.", "danger");
                    btn.innerText = "Zamítnout";
                    btn.disabled = false;
                    return;
                }

                if (typeof ukazGlobalniToast === "function") ukazGlobalniToast("Žádost byla zamítnuta.", "success");
                nactiZadosti();
            } catch (error) {
                if (typeof ukazGlobalniToast === "function") ukazGlobalniToast("Chyba připojení.", "danger");
                btn.innerText = "Zamítnout";
                btn.disabled = false;
            }
        }
    });
}

document.addEventListener("DOMContentLoaded", () => {
    nactiKody();
    nactiZadosti();
});