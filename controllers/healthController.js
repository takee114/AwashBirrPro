const pool = require("../config/db");
const response = require("../views/responseView");

async function checkHealth(req, res) {
    try {
        const [result] = await pool.query("SELECT 1 as ok");

        return response.ok(res, 200, {
            status: "reachable",
            database: result[0].ok === 1,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        return response.fail(res, 503, {
            status: "unreachable",
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
}

module.exports = {
    checkHealth
};
