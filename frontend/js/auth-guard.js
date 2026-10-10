async function vyzadujRoli(...povoleneRole) {
    const response = await fetch(`${API_URL}/auth/me`, {
        credentials: "include",
    });

    if (!response.ok) {
        window.location.href = "../html/pristup-odepren.html";
        return;
    }

    const data = await response.json();
    const role = data.data.uzivatel.role;

    if (!povoleneRole.includes(role)) {
        window.location.href = "../html/pristup-odepren.html";
    }
}

async function maUzivatelOpraneni(...povoleneRole) {
    try {
        const response = await fetch(`${API_URL}/auth/me`, {
            credentials: "include",
        });

        if (!response.ok) return false;

        const data = await response.json();
        const role = data.data.uzivatel.role;

        return povoleneRole.includes(role);
    } catch (error) {
        console.error("Chyba při ověřování role:", error);
        return false;
    }
}