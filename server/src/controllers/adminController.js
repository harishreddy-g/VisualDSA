import User from '../models/User.js';

const publicFields = 'name email role createdAt emailVerified progress streak';
export const listUsers = async (_req, res, next) => {
  try {
    res.json(await User.find().select(publicFields).lean());
  } catch (error) {
    next(error);
  }
};

export const updateUserRole = async (req, res, next) => {
  if (!['student', 'admin'].includes(req.body?.role) || !/^[a-f0-9]{24}$/i.test(req.params.id)) {
    return res.status(400).json({ message: 'Invalid user or role.' });
  }
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { role: req.body.role }, { new: true }).select(
      publicFields,
    );
    if (!user) return res.status(404).json({ message: 'User not found.' });
    res.json(user);
  } catch (error) {
    next(error);
  }
};
