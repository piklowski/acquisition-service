require("dotenv").config();
const mongoose = require("mongoose");
const app = require("./src/app");

const PORT = process.env.PORT || 3001;
const MONGO_URI =
    process.env.MONGO_URI || "mongodb://127.0.0.1:27017/acquisition";

mongoose
    .connect(MONGO_URI)
    .then(() => {
        console.log("Conectado a MongoDB");
        app.listen(PORT, () => {
            console.log(`Servidor en http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error("Error conectando a MongoDB:", err);
        process.exit(1);
    });
