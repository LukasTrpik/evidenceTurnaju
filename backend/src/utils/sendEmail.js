import { BrevoClient } from "@getbrevo/brevo";

const brevo = new BrevoClient({
    apiKey: process.env.BREVO_API_KEY,
});

const posliOverovaciEmail = async (email, token) => {
    const overovaciOdkaz = `${process.env.FRONTEND_URL}/overit.html?token=${token}`;

    try {
        const data = await brevo.transactionalEmails.sendTransacEmail({
            subject: "Ověření emailu",

            htmlContent: `
                <p>Děkujeme za registraci.</p>

                <p>
                    Pro dokončení registrace prosím ověř svůj email kliknutím na odkaz:
                </p>

                <p>
                    <a href="${overovaciOdkaz}">
                        Ověřit email
                    </a>
                </p>

                <p>Nebo otevři tento odkaz:</p>

                <p>${overovaciOdkaz}</p>
            `,

            sender: {
                name: "Evidence turnajů",
                email: process.env.BREVO_SENDER_EMAIL,
            },

            to: [
                {
                    email: email,
                },
            ],
        });

        console.log("Email odeslán úspěšně:", data);
    } catch (error) {
        console.error("Chyba při odesílání emailu:", error);
    }
};

export { posliOverovaciEmail };