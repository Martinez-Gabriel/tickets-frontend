// serverStatus utility removed in favor of explicit /health polling in App.jsx
// Provide no-op exports to avoid runtime import errors if any file still imports it.

export const subscribeServerStatus = (cb) => {
  // immediately invoke with false to emulate server up
  try {
    cb(false);
  } catch (e) {
    // ignore
  }
  return () => {};
};

export const setServerDown = () => {};
export const getServerDown = () => false;

export default { subscribeServerStatus, setServerDown, getServerDown };
