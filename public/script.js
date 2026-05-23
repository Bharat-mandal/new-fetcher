document.addEventListener('DOMContentLoaded', () => {
    const navBtns = document.querySelectorAll('.nav-btn');
    const pageTitle = document.getElementById('page-title');
    const selectedCountText = document.getElementById('selected-count');
    const generatePdfBtn = document.getElementById('generate-pdf-btn');
    const themeSelect = document.getElementById('theme-select');
    
    // Modal Elements
    const pdfModal = document.getElementById('pdf-modal');
    const btnFormatParagraph = document.getElementById('btn-format-paragraph');
    const btnFormatBullets = document.getElementById('btn-format-bullets');
    const btnCloseModal = document.getElementById('btn-close-modal');
    
    // Sidebar Toggle
    const sidebarToggle = document.getElementById('sidebar-toggle');
    const sidebar = document.querySelector('.sidebar');
    
    const viewHome = document.getElementById('view-home');
    const viewCategory = document.getElementById('view-category');
    
    const masonryGrid = document.getElementById('masonry-grid');
    const categoryGrid = document.getElementById('category-grid');
    const scrollSentinel = document.getElementById('scroll-sentinel');
    
    const carousels = {
        india: document.getElementById('carousel-india'),
        global: document.getElementById('carousel-global'),
        tech: document.getElementById('carousel-tech'),
        business: document.getElementById('carousel-business')
    };

    // State
    let selectedArticles = new Set(); 
    let currentCategory = '';
    let currentPage = 1;
    let hasMore = true;
    let isFetching = false;

    // Initialization
    initTheme();
    initRouter();
    initIntersectionObserver();

    function initTheme() {
        const savedTheme = localStorage.getItem('app-theme') || 'system';
        themeSelect.value = savedTheme;
        applyTheme(savedTheme);

        themeSelect.addEventListener('change', (e) => {
            const theme = e.target.value;
            localStorage.setItem('app-theme', theme);
            applyTheme(theme);
        });

        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
            if (themeSelect.value === 'system') applyTheme('system');
        });

        // Sidebar Toggle Logic
        sidebarToggle.addEventListener('click', () => {
            sidebar.classList.toggle('collapsed');
        });
    }

    function applyTheme(theme) {
        if (theme === 'system') {
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
        } else {
            document.documentElement.setAttribute('data-theme', theme);
        }
    }

    function initRouter() {
        navBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                navBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                const view = btn.getAttribute('data-view');
                const category = btn.getAttribute('data-category');
                pageTitle.textContent = btn.textContent === 'All News' ? 'Top Stories' : btn.textContent;

                if (view === 'home') {
                    viewHome.classList.remove('hidden');
                    viewCategory.classList.add('hidden');
                    loadHomeData();
                } else {
                    viewHome.classList.add('hidden');
                    viewCategory.classList.remove('hidden');
                    
                    // Reset pagination state for category view
                    currentCategory = category;
                    currentPage = 1;
                    hasMore = true;
                    categoryGrid.innerHTML = '';
                    loadCategoryData(category, currentPage);
                }
            });
        });
        loadHomeData();
    }

    function initIntersectionObserver() {
        const observer = new IntersectionObserver((entries) => {
            const firstEntry = entries[0];
            if (firstEntry.isIntersecting && hasMore && !isFetching && !viewCategory.classList.contains('hidden')) {
                currentPage++;
                loadCategoryData(currentCategory, currentPage);
            }
        }, { rootMargin: '100px' });
        
        if (scrollSentinel) observer.observe(scrollSentinel);
    }

    // --- SKELETON LOADERS ---
    function showSkeletonLoaders(container, count = 6) {
        for (let i = 0; i < count; i++) {
            const skel = document.createElement('div');
            skel.className = 'skeleton-card';
            skel.innerHTML = `
                <div class="skeleton-box skel-header"></div>
                <div class="skeleton-box skel-title"></div>
                <div class="skeleton-box skel-title-2"></div>
                <div class="skeleton-box skel-snippet"></div>
                <div class="skeleton-box skel-snippet-2"></div>
                <div class="skeleton-box skel-date"></div>
            `;
            container.appendChild(skel);
        }
    }

    function removeSkeletonLoaders(container) {
        const skeletons = container.querySelectorAll('.skeleton-card');
        skeletons.forEach(s => s.remove());
    }

    // --- DATA FETCHING ---
    async function loadHomeData() {
        isFetching = true;
        masonryGrid.innerHTML = '';
        Object.values(carousels).forEach(c => c.innerHTML = '');
        
        showSkeletonLoaders(masonryGrid, 6);
        Object.values(carousels).forEach(c => showSkeletonLoaders(c, 4));

        try {
            const [india, global, tech, business] = await Promise.all([
                fetch('/api/news?category=india&limit=15').then(r => r.json()),
                fetch('/api/news?category=global&limit=15').then(r => r.json()),
                fetch('/api/news?category=tech&limit=15').then(r => r.json()),
                fetch('/api/news?category=business&limit=15').then(r => r.json())
            ]);

            removeSkeletonLoaders(masonryGrid);
            Object.values(carousels).forEach(c => removeSkeletonLoaders(c));

            let allNews = [...(india.articles||[]).slice(0,3), ...(global.articles||[]).slice(0,3), ...(tech.articles||[]).slice(0,2), ...(business.articles||[]).slice(0,2)];
            
            renderArticles(allNews.slice(0, 10), masonryGrid);
            if(india.articles) renderArticles(india.articles.slice(3, 15), carousels.india);
            if(global.articles) renderArticles(global.articles.slice(3, 15), carousels.global);
            if(tech.articles) renderArticles(tech.articles.slice(2, 15), carousels.tech);
            if(business.articles) renderArticles(business.articles.slice(2, 15), carousels.business);

        } catch (error) {
            console.error('Home Fetch Error:', error);
        } finally {
            isFetching = false;
        }
    }

    async function loadCategoryData(category, page) {
        isFetching = true;
        showSkeletonLoaders(categoryGrid, 6);
        
        try {
            const response = await fetch(`/api/news?category=${category}&page=${page}&limit=12`);
            const data = await response.json();
            
            removeSkeletonLoaders(categoryGrid);
            
            if (data.articles) {
                renderArticles(data.articles, categoryGrid);
                hasMore = data.hasMore;
            }
        } catch (error) {
            console.error('Category Fetch Error:', error);
            removeSkeletonLoaders(categoryGrid);
        } finally {
            isFetching = false;
        }
    }

    function renderArticles(articles, container) {
        if (articles.length === 0 && container.children.length === 0) {
            container.innerHTML = '<p style="color: var(--text-secondary);">No articles found.</p>';
            return;
        }

        articles.forEach((article, index) => {
            const dateStr = article.pubDate ? new Date(article.pubDate).toLocaleDateString('en-US', {
                month: 'short', day: 'numeric', year: 'numeric'
            }) : '';

            let snippet = article.contentSnippet || '';
            snippet = snippet.replace(/\s+/g, ' ').trim();

            const card = document.createElement('article');
            card.className = 'article-card';
            
            const isSelected = Array.from(selectedArticles).some(a => a.link === article.link);
            if (isSelected) card.classList.add('selected');

            card.innerHTML = `
                <div class="card-header">
                    <span class="card-pill">${article.source}</span>
                    <input type="checkbox" class="article-checkbox" data-link="${article.link}" ${isSelected ? 'checked' : ''}>
                </div>
                <a href="${article.link}" target="_blank" class="card-title" rel="noopener noreferrer">${article.title}</a>
                <p class="card-snippet">${snippet}</p>
                <div class="card-date">${dateStr}</div>
            `;

            const checkbox = card.querySelector('.article-checkbox');
            checkbox.addEventListener('change', (e) => {
                if (e.target.checked) {
                    selectedArticles.add(article);
                    card.classList.add('selected');
                } else {
                    for (let a of selectedArticles) {
                        if (a.link === article.link) {
                            selectedArticles.delete(a);
                            break;
                        }
                    }
                    card.classList.remove('selected');
                }
                updateSelectionState();
            });

            container.appendChild(card);
        });
    }

    function updateSelectionState() {
        const count = selectedArticles.size;
        selectedCountText.textContent = `${count} article${count !== 1 ? 's' : ''} selected`;
        
        if (count > 0) {
            generatePdfBtn.removeAttribute('disabled');
        } else {
            generatePdfBtn.setAttribute('disabled', 'true');
        }
    }

    // Show Modal when Generate PDF is clicked
    generatePdfBtn.addEventListener('click', () => {
        if (selectedArticles.size === 0) return;
        pdfModal.classList.remove('hidden');
    });

    // Close Modal
    btnCloseModal.addEventListener('click', () => {
        pdfModal.classList.add('hidden');
    });

    // Handle Format Selection
    btnFormatParagraph.addEventListener('click', () => {
        pdfModal.classList.add('hidden');
        executePdfGeneration('paragraph');
    });

    btnFormatBullets.addEventListener('click', () => {
        pdfModal.classList.add('hidden');
        executePdfGeneration('bullets');
    });

    function executePdfGeneration(format) {
        const originalText = generatePdfBtn.textContent;
        generatePdfBtn.textContent = 'Generating PDF...';
        generatePdfBtn.disabled = true;

        const container = document.getElementById('pdf-container');
        container.innerHTML = ''; 

        const header = document.createElement('div');
        header.className = 'pdf-header';
        header.textContent = 'News Briefing - ' + new Date().toLocaleDateString();
        container.appendChild(header);

        Array.from(selectedArticles).forEach(article => {
            const articleDiv = document.createElement('div');
            articleDiv.className = 'pdf-article';
            
            let rawContent = article.fullContent || article.contentSnippet || '';
            
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = rawContent;
            let cleanText = tempDiv.textContent || tempDiv.innerText || '';
            
            cleanText = cleanText.replace(/\s+/g, ' ').trim();
            
            if (cleanText.length < 50) {
                cleanText = article.title + '. ' + cleanText + ' Visit the website to read the full coverage of this story.';
            }

            let summaryHTML = '';

            if (format === 'bullets') {
                const sentences = cleanText.split('. ').filter(s => s.trim().length > 10);
                const bullets = sentences.slice(0, 5).map(s => `<li>${s.trim()}${s.endsWith('.') ? '' : '.'}</li>`).join('');
                summaryHTML = `<ul class="pdf-snippet" style="padding-left: 20px; margin-top: 10px;">${bullets}</ul>`;
            } else {
                summaryHTML = `<div class="pdf-snippet" style="margin-top: 10px;">${cleanText}</div>`;
            }

            articleDiv.innerHTML = `
                <div class="pdf-source">${article.source}</div>
                <div class="pdf-title">${article.title}</div>
                ${summaryHTML}
            `;
            container.appendChild(articleDiv);
        });

        container.style.display = 'block';

        const opt = {
            margin:       15,
            filename:     'news_briefing.pdf',
            image:        { type: 'jpeg', quality: 0.98 },
            html2canvas:  { scale: 2 },
            jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        html2pdf().set(opt).from(container).save().then(() => {
            container.style.display = 'none';
            generatePdfBtn.textContent = originalText;
            generatePdfBtn.disabled = false;
        });
    }
});
