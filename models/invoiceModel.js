const pool = require("../config/db");

// Find an invoice by its invoice_id
async function findByInvoiceId(conn, invoiceId) {
    const [rows] = await conn.query(
        `
        SELECT invoice_id
        FROM invoices
        WHERE invoice_id = ?
        `,
        [invoiceId]
    );
    return rows;
}

// Find an invoice by invoice_id, locking the row for update (used in payment callback)
async function findByInvoiceIdForUpdate(conn, invoiceId) {
    const [rows] = await conn.query(
        `
        SELECT *
        FROM invoices
        WHERE invoice_id = ?
        FOR UPDATE
        `,
        [invoiceId]
    );
    return rows;
}

// Find an invoice by transaction_ref (used for duplicate-transaction detection)
async function findByTransactionRef(conn, transactionId) {
    const [rows] = await conn.query(
        `
        SELECT *
        FROM invoices
        WHERE transaction_ref = ?
        `,
        [transactionId]
    );
    return rows;
}

// Fetch the full public-facing invoice record by invoice_id
async function getInvoiceDetails(invoiceId) {
    const [rows] = await pool.query(
        `
        SELECT
            invoice_id,
            phone,
            full_name,
            amount,
            currency,
            reason,
            status,
            transaction_ref,
            created_at,
            updated_at
        FROM invoices
        WHERE invoice_id = ?
        `,
        [invoiceId]
    );
    return rows;
}

async function createInvoice(conn, {
    invoiceId,
    mrn,
    payerPhone,
    fullName,
    amount,
    reason
}) {
    return conn.query(
        `
        INSERT INTO invoices
        (
            invoice_id,
            mrn,
            phone,
            full_name,
            amount,
            reason
        )
        VALUES (?, ?, ?, ?, ?, ?)
        `,
        [
            invoiceId,
            mrn,
            payerPhone,
            fullName,
            amount,
            reason
        ]
    );
}

// Statuses that must never be overwritten by a later callback.
const TERMINAL_STATUSES = ["PAID", "CANCELLED", "EXPIRED", "FAILED"];

async function updatePaymentStatus(conn, {
    invoiceID,
    paymentStatus,
    transactionRef
}) {
    const [result] = await conn.query(
        `
        UPDATE invoices
        SET
            status = ?,
            transaction_ref = ?
        WHERE invoice_id = ?
          AND status NOT IN (${TERMINAL_STATUSES.map(() => "?").join(", ")})
        `,
        [
            paymentStatus,
            transactionRef,
            invoiceID,
            ...TERMINAL_STATUSES
        ]
    );
    // affectedRows === 0 means the invoice was already in a terminal status
    // (or didn't exist) at the moment of the update — the caller must check this.
    return result;
}

module.exports = {
    TERMINAL_STATUSES,
    findByInvoiceId,
    findByInvoiceIdForUpdate,
    findByTransactionRef,
    getInvoiceDetails,
    createInvoice,
    updatePaymentStatus
};
