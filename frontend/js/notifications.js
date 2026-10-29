async function getNotifikace() {
    try {
        const response = await fetch(`${API_URL}/teacher-requests/notifications`, {
            credentials: "include"
        });

        if (!response.ok) return;

        const data = await response.json();
        zobrazNotifikace(data.data.notifikace);

    } catch (error) {
        console.error("Nepodařilo se načíst notifikace:", error);
    }
}

function zobrazNotifikace(notifikace) {
    const seznam = document.getElementById("notifikaceSeznam");
    const pocet = document.getElementById("notifikacePocet");

    if (!seznam) return;
    seznam.innerHTML = "";

    const neprectene = notifikace.filter(n => !n.prectena);

    if (pocet) {
        if (neprectene.length > 0) {
            pocet.textContent = neprectene.length;
            pocet.classList.remove("d-none");
        } else {
            pocet.classList.add("d-none");
        }
    }

    const headerLi = document.createElement("li");
    headerLi.className = "notifikace-header d-flex justify-content-between align-items-center";
    headerLi.innerHTML = `
        <span class="fw-bold small">Notifikace</span>
        ${neprectene.length > 0 ? `<span class="badge bg-danger rounded-pill">${neprectene.length} nových</span>` : ''}
    `;
    seznam.appendChild(headerLi);

    if (notifikace.length === 0) {
        const emptyLi = document.createElement("li");
        emptyLi.className = "p-3 text-center text-muted small";
        emptyLi.textContent = "Žádné notifikace";
        seznam.appendChild(emptyLi);
        return;
    }

    notifikace.forEach(notifikaceItem => {
        const li = document.createElement("li");
        li.classList.add("notifikace-item");
        if (!notifikaceItem.prectena) {
            li.classList.add("neprectena");
        }

        const datum = new Date(notifikaceItem.createdAt).toLocaleString("cs-CZ", {
            day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
        });

        li.innerHTML = `
            <div class="d-flex align-items-start gap-2">
                ${!notifikaceItem.prectena ? '<span class="notifikace-dot"></span>' : '<span class="notifikace-dot-placeholder" style="width: 8px; display: inline-block;"></span>'}
                <div class="flex-grow-1">
                    <div class="notifikace-text">${notifikaceItem.zprava}</div>
                    <div class="notifikace-cas d-flex justify-content-between align-items-center mt-1">
                        <span>${datum}</span>
                        <button type="button" class="btn btn-sm p-1 border-0 bg-transparent text-muted shadow-none" data-smazat-notifikaci="${notifikaceItem.id}" aria-label="Smazat" style="line-height: 1;">
                            <img src="../css/img/bin.svg" alt="Smazat" class="action-svg-icon" style="width: 16px; height: 16px; pointer-events: none;">
                        </button>
                    </div>
                </div>
            </div>
        `;

        li.addEventListener("click", async () => {
            if (!notifikaceItem.prectena) {
                await oznacJakoPrectenou(notifikaceItem.id);
            }
        });

        seznam.appendChild(li);
    });
}

document.addEventListener("click", async (e) => {
    const btnSmazat = e.target.closest("[data-smazat-notifikaci]");
    if (!btnSmazat) return;

    e.stopPropagation();


    const id = btnSmazat.dataset.smazatNotifikaci;

    try {
        const response = await fetch(`${API_URL}/teacher-requests/notifications/${id}`, {
            method: "DELETE",
            credentials: "include"
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Nepodařilo se smazat notifikaci.");
        }

        if (typeof ukazGlobalniToast === "function") {
            ukazGlobalniToast("Notifikace byla smazána.", "success");
        }
        
        await getNotifikace();
    } catch (error) {
        if (typeof ukazGlobalniToast === "function") {
            ukazGlobalniToast(error.message, "danger");
        }
    }
});

async function oznacJakoPrectenou(id) {
    try {
        const response = await fetch(`${API_URL}/teacher-requests/notifications/${id}`, {
            method: "PUT",
            credentials: "include"
        });

        if (!response.ok) {
            console.error("Nepodařilo se označit notifikaci jako přečtenou.");
            return;
        }

        await getNotifikace();

    } catch (error) {
        console.error("Chyba při označování notifikace:", error);
        if (typeof ukazGlobalniToast === "function") {
            ukazGlobalniToast("Nepodařilo se označit notifikaci.", "danger");
        }
    }
}