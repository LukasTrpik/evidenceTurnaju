async function vyzadujRoli(...povoleneRole) {
    const response = await fetch("http://localhost:5001/auth/me", {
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