/* Contact Us: client-side validation, then POST /api/contact-submissions (Laravel).
   The campus list comes from GET /api/contact/options. */
(function () {
  'use strict';

  var form = document.getElementById('contact-form');
  if (!form) return;

  var alertBox = document.getElementById('form-alert');
  var alertText = document.getElementById('form-alert-text');
  var successSection = document.getElementById('contact-success');
  var formSection = document.getElementById('contact-form-section');
  var leadText = document.getElementById('page-lead');
  var successTitle = document.getElementById('success-title');

  var API = (location.protocol === 'https:' ? 'https:' : 'http:') + '//' + (location.hostname || '127.0.0.1') + ':8001/api';
  var csrf = '';

  function api(path, opts) {
    return fetch(API + path, Object.assign({ credentials: 'include' }, opts)).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (body) {
        if (!r.ok) {
          var msg = body.message || 'Your message could not be sent. Please try again.';
          if (body.errors) msg = Object.keys(body.errors).map(function (k) { return body.errors[k][0]; }).join(' ');
          throw new Error(msg);
        }
        return body;
      });
    });
  }

  function sendToApi(payload) {
    var token = csrf ? Promise.resolve(csrf) : api('/auth/csrf', { headers: { Accept: 'application/json' } }).then(function (b) { return (csrf = b.csrfToken || ''); });
    return token.then(function (t) {
      return api('/contact-submissions', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-CSRF-TOKEN': t },
        body: JSON.stringify(payload)
      });
    });
  }

  (function loadCampuses() {
    var select = form.elements.campus;
    api('/contact/options', { headers: { Accept: 'application/json' } }).then(function (o) {
      if (!o.campuses || !o.campuses.length) return;
      while (select.options.length > 1) select.remove(1);
      o.campuses.forEach(function (c) {
        var opt = document.createElement('option');
        opt.value = String(c.id); opt.textContent = c.name;
        select.appendChild(opt);
      });
    }).catch(function () { /* keep the built-in list; campus is then not saved */ });
  })();

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var WARN_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false"><path d="M12 3.5l9.5 16.5h-19L12 3.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 10v4.5M12 17.2v.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  var rules = {
    name: function (v) { v = v.trim(); if (!v) return 'This field is required'; if (v.length > 120) return 'Please use 120 characters or fewer'; return ''; },
    email: function (v) { v = v.trim(); if (!v) return 'This field is required'; if (v.length > 190 || !EMAIL_RE.test(v)) return 'Please enter a valid email address'; return ''; },
    subject: function (v) { v = v.trim(); if (!v) return 'This field is required'; if (v.length > 220) return 'Please use 220 characters or fewer'; return ''; },
    campus: function (v) { return v ? '' : 'Please select a campus or department'; },
    message: function (v) { v = v.trim(); if (!v) return 'This field is required'; if (v.length < 10) return 'Please write at least 10 characters'; if (v.length > 5000) return 'Please use 5000 characters or fewer'; return ''; },
    robot: function (_v, el) { return el.checked ? '' : 'Please confirm that you are not a robot'; }
  };

  var fields = Object.keys(rules).map(function (name) {
    var el = form.elements[name];
    var wrap = el.closest('.field');
    return { name: name, el: el, wrap: wrap, error: wrap.querySelector('.field-error') };
  });

  var submitted = false; // live re-validation only starts after the first submit attempt

  function setError(f, msg) {
    f.wrap.classList.toggle('has-error', !!msg);
    f.el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (msg) {
      f.error.innerHTML = WARN_ICON + '<span></span>';
      f.error.lastChild.textContent = msg;
      f.error.hidden = false;
      f.el.setAttribute('aria-describedby', f.error.id);
    } else {
      f.error.hidden = true;
      f.error.textContent = '';
      f.el.removeAttribute('aria-describedby');
    }
  }

  function validateField(f) {
    var msg = rules[f.name](f.el.value, f.el);
    setError(f, msg);
    return msg;
  }

  function updateAlert() {
    var count = fields.filter(function (f) { return f.wrap.classList.contains('has-error'); }).length;
    if (!count) { alertBox.hidden = true; return; }
    alertText.textContent = 'Please fix the ' + count + (count === 1 ? ' error' : ' errors') + ' below and try again.';
    alertBox.hidden = false;
  }

  fields.forEach(function (f) {
    var evt = (f.el.type === 'checkbox' || f.el.tagName === 'SELECT') ? 'change' : 'input';
    f.el.addEventListener(evt, function () {
      if (!submitted) return;
      validateField(f);
      updateAlert();
    });
    f.el.addEventListener('blur', function () {
      if (submitted && f.el.value !== '' ) { validateField(f); updateAlert(); }
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    submitted = true;
    var firstInvalid = null;
    fields.forEach(function (f) {
      if (validateField(f) && !firstInvalid) firstInvalid = f;
    });
    updateAlert();

    if (firstInvalid) {
      alertBox.focus();
      return; // values are left untouched so the user keeps what they typed
    }

    var submit = form.querySelector('[type="submit"]');
    if (submit) submit.disabled = true;
    sendToApi({
      fullName: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      subject: form.elements.subject.value.trim(),
      campusId: /^\d+$/.test(form.elements.campus.value) ? parseInt(form.elements.campus.value, 10) : null,
      type: 'inquiry',
      message: form.elements.message.value.trim()
    }).then(showSuccess).catch(function (err) {
      alertText.textContent = err.message || 'Your message could not be sent. Please try again.';
      alertBox.hidden = false;
      alertBox.focus();
    }).then(function () { if (submit) submit.disabled = false; });
  });

  function showSuccess() {
    formSection.hidden = true;
    if (leadText) leadText.hidden = true;
    successSection.hidden = false;
    document.title = 'Message sent | Contact Us | Pangasinan State University';
    successTitle.focus();
    window.scrollTo({ top: 0 });
  }
})();
