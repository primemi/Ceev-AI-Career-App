export interface CreateAccountInput {
  fullName: string;
  email: string;
  password: string;
}

export interface SignInInput {
  email: string;
  password: string;
}

export interface AuthValidationResult {
  valid: boolean;
  error?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateCreateAccountInput(
  input: CreateAccountInput
): AuthValidationResult {
  if (input.fullName.trim().length < 2) {
    return {
      valid: false,
      error: 'Please enter your full name (at least 2 characters).',
    };
  }

  if (!EMAIL_PATTERN.test(input.email.trim())) {
    return {
      valid: false,
      error: 'Please enter a valid email address.',
    };
  }

  if (input.password.length < 6) {
    return {
      valid: false,
      error: 'Password must be at least 6 characters long.',
    };
  }

  return { valid: true };
}

export function validateSignInInput(input: SignInInput): AuthValidationResult {
  if (!EMAIL_PATTERN.test(input.email.trim())) {
    return {
      valid: false,
      error: 'Please enter a valid email address.',
    };
  }

  if (input.password.length < 6) {
    return {
      valid: false,
      error: 'Please enter your password (at least 6 characters).',
    };
  }

  return { valid: true };
}
