const API_URL = window.location.hostname === "localhost"
    ? "http://localhost:5001"
    : "https://api.evidenceturnaju.eu";

function ukazGlobalniToast(zprava, typ = "danger") {
    const toastMessage = document.getElementById("toastMessage");
    const toastEl = document.getElementById("globalToast");
    
    if (toastMessage && toastEl) {
        toastMessage.textContent = zprava;
        
        toastEl.className = `toast align-items-center text-bg-${typ} border-0`;
        const toast = new bootstrap.Toast(toastEl);
        toast.show();
    }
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
