const API_URL = window.location.hostname === "localhost"
    ? "http://localhost:5001"
    : "https://api.evidenceturnaju.eu";

function ukazGlobalniToast(zprava, typ = "danger", trvani = 4000) {
    let toastEl = document.getElementById("globalToast");
    let toastMessage = document.getElementById("toastMessage");

    if (!toastEl || !toastMessage) {
        const container = document.createElement("div");
        container.className = "toast-container position-fixed bottom-0 end-0 p-3 app-toast-container";
        container.innerHTML = `
            <div id="globalToast" class="toast align-items-center text-bg-${typ} border-0 shadow overflow-hidden position-relative" role="alert" aria-live="assertive" aria-atomic="true">
                <div class="d-flex">
                    <div class="toast-body" id="toastMessage"></div>
                    <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Zavřít"></button>
                </div>
                <div class="toast-progress" aria-hidden="true"></div>
            </div>
        `;
        document.body.appendChild(container);
        toastEl = document.getElementById("globalToast");
        toastMessage = document.getElementById("toastMessage");
    }

    toastMessage.textContent = zprava;
    toastEl.className = `toast align-items-center text-bg-${typ} border-0 shadow overflow-hidden position-relative`;
    toastEl.style.setProperty("--toast-duration", `${trvani}ms`);

    let progressEl = toastEl.querySelector(".toast-progress");
    if (!progressEl) {
        progressEl = document.createElement("div");
        progressEl.className = "toast-progress";
        progressEl.setAttribute("aria-hidden", "true");
        toastEl.appendChild(progressEl);
    }

    progressEl.style.animation = "none";
    void progressEl.offsetWidth;
    progressEl.style.animation = "";

    const existing = bootstrap.Toast.getInstance(toastEl);
    if (existing) existing.dispose();

    const toast = new bootstrap.Toast(toastEl, {
        autohide: true,
        delay: trvani,
    });
    toast.show();
}

let authPromise = null;

async function getAktualnihoUzivatele() {
    if (!authPromise) {
        authPromise = fetch(`${API_URL}/auth/me`, { credentials: "include" })
            .then(async (res) => {
                if (!res.ok) return null;
                return await res.json();
            })
           .catch((error) => {
    console.warn("Backend /auth/me není dostupný, pokračuji bez přihlášení:", error);
    return null;
});
    }
    return authPromise;
}
