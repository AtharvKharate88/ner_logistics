const authService = require('../services/auth.service');

const login = async (req, res, next) => {
  try {
    const { username, password } = req.body || {};

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username and password are required.'
      });
    }

    const result = await authService.login(username, password);

    return res.json({ success: true, ...result });
  } catch (error) {
    return next(error);
  }
};

const register = async (req, res, next) => {
  try {
    const result = await authService.register(req.body || {});

    return res.status(201).json({ success: true, ...result });
  } catch (error) {
    return next(error);
  }
};

const me = (req, res) =>
  res.json({ success: true, user: authService.toPublicUser(req.user) });

module.exports = {
  login,
  register,
  me
};
