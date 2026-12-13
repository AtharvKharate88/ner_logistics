const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { AppError } = require('../middleware/error.middleware');

const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]{3,30}$/;
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 72; // bcrypt ignores anything beyond 72 bytes

const toPublicUser = (user) => ({
  id: user._id,
  username: user.username,
  role: user.role,
  officerId: user.officerId,
  name: user.name,
  active: user.active
});

const signToken = (user) =>
  jwt.sign(
    { userId: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );

// Shared by self sign-up and admin-created accounts. The caller chooses the role.
const createAccount = async ({ username, password, name, role, officerId }) => {
  if (typeof username !== 'string' || !USERNAME_PATTERN.test(username.trim())) {
    throw new AppError('Username must be 3 to 30 letters, numbers, dots, dashes or underscores.', 400);
  }
  if (
    typeof password !== 'string' ||
    password.length < MIN_PASSWORD ||
    Buffer.byteLength(password) > MAX_PASSWORD
  ) {
    throw new AppError(`Password must be ${MIN_PASSWORD} to ${MAX_PASSWORD} characters.`, 400);
  }
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 80) {
    throw new AppError('Name is required (80 characters at most).', 400);
  }
  if (officerId !== undefined && typeof officerId !== 'string') {
    throw new AppError('Officer ID must be text.', 400);
  }

  if (await User.exists({ username: username.trim() })) {
    throw new AppError('That username is already taken.', 409);
  }

  return User.create({
    username: username.trim(),
    passwordHash: await bcrypt.hash(password, 12),
    role,
    name: name.trim(),
    // Left out when empty: a stored null would collide on the unique index.
    officerId: officerId?.trim() || undefined
  });
};

// Public sign-up can only ever create a normal user.
const register = async ({ username, password, name }) => {
  const user = await createAccount({ username, password, name, role: 'USER' });
  return { token: signToken(user), user: toPublicUser(user) };
};

const login = async (username, password) => {
  const invalid = () => new AppError('Invalid username or password.', 401);

  // Strings only, so a query object can't be smuggled into the lookup.
  if (typeof username !== 'string' || typeof password !== 'string') {
    throw invalid();
  }

  const user = await User.findOne({ username: username.trim(), active: true });

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw invalid();
  }

  return { token: signToken(user), user: toPublicUser(user) };
};

module.exports = {
  login,
  register,
  createAccount,
  toPublicUser
};
