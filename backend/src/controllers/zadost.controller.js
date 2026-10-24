import { prisma } from "../config/db.js";
import crypto from 'crypto';

const vytvoritZadost = async (req, res) => {
    const { zprava } = req.body;
    const uzivatelId = req.uzivatel.id;

    const existujiciZadost = await prisma.zadostUcitel.findFirst({
        where: {
            uzivatelId: uzivatelId,
            stav: "PROBIHA",
        },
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
    });

const admini = await prisma.uzivatel.findMany({
    where: {
        role: "ADMIN",
    },
    select: {
        id: true,
    },
});

const notifikace = await prisma.notifikace.createMany({
    data: admini.map(admin => ({
        uzivatelId: admin.id,
        typ: "UCITEL_ZADOST",
        zprava: `Uživatel ${req.uzivatel.jmeno} vytvořil novou žádost o roli učitele.`,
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
        include: {
            uzivatel: {
                select: {
                    jmeno: true,
                    email: true,
                },
            },
        },
        orderBy: {
            createdAt: "desc"
        },
    });

    return res.status(200).json({
        result: "success",
        data: { zadosti },
    });
};

const schvalitZadost = async (req, res) => {
    const zadost = await prisma.zadostUcitel.findUnique({
        where: {
            id: req.params.id,
        },
    });

    if (!zadost) {
        return res.status(404).json({
            error: "Žádost nebyla nalezena",
        });
    }

    const updateStav = await prisma.zadostUcitel.update({
        where: {
            id: req.params.id,
        },
        data: {
            stav: "PRIJMUTA",
            vyrizeno: new Date(),
        },
    });

    const updateRole = await prisma.uzivatel.update({
        where: {
            id: zadost.uzivatelId,
        },
        data: {
            role: "UCITEL",
        },
    });

   const notifikace = await prisma.notifikace.create({
    data: {
        uzivatelId: zadost.uzivatelId,
        typ: "UCITEL_SCHVALEN",
        zprava: "Vaše žádost o roli učitele byla schválena."
    }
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
        where: {
            id: req.params.id,
        },
    });

    if (!zadost) {
        return res.status(404).json({
            error: "Žádost nebyla nalezena",
        });
    }

    const updateStav = await prisma.zadostUcitel.update({
        where: {
            id: req.params.id,
        },
        data: {
            stav: "ODMITNUTA",
            vyrizeno: new Date(),
        },
    });

    const notifikace = await prisma.notifikace.create({
    data: {
        uzivatelId: zadost.uzivatelId,
        typ: "UCITEL_ZAMITNUT",
        zprava: "Vaše žádost o roli učitele byla zamítnuta."
    }
});

    return res.status(200).json({
        result: "success",
        data: {
            zadost: updateStav,
            notifikace: notifikace,
        },
    });
};

const getNotifikace = async (req, res) => {

    const notifikace = await prisma.notifikace.findMany({
        where: {
            uzivatelId: req.uzivatel.id
        },
        orderBy: {
            createdAt: "desc"
        },
        take: 20
    });

    res.status(200).json({
        status: "success",
        data: {
            notifikace
        }
    });
};

const oznacNotifikaciJakoPrectenou = async (req, res) => {
    try {

        const { id } = req.params;

        const notifikace = await prisma.notifikace.findFirst({
            where: {
                id: id,
                uzivatelId: req.uzivatel.id
            }
        });

        if (!notifikace) {
            return res.status(404).json({
                status: "error",
                message: "Notifikace nebyla nalezena."
            });
        }

        await prisma.notifikace.update({
            where: {
                id: id
            },
            data: {
                prectena: true
            }
        });

        res.status(200).json({
            status: "success",
            message: "Notifikace byla označena jako přečtená."
        });

    } catch (error) {

        console.error(
            "Chyba při označování notifikace:",
            error
        );

        res.status(500).json({
            status: "error",
            message: "Nepodařilo se označit notifikaci."
        });
    }
};

const vygenerujKod = async (req, res) => {
    const novyKod = crypto.randomBytes(4).toString("hex").toUpperCase(); 

    const ulozenyKod = await prisma.registracniKod.create({
        data: { kod: novyKod }
    });

    res.status(201).json({ status: "success", kod: ulozenyKod.kod });
};

const getKody = async (req, res) => {
    try {
        const kody = await prisma.registracniKod.findMany({
            where: {
                pouzito: false
            },
            orderBy: {
                createdAt: "desc"
            },
        });

        res.status(200).json({
            status: "success",
            data: {
                kody
            }
        });
    } catch (error) {
        console.error("Chyba při načítání kódů:", error);
        res.status(500).json({ error: "Nepodařilo se načíst registrační kódy." });
    }
};


export { vytvoritZadost, getZadosti, schvalitZadost, zamitnoutZadost, getNotifikace, oznacNotifikaciJakoPrectenou, vygenerujKod, getKody};