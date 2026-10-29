async function overitEmail() {
    const stavZpravy = document.getElementById("stavZpravy");
    const stavIkona = document.getElementById("stavIkona");
    const loginOdkaz = document.getElementById("loginOdkaz");
    const registerOdkaz = document.getElementById("registerOdkaz");

    const urlParametry = new URLSearchParams(window.location.search);
    const token = urlParametry.get("token");

    if (!token) {
        stavIkona.innerHTML = `<img src="../css/img/warning.svg" alt="Chyba" class="status-icon-img">`;
        stavZpravy.textContent = "Chybí ověřovací token v odkazu.";
        if (registerOdkaz) registerOdkaz.classList.remove("d-none");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/auth/validate/${token}`);
        const data = await response.json();

        if (!response.ok) {
            stavIkona.innerHTML = `<img src="../css/img/cross.svg" alt="Chyba" class="status-icon-img">`;
            stavZpravy.textContent = data.error || "Ověření se nezdařilo.";
            if (registerOdkaz) registerOdkaz.classList.remove("d-none");
            return;
        }

        stavIkona.innerHTML = `<img src="../css/img/check.svg" alt="Úspěch" class="status-icon-img">`;
        stavZpravy.textContent = "E-mail byl úspěšně ověřen! Za chvíli budeš přesměrován na přihlášení.";
        if (loginOdkaz) loginOdkaz.classList.remove("d-none");

        setTimeout(() => {
            window.location.href = "../html/login.html";
        }, 3000);

    } catch (error) {
        stavIkona.innerHTML = `<img src="../css/img/cross.svg" alt="Chyba" class="status-icon-img">`;
        stavZpravy.textContent = "Nepodařilo se připojit k serveru.";
        if (registerOdkaz) registerOdkaz.classList.remove("d-none");
    }
}

overitEmail();