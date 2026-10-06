vyzadujRoli("ADMIN");


async function nactiKody() {
    const kodContainer = document.getElementById("kodContainer");

    try {
        const response = await fetch(`${API_URL}/teacher-requests/ucitel-kod`, {
            credentials: "include",
        });

        const data = await response.json();

        if (!response.ok) {
            kodContainer.innerHTML = `
                <p class="text-danger small">
                    ${data.error || "Kódy se nepodařilo načíst."}
                </p>
            `;
            return;
        }

        const kody = data.data.kody;

        if (kody.length === 0) {
            kodContainer.innerHTML = `
                <p class="text-muted small">
                    Žádné nepoužité kódy.
                </p>
            `;
            return;
        }

        kodContainer.innerHTML = kody.map(kod => `
            <div class="d-flex justify-content-between align-items-center border rounded p-2 mb-2">
                <strong>${kod.kod}</strong>
                <span class="text-muted small">
                    ${formatDatum(kod.createdAt)}
                </span>
            </div>
        `).join("");

    } catch (error) {
        kodContainer.innerHTML = `
            <p class="text-danger small">
                Nepodařilo se připojit k serveru.
            </p>
        `;
    }
}

async function generovatUcitelskyKod() {
    const globalMsg = document.getElementById("globalMsg");

    globalMsg.textContent = "";
    globalMsg.className = "small mb-3";

    try {
        const response = await fetch(`${API_URL}/teacher-requests/ucitel-kod`, {
            method: "POST",
            credentials: "include",
        });

        const data = await response.json();

        if (!response.ok) {
            globalMsg.textContent =
                data.error || "Kód se nepodařilo vygenerovat.";
            globalMsg.classList.add("text-danger");
            return;
        }

        globalMsg.textContent = "Nový učitelský kód byl vygenerován.";
        globalMsg.classList.add("text-success");

        await nactiKody();

    } catch (error) {
        globalMsg.textContent = "Nepodařilo se připojit k serveru.";
        globalMsg.classList.add("text-danger");
    }
}

document.getElementById("generovatKod").addEventListener("click", generovatUcitelskyKod);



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
nactiKody();