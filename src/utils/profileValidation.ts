export interface ProfileValidationResult {
  valid: boolean;
  name: string;
  email: string;
  errors: {
    name?: string;
    email?: string;
  };
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateProfileInput(rawName: unknown, rawEmail: unknown): ProfileValidationResult {
  const name = typeof rawName === 'string' ? rawName.trim() : '';
  const email = typeof rawEmail === 'string' ? rawEmail.trim() : '';
  const errors: { name?: string; email?: string } = {};

  if (!name) {
    errors.name = 'Please enter your name.';
  } else if (name.length < 2) {
    errors.name = 'Name must be at least 2 characters.';
  } else if (name.length > 80) {
    errors.name = 'Name must be 80 characters or fewer.';
  }

  if (!email) {
    errors.email = 'Please enter your email address.';
  } else if (email.length > 120 || !EMAIL_REGEX.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  return {
    valid: !errors.name && !errors.email,
    name,
    email,
    errors,
  };
}
