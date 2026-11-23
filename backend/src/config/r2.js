import { S3Client } from "@aws-sdk/client-s3";

const {
    R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY,
    R2_BUCKET,
    R2_PUBLIC_URL,
} = process.env;

const chybejici = Object.entries({
    R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY,
    R2_BUCKET,
    R2_PUBLIC_URL,
})
    .filter(([, hodnota]) => !hodnota)
    .map(([nazev]) => nazev);

if (chybejici.length) {

    console.warn(`[R2] Chybí proměnné prostředí: ${chybejici.join(", ")} – galerie nebude fungovat.`);
}

export const r2Nakonfigurovano = chybejici.length === 0;

export const r2 = new S3Client({
    region: "auto",
    endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
        accessKeyId: R2_ACCESS_KEY_ID || "",
        secretAccessKey: R2_SECRET_ACCESS_KEY || "",
    },
});

export { R2_BUCKET };


export const R2_VEREJNA_URL = (R2_PUBLIC_URL || "").replace(/\/+$/, "");