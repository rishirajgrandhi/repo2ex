// BMI categories with a color for the displayed result.
const CATEGORIES = [
  { max: 18.5, label: "Underweight", color: "#3b82f6" },
  { max: 25, label: "Normal weight", color: "#16a34a" },
  { max: 30, label: "Overweight", color: "#f59e0b" },
  { max: Infinity, label: "Obese", color: "#dc2626" },
];

const form = document.getElementById("bmi-form");
const errorEl = document.getElementById("error");
const resultEl = document.getElementById("result");
const bmiNumberEl = document.getElementById("bmi-number");
const bmiCategoryEl = document.getElementById("bmi-category");

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const heightCm = parseFloat(document.getElementById("height").value);
  const weightKg = parseFloat(document.getElementById("weight").value);

  if (!isFinite(heightCm) || !isFinite(weightKg) || heightCm <= 0 || weightKg <= 0) {
    showError("Please enter a valid height and weight.");
    return;
  }

  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  const category = CATEGORIES.find((c) => bmi < c.max);

  errorEl.textContent = "";
  bmiNumberEl.textContent = bmi.toFixed(1);
  bmiCategoryEl.textContent = category.label;
  bmiCategoryEl.style.color = category.color;
  resultEl.hidden = false;
});

function showError(message) {
  errorEl.textContent = message;
  resultEl.hidden = true;
}
