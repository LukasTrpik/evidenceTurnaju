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

const posliResetHeslaEmail = async (email, token) => {
    const resetOdkaz = `${process.env.FRONTEND_URL}/nove-heslo.html?token=${token}`;

    try {
        const { data, error } = await resend.emails.send({
            from: "Evidence turnajů <noreply@evidenceturnaju.eu>",
            to: email,
            subject: "Obnova hesla – Evidence turnajů",
            html: `
                <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                    <h2>Žádost o obnovu hesla</h2>
                    <p>Obdrželi jsme žádost o změnu hesla k tvému účtu v aplikaci <strong>Evidence turnajů</strong>.</p>
                    <p>Pro nastavení nového hesla klikni na tlačítko níže:</p>
                    <p style="margin: 20px 0;">
                        <a href="${resetOdkaz}" style="background-color: #0d6efd; color: #ffffff; padding: 10px 20px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Obnovit heslo</a>
                    </p>
                    <p>Případně zkopíruj tento odkaz do prohlížeče:</p>
                    <p><a href="${resetOdkaz}">${resetOdkaz}</a></p>
                    <p style="color: #6c757d; font-size: 0.85rem; margin-top: 30px;">
                        Pokud jsi o obnovu hesla nežádal/a, tento e-mail můžeš bezpečně ignorovat. Odkaz vyprší za 1 hodinu.
                    </p>
                </div>
            `,
        });

        if (error) {
            console.error("Chyba při odesílání e-mailu pro reset hesla:", error);
            return false;
        }

        console.log("E-mail pro reset hesla odeslán úspěšně:", data.id);
        return true;
    } catch (error) {
        console.error("Chyba při odesílání e-mailu pro reset hesla:", error);
        return false;
    }
};

export { posliOverovaciEmail, posliResetHeslaEmail };

