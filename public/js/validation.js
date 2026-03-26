import { EMAIL_REGEX } from "./constants.js";

export function validateLoginForm(dom) {
  const email = dom.loginEmailInput?.value.trim().toLowerCase() || "";
  const password = dom.loginPasswordInput?.value || "";

  if (!EMAIL_REGEX.test(email)) {
    return "Please enter a valid work email.";
  }

  if (password.length < 6) {
    return "Password must be at least 6 characters.";
  }

  return null;
}

export function validateSignupForm(dom) {
  const name = dom.nameInput?.value.trim() || "";
  const email = dom.emailInput?.value.trim().toLowerCase() || "";

  if (!name) {
    return "Please enter your name.";
  }

  if (!EMAIL_REGEX.test(email)) {
    return "Please enter a valid email address.";
  }

  return null;
}
