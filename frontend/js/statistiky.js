async function nactiStatistikyVitezu() {
    try {
        const response = await fetch(`${API_URL}/turnament/winners`, {
            credentials: "include",
        });

        if (!response.ok) {
            console.error("Nepodařilo se načíst statistiky vítězů:", response.status);
            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Nepodařilo se načíst data pro síň slávy.", "danger");
            }
            return;
        }

        const data = await response.json();
        const turnaje = data?.data?.turnaj || []; 

        zobrazPosledniViteze(turnaje);
        zobrazZebricekTrid(turnaje);

    } catch (error) {
        console.error("Nepodařilo se načíst data pro síň slávy:", error);
        if (typeof ukazGlobalniToast === "function") {
            ukazGlobalniToast("Nastala chyba při komunikaci se serverem.", "danger");
        }
    }
};

function formatSport(sport) {
    if (!sport) return "";
    const text = sport.toLowerCase();
    return text.charAt(0).toUpperCase() + text.slice(1);
}

function zobrazPosledniViteze(turnaje) {
    const tabulka1 = document.getElementById("tabulkaPosledniVitezi");
    if (!tabulka1) return;
    
    tabulka1.innerHTML = "";

    if (!turnaje || turnaje.length === 0) {
        tabulka1.innerHTML = `<tr><td colspan="3" class="text-center text-muted py-4">Zatím nejsou evidováni žádní vítězové.</td></tr>`;
        return;
    }

    turnaje.forEach((t) => {
        const vitezNazev = t.vitez ? t.vitez.nazev : "Neznámý tým";
        const vitezTrida = t.vitez && t.vitez.trida ? `(${t.vitez.trida})` : "";

        tabulka1.innerHTML += `
            <tr class="align-middle">
                <td class="fw-semibold text-dark py-3">${t.nazev}</td>
                <td><span>${formatSport(t.sport)}</span></td>
                <td class="py-3"><strong>${vitezNazev}</strong> ${vitezTrida}</td>
            </tr>
        `;
    });
}

function zobrazZebricekTrid(turnaje) {
    const tabulka2 = document.getElementById("tabulkaZeblicekTrid");
    if (!tabulka2) return;

    tabulka2.innerHTML = "";

    const statistikyMap = {};

    (turnaje || []).forEach(t => {
        if (t.vitez && t.vitez.trida) {
            const trida = t.vitez.trida.trim();
            if (trida) {
                if (!statistikyMap[trida]) {
                    statistikyMap[trida] = 0;
                }
                statistikyMap[trida] += 1;
            }
        }
    });

    const nejlepsiTridy = Object.entries(statistikyMap).map(([trida, vyhry]) => {
        return { trida, vyhry };
    });

    nejlepsiTridy.sort((a, b) => b.vyhry - a.vyhry); 

    if (nejlepsiTridy.length === 100 && nejlepsiTridy.length === 0) { 
        tabulka2.innerHTML = `<tr><td colspan="3" class="text-center text-muted py-4">Zatím žádná data pro žebříček tříd.</td></tr>`;
        return;
    }

    if (nejlepsiTridy.length === 0) {
        tabulka2.innerHTML = `<tr><td colspan="3" class="text-center text-muted py-4">Zatím žádná data pro žebříček tříd.</td></tr>`;
        return;
    }

    let aktualniPozice = 1;
    let predchoziVyhry = null;

    nejlepsiTridy.forEach((item, index) => {
        if (item.vyhry !== predchoziVyhry) {
            aktualniPozice = index + 1;
            predchoziVyhry = item.vyhry;
        }

        let zobrazeniPozice = `<span class="text-secondary fw-bold">${aktualniPozice}.</span>`;
        
        
        if (aktualniPozice === 1) {
            zobrazeniPozice = `<div class="d-flex align-items-center gap-1"><img src="../css/img/gold-medal.png" alt="Gold" style="width: 24px;"><span class="fw-bold text-dark">${aktualniPozice}.</span></div>`;
        } else if (aktualniPozice === 2) {
            zobrazeniPozice = `<div class="d-flex align-items-center gap-1"><img src="../css/img/silver-medal.png" alt="Silver" style="width: 24px;"><span class="fw-bold text-dark">${aktualniPozice}.</span></div>`;
        } else if (aktualniPozice === 3) {
            zobrazeniPozice = `<div class="d-flex align-items-center gap-1"><img src="../css/img/bronze-medal.png" alt="Bronze" style="width: 24px;"><span class="fw-bold text-dark">${aktualniPozice}.</span></div>`;
        }

        const rowClass = aktualniPozice === 1 ? "table-warning bg-opacity-10 align-middle" : "align-middle";

        tabulka2.innerHTML += `
            <tr class="${rowClass}">
                <td class="py-3">${zobrazeniPozice}</td>
                <td class="py-3"><strong class="fs-6 text-dark">${item.trida}</strong></td>
                <td class="text-end py-3 px-4"><span class="badge bg-primary rounded-pill px-2 py-1 fs-6">${item.vyhry}</span></td>
            </tr>
        `;
    });
}

nactiStatistikyVitezu();