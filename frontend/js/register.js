const formular = document.getElementById("formular");

const jmeno = document.getElementById("name");
const email = document.getElementById("email");
const password = document.getElementById("password");
const passwordAgain = document.getElementById("passwordAgain");
const kodUcitele = document.getElementById("kod");

const nameError = document.getElementById("nameError");
const emailError = document.getElementById("emailError");
const passwordError = document.getElementById("passwordError"); 
const passwordAgainError = document.getElementById("passwordAgainError");
const formMsg = document.getElementById("formMsg");
const kodError = document.getElementById("kodError");


function zobrazChybu(input, errorElement, zprava) {
    input.classList.add("is-invalid");
    if(errorElement) errorElement.textContent = zprava;
}

function odstranChybu(input, errorElement) {
    input.classList.remove("is-invalid");
    if(errorElement) errorElement.textContent = "";
}


const pole = [
    { input: jmeno, error: nameError },
    { input: email, error: emailError },
    { input: password, error: passwordError },
    { input: passwordAgain, error: passwordAgainError },
];

pole.forEach(polozka => {
    polozka.input.addEventListener("blur", () => {
   
        if (polozka.input.value.trim() === "") {
            zobrazChybu(polozka.input, polozka.error, "Toto pole je povinné.");
        } else {
          
            if (polozka.input.id === "email") return;

          
            if (polozka.input.id === "passwordAgain") {
                if (passwordAgain.value !== password.value) {
                    zobrazChybu(passwordAgain, passwordAgainError, "Hesla se neshodují.");
                } else {
                    odstranChybu(passwordAgain, passwordAgainError);
                }
            } else {
               
                odstranChybu(polozka.input, polozka.error);
            }
        }
    });
});


passwordAgain.addEventListener("input", () => {
    if (passwordAgain.value !== password.value) {
        zobrazChybu(passwordAgain, passwordAgainError, "Hesla se neshodují.");
    } else {
        odstranChybu(passwordAgain, passwordAgainError);
    }
});
password.addEventListener("input", () => {
   
    if (passwordAgain.value !== "") {
         if (passwordAgain.value !== password.value) {
            zobrazChybu(passwordAgain, passwordAgainError, "Hesla se neshodují.");
        } else {
            odstranChybu(passwordAgain, passwordAgainError);
        }
    }
});

kodUcitele.addEventListener("input", () => {
    odstranChybu(kodUcitele, kodError);
});

let emailTimeout;
email.addEventListener("input", () => {
    odstranChybu(email, emailError);
    clearTimeout(emailTimeout);

    if (email.value.trim() !== "") {

        
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!re.test(email.value)) {
            zobrazChybu(email, emailError, "Zadejte platný formát e-mailu.");
            return;
        }

        emailTimeout = setTimeout(async () => {
            try {
                const response = await fetch(`${API_URL}/auth/check-email`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: email.value })
                });

                const data = await response.json();

                if (response.ok && !data.available) {
                    zobrazChybu(email, emailError, data.message);
                }
            } catch (error) {
                console.error("Chyba ověření mailu:", error);
              
            }
        }, 500); 
    }
});



formular.addEventListener("submit", async (e) => {
    e.preventDefault();

    formMsg.textContent = "";
    
  
    if (document.querySelectorAll('.is-invalid').length > 0) {
         formMsg.textContent = "Prosím, opravte chyby ve formuláři.";
         formMsg.className = "text-center small mb-0 text-danger";
         return;
    }
    
  
    let jePrazdne = false;
    pole.forEach(polozka => {
        if (polozka.input.value.trim() === "") {
            zobrazChybu(polozka.input, polozka.error, "Toto pole je povinné.");
            jePrazdne = true;
        }
    });
    
    if(jePrazdne) return;

    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "include",
            body: JSON.stringify({
                jmeno: jmeno.value,
                email: email.value,
                heslo: password.value,
                hesloZnovu: passwordAgain.value,
                kodUcitele: kodUcitele.value
            })
        });

        const data = await response.json();

        if (!response.ok) {
       
            if (data.error === "Uživatel už existuje") {
                zobrazChybu(email, emailError, "Tento e-mail je již registrován.");
                return;
            }
            if (data.error && data.error.includes("email ještě nebyl ověřen")) {
                zobrazChybu(email, emailError, "Tento e-mail ještě nebyl ověřen. Zkontroluj svou schránku.");
                return;
            }
            if (data.error === "Zadali jste neplatný kód pro učitele"){
                zobrazChybu(kodUcitele, kodError, "Zadali jste neplatný kód pro učitele.");
                return;
            }
            

            formMsg.textContent = data.error;
            formMsg.className = "text-center small mb-0 text-danger";
            return;
        }

        window.location.href = "../html/cekani.html";

    } catch (error) {
        formMsg.textContent = "Nepodařilo se připojit k serveru.";
        formMsg.className = "text-center small mb-0 text-danger";
    }
});