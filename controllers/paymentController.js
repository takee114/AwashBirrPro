const pool = require("../config/db");
const invoiceModel = require("../models/invoiceModel");
const trackingModel = require("../models/trackingModel");
const { verifyRequestSignature } = require("../utils/crypto");
const response = require("../views/responseView");

const VALID_STATUSES = ["PENDING", "EXPIRED", "PAID", "FAILED", "CANCELLED"];

// What each current status is allowed to move to. Anything not listed here
// (including any transition out of PAID/CANCELLED) is rejected.
const ALLOWED_TRANSITIONS = {
    PENDING: ["EXPIRED", "PAID", "FAILED", "CANCELLED"],
    PAID: [],
    FAILED: [],
    CANCELLED: [],
    EXPIRED: []
};

async function handlePaymentCallback(req, res) {
    const conn = await pool.getConnection();

    try {
        const {
            requestId,
            requestSignature,
            invoiceID,
            transactionRef,
            paymentStatus
        } = req.body;
if (!requestId || !requestSignature || !invoiceID || !paymentStatus) {
    return response.fail(res, 400, {
        message: "Missing required fields",
    });
}

if (paymentStatus === "PAID" && !transactionRef) {
    return response.fail(res, 400, {
        message: "Missing transactionRef for paid payment",
    });
}

if (paymentStatus !== "PAID" && transactionRef) {
    return response.fail(res, 400, {
        message: "transactionRef must not be provided for non-paid payments",
    });
}

        if (!VALID_STATUSES.includes(paymentStatus)) {
            return response.fail(res, 400, { message: "Invalid paymentStatus value" });
        }

        if (!verifyRequestSignature(requestId, requestSignature)) {
            await trackingModel.logCallback(conn, {
                requestId,
                requestSignature,
                invoiceId: invoiceID,
                transactionRef,
                payload: req.body,
                status: "INVALID_SIGNATURE"
            });

            return response.fail(res, 401, { message: "Invalid signature" });
        }

        await conn.beginTransaction();

        const invoiceRows = await invoiceModel.findByInvoiceIdForUpdate(conn, invoiceID);

        if (invoiceRows.length === 0) {
            throw new Error("Invoice not found");
        }

        const invoice = invoiceRows[0];

        const duplicateTxn = await invoiceModel.findByTransactionRef(conn, transactionRef);

        if (duplicateTxn.length > 0) {
            const responseBody = {
                success: true,
                message: "Transaction already processed"
            };

            await conn.commit();

            return res.json(responseBody);
        }

        const previousStatus = invoice.status;

        if (previousStatus === paymentStatus) {
            // Same status arriving again — treat like the duplicate-transaction
            // case rather than as an error.
            const responseBody = {
                success: true,
                message: "Invoice already in this status",
                invoiceID,
                status: previousStatus
            };

    

            await conn.commit();

            return res.json(responseBody);
        }

        const allowedNextStatuses = ALLOWED_TRANSITIONS[previousStatus] || [];

        if (!allowedNextStatuses.includes(paymentStatus)) {
            // Status regression guard: e.g. a stale/out-of-order callback
            // trying to move a PAID/CANCELLED (or otherwise terminal) invoice
            // to an earlier stage. Reject without touching the row.
        
            await trackingModel.logCallback(conn, {
                requestId,
                requestSignature,
                invoiceId: invoiceID,
                transactionRef,
                payload: req.body,
                status: "TRANSITION_REJECTED"
            });

            const responseBody = {
                success: false,
                message: `Invalid status`,
                invoiceID,
                status: previousStatus
            };

     

            await conn.commit();

            return res.status(409).json(responseBody);
        }

        const updateResult = await invoiceModel.updatePaymentStatus(conn, {
            invoiceID,
            paymentStatus,
            transactionRef
        });

        if (updateResult.affectedRows === 0) {
            // Someone else committed a terminal status between our read and
            // this write (should be rare given the row lock, but the DB-level
            // guard is the final backstop) — treat it the same as a rejection.
            throw new Error(
                `Status update rejected by DB guard for invoice ${invoiceID} (concurrent terminal update)`
            );
        }

        await trackingModel.logPaymentEvent(conn, {
            requestId,
            invoiceId: invoiceID,
            transactionRef,
            previousStatus,
            newStatus: paymentStatus,
            eventType: "PAYMENT_CALLBACK",
            payload: req.body
        });

        await trackingModel.logCallback(conn, {
            requestId,
            requestSignature,
            invoiceId: invoiceID,
            transactionRef,
            payload: req.body,
            status: "SUCCESS"
        });

        const responseBody = {
            success: true,
            invoiceID,
            transactionRef,
            paymentStatus
        };

  

        await conn.commit();

        return res.json(responseBody);

    } catch (error) {
        await conn.rollback();
        return response.fail(res, 500, {  error: error.message});

    } finally {
        conn.release();
    }
}

module.exports = {
    handlePaymentCallback
};
