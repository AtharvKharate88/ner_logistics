const mongoose = require('mongoose');

const routeRequestSchema = new mongoose.Schema({
  // Absent for searches made without logging in.
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  origin: String,
  destination: String,
  departureDate: String,
  cargoType: String,
  weight: Number,
  vehicleType: String,
  recommendedRouteId: String,
  request: mongoose.Schema.Types.Mixed,
  response: mongoose.Schema.Types.Mixed
}, {
  timestamps: { createdAt: true, updatedAt: false }
});

routeRequestSchema.index({ createdAt: -1 });
routeRequestSchema.index({ userId: 1, createdAt: -1 });

module.exports =
  mongoose.models.RouteRequest ||
  mongoose.model('RouteRequest', routeRequestSchema);
