/**
 * Lógica del directorio Programa PIE:
 * 1) Bloquea la activación de botones con aria-disabled="true" (LinkedIn sin URL)
 *    manteniéndolos enfocables para lectores de pantalla.
 * 2) Soporta hidratación progresiva desde assets/data/equipo-pie.json usando
 *    únicamente DOM APIs seguras (createElement + textContent, sin innerHTML).
 *    Si JS está deshabilitado o fetch falla (ej. file://), el HTML estático permanece intacto.
 */
(function () {
  'use strict';

  const DATA_URL = 'assets/data/equipo-pie.json';
  const ALLOWED_SPECIALTIES = new Set(['to', 'psicologia', 'fono', 'ed-dif']);

  function isValidLinkedInUrl(url) {
    if (typeof url !== 'string' || !url.trim()) return false;
    try {
      const parsed = new URL(url.trim());
      if (parsed.protocol !== 'https:') return false;
      const host = parsed.hostname.toLowerCase();
      return host === 'linkedin.com' || host.endsWith('.linkedin.com');
    } catch {
      return false;
    }
  }

  function createIcon(className) {
    const icon = document.createElement('i');
    icon.className = className;
    icon.setAttribute('aria-hidden', 'true');
    return icon;
  }

  function createLinkedInControl(nombre, linkedinUrl) {
    if (isValidLinkedInUrl(linkedinUrl)) {
      const link = document.createElement('a');
      link.href = linkedinUrl.trim();
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.className = 'pie-btn pie-btn--linkedin';
      link.setAttribute('aria-label', `LinkedIn de ${nombre} (abre en una pestaña nueva)`);
      link.appendChild(createIcon('bi bi-linkedin'));
      const label = document.createElement('span');
      label.textContent = 'LinkedIn';
      link.appendChild(label);
      return link;
    }

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pie-btn pie-btn--linkedin pie-btn--disabled';
    button.setAttribute('aria-disabled', 'true');
    button.setAttribute('aria-label', `LinkedIn de ${nombre} no disponible`);
    button.appendChild(createIcon('bi bi-linkedin'));
    const label = document.createElement('span');
    label.textContent = 'LinkedIn';
    button.appendChild(label);
    return button;
  }

  function buildCard(member) {
    const specialty = ALLOWED_SPECIALTIES.has(member.especialidadClase)
      ? member.especialidadClase
      : 'ed-dif';
    const emailId = `email-${String(member.id || '').replace(/[^a-z0-9-]/gi, '')}`;

    const article = document.createElement('article');
    article.className = `pie-card pie-card--${specialty}`;

    // Header
    const header = document.createElement('header');
    header.className = 'pie-card__header';

    const avatar = document.createElement('span');
    avatar.className = `pie-avatar pie-avatar--${specialty}`;
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = String(member.iniciales || '');

    const heading = document.createElement('div');
    heading.className = 'pie-card__heading';

    const title = document.createElement('h3');
    title.className = 'pie-card__title';
    title.textContent = String(member.nombre || '');

    const role = document.createElement('span');
    role.className = 'pie-card__role';
    role.textContent = String(member.cargo || '');

    heading.appendChild(title);
    heading.appendChild(role);

    if (member.cursos) {
      const courses = document.createElement('span');
      courses.className = 'pie-card__courses';
      courses.appendChild(createIcon('bi bi-mortarboard-fill'));
      const coursesText = document.createElement('span');
      coursesText.textContent = String(member.cursos);
      courses.appendChild(coursesText);
      heading.appendChild(courses);
    }

    header.appendChild(avatar);
    header.appendChild(heading);

    // Academic background (<dl>)
    const credentials = document.createElement('dl');
    credentials.className = 'pie-credentials';

    const fields = [
      {
        icon: 'bi bi-award-fill',
        label: 'Título / Formación',
        value: member.titulo || '[Por confirmar con RR. HH./PIE]'
      },
      {
        icon: 'bi bi-file-earmark-text-fill',
        label: 'Reseña académica',
        value: member.resena || '[Por confirmar con RR. HH./PIE]'
      }
    ];

    fields.forEach((field) => {
      const item = document.createElement('div');
      item.className = 'pie-credentials__item';

      const dt = document.createElement('dt');
      dt.className = 'pie-credentials__label';
      dt.appendChild(createIcon(field.icon));
      const dtText = document.createElement('span');
      dtText.textContent = field.label;
      dt.appendChild(dtText);

      const dd = document.createElement('dd');
      const isPending = String(field.value).startsWith('[Por confirmar');
      dd.className = isPending
        ? 'pie-credentials__value pie-credentials__value--pending'
        : 'pie-credentials__value';
      dd.textContent = String(field.value);

      item.appendChild(dt);
      item.appendChild(dd);
      credentials.appendChild(item);
    });

    // Footer
    const footer = document.createElement('footer');
    footer.className = 'pie-card__footer';

    const emailBox = document.createElement('div');
    emailBox.className = 'pie-email-box';

    const emailText = document.createElement('span');
    emailText.className = 'pie-email-box__address';
    emailText.id = emailId;
    emailText.textContent = String(member.email || '');

    const copyWrap = document.createElement('span');
    copyWrap.className = 'pie-copy';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'pie-copy-btn';
    copyBtn.setAttribute('command', '--copy');
    copyBtn.setAttribute('commandfor', emailId);
    copyBtn.setAttribute('aria-label', `Copiar correo de ${member.nombre}`);
    copyBtn.appendChild(createIcon('bi bi-copy pie-icon-copy'));
    copyBtn.appendChild(createIcon('bi bi-check-lg pie-icon-check'));

    const tip = document.createElement('span');
    tip.className = 'pie-copy-tip';
    tip.setAttribute('role', 'status');

    copyWrap.appendChild(copyBtn);
    copyWrap.appendChild(tip);
    emailBox.appendChild(emailText);
    emailBox.appendChild(copyWrap);

    const actions = document.createElement('div');
    actions.className = 'pie-actions';

    const mailLink = document.createElement('a');
    mailLink.href = `mailto:${encodeURIComponent(String(member.email || '')).replace('%40', '@')}`;
    mailLink.className = 'pie-btn pie-btn--primary';
    mailLink.setAttribute('aria-label', `Contactar a ${member.nombre} por correo`);
    mailLink.appendChild(createIcon('bi bi-envelope-fill'));
    const mailLabel = document.createElement('span');
    mailLabel.textContent = 'Contactar';
    mailLink.appendChild(mailLabel);

    actions.appendChild(mailLink);
    actions.appendChild(createLinkedInControl(String(member.nombre || ''), member.linkedinUrl));

    footer.appendChild(emailBox);
    footer.appendChild(actions);

    article.appendChild(header);
    article.appendChild(credentials);
    article.appendChild(footer);

    return article;
  }

  function hydrateCoordinator(coord) {
    if (!coord || typeof coord !== 'object') return;
    const tituloEl = document.getElementById('coord-titulo');
    const resenaEl = document.getElementById('coord-resena');
    if (tituloEl && coord.titulo) {
      tituloEl.textContent = String(coord.titulo);
      tituloEl.classList.toggle(
        'pie-credentials__value--pending',
        String(coord.titulo).startsWith('[Por confirmar')
      );
    }
    if (resenaEl && coord.resena) {
      resenaEl.textContent = String(coord.resena);
      resenaEl.classList.toggle(
        'pie-credentials__value--pending',
        String(coord.resena).startsWith('[Por confirmar')
      );
    }
    const slot = document.getElementById('coord-linkedin-slot');
    if (slot) {
      slot.replaceChildren(createLinkedInControl(String(coord.nombre || ''), coord.linkedinUrl));
    }
  }

  async function hydrateFromJson() {
    const multiContainer = document.getElementById('pie-multidisciplinario');
    const eduContainer = document.getElementById('pie-educadoras');
    if (!multiContainer || !eduContainer) return;

    try {
      const response = await fetch(DATA_URL, { credentials: 'same-origin' });
      if (!response.ok) return;
      const data = await response.json();
      if (!data || !Array.isArray(data.equipo)) return;

      const multiCards = [];
      const eduCards = [];

      data.equipo.forEach((member) => {
        if (!member || !member.id || !member.nombre || !member.email) return;
        const card = buildCard(member);
        if (member.grupo === 'multidisciplinario') {
          multiCards.push(card);
        } else if (member.grupo === 'educadoras') {
          eduCards.push(card);
        }
      });

      if (multiCards.length > 0) multiContainer.replaceChildren(...multiCards);
      if (eduCards.length > 0) eduContainer.replaceChildren(...eduCards);
      hydrateCoordinator(data.coordinacion);
    } catch {
      // Silencioso: se conserva el HTML estático si fetch no está disponible
    }
  }

  // Impide activación de controles aria-disabled="true" (clic y teclado Enter/Espacio)
  document.addEventListener('click', (event) => {
    const disabledBtn = event.target.closest('button[aria-disabled="true"]');
    if (disabledBtn) {
      event.preventDefault();
      event.stopPropagation();
    }
  });

  // Garantiza foco correcto al usar el skip link (compatible con main.js)
  const skipLink = document.querySelector('.pie-skip-link');
  if (skipLink) {
    skipLink.addEventListener('click', () => {
      const target = document.getElementById('contenido-principal');
      if (target) target.focus({ preventScroll: true });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hydrateFromJson);
  } else {
    hydrateFromJson();
  }
})();
