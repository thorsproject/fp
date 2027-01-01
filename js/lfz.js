// ------------------ LFZ / CALL SIGN ------------------
function getLFZ() {
  return JSON.parse(localStorage.getItem("lfzData") ||
    JSON.stringify([
      {name:"D-GBRE", cs:"GAF513"},
      {name:"D-GFRA", cs:"GAF514"},
      {name:"D-GGYR", cs:"GAF512"},
      {name:"D-GMUC", cs:"GAF515"},
      {name:"D-GPHX", cs:"GAF516"},
      {name:"D-GRLG", cs:"GAF517"},
      {name:"D-GVIE", cs:"GAF510"},
      {name:"D-GVRB", cs:"GAF518"},
      {name:"D-GZAD", cs:"GAF511"},
      {name:"D-GZRH", cs:"GAF519"},
      {name:"D-3A120", cs:"GAF512"},
      {name:"D-3A121", cs:"GAF512"},
      {name:"D-3A146", cs:"GAF512"}
    ])
  );
}

function getTAC() {
  return JSON.parse(localStorage.getItem("tacData") ||
    JSON.stringify(["CARCL","MADCT","PLSTC"])
  );
}

function initLFZSettings(updateCallSign) {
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
  const aircraft = getLFZ();
  const inputs = aircraft.map(({ name, cs }) => {
    const row = document.createElement("label");
    const registration = document.createElement("span");
    registration.textContent = name;
    const input = document.createElement("input");
    input.className = "c-input";
    input.inputMode = "numeric";
    input.pattern = "[0-9]+";
    input.required = true;
    input.title = "Bitte nur Ziffern eingeben";
    input.value = cs.replace(/^GAF/, "");
    row.append(registration, "GAF", input);
    rows.append(row);
    return input;
  });

  form.addEventListener("input", () => {
    status.textContent = "Noch nicht gespeichert";
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const updated = aircraft.map((lfz, i) => ({
      ...lfz,
      cs: "GAF" + inputs[i].value,
    }));
    try {
      localStorage.setItem("lfzData", JSON.stringify(updated));
    } catch {
      status.textContent = "Speichern fehlgeschlagen. Bitte Browserspeicher prüfen.";
      return;
    }
    updateCallSign();
    status.textContent = "Gespeichert";
  });
}

export function initLFZ() {

  const lfzSelect = document.getElementById("lfzSelect");
  const tacSelect = document.getElementById("tacSelect");
  const callSignDisplay = document.getElementById("callSignDisplay");

  if (!lfzSelect || !tacSelect || !callSignDisplay) return;

  function loadLFZ(){
    lfzSelect.innerHTML = "<option value=''>-- wählen --</option>";

    getLFZ().forEach((l, i) => {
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

    const lfzData = getLFZ();
    const tacData = getTAC();

    if (tacVal !== "") {
      callSignDisplay.textContent = tacData[tacVal];
    }
    else if (lfzVal !== "") {
      callSignDisplay.textContent = lfzData[lfzVal].cs;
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
  initLFZSettings(updateCallSign);
}
