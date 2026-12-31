(() => {
  // Configuración de la carta publicada. No requiere servidor: GViz responde mediante JSONP.
  const SHEET_ID = '1FsRkeh7RoGXJzAMELvk_4KiZPYgBi8zvnLBZCUiPhk0';
  const SHEET_NAMES = ['Menú'];
  const TIMEOUT_MS = 14000;

  const statusEl = document.getElementById('menuStatus');
  const sectionsEl = document.getElementById('menuSections');
  const tabsEl = document.getElementById('categoryTabs');
  const searchEl = document.getElementById('menuSearch');
  const errorEl = document.getElementById('menuError');
  const emptyEl = document.getElementById('emptyMenu');
  const retryBtn = document.getElementById('retryMenu');

  let allDishes = [];
  let activeCategory = 'all';
  let searchTerm = '';

  function gvizSheet(sheetName) {
    return new Promise((resolve, reject) => {
      const callbackName = `gvizCallback_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      const script = document.createElement('script');
      let settled = false;
      const cleanup = () => {
        clearTimeout(timer);
        script.remove();
        try { delete window[callbackName]; } catch (_) { window[callbackName] = undefined; }
      };
      const finish = (fn, value) => {
        if (settled) return;
        settled = true;
        cleanup();
        fn(value);
      };
      window[callbackName] = response => {
        if (!response || response.status === 'error' || !response.table) {
          const message = response?.errors?.[0]?.detailed_message || response?.errors?.[0]?.reason || 'Google Sheets devolvió una respuesta no válida.';
          finish(reject, new Error(message));
          return;
        }
        try { finish(resolve, parseTable(response.table)); }
        catch (error) { finish(reject, error); }
      };
      const timer = setTimeout(() => finish(reject, new Error('La conexión con Google Sheets tardó demasiado.')), TIMEOUT_MS);
      const params = new URLSearchParams({
        headers: '1',
        sheet: sheetName,
        tqx: `responseHandler:${callbackName}`
      });
      script.onerror = () => finish(reject, new Error('No se pudo cargar la carta desde Google Sheets.'));
      script.src = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?${params.toString()}`;
      document.head.appendChild(script);
    });
  }

  function parseTable(table) {
    const columns = (table.cols || []).map((col, index) => String(col.label || col.id || `col${index + 1}`).trim());
    const normalized = columns.map(name => normalize(name));
    const nameIndex = findColumn(normalized, ['nombre', 'plato', 'producto', 'item']);
    const descriptionIndex = findColumn(normalized, ['descripcion', 'descripción', 'detalle']);
    const categoryIndex = findColumn(normalized, ['categoria', 'categoría', 'tipo', 'seccion', 'sección']);
    const priceIndex = findColumn(normalized, ['precio', 'price', 'valor']);
    if (nameIndex < 0 || categoryIndex < 0) {
      throw new Error('La hoja debe incluir las columnas “Nombre” y “Categoría”.');
    }
    return (table.rows || []).map(row => {
      const cells = row.c || [];
      const valueAt = index => {
        if (index < 0) return '';
        const cell = cells[index];
        if (!cell) return '';
        return cell.f != null ? String(cell.f).trim() : (cell.v == null ? '' : String(cell.v).trim());
      };
      return {
        name: valueAt(nameIndex),
        description: valueAt(descriptionIndex),
        category: valueAt(categoryIndex) || 'Otros',
        price: valueAt(priceIndex)
      };
    }).filter(dish => dish.name);
  }

  function normalize(value) {
    return String(value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  }
  function findColumn(columns, candidates) {
    return columns.findIndex(col => candidates.some(candidate => normalize(col) === normalize(candidate)));
  }

  async function loadMenu() {
    statusEl.hidden = false;
    statusEl.innerHTML = '<span class="loader-dot"></span> Preparando la carta…';
    sectionsEl.innerHTML = '';
    tabsEl.innerHTML = '';
    errorEl.hidden = true;
    emptyEl.hidden = true;
    try {
      const results = await Promise.all(SHEET_NAMES.map(gvizSheet));
      allDishes = results.flat();
      if (!allDishes.length) throw new Error('La planilla está disponible, pero todavía no tiene platos cargados.');
      statusEl.hidden = true;
      renderTabs();
      renderMenu();
    } catch (error) {
      console.error('[Gianni’s menu]', error);
      statusEl.hidden = true;
      errorEl.hidden = false;
    }
  }

  function renderTabs() {
    const categories = [...new Set(allDishes.map(dish => dish.category).filter(Boolean))];
    tabsEl.innerHTML = '';
    const allButton = makeTab('all', 'Todo');
    tabsEl.appendChild(allButton);
    categories.forEach(category => tabsEl.appendChild(makeTab(category, category)));
  }
  function makeTab(value, label) {
    const button = document.createElement('button');
    button.className = `category-tab${activeCategory === value ? ' active' : ''}`;
    button.type = 'button';
    button.dataset.category = value;
    button.textContent = label;
    button.addEventListener('click', () => {
      activeCategory = value;
      tabsEl.querySelectorAll('.category-tab').forEach(tab => tab.classList.toggle('active', tab.dataset.category === value));
      renderMenu();
    });
    return button;
  }

  function renderMenu() {
    const filtered = allDishes.filter(dish => {
      const categoryMatch = activeCategory === 'all' || dish.category === activeCategory;
      const haystack = normalize(`${dish.name} ${dish.description} ${dish.category}`);
      return categoryMatch && haystack.includes(normalize(searchTerm));
    });
    const groups = new Map();
    filtered.forEach(dish => {
      if (!groups.has(dish.category)) groups.set(dish.category, []);
      groups.get(dish.category).push(dish);
    });
    sectionsEl.innerHTML = '';
    emptyEl.hidden = filtered.length > 0;
    groups.forEach((dishes, category) => {
      const section = document.createElement('section');
      section.className = 'menu-category';
      const title = document.createElement('h3');
      title.className = 'menu-category-title';
      title.textContent = category;
      section.appendChild(title);
      const rule = document.createElement('div');
      rule.className = 'menu-category-rule';
      section.appendChild(rule);
      dishes.forEach(dish => {
        const row = document.createElement('article');
        row.className = 'dish-row';
        const info = document.createElement('div');
        const name = document.createElement('h4');
        name.className = 'dish-name';
        name.textContent = dish.name;
        info.appendChild(name);
        if (dish.description) {
          const description = document.createElement('p');
          description.className = 'dish-description';
          description.textContent = dish.description;
          info.appendChild(description);
        }
        row.appendChild(info);
        if (dish.price) {
          const price = document.createElement('div');
          price.className = 'dish-price';
          price.textContent = formatPrice(dish.price);
          row.appendChild(price);
        }
        section.appendChild(row);
      });
      sectionsEl.appendChild(section);
    });
  }

  function formatPrice(value) {
    const raw = String(value).trim();
    if (!raw) return '';
    if (/[$€£]/.test(raw) || /^(ars|usd)\b/i.test(raw)) return raw;
    if (/^\d+([.,]\d+)?$/.test(raw)) {
      const amount = Number(raw.replace(',', '.'));
      return '$ ' + new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(amount);
    }
    return raw;
  }

  searchEl.addEventListener('input', event => {
    searchTerm = event.target.value;
    renderMenu();
  });
  searchEl.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      searchEl.value = '';
      searchTerm = '';
      renderMenu();
    }
  });
  retryBtn.addEventListener('click', loadMenu);
  loadMenu();
})();
