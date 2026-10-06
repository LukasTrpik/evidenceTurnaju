import brevo from "@getbrevo/brevo";

const posliOverovaciEmail = async (email, token) => {
    const overovaciOdkaz = `${process.env.FRONTEND_URL}/overit.html?token=${token}`;

    const apiInstance = new brevo.TransactionalEmailsApi();

    apiInstance.setApiKey(
        brevo.TransactionalEmailsApiApiKeys.apiKey,
        process.env.BREVO_API_KEY
    );

    const sendSmtpEmail = new brevo.SendSmtpEmail();

    sendSmtpEmail.subject = "Ověření emailu";

    sendSmtpEmail.htmlContent = `
        <p>Děkujeme za registraci.</p>
        <p>Pro dokončení registrace prosím ověř svůj email kliknutím na odkaz:</p>
        <p>
            <a href="${overovaciOdkaz}">
                Ověřit email
            </a>
        </p>
        <p>Nebo otevři tento odkaz:</p>
        <p>${overovaciOdkaz}</p>
    `;

    sendSmtpEmail.sender = {
        name: "Evidence turnajů",
        email: process.env.BREVO_SENDER_EMAIL,
    };

    sendSmtpEmail.to = [
        {
            email: email,
        },
    ];

    try {
        const data = await apiInstance.sendTransacEmail(sendSmtpEmail);

        console.log("Email odeslán úspěšně:", data);
    } catch (error) {
        console.error("Chyba při odesílání emailu:", error);
    }
};

export { posliOverovaciEmail };