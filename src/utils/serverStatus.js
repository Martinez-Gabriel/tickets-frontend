// Simple in-memory server status broadcaster
const listeners = new Set();
let _serverDown = false;

export const subscribeServerStatus = (cb) => {
  listeners.add(cb);
  try {
    cb(_serverDown);
  } catch (e) {
    // ignore listener errors
  }
  return () => listeners.delete(cb);
};

export const setServerDown = (v) => {
  if (_serverDown === !!v) return;
  _serverDown = !!v;
  for (const cb of Array.from(listeners)) {
    try {
      cb(_serverDown);
    } catch (e) {
      // ignore
    }
  }
};

export const getServerDown = () => _serverDown;

export default {
  subscribeServerStatus,
  setServerDown,
  getServerDown,
};
