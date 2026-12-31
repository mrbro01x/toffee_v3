const themeToggle = document.getElementById('theme-toggle');
    function updateToggleIcon() {
      themeToggle.textContent = document.body.classList.contains('dark') ? '☀️' : '🌙';
    updateLogo();  
    }
    function updateLogo() {
      const logo = document.getElementById('logo');
      if (document.body.classList.contains('dark')) {
        logo.src = "/files/prothom-alo-dark.svg";
      } else {
         logo.src = "/files/prothomalo.svg";
      }
    }
    function toggleTheme() {
      document.body.classList.toggle('dark');
      localStorage.setItem('theme', document.body.classList.contains('dark') ? 'dark' : 'light');
      updateToggleIcon();
    }
    themeToggle.addEventListener('click', toggleTheme);
    if (localStorage.getItem('theme') === 'dark' ||
        (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.body.classList.add('dark');
    }
    updateToggleIcon();
    updateLogo();

    let pages = {};
    let currentEditionId = null;
    let currentPages = [];
    let currentIndex = 0;
    let hd = false;

    const hdBtn = document.getElementById('hd-toggle');
    const span = hdBtn.querySelector('span');

    function formatDate(date) {
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, '0');
      const d = String(date.getDate()).padStart(2, '0');
      return `${d}/${m}/${y}`;
    }

    function renderThumbnails(pagesArray, thumbsId, editionId) {
      const thumbs = document.getElementById(thumbsId);
      thumbs.innerHTML = '';
      pagesArray.forEach((page, i) => {
        const wrapper = document.createElement('div');
        wrapper.className = 'flex-shrink-0 w-32 text-center';
        const img = document.createElement('img');
        img.src = page.LowResolution;
        img.alt = page.PageNumber;
        img.className = 'w-full rounded-lg shadow-md border-2 border-transparent transition-all';
        if (editionId === currentEditionId && i === currentIndex) {
          img.classList.remove('border-transparent');
          img.classList.add('border-red-500', 'shadow-xl');
        }
        img.onclick = () => {
          currentEditionId = editionId;
          currentPages = pagesArray;
          currentIndex = i;
          showPage(page);
        };
        const label = document.createElement('p');
        label.textContent = `${page.PageNo}. ${page.NewsProPageTitle}` || `Page ${page.PageNumber}`;
        label.className = 'text-base mt-2';
        wrapper.appendChild(img);
        wrapper.appendChild(label);
        thumbs.appendChild(wrapper);
      });
    }

    function renderAllThumbnails() {
      Object.keys(pages).forEach(edId => {
        renderThumbnails(pages[edId], `thumbnails-${edId}`, Number(edId));
      });
    }

    async function loadEditions(dateStr) {
      try {
        const editionsRes = await fetch(`/prothomalo/api/GetAllSupplement?edid=1&EditionDate=${dateStr}`);
        if (!editionsRes.ok) throw new Error();
        const editions = await editionsRes.json();
        if (!Array.isArray(editions) || editions.length === 0) {
          alert("No editions available for this date");
          document.getElementById('page-img').src = '';
          document.getElementById('editions-container').innerHTML = '';
          return;
        }

        const container = document.getElementById('editions-container');
        container.innerHTML = '';
        pages = {};

        const pagePromises = editions.map(edition => {
          const block = document.createElement('div');
          block.className = 'thumb-bg mx-4 mt-4';
          const h2 = document.createElement('h2');
          h2.className = 'text-center text-lg mb-3';
          h2.textContent = edition.EditionDisplayName;
          block.appendChild(h2);
          const thumbsDiv = document.createElement('div');
          thumbsDiv.id = `thumbnails-${edition.EditionId}`;
          thumbsDiv.className = 'flex overflow-x-auto gap-4 pb-4 scrollbar-thin scrollbar-thumb-gray-400 dark:scrollbar-thumb-gray-600';
          block.appendChild(thumbsDiv);
          container.appendChild(block);

          return fetch(`/prothomalo/api/GetAllpages?editionid=${edition.EditionId}&editiondate=${dateStr}`)
            .then(res => res.ok ? res.json() : [])
            .catch(() => [])
            .then(pagesArray => ({editionId: edition.EditionId, pages: pagesArray}));
        });

        const pageResults = await Promise.all(pagePromises);
        pageResults.forEach(result => {
          pages[result.editionId] = result.pages;
          renderThumbnails(result.pages, `thumbnails-${result.editionId}`, result.editionId);
        });

        let found = false;
        for (const edition of editions) {
          if (pages[edition.EditionId]?.length > 0) {
            currentEditionId = edition.EditionId;
            currentPages = pages[currentEditionId];
            currentIndex = 0;
            showPage(currentPages[0]);
            found = true;
            break;
          }
        }

        if (!found) {
          alert("No pages available for this date");
          document.getElementById('page-img').src = '';
        }
      } catch (e) {
        alert("Error loading data");
        document.getElementById('page-img').src = '';
      }
    }

    async function showPage(page) {
      currentIndex = currentPages.findIndex(p => p.PageId === page.PageId);
      renderAllThumbnails();

      const pageImg = document.getElementById('page-img');
      const modifiedHd = page.XHighResolution.slice(0, -18) + page.XHighResolution.slice(-10, -7) + page.XHighResolution.slice(-4);
      pageImg.src = hd ? modifiedHd : page.XHighResolution;

      const container = document.getElementById('page-container');
      container.querySelectorAll('.hotspot').forEach(h => h.remove());

      const img = new Image();
      img.src = page.XHighResolution;
      await new Promise(r => img.onload = r);

      const naturalW = img.naturalWidth;
      const naturalH = img.naturalHeight;
      const displayW = pageImg.offsetWidth;
      const scale = displayW / naturalW;

      const hotspotsRes = await fetch(`/prothomalo/api/getingRectangleObject?pageid=${page.PageId}`);
      if (!hotspotsRes.ok) return;
      const hotspots = await hotspotsRes.json();

      const coordScaleX = naturalW / page.pageImageWidth;
      const coordScaleY = naturalH / page.pageImageHeight;

      hotspots.forEach(h => {
        const left = h.Rect_Left * coordScaleX * scale * 2.55;
        const top = h.Rect_Top * coordScaleY * scale * 2.55;
        const width = (h.Rect_Right - h.Rect_Left) * coordScaleX * scale * 2.55;
        const height = (h.Rect_Bottom - h.Rect_Top) * coordScaleY * scale * 2.55;

        const div = document.createElement('div');
        div.className = 'hotspot';
        div.style.left = `${left}px`;
        div.style.top = `${top}px`;
        div.style.width = `${width}px`;
        div.style.height = `${height}px`;

        if (h.ObjectType !== 2 && h.ObjectId) {
          div.onclick = async (e) => {
            e.stopPropagation();
            const res = await fetch(`/prothomalo/api/getpicturedetail?Pic_id=${h.ObjectId}`);
            const data = await res.json();
            if (data.ImagePath) openSingleImage(data.ImagePath.replace(/\\/g, '/'));
          };
        } else {
          div.onclick = (e) => {
            e.stopPropagation();
            openHotspot(h.ObjectId);
          };
        }
        container.appendChild(div);
      });
    }

    function prevPage() {
      if (currentIndex > 0) {
        currentIndex--;
        showPage(currentPages[currentIndex]);
      }
    }

    function nextPage() {
      if (currentIndex < currentPages.length - 1) {
        currentIndex++;
        showPage(currentPages[currentIndex]);
      }
    }

    let touchStartX = 0;
    const container = document.getElementById('page-container');
    container.addEventListener('touchstart', e => { touchStartX = e.changedTouches[0].screenX; }, {passive: true});
    container.addEventListener('touchend', e => {
      const touchEndX = e.changedTouches[0].screenX;
      const diff = touchStartX - touchEndX;
      if (Math.abs(diff) > 300) {
        if (diff > 0) nextPage();
        else prevPage();
      }
    }, {passive: true});

    hdBtn.onclick = () => {
      hd = !hd;
      hdBtn.classList.toggle('active', hd);
      const pageImg = document.getElementById('page-img');
      const currentPage = currentPages[currentIndex];
      if (currentPage) {
        const modifiedHd = currentPage.XHighResolution.slice(0, -18) + currentPage.XHighResolution.slice(-10, -7) + currentPage.XHighResolution.slice(-4);
        pageImg.src = hd ? modifiedHd : currentPage.XHighResolution;
      }
    };

    document.getElementById('prev-top').onclick = prevPage;
    document.getElementById('prev-bottom').onclick = prevPage;
    document.getElementById('next-top').onclick = nextPage;
    document.getElementById('next-bottom').onclick = nextPage;

    async function openHotspot(storyId) {
      const modal = document.getElementById('modal');
      const content = document.getElementById('modal-content');
      const existingDl = document.getElementById('download-btn');
      if (existingDl) existingDl.remove();
      content.innerHTML = '<p class="text-xl text-white">Loading...</p>';
      modal.classList.remove('hidden');

      const images = [];
      let id = storyId;
      while (id) {
        const res = await fetch(`/prothomalo/api/getstorydetail?Storyid=${id}`);
        const data = await res.json();
        if (data.filepathstorypic) images.push(data.filepathstorypic.replace(/\\/g, '/'));
        id = data.LinkedStoryId || null;
      }

      content.innerHTML = '';
      images.forEach(src => {
        const img = document.createElement('img');
        img.src = src;
        img.className = 'w-full mb-4 rounded';
        content.appendChild(img);
      });

      if (images.length > 0) {
        const downloadBtn = document.createElement('button');
        downloadBtn.id = 'download-btn';
        downloadBtn.title = 'Download Article Image';
        downloadBtn.className = 'absolute top-4 left-4 text-green-400 w-10 h-10 z-20 cursor-pointer transition-colors';
        downloadBtn.innerHTML = `
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" class="w-8 h-8">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M12 3v13.5m0 0l-3.75-3.75M12 16.5l3.75-3.75" />
          </svg>`;
        downloadBtn.onclick = async (e) => {
          e.stopPropagation();
          try {
            const response = await fetch(`https://epaper.prothomalo.com/Home/DownloadArticleImg?StoryId=${storyId}`);
            if (!response.ok) { alert('Download failed'); return; }
            let filename = `article_${storyId}.jpg`;
            const disposition = response.headers.get('Content-Disposition');
            if (disposition && disposition.indexOf('attachment') !== -1) {
              const filenameMatch = disposition.match(/filename[*]?="?([^";]+)"?/);
              if (filenameMatch) filename = filenameMatch[1];
            }
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
          } catch (err) {
            alert('Download error');
          }
        };
        modal.appendChild(downloadBtn);
      }
    }

    function openSingleImage(src) {
      const modal = document.getElementById('modal');
      const content = document.getElementById('modal-content');
      const existingDl = document.getElementById('download-btn');
      if (existingDl) existingDl.remove();
      content.innerHTML = '';
      const img = document.createElement('img');
      img.src = src;
      img.className = 'w-full rounded';
      content.appendChild(img);
      modal.classList.remove('hidden');
    }

    document.getElementById('modal').onclick = (e) => {
      if (e.target === document.getElementById('modal')) document.getElementById('modal').classList.add('hidden');
    };
    document.getElementById('close-modal').onclick = () => document.getElementById('modal').classList.add('hidden');

    const datePicker = flatpickr("#date-picker", {
      maxDate: "today",
      dateFormat: "d/m/Y",
      onChange: (selectedDates, dateStr) => loadEditions(dateStr)
    });

    const params = new URLSearchParams(window.location.search);
    let dateParam = params.get('date');
    let initialDateStr = formatDate(new Date());

    if (dateParam && /^\d{2}\/\d{2}\/\d{4}$/.test(dateParam)) {
      const [d, m, y] = dateParam.split('/').map(Number);
      const date = new Date(y, m - 1, d);
      if (date.getDate() === d && date.getMonth() === m - 1 && date.getFullYear() === y) {
        initialDateStr = dateParam;
      }
    }

    datePicker.setDate(initialDateStr);
    loadEditions(initialDateStr);
