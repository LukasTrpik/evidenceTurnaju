import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

const posliOverovaciEmail = async (email, token) => {
    const overovaciOdkaz = `${process.env.FRONTEND_URL}/overit.html?token=${token}`;

    try {
        const { data, error } = await resend.emails.send({
            from: "Evidence turnajů <noreply@evidenceturnaju.eu>",
            to: email,
            subject: "Ověření emailu",
            html: `
                <p>Děkujeme za registraci. Pro dokončení prosím ověř svůj email kliknutím na odkaz:</p>
                <p><a href="${overovaciOdkaz}">${overovaciOdkaz}</a></p>
            `,
        });

        if (error) {
            console.error("Chyba při odesílání emailu:", error);
            return;
        }

        console.log("Email odeslán úspěšně:", data.id);
    } catch (error) {
        console.error("Chyba při odesílání emailu:", error);
    }
};

export { posliOverovaciEmail };
