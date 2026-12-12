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
        const headerOffset = 0; // Высота шапки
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