// Formats a raw invoice DB row into the camelCase shape returned by the API
function formatInvoice(invoice) {
    return {
        invoiceId: invoice.invoice_id,
        phone: invoice.phone,
        fullName: invoice.full_name,
        amount: invoice.amount,
        currency: invoice.currency,
        reason: invoice.reason,
        status: invoice.status,
        transactionRef: invoice.transaction_ref,
        createdAt: invoice.created_at,
        updatedAt: invoice.updated_at
    };
}

module.exports = {
    formatInvoice
};
