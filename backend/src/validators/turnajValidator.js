import { z } from 'zod';
import { Sport, TurnajTyp } from '@prisma/client';

const jePocetPlatny = (pocet) => pocet >= 2 && (pocet & (pocet - 1)) === 0;

const hracSchema = z.object({
    jmeno: z.string().min(1, "Jméno hráče je povinné."),
    prijmeni: z.string().min(1, "Příjmení hráče je povinné."),
    cislo: z.number().int().optional().nullable(),
});

const tymSchema = z.object({
    nazev: z.string().min(1, "Název týmu je povinný."),
    trida: z.string().optional().nullable(),
    jeNasTym: z.boolean().optional(),
    soupiska: z.array(hracSchema).optional(),
});

export const turnajSchema = z.object({
    nazev: z.string().min(1, "Název turnaje nesmí být prázdný."),
    sport: z.nativeEnum(Sport, { message: "Neplatný sport." }),
    lokace: z.string().optional().nullable(),
    datum: z.string().refine((val) => !isNaN(new Date(val).getTime()), {
        message: "Neplatné datum.",
    }).refine((val) => {
        const dnes = new Date();
        dnes.setHours(0, 0, 0, 0);
        
        const vybraneDatum = new Date(val);
        vybraneDatum.setHours(0, 0, 0, 0);
        
        return vybraneDatum >= dnes;
    }, {
        message: "Datum turnaje nesmí být v minulosti.",
    }),
    typ: z.nativeEnum(TurnajTyp, { message: "Neplatný typ turnaje." }),
    hratOTretiMisto: z.boolean().optional(),
    pocetSkupin: z.number().int().optional().nullable(),
    pocetPostupujicich: z.number().int().optional().nullable(),
    tymy: z.array(tymSchema).min(2, "V turnaji musí být alespoň dva týmy."),
}).refine((data) => {
    if (data.typ === "PLAYOFF") {
        return jePocetPlatny(data.tymy.length);
    }
    return true;
}, {
    message: "U typu Playoff musí být počet týmů mocnina dvou (2, 4, 8, 16...).",
    path: ["tymy"],
}).refine((data) => {
    if (data.typ === "SKUPINY_PLAYOFF") {
        if (!data.pocetSkupin || data.pocetSkupin <= 0) return false;
        if (data.pocetSkupin > data.tymy.length) return false;
        if (data.tymy.length % data.pocetSkupin !== 0) return false;
        
        const tymuNaSkupinu = data.tymy.length / data.pocetSkupin;
        if (!data.pocetPostupujicich || data.pocetPostupujicich < 1 || data.pocetPostupujicich > tymuNaSkupinu) return false;

        const celkemPostupuje = data.pocetSkupin * data.pocetPostupujicich;
        return jePocetPlatny(celkemPostupuje);
    }
    return true;
}, {
    message: "Neplatné nastavení skupin nebo počtu postupujících pro playoff.",
    path: ["pocetSkupin"],
});


export const upravInformaceSchema = z.object({
    informace: z.string().optional().nullable(),
});