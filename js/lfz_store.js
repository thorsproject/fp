export const registrations = ["D-GBRE", "D-GFRA", "D-GGYR", "D-GMUC", "D-GPHX", "D-GRLG", "D-GVIE", "D-GVRB", "D-GZAD", "D-GZRH", "D-3A120", "D-3A121", "D-3A146"];
export const endpoint = "https://api.github.com/repos/thorsproject/fp/contents/data/lfz.json";

export function validate(values) {
  return values && Object.keys(values).length === registrations.length &&
    registrations.every(name => typeof values[name] === "string" && /^GAF[0-9]+$/.test(values[name]));
}

export async function readCallsigns() {
  const response = await fetch(endpoint + "?ref=main", {
    cache: "no-store",
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error("GitHub nicht erreichbar");
  const file = await response.json();
  const values = JSON.parse(atob(file.content));
  if (!file.sha || !validate(values)) throw new Error("Ungültige LFZ-Datei");
  return { values, sha: file.sha };
}
