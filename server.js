require("dotenv").config();
const https = require("https");
const express = require("express");

const sslOptions = require("./config/ssl");
require("./config/db"); // initializes the connection pool

const invoiceRoutes = require("./routes/invoiceRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const healthRoutes = require("./routes/healthRoutes");

const app = express();
app.use(express.json());

app.use("/api/v1/awashbirrpro", invoiceRoutes);
app.use("/api/v1/awashbirrpro", paymentRoutes);
app.use("/api/v1/awashbirrpro", healthRoutes);

const PORT = process.env.PORT || 3570;

https.createServer(sslOptions, app).listen(PORT, () => {
    console.log(`AwashBirrPro Server running securely on port ${PORT}`);
});
