let formular = document.getElementById("formular");
let emailInput = document.getElementById("email");
let passwordInput = document.getElementById("password");
let emailError = document.getElementById("emailError");
let passwordError = document.getElementById("passwordError");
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
    { input: passwordInput, error: passwordError }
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
    let heslo = passwordInput.value;
    let pamatujCheckbox = document.getElementById("pamatujHeslo");
    let zapamatovat = pamatujCheckbox ? pamatujCheckbox.checked : false;


const submitBtn = e.target.querySelector("button[type='submit']");
const puvodniText = submitBtn.innerText;
submitBtn.innerText = "Zpracovávám...";
submitBtn.disabled = true;
  try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ email, heslo, zapamatovat }),
        });

        const data = await response.json();

        if (!response.ok) {
          
            if (data.errors) {
                const mapaPoli = {
                    "email": { input: emailInput, error: emailError },
                    "heslo": { input: passwordInput, error: passwordError }
                };
                
                for (const [klic, zprava] of Object.entries(data.errors)) {
                    if (mapaPoli[klic]) {
                        zobrazChybu(mapaPoli[klic].input, mapaPoli[klic].error, zprava);
                    }
                }
            }
            
       
            formMsg.textContent = data.message || data.error || "Přihlášení se nezdařilo.";
            formMsg.classList.add("text-danger");
            submitBtn.innerText = puvodniText; 
            submitBtn.disabled = false;
            return;
        }

        window.location.href = "../html/index.html";

    } catch (error) {
        submitBtn.innerText = puvodniText; submitBtn.disabled = false;
        ukazGlobalniChybu("Nepodařilo se připojit k serveru. Zkontrolujte připojení k internetu.");
    }
});