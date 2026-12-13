const crypto = require('crypto');
const Incident = require('../models/Incident');

const createIncident = async ({
  reportedBy,
  latitude,
  longitude,
  type,
  severity,
  description,
  photoUrl
}) => {
  // Date for readability, random suffix so simultaneous reports can't collide.
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const incidentId = `INC-${day}-${crypto.randomBytes(4).toString('hex')}`;

  const incident = await Incident.create({
    incidentId,
    reportedBy,
    latitude,
    longitude,
    type,
    severity,
    description,
    photoUrl
  });

  // Alerts are raised when an admin approves the incident, not here.
  return {
    incident
  };
};
const getOfficerIncidents = async (userId) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Counts cover every report; only the list is limited to the latest 20.
  const [incidents, totalReports, reportsToday] = await Promise.all([
    Incident.find({ reportedBy: userId })
      .sort({ createdAt: -1 })
      .limit(20)
      .select('-reviewedBy')
      .lean(),
    Incident.countDocuments({ reportedBy: userId }),
    Incident.countDocuments({ reportedBy: userId, createdAt: { $gte: today } })
  ]);

  return {
    reportsToday,
    totalReports,
    incidents
  };
};
module.exports = {
  createIncident,
  getOfficerIncidents
};