import dotenv from "dotenv";

dotenv.config({
    path: "./.env",
});

const username = process.env.APP_USERNAME;

console.log(`Start of backend project projexia! Hello, ${username}!`);
 