import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

const generujEmailHTML = ({ titulek, nadpis, zprava, tlacitkoText, tlacitkoUrl, upozorneni }) => {
    return `
    <!DOCTYPE html>
    <html lang="cs">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${titulek}</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #f4f6f9; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; -webkit-font-smoothing: antialiased;">
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f4f6f9; padding: 40px 10px;">
            <tr>
                <td align="center">
                    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05); border: 1px solid #e2e8f0;">
                        
                        <!-- Horní barevný pruh -->
                        <tr>
                            <td style="background-color: #2B4E9D; height: 6px; width: 100%;"></td>
                        </tr>

                        <!-- Hlavička -->
                        <tr>
                            <td align="center" style="padding: 32px 32px 24px 32px; border-bottom: 1px solid #f1f5f9;">
                                <span style="font-size: 22px; font-weight: 700; color: #2B4E9D; letter-spacing: -0.5px; text-decoration: none;">
                                    EvidenceTurnajů<span style="color: #DA1B21;">.eu</span>
                                </span>
                                <div style="font-size: 12px; color: #64748b; margin-top: 4px; font-weight: 500;">
                                    Obchodní akademie a VOŠ Valašské Meziříčí
                                </div>
                            </td>
                        </tr>

                        <!-- Hlavní obsah -->
                        <tr>
                            <td style="padding: 32px; text-align: left;">
                                <h1 style="margin: 0 0 16px 0; font-size: 20px; font-weight: 700; color: #1e293b; line-height: 1.3;">
                                    ${nadpis}
                                </h1>
                                <p style="margin: 0 0 24px 0; font-size: 15px; color: #475569; line-height: 1.6;">
                                    ${zprava}
                                </p>

                                <!-- Tlačítko Akce -->
                                ${tlacitkoText && tlacitkoUrl ? `
                                <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 28px 0;">
                                    <tr>
                                        <td align="center">
                                            <a href="${tlacitkoUrl}" target="_blank" style="display: inline-block; background-color: #2B4E9D; color: #ffffff; font-size: 15px; font-weight: 600; text-decoration: none; padding: 14px 32px; border-radius: 8px; box-shadow: 0 2px 6px rgba(43, 78, 157, 0.25);">
                                                ${tlacitkoText}
                                            </a>
                                        </td>
                                    </tr>
                                </table>
                                ` : ''}

                                <!-- Záložní odkaz -->
                                ${tlacitkoUrl ? `
                                <div style="margin-top: 24px; padding-top: 20px; border-top: 1px solid #f1f5f9; font-size: 13px; color: #64748b; line-height: 1.5;">
                                    Pokud tlačítko nefunguje, zkopíruj následující odkaz do svého prohlížeče:<br>
                                    <a href="${tlacitkoUrl}" style="color: #2B4E9D; word-break: break-all; text-decoration: underline;">${tlacitkoUrl}</a>
                                </div>
                                ` : ''}

                                <!-- Upozornění -->
                                ${upozorneni ? `
                                <div style="margin-top: 20px; font-size: 12px; color: #94a3b8; line-height: 1.4;">
                                    ${upozorneni}
                                </div>
                                ` : ''}
                            </td>
                        </tr>

                        <!-- Zápatí -->
                        <tr>
                            <td align="center" style="padding: 24px; background-color: #f8fafc; border-top: 1px solid #f1f5f9; font-size: 12px; color: #94a3b8; line-height: 1.5;">
                                Tento e-mail byl vygenerován automaticky aplikací <strong>EvidenceTurnajů.eu</strong>.<br>
                                &copy; Obchodní akademie a VOŠ Valašské Meziříčí
                            </td>
                        </tr>

                    </table>
                </td>
            </tr>
        </table>
    </body>
    </html>
    `;
};

const posliOverovaciEmail = async (email, token) => {
    const overovaciOdkaz = `${process.env.FRONTEND_URL}/overit.html?token=${token}`;

    try {
        const { data, error } = await resend.emails.send({
            from: "Evidence turnajů <noreply@evidenceturnaju.eu>",
            to: email,
            subject: "Ověření e-mailu – EvidenceTurnajů.eu",
            html: generujEmailHTML({
                titulek: "Ověření e-mailu",
                nadpis: "Vítejte v aplikaci EvidenceTurnajů!",
                zprava: "Děkujeme za registraci účtu. Pro aktivaci účtu a dokončení procesu prosím potvrďte svou e-mailovou adresu kliknutím na tlačítko níže.",
                tlacitkoText: "Ověřit e-mailovou adresu",
                tlacitkoUrl: overovaciOdkaz,
                upozorneni: "Pokud jste se do aplikace neregistrovali, můžete tento e-mail bezpečně ignorovat."
            }),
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
            subject: "Obnova hesla – EvidenceTurnajů.eu",
            html: generujEmailHTML({
                titulek: "Obnova hesla",
                nadpis: "Žádost o obnovu hesla",
                zprava: "Obdrželi jsme žádost o změnu hesla k tvému účtu v aplikaci <strong>EvidenceTurnajů.eu</strong>. Pro nastavení nového hesla klikni na tlačítko níže.",
                tlacitkoText: "Obnovit heslo",
                tlacitkoUrl: resetOdkaz,
                upozorneni: "Odkaz pro obnovu hesla vyprší za 1 hodinu. Pokud jsi o změnu hesla nežádal/a, tvůj účet je v bezpečí a tento e-mail můžeš ignorovat."
            }),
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