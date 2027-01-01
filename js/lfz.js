import { registrations, readCallsigns, validate } from "./lfz_store.js";

function getTAC() {
  return JSON.parse(localStorage.getItem("tacData") ||
    JSON.stringify(["CARCL","MADCT","PLSTC"])
  );
}

function initLFZSettings(aircraft, warning, updateCallSign) {
  const form = document.getElementById("settingsLFZ");
  if (!form) return;

  const tabs = document.querySelectorAll(".settings-tabs button");
  for (const tab of tabs) {
    tab.addEventListener("click", () => {
      for (const button of tabs) {
        const active = button === tab;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
        document.getElementById(button.getAttribute("aria-controls")).hidden = !active;
      }
    });
  }

  const rows = form.querySelector("#lfzRows");
  const status = form.querySelector('[role="status"]');
  status.textContent = warning;
  form.querySelector("button[type=submit]").disabled = !aircraft[0].cs;
  const inputs = aircraft.map(({ name, cs }) => {
    const row = document.createElement("label");
    const registration = document.createElement("span");
    registration.textContent = name;
    const input = document.createElement("input");
    input.disabled = !cs;
    input.className = "c-input";
    input.inputMode = "numeric";
    input.pattern = "[0-9]+";
    input.required = true;
    input.title = "Bitte nur Ziffern eingeben";
    input.value = cs.slice(3);
    row.append(registration, "GAF", input);
    rows.append(row);
    return input;
  });

  form.addEventListener("input", () => {
    status.textContent = "Noch nicht gespeichert";
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const changes = {};
    aircraft.forEach(({ name, cs }, i) => {
      const next = "GAF" + inputs[i].value;
      if (next !== cs) changes[name] = [cs, next];
    });
    if (!Object.keys(changes).length) {
      status.textContent = "Keine Änderungen";
      return;
    }
    const target = new URL("lfz-save.html", document.baseURI);
    target.hash = encodeURIComponent(JSON.stringify(changes));
    window.open(target, "_blank", "noopener,noreferrer");
    status.textContent = "Bitte im neuen Tab bestätigen.";
  });

  // Erst nach erfolgreichem Commit die Eingaben übernehmen.
  if ("BroadcastChannel" in window) {
    const channel = new BroadcastChannel("fp-lfz");
    channel.onmessage = ({ data }) => {
      if (!validate(data)) return;
      const conflict = aircraft.some(({ name, cs }, i) => {
        const draft = "GAF" + inputs[i].value;
        return draft !== cs && data[name] !== cs && draft !== data[name];
      });
      if (conflict) {
        status.textContent = "Abweichender Stand. Bitte App neu laden und Änderungen prüfen.";
        return;
      }
      aircraft.forEach((lfz, i) => {
        if (inputs[i].value === lfz.cs.slice(3)) inputs[i].value = data[lfz.name].slice(3);
        lfz.cs = data[lfz.name];
      });
      const dirty = aircraft.some(({ cs }, i) => inputs[i].value !== cs.slice(3));
      status.textContent = dirty ? "Weitere Änderungen noch nicht gespeichert" : "Auf GitHub gespeichert";
      updateCallSign();
    };
  }
}

export async function initLFZ() {
  const lfzSelect = document.getElementById("lfzSelect");
  const tacSelect = document.getElementById("tacSelect");
  const callSignDisplay = document.getElementById("callSignDisplay");

  if (!lfzSelect || !tacSelect || !callSignDisplay) return;

  let values;
  let warning = "";
  try {
    values = (await readCallsigns()).values;
  } catch {
    try {
      values = await (await fetch("data/lfz.json", { cache: "no-store", signal: AbortSignal.timeout(6000) })).json();
      if (!validate(values)) throw new Error();
      warning = "Stand der Website. GitHub-Version konnte nicht geprüft werden.";
    } catch {
      values = null;
      warning = "Callsigns nicht verfügbar. Bitte Seite neu laden.";
    }
  }
  // Gespeicherte Flugpläne verwenden die Position in dieser Liste.
  const aircraft = registrations.map(name => ({ name, cs: values?.[name] ?? "" }));

  function loadLFZ(){
    lfzSelect.innerHTML = "<option value=''>-- wählen --</option>";

    aircraft.forEach((l, i) => {
      const opt = document.createElement("option");
      opt.value = i;
      opt.textContent = l.name;
      lfzSelect.appendChild(opt);
    });
  }

  function loadTAC(){
    tacSelect.innerHTML = "<option value=''>-- -- --</option>";

    getTAC().forEach((t, i) => {
      const opt = document.createElement("option");
      opt.value = i;
      opt.textContent = t;
      tacSelect.appendChild(opt);
    });
  }

  function updateCallSign(){

    const tacVal = tacSelect.value;
    const lfzVal = lfzSelect.value;

    const tacData = getTAC();

    if (tacVal !== "") {
      callSignDisplay.textContent = tacData[tacVal];
    }
    else if (lfzVal !== "") {
      callSignDisplay.textContent = aircraft[lfzVal].cs || "GAF fehlt";
    }
    else {
      callSignDisplay.textContent = "";
    }
  }

  lfzSelect.addEventListener("change", updateCallSign);
  tacSelect.addEventListener("change", updateCallSign);

  loadLFZ();
  loadTAC();
  updateCallSign();
  initLFZSettings(aircraft, warning, updateCallSign);
}
