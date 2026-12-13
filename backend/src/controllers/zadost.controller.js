import { prisma } from "../config/db.js";
import crypto from 'crypto';

const vytvoritZadost = async (req, res) => {
    const { zprava } = req.body;
    const uzivatelId = req.uzivatel.id;
    const celeJmenoUzivatele = req.uzivatel.prijmeni 
        ? `${req.uzivatel.jmeno} ${req.uzivatel.prijmeni}` 
        : req.uzivatel.jmeno;

    const existujiciZadost = await prisma.zadostUcitel.findFirst({
        where: {
            uzivatelId: uzivatelId,
            stav: "PROBIHA",
        },
        select: { id: true }
    });

    if (existujiciZadost) {
        return res.status(409).json({
            error: "Už jste poslal žádost o roli učitele, čekejte na schválení",
        });
    }

  
    const vytvorenaZadost = await prisma.zadostUcitel.create({
        data: {
            uzivatelId,
            zprava,
        },
        select: {
            id: true,
            zprava: true,
            stav: true,
            createdAt: true
        }
    });

   
    const admini = await prisma.uzivatel.findMany({
        where: { role: "ADMIN" },
        select: { id: true },
    });

    const notifikace = await prisma.notifikace.createMany({
        data: admini.map(admin => ({
            uzivatelId: admin.id,
            typ: "UCITEL_ZADOST",
            zprava: `Uživatel ${celeJmenoUzivatele} vytvořil novou žádost o roli učitele.`,
            prectena: false,
        })),
    });

    return res.status(201).json({
        result: "success",
        data: { 
            zadost: vytvorenaZadost,
            notifikace: notifikace
        },
    });
};

const getZadosti = async (req, res) => {
    const zadosti = await prisma.zadostUcitel.findMany({
        orderBy: {
            createdAt: "desc"
        },
        select: {
            id: true,
            zprava: true,
            stav: true,
            createdAt: true,
            vyrizeno: true,
            uzivatel: {
                select: {
                    jmeno: true,
                    prijmeni: true, 
                    email: true,
                },
            },
        },
    });

    return res.status(200).json({
        result: "success",
        data: { zadosti },
    });
};

const schvalitZadost = async (req, res) => {
    const zadost = await prisma.zadostUcitel.findUnique({
        where: { id: req.params.id },
        select: { id: true, uzivatelId: true, stav: true }
    });

    if (!zadost) {
        return res.status(404).json({
            error: "Žádost nebyla nalezena",
        });
    }

    const updateStav = await prisma.zadostUcitel.update({
        where: { id: req.params.id },
        data: {
            stav: "PRIJMUTA",
            vyrizeno: new Date(),
        },
        select: { id: true, stav: true, vyrizeno: true }
    });

    const updateRole = await prisma.uzivatel.update({
        where: { id: zadost.uzivatelId },
        data: { role: "UCITEL" },
        select: { id: true, role: true }
    });

    const notifikace = await prisma.notifikace.create({
        data: {
            uzivatelId: zadost.uzivatelId,
            typ: "UCITEL_SCHVALEN",
            zprava: "Vaše žádost o roli učitele byla schválena."
        },
        select: { id: true, zprava: true }
    });

    return res.status(200).json({
        result: "success",
        data: {
            zadost: updateStav,
            uzivatel: updateRole,
            notifikace: notifikace,
        },
    });
};

const zamitnoutZadost = async (req, res) => {
    const zadost = await prisma.zadostUcitel.findUnique({
        where: { id: req.params.id },
        select: { id: true, uzivatelId: true }
    });

    if (!zadost) {
        return res.status(404).json({
            error: "Žádost nebyla nalezena",
        });
    }

    const updateStav = await prisma.zadostUcitel.update({
        where: { id: req.params.id },
        data: {
            stav: "ODMITNUTA",
            vyrizeno: new Date(),
        },
        select: { id: true, stav: true, vyrizeno: true }
    });

    const notifikace = await prisma.notifikace.create({
        data: {
            uzivatelId: zadost.uzivatelId,
            typ: "UCITEL_ZAMITNUT",
            zprava: "Vaše žádost o roli učitele byla zamítnuta."
        },
        select: { id: true, zprava: true }
    });

    return res.status(200).json({
        result: "success",
        data: {
            zadost: updateStav,
            notifikace: notifikace,
        },
    });
};

const smazatZadost = async (req, res) => {
    const { id } = req.params;

    await prisma.zadostUcitel.deleteMany({
        where: { id }
    });

    res.status(200).json({ 
        status: "success", 
        message: "Žádost byla úspěšně smazána." 
    });
};



const getNotifikace = async (req, res) => {
    const notifikace = await prisma.notifikace.findMany({
        where: { uzivatelId: req.uzivatel.id },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
            id: true,
            typ: true,
            zprava: true,
            prectena: true,
            createdAt: true
        }
    });

    res.status(200).json({
        status: "success",
        data: { notifikace }
    });
};

const smazatNotifikaci = async (req, res) => {
    const { id } = req.params;

    await prisma.notifikace.delete({
        where: { id }
    });

    res.status(200).json({ 
        status: "success", 
        message: "Notifikace byla úspěšně smazána." 
    });
};

const oznacNotifikaciJakoPrectenou = async (req, res) => {
    const { id } = req.params;

    const notifikace = await prisma.notifikace.findFirst({
        where: {
            id: id,
            uzivatelId: req.uzivatel.id
        },
        select: { id: true }
    });

    if (!notifikace) {
        return res.status(404).json({
            status: "error",
            message: "Notifikace nebyla nalezena."
        });
    }

    await prisma.notifikace.update({
        where: { id: id },
        data: { prectena: true },
        select: { id: true }
    });

    res.status(200).json({
        status: "success",
        message: "Notifikace byla označena jako přečtená."
    });
};

const vygenerujKod = async (req, res) => {
    const novyKod = crypto.randomBytes(4).toString("hex").toUpperCase(); 

    const ulozenyKod = await prisma.registracniKod.create({
        data: { kod: novyKod },
        select: { kod: true }
    });

    res.status(201).json({ status: "success", kod: ulozenyKod.kod });
};

const getKody = async (req, res) => {
    const kody = await prisma.registracniKod.findMany({
        where: { pouzito: false },
        orderBy: { createdAt: "desc" },
        select: {
            id: true,
            kod: true,
            createdAt: true
        }
    });

    res.status(200).json({
        status: "success",
        data: { kody }
    });
};


const smazatKod = async (req, res) => {
    const { id } = req.params;

    await prisma.registracniKod.deleteMany({
        where: { id }
    });

    res.status(200).json({ 
        status: "success", 
        message: "Kód byl úspěšně smazán" 
    });
};

const getSpravovaniUzivatele = async (req, res) => {
    const hledat = req.query.hledat?.trim();

    const wherePodminka = hledat
        ? {
            OR: [
                { email: { contains: hledat, mode: "insensitive" } },
                { prijmeni: { contains: hledat, mode: "insensitive" } },
                { jmeno: { contains: hledat, mode: "insensitive" } },
            ],
        }
        : {
            role: { in: ["ADMIN", "UCITEL"] },
        };

    const uzivatele = await prisma.uzivatel.findMany({
        where: wherePodminka,
        orderBy: [{ role: "asc" }, { prijmeni: "asc" }],
        take: 30,
        select: {
            id: true,
            jmeno: true,
            prijmeni: true,
            email: true,
            role: true,
        },
    });

    return res.status(200).json({
        status: "success",
        data: { uzivatele },
    });
};

const zmenitRoliUzivatele = async (req, res) => {
    const { id } = req.params;
    const { role } = req.body;

    if (id === req.uzivatel.id && role !== "ADMIN") {
        return res.status(400).json({
            error: "Nemůžete odebrat roli administrátora sám sobě.",
        });
    }

    const existujici = await prisma.uzivatel.findUnique({
        where: { id },
        select: { id: true },
    });

    if (!existujici) {
        return res.status(404).json({
            error: "Uživatel nebyl nalezen.",
        });
    }

    const upraveny = await prisma.uzivatel.update({
        where: { id },
        data: { role },
        select: {
            id: true,
            jmeno: true,
            prijmeni: true,
            email: true,
            role: true,
        },
    });

    return res.status(200).json({
        status: "success",
        data: { uzivatel: upraveny },
    });
};


export {vytvoritZadost, getZadosti, schvalitZadost, zamitnoutZadost, getNotifikace, oznacNotifikaciJakoPrectenou, vygenerujKod, getKody, smazatZadost, smazatKod, smazatNotifikaci, getSpravovaniUzivatele, zmenitRoliUzivatele};