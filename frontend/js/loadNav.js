async function nactiNavigaci() {
    try {
        const navUrl = new URL("../html/nav.html", window.location.href).href;
        const response = await fetch(navUrl, { cache: "no-store" });

        if (!response.ok) throw new Error("Chyba při načítání navigace");

        const html = await response.text();
        const navPlaceholder = document.getElementById("navPlaceholder");

        if (navPlaceholder) {
            navPlaceholder.outerHTML = html;
        }

        const chybejici = ["siteHeader", "navSearchPanel", "bugModal", "smazatUcetModal", "universalDeleteModal", "globalToast"]
            .filter((id) => !document.getElementById(id));
        if (chybejici.length > 0) {
            console.error(`Navigace: v ${navUrl} chybí prvky: ${chybejici.join(", ")}. Zkontroluj, že upravuješ správný soubor nav.html na serveru.`);
        }

        if (typeof isSigned === "function") isSigned();
        if (typeof napojLogout === "function") napojLogout();
        if (typeof inicializujNavigaci === "function") inicializujNavigaci();

    } catch (error) {
        console.error("Nepodařilo se načíst navigaci:", error);

        const navPlaceholder = document.getElementById("navPlaceholder");
        if (navPlaceholder) {
            navPlaceholder.innerHTML = `
                <div class="bg-danger text-white text-center p-2 w-100">
                    Nepodařilo se načíst menu. <a href="#" onclick="window.location.reload()" class="text-white text-decoration-underline">Obnovit stránku</a>
                </div>`;
        }
    }
}

async function nactiFooter() {
    try {
        const response = await fetch("../html/footer.html", { cache: "no-store" });

        if (!response.ok) throw new Error("Chyba při načítání footeru");

        const html = await response.text();
        const footerPlaceholder = document.getElementById("footerPlaceholder");

        if (footerPlaceholder) {
            footerPlaceholder.outerHTML = html;
        }

        const yearEl = document.getElementById("footerYear");
        if (yearEl) {
            yearEl.textContent = new Date().getFullYear();
        }

    } catch (error) {
        console.error("Nepodařilo se načíst footer:", error);

        const footerPlaceholder = document.getElementById("footerPlaceholder");
        if (footerPlaceholder) {
            footerPlaceholder.innerHTML = `
                <div class="bg-danger text-white text-center p-2 w-100">
                    Nepodařilo se načíst menu. <a href="#" onclick="window.location.reload()" class="text-white text-decoration-underline">Obnovit stránku</a>
                </div>`;
        }
    }
}

document.addEventListener("DOMContentLoaded", () => {
    const yearEl = document.getElementById("footerYear");
    if (yearEl) {
        yearEl.textContent = new Date().getFullYear();
    }
});

nactiFooter();
nactiNavigaci();