let formular = document.getElementById("formular");

formular.addEventListener("submit", async (e) => {
    e.preventDefault();

    let zprava = document.getElementById("zprava").value;
    let kod = document.getElementById("kod").value;

    const formMsg = document.getElementById("formMsg");

    formMsg.textContent = "";
    formMsg.className = "text-center small mb-0";

    try {
        const response = await fetch(`${API_URL}/teacher-requests`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "include",
            body: JSON.stringify({
                zprava: zprava,
                kod: kod,
            }),
        });

        const data = await response.json();

        if (!response.ok) {
            formMsg.textContent = data.error;
            formMsg.classList.add("text-danger");
            return;
        }

        formMsg.textContent = "Žádost byla úspěšně odeslána";
        formMsg.classList.add("text-success");

        setTimeout(() => {
            window.location.href = "../html/index.html";
        }, 1500);

    } catch (error) {
        formMsg.textContent = "Nepodařilo se připojit k serveru.";
        formMsg.classList.add("text-danger");
    }
});