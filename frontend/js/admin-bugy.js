async function nactiBugy() {
    const bugList = document.getElementById("bugList");
    if (!bugList) return;

    try {
        const response = await fetch(`${API_URL}/bugs`, {
            credentials: "include"
        });

        const data = await response.json();

        if (!response.ok) {
            bugList.innerHTML = `<div class="card border-0 shadow-sm p-4 text-center text-danger">Nepodařilo se načíst chyby.</div>`;
            return;
        }

        const bugy = data?.data?.bugy 
            || data?.data?.bugs 
            || (Array.isArray(data?.data) ? data.data : null)
            || data?.bugy 
            || data?.bugs 
            || (Array.isArray(data) ? data : []);

        if (!bugy || bugy.length === 0) {
            bugList.innerHTML = `<div class="card border-0 shadow-sm p-4 text-center text-muted">Zatím nebyly nahlášeny žádné chyby.</div>`;
            return;
        }

        bugList.innerHTML = "";

        bugy.forEach(bug => {
            const datum = new Date(bug.createdAt).toLocaleString("cs-CZ", {
                day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
            });

            let autor = "Anonymní uživatel";
            if (bug.uzivatel && bug.uzivatel.jmeno) {
                const celeJmenoAutora = bug.uzivatel.prijmeni ? `${bug.uzivatel.jmeno} ${bug.uzivatel.prijmeni}` : bug.uzivatel.jmeno;
                autor = `${celeJmenoAutora} (${bug.uzivatel.email || ''})`;
            } else if (bug.uzivatelId) {
                autor = `Uživatel ID: ${bug.uzivatelId}`;
            }

            const bugCard = document.createElement("div");
            bugCard.className = "bug-card mb-3";

            bugCard.innerHTML = `
                <div class="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-2">
                    <div>
                        <h3 class="bug-card-title mb-1">${bug.nadpis || "Bez názvu"}</h3>
                        <div class="text-muted small">Nahlásil/a: <strong>${autor}</strong></div>
                    </div>
                    <span class="date-text text-nowrap">${datum}</span>
                </div>

                <div class="bug-card-message">${bug.popis || "Bez popisu"}</div>

                ${bug.strankaUrl ? `
                <div class="bug-card-meta d-flex align-items-center gap-2 mt-2">
                    <span class="small fw-semibold text-muted">URL:</span>
                    <a href="${bug.strankaUrl}" target="_blank" rel="noopener" class="bug-url-link text-truncate">${bug.strankaUrl}</a>
                </div>
                ` : ''}
                
                <button type="button" class="btn btn-remove-team mt-3" 
                    data-bs-toggle="modal" 
                    data-bs-target="#universalDeleteModal"
                    data-delete-url="${API_URL}/bugs/${bug.id}"
                    data-delete-message="Opravdu chcete smazat tento bug report?"
                    data-action-type="bug">
                    Smazat report
                </button>
            `;

            bugList.appendChild(bugCard);
        });

    } catch (error) {
        console.error("Chyba při načítání chyb:", error);
        bugList.innerHTML = `<div class="card border-0 shadow-sm p-4 text-center text-danger">Nepodařilo se připojit k serveru.</div>`;
    }
}

document.addEventListener("DOMContentLoaded", () => {
    nactiBugy();
});