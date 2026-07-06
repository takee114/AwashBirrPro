const crypto = require("crypto");

function generateInvoiceId() {
    return `INV-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function generateRequestSignature(requestId) {
    return crypto
        .createHash("sha256")
        .update(requestId + process.env.AWASHBIRR_PASSWORD)
        .digest("hex");
}

function verifyRequestSignature(requestId, requestSignature) {
    const expected = crypto
        .createHash("sha256")
        .update(requestId + process.env.AWASHBIRR_PASSWORD)
        .digest("hex");

    return expected === requestSignature;
}

module.exports = {
    generateInvoiceId,
    generateRequestSignature,
    verifyRequestSignature
};
