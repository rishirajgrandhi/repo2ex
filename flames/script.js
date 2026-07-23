const form = document.getElementById("flames-form");
const errorEl = document.getElementById("error");
const resultEl = document.getElementById("result");
const iconEl = document.getElementById("result-icon");
const labelEl = document.getElementById("result-label");
const descEl = document.getElementById("result-desc");

// FLAMES meanings, indexed to spell F-L-A-M-E-S.
const FLAMES = [
  { letter: "F", icon: "🤝", label: "Friends", desc: "You two make great friends!" },
  { letter: "L", icon: "❤️", label: "Lovers", desc: "There's romance in the air!" },
  { letter: "A", icon: "🥰", label: "Affectionate", desc: "A warm and caring bond." },
  { letter: "M", icon: "💍", label: "Marriage", desc: "Wedding bells might be ringing!" },
  { letter: "E", icon: "⚔️", label: "Enemies", desc: "Watch out — sparks fly the wrong way." },
  { letter: "S", icon: "👫", label: "Siblings", desc: "You share a sibling-like connection." },
];

// Normalize a name to lowercase letters only.
function clean(name) {
  return name.toLowerCase().replace(/[^a-z]/g, "");
}

// Count the letters left after cancelling out common ones between two names.
function countRemaining(a, b) {
  const first = a.split("");
  const second = b.split("");

  for (let i = 0; i < first.length; i++) {
    const idx = second.indexOf(first[i]);
    if (idx !== -1) {
      first[i] = null;
      second[idx] = null;
    }
  }

  const left = first.filter((c) => c !== null).length;
  const right = second.filter((c) => c !== null).length;
  return left + right;
}

// Eliminate items around the FLAMES circle until one remains.
function playFlames(count) {
  const items = FLAMES.map((item) => ({ ...item }));
  let start = 0;

  while (items.length > 1) {
    const removeIndex = (start + count - 1) % items.length;
    items.splice(removeIndex, 1);
    start = removeIndex % items.length;
  }

  return items[0];
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  errorEl.textContent = "";
  resultEl.hidden = true;

  const a = clean(document.getElementById("name1").value);
  const b = clean(document.getElementById("name2").value);

  if (!a || !b) {
    errorEl.textContent = "Please enter both names using letters.";
    return;
  }

  const count = countRemaining(a, b);

  if (count === 0) {
    errorEl.textContent = "The names cancel out completely — try different names!";
    return;
  }

  const outcome = playFlames(count);
  iconEl.textContent = outcome.icon;
  labelEl.textContent = outcome.label;
  descEl.textContent = outcome.desc;
  resultEl.hidden = false;
});
