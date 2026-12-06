vyzadujRoli("UCITEL", "ADMIN");

const newsForm = document.getElementById("newsForm");
const submitNewsBtn = document.getElementById("submitNewsBtn");
const titleInput = document.getElementById("articleTitle");
const introInput = document.getElementById("articleIntro");
const bodyInput = document.getElementById("articleBody");
const categoryInput = document.getElementById("articleCategory");
const dateInput = document.getElementById("articleDate");
const imageInput = document.getElementById("articleImage");
const altInput = document.getElementById("imageAlt");
const previewImage = document.getElementById("previewImage");
const previewImageWrap = document.getElementById("previewImageWrap");
const imagePlaceholder = document.getElementById("imagePlaceholder");
const imagePositionHelp = document.getElementById("imagePositionHelp");
const resetImagePositionButton = document.getElementById("resetImagePosition");
const fileError = document.getElementById("fileError");
const selectedFile = document.getElementById("selectedFile");
const formMessage = document.getElementById("formMessage");

const editId = new URLSearchParams(window.location.search).get("edit");
let imageObjectUrl = null;
let existingImageUrl = null;
let removeExistingImage = false;
const imageZoom = 1.3;
const maxImagePan = (imageZoom - 1) * 50;
let imagePanX = 0;
let imagePanY = 0;
let imageDrag = null;

if (!editId) {
    dateInput.value = new Date().toISOString().slice(0, 10);
}

function updatePreview() {
    document.getElementById("previewArticleTitle").textContent = titleInput.value.trim() || "Nadpis vašeho článku";
    document.getElementById("previewIntro").textContent = introInput.value.trim() || "Krátký úvod článku se zobrazí právě zde. Při psaní se náhled automaticky aktualizuje.";
    document.getElementById("previewBody").textContent = bodyInput.value.trim() || "Celý text článku se zobrazí po vyplnění textového pole.";
    document.getElementById("previewCategory").textContent = categoryInput.value;
    document.getElementById("previewDate").textContent = dateInput.value
        ? new Intl.DateTimeFormat("cs-CZ", { dateStyle: "long" }).format(new Date(`${dateInput.value}T12:00:00`))
        : "";
    document.getElementById("titleCount").textContent = titleInput.value.length;
    document.getElementById("introCount").textContent = introInput.value.length;
    if (!previewImage.hidden) previewImage.alt = altInput.value.trim();
    previewImage.style.setProperty("--news-image-pan-x", `${imagePanX}%`);
    previewImage.style.setProperty("--news-image-pan-y", `${imagePanY}%`);
    previewImage.style.setProperty("--news-image-zoom", String(imageZoom));
}

function limitImagePan(value) {
    if (!Number.isFinite(value)) return 0;
    return Math.max(-maxImagePan, Math.min(maxImagePan, value));
}

function enableImagePositioning(enabled) {
    previewImageWrap.tabIndex = enabled ? 0 : -1;
    imagePositionHelp.hidden = !enabled;
    resetImagePositionButton.hidden = !enabled;
    previewImageWrap.classList.toggle("is-adjustable", enabled);
}

function setImagePan(x, y) {
    imagePanX = limitImagePan(x);
    imagePanY = limitImagePan(y);
    previewImage.style.setProperty("--news-image-pan-x", `${imagePanX}%`);
    previewImage.style.setProperty("--news-image-pan-y", `${imagePanY}%`);
}

function clearSelectedImage() {
    if (existingImageUrl) {
        removeExistingImage = true;
    }
    imageInput.value = "";
    existingImageUrl = null;
    imagePanX = 0;
    imagePanY = 0;
    enableImagePositioning(false);
    previewImage.removeAttribute("src");
    previewImage.hidden = true;
    imagePlaceholder.hidden = false;
    altInput.value = "";
    altInput.disabled = true;
    selectedFile.hidden = true;
    if (imageObjectUrl) {
        URL.revokeObjectURL(imageObjectUrl);
        imageObjectUrl = null;
    }
    updatePreview();
}

[titleInput, introInput, bodyInput, categoryInput, dateInput, altInput].forEach(input => {
    input.addEventListener("input", updatePreview);
    input.addEventListener("change", updatePreview);
});

imageInput.addEventListener("change", () => {
    const file = imageInput.files[0];
    fileError.hidden = true;
    fileError.textContent = "";
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type) || file.size > 8 * 1024 * 1024) {
        fileError.textContent = file.size > 8 * 1024 * 1024
            ? "Obrázek je příliš velký. Maximální velikost je 8 MB."
            : "Vyberte obrázek ve formátu JPG, PNG nebo WebP.";
        fileError.hidden = false;
        clearSelectedImage();
        return;
    }

    if (imageObjectUrl) URL.revokeObjectURL(imageObjectUrl);
    existingImageUrl = null;
    removeExistingImage = false;
    imageObjectUrl = URL.createObjectURL(file);
    previewImage.src = imageObjectUrl;
    previewImage.hidden = false;
    imagePlaceholder.hidden = true;
    setImagePan(0, 0);
    enableImagePositioning(true);
    altInput.disabled = false;
    document.getElementById("selectedFileName").textContent = `${file.name} · ${(file.size / 1024 / 1024).toFixed(2)} MB`;
    selectedFile.hidden = false;
    updatePreview();
});

previewImageWrap.addEventListener("pointerdown", event => {
    if (previewImage.hidden || event.button !== 0) return;
    event.preventDefault();
    imageDrag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        panX: imagePanX,
        panY: imagePanY
    };
    previewImageWrap.classList.add("is-dragging");
    previewImageWrap.setPointerCapture(event.pointerId);
});

previewImageWrap.addEventListener("pointermove", event => {
    if (!imageDrag || event.pointerId !== imageDrag.pointerId) return;
    const bounds = previewImageWrap.getBoundingClientRect();
    setImagePan(
        imageDrag.panX + ((event.clientX - imageDrag.startX) / bounds.width) * 100,
        imageDrag.panY + ((event.clientY - imageDrag.startY) / bounds.height) * 100
    );
});

function finishImageDrag(event) {
    if (!imageDrag || event.pointerId !== imageDrag.pointerId) return;
    imageDrag = null;
    previewImageWrap.classList.remove("is-dragging");
}

previewImageWrap.addEventListener("pointerup", finishImageDrag);
previewImageWrap.addEventListener("pointercancel", finishImageDrag);
previewImageWrap.addEventListener("lostpointercapture", finishImageDrag);

previewImageWrap.addEventListener("keydown", event => {
    const step = event.shiftKey ? 10 : 3;
    if (previewImage.hidden) return;
    if (event.key === "ArrowLeft") setImagePan(imagePanX - step, imagePanY);
    else if (event.key === "ArrowRight") setImagePan(imagePanX + step, imagePanY);
    else if (event.key === "ArrowUp") setImagePan(imagePanX, imagePanY - step);
    else if (event.key === "ArrowDown") setImagePan(imagePanX, imagePanY + step);
    else return;
    event.preventDefault();
});

resetImagePositionButton.addEventListener("click", () => {
    setImagePan(0, 0);
    previewImageWrap.focus();
});

document.getElementById("removeImage").addEventListener("click", () => {
    fileError.hidden = true;
    clearSelectedImage();
});

async function parsujOdpoved(response) {
    const text = await response.text();
    try {
        return JSON.parse(text);
    } catch {
        throw new Error(`Server vrátil neplatnou odpověď (HTTP ${response.status}). Zkontrolujte, zda je na backendu zaregistrovaná cesta /novinky.`);
    }
}

async function nactiClanekKUprave() {
    if (!editId) return;

    document.getElementById("articleFormTitle").textContent = "Upravit článek";
    submitNewsBtn.textContent = "Uložit změny";
    document.title = "Upravit článek | EvidenceTurnajů.eu";

    try {
        let article = null;
        const storedArticle = sessionStorage.getItem("newsArticleToEdit");
        if (storedArticle) {
            const parsed = JSON.parse(storedArticle);
            if (parsed && parsed.id === editId) article = parsed;
        }

        if (!article) {
            const res = await fetch(`${API_URL}/novinky/${encodeURIComponent(editId)}`, {
                credentials: "include"
            });
            const body = await parsujOdpoved(res);
            if (!res.ok) throw new Error(body.error || body.message || "Článek se nepodařilo načíst.");
            article = body?.data?.novinka || null;
        }

        if (!article) throw new Error("Článek nebyl nalezen.");

        titleInput.value = article.title || "";
        categoryInput.value = article.category || "Turnaje";
        introInput.value = article.intro || "";
        bodyInput.value = article.body || "";
        dateInput.value = article.date || "";

        if (article.imageUrl) {
            existingImageUrl = article.imageUrl;
            imagePanX = article.imagePan?.x ?? 0;
            imagePanY = article.imagePan?.y ?? 0;
            previewImage.src = existingImageUrl;
            previewImage.alt = article.imageAlt || "";
            previewImage.hidden = false;
            imagePlaceholder.hidden = true;
            setImagePan(imagePanX, imagePanY);
            enableImagePositioning(true);
            altInput.value = article.imageAlt || "";
            altInput.disabled = false;
            document.getElementById("selectedFileName").textContent = "Současný obrázek · nahrajte nový pro změnu";
            selectedFile.hidden = false;
        }

        updatePreview();
    } catch (error) {
        console.error("Nepodařilo se načíst článek k úpravě:", error);
        formMessage.textContent = error.message || "Článek se nepodařilo načíst k úpravě.";
        formMessage.classList.add("is-visible");
    }
}

newsForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (!newsForm.reportValidity()) return;

    formMessage.classList.remove("is-visible");
    formMessage.textContent = "";

    const puvodniText = submitNewsBtn.textContent;
    submitNewsBtn.textContent = editId ? "Ukládám..." : "Zveřejňuji...";
    submitNewsBtn.disabled = true;

    try {
        const formData = new FormData();
        formData.append("title", titleInput.value.trim());
        formData.append("category", categoryInput.value);
        formData.append("intro", introInput.value.trim());
        formData.append("body", bodyInput.value.trim());
        formData.append("date", dateInput.value);
        formData.append("imageAlt", altInput.value.trim());
        formData.append("imagePanX", String(imagePanX));
        formData.append("imagePanY", String(imagePanY));
        if (removeExistingImage) {
            formData.append("removeImage", "true");
        }
        if (imageInput.files[0]) {
            formData.append("image", imageInput.files[0]);
        }

        const url = editId
            ? `${API_URL}/novinky/${encodeURIComponent(editId)}`
            : `${API_URL}/novinky`;
        const method = editId ? "PUT" : "POST";

        const response = await fetch(url, {
            method,
            credentials: "include",
            body: formData
        });

        const resData = await parsujOdpoved(response);

        if (!response.ok) {
            throw new Error(resData.error || resData.message || "Nepodařilo se uložit článek.");
        }

        sessionStorage.removeItem("newsArticleToEdit");
        if (typeof ukazGlobalniToast === "function") {
            ukazGlobalniToast(
                editId ? "Článek byl úspěšně upraven." : "Článek byl úspěšně zveřejněn.",
                "success"
            );
        }

        setTimeout(() => {
            window.location.href = "../html/index.html#novinky";
        }, 600);
    } catch (error) {
        formMessage.textContent = error.message || "Nepodařilo se uložit článek.";
        formMessage.classList.add("is-visible");
        submitNewsBtn.textContent = puvodniText;
        submitNewsBtn.disabled = false;
    }
});

nactiClanekKUprave();
updatePreview();