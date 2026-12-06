let nacteneClanky = new Map();

function formatujDatumClanku(isoDate) {
    if (!isoDate) return "";
    const datum = new Date(`${isoDate}T12:00:00`);
    if (Number.isNaN(datum.getTime())) return isoDate;
    return `Publikováno: ${new Intl.DateTimeFormat("cs-CZ", { dateStyle: "long" }).format(datum)}`;
}

function vytvorTlacitkoAkce(akce, ariaLabel, ikonaPath, text, extraTrida = "") {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `news-admin-action ${extraTrida}`.trim();
    btn.dataset.newsAction = akce;
    btn.setAttribute("aria-label", ariaLabel);

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.8");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = ikonaPath;

    const span = document.createElement("span");
    span.textContent = text;

    btn.append(svg, span);
    return btn;
}

function vytvorKartuClanku(clanek, jeAdmin) {
    const article = document.createElement("article");
    article.className = "news-card";
    article.dataset.newsArticle = clanek.id;

    if (jeAdmin) {
        const actions = document.createElement("div");
        actions.className = "news-admin-actions";

        const editBtn = vytvorTlacitkoAkce(
            "edit",
            `Upravit článek ${clanek.title}`,
            '<path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"></path>',
            "Upravit"
        );
        const deleteBtn = vytvorTlacitkoAkce(
            "delete",
            `Smazat článek ${clanek.title}`,
            '<path d="M3 6h18"></path><path d="M8 6V4h8v2"></path><path d="m19 6-1 14H6L5 6"></path><path d="M10 11v5M14 11v5"></path>',
            "Smazat",
            "news-admin-action-delete"
        );

        actions.append(editBtn, deleteBtn);
        article.appendChild(actions);
    }

    if (clanek.imageUrl) {
        const figure = document.createElement("figure");
        figure.className = "news-figure";

        const img = document.createElement("img");
        img.src = clanek.imageUrl;
        img.alt = clanek.imageAlt || clanek.title;
        img.loading = "lazy";

        const panX = clanek.imagePan?.x ?? 0;
        const panY = clanek.imagePan?.y ?? 0;
        if (panX !== 0 || panY !== 0) {
            img.style.objectPosition = `${50 - panX}% ${50 - panY}%`;
        }

        figure.appendChild(img);
        article.appendChild(figure);
    }

    const byline = document.createElement("div");
    byline.className = "news-byline";

    const category = document.createElement("span");
    category.className = "news-category";
    category.textContent = clanek.category;

    const time = document.createElement("time");
    time.className = "news-meta";
    time.dateTime = clanek.date;
    time.textContent = formatujDatumClanku(clanek.date);

    byline.append(category, time);
    article.appendChild(byline);

    const title = document.createElement("h3");
    title.className = "news-title";
    title.textContent = clanek.title;
    article.appendChild(title);

    if (clanek.intro) {
        const subtitle = document.createElement("p");
        subtitle.className = "news-subtitle";
        subtitle.textContent = clanek.intro;
        article.appendChild(subtitle);
    }

    const text = document.createElement("p");
    text.className = "news-text";
    text.textContent = clanek.body;
    article.appendChild(text);

    return article;
}

function zobrazPrazdnyStav(newsGrid) {
    const p = document.createElement("p");
    p.className = "text-muted mb-0";
    p.id = "newsEmptyState";
    p.textContent = "Zatím nebyly zveřejněny žádné novinky.";
    newsGrid.replaceChildren(p);
}

async function inicializujSpravuNovinek() {
    const newsGrid = document.querySelector(".news-grid");
    if (!newsGrid) return;

    const data = await getAktualnihoUzivatele();
    const role = data?.data?.uzivatel?.role;
    const jeAdmin = role === "ADMIN";

    try {
        const response = await fetch(`${API_URL}/novinky`, { credentials: "include" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const body = await response.json();
        const novinky = Array.isArray(body?.data?.novinky) ? body.data.novinky : [];

        if (novinky.length > 0) {
            nacteneClanky = new Map(novinky.map((n) => [n.id, n]));
            newsGrid.replaceChildren(...novinky.map((n) => vytvorKartuClanku(n, jeAdmin)));
        } else {
            zobrazPrazdnyStav(newsGrid);
        }
    } catch (error) {
        console.error("Nepodařilo se načíst novinky ze serveru:", error);
        zobrazPrazdnyStav(newsGrid);
    }

    if (!jeAdmin) return;

    newsGrid.addEventListener("click", async (event) => {
        const button = event.target.closest("[data-news-action]");
        if (!button) return;

        const article = button.closest("[data-news-article]");
        if (!article) return;

        const clanekId = article.dataset.newsArticle;
        const clanekData = nacteneClanky.get(clanekId);

        if (button.dataset.newsAction === "edit") {
            if (!clanekData) return;
            try {
                sessionStorage.setItem("newsArticleToEdit", JSON.stringify(clanekData));
                window.location.href = `../html/novinky.html?edit=${encodeURIComponent(clanekId)}`;
            } catch (error) {
                console.error("Nepodařilo se připravit článek k úpravě:", error);
                ukazGlobalniToast("Článek se nepodařilo otevřít k úpravě.", "danger");
            }
            return;
        }

        if (button.dataset.newsAction === "delete") {
            const title = article.querySelector(".news-title").textContent.trim();
            if (!window.confirm(`Opravdu chcete trvale smazat článek „${title}“?`)) return;

            try {
                const res = await fetch(`${API_URL}/novinky/${encodeURIComponent(clanekId)}`, {
                    method: "DELETE",
                    credentials: "include",
                });
                const resBody = await res.json();
                if (!res.ok) {
                    throw new Error(resBody.error || resBody.message || "Článek se nepodařilo smazat.");
                }

                nacteneClanky.delete(clanekId);
                article.remove();
                if (nacteneClanky.size === 0) {
                    zobrazPrazdnyStav(newsGrid);
                }
                ukazGlobalniToast("Článek byl trvale smazán.", "success");
            } catch (error) {
                ukazGlobalniToast(error.message || "Nepodařilo se smazat článek.", "danger");
            }
        }
    });
}

document.addEventListener("DOMContentLoaded", inicializujSpravuNovinek);