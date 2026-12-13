const mongoose = require('mongoose');
const Incident = require('../models/Incident');
const Alert = require('../models/Alert');
const User = require('../models/User');
const authService = require('./auth.service');
const { AppError } = require('../middleware/error.middleware');

const STATUSES = ['REPORTED', 'CONFIRMED', 'REJECTED', 'RESOLVED'];
const STAFF_ROLES = ['FIELD_OFFICER', 'ADMIN'];

const assertId = (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid id.', 400);
  }
};

const listIncidents = async (status) => {
  if (status !== undefined && !STATUSES.includes(status)) {
    throw new AppError(`Unsupported status. Allowed: ${STATUSES.join(', ')}.`, 400);
  }

  const [incidents, pendingCount] = await Promise.all([
    Incident.find(status ? { status } : {})
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('reportedBy', 'name username officerId')
      .lean(),
    Incident.countDocuments({ status: 'REPORTED' })
  ]);

  return { incidents, pendingCount };
};

// The status filter and the update are one operation, so an incident
// can't be reviewed twice, even by two admins at the same moment.
const transition = async (id, fromStatus, changes) => {
  assertId(id);

  const incident = await Incident.findOneAndUpdate(
    { _id: id, status: fromStatus },
    changes,
    { returnDocument: 'after', runValidators: true }
  ).lean();

  if (incident) {
    return incident;
  }

  const current = await Incident.findById(id).select('status').lean();
  if (!current) {
    throw new AppError('Incident not found.', 404);
  }
  throw new AppError(`This incident is already ${current.status.toLowerCase()}.`, 409);
};

const review = (status, adminId, extra = {}) => ({
  status,
  reviewedBy: adminId,
  reviewedAt: new Date(),
  ...extra
});

const approveIncident = async (id, adminId) => {
  const incident = await transition(id, 'REPORTED', review('CONFIRMED', adminId));

  await Alert.create({
    incidentId: incident._id,
    title: `${incident.severity} ${incident.type} reported`,
    message: `${incident.type} reported by a field officer and confirmed by an administrator.`,
    latitude: incident.latitude,
    longitude: incident.longitude,
    radiusKm: 5,
    severity: incident.severity,
    status: 'ACTIVE'
  });

  return incident;
};

const rejectIncident = async (id, adminId, reason) => {
  if (typeof reason !== 'string' || !reason.trim() || reason.trim().length > 500) {
    throw new AppError('A rejection reason is required (500 characters at most).', 400);
  }

  return transition(
    id,
    'REPORTED',
    review('REJECTED', adminId, { rejectionReason: reason.trim() })
  );
};

const resolveIncident = async (id, adminId) => {
  const incident = await transition(id, 'CONFIRMED', review('RESOLVED', adminId));

  await Alert.updateMany(
    { incidentId: incident._id },
    { status: 'EXPIRED', expiresAt: new Date() }
  );

  return incident;
};

const listUsers = async () => {
  const users = await User.find().sort({ createdAt: -1 }).limit(200).lean();
  return users.map(authService.toPublicUser);
};

const createStaffUser = async (body) => {
  if (!STAFF_ROLES.includes(body.role)) {
    throw new AppError(`Role must be one of: ${STAFF_ROLES.join(', ')}.`, 400);
  }

  return authService.toPublicUser(await authService.createAccount(body));
};

const setUserActive = async (id, active, adminId) => {
  assertId(id);

  if (typeof active !== 'boolean') {
    throw new AppError('active must be true or false.', 400);
  }
  if (!active && String(id) === String(adminId)) {
    throw new AppError('You cannot deactivate your own account.', 400);
  }

  const user = await User.findByIdAndUpdate(id, { active }, { returnDocument: 'after' }).lean();
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  return authService.toPublicUser(user);
};

module.exports = {
  listIncidents,
  approveIncident,
  rejectIncident,
  resolveIncident,
  listUsers,
  createStaffUser,
  setUserActive
};
