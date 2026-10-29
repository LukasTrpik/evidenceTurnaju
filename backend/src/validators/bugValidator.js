import { z } from 'zod';

export const nahlasitChybuSchema = z.object({
    nadpis: z.string().min(3, "Nadpis musí mít alespoň 3 znaky."),
    popis: z.string().min(5, "Popis je příliš krátký, zadejte alespoň 5 znaků."),
    strankaUrl: z.string().url("Neplatná URL adresa.").optional().or(z.literal("")),
});

export const smazatBugSchema = z.object({
    id: z.string().uuid("Neplatný formát ID.")
});