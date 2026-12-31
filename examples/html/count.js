const words = document.querySelector("#count");
let count = 0;
document.querySelector("button").addEventListener("click", () => {
  count += 1;
  words.textContent = `Pressed ${count}`;
});
