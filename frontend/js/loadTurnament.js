let vsechnyTurnajeData = [];
let aktivniFiltry = []; 
let uzivatelMaOpraneni = false;

async function maUzivatelOpraneni(...povoleneRole) {
    try {
        const response = await fetch(`${API_URL}/auth/me`, {
            credentials: "include",
        });

        if (!response.ok) return false;

        const data = await response.json();
        const role = data.data.uzivatel.role;

        return povoleneRole.includes(role);
    } catch (error) {
        console.error("Chyba při ověřování role:", error);
        return false;
    }
}


function getSportDesign(sportNazev) {
    const sport = sportNazev.toLowerCase();
    
    const iconStyle = `style="width: 90px; height: 90px; object-fit: contain; opacity: 0.35;"`;
    
    let design = {
        bg: "linear-gradient(135deg, #6c757d, #343a40)",
        silueta: "../css/img/silueta-ostatni.png",
        icon: `<img src="../css/img/ostatni.svg" alt="otherSports" ${iconStyle}>`,
        lokace: `<img src="../css/img/lokace.svg" alt="location" style="width: 20px; height: 20px;">`,
    };

    if (sport.includes("fotbal")) {
        design.bg = "linear-gradient(135deg, #28a745, #155d27)"; 
        design.silueta = "../css/img/silueta-fotbal.png";
        design.icon = `<img src="../css/img/fotbal.svg" alt="football" ${iconStyle}>`;
    } else if (sport.includes("futsal")) {
        design.bg = "linear-gradient(135deg, #17a2b8, #0b5e6b)"; 
        design.silueta = "../css/img/silueta-futsal.png";
        design.icon = `<img src="../css/img/fotbal.svg" alt="football" ${iconStyle}>`;
    } else if (sport.includes("basketbal")) {
        design.bg = "linear-gradient(135deg, #fd7e14, #9a4c0b)"; 
        design.silueta = "../css/img/silueta-basketbal.png";
        design.icon = `<img src="../css/img/basketbal.svg" alt="basketball" ${iconStyle}>`;
    } else if (sport.includes("volejbal")) {
        design.bg = "linear-gradient(135deg, #ffc107, #997404)"; 
        design.silueta = "../css/img/silueta-volejbal.png";
        design.icon = `<img src="../css/img/volejbal.svg" alt="voleyball" ${iconStyle}>`;
    } else if (sport.includes("nohejbal")) {
        design.bg = "linear-gradient(135deg, #6f42c1, #432775)"; 
        design.silueta = "../css/img/silueta-nohejbal.png";
        design.icon = `<img src="../css/img/volejbal.svg" alt="futnet" ${iconStyle}>`;
    } else if (sport.includes("florbal")) {
        design.bg = "linear-gradient(135deg, #dc3545, #7a1d26)"; 
        design.silueta = "../css/img/silueta-florbal.png";
        design.icon = `<img src="../css/img/florbal.svg" alt="floorball" ${iconStyle}>`;
    } else if (sport.includes("házená") || sport.includes("hazena")) {
        design.bg = "linear-gradient(135deg, #d63384, #851f52)"; 
        design.silueta = "../css/img/silueta-hazena.png";
        design.icon = `<img src="../css/img/hazena.svg" alt="handball" ${iconStyle}>`;
    } else if (sport.includes("ringo")) {
        design.bg = "linear-gradient(135deg, #795548, #3e2723)"; 
        design.silueta = "../css/img/silueta-ringo.png";
        design.icon = `<img src="../css/img/ringo.svg" alt="ringo" ${iconStyle}>`;
    } else if (sport.includes("tenis")) {
        design.bg = "linear-gradient(135deg, #ff9800, #e65100)"; 
        design.silueta = "../css/img/silueta-tenis.png";
        design.icon = `<img src="../css/img/tenis.svg" alt="tenis" ${iconStyle}>`;
    }

    return design;
}


async function getVsechnyTurnaje() {
    const container = document.getElementById("turnajeList"); 
    const globalMsg = document.getElementById("globalMsg");
    
    try {
      
        uzivatelMaOpraneni = await maUzivatelOpraneni("UCITEL", "ADMIN");

        const response = await fetch(`${API_URL}/turnament`, {
            credentials: "include",
        });

        const data = await response.json();

        if (!response.ok) {
            container.innerHTML = "";
            if (globalMsg) {
                globalMsg.textContent = data.error || "Turnaje se nepodařilo načíst.";
                globalMsg.className = "text-danger fw-bold text-center mt-3";
            }
            return;
        }

        vsechnyTurnajeData = data.data.turnaje;

        if (vsechnyTurnajeData.length === 0) {
            container.innerHTML = `<div class="text-center text-muted py-5">Zatím nebyly vytvořeny žádné turnaje.</div>`;
            return; 
        }

        vykresliTurnaje(uzivatelMaOpraneni);

    } catch (error) {
        console.error("Chyba při načítání turnajů:", error);
        container.innerHTML = "";
        if (globalMsg) {
            globalMsg.textContent = "Nastala chyba při komunikaci se serverem.";
            globalMsg.className = "text-danger fw-bold text-center mt-3";
        }
    }
}


window.zmenFiltr = function(sport) {
    if (sport === "VSECHNY") {
        aktivniFiltry = []; 
    } else {
        if (aktivniFiltry.includes(sport)) {
            aktivniFiltry = aktivniFiltry.filter(s => s !== sport);
        } else {
            aktivniFiltry.push(sport);
        }
    }
    vykresliTurnaje();
}


function vykresliTurnaje() {
    const container = document.getElementById("turnajeList");
    if (!container) return;
    
  
    const unikatniSporty = [...new Set(vsechnyTurnajeData.map(t => t.sport))];
    
    let html = `<div class="d-flex flex-wrap gap-2 mb-4">`;
    
    const btnVsechnyClass = aktivniFiltry.length === 0 ? "active" : "";
    html += `<button class="btn btn-sm btn-filter ${btnVsechnyClass} fw-bold rounded-pill px-3 py-1" onclick="zmenFiltr('VSECHNY')">Všechny sporty</button>`;
    
    unikatniSporty.forEach(sport => {
        const sportFormat = sport.replaceAll("_", " ").toLowerCase();
        const nazev = sportFormat.charAt(0).toUpperCase() + sportFormat.slice(1);
        const jeAktivni = aktivniFiltry.includes(sport) ? "active" : "";
        
        html += `<button class="btn btn-sm btn-filter ${jeAktivni} fw-bold rounded-pill px-3 py-1" onclick="zmenFiltr('${sport}')">${nazev}</button>`;
    });
    
    html += `</div>`;

  
    const filtrovaneTurnaje = aktivniFiltry.length === 0 
        ? vsechnyTurnajeData 
        : vsechnyTurnajeData.filter(t => aktivniFiltry.includes(t.sport));

  
    const probihajici = [];
    const nadchazejici = [];
    const ukoncene = [];

   filtrovaneTurnaje.forEach(turnaj => {
        if (turnaj.stav === "DOKONCENO" || turnaj.isFinished === true) {
            ukoncene.push(turnaj);
        } else if (turnaj.stav === "PROBIHA" || turnaj.isOngoing === true) {
            probihajici.push(turnaj);
        } else {
            nadchazejici.push(turnaj);
        }
    });

    probihajici.sort((a, b) => new Date(a.datum) - new Date(b.datum));
    nadchazejici.sort((a, b) => new Date(a.datum) - new Date(b.datum));
    ukoncene.sort((a, b) => new Date(b.datum) - new Date(a.datum));
   
    const dnes = new Date();
    dnes.setHours(0, 0, 0, 0);
    const zitra = new Date(dnes);
    zitra.setDate(dnes.getDate() + 1);

    const generovatKarty = (seznamTurnaju) => {
        let kartyHtml = `<div class="row row-cols-1 row-cols-md-2 g-4 mb-5">`;
        
        kartyHtml += seznamTurnaju.map(turnaj => {
            const turnajDatum = new Date(turnaj.datum);
            turnajDatum.setHours(0, 0, 0, 0);

            let zobrazenyTextData = turnajDatum.toLocaleDateString("cs-CZ");
            let barvaData = "text-dark";

            const jeDnes = turnajDatum.getTime() === dnes.getTime();
            const jeUkonceny = turnaj.stav === "DOKONCENO" || turnaj.isFinished === true;

          if (jeUkonceny) {
                zobrazenyTextData = "Ukončeno";
                barvaData = "text-muted";
            } else if (jeDnes) {
                zobrazenyTextData = "Dnes";
                barvaData = "text-danger";
            } else if (turnajDatum.getTime() === zitra.getTime()) {
                zobrazenyTextData = "Zítra";
                barvaData = "text-warning";
            }
            
            const sportFormat = turnaj.sport.replaceAll("_", " ").toLowerCase();
            const sportNazev = sportFormat.charAt(0).toUpperCase() + sportFormat.slice(1);
            const typ = turnaj.typ === "SKUPINY_PLAYOFF" ? "Skupiny" : "Playoff";
            const lokace = turnaj.lokace ? turnaj.lokace : "Nespecifikováno";
            const pocetTymu = turnaj.tymy ? turnaj.tymy.length : (turnaj.pocetTymu ?? turnaj._count?.tymy ?? "?");
            
            const style = getSportDesign(turnaj.sport);

          
         let tlacitkaHtml = "";
            if (uzivatelMaOpraneni) {
                let hlavniTlacitko = "";
                
               if (jeUkonceny) {
                    hlavniTlacitko = `<span class="text-muted small flex-grow-1  fst-italic py-1">Turnaj je uzavřen</span>`;
                } else if (turnaj.stav === "PROBIHA" || turnaj.isOngoing === true) {
                    hlavniTlacitko = `
                        <button class="btn btn-sm flex-grow-1 fw-bold shadow-sm" 
                                style="background-color: #DA1B21; color: #f4f5f7; border: none; border-radius: 8px; padding: 8px;" 
                                onclick="event.stopPropagation(); otevritModalUkoncit('${turnaj.id}')" onmouseover="this.style.backgroundColor='#bd2130'; this.style.boxShadow='0 4px 12px rgba(40,167,69,0.3)'"
                                onmouseout="this.style.backgroundColor='#DA1B21'; this.style.boxShadow='0 2px 4px rgba(0,0,0,0.1)'">
                            Ukončit turnaj
                        </button>`;
                } else {
                    if (jeDnes) {
                        hlavniTlacitko = `
                            <button class="btn btn-sm flex-grow-1 fw-bold shadow-sm" 
                                    style="background-color: #28a745; color: #f4f5f7; border: none; border-radius: 8px; padding: 8px;" 
                                    onclick="event.stopPropagation(); otevritModalZahajit('${turnaj.id}')"  onmouseover="this.style.backgroundColor='#218838'; this.style.boxShadow='0 4px 12px rgba(40,167,69,0.3)'"
                                    onmouseout="this.style.backgroundColor='#28a745'; this.style.boxShadow='0 2px 4px rgba(0,0,0,0.1)'">
                                Zahájit turnaj
                            </button>`;
                    } else {
                        hlavniTlacitko = `
                            <div class="flex-grow-1 d-flex" onclick="event.stopPropagation();" title="Turnaj lze zahájit pouze v den jeho konání">
                                <button class="btn btn-secondary btn-sm w-100 fw-bold opacity-50 shadow-sm" 
                                        style="border-radius: 8px; padding: 8px; cursor: not-allowed;" 
                                        disabled>
                                    Zahájit turnaj
                                </button>
                            </div>`;
                    }
                }

              const jeProbiehajici = turnaj.stav === "PROBIHA"
                let upravitTlacitko = (jeUkonceny || jeProbiehajici) ? "" : `
                    <button class="btn btn-light border btn-sm px-3 shadow-sm d-flex align-items-center justify-content-center" 
                            style="border-radius: 8px; height: 38px;" 
                            onclick="event.stopPropagation(); upravitTurnaj('${turnaj.id}')" title="Upravit">
                        <img src="../css/img/pen.svg" alt="pen" style="width: 16px; height: 16px;">
                    </button>
                `;

                tlacitkaHtml = `
                    <div class="card-footer border-top-0 pt-3 pb-3 px-3 bg-transparent">
                        <div class="d-flex gap-2 align-items-center">
                            ${hlavniTlacitko}
                            ${upravitTlacitko}
                            <button class="btn btn-light border btn-sm px-3 shadow-sm d-flex align-items-center justify-content-center" 
                                    style="border-radius: 8px; height: 38px;" 
                                    onclick="event.stopPropagation(); otevritModalSmazat('${turnaj.id}')" title="Smazat">
                                <img src="../css/img/bin.svg" alt="bin" style="width: 16px; height: 16px;">
                            </button>
                        </div>
                    </div>
                `;
            }

            return `
                <div class="col">
                    <div class="card h-100 turnaj-card kontejnerekKarty border-0 shadow-sm" style="overflow: hidden; cursor: pointer; border-radius: 12px; transition: transform 0.2s, box-shadow 0.2s;" onclick="window.location.href='../html/turnaj-detail.html?id=${turnaj.id}'">
                        
                        <div style="height: 150px; background: ${style.bg}; position: relative; display: flex; align-items: center; justify-content: center; overflow: hidden;">
                            <img src="${style.silueta}" alt="" style="position: absolute; right: 15%; top: 55%; transform: translateY(-50%); height: 110%; opacity: 0.35; mix-blend-mode: overlay; pointer-events: none;">
                            <div style="position: absolute; left: 1px; top: 50%; transform: translateY(-50%); z-index: 1; pointer-events: none;">
                                ${style.icon}
                            </div>
                            <span class="badge bg-dark bg-opacity-75 position-absolute" style="bottom: 10px; right: 10px; border: 1px solid rgba(255,255,255,0.1); z-index: 2;">
                                ${sportNazev}
                            </span>
                        </div>
                        
                        <div class="card-body p-3 pb-2">
                            <h5 class="card-title fw-bold mb-1 text-truncate text-dark">
                                ${turnaj.nazev}
                            </h5>
                            <div class="text-muted small d-flex align-items-center">
                                ${style.lokace} <span class="ms-1">${lokace}</span>
                            </div>
                        </div>
                        
                        <div class="card-footer border-top border-bottom p-0 bg-transparent">
                            <div class="row text-center m-0 align-items-center" style="min-height: 55px;">
                                <div class="col-5 border-end py-2">
                                    <div class="fw-bold ${barvaData}" style="font-size: 0.85rem;">${zobrazenyTextData}</div>
                                    <div class="text-muted text-uppercase" style="font-size: 0.65rem; letter-spacing: 0.5px;">Datum</div>
                                </div>
                                <div class="col-4 border-end py-2">
                                    <div class="fw-bold text-dark" style="font-size: 0.85rem;">${typ}</div>
                                    <div class="text-muted text-uppercase" style="font-size: 0.65rem; letter-spacing: 0.5px;">Typ</div>
                                </div>
                                <div class="col-3 py-2">
                                    <div class="fw-bold text-dark" style="font-size: 0.85rem;">${pocetTymu}</div>
                                    <div class="text-muted text-uppercase" style="font-size: 0.65rem; letter-spacing: 0.5px;">Týmů</div>
                                </div>
                            </div>
                        </div>
                        
                        ${tlacitkaHtml}
                    </div>
                </div>
            `;
        }).join("");
        
        kartyHtml += `</div>`;
        return kartyHtml;
    };


    html += `
        <h3 class="fw-bold text-dark mb-4 mt-2 d-flex align-items-center" style="letter-spacing: -0.5px;">
            <span style="width: 10px; height: 10px; background-color: #dc3545; border-radius: 50%; display: inline-block; margin-right: 12px; box-shadow: 0 0 10px #dc3545;"></span>
            Právě probíhající
        </h3>
    `;
    
    if (probihajici.length > 0) {
        html += generovatKarty(probihajici);
    } else {
        html += `
            <div class="p-5 mb-5 text-center rounded-4" style="background-color: #f8f9fa; border: 2px dashed #dee2e6;">
                <div class="text-secondary mb-3 opacity-50">
                   <img src="../css/img/trofej.svg" alt="trophy" style="width: 70px; height: 70px;">
                </div>
                <h5 class="fw-bold text-secondary mb-1">Zatím se nic nehraje</h5>
                <p class="text-muted small mb-0">Momentálně neprobíhají žádné turnaje s tímto filtrem.</p>
            </div>
        `;
    }

    html += `<h3 class="fw-bold text-dark mb-4" style="letter-spacing: -0.5px;">Nadcházející turnaje</h3>`;
    
    if (nadchazejici.length > 0) {
        html += generovatKarty(nadchazejici);
    } else {
        html += `
            <div class="p-5 mb-5 text-center rounded-4" style="background-color: #f8f9fa; border: 2px dashed #dee2e6;">
                <div class="text-secondary mb-3 opacity-50">
                   <img src="../css/img/trofej.svg" alt="trophy" style="width: 70px; height: 70px;">
                </div>
                <h5 class="fw-bold text-secondary mb-1">Prázdný kalendář</h5>
                <p class="text-muted small mb-0">V tuto chvíli neplánujeme žádné nadcházející turnaje.</p>
            </div>
        `;
    }

   
    html += `<h3 class="fw-bold text-dark mb-4 pt-3 border-top border-secondary-subtle" style="letter-spacing: -0.5px;">Ukončené turnaje</h3>`;
    
    if (ukoncene.length > 0) {
        html += generovatKarty(ukoncene);
    } else {
        html += `
            <div class="p-4 mb-5 text-center rounded-4" style="background-color: #f8f9fa; border: 2px dashed #dee2e6;">
                <div class="text-secondary mb-2 opacity-50">
                   <img src="../css/img/trofej.svg" alt="trophy" style="width: 60px; height: 60px;">
                </div>
                <h5 class="fw-bold text-secondary mb-1">Žádná historie</h5>
                <p class="text-muted small mb-0">Zatím nebyly ukončeny žádné turnaje.</p>
            </div>
        `;
    }

    container.innerHTML = html;
}


getVsechnyTurnaje();


let vybranyTurnajId = null;
let aktivniModal = null;

window.otevritModalZahajit = function(id) {
    vybranyTurnajId = id;
    aktivniModal = new bootstrap.Modal(document.getElementById('zahajitModal'));
    aktivniModal.show();
};

window.otevritModalUkoncit = function(id) {
    vybranyTurnajId = id;
    aktivniModal = new bootstrap.Modal(document.getElementById('ukoncitModal'));
    aktivniModal.show();
};

window.otevritModalSmazat = function(id) {
    vybranyTurnajId = id;
    aktivniModal = new bootstrap.Modal(document.getElementById('smazatModal'));
    aktivniModal.show();
};

window.upravitTurnaj = function(id) {
    window.location.href = `../html/upravit-turnaj.html?id=${id}`; 
};

const btnSmazani = document.getElementById('btnPotvrditSmazani');
if (btnSmazani) {
    btnSmazani.addEventListener('click', async function() {
        if (!vybranyTurnajId) return;
        try {
            const response = await fetch(`${API_URL}/turnament/${vybranyTurnajId}`, {
                method: 'DELETE',
                credentials: 'include'
            });

            if (!response.ok) {
                const data = await response.json();
                if (typeof ukazGlobalniToast === "function") {
                    ukazGlobalniToast(data.error || "Turnaj se nepodařilo smazat.", "danger");
                }
                return;
            }

            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Turnaj byl úspěšně smazán.", "success");
            }

            aktivniModal.hide();
            getVsechnyTurnaje(); 
        } catch (error) {
            console.error("Chyba při mazání turnaje:", error);
            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Nastala chyba při komunikaci se serverem.", "danger");
            }
        }
    });
}

document.getElementById('btnPotvrditZahajeni')?.addEventListener('click', async function() {
    if (!vybranyTurnajId) return;
    
    try {
        const response = await fetch(`${API_URL}/turnament/${vybranyTurnajId}/start`, {
            method: 'PUT',
            credentials: 'include'
        });

        const data = await response.json();

        if (!response.ok) {
            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast(data.error || "Turnaj se nepodařilo zahájit.", "danger");
            }
            return;
        }

        if (typeof ukazGlobalniToast === "function") {
            ukazGlobalniToast("Turnaj byl úspěšně zahájen.", "success");
        }

        aktivniModal.hide();
        getVsechnyTurnaje(); 
    } catch (error) {
        console.error("Chyba při zahajování turnaje:", error);
        if (typeof ukazGlobalniToast === "function") {
            ukazGlobalniToast("Nastala chyba při komunikaci se serverem.", "danger");
        }
    }
});

document.getElementById('btnPotvrditUkonceni')?.addEventListener('click', async function() {
    if (!vybranyTurnajId) return;
    
    try {
        const response = await fetch(`${API_URL}/turnament/${vybranyTurnajId}/end`, {
            method: 'PUT', 
            credentials: 'include'
        });

        const data = await response.json();

        if (!response.ok) {
            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast(data.error || "Turnaj se nepodařilo ukončit.", "danger");
            }
            return;
        }

        if (typeof ukazGlobalniToast === "function") {
            ukazGlobalniToast("Turnaj byl úspěšně ukončen.", "success");
        }

        aktivniModal.hide();
        getVsechnyTurnaje(); 

    } catch (error) {
        console.error("Chyba při ukončování turnaje:", error);
        if (typeof ukazGlobalniToast === "function") {
            ukazGlobalniToast("Nastala chyba při komunikaci se serverem.", "danger");
        }
    }
});