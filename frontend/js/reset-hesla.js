let formular = document.getElementById("formular");
let emailInput = document.getElementById("email");
let emailError = document.getElementById("emailError");
const formMsg = document.getElementById("formMsg");


function zobrazChybu(input, errorElement, zprava) {
    input.classList.add("is-invalid");
    if (errorElement) errorElement.textContent = zprava;
}

function odstranChybu(input, errorElement) {
    input.classList.remove("is-invalid");
    if (errorElement) errorElement.textContent = "";
}


const pole = [
    { input: emailInput, error: emailError },
];

pole.forEach(polozka => {
    polozka.input.addEventListener("blur", () => {

        if (polozka.input.value.trim() === "") {
            zobrazChybu(polozka.input, polozka.error, "Toto pole je povinné.");
        } else {
          
            if (polozka.input.id === "email") {
                const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!re.test(polozka.input.value)) {
                    zobrazChybu(polozka.input, polozka.error, "Zadejte platný formát e-mailu.");
                } else {
                    odstranChybu(polozka.input, polozka.error);
                }
            } else {
                odstranChybu(polozka.input, polozka.error);
            }
        }
    });

  
    polozka.input.addEventListener("input", () => {
        odstranChybu(polozka.input, polozka.error);
        formMsg.textContent = ""; 
    });
});


formular.addEventListener("submit", async(e) => {
    e.preventDefault();

    formMsg.textContent = "";
    formMsg.className = "text-center small mb-0";

    let jeChyba = false;

   
    pole.forEach(polozka => {
        if (polozka.input.value.trim() === "") {
            zobrazChybu(polozka.input, polozka.error, "Toto pole je povinné.");
            jeChyba = true;
        }
    });

 
    if (emailInput.value.trim() !== "") {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!re.test(emailInput.value)) {
            zobrazChybu(emailInput, emailError, "Zadejte platný formát e-mailu.");
            jeChyba = true;
        }
    }

    
    if (jeChyba) return;

    let email = emailInput.value;

const submitBtn = e.target.querySelector("button[type='submit']");
const puvodniText = submitBtn.innerText;
submitBtn.innerText = "Zpracovávám...";
submitBtn.disabled = true;
 try {
        const response = await fetch(`${API_URL}/auth/forgot-password`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ email }),
        });

        const data = await response.json();

        if (!response.ok) {
         
            if (data.errors) {
                const mapaPoli = {
                    "email": { input: emailInput, error: emailError },
                };
                
                for (const [klic, zprava] of Object.entries(data.errors)) {
                    if (mapaPoli[klic]) {
                        zobrazChybu(mapaPoli[klic].input, mapaPoli[klic].error, zprava);
                    }
                }
            } else {
                formMsg.textContent = data.message || data.error || "Obnova hesla se nezdařila.";
                formMsg.classList.add("text-danger");
            }

            submitBtn.innerText = puvodniText; 
            submitBtn.disabled = false;
            return;
        }

       
        formMsg.textContent = data.message || "Odkaz pro obnovu hesla byl odeslán na váš e-mail.";
        formMsg.classList.remove("text-danger");
        formMsg.classList.add("text-success", "fw-bold");

     
        emailInput.value = "";
        submitBtn.innerText = "Odesláno";
        submitBtn.disabled = true;

    } catch (error) {
        console.error("Chyba při komunikaci:", error);
        submitBtn.innerText = puvodniText; 
        submitBtn.disabled = false;
        
        if (typeof ukazGlobalniChybu === "function") {
            ukazGlobalniChybu("Nepodařilo se připojit k serveru. Zkontrolujte připojení k internetu.");
        } else {
            formMsg.textContent = "Nepodařilo se připojit k serveru.";
            formMsg.classList.add("text-danger");
        }
    }
});