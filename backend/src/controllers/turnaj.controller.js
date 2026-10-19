import { prisma } from "../config/db.js";
import { jePocetPlatny, vygenerujPlayoff } from "./playoff.helpers.controller.js";
import { Sport } from "@prisma/client";

const validujTurnaj = ({ typ, tymy, pocetSkupin, pocetPostupujicich }) => {
    if (!Array.isArray(tymy) || tymy.length < 2) {
        return "V turnaji musí být alespoň dva týmy";
    }
 
    for (const tym of tymy) {
        if (!tym || typeof tym.nazev !== "string" || !tym.nazev.trim()) {
            return "Každý tým musí mít název";
        }
 
        for (const hrac of tym.soupiska || []) {
            if (!hrac || typeof hrac.jmeno !== "string" || !hrac.jmeno.trim() || typeof hrac.prijmeni !== "string" || !hrac.prijmeni.trim()) {
                return `Každý hráč týmu ${tym.nazev} musí mít jméno i příjmení`;
            }
        }
    }
 
    if (typ === "PLAYOFF") {
        if (!jePocetPlatny(tymy.length)) {
            return "U typu Playoff musí být počet týmů mocnina dvou (2, 4, 8, 16...)";
        }
    }
 
    if (typ === "SKUPINY_PLAYOFF") {
        if (!Number.isInteger(pocetSkupin) || pocetSkupin <= 0) {
            return "Turnaj musí mít alespoň jednu skupinu";
        }
        if (pocetSkupin > tymy.length) {
            return "Počet týmů musí být větší než počet skupin";
        }
        if (tymy.length % pocetSkupin !== 0) {
            return "Počet týmů musí být dělitelný počtem skupin";
        }
 
        const tymuNaSkupinu = tymy.length / pocetSkupin;
        if (!Number.isInteger(pocetPostupujicich) || pocetPostupujicich < 1 || pocetPostupujicich > tymuNaSkupinu) {
            return `Z jedné skupiny může postoupit 1 až ${tymuNaSkupinu} týmů`;
        }
 
        const celkemPostupuje = pocetSkupin * pocetPostupujicich;
        if (!jePocetPlatny(celkemPostupuje)) {
            return `Počet postupujících (${celkemPostupuje}) musí být mocnina dvou (2, 4, 8...) pro sestavení playoff`;
        }
    }
 
    return null;
};

const validujZaklad = ({ nazev, sport, datum }) => {
    if (typeof nazev !== "string" || !nazev.trim()) {
        return "Název turnaje nesmí být prázdný";
    }
    if (!Object.values(Sport).includes(sport)) {
        return "Neplatný sport";
    }
    if (!datum || Number.isNaN(new Date(datum).getTime())) {
        return "Neplatné datum";
    }
    return null;
};

const sestavTymyData = (tymy) => tymy.map((tym) => ({
    nazev: tym.nazev.trim(),
    trida: tym.trida?.trim() || null,
    soupiska: {
        create: (tym.soupiska || []).map((hrac) => ({
            jmeno: hrac.jmeno.trim(),
            prijmeni: hrac.prijmeni.trim(),
            cislo: hrac.cislo ?? null,
        })),
    },
}));

const vygenerujRozpis = async (turnaj) => {
    const pocetSkupin = turnaj.pocetSkupin;
 
    if (turnaj.typ === "SKUPINY_PLAYOFF") {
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
 
    if (turnaj.typ === "PLAYOFF") {
        const zamichaneTymy = [...turnaj.tymy];
        zamichaneTymy.sort(() => Math.random() - 0.5);
 
        const tymyJakoPostupujici = zamichaneTymy.map((tym) => ({
            tymId: tym.id,
            nazev: tym.nazev,
        }));
 
        await vygenerujPlayoff(turnaj.id, [tymyJakoPostupujici]);
    }
};

const createTurnaj = async (req, res) => {
    const {
        nazev, sport, lokace, datum, typ,
        hratOTretiMisto, pocetSkupin, pocetPostupujicich, tymy,
    } = req.body;
 
    const chyba = validujTurnaj({ typ, tymy, pocetSkupin, pocetPostupujicich });
    if (chyba) {
        return res.status(400).json({ error: chyba });
    }
 
    const turnaj = await prisma.turnaj.create({
        data: {
            nazev, sport: sport, lokace, datum, typ, hratOTretiMisto,
            pocetSkupin, pocetPostupujicich,
            ucitelId: req.uzivatel.id,
            tymy: { create: sestavTymyData(tymy) },
        },
        include: { tymy: { include: { soupiska: true } } },
    });
 
    await vygenerujRozpis(turnaj);
 
    res.status(201).json({ status: "success", data: { turnaj } });
};
 

 
const upravitTurnaj = async (req, res) => {
    try {
        const turnaj = await prisma.turnaj.findUnique({ where: { id: req.params.id } });
 
        if (!turnaj) {
            return res.status(404).json({ error: "Turnaj nebyl nalezen" });
        }
 
        if (req.uzivatel.role !== "ADMIN" && turnaj.ucitelId !== req.uzivatel.id) {
            return res.status(403).json({ error: "Nemáš oprávnění upravovat tento turnaj" });
        }
 
        const zacalyZapasy = await prisma.zapasy.count({
            where: { faze: { turnajId: turnaj.id }, stav: { not: "PRIPRAVENO" } },
        });
 
        if (turnaj.stav !== "PRIPRAVUJE_SE" || zacalyZapasy > 0) {
            return res.status(400).json({ error: "Turnaj už začal nebo skončil, upravit ho nejde" });
        }
 
        const { nazev, sport, lokace, datum, hratOTretiMisto, pocetSkupin, pocetPostupujicich, tymy } = req.body;
        const typ = turnaj.typ;
 
        const chyba = validujZaklad({ nazev, sport, datum }) || validujTurnaj({ typ, tymy, pocetSkupin, pocetPostupujicich });
        if (chyba) {
            return res.status(400).json({ error: chyba });
        }
 
        const jeSkupiny = typ === "SKUPINY_PLAYOFF";
 
      
        const upraveny = await prisma.$transaction(async (tx) => {
            await tx.zdrojZapasu.deleteMany({
                where: {
                    OR: [
                        { cilovyZapas: { faze: { turnajId: turnaj.id } } },
                        { zdrojovyZapas: { faze: { turnajId: turnaj.id } } },
                    ],
                },
            });
            await tx.turnajFaze.deleteMany({ where: { turnajId: turnaj.id } });
            await tx.turnajTymy.deleteMany({ where: { turnajId: turnaj.id } });
 
            return tx.turnaj.update({
                where: { id: turnaj.id },
                data: {
                    nazev: nazev.trim(),
                    sport,
                    lokace: lokace?.trim() || null,
                    datum: new Date(datum),
                    hratOTretiMisto: hratOTretiMisto ?? turnaj.hratOTretiMisto,
                    pocetSkupin: jeSkupiny ? pocetSkupin : null,
                    pocetPostupujicich: jeSkupiny ? pocetPostupujicich : null,
                    tymy: { create: sestavTymyData(tymy) },
                },
                include: { tymy: { include: { soupiska: true } } },
            });
        }, { timeout: 15000 });
 
      
        await vygenerujRozpis(upraveny);
 
        res.status(200).json({ status: "success", data: { turnaj: upraveny } });
    } catch (error) {
        console.error("Chyba při úpravě turnaje:", error);
        res.status(500).json({ error: "Interní chyba serveru" });
    }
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
 
const getSporty = async (req, res) => {
    res.status(200).json({
        status: "success",
        data: { sporty: Object.values(Sport) },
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
 

 
const zahajitTurnaj = async (req, res) => {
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
 
const ukoncitTurnaj = async (req, res) => {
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
};
 
const smazatTurnaj = async (req, res) => {
    try {
        const turnajId = req.params.id;

        const existujiciTurnaj = await prisma.turnaj.findUnique({
            where: { id: turnajId }
        });

        if (!existujiciTurnaj) {
            return res.status(404).json({ error: "Turnaj nebyl nalezen" });
        }

      
        if (existujiciTurnaj.vitezTymId) {
            await prisma.turnaj.update({
                where: { id: turnajId },
                data: { vitezTymId: null }
            });
        }

  
        await prisma.$transaction(async (tx) => {
            
       
            const fazeTurnaje = await tx.turnajFaze.findMany({ where: { turnajId } });
            const fazeIds = fazeTurnaje.map(f => f.id);

            if (fazeIds.length > 0) {
                
                const zapasy = await tx.zapasy.findMany({ where: { fazeId: { in: fazeIds } } });
                const zapasIds = zapasy.map(z => z.id);

                if (zapasIds.length > 0) {
                  
                    await tx.zdrojZapasu.deleteMany({
                        where: { 
                            OR: [
                                { cilovyZapasId: { in: zapasIds } }, 
                                { zdrojovyZapasId: { in: zapasIds } }
                            ] 
                        }
                    });
                    
             
                    await tx.sety.deleteMany({ where: { zapasId: { in: zapasIds } } });
                }
                
                
                await tx.zapasy.deleteMany({ where: { fazeId: { in: fazeIds } } });

             
                const skupiny = await tx.skupiny.findMany({ where: { fazeId: { in: fazeIds } } });
                const skupinyIds = skupiny.map(s => s.id);
                
                if (skupinyIds.length > 0) {
                    await tx.skupinyTymy.deleteMany({ where: { skupinaId: { in: skupinyIds } } });
                    await tx.skupiny.deleteMany({ where: { fazeId: { in: fazeIds } } });
                }

                
                await tx.turnajFaze.deleteMany({ where: { turnajId } });
            }

            const tymy = await tx.turnajTymy.findMany({ where: { turnajId } });
            const tymyIds = tymy.map(t => t.id);
            
            if (tymyIds.length > 0) {
                await tx.soupiska.deleteMany({ where: { turnajTymId: { in: tymyIds } } });
                await tx.turnajTymy.deleteMany({ where: { turnajId } });
            }

           
            await tx.turnaj.delete({ where: { id: turnajId } });
        });

        res.status(200).json({ status: "success", message: "Turnaj byl kompletně smazán." });

    } catch (error) {
        console.error(error.message || error);
        res.status(500).json({ error: "Interní chyba serveru při mazání turnaje" });
    }
};
const getVitez = async (req, res) => {
    try {
        const turnaj = await prisma.turnaj.findMany({
            where: { stav: "DOKONCENO" }, 
            orderBy: { createdAt: "desc" },
            include: {
                vitez: true 
            }
        });
        res.status(200).json({ status: "success", data: { turnaj } });
    } catch (error) {
        console.error("Chyba při načítání vítězů:", error);
        res.status(500).json({ error: "Interní chyba serveru" });
    }
};

 
export { createTurnaj, upravitTurnaj, getVsechnyTurnaje, getTurnajDetail, getSporty, zahajitTurnaj, ukoncitTurnaj, smazatTurnaj, getVitez };