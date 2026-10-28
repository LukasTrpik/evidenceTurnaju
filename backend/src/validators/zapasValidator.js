import { z } from 'zod';

export const updateSkoreSchema = z.object({
    tym: z.number().int().min(1).max(2, "Tým musí být 1 nebo 2."),
    akce: z.enum(["plus", "minus"], { message: "Neplatná akce." }),
    hodnota: z.number().int().positive().optional(),
});

export const pridatSetSchema = z.object({
    cislo: z.number().int().min(1, "Číslo setu je povinné."),
    skore1: z.number().int().min(0, "Skóre nesmí být záporné."),
    skore2: z.number().int().min(0, "Skóre nesmí být záporné."),
});

export const updateSetPointSchema = z.object({
    tym: z.number().int().min(1).max(2, "Tým musí být 1 nebo 2."),
    akce: z.enum(["plus", "minus"], { message: "Neplatná akce." }),
});


export const updateCasSchema = z.object({
    casZapasu: z.string()
        .nullable()
        .optional()
        .refine((val) => !val || !isNaN(new Date(val).getTime()), {
            message: "Neplatný formát data a času.",
        }),
});

export const updateRozhodciSchema = z.object({
    rozhodci: z.string()
        .max(3, "Zkratka rozhodčího může mít maximálně 3 znaky.")
        .nullable()
        .optional(),
});