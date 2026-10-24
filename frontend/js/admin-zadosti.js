vyzadujRoli("ADMIN");


const generateCode = document.getElementById("generateCode");

generateCode.addEventListener("click", async (e) => {
    e.preventDefault(); 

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

    
        
    
    } catch (error) {
        console.error("Chyba při generování:", error);
        alert(error.message);
    }
    nactiKody()
});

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

        
        kody.forEach(polozka => {
           
            const datum = new Date(polozka.createdAt).toLocaleDateString("cs-CZ", {
                day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
            });

            seznam.innerHTML += `
                <li class="list-group-item d-flex justify-content-between align-items-center py-3">
                    <div>
                        <strong class="fs-5 text-primary tracking-widest">${polozka.kod}</strong>
                        <div class="text-muted small">Vytvořeno: ${datum}</div>
                    </div>
                   
                </li>
            `;
        });

    } catch (error) {
        console.error("Nepodařilo se načíst kódy:", error);
        seznam.innerHTML = `<li class="list-group-item text-danger text-center">Nepodařilo se načíst kódy.</li>`;
    }
}





document.addEventListener("DOMContentLoaded", () => {
    nactiKody();
});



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
    globalMsg.textContent = "";
    globalMsg.className = "small mb-3";

    const response = await fetch(`${API_URL}/teacher-requests`, {
        credentials: "include",
    });
    const data = await response.json();

    if (!response.ok) {
        container.innerHTML = "";
        globalMsg.textContent = data.error || "Žádosti se nepodařilo načíst.";
        globalMsg.classList.add("text-danger");
        return;
    }

    const zadosti = data.data.zadosti;

    if (zadosti.length === 0) {
        container.innerHTML = `<p class="text-muted">Žádné žádosti.</p>`;
        return;
    }

    container.innerHTML = "";

    zadosti.forEach((zadost) => {
        const card = document.createElement("div");
        card.className = "zadost-card";

        const akceHtml = zadost.stav === "PROBIHA"
            ? `
                <button class="btn btn-schvalit btn-sm" data-schvalit="${zadost.id}">Schválit</button>
                <button class="btn btn-zamitnout btn-sm" data-zamitnout="${zadost.id}">Zamítnout</button>
            `
            : "";

        card.innerHTML = `
            <div class="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-2">
                <div>
                    <strong class="jmeno-text">${zadost.uzivatel.jmeno}</strong>
                    <div class="text-muted small">${zadost.uzivatel.email}</div>
                </div>
                <span class="badge badge-stav ${badgeTrida(zadost.stav)}">${zadost.stav}</span>
            </div>

            ${zadost.zprava ? `<p class="zprava-text small mb-2">${zadost.zprava}</p>` : `<p class="text-muted small mb-2">Bez zprávy</p>`}

            <div class="text-muted small mb-2">Odesláno: ${formatDatum(zadost.createdAt)}</div>
            ${zadost.vyrizeno ? `<div class="text-muted small mb-2">Vyřízeno: ${formatDatum(zadost.vyrizeno)}</div>` : ""}

            <div class="d-flex gap-2 mt-2">${akceHtml}</div>
        `;

        container.appendChild(card);
    });
}

document.getElementById("zadostiList").addEventListener("click", async (e) => {
    const globalMsg = document.getElementById("globalMsg");

    if (e.target.matches("[data-schvalit]")) {
        const id = e.target.dataset.schvalit;
        const response = await fetch(`${API_URL}/teacher-requests/${id}/approve`, {
            method: "PUT",
            credentials: "include",
        });
        const data = await response.json();

        if (!response.ok) {
            globalMsg.textContent = data.error || "Schválení se nezdařilo.";
            globalMsg.classList.add("text-danger");
            return;
        }

        nactiZadosti();
    }

    if (e.target.matches("[data-zamitnout]")) {
        const id = e.target.dataset.zamitnout;
        const response = await fetch(`${API_URL}/teacher-requests/${id}/reject`, {
            method: "PUT",
            credentials: "include",
        });
        const data = await response.json();

        if (!response.ok) {
            globalMsg.textContent = data.error || "Zamítnutí se nezdařilo.";
            globalMsg.classList.add("text-danger");
            return;
        }

        nactiZadosti();
    }
});

nactiZadosti();