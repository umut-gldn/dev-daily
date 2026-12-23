// Reading and writing can fail, for example when the browser blocks storage
export const readPreference = (key, allowed) => {
  try {
    const value = localStorage.getItem(key);
    return allowed.includes(value) ? value : null;
  } catch {
    return null;
  }
};

export const savePreference = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {}
};
