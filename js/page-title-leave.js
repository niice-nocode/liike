// ------------------------- Change Page Title on Leave by Osmo -------------------------
// Liike: alternative tab title while the visitor is on another tab/window.

const documentTitleStore = document.title;
const documentTitleOnBlur = "Wil je wel social worden?👀"; // Define your custom title here

// Set original title if user is on the site
window.addEventListener("focus", () => {
  document.title = documentTitleStore;
});

// If user leaves tab, set the alternative title
window.addEventListener("blur", () => {
  document.title = documentTitleOnBlur;
});
