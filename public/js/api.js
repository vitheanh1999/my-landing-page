import { ENDPOINTS } from "./constants.js";

async function postJson(url, payload, fallbackError) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(body?.error || fallbackError);
  }

  return body;
}

export function login(payload) {
  return postJson(ENDPOINTS.login, payload, "Login failed. Please try again.");
}

export function signup(payload) {
  return postJson(ENDPOINTS.signup, payload, "Signup failed. Please try again.");
}
