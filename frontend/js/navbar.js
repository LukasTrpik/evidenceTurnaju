async function isSigned() {

    const authNavbar = document.getElementById("authNavbar");

    const prihlasitBtn = document.getElementById("prihlaseni");
    const registrovatBtn = document.getElementById("registrace");
    const odhlaseniBtn = document.getElementById("odhlaseni");

    const jmeno = document.getElementById("uzivatelJmeno");
    const uzivatel = document.getElementById("uzivatel");

    const pozadatUcitel = document.getElementById("zadost");
    const zadosti = document.getElementById("zadosti");
    const vytvoritTurnaj = document.getElementById("vytvoritTurnaj");
    const notifikace = document.getElementById("notifikace");

  const data = await getAktualnihoUzivatele();

    if (data && data.data && data.data.uzivatel) {
        const user = data.data.uzivatel;

        prihlasitBtn.classList.add("d-none");
        registrovatBtn.classList.add("d-none");
        odhlaseniBtn.classList.remove("d-none");
        uzivatel.classList.remove("d-none");

      
        const celeJmeno = user.prijmeni ? `${user.jmeno} ${user.prijmeni}` : user.jmeno;
        
        jmeno.textContent = celeJmeno;
        jmeno.classList.remove("d-none");

        pozadatUcitel.classList.add("d-none");
        zadosti.classList.add("d-none");
        vytvoritTurnaj.classList.add("d-none");

        if (user.role === "UZIVATEL") {
            pozadatUcitel.classList.remove("d-none");
        }

        if (user.role === "UCITEL") {
            vytvoritTurnaj.classList.remove("d-none");
            jmeno.textContent = celeJmeno + " (Učitel)";
        }

        if (user.role === "ADMIN") {
            vytvoritTurnaj.classList.remove("d-none");
            zadosti.classList.remove("d-none");
            jmeno.textContent = celeJmeno + " (Admin)";
        }

        notifikace.classList.remove("d-none");
        getNotifikace();

    } else {
        prihlasitBtn.classList.remove("d-none");
        registrovatBtn.classList.remove("d-none");
        odhlaseniBtn.classList.add("d-none");
        uzivatel.classList.add("d-none");
        jmeno.classList.add("d-none");
        pozadatUcitel.classList.add("d-none");
        zadosti.classList.add("d-none");
        vytvoritTurnaj.classList.add("d-none");
        notifikace.classList.add("d-none");
    }

    authNavbar.classList.remove("d-none");
}

function napojLogout() {
    const logout = document.getElementById("odhlaseni");

    logout.addEventListener("click", async (event) => {
        event.preventDefault();
        const puvodniText = logout.textContent;
        logout.textContent = "Odhlašuji...";

        try {
            const response = await fetch(`${API_URL}/auth/logout`, {
                method: "POST",
                credentials: "include",
            });

            if (response.ok) {
                window.location.href = "../html/index.html";
            } else {
                logout.textContent = puvodniText;
            }
        } catch (error) {
            logout.textContent = puvodniText;
            if (typeof ukazGlobalniChybu === "function") {
                ukazGlobalniChybu("Nepodařilo se odhlásit. Zkontrolujte připojení.");
            }
        }
    });
}



document.addEventListener("input", (e) => {
    if (e.target.id === "bugNadpis" || e.target.id === "bugPopis") {
        const errElement = document.getElementById(e.target.id + "Error");
        
       
        if (e.target.value.trim().length > 0 && e.target.value.trim().length < 3) {
            e.target.classList.add("is-invalid");
            if (errElement) errElement.textContent = "Text musí mít alespoň 3 znaky.";
        } else {
            e.target.classList.remove("is-invalid");
            if (errElement) errElement.textContent = "";
        }
        
        const msgBox = document.getElementById("bugMsg");
        if (msgBox) msgBox.textContent = "";
    }
});

document.addEventListener("submit", async (e) => {
    if (e.target && e.target.id === "bugForm") {
        e.preventDefault();
        
        const bugForm = e.target;
        const nadpisInput = document.getElementById("bugNadpis");
        const popisInput = document.getElementById("bugPopis");
        const msgBox = document.getElementById("bugMsg");
        
    
        if (document.querySelectorAll('#bugForm .is-invalid').length > 0 || nadpisInput.value.trim() === "" || popisInput.value.trim() === "") {
            msgBox.className = "small text-center text-danger mt-2";
            msgBox.textContent = "Prosím, vyplňte správně všechna pole.";
            return;
        }

        const submitBtn = bugForm.querySelector("button[type='submit']");
        const puvodniText = submitBtn.innerText;
        submitBtn.innerText = "Odesílám...";
        submitBtn.disabled = true;

        try {
            const response = await fetch(`${API_URL}/bugs`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({
                    nadpis: nadpisInput.value,
                    popis: popisInput.value,
                    strankaUrl: window.location.href 
                })
            });

            const data = await response.json();

            if (!response.ok) {
               
                if (data.errors) {
                    const mapaPoli = {
                        "nadpis": { input: nadpisInput, error: document.getElementById("bugNadpisError") },
                        "popis": { input: popisInput, error: document.getElementById("bugPopisError") }
                    };
                    for (const [klic, zprava] of Object.entries(data.errors)) {
                        if (mapaPoli[klic]) {
                            mapaPoli[klic].input.classList.add("is-invalid");
                            mapaPoli[klic].error.textContent = zprava;
                        }
                    }
                    msgBox.textContent = "Opravte vyznačené chyby.";
                } else {
                    msgBox.textContent = data.message || "Nepodařilo se odeslat hlášení.";
                }
                msgBox.className = "small text-center text-danger mt-2";
                submitBtn.innerText = puvodniText;
                submitBtn.disabled = false;
                return;
            }

           
            
           msgBox.textContent = ""; 
            submitBtn.innerText = puvodniText;
            submitBtn.disabled = false;
            
         
            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Hlášení bylo úspěšně odesláno.", "success");
            }
            
            setTimeout(() => {
                bugForm.reset();
                const modal = bootstrap.Modal.getInstance(document.getElementById("bugModal"));
                if(modal) modal.hide();
            }, 500);

        } catch (error) {
            msgBox.className = "small text-center text-danger mt-2";
            msgBox.textContent = "";
            submitBtn.innerText = "Odeslat hlášení";
            submitBtn.disabled = false;
            
           
            if (typeof ukazGlobalniChybu === "function") {
                ukazGlobalniChybu("Nepodařilo se připojit k serveru. Hlášení nebylo odesláno.");
            }
        }
    }
});

document.addEventListener("click", async (e) => {
    const btnSmazat = e.target.closest("#btnPotvrditSmazaniUctu");
    if (!btnSmazat) return;

    e.preventDefault();
    const puvodniText = btnSmazat.innerText;
    btnSmazat.innerText = "Mazání...";
    btnSmazat.disabled = true;

    try {
        const response = await fetch(`${API_URL}/auth/delete-account`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include'
        });

        const data = await response.json();

        if (response.ok) {
            const modalEl = document.getElementById('smazatUcetModal');
            if (modalEl) {
                const modalInstance = bootstrap.Modal.getInstance(modalEl) || new bootstrap.Modal(modalEl);
                modalInstance.hide();
            }

            window.location.href = "../html/login.html";
        } else {
            alert(data.error || data.message || "Nepodařilo se smazat účet.");
            btnSmazat.innerText = puvodniText;
            btnSmazat.disabled = false;
        }
    } catch (error) {
        console.error("Chyba při mazání účtu:", error);
        alert("Nepodařilo se připojit k serveru.");
        btnSmazat.innerText = puvodniText;
        btnSmazat.disabled = false;
    }
});

document.addEventListener("DOMContentLoaded", () => {
    const modalEl = document.getElementById("universalDeleteModal");
    if (!modalEl) return;

    const deleteModalInstance = new bootstrap.Modal(modalEl);
    const confirmBtn = document.getElementById("confirmDeleteBtn");
    const modalBody = document.getElementById("universalDeleteModalBody");

    let currentDeleteUrl = null;
    let currentCallback = null;


    modalEl.addEventListener("show.bs.modal", (event) => {
        const button = event.relatedTarget;
        currentDeleteUrl = button.getAttribute("data-delete-url");
        const customMessage = button.getAttribute("data-delete-message");
        
       
        const actionType = button.getAttribute("data-action-type");
        if (actionType === "bug") currentCallback = nactiBugy;
        else if (actionType === "kod") currentCallback = nactiKody;
        else if (actionType === "zadost") currentCallback = nactiZadosti;
        else if (actionType === "notifikace") currentCallback = getNotifikace;

        if (customMessage) {
            modalBody.textContent = customMessage;
        }
    });


    confirmBtn.addEventListener("click", async () => {
        if (!currentDeleteUrl) return;

        const originalText = confirmBtn.innerText;
        confirmBtn.innerText = "Mažu...";
        confirmBtn.disabled = true;

        try {
            const response = await fetch(currentDeleteUrl, {
                method: "DELETE",
                credentials: "include"
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Nepodařilo se položku smazat.");
            }

            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast("Položka byla úspěšně smazána.", "success");
            }

            deleteModalInstance.hide();

          
            if (typeof currentCallback === "function") {
                await currentCallback();
            }

        } catch (error) {
            if (typeof ukazGlobalniToast === "function") {
                ukazGlobalniToast(error.message, "danger");
            }
        } finally {
            confirmBtn.innerText = originalText;
            confirmBtn.disabled = false;
        }
    });
});


function inicializujPrepinacMotivu() {
    const pokusSeInicializovat = () => {
        const btn = document.getElementById('themeToggleBtn');
        const iconLight = document.getElementById('themeIconLight');
        const iconDark = document.getElementById('themeIconDark');
        
       
        if (!btn || !iconLight || !iconDark) {
            setTimeout(pokusSeInicializovat, 50);
            return;
        }

        
        if (btn.dataset.initialized) return;
        btn.dataset.initialized = "true";

        const aktualniMotiv = document.documentElement.getAttribute('data-theme') || 'light';
        
      
        if (aktualniMotiv === 'dark') {
            iconLight.classList.add('d-none');
            iconDark.classList.remove('d-none');
        }

       
        btn.addEventListener('click', () => {
            const jeDark = document.documentElement.getAttribute('data-theme') === 'dark';
            const novyMotiv = jeDark ? 'light' : 'dark';
            
            document.documentElement.setAttribute('data-theme', novyMotiv);
            localStorage.setItem('themePreference', novyMotiv);
            
            if (novyMotiv === 'dark') {
                iconLight.classList.add('d-none');
                iconDark.classList.remove('d-none');
            } else {
                iconDark.classList.add('d-none');
                iconLight.classList.remove('d-none');
            }
        });
    };

   
    pokusSeInicializovat();
}

inicializujPrepinacMotivu();
