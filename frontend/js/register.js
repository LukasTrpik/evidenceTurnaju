let formular = document.getElementById("formular");

formular.addEventListener("submit", async (e) => {
    e.preventDefault();

    let jmeno = document.getElementById("name").value;
    let email = document.getElementById("email").value;
    let heslo = document.getElementById("password").value;

    const formMsg = document.getElementById("formMsg");
    formMsg.textContent = "";
    formMsg.className = "text-center small mb-0";

    try {
        const response = await fetch("http://localhost:5001/auth/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "include",
            body: JSON.stringify({
                jmeno: jmeno,
                email: email,
                heslo: heslo
            })
        });

        const data = await response.json();

        if (!response.ok) {
            formMsg.textContent = data.error;
            formMsg.classList.add("text-danger");
            return;
        }

       else{
        window.location.href = "cekani.html";
       }
    } catch (error) {
        formMsg.textContent = "Nepodařilo se připojit k serveru.";
        formMsg.classList.add("text-danger");
    }
});