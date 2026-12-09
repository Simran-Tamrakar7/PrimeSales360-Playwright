// Shared test data
import 'dotenv/config';

// Valid credentials come from .env only
export const credentials = {
  username: process.env.APP_USERNAME ?? '',
  password: process.env.APP_PASSWORD ?? '',
};

// Saved login session used by protected tests
export const authFile = 'playwright/.auth/user.json';

// Invalid data for negative login tests
export const invalidCredentials = {
  username: 'invalid_user_qa',
  password: 'WrongPass123',
};

// Expected login messages
export const loginMessages = {
  wrongCredentials: 'These credentials do not match our records.',
  emptyUsername: 'User Name Cannot Be Empty!!',
  emptyPassword: 'Password Cannot Be Empty!!',
};
