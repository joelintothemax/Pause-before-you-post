export function createSingleFlightAction(action) {
  if (typeof action !== "function") {
    throw new TypeError("action must be a function");
  }

  let inFlight = false;
  return async (...args) => {
    if (inFlight) return false;
    inFlight = true;
    try {
      await action(...args);
      return true;
    } finally {
      inFlight = false;
    }
  };
}

export function createLatestRequestGate() {
  let latestRequest = 0;
  return {
    begin() {
      latestRequest += 1;
      return latestRequest;
    },
    isCurrent(requestId) {
      return requestId === latestRequest;
    },
    invalidate() {
      latestRequest += 1;
    },
  };
}
