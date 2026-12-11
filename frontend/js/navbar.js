async function isSigned() {
    const authNavbar = document.getElementById("authNavbar");

    const prihlasitBtn = document.getElementById("prihlaseni");
    const registrovatBtn = document.getElementById("registrace");

    const jmeno = document.getElementById("uzivatelJmeno");
    const roleEl = document.getElementById("uzivatelRole");
    const uzivatel = document.getElementById("uzivatel");

    const pozadatUcitel = document.getElementById("zadost");
    const zadosti = document.getElementById("zadosti");
    const novinky = document.getElementById("navNovinky");
    const vytvoritTurnaj = document.getElementById("vytvoritTurnaj");
    const notifikace = document.getElementById("notifikace");

    const data = await getAktualnihoUzivatele();

    if (data && data.data && data.data.uzivatel) {
        const user = data.data.uzivatel;

        prihlasitBtn.classList.add("d-none");
        registrovatBtn.classList.add("d-none");
        uzivatel.classList.remove("d-none");

        const celeJmeno = user.prijmeni ? `${user.jmeno} ${user.prijmeni}` : user.jmeno;
        jmeno.textContent = celeJmeno;
        jmeno.classList.remove("d-none");

        const popiskyRoli = { UCITEL: "Učitel", ADMIN: "Admin" };
        const popisekRole = popiskyRoli[user.role];
        roleEl.textContent = popisekRole || "";
        roleEl.classList.toggle("d-none", !popisekRole);

        pozadatUcitel.classList.toggle("d-none", user.role !== "UZIVATEL");
        zadosti.classList.toggle("d-none", user.role !== "ADMIN");
        novinky.classList.toggle("d-none", user.role !== "UCITEL" && user.role !== "ADMIN");
        vytvoritTurnaj.classList.toggle("d-none", user.role !== "UCITEL" && user.role !== "ADMIN");

        notifikace.classList.remove("d-none");
        getNotifikace();

    } else {
        prihlasitBtn.classList.remove("d-none");
        registrovatBtn.classList.remove("d-none");
        uzivatel.classList.add("d-none");
        jmeno.classList.add("d-none");
        roleEl.classList.add("d-none");
        pozadatUcitel.classList.add("d-none");
        zadosti.classList.add("d-none");
        novinky.classList.add("d-none");
        vytvoritTurnaj.classList.add("d-none");
        notifikace.classList.add("d-none");
    }

    authNavbar.classList.remove("d-none");
}

function napojLogout() {
    const logout = document.getElementById("odhlaseni");
    if (!logout) return;

    logout.addEventListener("click", async (event) => {
        event.preventDefault();
        const puvodniText = logout.textContent;
        logout.textContent = "Odhlašuji...";

        try {
            const response = await fetch(`${API_URL}/auth/logout`, {
                method: "POST",
                credentials: "include",
            });

            if (response.ok) {
                window.location.href = "index.html"
            } else {
                logout.textContent = puvodniText;
            }
        } catch (error) {
            logout.textContent = puvodniText;
            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Nepodařilo se odhlásit. Zkontrolujte připojení.", "danger");
            }
        }
    });
}

document.addEventListener("input", (e) => {
    if (e.target.id === "bugNadpis" || e.target.id === "bugPopis") {
        const errElement = document.getElementById(e.target.id + "Error");

        if (e.target.value.trim().length > 0 && e.target.value.trim().length < 3) {
            e.target.classList.add("is-invalid");
            if (errElement) errElement.textContent = "Text musí mít alespoň 3 znaky.";
        } else {
            e.target.classList.remove("is-invalid");
            if (errElement) errElement.textContent = "";
        }

        const msgBox = document.getElementById("bugMsg");
        if (msgBox) msgBox.textContent = "";
    }
});

document.addEventListener("submit", async (e) => {
    if (e.target && e.target.id === "bugForm") {
        e.preventDefault();

        const bugForm = e.target;
        const nadpisInput = document.getElementById("bugNadpis");
        const popisInput = document.getElementById("bugPopis");
        const msgBox = document.getElementById("bugMsg");

        if (document.querySelectorAll('#bugForm .is-invalid').length > 0 || nadpisInput.value.trim() === "" || popisInput.value.trim() === "") {
            msgBox.className = "small text-center text-danger mt-2";
            msgBox.textContent = "Prosím, vyplňte správně všechna pole.";
            return;
        }

        const submitBtn = bugForm.querySelector("button[type='submit']");
        const puvodniText = submitBtn.innerText;
        submitBtn.innerText = "Odesílám...";
        submitBtn.disabled = true;

        try {
            const response = await fetch(`${API_URL}/bugs`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({
                    nadpis: nadpisInput.value,
                    popis: popisInput.value,
                    strankaUrl: window.location.href
                })
            });

            const data = await response.json();

            if (!response.ok) {
                if (data.errors) {
                    const mapaPoli = {
                        "nadpis": { input: nadpisInput, error: document.getElementById("bugNadpisError") },
                        "popis": { input: popisInput, error: document.getElementById("bugPopisError") }
                    };
                    for (const [klic, zprava] of Object.entries(data.errors)) {
                        if (mapaPoli[klic]) {
                            mapaPoli[klic].input.classList.add("is-invalid");
                            mapaPoli[klic].error.textContent = zprava;
                        }
                    }
                    msgBox.textContent = "Opravte vyznačené chyby.";
                } else {
                    msgBox.textContent = data.message || "Nepodařilo se odeslat hlášení.";
                }
                msgBox.className = "small text-center text-danger mt-2";
                submitBtn.innerText = puvodniText;
                submitBtn.disabled = false;
                return;
            }

            msgBox.textContent = "";
            submitBtn.innerText = puvodniText;
            submitBtn.disabled = false;

            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Hlášení bylo úspěšně odesláno.", "success");
            }

            setTimeout(() => {
                bugForm.reset();
                const modalEl = document.getElementById("bugModal");
                if (modalEl) {
                    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
                    modal.hide();
                }
            }, 500);

        } catch (error) {
            msgBox.className = "small text-center text-danger mt-2";
            msgBox.textContent = "";
            submitBtn.innerText = "Odeslat hlášení";
            submitBtn.disabled = false;

            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Nepodařilo se připojit k serveru. Hlášení nebylo odesláno.", "danger");
            }
        }
    }
});

document.addEventListener("click", async (e) => {
    const btnSmazat = e.target.closest("#btnPotvrditSmazaniUctu");
    if (!btnSmazat) return;

    e.preventDefault();
    const puvodniText = btnSmazat.innerText;
    btnSmazat.innerText = "Mazání...";
    btnSmazat.disabled = true;

    try {
        const response = await fetch(`${API_URL}/auth/delete-account`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include'
        });

        const data = await response.json();

        if (response.ok) {
            const modalEl = document.getElementById('smazatUcetModal');
            if (modalEl) {
                const modalInstance = bootstrap.Modal.getOrCreateInstance(modalEl);
                modalInstance.hide();
            }

            window.location.href = "login.html"
        } else {
            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast(data.error || data.message || "Nepodařilo se smazat účet.", "danger");
            }
            btnSmazat.innerText = puvodniText;
            btnSmazat.disabled = false;
        }
    } catch (error) {
        console.error("Chyba při mazání účtu:", error);
        if (typeof ukazGlobalniToast === "function") {
            ukazGlobalniToast("Nepodařilo se připojit k serveru.", "danger");
        }
        btnSmazat.innerText = puvodniText;
        btnSmazat.disabled = false;
    }
});

function inicializujUniversalDeleteModal() {
    const modalEl = document.getElementById("universalDeleteModal");
    if (!modalEl || modalEl.dataset.initialized) return;
    modalEl.dataset.initialized = "true";

    const deleteModalInstance = bootstrap.Modal.getOrCreateInstance(modalEl);
    const confirmBtn = document.getElementById("confirmDeleteBtn");
    const modalBody = document.getElementById("universalDeleteModalBody");

    let currentDeleteUrl = null;
    let currentCallback = null;
    let currentTriggerButton = null;

    modalEl.addEventListener("show.bs.modal", (event) => {
        const button = event.relatedTarget;
        if (!button) return;

        currentTriggerButton = button;
        currentDeleteUrl = button.getAttribute("data-delete-url");
        const customMessage = button.getAttribute("data-delete-message");

        currentCallback = null;
        const actionType = button.getAttribute("data-action-type");
        if (actionType === "bug" && typeof nactiBugy === "function") currentCallback = nactiBugy;
        else if (actionType === "kod" && typeof nactiKody === "function") currentCallback = nactiKody;
        else if (actionType === "zadost" && typeof nactiZadosti === "function") currentCallback = nactiZadosti;
        else if (actionType === "notifikace" && typeof getNotifikace === "function") currentCallback = getNotifikace;

        if (customMessage) {
            modalBody.textContent = customMessage;
        }
    });

    confirmBtn.addEventListener("click", async () => {
        if (!currentDeleteUrl) return;

        const originalText = confirmBtn.innerText;
        confirmBtn.innerText = "Mažu...";
        confirmBtn.disabled = true;

        try {
            const response = await fetch(currentDeleteUrl, {
                method: "DELETE",
                credentials: "include"
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Nepodařilo se položku smazat.");
            }

            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Položka byla úspěšně smazána.", "success");
            }

            deleteModalInstance.hide();

            const articleCard = currentTriggerButton?.closest("[data-news-article]");
            if (articleCard) {
                const clanekId = articleCard.dataset.newsArticle;
                if (typeof nacteneClanky !== "undefined") {
                    nacteneClanky.delete(clanekId);
                }
                const newsGrid = articleCard.parentElement;
                articleCard.remove();

                if (newsGrid && newsGrid.children.length === 0 && typeof zobrazPrazdnyStav === "function") {
                    zobrazPrazdnyStav(newsGrid);
                }
            }

            if (typeof currentCallback === "function") {
                await currentCallback();
            }

        } catch (error) {
            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast(error.message, "danger");
            }
        } finally {
            confirmBtn.innerText = originalText;
            confirmBtn.disabled = false;
        }
    });
}

function inicializujPrepinacMotivu() {
    const pokusSeInicializovat = () => {
        const btn = document.getElementById('themeToggleBtn');
        const iconLight = document.getElementById('themeIconLight');
        const iconDark = document.getElementById('themeIconDark');

        if (!btn || !iconLight || !iconDark) {
            setTimeout(pokusSeInicializovat, 50);
            return;
        }

        if (btn.dataset.initialized) return;
        btn.dataset.initialized = "true";

        const aktualniMotiv = document.documentElement.getAttribute('data-theme') || 'light';

        if (aktualniMotiv === 'dark') {
            iconLight.classList.add('d-none');
            iconDark.classList.remove('d-none');
        }

        btn.addEventListener('click', () => {
            const jeDark = document.documentElement.getAttribute('data-theme') === 'dark';
            const novyMotiv = jeDark ? 'light' : 'dark';

            document.documentElement.setAttribute('data-theme', novyMotiv);
            localStorage.setItem('themePreference', novyMotiv);

            if (novyMotiv === 'dark') {
                iconLight.classList.add('d-none');
                iconDark.classList.remove('d-none');
            } else {
                iconDark.classList.add('d-none');
                iconLight.classList.remove('d-none');
            }
        });
    };

    pokusSeInicializovat();
}

inicializujPrepinacMotivu();

const NAV_SPORTY = {
    FOTBAL: "Fotbal", FUTSAL: "Futsal", BASKETBAL: "Basketbal", VOLEJBAL: "Volejbal",
    NOHEJBAL: "Nohejbal", FLORBAL: "Florbal", HAZENA: "Házená", RINGO: "Ringo",
    TENIS: "Tenis", OSTATNI: "Ostatní",
};

function navNormalizuj(text) {
    return String(text ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
}

function navOznamOtevreni(header, kdo) {
    header.dispatchEvent(new CustomEvent("nav:panel-open", { detail: kdo }));
}

function navSkipLink() {
    const skip = document.getElementById("skipLink");
    if (!skip) return;

    const main = document.querySelector("main");
    if (!main) {
        skip.remove();
        return;
    }
    if (!main.id) main.id = "main-content";
    skip.setAttribute("href", `#${main.id}`);
    main.setAttribute("tabindex", "-1");
    skip.addEventListener("click", () => main.focus());
}

function navOznacAktivniOdkaz(header) {
    let soubor = window.location.pathname.split("/").pop();
    if (!soubor) soubor = "index.html";

    header.querySelectorAll(".nav-main a.nav-link").forEach((odkaz) => {
        const cil = new URL(odkaz.href, window.location.href).pathname.split("/").pop();
        const dalsi = (odkaz.dataset.match || "").split(/\s+/).filter(Boolean);
        if (cil === soubor || dalsi.includes(soubor)) {
            odkaz.setAttribute("aria-current", "page");
        }
    });
}

function navNapojMegaMenu(header) {
    const polozka = header.querySelector(".nav-mega");
    if (!polozka) return;

    const tlacitko = polozka.querySelector(".nav-chevron");
    const hoverDesktop = window.matchMedia("(hover: hover) and (min-width: 992px)");
    const desktop = window.matchMedia("(min-width: 992px)");
    let timer = null;

    const jeOtevrene = () => polozka.classList.contains("is-open");

    function otevri() {
        clearTimeout(timer);
        if (jeOtevrene()) return;
        navOznamOtevreni(header, "mega");
        polozka.classList.add("is-open");
        tlacitko.setAttribute("aria-expanded", "true");
    }

    function zavri(vratitFokus = false) {
        clearTimeout(timer);
        if (!jeOtevrene()) return;
        polozka.classList.remove("is-open");
        tlacitko.setAttribute("aria-expanded", "false");
        if (vratitFokus) tlacitko.focus();
    }

    tlacitko.addEventListener("click", (e) => {
        if (hoverDesktop.matches && e.detail > 0 && jeOtevrene()) return;
        if (jeOtevrene()) zavri();
        else otevri();
    });

    polozka.addEventListener("mouseenter", () => {
        if (!hoverDesktop.matches) return;
        clearTimeout(timer);
        timer = setTimeout(otevri, 80);
    });

    polozka.addEventListener("mouseleave", () => {
        if (!hoverDesktop.matches) return;
        clearTimeout(timer);
        timer = setTimeout(() => zavri(), 250);
    });

    polozka.addEventListener("focusout", (e) => {
        if (e.relatedTarget && !polozka.contains(e.relatedTarget)) zavri();
    });

    document.addEventListener("click", (e) => {
        if (!polozka.contains(e.target)) zavri();
    });

    document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape" || !jeOtevrene()) return;
        zavri(polozka.contains(document.activeElement));
    });

    header.addEventListener("nav:panel-open", (e) => {
        if (e.detail !== "mega") zavri();
    });

    desktop.addEventListener("change", () => zavri());
}

function navNapojVyhledavani(header) {
    const panel = document.getElementById("navSearchPanel");
    const input = document.getElementById("navSearchInput");
    const status = document.getElementById("navSearchStatus");
    const vysledky = document.getElementById("navSearchResults");
    const zavritBtn = document.getElementById("navSearchClose");
    let prepinace = Array.from(header.querySelectorAll("[data-nav-search-toggle]"));
    if (prepinace.length === 0) {
        prepinace = Array.from(header.querySelectorAll('button[aria-controls="navSearchPanel"]'));
    }
    if (!panel || !input || !status || !vysledky || prepinace.length === 0) return;

    const MAX_VYSLEDKU = 6;
    let turnaje = null;
    let nacita = false;
    let debounce = null;

    const jeOtevrene = () => panel.classList.contains("is-open");

    function otevri() {
        navOznamOtevreni(header, "search");
        panel.classList.add("is-open");
        prepinace.forEach((b) => b.setAttribute("aria-expanded", "true"));
        input.focus();
        nactiTurnaje();
    }

    function zavri(vratitFokus = false) {
        if (!jeOtevrene()) return;
        panel.classList.remove("is-open");
        prepinace.forEach((b) => b.setAttribute("aria-expanded", "false"));
        if (vratitFokus) {
            const viditelny = prepinace.find((b) => b.offsetParent !== null);
            if (viditelny) viditelny.focus();
        }
    }

    async function nactiTurnaje() {
        if (turnaje || nacita) return;
        nacita = true;
        status.textContent = "Načítám turnaje…";
        try {
            const response = await fetch(`${API_URL}/turnament`, { credentials: "include" });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const body = await response.json();
            turnaje = Array.isArray(body?.data?.turnaje) ? body.data.turnaje : [];
            status.textContent = "";
            vykresli();
        } catch (error) {
            console.error("Nepodařilo se načíst turnaje pro hledání:", error);
            status.textContent = "Turnaje se nepodařilo načíst. Hledání odešle dotaz na stránku Turnaje.";
        } finally {
            nacita = false;
        }
    }

    function vytvorPolozku(turnaj) {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = `turnaj-detail.html?id=${encodeURIComponent(turnaj.id)}`;

        const nazev = document.createElement("span");
        nazev.className = "nav-search-name";
        nazev.textContent = turnaj.nazev;

        const datum = new Date(turnaj.datum);
        const casti = [NAV_SPORTY[turnaj.sport] || turnaj.sport];
        if (turnaj.lokace) casti.push(turnaj.lokace);
        if (!Number.isNaN(datum.getTime())) casti.push(datum.toLocaleDateString("cs-CZ"));
        const meta = document.createElement("span");
        meta.className = "nav-search-meta";
        meta.textContent = casti.join(" · ");

        a.append(nazev, meta);
        li.append(a);
        return li;
    }

    function vykresli() {
        const dotaz = input.value.trim();
        vysledky.replaceChildren();
        if (!turnaje) return;

        if (dotaz.length < 2) {
            status.textContent = "";
            return;
        }

        const slova = navNormalizuj(dotaz).split(/\s+/).filter(Boolean);
        const shody = turnaje.filter((t) => {
            const seno = navNormalizuj(`${t.nazev} ${NAV_SPORTY[t.sport] || t.sport} ${t.lokace || ""}`);
            return slova.every((slovo) => seno.includes(slovo));
        });

        if (shody.length === 0) {
            status.textContent = "Nic nenalezeno.";
            return;
        }

        status.textContent = `Nalezeno turnajů: ${shody.length}`;
        shody.slice(0, MAX_VYSLEDKU).forEach((t) => vysledky.append(vytvorPolozku(t)));

        if (shody.length > MAX_VYSLEDKU) {
            const li = document.createElement("li");
            li.className = "nav-search-more";
            const a = document.createElement("a");
            a.href = `turnaje.html?q=${encodeURIComponent(dotaz)}`;
            a.textContent = `Zobrazit všech ${shody.length} výsledků`;
            li.append(a);
            vysledky.append(li);
        }
    }

    prepinace.forEach((b) => b.addEventListener("click", () => (jeOtevrene() ? zavri() : otevri())));
    if (zavritBtn) zavritBtn.addEventListener("click", () => zavri(true));

    input.addEventListener("input", () => {
        clearTimeout(debounce);
        debounce = setTimeout(vykresli, 150);
    });

    input.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowDown") return;
        const prvni = vysledky.querySelector("a");
        if (prvni) {
            e.preventDefault();
            prvni.focus();
        }
    });

    vysledky.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        const odkazy = Array.from(vysledky.querySelectorAll("a"));
        const index = odkazy.indexOf(document.activeElement);
        if (index === -1) return;
        e.preventDefault();
        if (e.key === "ArrowDown") odkazy[Math.min(index + 1, odkazy.length - 1)].focus();
        else if (index === 0) input.focus();
        else odkazy[index - 1].focus();
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && jeOtevrene()) zavri(panel.contains(document.activeElement));
    });

    document.addEventListener("click", (e) => {
        if (!jeOtevrene()) return;
        if (panel.contains(e.target) || prepinace.some((b) => b.contains(e.target))) return;
        zavri();
    });

    header.addEventListener("nav:panel-open", (e) => {
        if (e.detail !== "search") zavri();
    });
}

function navKrok(nazev, fn) {
    try {
        fn();
    } catch (error) {
        console.error(`Navigace: krok "${nazev}" selhal`, error);
    }
}

function inicializujNavigaci() {
    const header = document.getElementById("siteHeader");
    if (!header || header.dataset.navInit) return;
    header.dataset.navInit = "true";

    navKrok("skip link", navSkipLink);
    navKrok("aktivní odkaz", () => navOznacAktivniOdkaz(header));
    navKrok("mega-menu", () => navNapojMegaMenu(header));
    navKrok("hledání", () => navNapojVyhledavani(header));
    navKrok("univerzální mazání", inicializujUniversalDeleteModal);

    const collapseEl = document.getElementById("navbarNav");
    if (collapseEl) {
        collapseEl.addEventListener("show.bs.collapse", () => navOznamOtevreni(header, "collapse"));
        header.addEventListener("nav:panel-open", (e) => {
            if (e.detail !== "search" || !collapseEl.classList.contains("show")) return;
            const instance = bootstrap.Collapse.getInstance(collapseEl);
            if (instance) instance.hide();
        });
    }
}