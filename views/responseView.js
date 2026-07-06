// Wraps a payload in the { success: true, ... } envelope used across the API
function ok(res, statusCode, body = {}) {
    return res.status(statusCode).json({
        success: true,
        ...body
    });
}

// Wraps a payload in the { success: false, ... } envelope used across the API
function fail(res, statusCode, body = {}) {
    return res.status(statusCode).json({
        success: false,
        ...body
    });
}

module.exports = {
    ok,
    fail
};
