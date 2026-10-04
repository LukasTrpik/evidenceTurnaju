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

    try {
        const response = await fetch("http://localhost:5001/auth/me", {
            credentials: "include",
        });

        if (response.ok) {
            const data = await response.json();
            const user = data.data.uzivatel;

            prihlasitBtn.classList.add("d-none");
            registrovatBtn.classList.add("d-none");
            odhlaseniBtn.classList.remove("d-none");
            uzivatel.classList.remove("d-none");

            jmeno.textContent = user.jmeno;
            jmeno.classList.remove("d-none");

            pozadatUcitel.classList.add("d-none");
            zadosti.classList.add("d-none");
            vytvoritTurnaj.classList.add("d-none");

            if (user.role === "UZIVATEL") {
                pozadatUcitel.classList.remove("d-none");
            }

            if (user.role === "UCITEL") {
                vytvoritTurnaj.classList.remove("d-none");
                jmeno.textContent = user.jmeno + " (Učitel)";
            }

            if (user.role === "ADMIN") {
                vytvoritTurnaj.classList.remove("d-none");
                zadosti.classList.remove("d-none");
                jmeno.textContent = user.jmeno + " (Admin)";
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

    } catch (error) {
        console.error("Nepodařilo se ověřit přihlášení:", error);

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

        try {
            const response = await fetch("http://localhost:5001/auth/logout", {
                method: "POST",
                credentials: "include",
            });

            if (response.ok) {
                window.location.href = "../html/index.html";
            }
        } catch (error) {
            console.error("Chyba při odhlašování:", error);
        }
    });
}