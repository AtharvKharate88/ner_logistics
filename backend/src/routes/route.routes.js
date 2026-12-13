const express = require('express');
const { planRoute, getRouteById, getHistory, createIncident,getOfficerIncidents } = require('../controllers/route.controller');
const { validatePlanRoute, validateIncident } = require('../middleware/validation.middleware');
const { uploadIncidentPhoto } = require('../middleware/upload.middleware');
const router = express.Router();
const { authenticate, optionalAuthenticate } = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/role.middleware');
router.post('/routes/plan', optionalAuthenticate, validatePlanRoute, planRoute);
router.get('/routes/history', authenticate, getHistory);
router.get('/routes/:routeId', getRouteById);
router.post(
  '/incidents',
  authenticate,
  requireRole('FIELD_OFFICER'),
  uploadIncidentPhoto.single('photo'),
  validateIncident,
  createIncident
);
router.get(
  '/field-officer/incidents',
  authenticate,
  requireRole('FIELD_OFFICER'),
  getOfficerIncidents
);
module.exports = router;
