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