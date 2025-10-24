let vokabeln = {};
let fortschritt = {};

function ladeCSV() {
  fetch("woerter.csv")
    .then(response => response.text())
    .then(text => {
      const parsed = Papa.parse(text.trim(), { delimiter: ";", skipEmptyLines: true });
      parsed.data.forEach(([englisch, deutsch]) => {
        if (englisch && deutsch) {
          vokabeln[englisch.toLowerCase()] = deutsch.toLowerCase();
        }
      });
      const gespeicherterFortschritt = localStorage.getItem("fortschritt");
      if (gespeicherterFortschritt) {
        fortschritt = JSON.parse(gespeicherterFortschritt);
      }
      frageStellen();
    });
}

function wortAuswaehlen() {
  const keys = Object.keys(vokabeln);
  keys.sort((a, b) => {
    const aData = fortschritt[a] || { correct: 0, wrong: 0, reverse_mode: 0 };
    const bData = fortschritt[b] || { correct: 0, wrong: 0, reverse_mode: 0 };
    const aScore = aData.correct - aData.wrong + (aData.reverse_mode > 0 ? 5 : 0);
    const bScore = bData.correct - bData.wrong + (bData.reverse_mode > 0 ? 5 : 0);
    return aScore - bScore;
  });
  return keys[0];
}

function frageStellen() {
  const wort = wortAuswaehlen();
  const eintrag = fortschritt[wort] || { correct: 0, wrong: 0, reverse_mode: 0 };

  if (eintrag.correct >= 20 && eintrag.reverse_mode === 0) {
    eintrag.reverse_mode = 5;
  }

  fortschritt[wort] = eintrag;

  const frage = eintrag.reverse_mode > 0
    ? `Was heißt "${wort}" auf Deutsch?`
    : `Was heißt "${vokabeln[wort]}" auf Englisch?`;

  document.getElementById("frage").textContent = frage;
  document.getElementById("frage").dataset.wort = wort;
  document.getElementById("frage").dataset.richtung = eintrag.reverse_mode > 0 ? "reverse" : "normal";
  document.getElementById("antwort").value = "";
  document.getElementById("feedback").textContent = "";
}

function prüfen() {
  const wort = document.getElementById("frage").dataset.wort;
  const richtung = document.getElementById("frage").dataset.richtung;
  const eingabe = document.getElementById("antwort").value.trim().toLowerCase();
  const eintrag = fortschritt[wort];

  let korrekt = false;
  if (richtung === "reverse") {
    korrekt = eingabe === vokabeln[wort];
    eintrag.reverse_mode--;
  } else {
    korrekt = eingabe === wort;
  }

  if (korrekt) {
    eintrag.correct++;
    document.getElementById("feedback").textContent = "✅ Richtig!";
  } else {
    eintrag.wrong++;
    const korrektAntwort = richtung === "reverse" ? vokabeln[wort] : wort;
    document.getElementById("feedback").textContent = `❌ Falsch. Richtig: ${korrektAntwort}`;
  }

  localStorage.setItem("fortschritt", JSON.stringify(fortschritt));
  frageStellen();
}

function exportFortschritt() {
  const blob = new Blob([JSON.stringify(fortschritt, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "fortschritt.json";
  link.click();
}

function importFortschritt() {
  const fileInput = document.getElementById("importFile");
  const file = fileInput.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      fortschritt = JSON.parse(e.target.result);
      localStorage.setItem("fortschritt", JSON.stringify(fortschritt));
      frageStellen();
    } catch {
      alert("Ungültige Datei");
    }
  };
  reader.readAsText(file);
}

window.onload = ladeCSV;
