document.addEventListener("DOMContentLoaded", async () => {
    const data = await getAktualnihoUzivatele();
    const user = data?.data?.uzivatel;

    if (!user) {
        window.location.href = "../html/login.html";
        return;
    }

    const jmeno = user.jmeno || "";
    const prijmeni = user.prijmeni || "";
    const celeJmeno = [jmeno, prijmeni].filter(Boolean).join(" ") || "Jméno není uvedeno";
    const email = user.email || "E-mail není uveden";

    document.getElementById("profilHlavickaJmeno").textContent = celeJmeno;
    document.getElementById("profilHlavickaEmail").textContent = email;
    document.getElementById("ucetJmeno").value = jmeno;
    document.getElementById("ucetPrijmeni").value = prijmeni;
    document.getElementById("ucetEmail").value = user.email || "";

    const roleLabels = {
        UCITEL: "Učitel",
        ADMIN: "Admin",
        UZIVATEL: "Žák / Uživatel"
    };
    const roleElement = document.getElementById("profilHlavickaRole");
    const role = roleLabels[user.role] || user.role;

    if (role) {
        roleElement.textContent = role;
        roleElement.hidden = false;
    }

    const navName = document.getElementById("uzivatelJmeno");
    if (navName) {
        navName.textContent = celeJmeno;
    }
});
