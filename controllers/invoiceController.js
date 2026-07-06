const crypto = require("crypto");
const pool = require("../config/db");
const invoiceModel = require("../models/invoiceModel");
const trackingModel = require("../models/trackingModel");
const { generateRequestSignature } = require("../utils/crypto");
const invoiceView = require("../views/invoiceView");
const response = require("../views/responseView");

async function createInvoice(req, res) {
    const idempotencyKey = req.headers["idempotency-key"];

    if (!idempotencyKey) {
        return response.fail(res, 400, { message: "Idempotency-Key required" });
    }

    const conn = await pool.getConnection();

    try {
        await conn.beginTransaction();

        const existingKey = await trackingModel.findIdempotencyKey(conn, idempotencyKey);

        if (existingKey.length > 0) {
            await conn.commit();
            return response.fail(res, 409, { message: "duplicate idempotency key" });
        }

        // const {
        //     invoiceId,
        //     mrn,
        //     fullName,
        //     payerPhone,
        //     amount,
        //     reason
        // } = req.query;

   const {
            invoiceId,
            mrn,
            fullName,
            payerPhone,
            amount,
            reason
        } = req.body;

        if (!invoiceId || !mrn || !fullName || !payerPhone || !amount) {
            throw new Error("Missing required fields");
        }

        // Internal id/signature for the request_tracking audit row only.
        const requestId = crypto.randomUUID();
        const requestSignature = generateRequestSignature(requestId);

        const existingInvoice = await invoiceModel.findByInvoiceId(conn, invoiceId);

        if (existingInvoice.length > 0) {
            await conn.rollback();
            return response.fail(res, 409, { message: "Invoice already exists" });
        }

        await invoiceModel.createInvoice(conn, {
            invoiceId,
            mrn,
            payerPhone,
            fullName,
            amount,
            reason
        });

        const responseBody = {
            success: true,
            invoiceId,
            status: "PENDING"
        };

        await trackingModel.saveIdempotencyKey(
            conn,
            idempotencyKey,
            "/api/v1/awashbirrpro/invoices",
            responseBody
        );



        await conn.commit();

        return res.status(201).json(responseBody);

    } catch (error) {
        await conn.rollback();
        return response.fail(res, 500, { error: error.message });

    } finally {
        conn.release();
    }
}

async function getInvoice(req, res) {
    try {
        const rows = await invoiceModel.getInvoiceDetails(req.params.invoiceId);

        if (!rows.length) {
            return response.fail(res, 404, { message: "Invoice not found" });
        }

        const formattedData = invoiceView.formatInvoice(rows[0]);

        return response.ok(res, 200, { data: formattedData });

    } catch (error) {
        return response.fail(res, 500, { error: error.message });
    }
}

module.exports = {
    createInvoice,
    getInvoice
};
