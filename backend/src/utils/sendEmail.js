import nodemailer from "nodemailer";


const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
     tls:{
        rejectUnauthorized: false,
    }
});

const posliOverovaciEmail = async (email, token) => {
    const overovaciOdkaz = `${process.env.FRONTEND_URL}/overit.html?token=${token}`;

    await transporter.sendMail({
        from: `"Evidence turnajů" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: "Ověření emailu",
        html: `
            <p>Děkujeme za registraci. Pro dokončení prosím ověř svůj email kliknutím na odkaz:</p>
            <p><a href="${overovaciOdkaz}">${overovaciOdkaz}</a></p>
        `,
    });
};

export { posliOverovaciEmail };
