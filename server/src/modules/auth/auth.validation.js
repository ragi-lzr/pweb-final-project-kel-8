// Person D — validasi input auth.
// Setiap fungsi mengembalikan array errors: [{ field, message }]. Array kosong = valid.

// Pola sederhana: ada teks@teks.teks tanpa spasi
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateEmail(email, errors) {
  if (typeof email !== 'string' || email.trim() === '') {
    errors.push({ field: 'email', message: 'Email wajib diisi' });
  } else if (!EMAIL_PATTERN.test(email.trim())) {
    errors.push({ field: 'email', message: 'Format email tidak valid' });
  }
}

export function validateRegister(body = {}) {
  const errors = [];
  const { name, email, password } = body;

  const trimmedName = typeof name === 'string' ? name.trim() : '';
  if (trimmedName === '') {
    errors.push({ field: 'name', message: 'Nama wajib diisi' });
  } else if (trimmedName.length < 2 || trimmedName.length > 100) {
    errors.push({ field: 'name', message: 'Nama harus 2–100 karakter' });
  }

  validateEmail(email, errors);

  if (typeof password !== 'string' || password === '') {
    errors.push({ field: 'password', message: 'Password wajib diisi' });
  } else if (password.length < 6) {
    errors.push({ field: 'password', message: 'Password minimal 6 karakter' });
  }

  return errors;
}

export function validateLogin(body = {}) {
  const errors = [];
  const { email, password } = body;

  validateEmail(email, errors);
  if (typeof password !== 'string' || password === '') {
    errors.push({ field: 'password', message: 'Password wajib diisi' });
  }

  return errors;
}
