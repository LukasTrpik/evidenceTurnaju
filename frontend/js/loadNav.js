async function nactiNavigaci() {
    const response = await fetch("../html/nav.html");
    const html = await response.text();

    document.getElementById("navPlaceholder").outerHTML = html;

    isSigned();
    napojLogout();
}

nactiNavigaci();