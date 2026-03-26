export function showLoginView(dom) {
  dom.loginView?.classList.remove("is-hidden");
  dom.landingView?.classList.add("is-hidden");
}

export function showLandingView(dom, user) {
  dom.loginView?.classList.add("is-hidden");
  dom.landingView?.classList.remove("is-hidden");

  if (dom.welcomeTitle) {
    dom.welcomeTitle.textContent = user?.name || "Team Member";
  }
}
