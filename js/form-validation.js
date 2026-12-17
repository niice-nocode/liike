// ------------------------- Live Form Validation (Basic) - Osmo Supply -------------------------
// Osmo code kept as delivered. Used by Form / Contact (contact page).
function initBasicFormValidation() {
  const forms = document.querySelectorAll('[data-form-validate]');

  forms.forEach((formContainer) => {
    const startTime = new Date().getTime();

    const form = formContainer.querySelector('form');
    if (!form) return;

    const validateFields = form.querySelectorAll('[data-validate]');
    const dataSubmit = form.querySelector('[data-submit]');
    if (!dataSubmit) return;

    const realSubmitInput = dataSubmit.querySelector('input[type="submit"]');
    if (!realSubmitInput) return;

    function isSpam() {
      const currentTime = new Date().getTime();
      return currentTime - startTime < 5000;
    }

    function validateAndStartLiveValidationForAll() {
      let allValid = true;
      let firstInvalidField = null;

      validateFields.forEach(function (fieldGroup) {
        const input = fieldGroup.querySelector('input, textarea');
        if (!input) return;

        input.__validationStarted = true;

        updateFieldStatus(fieldGroup);

        if (!isValid(fieldGroup)) {
          allValid = false;
          if (!firstInvalidField) {
            firstInvalidField = input;
          }
        }
      });

      if (!allValid && firstInvalidField) {
        firstInvalidField.focus();
      }

      return allValid;
    }

    function isValid(fieldGroup) {
      const input = fieldGroup.querySelector('input, textarea');
      if (!input) return false;

      let valid = true;
      const min = parseInt(input.getAttribute('min')) || 0;
      const max = parseInt(input.getAttribute('max')) || Infinity;
      const value = input.value.trim();
      const length = value.length;

      if (input.type === 'email') {
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        valid = emailPattern.test(value);
      } else {
        if (input.hasAttribute('min') && length < min) valid = false;
        if (input.hasAttribute('max') && length > max) valid = false;
      }

      return valid;
    }

    function updateFieldStatus(fieldGroup) {
      const input = fieldGroup.querySelector('input, textarea');
      if (!input) return;

      const value = input.value.trim();

      if (value) {
        fieldGroup.classList.add('is--filled');
      } else {
        fieldGroup.classList.remove('is--filled');
      }

      const valid = isValid(fieldGroup);

      if (valid) {
        fieldGroup.classList.add('is--success');
        fieldGroup.classList.remove('is--error');
      } else {
        fieldGroup.classList.remove('is--success');
        if (input.__validationStarted) {
          fieldGroup.classList.add('is--error');
        } else {
          fieldGroup.classList.remove('is--error');
        }
      }
    }

    validateFields.forEach(function (fieldGroup) {
      const input = fieldGroup.querySelector('input, textarea');
      if (!input) return;

      input.__validationStarted = false;

      input.addEventListener('input', function () {
        const value = input.value.trim();
        const length = value.length;
        const min = parseInt(input.getAttribute('min')) || 0;
        const max = parseInt(input.getAttribute('max')) || Infinity;

        if (!input.__validationStarted) {
          if (input.type === 'email') {
            if (isValid(fieldGroup)) input.__validationStarted = true;
          } else {
            if (
              (input.hasAttribute('min') && length >= min) ||
              (input.hasAttribute('max') && length <= max)
            ) {
              input.__validationStarted = true;
            }
          }
        }

        if (input.__validationStarted) {
          updateFieldStatus(fieldGroup);
        }
      });

      input.addEventListener('blur', function () {
        input.__validationStarted = true;
        updateFieldStatus(fieldGroup);
      });
    });

    dataSubmit.addEventListener('click', function () {
      if (validateAndStartLiveValidationForAll()) {
        if (isSpam()) {
          alert('Form submitted too quickly. Please try again.');
          return;
        }
        form.requestSubmit(realSubmitInput);
      }
    });

    form.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' && event.target.tagName !== 'TEXTAREA') {
        event.preventDefault();
        if (validateAndStartLiveValidationForAll()) {
          if (isSpam()) {
            alert('Form submitted too quickly. Please try again.');
            return;
          }
          form.requestSubmit(realSubmitInput);
        }
      }
    });
  });
}

// Initialize Basic Form Validation
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initBasicFormValidation);
} else {
  initBasicFormValidation();
}
