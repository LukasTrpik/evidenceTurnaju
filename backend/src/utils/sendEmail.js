import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");

import nodemailer from "nodemailer";

console.log("EMAIL_USER:", process.env.EMAIL_USER);
console.log("EMAIL_PASS existuje:", !!process.env.EMAIL_PASS);

const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
    tls: {
        rejectUnauthorized: false,
    }
});
const posliOverovaciEmail = async (email, token) => {
    const overovaciOdkaz = `${process.env.FRONTEND_URL}/overit.html?token=${token}`;

    console.log("Posílám email na:", email);
    console.log("Ověřovací odkaz:", overovaciOdkaz);

    try {
        const info = await transporter.sendMail({
            from: `"Evidence turnajů" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: "Ověření emailu",
            html: `
                <p>Děkujeme za registraci. Pro dokončení prosím ověř svůj email kliknutím na odkaz:</p>
                <p><a href="${overovaciOdkaz}">${overovaciOdkaz}</a></p>
            `,
        });
        console.log("Email odeslán úspěšně:", info.response);
    } catch (error) {
        console.error("Chyba při odesílání emailu:", error);
    }
};

export { posliOverovaciEmail };
