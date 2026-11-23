const API_URL = window.location.hostname === "localhost"
    ? "http://localhost:5001"
    : "https://api.evidenceturnaju.eu";

function ukazGlobalniToast(zprava, typ = "danger") {
    let toastEl = document.getElementById("globalToast");
    let toastMessage = document.getElementById("toastMessage");

    if (!toastEl || !toastMessage) {
        const container = document.createElement("div");
        container.className = "toast-container position-fixed bottom-0 end-0 p-3 app-toast-container";
        container.innerHTML = `
            <div id="globalToast" class="toast align-items-center text-bg-${typ} border-0 shadow" role="alert" aria-live="assertive" aria-atomic="true">
                <div class="d-flex">
                    <div class="toast-body" id="toastMessage"></div>
                    <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Zavřít"></button>
                </div>
            </div>
        `;
        document.body.appendChild(container);
        toastEl = document.getElementById("globalToast");
        toastMessage = document.getElementById("toastMessage");
    }

    toastMessage.textContent = zprava;
    toastEl.className = `toast align-items-center text-bg-${typ} border-0 shadow`;
    const toast = bootstrap.Toast.getOrCreateInstance(toastEl);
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
                if (!window.location.href.includes("503.html")) {
                    window.location.href = "../html/503.html";
                }
                return null;
            });
    }
    return authPromise;
}