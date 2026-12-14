// =========================================
// 2. ПЛАВНЫЙ СКРОЛЛ ПО ЯКОРЯМ
// =========================================
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      // Отменяем стандартное поведение браузера (добавление #prices в URL)
      e.preventDefault(); 
      
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;
      
      const targetElement = document.querySelector(targetId);
      
      if (targetElement) {
        const header = document.querySelector('.site-header');
        const headerOffset = header ? Math.ceil(header.getBoundingClientRect().bottom) + 12 : 0;
        const elementPosition = targetElement.getBoundingClientRect().top;
        // Высчитываем позицию с учетом текущего скролла и высоты шапки
        const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
    
        // Выполняем плавный скролл
        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        });
        
        // ДОБАВЛЯЕМ СТРОКУ НИЖЕ, ЧТОБЫ ОЧИСТИТЬ URL
        // history.pushState заменяет текущий URL без перезагрузки страницы и без прыжка
        history.pushState(null, null, window.location.pathname + window.location.search);
      }
    });
  });

// =========================================
// 3. МОДАЛЬНОЕ ОКНО «СДАТЬ ЛОМ»
// =========================================
const scrapModal = document.getElementById('scrap-modal');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const MODAL_ANIMATION_MS = 400;
let scrapModalClosing = false;

function openScrapModal() {
  if (!scrapModal || scrapModal.open) return;

  scrapModal.showModal();
  if (reduceMotion.matches) {
    scrapModal.classList.add('is-visible');
    return;
  }

  // Фиксируем стартовое состояние, затем включаем переход.
  void scrapModal.offsetWidth;
  scrapModal.classList.add('is-visible');
}

function closeScrapModal() {
  if (!scrapModal || !scrapModal.open || scrapModalClosing) return;

  if (reduceMotion.matches || !scrapModal.classList.contains('is-visible')) {
    scrapModal.classList.remove('is-visible');
    scrapModal.close();
    return;
  }

  scrapModalClosing = true;
  scrapModal.classList.remove('is-visible');

  let fallback = 0;
  const finish = (event) => {
    if (event && (event.target !== scrapModal || event.propertyName !== 'opacity')) return;
    scrapModal.removeEventListener('transitionend', finish);
    window.clearTimeout(fallback);
    scrapModalClosing = false;
    if (scrapModal.open) scrapModal.close();
  };

  scrapModal.addEventListener('transitionend', finish);
  fallback = window.setTimeout(() => finish(), MODAL_ANIMATION_MS + 50);
}

document.querySelectorAll('[data-open-modal]').forEach((trigger) => {
  trigger.addEventListener('click', () => {
    if (trigger.getAttribute('data-open-modal') === 'scrap-modal') {
      openScrapModal();
    }
  });
});

if (scrapModal) {
  scrapModal.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeScrapModal();
  });

  scrapModal.addEventListener('click', (event) => {
    if (event.target === scrapModal) closeScrapModal();
  });

  const closeButton = scrapModal.querySelector('[data-modal-close]');
  if (closeButton) {
    closeButton.addEventListener('click', () => closeScrapModal());
  }

  scrapModal.addEventListener('close', () => {
    scrapModalClosing = false;
    scrapModal.classList.remove('is-visible');
  });
}

// =========================================
// 4. СКРОЛЛ-СЦЕНЫ «КАК ЭТО РАБОТАЕТ»
// =========================================
const howSection = document.querySelector('.how-scroll');
const howPin = document.querySelector('.how-pin');
const howSteps = document.querySelectorAll('.how-step');
const howScenes = document.querySelectorAll('.how-scene');

function setHowStep(id) {
  howSteps.forEach((step) => {
    const active = step.dataset.step === id;
    step.classList.toggle('is-current', active);
    if (active) step.setAttribute('aria-current', 'step');
    else step.removeAttribute('aria-current');
  });
  howScenes.forEach((scene) => {
    scene.classList.toggle('is-active', scene.dataset.scene === id);
  });
}

function howProgress() {
  const start = howSection.getBoundingClientRect().top + window.scrollY;
  const distance = howSection.offsetHeight - howPin.offsetHeight;
  if (distance <= 0) return 0;
  return Math.min(1, Math.max(0, (window.scrollY - start) / distance));
}

function updateHowStep() {
  if (!howSteps.length || !howSection || !howPin) return;
  const progress = howProgress();
  const index = progress >= 1 ? howSteps.length - 1 : Math.floor(progress * howSteps.length);
  setHowStep(howSteps[index].dataset.step);
}

if (howSteps.length && howSection && howPin) {
  let howScheduled = false;
  const requestHowUpdate = () => {
    if (howScheduled) return;
    howScheduled = true;
    requestAnimationFrame(() => {
      howScheduled = false;
      updateHowStep();
    });
  };

  updateHowStep();
  window.addEventListener('scroll', requestHowUpdate, { passive: true });
  window.addEventListener('resize', requestHowUpdate);

  howSteps.forEach((step, index) => {
    const showStep = () => {
      const start = howSection.getBoundingClientRect().top + window.scrollY;
      const distance = howSection.offsetHeight - howPin.offsetHeight;
      const top = start + (distance * index) / howSteps.length + 4;
      window.scrollTo({
        top,
        behavior: reduceMotion.matches ? 'auto' : 'smooth'
      });
    };
    step.addEventListener('click', showStep);
    step.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      showStep();
    });
  });
}

// =========================================
// 5. ОТПРАВКА ЗАЯВОК В TELEGRAM
// =========================================
document.querySelectorAll('form.form').forEach((form) => {
  const button = form.querySelector('button[type="submit"]');
  const status = document.createElement('p');
  status.className = 'form-status';
  status.setAttribute('role', 'status');
  status.hidden = true;
  button.insertAdjacentElement('beforebegin', status);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    status.hidden = true;
    status.classList.remove('is-ok', 'is-error');
    button.disabled = true;
    const label = button.textContent;
    button.textContent = 'Отправляем…';

    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'X-Requested-With': 'fetch' },
        body: new FormData(form),
      });
      const data = await response.json().catch(() => null);
      const ok = response.ok && data && data.ok;
      status.textContent = (data && data.message) || (ok
        ? 'Заявка отправлена. Перезвоним в течение 15 минут.'
        : 'Не удалось отправить заявку. Позвоните нам: +7 (495) 780-45-21.');
      status.classList.add(ok ? 'is-ok' : 'is-error');
      if (ok) form.reset();
    } catch (error) {
      status.textContent = 'Не удалось отправить заявку. Позвоните нам: +7 (495) 780-45-21.';
      status.classList.add('is-error');
    }

    status.hidden = false;
    button.disabled = false;
    button.textContent = label;
  });
});