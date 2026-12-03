function normalizujTridu(trida) {
    if (!trida) return "";
    const ciste = trida.trim().toUpperCase().replace(/[\s.-]+/g, "");
    const shoda = ciste.match(/^([1-9])([A-Z]+)$/);
    return shoda ? `${shoda[1]}.${shoda[2]}` : trida.trim().toUpperCase();
}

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
}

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
        const normalizovana = t.vitez && t.vitez.trida ? normalizujTridu(t.vitez.trida) : "";
        const vitezTrida = normalizovana ? `(${normalizovana})` : "";

        tabulka1.innerHTML += `
            <tr class="align-middle">
                <td class="fw-semibold text-main py-3">${t.nazev}</td>
                <td><span class="badge bg-light text-dark border">${formatSport(t.sport)}</span></td>
                <td class="text-end py-3"><strong>${vitezNazev}</strong> <span class="text-muted small">${vitezTrida}</span></td>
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
            const trida = normalizujTridu(t.vitez.trida);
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

        let medalBadge = `<span class="rank-badge rank-default">${aktualniPozice}.</span>`;
        
        if (aktualniPozice === 1) {
            medalBadge = `<span class="rank-badge rank-1"><img src="../css/img/gold-medal.png" alt="Zlatá medaile" class="stats-header-logo img-fluid" style="width: 20px;"> 1.</span>`;
        } else if (aktualniPozice === 2) {
            medalBadge = `<span class="rank-badge rank-2"><img src="../css/img/silver-medal.png" alt="Stříbrná medaile" class="stats-header-logo img-fluid" style="width: 20px;"> 2.</span>`;
        } else if (aktualniPozice === 3) {
            medalBadge = `<span class="rank-badge rank-3"><img src="../css/img/bronz-medal.png" alt="Bronzová medaile" class="stats-header-logo img-fluid" style="width: 20px;"> 3.</span>`;
        }

        tabulka2.innerHTML += `
            <tr class="align-middle">
                <td class="py-3">${medalBadge}</td>
                <td class="py-3"><strong class="fs-6 text-main">${item.trida}</strong></td>
                <td class="text-end py-3"><span class="badge login-btn px-3 py-1 fs-6">${item.vyhry}</span></td>
            </tr>
        `;
    });
}

nactiStatistikyVitezu();