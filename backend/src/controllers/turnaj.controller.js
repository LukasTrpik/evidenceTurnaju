import { prisma } from "../config/db.js";
import { jePocetPlatny, vygenerujPlayoff } from "./playoff.helpers.controller.js";
import { Sport } from "@prisma/client";

const createTurnaj = async (req, res) => {
    const {
        nazev, sport, lokace, datum, typ,
        hratOTretiMisto, pocetSkupin, pocetPostupujicich, tymy,
    } = req.body;

    if (tymy.length < 2) {
        return res.status(400).json({ error: "V turnaji musí být alespoň dva týmy" });
    }

    if (typ === "PLAYOFF") {
        if (!jePocetPlatny(tymy.length)) {
            return res.status(400).json({
                error: "U typu Playoff musí být počet týmů mocnina dvou (2, 4, 8, 16...)",
            });
        }
    }

    if (typ === "SKUPINY_PLAYOFF") {
        if (pocetSkupin <= 0) {
            return res.status(400).json({ error: "Turnaj musí mít alespoň jednu skupinu" });
        }
        if (pocetSkupin > tymy.length) {
            return res.status(400).json({ error: "Počet týmů musí být větší než počet skupin" });
        }
        if (tymy.length % pocetSkupin !== 0) {
            return res.status(400).json({ error: "Počet týmů musí být dělitelný počtem skupin" });
        }

        const celkemPostupuje = pocetSkupin * pocetPostupujicich;
        if (!jePocetPlatny(celkemPostupuje)) {
            return res.status(400).json({
                error: `Počet postupujících (${celkemPostupuje}) musí být mocnina dvou (2, 4, 8...) pro sestavení playoff`,
            });
        }
    }

    const turnaj = await prisma.turnaj.create({
        data: {
            nazev, sport: sport, lokace, datum, typ, hratOTretiMisto,
            pocetSkupin, pocetPostupujicich,
            ucitelId: req.uzivatel.id,
            tymy: {
                create: tymy.map((tym) => ({
                    nazev: tym.nazev,
                    trida: tym.trida,
                    soupiska: {
                        create: tym.soupiska.map((hrac) => ({
                            jmeno: hrac.jmeno,
                            prijmeni: hrac.prijmeni,
                            cislo: hrac.cislo,
                        })),
                    },
                })),
            },
        },
        include: { tymy: { include: { soupiska: true } } },
    });

    if (typ === "SKUPINY_PLAYOFF") {
        const skupinovaFaze = await prisma.turnajFaze.create({
            data: { turnajId: turnaj.id, typ: "SKUPINOVA", poradi: 1 },
        });

        const skupiny = [];
        for (let index = 0; index < pocetSkupin; index++) {
            const vytvorenaSkupina = await prisma.skupiny.create({
                data: {
                    fazeId: skupinovaFaze.id,
                    nazev: "Skupina " + String.fromCharCode(65 + index),
                },
            });
            skupiny.push(vytvorenaSkupina);
        }

        const zamichaneTymy = [...turnaj.tymy];
        zamichaneTymy.sort(() => Math.random() - 0.5);

        const tymuNaSkupinu = zamichaneTymy.length / pocetSkupin;

        for (let index = 0; index < skupiny.length; index++) {
            const start = index * tymuNaSkupinu;
            const end = start + tymuNaSkupinu;
            const tymyProSkupinu = zamichaneTymy.slice(start, end);

            for (const tym of tymyProSkupinu) {
                await prisma.skupinyTymy.create({
                    data: { skupinaId: skupiny[index].id, tymId: tym.id },
                });
            }

          const tymyVeSkupine = await prisma.skupinyTymy.findMany({
                where: { skupinaId: skupiny[index].id },
                include: { tym: true },
            });

         
            const n = tymyVeSkupine.length;
            let teamIds = tymyVeSkupine.map(t => t.tymId);

          
            if (n % 2 !== 0) {
                teamIds.push(null); 
            }

            const pocetTymuProLos = teamIds.length;
            const pocetKol = pocetTymuProLos - 1;
            const zapasuNaKolo = pocetTymuProLos / 2;

            const rozlosovaneZapasy = [];

         
            for (let kolo = 0; kolo < pocetKol; kolo++) {
                for (let i = 0; i < zapasuNaKolo; i++) {
                    const domaciId = teamIds[i];
                    const hosteId = teamIds[pocetTymuProLos - 1 - i];

                 
                    if (domaciId !== null && hosteId !== null) {
                     
                        const isEvenRound = kolo % 2 === 0;
                        const tym1Id = isEvenRound ? domaciId : hosteId;
                        const tym2Id = isEvenRound ? hosteId : domaciId;

                        rozlosovaneZapasy.push({
                            fazeId: skupinovaFaze.id,
                            skupinyId: skupiny[index].id,
                            tym1Id: tym1Id,
                            tym2Id: tym2Id,
                            
                        });
                    }
                }

              
                teamIds.splice(1, 0, teamIds.pop());
            }

         
            for (const zapas of rozlosovaneZapasy) {
                await prisma.zapasy.create({ data: zapas });
            }
        }
    }

    if (typ === "PLAYOFF") {
        const zamichaneTymy = [...turnaj.tymy];
        zamichaneTymy.sort(() => Math.random() - 0.5);

        const tymyJakoPostupujici = zamichaneTymy.map((tym) => ({
            tymId: tym.id,
            nazev: tym.nazev,
        }));

        await vygenerujPlayoff(turnaj.id, [tymyJakoPostupujici]);
    }

    res.status(201).json({ status: "success", data: { turnaj } });
};


const getVsechnyTurnaje = async (req, res) => {
    const turnaje = await prisma.turnaj.findMany({
        orderBy: { createdAt: "desc" },
        include: {
        _count: {
            select: { tymy: true }
        }
    }
    });
    res.status(200).json({ status: "success", data: { turnaje } });
};

const getSporty = async (req, res) =>{
res.status(200).json({
    status: "success",
    data: {sporty: Object.values(Sport)},
});

};

const getTurnajDetail = async (req, res) => {
    const turnaj = await prisma.turnaj.findUnique({
        where: { id: req.params.id },
        include: {
            tymy: { include: { soupiska: true } },
            faze: {
                orderBy: { poradi: "asc" },
                include: {
                    skupiny: true,
                    zapasy: { include: { tym1: true, tym2: true, sety: true } },
                },
            },
        },
    });

    if (!turnaj) {
        return res.status(404).json({ error: "Turnaj nebyl nalezen" });
    }

    res.status(200).json({ status: "success", data: { turnaj } });
};

const zahajitTurnaj = async (req, res)=>{
    const turnaj = await prisma.turnaj.update({
         where: { id: req.params.id },
         data: {
                stav: "PROBIHA"
            }
    });


     if (!turnaj) {
        return res.status(404).json({ error: "Turnaj nebyl nalezen" });
    }

    res.status(200).json({ status: "success", data: { turnaj } });
};

const ukoncitTurnaj = async (req, res)=>{
    const turnaj = await prisma.turnaj.update({
         where: { id: req.params.id },
        data: {
                stav: "DOKONCENO"
            }
    });

     if (!turnaj) {
        return res.status(404).json({ error: "Turnaj nebyl nalezen" });
    }

    res.status(200).json({ status: "success", data: { turnaj } });
}

const smazatTurnaj = async (req, res) =>{
    const turnaj = await prisma.turnaj.delete({
         where: { id: req.params.id },
    });

     if (!turnaj) {
        return res.status(404).json({ error: "Turnaj nebyl nalezen" });
    }

    res.status(200).json({ status: "success", data: { turnaj } });
}




export { createTurnaj, getVsechnyTurnaje, getTurnajDetail, getSporty, zahajitTurnaj, ukoncitTurnaj, smazatTurnaj};