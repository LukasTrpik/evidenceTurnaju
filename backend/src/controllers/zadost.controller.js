import { prisma } from "../config/db.js";

const vytvoritZadost = async (req, res) => {
    const { zprava, kod } = req.body;
    const uzivatelId = req.uzivatel.id;

    if (!kod) {
        return res.status(400).json({
            error: "Zadejte kód pro žádost o roli učitele",
        });
    }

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

    const kodUcitel = await prisma.kodUcitel.findUnique({
        where: {
            kod: kod.trim().toUpperCase(),
        },
    });

    if (!kodUcitel) {
        return res.status(400).json({
            error: "Neplatný kód pro žádost o roli učitele",
        });
    }

    if (kodUcitel.pouzity) {
        return res.status(400).json({
            error: "Tento kód již byl použit",
        });
    }

    const vysledek = await prisma.$transaction(async (tx) => {

    const zadost = await tx.zadostUcitel.create({
        data: {
            uzivatelId,
            zprava,
        },
    });

    const pouzityKod = await tx.kodUcitel.updateMany({
        where: {
            id: kodUcitel.id,
            pouzity: false,
        },
        data: {
            pouzity: true,
            pouzilUzivatelId: uzivatelId,
            pouzitV: new Date(),
        },
    });

    if (pouzityKod.count === 0) {
        throw new Error("Kód již byl použit");
    }

    return {
        zadost,
        pouzityKod,
    };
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
            zadost: vysledek.zadost,
            notifikace,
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

export { vytvoritZadost, getZadosti, schvalitZadost, zamitnoutZadost, getNotifikace, oznacNotifikaciJakoPrectenou };