const { AppError } = require('./error.middleware');

const CARGO_TYPES = ['medicine', 'food', 'general', 'fuel', 'perishable'];
const VEHICLE_TYPES = {
  truck: 'Truck',
  minitruck: 'MiniTruck',
  van: 'Van',
  tempo: 'Tempo'
};

const isValidDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

const normalizePlaceName = (value) =>
  typeof value === 'string' ? value.trim().toLowerCase() : '';

const validatePlanRoute = (req, res, next) => {
  const body = req.body || {};
  const { origin, destination, departureDate, cargoType, weight, vehicleType } = body;

  const originMissing =
    origin === undefined ||
    origin === null ||
    origin === '' ||
    (typeof origin === 'object' && !Number.isFinite(origin.lat));
  if (originMissing) {
    return next(new AppError('origin is required.', 400));
  }

  const destinationMissing =
    destination === undefined ||
    destination === null ||
    destination === '' ||
    (typeof destination === 'object' && !Number.isFinite(destination.lat));
  if (destinationMissing) {
    return next(new AppError('destination is required.', 400));
  }

  if (!departureDate) {
    return next(new AppError('departureDate is required and must use YYYY-MM-DD format.', 400));
  }
  if (!isValidDate(departureDate)) {
    return next(new AppError('departureDate is required and must use YYYY-MM-DD format.', 400));
  }

  if (typeof cargoType !== 'string' || !cargoType.trim()) {
    return next(new AppError('cargoType is required.', 400));
  }
  const cargo = cargoType.trim().toLowerCase();
  if (!CARGO_TYPES.includes(cargo)) {
    return next(
      new AppError(`unsupported cargoType. Allowed: ${CARGO_TYPES.join(', ')}.`, 400)
    );
  }

  if (weight === undefined || weight === null || weight === '') {
    return next(new AppError('weight is required and must be a number greater than 0.', 400));
  }
  const numericWeight = Number(weight);
  if (!Number.isFinite(numericWeight)) {
    return next(new AppError('weight is required and must be a number greater than 0.', 400));
  }
  if (numericWeight < 0) {
    return next(new AppError('weight cannot be negative.', 400));
  }
  if (numericWeight === 0) {
    return next(new AppError('weight must be greater than 0.', 400));
  }

  if (typeof vehicleType !== 'string' || !vehicleType.trim()) {
    return next(new AppError('vehicleType is required.', 400));
  }
  const vehicleKey = vehicleType.trim().toLowerCase().replace(/\s+/g, '');
  if (!VEHICLE_TYPES[vehicleKey]) {
    return next(
      new AppError(`unsupported vehicleType. Allowed: ${Object.values(VEHICLE_TYPES).join(', ')}.`, 400)
    );
  }

  if (
    typeof origin === 'string' &&
    typeof destination === 'string' &&
    normalizePlaceName(origin) === normalizePlaceName(destination)
  ) {
    return next(new AppError('origin and destination cannot be the same.', 400));
  }

  req.validatedPlan = {
    origin,
    destination,
    departureDate,
    cargoType: cargo,
    weight: numericWeight,
    vehicleType: VEHICLE_TYPES[vehicleKey]
  };

  return next();
};

const validateSegmentRiskQuery = (req, res, next) => {
  const departureDate = req.query.date;
  if (!departureDate) {
    return next(new AppError('date query parameter is required and must use YYYY-MM-DD format.', 400));
  }
  if (!isValidDate(String(departureDate))) {
    return next(new AppError('date query parameter is required and must use YYYY-MM-DD format.', 400));
  }
  req.query.date = String(departureDate);
  return next();
};

const INCIDENT_TYPES = [
  'LANDSLIDE',
  'FLOOD',
  'ROAD_DAMAGE',
  'BRIDGE_DAMAGE',
  'ACCIDENT',
  'CONGESTION',
  'OTHER'
];
const INCIDENT_SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

// North-East India, with a small margin around the road graph.
const BOUNDS = { minLat: 21, maxLat: 30, minLon: 87, maxLon: 98 };

const toNumber = (value) =>
  (typeof value === 'number' || (typeof value === 'string' && value.trim() !== ''))
    ? Number(value)
    : NaN;

// Must run after multer, which is what fills req.body for multipart requests.
const validateIncident = (req, res, next) => {
  const { latitude, longitude, type, severity, description } = req.body || {};

  if (latitude === undefined || longitude === undefined || !type) {
    return next(new AppError('Latitude, longitude, and type are required.', 400));
  }

  const lat = toNumber(latitude);
  const lon = toNumber(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return next(new AppError('Latitude and longitude must be numbers.', 400));
  }
  if (lat < BOUNDS.minLat || lat > BOUNDS.maxLat || lon < BOUNDS.minLon || lon > BOUNDS.maxLon) {
    return next(
      new AppError(
        `Location must be in North-East India (latitude ${BOUNDS.minLat} to ${BOUNDS.maxLat}, longitude ${BOUNDS.minLon} to ${BOUNDS.maxLon}).`,
        400
      )
    );
  }

  if (!INCIDENT_TYPES.includes(type)) {
    return next(new AppError(`Unsupported type. Allowed: ${INCIDENT_TYPES.join(', ')}.`, 400));
  }

  const level = severity || 'MEDIUM';
  if (!INCIDENT_SEVERITIES.includes(level)) {
    return next(new AppError(`Unsupported severity. Allowed: ${INCIDENT_SEVERITIES.join(', ')}.`, 400));
  }

  if (description !== undefined && typeof description !== 'string') {
    return next(new AppError('Description must be text.', 400));
  }

  req.validatedIncident = {
    latitude: lat,
    longitude: lon,
    type,
    severity: level,
    description: description || ''
  };

  return next();
};

module.exports = {
  validateIncident,
  CARGO_TYPES,
  VEHICLE_TYPES,
  validatePlanRoute,
  validateSegmentRiskQuery
};
