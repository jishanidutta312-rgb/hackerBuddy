// Login and signup forms: send JSON to the API, show the error, or go to the dashboard.
document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector("form[data-auth]");
  if (!form) return;

  const errorBox = document.getElementById("form-error");
  const submit = form.querySelector("button[type=submit]");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    errorBox.textContent = "";
    submit.disabled = true;

    try {
      await HB.api(form.dataset.auth, { method: "POST", body: Object.fromEntries(new FormData(form)) });
      window.location.href = "/dashboard";
    } catch (err) {
      errorBox.textContent = err.message;
      submit.disabled = false;
    }
  });
});