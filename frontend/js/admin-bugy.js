document.addEventListener("DOMContentLoaded", () => {
    nactiBugy();
});

async function nactiBugy() {
    const bugList = document.getElementById("bugList");
    if (!bugList) return; 
    
    try {
        bugList.innerHTML = `<div class="text-center text-muted py-4">Načítám nahlášené chyby...</div>`;

        const response = await fetch(`${API_URL}/bugs`, {
            method: "GET",
            headers: { "Content-Type": "application/json" },
            credentials: "include"
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Chyba při načítání chyb.");
        }

        const bugy = result.data.bugy;
        bugList.innerHTML = ""; 

        if (bugy.length === 0) {
            bugList.innerHTML = `<div class="text-center text-success py-4 border rounded bg-light">Zatím nebyly nahlášeny žádné chyby.</div>`;
            return;
        }

        bugy.forEach(bug => {
            const datum = new Date(bug.createdAt).toLocaleDateString("cs-CZ", {
                day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
            });

            const urlOdkaz = bug.strankaUrl 
                ? `<a href="${bug.strankaUrl}" target="_blank" class="text-break">${bug.strankaUrl}</a>` 
                : `<span class="text-muted">Neznámá stránka</span>`;

            bugList.innerHTML += `
                <div class="card mb-3 shadow-sm border-0 bg-light">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-center mb-2 flex-wrap">
                            <h5 class="card-title mb-0 fw-bold text-danger">${bug.nadpis}</h5>
                            <span class="badge bg-secondary text-white">${datum}</span>
                        </div>
                        <p class="card-text mb-3" style="white-space: pre-wrap;">${bug.popis}</p>
                        <div class="small bg-white p-2 rounded border">
                            <strong>URL stránky:</strong> <br>
                            ${urlOdkaz}
                        </div>
                        ${bug.uzivatelId ? `<div class="small mt-2 text-muted"><strong>Uživatel ID:</strong> ${bug.uzivatelId}</div>` : ""}
                    </div>
                </div>
            `;
        });

    } catch (error) {
        console.error("Chyba:", error);
        bugList.innerHTML = `<div class="text-center text-danger py-4 border rounded bg-light">Nepodařilo se načíst nahlášené chyby.</div>`;
    }
}