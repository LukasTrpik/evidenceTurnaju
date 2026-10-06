import {prisma} from "../config/db.js";
import bcrypt, { genSalt, hash } from "bcryptjs";
import { generateToken } from "../utils/generateJWT.js"
import crypto from "crypto";
import { posliOverovaciEmail } from "../utils/sendEmail.js";

const register = async (req, res) => {
    const { jmeno, email, heslo } = req.body;

    const alreadyExists = await prisma.uzivatel.findUnique({
        where: { email: email },
    });

    if (alreadyExists) {
        return res.status(400).json({ error: "Uživatel už existuje" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(heslo, salt);
    const overovaciToken = crypto.randomBytes(32).toString("hex");

    const user = await prisma.uzivatel.create({
        data: {
            jmeno,
            email,
            heslo: hashedPassword,
            overovaciToken,
        },
    });

    await posliOverovaciEmail(email, overovaciToken);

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

export {register, login, logout, getMe, overitEmail};
