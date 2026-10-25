async function vyzadujRoli(...povoleneRole) {
    const data = await getAktualnihoUzivatele();

    if (!data || !data.data || !data.data.uzivatel) {
        window.location.href = "../html/pristup-odepren.html";
        return;
    }

    const role = data.data.uzivatel.role;
    if (!povoleneRole.includes(role)) {
        window.location.href = "../html/pristup-odepren.html";
    }
}

async function maUzivatelOpraneni(...povoleneRole) {
    const data = await getAktualnihoUzivatele();
    
    if (!data || !data.data || !data.data.uzivatel) return false;
    
    const role = data.data.uzivatel.role;
    return povoleneRole.includes(role);
}