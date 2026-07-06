// Check whether an idempotency key has already been used for a request
async function findIdempotencyKey(conn, idempotencyKey) {
    const [rows] = await conn.query(
        `
        SELECT response_body
        FROM idempotency_keys
        WHERE idempotency_key = ?
        `,
        [idempotencyKey]
    );
    return rows;
}

async function saveIdempotencyKey(conn, idempotencyKey, endpoint, responseBody) {
    return conn.query(
        `
        INSERT INTO idempotency_keys
        (
            idempotency_key,
            endpoint,
            response_body
        )
        VALUES (?, ?, ?)
        `,
        [idempotencyKey, endpoint, JSON.stringify(responseBody)]
    );
}


async function logCallback(conn, {
    requestId,
    requestSignature,
    invoiceId,
    transactionRef,
    payload,
    status
}) {
    return conn.query(
        `
        INSERT INTO callback_logs
        (
            request_id,
            request_signature,
            invoice_id,
            transaction_ref,
            payload,
            status
        )
        VALUES (?, ?, ?, ?, ?, ?)
        `,
        [
            requestId,
            requestSignature,
            invoiceId,
            transactionRef,
            JSON.stringify(payload),
            status
        ]
    );
}

async function logPaymentEvent(conn, {
    requestId,
    invoiceId,
    transactionRef,
    previousStatus,
    newStatus,
    eventType,
    payload
}) {
    return conn.query(
        `
        INSERT INTO payment_events
        (
            request_id,
            invoice_id,
            transaction_ref,
            previous_status,
            new_status,
            event_type,
            payload
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
        `,
        [
            requestId,
            invoiceId,
            transactionRef,
            previousStatus,
            newStatus,
            eventType,
            JSON.stringify(payload)
        ]
    );
}

module.exports = {
    findIdempotencyKey,
    saveIdempotencyKey,
    logCallback,
    logPaymentEvent
};
