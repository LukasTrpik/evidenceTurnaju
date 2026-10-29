const formular = document.getElementById("formular");

const jmeno = document.getElementById("name");
const prijmeni = document.getElementById("lastname");
const email = document.getElementById("email");
const password = document.getElementById("password");
const passwordAgain = document.getElementById("passwordAgain");
const kodUcitele = document.getElementById("kod");

const nameError = document.getElementById("nameError");
const lastnameError = document.getElementById("lastnameError");
const emailError = document.getElementById("emailError");
const passwordError = document.getElementById("passwordError"); 
const passwordAgainError = document.getElementById("passwordAgainError");
const formMsg = document.getElementById("formMsg");
const kodError = document.getElementById("kodError");

function zobrazChybu(input, errorElement, zprava) {
    input.classList.add("is-invalid");
    if (errorElement) errorElement.textContent = zprava;
}

function odstranChybu(input, errorElement) {
    input.classList.remove("is-invalid");
    if (errorElement) errorElement.textContent = "";
}

const pole = [
    { input: jmeno, error: nameError },
    { input: prijmeni, error: lastnameError},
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

            if (polozka.input.id === "password" && polozka.input.value.length < 6) {
                zobrazChybu(polozka.input, polozka.error, "Heslo musí mít alespoň 6 znaků.");
            } else if (polozka.input.id === "name" && polozka.input.value.trim().length < 2) {
                zobrazChybu(polozka.input, polozka.error, "Jméno musí mít alespoň 2 znaky.");
            } else if (polozka.input.id === "lastname" && polozka.input.value.trim().length < 2) {
                zobrazChybu(polozka.input, polozka.error, "Příjmení musí mít alespoň 2 znaky.");
            } else if (polozka.input.id === "passwordAgain") {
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

jmeno.addEventListener("input", () => {
    if (jmeno.value.trim().length > 0 && jmeno.value.trim().length < 2) {
        zobrazChybu(jmeno, nameError, "Jméno musí mít alespoň 2 znaky.");
    } else {
        odstranChybu(jmeno, nameError);
    }
});

prijmeni.addEventListener("input", () => {
    if (prijmeni.value.trim().length > 0 && prijmeni.value.trim().length < 2) {
        zobrazChybu(prijmeni, lastnameError, "Jméno musí mít alespoň 2 znaky.");
    } else {
        odstranChybu(prijmeni, lastnameError);
    }
});

password.addEventListener("input", () => {
    if (password.value.length > 0 && password.value.length < 6) {
        zobrazChybu(password, passwordError, "Heslo musí mít alespoň 6 znaků.");
    } else {
        odstranChybu(password, passwordError);
    }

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

    const submitBtn = e.target.querySelector("button[type='submit']");
    const puvodniText = submitBtn.innerText;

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

    if (jePrazdne) return;

    submitBtn.innerText = "Zpracovávám...";
    submitBtn.disabled = true;

    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({
                jmeno: jmeno.value,
                prijmeni: prijmeni.value,
                email: email.value,
                heslo: password.value,
                hesloZnovu: passwordAgain.value,
                kodUcitele: kodUcitele.value
            })
        });

        const data = await response.json();

        if (!response.ok) {
            if (data.errors) {
                const mapaPoli = {
                    "jmeno": { input: jmeno, error: nameError },
                    "prijmeni": { input: prijmeni, error: lastnameError },
                    "email": { input: email, error: emailError },
                    "heslo": { input: password, error: passwordError },
                    "hesloZnovu": { input: passwordAgain, error: passwordAgainError },
                    "kodUcitele": { input: kodUcitele, error: kodError }
                };

                for (const [klic, zprava] of Object.entries(data.errors)) {
                    if (mapaPoli[klic]) {
                        zobrazChybu(mapaPoli[klic].input, mapaPoli[klic].error, zprava);
                    }
                }
                formMsg.textContent = "Prosím, opravte chyby vyznačené výše.";
            } else {
                formMsg.textContent = data.message || data.error || "Registrace se nezdařila.";
            }

            formMsg.className = "text-center small mb-0 text-danger";
            submitBtn.innerText = puvodniText;
            submitBtn.disabled = false;
            return;
        }

        window.location.href = "../html/cekani.html";

    } catch (error) {
        submitBtn.innerText = puvodniText;
        submitBtn.disabled = false;
        if (typeof ukazGlobalniChybu === "function") {
            ukazGlobalniChybu("Nepodařilo se připojit k serveru. Zkontrolujte připojení k internetu.");
        }
    }
});