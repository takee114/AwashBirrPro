const express = require("express");
const router = express.Router();
const paymentController = require("../controllers/paymentController");

router.post("/payment-status", paymentController.handlePaymentCallback);

module.exports = router;
