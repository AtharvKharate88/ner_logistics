const adminService = require('../services/admin.service');

// Wraps a handler so thrown errors reach the global error handler.
const handle = (action, status = 200) => async (req, res, next) => {
  try {
    res.status(status).json({ success: true, ...(await action(req)) });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listIncidents: handle((req) => adminService.listIncidents(req.query.status)),
  approveIncident: handle(async (req) => ({
    incident: await adminService.approveIncident(req.params.id, req.user._id)
  })),
  rejectIncident: handle(async (req) => ({
    incident: await adminService.rejectIncident(req.params.id, req.user._id, req.body?.reason)
  })),
  resolveIncident: handle(async (req) => ({
    incident: await adminService.resolveIncident(req.params.id, req.user._id)
  })),
  listUsers: handle(async () => ({ users: await adminService.listUsers() })),
  createUser: handle(
    async (req) => ({ user: await adminService.createStaffUser(req.body || {}) }),
    201
  ),
  updateUser: handle(async (req) => ({
    user: await adminService.setUserActive(req.params.id, req.body?.active, req.user._id)
  }))
};
