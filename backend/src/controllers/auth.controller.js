import { prisma } from "../config/db.js";
import bcrypt from "bcryptjs";
import { generateToken } from "../utils/generateJWT.js";
import crypto from "crypto";
import { posliOverovaciEmail, posliResetHeslaEmail } from "../utils/sendEmail.js";

const register = async (req, res) => {
    const { jmeno, prijmeni, email, heslo, kodUcitele } = req.body;

    const alreadyExists = await prisma.uzivatel.findUnique({
        where: { email: email },
        select: { id: true, emailOveren: true, createdAt: true }
    });

    let roleUzivatele = "UZIVATEL";

    if (kodUcitele) {
        const platnyKod = await prisma.registracniKod.findUnique({
            where: { kod: kodUcitele },
            select: { id: true, pouzito: true }
        });

        if (!platnyKod || platnyKod.pouzito) {
            return res.status(400).json({ error: "Zadali jste neplatný nebo již použitý kód pro učitele." });
        }
        roleUzivatele = "UCITEL";
    }

    if (alreadyExists) {
        if (alreadyExists.emailOveren) {
            return res.status(400).json({
                error: "Uživatel už existuje"
            });
        }

        const dvacetCtyriHodin = 24 * 60 * 60 * 1000;
        const vekUctu = Date.now() - alreadyExists.createdAt.getTime();

        if (vekUctu < dvacetCtyriHodin) {
            return res.status(400).json({
                error: "Tento email ještě nebyl ověřen. Zkontroluj svou emailovou schránku."
            });
        }

        await prisma.uzivatel.delete({
            where: {
                id: alreadyExists.id
            }
        });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(heslo, salt);
    const overovaciToken = crypto.randomBytes(32).toString("hex");

    const user = await prisma.uzivatel.create({
        data: {
            jmeno,
            prijmeni,
            email,
            heslo: hashedPassword,
            role: roleUzivatele,
            overovaciToken,
        },
        select: {
            id: true,
            jmeno: true,
            prijmeni: true,
            email: true
        }
    });

    await posliOverovaciEmail(email, overovaciToken);

    if (roleUzivatele === "UCITEL") {
        await prisma.registracniKod.update({
            where: { kod: kodUcitele },
            data: { pouzito: true }
        });
    }

    res.status(201).json({
        result: "success",
        data: {
            message: "Registrace proběhla, zkontroluj svůj email a ověř účet",
            user: { id: user.id, jmeno: user.jmeno, prijmeni: user.prijmeni, email: user.email },
        },
    });
};

const overitEmail = async (req, res) => {
    const { token } = req.params;

    const uzivatel = await prisma.uzivatel.findUnique({
        where: { overovaciToken: token },
        select: { id: true }
    });

    if (!uzivatel) {
        return res.status(400).json({ error: "Neplatný nebo expirovaný ověřovací odkaz" });
    }

    await prisma.uzivatel.update({
        where: { id: uzivatel.id },
        data: {
            emailOveren: true,
            overovaciToken: null,
        },
    });

    res.status(200).json({
        result: "success",
        data: { message: "Email byl úspěšně ověřen, teď se můžeš přihlásit" },
    });
};

const login = async (req, res) => {
    const { email, heslo, zapamatovat } = req.body;

    const uzivatel = await prisma.uzivatel.findUnique({
        where: { email: email },
        select: {
            id: true,
            jmeno: true,
            prijmeni: true,
            email: true,
            role: true,
            heslo: true,
            emailOveren: true
        }
    });

    if (!uzivatel) {
        return res.status(401).json({ error: "Nesprávný email nebo heslo" });
    }

    if (!uzivatel.emailOveren) {
        return res.status(403).json({ error: "Nejdřív prosím ověř svůj email, zkontroluj schránku" });
    }

    const isPasswordValid = await bcrypt.compare(heslo, uzivatel.heslo);

    if (!isPasswordValid) {
        return res.status(401).json({ error: "Nesprávný email nebo heslo" });
    }

    const token = generateToken(uzivatel.id, res, zapamatovat);

    res.status(200).json({
        status: "success",
        data: {
            uzivatel: {
                id: uzivatel.id,
                jmeno: uzivatel.jmeno,
                email: uzivatel.email,
                role: uzivatel.role,
            },
            token,
        },
    });
};

const logout = async (req, res) => {
    res.cookie("jwt", "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        expires: new Date(0),
        path: "/",
    });

    res.status(200).json({
        status: "success",
        message: "Odhlášení proběhlo úspěšně",
    });
};

const getMe = async (req, res) => {
    if (!req.uzivatel) {
        return res.status(401).json({ error: "Neautorizovaný přístup" });
    }

    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');

    res.status(200).json({
        status: "success",
        data: {
            uzivatel: {
                id: req.uzivatel.id,
                jmeno: req.uzivatel.jmeno,
                prijmeni: req.uzivatel.prijmeni,
                email: req.uzivatel.email,
                role: req.uzivatel.role,
            },
        },
    });
};

const checkEmail = async (req, res) => {
    const { email } = req.body;

    const uzivatel = await prisma.uzivatel.findUnique({
        where: { email: email },
        select: {
            id: true,
            emailOveren: true,
            createdAt: true
        }
    });

    if (uzivatel) {
        if (uzivatel.emailOveren) {
            return res.json({ available: false, message: "E-mail je již registrován." });
        } else {
            const dvacetCtyriHodin = 24 * 60 * 60 * 1000;
            const vekUctu = Date.now() - uzivatel.createdAt.getTime();
            if (vekUctu < dvacetCtyriHodin) {
                return res.json({ available: false, message: "E-mail čeká na ověření." });
            }
        }
    }
    return res.json({ available: true });
};

const vyzadovatResetHesla = async (req, res) => {
    const { email } = req.body;

    const uzivatel = await prisma.uzivatel.findUnique({
        where: { email: email.toLowerCase() }
    });

    if (!uzivatel) {
        return res.status(404).json({ 
            errors: { email: "Uživatel s tímto e-mailem v systému neexistuje." } 
        });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpirace = new Date(Date.now() + 3600000);

    await prisma.uzivatel.update({
        where: { id: uzivatel.id },
        data: { resetToken, resetTokenExpirace }
    });

    await posliResetHeslaEmail(uzivatel.email, resetToken);

    res.status(200).json({ 
        status: "success", 
        message: "Instrukce pro obnovu hesla byly odeslány na váš e-mail." 
    });
};

const resetHeslo = async (req, res) => {
    const { token, heslo } = req.body; 

    const uzivatel = await prisma.uzivatel.findUnique({
        where: { resetToken: token }
    });

    if (!uzivatel) {
        return res.status(400).json({ 
            error: "Neplatný nebo již použitý odkaz pro obnovu hesla." 
        });
    }

    if (!uzivatel.resetTokenExpirace || uzivatel.resetTokenExpirace < new Date()) {
        return res.status(400).json({ 
            error: "Odkaz pro obnovu hesla vypršel. Požádejte prosím o nový." 
        });
    }

    const jeStejneJakoStare = await bcrypt.compare(heslo, uzivatel.heslo);
    if (jeStejneJakoStare) {
        return res.status(400).json({ 
            errors: { heslo: "Nové heslo nemůže být stejné jako vaše současné heslo." } 
        });
    }

    const hashedPassword = await bcrypt.hash(heslo, 10);

    await prisma.uzivatel.update({
        where: { id: uzivatel.id },
        data: {
            heslo: hashedPassword,
            resetToken: null,
            resetTokenExpirace: null
        }
    });

    res.status(200).json({ 
        status: "success", 
        message: "Heslo bylo úspěšně změněno. Nyní se můžete přihlásit." 
    });
};

const upravitProfil = async (req, res) => {
    const userId = req.uzivatel.id;
    const { jmeno, prijmeni, email } = req.body;

    if (email !== req.uzivatel.email) {
        const existujici = await prisma.uzivatel.findUnique({
            where: { email },
            select: { id: true }
        });

        if (existujici && existujici.id !== userId) {
            return res.status(400).json({
                errors: { email: "Tento e-mail již používá jiný účet." }
            });
        }
    }

    const aktualizovany = await prisma.uzivatel.update({
        where: { id: userId },
        data: { jmeno, prijmeni, email },
        select: {
            id: true,
            jmeno: true,
            prijmeni: true,
            email: true,
            role: true
        }
    });

    res.status(200).json({
        status: "success",
        data: { uzivatel: aktualizovany }
    });
};

const zmenitHeslo = async (req, res) => {
    const userId = req.uzivatel.id;
    const { stareHeslo, noveHeslo } = req.body;

    const jeSpravne = await bcrypt.compare(stareHeslo, req.uzivatel.heslo);
    if (!jeSpravne) {
        return res.status(400).json({
            errors: { stareHeslo: "Zadané současné heslo není správné." }
        });
    }

    const jeStejne = await bcrypt.compare(noveHeslo, req.uzivatel.heslo);
    if (jeStejne) {
        return res.status(400).json({
            errors: { noveHeslo: "Nové heslo nesmí být stejné jako současné." }
        });
    }

    const hashedPassword = await bcrypt.hash(noveHeslo, 10);

    await prisma.uzivatel.update({
        where: { id: userId },
        data: { heslo: hashedPassword }
    });

    res.status(200).json({
        status: "success",
        message: "Heslo bylo úspěšně změněno."
    });
};

const smazatUcet = async (req, res) => {
    const userId = req.uzivatel.id;

    await prisma.uzivatel.delete({
        where: { id: userId }
    });

    res.clearCookie('jwt', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax'
    });

    res.status(200).json({ 
        status: "success", 
        message: "Váš účet byl úspěšně smazán." 
    });
};

export {
    register,
    login,
    logout,
    getMe,
    overitEmail,
    checkEmail,
    vyzadovatResetHesla,
    resetHeslo,
    upravitProfil,
    zmenitHeslo,
    smazatUcet
};