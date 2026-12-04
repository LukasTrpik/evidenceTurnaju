document.addEventListener("DOMContentLoaded", async () => {
    const data = await getAktualnihoUzivatele();

    if (!data || !data.data || !data.data.uzivatel) {
        window.location.href = "../html/login.html";
        return;
    }

    const user = data.data.uzivatel;

    const hlavickaJmeno = document.getElementById("profilHlavickaJmeno");
    const hlavickaRole = document.getElementById("profilHlavickaRole");
    const hlavickaEmail = document.getElementById("profilHlavickaEmail");

    const jmenoInput = document.getElementById("ucetJmeno");
    const prijmeniInput = document.getElementById("ucetPrijmeni");
    const emailInput = document.getElementById("ucetEmail");

    function vykresliHlavicku(u) {
        const celeJmeno = u.prijmeni ? `${u.jmeno} ${u.prijmeni}` : u.jmeno;
        hlavickaJmeno.textContent = celeJmeno;
        hlavickaEmail.textContent = u.email;

        const popiskyRoli = { UCITEL: "Učitel", ADMIN: "Admin", UZIVATEL: "Žák / Uživatel" };
        if (popiskyRoli[u.role]) {
            hlavickaRole.textContent = popiskyRoli[u.role];
            hlavickaRole.classList.remove("d-none");
        }

        const navJmeno = document.getElementById("uzivatelJmeno");
        if (navJmeno) navJmeno.textContent = celeJmeno;
    }

    jmenoInput.value = user.jmeno || "";
    prijmeniInput.value = user.prijmeni || "";
    emailInput.value = user.email || "";
    vykresliHlavicku(user);

    function vymazChyby(formEl) {
        formEl.querySelectorAll(".is-invalid").forEach((el) => el.classList.remove("is-invalid"));
        formEl.querySelectorAll(".invalid-feedback").forEach((el) => {
            el.textContent = "";
        });
    }

    function zobrazChybuPole(inputEl, errorEl, zprava) {
        if (inputEl) inputEl.classList.add("is-invalid");
        if (errorEl) errorEl.textContent = zprava;
    }

    const profilForm = document.getElementById("profilForm");
    profilForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        vymazChyby(profilForm);

        const jmeno = jmenoInput.value.trim();
        const prijmeni = prijmeniInput.value.trim();
        const email = emailInput.value.trim();

        let maChybu = false;
        if (jmeno.length < 2) {
            zobrazChybuPole(jmenoInput, document.getElementById("ucetJmenoError"), "Jméno musí mít alespoň 2 znaky.");
            maChybu = true;
        }
        if (prijmeni.length < 2) {
            zobrazChybuPole(prijmeniInput, document.getElementById("ucetPrijmeniError"), "Příjmení musí mít alespoň 2 znaky.");
            maChybu = true;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            zobrazChybuPole(emailInput, document.getElementById("ucetEmailError"), "Neplatný formát e-mailu.");
            maChybu = true;
        }
        if (maChybu) return;

        const btn = document.getElementById("btnUlozitProfil");
        const puvodniText = btn.textContent;
        btn.textContent = "Ukládám...";
        btn.disabled = true;

        try {
            const response = await fetch(`${API_URL}/auth/profile`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ jmeno, prijmeni, email })
            });

            const resData = await response.json();

            if (!response.ok) {
                if (resData.errors) {
                    const mapa = {
                        jmeno: [jmenoInput, document.getElementById("ucetJmenoError")],
                        prijmeni: [prijmeniInput, document.getElementById("ucetPrijmeniError")],
                        email: [emailInput, document.getElementById("ucetEmailError")]
                    };
                    for (const [klic, zprava] of Object.entries(resData.errors)) {
                        if (mapa[klic]) zobrazChybuPole(mapa[klic][0], mapa[klic][1], zprava);
                    }
                } else {
                    ukazGlobalniToast(resData.error || resData.message || "Nepodařilo se uložit změny.", "danger");
                }
                return;
            }

            if (resData.data && resData.data.uzivatel) {
                vykresliHlavicku(resData.data.uzivatel);
            }
            ukazGlobalniToast("Osobní údaje byly úspěšně uloženy.", "success");
        } catch (error) {
            ukazGlobalniToast("Nepodařilo se připojit k serveru.", "danger");
        } finally {
            btn.textContent = puvodniText;
            btn.disabled = false;
        }
    });

    const hesloForm = document.getElementById("hesloForm");
    const stareHesloInput = document.getElementById("stareHeslo");
    const noveHesloInput = document.getElementById("noveHeslo");
    const noveHesloZnovuInput = document.getElementById("noveHesloZnovu");

    hesloForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        vymazChyby(hesloForm);

        const stareHeslo = stareHesloInput.value;
        const noveHeslo = noveHesloInput.value;
        const noveHesloZnovu = noveHesloZnovuInput.value;

        let maChybu = false;
        if (!stareHeslo) {
            zobrazChybuPole(stareHesloInput, document.getElementById("stareHesloError"), "Zadejte současné heslo.");
            maChybu = true;
        }
        if (noveHeslo.length < 6) {
            zobrazChybuPole(noveHesloInput, document.getElementById("noveHesloError"), "Nové heslo musí mít alespoň 6 znaků.");
            maChybu = true;
        }
        if (noveHeslo !== noveHesloZnovu) {
            zobrazChybuPole(noveHesloZnovuInput, document.getElementById("noveHesloZnovuError"), "Hesla se neshodují.");
            maChybu = true;
        }
        if (maChybu) return;

        const btn = document.getElementById("btnZmenitHeslo");
        const puvodniText = btn.textContent;
        btn.textContent = "Měním heslo...";
        btn.disabled = true;

        try {
            const response = await fetch(`${API_URL}/auth/change-password`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ stareHeslo, noveHeslo, noveHesloZnovu })
            });

            const resData = await response.json();

            if (!response.ok) {
                if (resData.errors) {
                    const mapa = {
                        stareHeslo: [stareHesloInput, document.getElementById("stareHesloError")],
                        noveHeslo: [noveHesloInput, document.getElementById("noveHesloError")],
                        noveHesloZnovu: [noveHesloZnovuInput, document.getElementById("noveHesloZnovuError")]
                    };
                    for (const [klic, zprava] of Object.entries(resData.errors)) {
                        if (mapa[klic]) zobrazChybuPole(mapa[klic][0], mapa[klic][1], zprava);
                    }
                } else {
                    ukazGlobalniToast(resData.error || resData.message || "Nepodařilo se změnit heslo.", "danger");
                }
                return;
            }

            hesloForm.reset();
            ukazGlobalniToast("Heslo bylo úspěšně změněno.", "success");
        } catch (error) {
            ukazGlobalniToast("Nepodařilo se připojit k serveru.", "danger");
        } finally {
            btn.textContent = puvodniText;
            btn.disabled = false;
        }
    });
});