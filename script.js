(function () {
  const galleryEl = document.getElementById('gallery');
  const fileInput = document.getElementById('fileInput');
  const uploadArea = document.getElementById('uploadArea');
  const searchInput = document.getElementById('search');
  const clearBtn = document.getElementById('clearBtn');
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lbImg');
  const lbClose = document.getElementById('lbClose');
  const hint = document.getElementById('hint');

  // Data model: items = [{ id, name, url, tags: [], date }]
  let items = [];

  // Load from localStorage
  const STORAGE_KEY = 'picture_holder_items_v1';
  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        items = JSON.parse(raw);
      }
    } catch { /* ignore */ }
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }

  // Helper to create an image card
  function createCard(item) {
    const card = document.createElement('div');
    card.className = 'card';
    card.draggable = true;
    card.setAttribute('data-id', item.id);
    card.setAttribute('role', 'listitem');
    const img = document.createElement('img');
    img.src = item.url;
    img.alt = item.name || 'Image';
    // Simple info bar
    const info = document.createElement('div');
    info.className = 'card-info';
    const name = document.createElement('span');
    name.textContent = item.name || 'Untitled';
    const tag = document.createElement('span');
    tag.className = 'badge';
    tag.innerHTML = (item.tags && item.tags.length > 0)
? `${item.tags} <a href="#" class="citation-link" target="_blank" style="vertical-align: super; font-size: 0.8em; margin-left: 3px;">[0]</a>`
: 'img';
    info.appendChild(name);
    info.appendChild(tag);
    card.appendChild(img);
    card.appendChild(info);

    // Click to view in lightbox
    card.addEventListener('click', (e) => {
      // avoid triggering drag end
      if (e.target.classList.contains('badge') || e.target.closest('.card-info')) {
        // allow interaction, but still open on click elsewhere
      }
      openLightbox(item.url, item.name);
    });

    // Drag-and-drop handlers for reordering
    card.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', item.id);
      e.dataTransfer.effectAllowed = 'move';
      card.style.opacity = '0.5';
    });
    card.addEventListener('dragend', () => {
      card.style.opacity = '1';
    });

    return card;
  }

  // Render gallery with optional filter
  function render() {
    const q = (searchInput.value || '').toLowerCase();
    galleryEl.innerHTML = '';
    const filtered = items.filter(it => {
      if (!q) return true;
      const hay = `${it.name || ''} ${it.tags?.join(' ') || ''}`.toLowerCase();
      return hay.includes(q);
    });
    // Simple grid: add in order
    filtered.forEach(it => {
      const card = createCard(it);
      galleryEl.appendChild(card);
    });
    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.textContent = 'No images found. Try uploading some!';
      empty.style.color = 'var(--muted)';
      empty.style.gridColumn = '1 / -1';
      galleryEl.appendChild(empty);
    }
  }

  // Lightbox controls
  function openLightbox(url, title) {
    lbImg.src = url;
    lbImg.alt = title || 'Image';
    lightbox.setAttribute('aria-hidden', 'false');
    lightbox.style.display = 'flex';
    // trap focus
    setTimeout(() => lbClose.focus(), 0);
  }
  function closeLightbox() {
    lightbox.setAttribute('aria-hidden', 'true');
    lightbox.style.display = 'none';
    lbImg.src = '';
  }

  lbClose.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox.style.display === 'flex') closeLightbox();
  });

  // Upload handling
  function handleFiles(files) {
    const list = Array.from(files).filter(f => f.type.startsWith('image/'));
    if (list.length === 0) return;
    const readers = [];
    list.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const item = {
          id: 'id-' + Date.now() + '-' + Math.random().toString(36).slice(2,7),
          name: file.name,
          url: ev.target.result,
          tags: [],
          date: new Date().toISOString()
        };
        items.unshift(item);
        render();
        save();
      };
      reader.readAsDataURL(file);
      readers.push(reader);
    });
  }

  // Drag-and-drop reordering
  let dragSrcId = null;
  galleryEl.addEventListener('dragstart', (e) => {
    const card = e.target.closest('.card');
    if (!card) return;
    dragSrcId = card.dataset.id;
    e.dataTransfer.effectAllowed = 'move';
  });
  galleryEl.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  });
  galleryEl.addEventListener('drop', (e) => {
    e.preventDefault();
    const targetCard = e.target.closest('.card');
    if (!targetCard) return;
    const targetId = targetCard.dataset.id;
    if (dragSrcId && targetId && dragSrcId !== targetId) {
      // reorder in items array
      const srcIndex = items.findIndex(i => i.id === dragSrcId);
      const dstIndex = items.findIndex(i => i.id === targetId);
      if (srcIndex >= 0 && dstIndex >= 0) {
        const [moved] = items.splice(srcIndex, 1);
        items.splice(dstIndex, 0, moved);
        render();
        save();
      }
    }
    dragSrcId = null;
  });

  // Upload area click
  uploadArea.addEventListener('click', () => fileInput.click());
  uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.style.background = 'rgba(20,26,32,.9)';
  });
  uploadArea.addEventListener('dragleave', () => {
    uploadArea.style.background = 'rgba(20,26,32,.6)';
  });
  uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.style.background = 'rgba(20,26,32,.6)';
    if (e.dataTransfer?.files?.length) {
      handleFiles(e.dataTransfer.files);
    }
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files?.length) {
      handleFiles(e.target.files);
      fileInput.value = '';
    }
  });

  // Clear gallery
  clearBtn.addEventListener('click', () => {
    if (confirm('Clear all images from the gallery?')) {
      items = [];
      render();
      save();
    }
  });

  // Live search
  searchInput.addEventListener('input', () => render());

  // Initial load
  load();
  // If nothing loaded, seed with a placeholder image for demo
  if (items.length === 0) {
    items.push({
      id: 'seed-1',
      name: 'Sample Image',
      url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=600&auto=format&fit=crop',
      tags: ['sample', 'nature'],
      date: new Date().toISOString(),
    });
  }
  render();
  save();
})();
