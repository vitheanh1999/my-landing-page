export function getDomNodes() {
  return {
    loginForm: document.getElementById("login-form"),
    loginEmailInput: document.getElementById("login-email"),
    loginPasswordInput: document.getElementById("login-password"),
    loginButton: document.getElementById("login-button"),
    loginStatusEl: document.getElementById("login-status"),

    loginView: document.getElementById("login-view"),
    landingView: document.getElementById("landing-view"),
    welcomeTitle: document.getElementById("welcome-title"),
    logoutButton: document.getElementById("logout-button"),

    signupForm: document.getElementById("signup-form"),
    nameInput: document.getElementById("name"),
    emailInput: document.getElementById("email"),
    companyInput: document.getElementById("company"),
    submitButton: document.getElementById("submit-button"),
    signupStatusEl: document.getElementById("form-status")
  };
}
