const express = require('express');

const { login, register, me } = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth.middleware');

const router = express.Router();

router.post('/auth/login', login);
router.post('/auth/register', register);
router.get('/auth/me', authenticate, me);

module.exports = router;
