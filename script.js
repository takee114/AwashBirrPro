// script.js

require("dotenv").config();
const mysql = require("mysql2/promise");

(async () => {
    let connection;

    try {

        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD
        });

        console.log("Connected to MySQL");

        //////////////////////////////////////////////////////
        // DATABASE
        //////////////////////////////////////////////////////

        await connection.query(`
            CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME}
        `);

        await connection.query(`
            USE ${process.env.DB_NAME}
        `);

        //////////////////////////////////////////////////////
        // INVOICES
        //////////////////////////////////////////////////////

    await connection.query(`
    CREATE TABLE IF NOT EXISTS invoices (

        invoice_id VARCHAR(64) NOT NULL PRIMARY KEY,
        mrn VARCHAR(100) NOT NULL,
        phone VARCHAR(100) NOT NULL,
        full_name VARCHAR(255) NOT NULL,
        amount DECIMAL(12,2) NOT NULL,
        currency VARCHAR(10) DEFAULT 'ETB',
        reason TEXT,

        status ENUM(
            'PENDING',
            'EXPIRED',
            'PAID',
            'FAILED',
            'CANCELLED'
        ) DEFAULT 'PENDING',

        transaction_ref VARCHAR(100) UNIQUE NULL,

        created_at TIMESTAMP
        DEFAULT CURRENT_TIMESTAMP,

        updated_at TIMESTAMP
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP

    )
`);

        //////////////////////////////////////////////////////
        // IDEMPOTENCY KEYS
        //////////////////////////////////////////////////////

        await connection.query(`
            CREATE TABLE IF NOT EXISTS idempotency_keys (

                id BIGINT AUTO_INCREMENT PRIMARY KEY,

                idempotency_key VARCHAR(255)
                UNIQUE NOT NULL,

                endpoint VARCHAR(255),

                response_body JSON,

                created_at TIMESTAMP
                DEFAULT CURRENT_TIMESTAMP

            )
        `);

        //////////////////////////////////////////////////////
        // PAYMENT EVENTS (AUDIT TRAIL)
        //////////////////////////////////////////////////////

        await connection.query(`
            CREATE TABLE IF NOT EXISTS payment_events (

                id BIGINT AUTO_INCREMENT PRIMARY KEY,

                request_id VARCHAR(100),

                invoice_id VARCHAR(64),

                transaction_ref VARCHAR(100),

                previous_status VARCHAR(50),

                new_status VARCHAR(50),

                event_type VARCHAR(100),

                payload JSON,

                created_at TIMESTAMP
                DEFAULT CURRENT_TIMESTAMP

            )
        `);

        //////////////////////////////////////////////////////
        // CALLBACK LOGS
        //////////////////////////////////////////////////////

        await connection.query(`
            CREATE TABLE IF NOT EXISTS callback_logs (

                id BIGINT AUTO_INCREMENT PRIMARY KEY,

                request_id VARCHAR(100),

                request_signature VARCHAR(255),

                invoice_id VARCHAR(64),

                transaction_ref VARCHAR(100),

                payload JSON,

                status VARCHAR(50),

                created_at TIMESTAMP
                DEFAULT CURRENT_TIMESTAMP

            )
        `);



        //////////////////////////////////////////////////////
        // INDEXES
        //////////////////////////////////////////////////////

        await connection.query(`
            CREATE INDEX idx_invoice_status
            ON invoices(status)
        `);

        await connection.query(`
            CREATE INDEX idx_invoice_mrn
            ON invoices(mrn)
        `);

        await connection.query(`
            CREATE INDEX idx_transaction_id
            ON invoices(transaction_ref)
        `);

        await connection.query(`
            CREATE INDEX idx_payment_events_invoice
            ON payment_events(invoice_id)
        `);

        await connection.query(`
            CREATE INDEX idx_callback_invoice
            ON callback_logs(invoice_id)
        `);

        //////////////////////////////////////////////////////
        // SHOW TABLES
        //////////////////////////////////////////////////////

        const [tables] =
            await connection.query(`
                SHOW TABLES
            `);

        console.log("\nDatabase initialized successfully");
        console.log("\nCreated Tables:");

        console.table(tables);

        //////////////////////////////////////////////////////

        await connection.end();

        console.log(
            "\nAwashBirrPro database ready."
        );

    } catch (error) {

        console.error(
            "\nDatabase initialization failed:"
        );

        console.error(error);

        process.exit(1);

    } finally {

        if (connection) {
            await connection.end();
        }
    }
})();