import { endpoint, readCallsigns, registrations, validate } from "./lfz_store.js";

const form = document.querySelector("form");
const status = document.querySelector('[role="status"]');
const token = form.querySelector("input");
const button = form.querySelector("button");

async function prepare() {
  if (window.top !== window || location.origin !== "https://thorsproject.github.io") {
    throw new Error("Bitte über die Flight-Planning-Website öffnen.");
  }
  const changes = JSON.parse(decodeURIComponent(location.hash.slice(1)));
  const { values, sha } = await readCallsigns();
  if (!Object.keys(changes).length) throw new Error("Keine Änderungen.");
  for (const [name, pair] of Object.entries(changes)) {
    if (!registrations.includes(name) || !Array.isArray(pair) || pair.length !== 2 ||
        values[name] !== pair[0]) {
      throw new Error("Abweichender GitHub-Stand. Bitte App neu laden und Änderungen prüfen.");
    }
    values[name] = pair[1];
    if (!validate(values)) throw new Error("Ungültiges Callsign.");
    const row = document.createElement("li");
    row.textContent = name + " · " + pair.join(" → ");
    document.getElementById("changes").append(row);
  }

  status.textContent = "";
  form.hidden = false;
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    status.textContent = "Speichere …";
    const headers = {
      Authorization: "Bearer " + token.value.trim(),
      "Content-Type": "application/json",
    };
    token.value = "";
    try {
      const response = await fetch(endpoint, {
        method: "PUT",
        headers,
        redirect: "error",
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          branch: "main",
          sha,
          message: "LFZ-Callsigns aktualisieren",
          content: btoa(JSON.stringify(values, null, 2) + "\n"),
        }),
      });
      if (response.status === 409 || response.status === 422) {
        form.hidden = true;
        status.textContent = "Änderungskonflikt. Bitte App neu laden und GitHub-Stand prüfen.";
        return;
      }
      if (!response.ok) {
        status.textContent = "GitHub lehnt die Änderung ab (" + response.status + "). Bitte Token und Schreibrechte prüfen.";
        button.disabled = false;
        return;
      }
    } catch {
      form.hidden = true;
      status.textContent = "Keine Bestätigung erhalten. Bitte App neu laden und Stand prüfen.";
      return;
    }
    form.hidden = true;
    status.textContent = "Für alle gespeichert. Du kannst diesen Tab schließen. Falls nötig, App neu laden.";
    if ("BroadcastChannel" in window) {
      const channel = new BroadcastChannel("fp-lfz");
      channel.postMessage(values);
      channel.close();
    }
  });
}

prepare().catch(error => {
  status.textContent = "Speichern nicht möglich. " + error.message;
});
