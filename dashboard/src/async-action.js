export function createExclusiveAction(action, onBusyChange = () => {}) {
  let inFlight = false;

  return async (...args) => {
    if (inFlight) return false;
    inFlight = true;
    onBusyChange(true);
    try {
      await action(...args);
      return true;
    } finally {
      inFlight = false;
      onBusyChange(false);
    }
  };
}
