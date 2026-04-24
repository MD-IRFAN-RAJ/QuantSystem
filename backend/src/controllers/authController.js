import { asyncHandler } from '../utils/apiError.js';
import { loginUser, registerUser } from '../services/authService.js';

export const register = asyncHandler(async (req, res) => {
  const user = await registerUser(req.body);
  res.status(201).json({ success: true, data: user });
});

export const login = asyncHandler(async (req, res) => {
  const session = await loginUser(req.body);
  res.status(200).json({ success: true, data: session });
});
