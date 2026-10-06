import jwt from 'jsonwebtoken';
import {prisma} from "../config/db.js";

export const authMiddleware = async (req, res, next) =>{
    let token;
        if(req.headers.authorization && req.headers.authorization.startsWith("Bearer")){
            token = req.headers.authorization.split(" ")[1];
        }
        else if(req.cookies.jwt){
            token = req.cookies.jwt;
        }
        if(!token){
        return res.status(401).json({error: "Přístup zamítnut, chybí token"});
        }

        
            try{
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                const uzivatel = await prisma.uzivatel.findUnique({
                    where: {id: decoded.id},
                });

                if(!uzivatel){
                    return res.status(401).json({error: "Uživatel již neexistuje"});
                }
                req.uzivatel = uzivatel;

                next();

            }
            catch(err){
                return res.status(401).json({error: "Přístup zamítnut, token selhal"});
            }
};