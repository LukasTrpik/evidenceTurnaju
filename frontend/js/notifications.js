async function getNotifikace() {
    try {
        const response = await fetch(`${API_URL}/teacher-requests/notifications`, {
            credentials: "include"
        });

        if (!response.ok) {
            return;
        }

        const data = await response.json();
        zobrazNotifikace(data.data.notifikace);

    } catch (error) {
        console.error("Nepodařilo se načíst notifikace:", error);
    }
}

function zobrazNotifikace(notifikace) {
    const seznam = document.getElementById("notifikaceSeznam");
    const pocet = document.getElementById("notifikacePocet");

    seznam.innerHTML = "";

    const neprectene = notifikace.filter(n => !n.prectena);

    if (neprectene.length > 0) {
        pocet.textContent = neprectene.length;
        pocet.classList.remove("d-none");
    } else {
        pocet.classList.add("d-none");
    }

    if (notifikace.length === 0) {
        seznam.innerHTML = `<li><span class="dropdown-item-text">Žádné notifikace</span></li>`;
        return;
    }

    notifikace.forEach(notifikaceItem => {
        const li = document.createElement("li");
        li.classList.add("notifikace-item");
        li.classList.add(notifikaceItem.prectena ? "prectena" : "neprectena");

        li.innerHTML = `
            <div class="notifikace-obsah">
                ${!notifikaceItem.prectena ? '<span class="notifikace-tecka"></span>' : ''}
                <div>
                    <div class="notifikace-text">${notifikaceItem.zprava}</div>
                    <span class="notifikace-cas">${new Date(notifikaceItem.createdAt).toLocaleString("cs-CZ")}</span>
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