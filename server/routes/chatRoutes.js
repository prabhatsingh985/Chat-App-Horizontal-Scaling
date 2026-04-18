const express = require('express');
const { getUsers, getMessageHistory } = require('../controllers/chatController');
const { protectRest } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/users', protectRest, getUsers);
router.get('/history/:roomId', protectRest, getMessageHistory);

module.exports = router;
