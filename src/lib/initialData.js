// Some pages arrive with their data inside, see api/_lib/pageTemplate.js
export const readInitialData = (id) => {
  const element = document.getElementById(id);
  return element ? JSON.parse(element.textContent) : null;
};
