// Person D — controller: baca req, panggil service, kirim res.
// Error dari service (HttpError) otomatis diteruskan Express 5 ke errorHandler.
import * as authService from './auth.service.js';
import { validateLogin, validateRegister } from './auth.validation.js';

export async function register(req, res) {
  const errors = validateRegister(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ message: 'Data registrasi tidak valid', errors });
  }

  const result = await authService.register(req.body);
  res.status(201).json(result); // { user, token }
}

export async function login(req, res) {
  const errors = validateLogin(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ message: 'Data login tidak valid', errors });
  }

  const result = await authService.login(req.body);
  res.json(result); // { user, token }
}

// req.user diisi oleh middleware authenticate
export async function me(req, res) {
  const user = await authService.getMe(req.user.id);
  res.json(user);
}
