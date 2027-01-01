/* Zalmoxis Leather: comportamentul comun al tuturor paginilor.
   Textele în engleză stau lângă cele în română, în atributul data-en din HTML
   și în câmpurile *_en din fișierele JSON editate prin /admin. */
(() => {
    const $ = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
    const base = document.body.dataset.base || '';
    const PHONE = '37369639506';
    const ICON = {
        chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.1-5.7A8.4 8.4 0 1 1 21 11.5Z"/><path d="M8.5 11.5h.01M12.5 11.5h.01M16.5 11.5h.01"/></svg>',
        phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z"/></svg>',
        camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01" stroke-width="2.6" stroke-linecap="round"/></svg>',
        send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="m3 11 18-8-6 18-4-7-8-3Z"/><path d="m11 14 10-11"/></svg>',
        play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M14 4v11a4 4 0 1 1-4-4M14 4c.4 2.8 2.2 4.5 5 4.8"/></svg>'
    };

    const store = {
        get() { try { return localStorage.getItem('zalmoxisLang'); } catch { return null; } },
        set(v) { try { localStorage.setItem('zalmoxisLang', v); } catch { /* navigare privată */ } }
    };
    let lang = store.get() === 'en' ? 'en' : 'ro';
    const t = (ro, en) => (lang === 'en' && en ? en : ro);
    const field = (obj, key) => t(obj[key] ?? '', obj[key + '_en']);
    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    /* Variante (lungime, mărime…): fiecare poate avea prețul ei; fără preț, rămâne prețul de bază. */
    const amount = (price) => Number(String(price ?? '').replace(/[^\d,.]/g, '').replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.')) || 0;
    function listPrice(item) {
        const prices = (item.variants || []).map((v) => v.price || item.price).filter(Boolean);
        if (!prices.length) return item.price || '';
        const low = prices.reduce((a, b) => (amount(b) < amount(a) ? b : a));
        return prices.some((x) => amount(x) !== amount(low)) ? `${t('de la', 'from')} ${low}` : low;
    }
    const json = (path) => fetch(base + path).then((r) => { if (!r.ok) throw new Error(r.status + ' ' + path); return r.json(); });
    const src = (path) => (/^(https?:)?\/\//.test(path) ? path : base + String(path).replace(/^\//, ''));

    /* ---------- Limba ---------- */
    const onLang = [];
    function translate(root = document) {
        $$('[data-en]', root).forEach((el) => {
            el.dataset.ro ??= el.textContent.trim();
            el.textContent = el.dataset[lang];
        });
        ['placeholder', 'aria-label', 'alt'].forEach((attr) => {
            $$(`[data-en-${attr}]`, root).forEach((el) => {
                if (!el.hasAttribute('data-ro-' + attr)) el.setAttribute('data-ro-' + attr, el.getAttribute(attr) || '');
                el.setAttribute(attr, el.getAttribute(`data-${lang}-${attr}`));
            });
        });
    }
    function setLang(next) {
        lang = next;
        store.set(lang);
        document.documentElement.lang = lang;
        $$('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
        translate();
        onLang.forEach((fn) => fn());
    }
    $$('.lang button').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));

    /* ---------- Meniul pe telefon ---------- */
    const burger = $('.burger'), nav = $('.nav');
    function menu(open) {
        nav.classList.toggle('open', open);
        burger.setAttribute('aria-expanded', String(open));
        document.body.classList.toggle('locked', open);
    }
    burger.addEventListener('click', () => menu(!nav.classList.contains('open')));
    nav.addEventListener('click', (e) => { if (e.target.closest('a, .btn')) menu(false); });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); burger.focus(); }
    });
    matchMedia('(min-width: 1081px)').addEventListener('change', () => menu(false));

    /* ---------- Ferestre ---------- */
    function dialog(html, cls = '') {
        const d = document.createElement('dialog');
        d.className = cls;
        d.innerHTML = `<button class="x" type="button" aria-label="Închide" data-en-aria-label="Close">&times;</button>${html}`;
        document.body.append(d);
        $('.x', d).addEventListener('click', () => d.close());
        d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
        return d;
    }

    const orderDialog = dialog(`
        <form class="form" action="https://api.web3forms.com/submit" method="POST">
            <h2 data-en="Quick order">Comandă rapidă</h2>
            <p data-en="Leave your details and we'll call you back shortly to confirm the order and delivery.">Lasă-ne datele tale și te sunăm noi în cel mai scurt timp pentru confirmare și detalii de livrare.</p>
            <p class="picked"></p>
            <input type="hidden" name="access_key" value="bd32b38b-4a9d-431e-97cd-dc32eb24b2a4">
            <input type="hidden" name="from_name" value="Zalmoxis Leather Site">
            <input type="hidden" name="subject"><input type="hidden" name="Produs"><input type="hidden" name="Culoare Aleasă"><input type="hidden" name="Variantă"><input type="hidden" name="Preț afișat">
            <input type="checkbox" name="botcheck" hidden tabindex="-1" autocomplete="off">
            <label class="field"><span data-en="Full name">Nume și prenume</span><input name="Nume Client" autocomplete="name" required placeholder="Ion Popescu"></label>
            <label class="field"><span data-en="Phone number">Număr de telefon</span><input name="Telefon" type="tel" inputmode="tel" autocomplete="tel" required pattern="[+0-9 \\(\\)\\-]{8,20}" title="Ex.: 068 123 456" placeholder="068 XXX XXX"></label>
            <label class="field"><span data-en="Personalisation or details (optional)">Personalizare sau detalii (opțional)</span><textarea name="Note/Personalizare" rows="3" placeholder="Ex.: gravură cu inițiale" data-en-placeholder="E.g. engraved initials"></textarea></label>
            <p class="error" role="alert" hidden data-en="The order could not be sent. Please try again or message us directly.">Comanda nu a putut fi trimisă. Încearcă din nou sau scrie-ne direct.</p>
            <button class="btn accent" type="submit"><span data-en="Send the order">Trimite comanda</span></button>
        </form>
        <div class="done" hidden>
            <h2 data-en="Order received">Am primit comanda</h2>
            <p data-en="Thank you! We'll call you to confirm the details.">Mulțumim! Te sunăm pentru a confirma detaliile.</p>
        </div>`);
    const chatDialog = dialog(`
        <h2 data-en="Where shall we talk?">Unde vrei să vorbim?</h2>
        <p data-en="Pick the app you already use.">Alege aplicația pe care o folosești deja.</p>
        <div class="channels"></div>`);

    function openOrder(item = {}) {
        const current = { title: '', color: '', variant: '', price: '', ...item };
        const form = $('form', orderDialog);
        form.hidden = false;
        $('.done', orderDialog).hidden = true;
        $('.error', form).hidden = true;
        const picked = [current.title, current.variant, current.color, current.price].filter(Boolean).join(', ');
        $('.picked', form).textContent = picked;
        $('.picked', form).hidden = !picked;
        form.elements.subject.value = 'Comandă nouă: ' + (current.titleRo || current.title || 'produs personalizat');
        form.elements.Produs.value = current.titleRo || current.title || 'Produs personalizat';
        form.elements['Culoare Aleasă'].value = current.colorRo || current.color || '';
        form.elements['Variantă'].value = current.variantRo || current.variant || '';
        form.elements['Preț afișat'].value = current.price || '';
        orderDialog.showModal();
    }
    function openChat(item = {}) {
        const wish = [item.title, item.variant, item.color].filter(Boolean).join(', ');
        const text = item.title
            ? t(`Salut! Vreau să comand: ${wish}.`, `Hi! I'd like to order: ${wish}.`)
            : t('Salut! Am o întrebare despre produsele Zalmoxis Leather.', 'Hi! I have a question about Zalmoxis Leather products.');
        const q = encodeURIComponent(text);
        const rows = [
            ['Viber', `viber://chat?number=%2B${PHONE}`, ICON.phone],
            ['WhatsApp', `https://wa.me/${PHONE}?text=${q}`, ICON.chat],
            ['Instagram', `https://ig.me/m/zalmoxis_leather?text=${q}`, ICON.camera, '@zalmoxis_leather'],
            ['Telegram', 'https://t.me/Felicia0708', ICON.send],
            ['TikTok', 'https://www.tiktok.com/@zalmoxis.leather', ICON.play, '@zalmoxis.leather'],
            [t('Telefon', 'Phone'), `tel:+${PHONE}`, ICON.phone, '+373 69 639 506']
        ];
        $('.channels', chatDialog).innerHTML = rows.map(([name, href, icon, note]) =>
            `<a href="${href}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${icon}<span>${name}</span>${note ? `<small>${note}</small>` : ''}</a>`).join('');
        chatDialog.showModal();
    }

    $('form', orderDialog).addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.target, btn = $('[type=submit]', form), err = $('.error', form);
        btn.disabled = true;
        err.hidden = true;
        try {
            const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
            const out = await res.json();
            if (!res.ok || !out.success) throw new Error(out.message || res.status);
            form.reset();
            form.hidden = true;
            $('.done', orderDialog).hidden = false;
        } catch (error) {
            console.warn('Comanda nu a fost trimisă:', error);
            err.hidden = false;
        } finally {
            btn.disabled = false;
        }
    });

    const fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'btn accent chatfab';
    fab.innerHTML = ICON.chat;
    fab.setAttribute('aria-label', 'Scrie-ne');
    fab.setAttribute('data-en-aria-label', 'Message us');
    fab.dataset.chat = '';
    document.body.append(fab);
    /* Cât timp butoanele paginii sunt pe ecran, cel plutitor nu le acoperă. */
    const actions = $('.hero .row, .buy');
    if (actions && 'IntersectionObserver' in window) {
        new IntersectionObserver(([en]) => fab.classList.toggle('away', en.isIntersecting)).observe(actions);
    }

    /* Orice element cu data-order / data-chat deschide fereastra potrivită. */
    let pageItem = () => ({});
    document.addEventListener('click', (e) => {
        const el = e.target.closest('[data-order], [data-chat]');
        if (!el) return;
        const item = el.itemData || pageItem();
        if ('order' in el.dataset) openOrder(item); else openChat(item);
    });

    /* ---------- Liste de produse (category-data/*.json) ---------- */
    const linkFor = (slug, item, i) => base + item.link.replace(/^\//, '') + `?model=${slug}-${i + 1}`;

    function renderCards(grid, slug, items) {
        grid.replaceChildren(...items.map(({ item, i, repeated }) => {
            const title = field(item, 'title');
            const el = document.createElement(item.link ? 'a' : 'button');
            el.className = 'card up';
            if (item.link) el.href = linkFor(slug, item, i);
            else { el.type = 'button'; el.dataset.order = ''; el.itemData = { title, titleRo: item.title, price: listPrice(item) }; }
            el.innerHTML = `
                <span class="pic">${item.image
                    ? `<img src="${esc(src(item.image))}" alt="${esc(title)}" loading="lazy">`
                    : `<span class="nopic">${esc(title)}<small>${t('Fotografia urmează', 'Photo coming soon')}</small></span>`}</span>
                <span class="line"><h3>${esc(title)}</h3><span class="price">${esc(listPrice(item))}</span></span>
                <p>${esc(field(item, 'description'))}</p>
                ${repeated ? `<p class="note">${t('Fotografie orientativă', 'Photo for illustration')}</p>` : ''}
                <span class="more">${item.link ? t('Vezi produsul', 'View product') : t('Comandă', 'Order')}</span>`;
            return el;
        }));
    }
    function withRepeats(items) {
        const seen = new Set();
        return items.map((item, i) => {
            const repeated = !!item.image && seen.has(item.image);
            seen.add(item.image);
            return { item, i, repeated };
        });
    }

    const grid = $('#productsGrid');
    if (grid) {
        const slug = grid.dataset.category;
        json(`category-data/${slug}.json`).then((data) => {
            const draw = () => {
                $('#pageTitle').textContent = field(data, 'pageTitle');
                $('#pageIntro').textContent = field(data, 'pageIntro');
                $('#ctaText').textContent = field(data, 'ctaText');
                document.title = field(data, 'pageTitle') + ' | Zalmoxis Leather';
                renderCards(grid, slug, withRepeats(data.items || []));
            };
            draw();
            onLang.push(draw);
        }).catch((err) => console.warn('Nu s-au putut încărca produsele categoriei:', err));
    }

    $$('.models').forEach((list) => {
        const slug = list.dataset.category;
        json(`category-data/${slug}.json`).then((data) => {
            const draw = () => list.replaceChildren(...(data.items || []).map((item, i) => {
                const title = field(item, 'title');
                const li = document.createElement('li');
                const el = document.createElement(item.link ? 'a' : 'button');
                if (item.link) el.href = linkFor(slug, item, i);
                else { el.type = 'button'; el.dataset.order = ''; el.itemData = { title, titleRo: item.title, price: listPrice(item) }; }
                el.innerHTML = `<strong>${esc(title)}</strong><span class="price">${esc(listPrice(item))}</span><small>${esc(field(item, 'description'))}</small>`;
                li.append(el);
                return li;
            }));
            draw();
            onLang.push(draw);
        }).catch((err) => console.warn('Nu s-au putut încărca modelele:', err));
    });

    /* ---------- Pagina de produs (products-data/*.json) ---------- */
    const product = $('[data-product]');
    if (product) {
        const slug = product.dataset.product;
        const category = product.dataset.category;
        const wanted = new URLSearchParams(location.search).get('model');
        const index = wanted && wanted.startsWith(category + '-') ? Number(wanted.slice(category.length + 1)) - 1 : -1;
        Promise.all([json(`products-data/${slug}.json`), json(`category-data/${category}.json`).catch(() => ({ items: [] }))])
            .then(([data, cat]) => setupProduct(data, cat, index))
            .catch((err) => console.warn('Nu s-au putut încărca datele produsului:', err));
    }

    function setupProduct(data, cat, index) {
        const slug = product.dataset.product;
        const models = cat.items || [];
        const model = models[index] && models[index].link && models[index].link.includes(`/${slug}.html`) ? models[index] : null;
        /* Modelul ales din listă își aduce numele, prețul și descrierea; restul vine din produs. */
        const view = model ? { ...data, ...model } : data;
        const colors = data.colors || [];
        const main = view.image || data.mainImage;
        const shots = [...new Set([main, ...(model ? [] : [data.mainImage]), ...(data.gallery || []), ...colors.map((c) => c.image)].filter(Boolean))];
        const slides = $('.slides', product), thumbs = $('.thumbs', product);
        const ownVariants = !!(model && model.variants && model.variants.length);
        const variants = (ownVariants ? model.variants : data.variants) || [];
        const labels = ownVariants && model.variantLabel ? model : data;
        let variant = 0;
        const priceNow = () => variants[variant]?.price || view.price || '';
        let color = Math.max(0, colors.findIndex((c) => c.image === main));

        pageItem = () => ({
            title: field(view, 'title'), titleRo: view.title, price: priceNow(),
            variant: variants[variant] ? field(variants[variant], 'name') : '', variantRo: variants[variant]?.name,
            color: colors[color] ? field(colors[color], 'name') : '', colorRo: colors[color]?.name
        });

        slides.replaceChildren(...shots.map((path, i) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.innerHTML = `<img src="${esc(src(path))}" alt=""${i ? ' loading="lazy"' : ''}>`;
            b.addEventListener('click', () => zoom(path));
            return b;
        }));
        thumbs.replaceChildren(...(shots.length > 1 ? shots.map((path, i) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.innerHTML = `<img src="${esc(src(path))}" alt="">`;
            b.addEventListener('click', () => show(i));
            return b;
        }) : []));
        const mark = (n) => [...thumbs.children].forEach((b, i) => b.setAttribute('aria-current', String(i === n)));
        function show(i) {
            slides.scrollTo({ left: i * slides.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
            mark(i);
        }
        let timer;
        slides.addEventListener('scroll', () => {
            clearTimeout(timer);
            timer = setTimeout(() => mark(Math.round(slides.scrollLeft / slides.clientWidth)), 90);
        }, { passive: true });
        mark(0);

        const box = $('.colors:not(.variants)', product);
        function drawColors() {
            box.hidden = !colors.length;
            if (!colors.length) return;
            $('.row', box).replaceChildren(...colors.map((c, i) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.setAttribute('aria-pressed', String(i === color));
                b.className = 'swatch';
                b.setAttribute('aria-label', field(c, 'name'));
                b.title = field(c, 'name');
                b.style.setProperty('--c', c.hex || '#7a4a28');
                b.addEventListener('click', () => {
                    color = i;
                    drawColors();
                    $('.row', box).children[i].focus();
                    const at = shots.indexOf(c.image);
                    if (at >= 0) show(at);
                    dispatchEvent(new CustomEvent('zalmoxis:color', { detail: { index: i, name: c.name, hex: c.hex || null } }));
                });
                return b;
            }));
            $('.picked-color', box).textContent = field(colors[color], 'name');
            const own = colors[color].image && colors.findIndex((c) => c.image === colors[color].image) === color;
            $('.note', box).hidden = !!own;
        }

        const sizes = $('.variants', product);
        function drawVariants() {
            $$('[data-f=price]').forEach((el) => { el.textContent = priceNow(); });
            sizes.hidden = !variants.length;
            if (!variants.length) return;
            $('legend', sizes).textContent = field(labels, 'variantLabel') || t('Alege varianta', 'Choose an option');
            $('.row', sizes).replaceChildren(...variants.map((v, i) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.setAttribute('aria-pressed', String(i === variant));
                b.textContent = field(v, 'name');
                b.addEventListener('click', () => { variant = i; drawVariants(); $('.row', sizes).children[i].focus(); });
                return b;
            }));
        }

        const related = $('#related');
        function draw() {
            const title = field(view, 'title');
            $$('[data-f=title]').forEach((el) => { el.textContent = title; });
            drawVariants();
            $('[data-f=description]').textContent = field(view, 'description');
            document.title = title + ' | Zalmoxis Leather';
            $$('img', slides).forEach((img, i) => { img.alt = title + (i ? `, ${t('fotografia', 'photo')} ${i + 1}` : ''); });
            [...slides.children].forEach((b) => b.setAttribute('aria-label', t('Mărește fotografia', 'Enlarge photo')));
            [...thumbs.children].forEach((b, i) => b.setAttribute('aria-label', `${t('Fotografia', 'Photo')} ${i + 1}`));
            drawColors();
            const others = withRepeats(models).filter(({ item }) => (model ? item !== model : item.title !== data.title) && item.image).slice(0, 3);
            related.closest('section').hidden = !others.length || (others.length === 1 && others[0].item.image === main);
            renderCards(related, product.dataset.category, others);
        }
        draw();
        onLang.push(draw);

        const bar = $('.buybar');
        if (bar && 'IntersectionObserver' in window) {
            new IntersectionObserver(([en]) => bar.classList.toggle('show', !en.isIntersecting && en.boundingClientRect.top < 0 || !en.isIntersecting && scrollY < 10)).observe($('.buy'));
        }
    }

    let zoomDialog;
    function zoom(path) {
        if (!zoomDialog) {
            zoomDialog = dialog('<div class="pan"><img alt=""></div>', 'zoom');
            translate(zoomDialog);
            $('img', zoomDialog).addEventListener('click', () => {
                const pan = $('.pan', zoomDialog);
                if (zoomDialog.classList.toggle('big')) pan.scrollTo((pan.scrollWidth - pan.clientWidth) / 2, (pan.scrollHeight - pan.clientHeight) / 2);
            });
        }
        zoomDialog.classList.remove('big');
        $('img', zoomDialog).src = src(path);
        zoomDialog.showModal();
    }

    setLang(lang);
})();
