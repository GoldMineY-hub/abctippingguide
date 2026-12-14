// Cheat sheet signup forms (all elements with class "cs-form").
// Adds the time and JavaScript checks the server expects, then posts without leaving the page.
(function () {
  var forms = document.querySelectorAll('form.cs-form');
  if (!forms.length) return;
  var ts = Date.now();
  forms.forEach(function (f) {
    f.querySelector('[name=ts]').value = ts;
    f.querySelector('[name=js]').value = 'ok-' + (ts % 9973);
    f.querySelector('[name=page]').value = location.pathname;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = f.querySelector('button[type=submit]');
      var msg = f.querySelector('.cs-msg');
      var email = f.querySelector('[name=EMAIL]');
      if (!email.value || !email.checkValidity()) {
        msg.textContent = 'Please enter a valid email address.';
        msg.className = 'cs-msg cs-err';
        email.focus();
        return;
      }
      btn.disabled = true;
      btn.textContent = 'Sending...';
      msg.textContent = '';
      fetch('/api/cheatsheet', { method: 'POST', body: new FormData(f) })
        .then(function (r) { return r.json().catch(function () { return {}; }); })
        .then(function (d) {
          if (d && d.success) {
            f.innerHTML = '<p class="cs-done" role="status"><strong>Almost there!</strong> Check your inbox and click the button in our email. Then the cheat sheet is on its way. No email? Look in your spam folder.</p>';
            try { localStorage.setItem('abc_cs_signed', '1'); } catch (x) {}
          } else {
            msg.textContent = (d && d.message) || 'Something went wrong. Please try again.';
            msg.className = 'cs-msg cs-err';
            btn.disabled = false;
            btn.textContent = 'Send me the cheat sheet';
          }
        })
        .catch(function () {
          msg.textContent = 'No connection. Please try again.';
          msg.className = 'cs-msg cs-err';
          btn.disabled = false;
          btn.textContent = 'Send me the cheat sheet';
        });
    });
  });
})();
