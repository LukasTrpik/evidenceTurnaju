import jwt from "jsonwebtoken";

export const generateToken = (userId, res, zapamatovat) => {
    const payload = { id: userId };
    const expiresIn = zapamatovat ? (process.env.JWT_EXPIRES || "7d") : "1d";

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
        expiresIn,
    });

    const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    };

    if (zapamatovat) {
        cookieOptions.maxAge = 1000 * 60 * 60 * 24 * 7; 
    }

    res.cookie("jwt", token, cookieOptions);

    return token;
};
