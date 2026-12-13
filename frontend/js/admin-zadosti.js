vyzadujRoli("ADMIN");

window.nactiKody = nactiKody;
window.nactiZadosti = nactiZadosti;
window.nactiUzivatele = nactiUzivatele;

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
                globalMsg.textContent = data.error || "Žádosti se nepodařilo načíst.";
                globalMsg.classList.add("text-danger");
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
            card.setAttribute("data-stav", zadost.stav);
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
                    btn.innerText = "✓ Schválit";
                    btn.disabled = false;
                    return;
                }
                
                if (typeof ukazGlobalniToast === "function") ukazGlobalniToast("Žádost byla schválena.", "success");
                nactiZadosti();
                nactiUzivatele(document.getElementById("hledatUzivatele")?.value || "");
            } catch (error) {
                if (typeof ukazGlobalniToast === "function") ukazGlobalniToast("Chyba připojení.", "danger");
                btn.innerText = "✓ Schválit";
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
                    btn.innerText = "✕ Zamítnout";
                    btn.disabled = false;
                    return;
                }

                if (typeof ukazGlobalniToast === "function") ukazGlobalniToast("Žádost byla zamítnuta.", "success");
                nactiZadosti();
            } catch (error) {
                if (typeof ukazGlobalniToast === "function") ukazGlobalniToast("Chyba připojení.", "danger");
                btn.innerText = "✕ Zamítnout";
                btn.disabled = false;
            }
        }
    });
}

function popisekRole(role) {
    if (role === "ADMIN") return { text: "Admin", cls: "badge-prijmuta" };
    if (role === "UCITEL") return { text: "Učitel", cls: "badge-probiha" };
    return { text: "Běžný uživatel", cls: "bg-secondary bg-opacity-25 text-main" };
}

async function nactiUzivatele(hledat = "") {
    const container = document.getElementById("uzivateleList");
    if (!container) return;

    try {
        const url = hledat.trim()
            ? `${API_URL}/teacher-requests/users?hledat=${encodeURIComponent(hledat.trim())}`
            : `${API_URL}/teacher-requests/users`;

        const response = await fetch(url, {
            credentials: "include",
        });
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Nepodařilo se načíst uživatele.");
        }

        const uzivatele = result.data.uzivatele || [];

        if (uzivatele.length === 0) {
            container.innerHTML = `<div class="crm-empty">Žádní uživatelé neodpovídají zadání.</div>`;
            return;
        }

        container.innerHTML = "";

        uzivatele.forEach((u) => {
            const celeJmeno = u.prijmeni ? `${u.jmeno} ${u.prijmeni}` : u.jmeno;
            const inicialy = `${(u.jmeno || "")[0] || ""}${(u.prijmeni || "")[0] || ""}`.toUpperCase();
            const badge = popisekRole(u.role);

            const card = document.createElement("div");
            card.className = "zadost-card uzivatel-card";
            card.setAttribute("data-stav", u.role === "ADMIN" ? "PRIJMUTA" : (u.role === "UCITEL" ? "PROBIHA" : ""));

            card.innerHTML = `
                <div class="d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-3">
                    <div class="zadost-head">
                        <div class="zadost-avatar">${inicialy || "?"}</div>
                        <div class="zadost-who">
                            <div class="d-flex align-items-center gap-2 flex-wrap">
                                <h3 class="zadost-card-title mb-0">${celeJmeno}</h3>
                                <span class="badge badge-stav ${badge.cls}">${badge.text}</span>
                            </div>
                            <div class="text-muted small">${u.email}</div>
                        </div>
                    </div>

                    <div class="d-flex align-items-center gap-2 w-100 w-sm-auto justify-content-end">
                        <select class="form-select form-select-sm w-auto" data-role-select="${u.id}">
                            <option value="UZIVATEL" ${u.role === "UZIVATEL" ? "selected" : ""}>Běžný uživatel</option>
                            <option value="UCITEL" ${u.role === "UCITEL" ? "selected" : ""}>Učitel</option>
                            <option value="ADMIN" ${u.role === "ADMIN" ? "selected" : ""}>Admin</option>
                        </select>
                        <button type="button" class="btn login-btn btn-sm px-3 fw-semibold text-nowrap" data-ulozit-roli="${u.id}">
                            Uložit
                        </button>
                    </div>
                </div>
            `;

            container.appendChild(card);
        });
    } catch (error) {
        console.error("Chyba při načítání uživatelů:", error);
        container.innerHTML = `<div class="crm-empty text-danger" data-error>${error.message}</div>`;
    }
}

const uzivateleListEl = document.getElementById("uzivateleList");
if (uzivateleListEl) {
    uzivateleListEl.addEventListener("click", async (e) => {
        const btn = e.target.closest("[data-ulozit-roli]");
        if (!btn) return;

        const userId = btn.dataset.ulozitRoli;
        const select = uzivateleListEl.querySelector(`[data-role-select="${userId}"]`);
        if (!select) return;

        const puvodniText = btn.innerText;
        btn.innerText = "Ukládám…";
        btn.disabled = true;

        try {
            const response = await fetch(`${API_URL}/teacher-requests/users/${userId}/role`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ role: select.value }),
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Změna role se nezdařila.");
            }

            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Role uživatele byla aktualizována.", "success");
            }

            const hledat = document.getElementById("hledatUzivatele")?.value || "";
            nactiUzivatele(hledat);
        } catch (error) {
            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast(error.message, "danger");
            }
        } finally {
            btn.innerText = puvodniText;
            btn.disabled = false;
        }
    });
}

let hledatUzivateleTimer;
document.getElementById("hledatUzivatele")?.addEventListener("input", (e) => {
    clearTimeout(hledatUzivateleTimer);
    hledatUzivateleTimer = setTimeout(() => {
        nactiUzivatele(e.target.value);
    }, 300);
});

let targetDeleteUrl = "";
let actionType = "";

document.addEventListener("show.bs.modal", (event) => {
    const button = event.relatedTarget;
    if (!button) return;

    const modal = event.target;
    if (modal.id !== "universalDeleteModal") return;

    targetDeleteUrl = button.getAttribute("data-delete-url");
    actionType = button.getAttribute("data-action-type");
    const message = button.getAttribute("data-delete-message");

    const modalBodyText = modal.querySelector(".modal-body-text") || modal.querySelector("#universalDeleteModalBody");
    if (modalBodyText && message) {
        modalBodyText.textContent = message;
    }
});

document.addEventListener("click", async (e) => {
    if (e.target && e.target.id === "confirmDeleteBtn") {
        if (!targetDeleteUrl) return;

        const confirmBtn = e.target;

        try {
            confirmBtn.innerText = "Mažu...";
            confirmBtn.disabled = true;

            const response = await fetch(targetDeleteUrl, {
                method: "DELETE",
                credentials: "include"
            });

            let result = {};
            try {
                result = await response.json();
            } catch (err) {}

            if (!response.ok) {
                throw new Error(result.error || result.message || `Chyba serveru: ${response.status}`);
            }

            const modalElement = document.getElementById("universalDeleteModal");
            const bootstrapModal = bootstrap.Modal.getInstance(modalElement);
            if (bootstrapModal) {
                bootstrapModal.hide();
            }

            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Položka byla úspěšně smazána.", "success");
            }

            if (actionType === "bug" && typeof nactiBugy === "function") {
                nactiBugy();
            } else if (actionType === "kod" && typeof nactiKody === "function") {
                nactiKody();
            } else if (actionType === "zadost" && typeof nactiZadosti === "function") {
                nactiZadosti();
            } else {
                setTimeout(() => window.location.reload(), 500);
            }

        } catch (error) {
            console.error("Chyba při mazání:", error);
            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast(error.message, "danger");
            } else {
                alert("Chyba při mazání: " + error.message);
            }
        } finally {
            confirmBtn.innerText = "Smazat";
            confirmBtn.disabled = false;
        }
    }
});

document.addEventListener("DOMContentLoaded", () => {
    nactiKody();
    nactiZadosti();
    nactiUzivatele();
});