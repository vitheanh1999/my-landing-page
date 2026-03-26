import { login, signup } from "./api.js";
import { getDomNodes } from "./dom.js";
import { clearSession, readSession, saveSession } from "./session.js";
import { setStatus } from "./status.js";
import { validateLoginForm, validateSignupForm } from "./validation.js";
import { showLandingView, showLoginView } from "./views.js";

const dom = getDomNodes();

dom.loginForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const validationError = validateLoginForm(dom);
  if (validationError) {
    setStatus(dom.loginStatusEl, "error", validationError);
    return;
  }

  if (dom.loginButton) {
    dom.loginButton.disabled = true;
  }
  setStatus(dom.loginStatusEl, "loading", "Logging in...");

  try {
    const body = await login({
      email: dom.loginEmailInput.value.trim().toLowerCase(),
      password: dom.loginPasswordInput.value
    });

    saveSession(body.user);
    dom.loginForm?.reset();
    setStatus(dom.loginStatusEl, "success", "Login successful.");
    showLandingView(dom, body.user);
  } catch (error) {
    setStatus(dom.loginStatusEl, "error", error.message || "Login failed. Please try again.");
  } finally {
    if (dom.loginButton) {
      dom.loginButton.disabled = false;
    }
  }
});

dom.logoutButton?.addEventListener("click", () => {
  clearSession();
  setStatus(dom.loginStatusEl, "idle", "");
  setStatus(dom.signupStatusEl, "idle", "");
  showLoginView(dom);
});

dom.signupForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const validationError = validateSignupForm(dom);
  if (validationError) {
    setStatus(dom.signupStatusEl, "error", validationError);
    return;
  }

  if (dom.submitButton) {
    dom.submitButton.disabled = true;
  }
  setStatus(dom.signupStatusEl, "loading", "Saving signup...");

  const payload = {
    name: dom.nameInput.value.trim(),
    email: dom.emailInput.value.trim().toLowerCase(),
    company: dom.companyInput.value.trim(),
    source: "landing-page"
  };

  try {
    await signup(payload);
    dom.signupForm?.reset();
    setStatus(dom.signupStatusEl, "success", "Invite saved. We will contact them shortly.");
  } catch (error) {
    setStatus(dom.signupStatusEl, "error", error.message || "Signup failed. Please try again.");
  } finally {
    if (dom.submitButton) {
      dom.submitButton.disabled = false;
    }
  }
});

const existingSession = readSession();
if (existingSession) {
  showLandingView(dom, existingSession);
} else {
  showLoginView(dom);
}
