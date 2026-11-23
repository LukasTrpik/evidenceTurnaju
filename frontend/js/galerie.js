

const POVOLENE_TYPY = ["image/jpeg", "image/png", "image/webp"];
const MAX_VELIKOST = 30 * 1024 * 1024; // 30 MB
const MAX_NAJEDNOU = 20;
const FILTR_VSE = "Vše";
const SVG_NS = "http://www.w3.org/2000/svg";

const IKONY = {
    kos: "M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6",
    krizek: "M18 6 6 18M6 6l12 12",
    ok: "M20 6 9 17l-5-5",
    soubor: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6",
};

const stav = {
    turnajId: null,
    fotky: [],
    filtr: FILTR_VSE,
    mozeSpravovat: false,
    nahrava: false,
    index: -1, 
    inicializovano: false,
    fronta: [],
    dalsiId: 0,
    mazani: null, 
    prechod: null,
};

const el = {};
const fokus = {};



function toast(zprava, typ) {
    if (typeof ukazGlobalniToast === "function") ukazGlobalniToast(zprava, typ);
}

function bezpecnaUrl(hodnota) {
    try {
        const u = new URL(hodnota);
        return u.protocol === "https:" ? u.href : null;
    } catch {
        return null;
    }
}

function apiUrl(suffix = "") {
    return `${API_URL}/turnament/${encodeURIComponent(stav.turnajId)}/gallery${suffix}`;
}

async function precistOdpoved(response) {
    try {
        return await response.json();
    } catch {
        return null;
    }
}

function zpravaChyby(body, zaloha) {
    return body?.error || body?.message || zaloha;
}

function pluralFotek(n) {
    if (n === 1) return "1 fotka";
    if (n >= 2 && n <= 4) return `${n} fotky`;
    return `${n} fotek`;
}

function formatCas(iso) {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? "–" : d.toLocaleString("cs-CZ");
}

function formatVelikost(bajty) {
    if (bajty < 1024 * 1024) return `${Math.max(1, Math.round(bajty / 1024))} KB`;
    return `${(bajty / 1024 / 1024).toLocaleString("cs-CZ", { maximumFractionDigits: 1 })} MB`;
}

function iniciala(jmeno) {
    const casti = (jmeno || "").trim().split(/\s+/).filter(Boolean);
    if (casti.length === 0) return "?";
    return casti.map((c) => c[0]).slice(0, 2).join("").toUpperCase();
}

function viditelne() {
    return stav.filtr === FILTR_VSE ? stav.fotky : stav.fotky.filter((f) => f.tag === stav.filtr);
}

function svgIkona(klic) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", IKONY[klic]);
    svg.append(path);
    return svg;
}

function modal(prvek) {
    return bootstrap.Modal.getOrCreateInstance(prvek);
}


function ulozFokus(klic) {
    fokus[klic] = document.activeElement instanceof HTMLElement ? document.activeElement : null;
}

function vratFokus(klic, zaloha) {
    const prvek = fokus[klic];
    fokus[klic] = null;
    if (prvek && prvek.isConnected) prvek.focus();
    else if (zaloha) zaloha.focus?.();
}



function zobrazChybu(text) {
    el.error.textContent = text;
    el.error.classList.remove("d-none");
}

function skryjChybu() {
    el.error.textContent = "";
    el.error.classList.add("d-none");
}



function vytvorKartu(foto) {
    const karta = document.createElement("article");
    karta.className = "gal-card";
    karta.dataset.id = foto.id;
    karta.setAttribute("role", "listitem");

    const otevrit = document.createElement("button");
    otevrit.type = "button";
    otevrit.className = "gal-open";
    otevrit.setAttribute("aria-haspopup", "dialog");
    otevrit.setAttribute("aria-label", `Otevřít fotku: ${foto.title || "Fotka"}`);

    const nahled = document.createElement("span");
    nahled.className = "gal-thumb";
    const url = bezpecnaUrl(foto.url);
    if (url) {
        const img = document.createElement("img");
        img.alt = "";
        img.loading = "lazy";
        img.decoding = "async";
        img.addEventListener("load", () => nahled.classList.add("is-loaded"));
        img.addEventListener("error", () => {
            img.remove();
            const ph = document.createElement("span");
            ph.className = "gal-ph";
            nahled.append(ph);
        });
        img.src = url;
        nahled.append(img);
    } else {
        const ph = document.createElement("span");
        ph.className = "gal-ph";
        nahled.append(ph);
    }

    const info = document.createElement("span");
    info.className = "gal-card-info";
    const nazev = document.createElement("strong");
    nazev.textContent = foto.title || "Fotka";
    const tag = document.createElement("small");
    tag.textContent = foto.tag || "";
    info.append(nazev, tag);

    otevrit.append(nahled, info);
    otevrit.addEventListener("click", () => otevriNahled(foto.id));

    const smazat = document.createElement("button");
    smazat.type = "button";
    smazat.className = "gal-card-del";
    smazat.setAttribute("aria-haspopup", "dialog");
    smazat.setAttribute("aria-label", `Smazat fotku: ${foto.title || "Fotka"}`);
    smazat.append(svgIkona("kos"));
    smazat.addEventListener("click", () => pozadejSmazani(foto.id, "mrizka"));

    karta.append(otevrit, smazat);
    return karta;
}

function vykresliMeta() {
    el.meta.textContent = stav.fotky.length ? pluralFotek(stav.fotky.length) : "";
}

function vykresliChipy() {
    const pocty = new Map();
    stav.fotky.forEach((f) => {
        if (f.tag) pocty.set(f.tag, (pocty.get(f.tag) || 0) + 1);
    });
    const tagy = [FILTR_VSE, ...pocty.keys()];
    if (!tagy.includes(stav.filtr)) stav.filtr = FILTR_VSE;

    el.chips.replaceChildren(
        ...tagy.map((tag) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "gal-chip" + (tag === stav.filtr ? " active" : "");
            btn.setAttribute("aria-pressed", String(tag === stav.filtr));

            const popisek = document.createElement("span");
            popisek.textContent = tag;
            const pocet = document.createElement("span");
            pocet.className = "gal-chip-count";
            pocet.textContent = String(tag === FILTR_VSE ? stav.fotky.length : pocty.get(tag));
            btn.append(popisek, pocet);

            btn.addEventListener("click", () => {
                stav.filtr = tag;
                vykresliChipy();
                vykresliGrid();
            });
            return btn;
        })
    );
}

function pokazSkeleton() {
    el.grid.setAttribute("aria-busy", "true");
    const bloky = Array.from({ length: 8 }, () => {
        const s = document.createElement("span");
        s.className = "gal-skeleton";
        s.setAttribute("aria-hidden", "true");
        return s;
    });
    el.grid.replaceChildren(...bloky);
}

function vykresliGrid() {
    const seznam = viditelne();
    if (seznam.length === 0) {
        const prazdno = document.createElement("p");
        prazdno.className = "gal-empty text-muted";
        prazdno.textContent = stav.fotky.length
            ? "V této kategorii nejsou žádné fotky."
            : "Galerie je zatím prázdná.";
        el.grid.removeAttribute("role");
        el.grid.replaceChildren(prazdno);
    } else {
        el.grid.setAttribute("role", "list");
        el.grid.replaceChildren(...seznam.map(vytvorKartu));
    }
    el.grid.setAttribute("aria-busy", "false");
    vykresliMeta();
}


function pripojKartu(foto) {
    const prazdno = el.grid.querySelector(".gal-empty");
    const odpovida = stav.filtr === FILTR_VSE || stav.filtr === foto.tag;
    if (odpovida) {
        if (prazdno) prazdno.remove();
        el.grid.setAttribute("role", "list");
        el.grid.append(vytvorKartu(foto));
    }
    vykresliChipy();
    vykresliMeta();
    if (!odpovida && stav.fotky.length === 1) vykresliGrid();
}



async function nactiFotky() {
    pokazSkeleton();
    try {
        const response = await fetch(apiUrl(), { credentials: "include" });
        const body = await precistOdpoved(response);

        if (!response.ok) {
            el.grid.replaceChildren();
            el.grid.setAttribute("aria-busy", "false");
            zobrazChybu(zpravaChyby(body, "Galerii se nepodařilo načíst."));
            return;
        }

        stav.fotky = Array.isArray(body?.data?.fotky) ? body.data.fotky : [];
        skryjChybu();
        vykresliChipy();
        vykresliGrid();
    } catch (error) {
        console.error("Chyba při načítání galerie:", error);
        el.grid.replaceChildren();
        el.grid.setAttribute("aria-busy", "false");
        zobrazChybu("Nepodařilo se spojit se serverem.");
    }
}



function validujSoubor(soubor) {
    if (!POVOLENE_TYPY.includes(soubor.type)) {
        return "Nepodporovaný formát (povolené jsou JPG, PNG a WebP).";
    }
    if (soubor.size === 0) {
        return "Soubor je prázdný.";
    }
    if (soubor.size > MAX_VELIKOST) {
        return `Soubor je příliš velký (${formatVelikost(soubor.size)}, maximum je ${MAX_VELIKOST / 1024 / 1024} MB).`;
    }
    return null;
}

function popisStavu(polozka) {
    switch (polozka.stav) {
        case "cekajici": return `${formatVelikost(polozka.soubor.size)} · čeká na nahrání`;
        case "nahrava":  return "Nahrávám…";
        case "hotovo":   return "Nahráno";
        default:         return polozka.zprava || "Chyba";
    }
}

function vytvorRadekFronty(polozka) {
    const li = document.createElement("li");
    li.className = `gal-queue-item is-${polozka.stav}`;

    const nahled = document.createElement("div");
    nahled.className = "gal-queue-thumb";
    if (polozka.url) {
        const img = document.createElement("img");
        img.alt = "";
        img.src = polozka.url; 
        nahled.append(img);
    } else {
        nahled.append(svgIkona("soubor"));
    }

    const telo = document.createElement("div");
    telo.className = "gal-queue-body";
    const nazev = document.createElement("div");
    nazev.className = "gal-queue-name";
    nazev.textContent = polozka.soubor.name;
    const sub = document.createElement("div");
    sub.className = "gal-queue-sub";
    sub.textContent = popisStavu(polozka);
    telo.append(nazev, sub);

    const akce = document.createElement("div");
    akce.className = "gal-queue-state";
    if (polozka.stav === "nahrava") {
        const spinner = document.createElement("span");
        spinner.className = "spinner-border spinner-border-sm text-primary";
        spinner.setAttribute("aria-hidden", "true");
        akce.append(spinner);
    } else if (polozka.stav === "hotovo") {
        const ok = svgIkona("ok");
        ok.classList.add("gal-queue-ok");
        akce.append(ok);
    } else {
        const odebrat = document.createElement("button");
        odebrat.type = "button";
        odebrat.className = "gal-queue-remove";
        odebrat.setAttribute("aria-label", `Odebrat ze seznamu: ${polozka.soubor.name}`);
        odebrat.disabled = stav.nahrava;
        odebrat.append(svgIkona("krizek"));
        odebrat.addEventListener("click", () => odeberZFronty(polozka.id));
        akce.append(odebrat);
    }

    li.append(nahled, telo, akce);
    return li;
}

function vykresliFrontu() {
    el.queue.replaceChildren(...stav.fronta.map(vytvorRadekFronty));

    const cekajici = stav.fronta.filter((p) => p.stav === "cekajici").length;
    const selhane = stav.fronta.filter((p) => p.stav === "chyba").length;
    const kUploadu = cekajici + selhane;

    el.uploadStart.disabled = stav.nahrava || kUploadu === 0;
    el.uploadStart.setAttribute("aria-busy", String(stav.nahrava));
    if (stav.nahrava) el.uploadStart.textContent = "Nahrávám…";
    else if (cekajici === 0 && selhane > 0) el.uploadStart.textContent = "Zkusit znovu";
    else el.uploadStart.textContent = kUploadu ? `Nahrát (${kUploadu})` : "Nahrát";

    el.addMore.disabled = stav.nahrava;
    el.tag.disabled = stav.nahrava;
    el.uploadCancel.disabled = stav.nahrava;
    el.uploadClose.disabled = stav.nahrava;
}

function uvolniUrl(polozka) {
    if (polozka.url) URL.revokeObjectURL(polozka.url);
    polozka.url = null;
}

function odeberZFronty(id) {
    if (stav.nahrava) return;
    const index = stav.fronta.findIndex((p) => p.id === id);
    if (index === -1) return;
    uvolniUrl(stav.fronta[index]);
    stav.fronta.splice(index, 1);

    if (stav.fronta.length === 0) {
        modal(el.uploadModal).hide();
        return;
    }
    vykresliFrontu();
}

function pridejDoFronty(souboryList) {
    if (stav.nahrava) return;
    const soubory = Array.from(souboryList || []);
    if (soubory.length === 0) return;

    skryjChybu();

    for (const soubor of soubory) {
        if (stav.fronta.length >= MAX_NAJEDNOU) {
            toast(`Najednou lze nahrát nejvýše ${MAX_NAJEDNOU} fotek.`, "warning");
            break;
        }
        const duvod = validujSoubor(soubor);
        stav.fronta.push({
            id: ++stav.dalsiId,
            soubor,
            stav: duvod ? "neplatny" : "cekajici",
            zprava: duvod || "",
            url: duvod ? null : URL.createObjectURL(soubor),
        });
    }

    vykresliFrontu();

    if (!el.uploadModal.classList.contains("show")) {
        ulozFokus("nahrani");
        modal(el.uploadModal).show();
    }
}

async function nahrajJedenSoubor(soubor) {
    const formData = new FormData();
    formData.append("foto", soubor);
    formData.append("tag", el.tag.value);


    const response = await fetch(apiUrl(), {
        method: "POST",
        credentials: "include",
        body: formData,
    });
    const body = await precistOdpoved(response);

    if (!response.ok) {
        throw new Error(zpravaChyby(body, `Nahrání selhalo (HTTP ${response.status}).`));
    }
    if (!body?.data?.foto) {
        throw new Error("Server vrátil neočekávanou odpověď.");
    }
    return body.data.foto;
}

async function spustitNahravani() {
    if (stav.nahrava) return;

    const kNahrani = stav.fronta.filter((p) => p.stav === "cekajici" || p.stav === "chyba");
    if (kNahrani.length === 0) return;

    let nahrano = 0;
    stav.nahrava = true;
    vykresliFrontu();

    try {
        for (const polozka of kNahrani) {
            polozka.stav = "nahrava";
            polozka.zprava = "";
            vykresliFrontu();

            try {
                const foto = await nahrajJedenSoubor(polozka.soubor);
                stav.fotky.push(foto);
                pripojKartu(foto);
                polozka.stav = "hotovo";
                nahrano++;
            } catch (error) {
                console.error("Chyba při nahrávání fotky:", error);
                polozka.stav = "chyba";
                polozka.zprava = error.message || "Nahrání selhalo.";
            }
            vykresliFrontu();
        }
    } finally {
        stav.nahrava = false;
        vykresliFrontu();
    }

    const selhalo = stav.fronta.filter((p) => p.stav === "chyba").length;
    el.uploadStatus.textContent = selhalo
        ? `Nahráno ${nahrano}, nepodařilo se ${selhalo}.`
        : `Nahráno ${nahrano}.`;

    if (nahrano > 0) {
        toast(nahrano === 1 ? "Fotka byla nahrána." : `Nahráno fotek: ${nahrano}.`, "success");
    }

 
    if (stav.fronta.every((p) => p.stav === "hotovo")) {
        modal(el.uploadModal).hide();
    }
}

function uklidFrontu() {
    stav.fronta.forEach(uvolniUrl);
    stav.fronta = [];
    el.queue.replaceChildren();
    el.uploadStatus.textContent = "";
    el.input.value = ""; 
}



function predNactiSousedy(seznam) {
    [1, -1].forEach((posun) => {
        const soused = seznam[(stav.index + posun + seznam.length) % seznam.length];
        const url = soused && bezpecnaUrl(soused.url);
        if (url && soused !== seznam[stav.index]) new Image().src = url;
    });
}

function zobrazVNahledu() {
    const seznam = viditelne();
    const foto = seznam[stav.index];
    if (!foto) return;

    const url = bezpecnaUrl(foto.url);
    if (url) {
        el.lbImg.src = url;
        el.lbImg.alt = foto.title || "";
        el.lbImg.classList.remove("d-none");
        el.lbPh.classList.add("d-none");
    } else {
        el.lbImg.removeAttribute("src");
        el.lbImg.classList.add("d-none");
        el.lbPh.classList.remove("d-none");
    }

    const autor = foto.author?.name || "Neznámý";
    el.lbTitle.textContent = foto.title || "Fotka";
    el.lbAuthor.textContent = autor;
    el.lbAv.textContent = iniciala(autor);
    el.lbTag.textContent = foto.tag || "–";
    el.lbTime.textContent = formatCas(foto.createdAt);
    el.lbPos.textContent = `${stav.index + 1} / ${seznam.length}`;
    el.lbCount.textContent = `${stav.index + 1} / ${seznam.length}`;

    const vice = seznam.length > 1;
    el.lbPrev.classList.toggle("d-none", !vice);
    el.lbNext.classList.toggle("d-none", !vice);
    el.lbDelete.classList.toggle("d-none", !stav.mozeSpravovat);

    if (vice) predNactiSousedy(seznam);
}

function nastavDetaily(otevrene) {
    el.lbDetails.classList.toggle("is-open", otevrene);
    el.lbInfoToggle.setAttribute("aria-expanded", String(otevrene));
}

function otevriNahled(fotoId) {
    const index = viditelne().findIndex((f) => f.id === fotoId);
    if (index === -1) return;
    stav.index = index;
    nastavDetaily(false);
    zobrazVNahledu();
    ulozFokus("nahled");
    modal(el.modal).show();
}

function posun(smer) {
    const delka = viditelne().length;
    if (delka < 2) return;
    stav.index = (stav.index + smer + delka) % delka;
    zobrazVNahledu();
}

function stahnoutAktualni() {
    const foto = viditelne()[stav.index];
    if (!foto) return;
    const a = document.createElement("a");
    a.href = apiUrl(`/${encodeURIComponent(foto.id)}/download`);
    a.rel = "noopener";
    document.body.append(a);
    a.click();
    a.remove();
}



function naplnSmazani(foto) {
    const url = bezpecnaUrl(foto.url);
    if (url) {
        el.delImg.src = url;
        el.delImg.classList.remove("d-none");
    } else {
        el.delImg.removeAttribute("src");
        el.delImg.classList.add("d-none");
    }
    el.delName.textContent = foto.title || "Fotka";
}

function pozadejSmazani(fotoId, zdroj) {
    if (!stav.mozeSpravovat) return;
    const foto = stav.fotky.find((f) => f.id === fotoId);
    if (!foto) return;

    stav.mazani = { fotoId, zdroj, potvrzeno: false, bezi: false };
    naplnSmazani(foto);

    if (zdroj === "nahled") {
     
        stav.prechod = "smazat";
        modal(el.modal).hide();
    } else {
        ulozFokus("smazani");
        modal(el.delModal).show();
    }
}

function nastavSmazaniBezi(bezi) {
    el.delModal.querySelectorAll("button").forEach((b) => {
        b.disabled = bezi;
    });
    el.delConfirm.textContent = bezi ? "Mažu…" : "Smazat fotku";
    el.delConfirm.setAttribute("aria-busy", String(bezi));
}

async function potvrdSmazani() {
    const m = stav.mazani;
    if (!m || m.bezi) return;

    m.bezi = true;
    nastavSmazaniBezi(true);

    let smazano = false;
    try {
        const response = await fetch(apiUrl(`/${encodeURIComponent(m.fotoId)}`), {
            method: "DELETE",
            credentials: "include",
        });
        const body = await precistOdpoved(response);

        if (!response.ok) {
            toast(zpravaChyby(body, "Fotku se nepodařilo smazat."), "danger");
            return;
        }

        stav.fotky = stav.fotky.filter((f) => f.id !== m.fotoId);
        smazano = true;
    } catch (error) {
        console.error("Chyba při mazání fotky:", error);
        toast("Chyba při komunikaci se serverem.", "danger");
    } finally {
        m.bezi = false;
        nastavSmazaniBezi(false);
    }

    if (smazano) {
        m.potvrzeno = true;
        toast("Fotka byla smazána.", "success");
        vykresliChipy();
        vykresliGrid();
        modal(el.delModal).hide();
    }
}



function najdiPrvky() {
    const id = (x) => document.getElementById(x);
    Object.assign(el, {
        grid: id("galGrid"),
        chips: id("galChips"),
        meta: id("galMeta"),
        drop: id("galDrop"),
        input: id("galDrop")?.querySelector('input[type="file"]'),
        error: id("galError"),

        modal: id("galModal"),
        lbStage: id("lbStage"),
        lbImg: id("lbImg"),
        lbPh: id("lbStage")?.querySelector(".gal-ph"),
        lbPrev: id("lbPrev"),
        lbNext: id("lbNext"),
        lbTitle: id("lbTitle"),
        lbAv: id("lbAv"),
        lbAuthor: id("lbAuthor"),
        lbTag: id("lbTag"),
        lbTime: id("lbTime"),
        lbPos: id("lbPos"),
        lbCount: id("lbCount"),
        lbDownload: id("lbDownload"),
        lbDelete: id("lbDelete"),
        lbInfoToggle: id("lbInfoToggle"),
        lbDetails: id("lbDetails"),

        uploadModal: id("galUploadModal"),
        queue: id("galQueue"),
        uploadStatus: id("galUploadStatus"),
        tag: id("galTag"),
        addMore: id("galAddMore"),
        uploadStart: id("galUploadStart"),
        uploadCancel: id("galUploadCancel"),
        uploadClose: id("galUploadClose"),

        delModal: id("galDeleteModal"),
        delImg: id("galDeleteImg"),
        delName: id("galDeleteName"),
        delConfirm: id("galDeleteConfirm"),
    });

    return Object.entries(el)
        .filter(([, v]) => !v)
        .map(([k]) => k);
}

function pripojUdalosti() {

    el.input.addEventListener("change", () => {
        pridejDoFronty(el.input.files);
        el.input.value = "";
    });
    el.addMore.addEventListener("click", () => el.input.click());

    ["dragenter", "dragover"].forEach((typ) =>
        el.drop.addEventListener(typ, (e) => {
            e.preventDefault();
            el.drop.classList.add("is-dragover");
        })
    );
    ["dragleave", "dragend"].forEach((typ) =>
        el.drop.addEventListener(typ, () => el.drop.classList.remove("is-dragover"))
    );
    el.drop.addEventListener("drop", (e) => {
        e.preventDefault();
        el.drop.classList.remove("is-dragover");
        pridejDoFronty(e.dataTransfer?.files);
    });


    el.uploadStart.addEventListener("click", spustitNahravani);
    el.uploadModal.addEventListener("hide.bs.modal", (e) => {
        if (stav.nahrava) e.preventDefault(); 
    });
    el.uploadModal.addEventListener("hidden.bs.modal", () => {
        uklidFrontu();
        vratFokus("nahrani", el.input);
    });


    el.lbPrev.addEventListener("click", () => posun(-1));
    el.lbNext.addEventListener("click", () => posun(1));
    el.lbDownload.addEventListener("click", stahnoutAktualni);
    el.lbDelete.addEventListener("click", () => {
        const foto = viditelne()[stav.index];
        if (foto) pozadejSmazani(foto.id, "nahled");
    });
    el.lbInfoToggle.addEventListener("click", () => {
        nastavDetaily(el.lbInfoToggle.getAttribute("aria-expanded") !== "true");
    });
    el.modal.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft") posun(-1);
        else if (e.key === "ArrowRight") posun(1);
    });
    el.modal.addEventListener("hidden.bs.modal", () => {
        el.lbImg.removeAttribute("src");
        if (stav.prechod === "smazat") {
            stav.prechod = null;
            modal(el.delModal).show();
            return;
        }
        stav.index = -1;
        vratFokus("nahled", el.chips.querySelector("button"));
    });

  
    let startX = null;
    let startY = null;
    el.lbStage.addEventListener("pointerdown", (e) => {
        if (e.target.closest("button")) return;
        startX = e.clientX;
        startY = e.clientY;
    });
    el.lbStage.addEventListener("pointerup", (e) => {
        if (startX === null) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        startX = null;
        startY = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) posun(dx < 0 ? 1 : -1);
    });
    el.lbStage.addEventListener("pointercancel", () => {
        startX = null;
        startY = null;
    });


    el.delConfirm.addEventListener("click", potvrdSmazani);
    el.delModal.addEventListener("hide.bs.modal", (e) => {
        if (stav.mazani?.bezi) e.preventDefault();
    });
    el.delModal.addEventListener("hidden.bs.modal", () => {
        const m = stav.mazani;
        stav.mazani = null;
        if (!m) return;

        if (m.zdroj === "nahled") {
          
            if (!m.potvrzeno) {
                const index = viditelne().findIndex((f) => f.id === m.fotoId);
                if (index !== -1) {
                    stav.index = index;
                    zobrazVNahledu();
                    modal(el.modal).show();
                    return;
                }
            }
            stav.index = -1;
            vratFokus("nahled", el.chips.querySelector("button"));
        } else {
            vratFokus("smazani", el.chips.querySelector("button"));
        }
    });
}

function aplikujOpravneni() {
    el.drop.classList.toggle("d-none", !stav.mozeSpravovat);
    el.grid.classList.toggle("can-manage", stav.mozeSpravovat);
    el.lbDelete.classList.toggle("d-none", !stav.mozeSpravovat);
}


export async function initGalerie(turnajId, mozeSpravovat) {
    stav.mozeSpravovat = Boolean(mozeSpravovat);

    if (stav.inicializovano) {
        aplikujOpravneni();
        return;
    }

    const chybejici = najdiPrvky();
    if (chybejici.length > 0) {
        console.error("Galerie: v HTML chybí prvky:", chybejici.join(", "));
        return;
    }

    stav.inicializovano = true;
    stav.turnajId = turnajId;

    pripojUdalosti();
    aplikujOpravneni();
    await nactiFotky();
}