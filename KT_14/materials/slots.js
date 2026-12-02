// C14 Ex3 — ETTE ANTUD pesade mudel. check-hosting.js kasutab teda, et
// võrrelda sinu eelvaadet päris vahetusega.
//
// Vahetus liigutab koodi ja kõik seaded, mis ei ole kleepuvad; `sticky`
// loendis olevad seaded jäävad sinna pessa, kus nad olid.
export function makeSlots({ production, staging }, sticky) {
  const state = { production: { ...production }, staging: { ...staging } };
  return {
    state: () => ({ production: { ...state.production }, staging: { ...state.staging } }),
    swap() {
      const newProduction = { ...state.staging };
      const newStaging = { ...state.production };
      for (const key of sticky) {
        newProduction[key] = state.production[key];
        newStaging[key] = state.staging[key];
      }
      state.production = newProduction;
      state.staging = newStaging;
      return { ...state.production };
    },
  };
}
