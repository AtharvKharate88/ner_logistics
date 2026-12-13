const express = require('express');

const admin = require('../controllers/admin.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/role.middleware');

const router = express.Router();
const adminOnly = [authenticate, requireRole('ADMIN')];

router.get('/admin/incidents', adminOnly, admin.listIncidents);
router.patch('/admin/incidents/:id/approve', adminOnly, admin.approveIncident);
router.patch('/admin/incidents/:id/reject', adminOnly, admin.rejectIncident);
router.patch('/admin/incidents/:id/resolve', adminOnly, admin.resolveIncident);
router.get('/admin/users', adminOnly, admin.listUsers);
router.post('/admin/users', adminOnly, admin.createUser);
router.patch('/admin/users/:id', adminOnly, admin.updateUser);

module.exports = router;
