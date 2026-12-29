/**
 * Lógica de copiado accesible para correos de Profesores Jefes.
 * Usa Invoker Commands (command="--copy" + commandfor) con fallback de click
 * para navegadores sin CommandEvent, y Async Clipboard API con feedback en
 * región viva (role="status").
 */
(function () {
  'use strict';

  const timers = new WeakMap();
  let lastMessage = '';

  function legacyCopy(text) {
    const previousFocus = document.activeElement;
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.setAttribute('aria-hidden', 'true');
    field.style.position = 'fixed';
    field.style.insetBlockStart = '0';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      field.remove();
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus({ preventScroll: true });
      }
    }
  }

  function report(button, ok) {
    const tip = button.nextElementSibling;
    if (!tip) return;

    const existingTimer = timers.get(button);
    if (existingTimer) clearTimeout(existingTimer);

    button.removeAttribute('data-copied');
    button.removeAttribute('data-failed');

    let message = ok ? 'Correo copiado' : 'No se pudo copiar';
    // Evita que VoiceOver omita mensajes repetidos idénticos
    if (message === lastMessage) message += '\u00A0';
    lastMessage = message;

    tip.textContent = '';
    void button.offsetWidth;
    button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
    requestAnimationFrame(() => {
      tip.textContent = message;
    });

    timers.set(
      button,
      setTimeout(() => {
        button.removeAttribute('data-copied');
        button.removeAttribute('data-failed');
        tip.textContent = '';
      }, 2200)
    );
  }

  async function copy(button, target) {
    const text = target.matches('input, textarea')
      ? target.value.trim()
      : target.innerText.trim();
    if (!text) return;

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        report(button, true);
        return;
      }
      report(button, legacyCopy(text));
    } catch {
      report(button, legacyCopy(text));
    }
  }

  if ('CommandEvent' in window) {
    document.addEventListener(
      'command',
      (event) => {
        if (event.command === '--copy' && event.target) {
          copy(event.source, event.target);
        }
      },
      true
    );
  } else {
    document.addEventListener('click', (event) => {
      if (event.defaultPrevented) return;
      const button = event.target.closest('button[command="--copy"]');
      if (!button) return;
      const targetId = button.getAttribute('commandfor');
      const target = targetId ? document.getElementById(targetId) : null;
      if (target) copy(button, target);
    });
  }

  // Garantiza que el skip link mueva el foco aunque main.js haga preventDefault()
  const skipLink = document.querySelector('.pj-skip-link');
  if (skipLink) {
    skipLink.addEventListener('click', () => {
      const target = document.getElementById('contenido-principal');
      if (target) {
        target.focus({ preventScroll: true });
      }
    });
  }
})();
