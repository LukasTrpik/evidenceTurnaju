const formular = document.getElementById("formular");

if (formular) {
    formular.addEventListener("submit", async (e) => {
        e.preventDefault();
        const zprava = document.getElementById("zprava").value;
        const formMsg = document.getElementById("formMsg");
        
        const submitBtn = formular.querySelector("button[type='submit']");
        const puvodniText = submitBtn.innerText;
        submitBtn.innerText = "Odesílám...";
        submitBtn.disabled = true;

        formMsg.textContent = "";
        formMsg.className = "text-center small mb-0";

        try {
            const response = await fetch(`${API_URL}/teacher-requests`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ zprava: zprava }),
            });

            const data = await response.json();

            if (!response.ok) {
                formMsg.textContent = data.error || "Odeslání selhalo.";
                formMsg.classList.add("text-danger");
                submitBtn.innerText = puvodniText;
                submitBtn.disabled = false;
                return;
            }

            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Žádost byla úspěšně odeslána", "success");
            }

            setTimeout(() => {
                window.location.href = "../html/index.html";
            }, 1500);

        } catch (error) {
            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Nepodařilo se připojit k serveru.", "danger");
            }
            submitBtn.innerText = puvodniText;
            submitBtn.disabled = false;
        }
    });
}