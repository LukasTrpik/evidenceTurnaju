async function overitEmail() {
    const stavZpravy = document.getElementById("stavZpravy");
    const stavIkona = document.getElementById("stavIkona");
    const loginOdkaz = document.getElementById("loginOdkaz");
    const registerOdkaz = document.getElementById("registerOdkaz");

    const urlParametry = new URLSearchParams(window.location.search);
    const token = urlParametry.get("token");

    if (!token) {
        stavIkona.innerHTML = `<img src="img/warning.png" alt="Chyba" style="width: 60px;">`;
        stavZpravy.textContent = "Chybí ověřovací token v odkazu.";
        registerOdkaz.classList.remove("d-none");
        return;
    }

    try {
        const response = await fetch(`http://localhost:5001/auth/validate/${token}`);
        const data = await response.json();

        if (!response.ok) {
            stavIkona.innerHTML = `<img src="../css/img/cross.png" alt="Chyba" style="width: 60px;">`;
            stavZpravy.textContent = data.error || "Ověření se nezdařilo.";
            registerOdkaz.classList.remove("d-none");
            return;
        }

        stavIkona.innerHTML = `<img src="../css/img/check.png" alt="Úspěch" style="width: 60px;">`;
        stavZpravy.textContent = "Email byl úspěšně ověřen! Za chvíli budeš přesměrován na přihlášení.";

        setTimeout(() => {
            window.location.href = "../html/login.html";
        }, 3000);

    } catch (error) {
        stavIkona.innerHTML = `<img src="../css/img/cross.png" alt="Chyba" style="width: 60px;">`;
        stavZpravy.textContent = "Nepodařilo se připojit k serveru.";
        registerOdkaz.classList.remove("d-none");
    }
}

overitEmail();