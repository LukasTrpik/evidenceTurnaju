let formular = document.getElementById("formular");
formular.addEventListener("submit", async(e) =>{
e.preventDefault();

let email = document.getElementById("email").value;
let heslo = document.getElementById("password").value;
let zapamatovat = document.getElementById("pamatujHeslo").checked;
  const formMsg = document.getElementById("formMsg");
    formMsg.textContent = "";
    formMsg.className = "text-center small mb-0";

 try {
        const response = await fetch("http://localhost:5001/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "include",
            body: JSON.stringify({
                email: email,
                heslo: heslo,
                zapamatovat: zapamatovat,
            }),
        });

        const data = await response.json();

        if (!response.ok) {
            formMsg.textContent = data.error;
            formMsg.classList.add("text-danger");
            return;
        }

        window.location.href = "../html/index.html";

    } catch (error) {
        formMsg.textContent = "Nepodařilo se připojit k serveru.";
        formMsg.classList.add("text-danger");
    }
});