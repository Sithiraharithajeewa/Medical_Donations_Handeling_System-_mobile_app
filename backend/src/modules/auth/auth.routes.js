const express = require('express');

const validate = require('../../middlewares/validate.middleware');
const authController = require('./auth.controller');
const {
  validateDonorRegistrationBody,
  validateLoginBody,
} = require('./auth.validation');

const router = express.Router();

router.post('/login', validate(validateLoginBody), authController.login);
router.post('/register/donor', validate(validateDonorRegistrationBody), authController.registerDonor);

module.exports = router;
