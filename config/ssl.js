const fs = require("fs");

const sslOptions = {
    key: fs.readFileSync(process.env.SSL_KEY_PATH || "./awashbirrpro+1-key.pem"),
    cert: fs.readFileSync(process.env.SSL_CERT_PATH || "./awashbirrpro+1.pem")
};

module.exports = sslOptions;
