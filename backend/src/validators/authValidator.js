import { z } from 'zod';

export const registerSchema = z.object({
    jmeno: z.string().min(2, "Jméno musí mít alespoň 2 znaky."),
    prijmeni: z.string().min(2, "Příjmení musí mít alespoň 2 znaky."),
    email: z.string().email("Neplatný formát e-mailu."),
    heslo: z.string().min(6, "Heslo musí mít alespoň 6 znaků."),
    hesloZnovu: z.string(),
    kodUcitele: z.string().optional().nullable(),
}).refine((data) => data.heslo === data.hesloZnovu, {
    message: "Hesla se neshodují.",
    path: ["hesloZnovu"],
});

export const loginSchema = z.object({
    email: z.string().email("Neplatný formát e-mailu."),
    heslo: z.string().min(1, "Heslo je povinné."),
    zapamatovat: z.boolean().optional(),
});

export const checkEmailSchema = z.object({
    email: z.string().email("Neplatný formát e-mailu."),
});

export const forgotPasswordSchema = z.object({
    email: z.string().email("Neplatný formát e-mailu."),
});

export const resetPasswordSchema = z.object({
    token: z.string().min(1, "Chybí token pro obnovu hesla."),
    heslo: z.string().min(6, "Heslo musí mít alespoň 6 znaků."),
});

export const updateProfileSchema = z.object({
    jmeno: z.string().min(2, "Jméno musí mít alespoň 2 znaky."),
    prijmeni: z.string().min(2, "Příjmení musí mít alespoň 2 znaky."),
    email: z.string().email("Neplatný formát e-mailu."),
});

export const changePasswordSchema = z.object({
    stareHeslo: z.string().min(1, "Současné heslo je povinné."),
    noveHeslo: z.string().min(6, "Nové heslo musí mít alespoň 6 znaků."),
    noveHesloZnovu: z.string(),
}).refine((data) => data.noveHeslo === data.noveHesloZnovu, {
    message: "Hesla se neshodují.",
    path: ["noveHesloZnovu"],
});

