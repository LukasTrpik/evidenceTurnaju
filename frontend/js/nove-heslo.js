const formular = document.getElementById("formular");
const hesloInput = document.getElementById("heslo");
const hesloZnovuInput = document.getElementById("hesloZnovu");
const hesloError = document.getElementById("hesloError");
const hesloZnovuError = document.getElementById("hesloZnovuError");
const formMsg = document.getElementById("formMsg");
const btnSubmit = document.getElementById("btnSubmit");


const urlParams = new URLSearchParams(window.location.search);
const token = urlParams.get("token");

if (!token) {
    formMsg.textContent = "Neplatný odkaz pro obnovu hesla (chybí token).";
    formMsg.className = "text-center small mb-0 text-danger fw-bold";
    if (btnSubmit) btnSubmit.disabled = true;
}

function zobrazChybu(input, errorElement, zprava) {
    input.classList.add("is-invalid");
    if (errorElement) errorElement.textContent = zprava;
}

function odstranChybu(input, errorElement) {
    input.classList.remove("is-invalid");
    if (errorElement) errorElement.textContent = "";
}


const pole = [
    { input: hesloInput, error: hesloError },
    { input: hesloZnovuInput, error: hesloZnovuError }
];

pole.forEach(polozka => {

    polozka.input.addEventListener("blur", () => {
        const hodnota = polozka.input.value.trim();

        if (hodnota === "") {
            zobrazChybu(polozka.input, polozka.error, "Toto pole je povinné.");
        } else if (polozka.input.id === "heslo") {
            if (hodnota.length < 8) {
                zobrazChybu(polozka.input, polozka.error, "Heslo musí mít alespoň 8 znaků.");
            } else {
                odstranChybu(polozka.input, polozka.error);
            }

       
            if (hesloZnovuInput.value.trim() !== "") {
                if (hesloZnovuInput.value !== hodnota) {
                    zobrazChybu(hesloZnovuInput, hesloZnovuError, "Hesla se neshodují.");
                } else {
                    odstranChybu(hesloZnovuInput, hesloZnovuError);
                }
            }
        } else if (polozka.input.id === "hesloZnovu") {
            if (hodnota !== hesloInput.value) {
                zobrazChybu(polozka.input, polozka.error, "Hesla se neshodují.");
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


formular.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!token) return;

    formMsg.textContent = "";
    formMsg.className = "text-center small mb-0";

    let jeChyba = false;


    pole.forEach(polozka => {
        if (polozka.input.value.trim() === "") {
            zobrazChybu(polozka.input, polozka.error, "Toto pole je povinné.");
            jeChyba = true;
        }
    });

   
    if (hesloInput.value.trim() !== "" && hesloInput.value.length < 6) {
        zobrazChybu(hesloInput, hesloError, "Heslo musí mít alespoň 6 znaků.");
        jeChyba = true;
    }

  
    if (hesloZnovuInput.value.trim() !== "" && hesloInput.value !== hesloZnovuInput.value) {
        zobrazChybu(hesloZnovuInput, hesloZnovuError, "Hesla se neshodují.");
        jeChyba = true;
    }

    if (jeChyba) return;

    const puvodniText = btnSubmit.innerText;
    btnSubmit.innerText = "Ukládám...";
    btnSubmit.disabled = true;

    try {
        const response = await fetch(`${API_URL}/auth/reset-password`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ token, heslo: hesloInput.value }),
        });

        const data = await response.json();

        if (!response.ok) {
           
            if (data.errors) {
                const mapaPoli = {
                    "heslo": { input: hesloInput, error: hesloError },
                };

                for (const [klic, zprava] of Object.entries(data.errors)) {
                    if (mapaPoli[klic]) {
                        zobrazChybu(mapaPoli[klic].input, mapaPoli[klic].error, zprava);
                    }
                }
            } else {
                formMsg.textContent = data.error || data.message || "Nepodařilo se změnit heslo.";
                formMsg.classList.add("text-danger");
            }
            btnSubmit.innerText = puvodniText;
            btnSubmit.disabled = false;
            return;
        }

        formMsg.textContent = data.message || "Heslo bylo úspěšně změněno!";
        formMsg.classList.add("text-success", "fw-bold");
        btnSubmit.innerText = "Přesměrovávám...";

        setTimeout(() => {
            window.location.href = "../html/login.html";
        }, 2000);

    } catch (error) {
        console.error("Chyba při komunikaci:", error);
        formMsg.textContent = "Nepodařilo se připojit k serveru.";
        formMsg.classList.add("text-danger");
        btnSubmit.innerText = puvodniText;
        btnSubmit.disabled = false;
    }
});