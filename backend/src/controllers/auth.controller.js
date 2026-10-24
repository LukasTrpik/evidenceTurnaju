import {prisma} from "../config/db.js";
import bcrypt, { genSalt, hash } from "bcryptjs";
import { generateToken } from "../utils/generateJWT.js"
import crypto from "crypto";
import { posliOverovaciEmail } from "../utils/sendEmail.js";

const register = async (req, res) => {
    const { jmeno, email, heslo, hesloZnovu, kodUcitele } = req.body;

    const alreadyExists = await prisma.uzivatel.findUnique({
        where: { email: email },
    });

    
    if (heslo !== hesloZnovu) {
        return res.status(400).json({
            error: "Hesla se neshodují"
        });
    }

let roleUzivatele = "UZIVATEL";

if (kodUcitele) {
    const platnyKod = await prisma.registracniKod.findUnique({
        where: { kod: kodUcitele }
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
            email,
            heslo: hashedPassword,
            role: roleUzivatele,
            overovaciToken,
            
        },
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
            user: { id: user.id, jmeno: user.jmeno, email: user.email },
        },
    });
};

const overitEmail = async (req, res) => {
    const { token } = req.params;

    const uzivatel = await prisma.uzivatel.findUnique({
        where: { overovaciToken: token },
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
    res.status(200).json({
        status: "success",
        data: {
            uzivatel: {
                id: req.uzivatel.id,
                jmeno: req.uzivatel.jmeno,
                email: req.uzivatel.email,
                role: req.uzivatel.role,
            },
        },
    });
};

const checkEmail = async (req, res) => {
    const { email } = req.body;

    if (!email) {
        return res.status(400).json({ error: "E-mail je povinný" });
    }

    try {
        const uzivatel = await prisma.uzivatel.findUnique({
            where: { email: email },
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
    } catch (error) {
        console.error("Chyba DB:", error); 
        return res.status(500).json({ error: "Chyba serveru při kontrole e-mailu." });
    }
};

export {register, login, logout, getMe, overitEmail, checkEmail};
