export function setStatus(element, state, message) {
  if (!element) {
    return;
  }

  element.dataset.state = state;
  element.textContent = message;
}
