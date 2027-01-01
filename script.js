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

    /* ---------- Setări editate din /admin (site-data/setari.json); cele de aici apar doar până se încarcă fișierul ---------- */
    let settings = {
        whatsapp: PHONE, viber: PHONE, instagram: 'zalmoxis_leather',
        personalizare: { gratis: 2, taxa: '50 MDL', maxim: 16 },
        termene: {
            livrare: '1-3 zile lucrătoare', livrare_en: '1-3 business days', executie: '3-7 zile lucrătoare', executie_en: '3-7 business days',
            retur: '14 zile', retur_en: '14 days', garantie: '12 luni', garantie_en: '12 months'
        }
    };
    /* Numerele pot fi scrise local (069…) sau internațional (+373…, 00373…). */
    const intl = (n) => String(n ?? '').replace(/\D/g, '').replace(/^00/, '').replace(/^0(?=\d{8}$)/, '373');
    const freeLetters = () => Number(settings.personalizare.gratis) || 0;
    const fillIn = (text) => text.replace(/\{(\w+)\}/g, (all, key) => ({
        gratis: freeLetters(), dela: freeLetters() + 1, taxa: settings.personalizare.taxa
    }[key] ?? (field(settings.termene, key) || all)));

    /* ---------- Limba ---------- */
    const onLang = [];
    function translate(root = document) {
        $$('[data-en]', root).forEach((el) => {
            el.dataset.ro ??= el.textContent.trim();
            el.textContent = fillIn(el.dataset[lang]);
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
            <input type="hidden" name="subject"><input type="hidden" name="Produs"><input type="hidden" name="Culoare Aleasă"><input type="hidden" name="Variantă"><input type="hidden" name="Text de presat"><input type="hidden" name="Taxă personalizare"><input type="hidden" name="Preț afișat">
            <input type="checkbox" name="botcheck" hidden tabindex="-1" autocomplete="off">
            <label class="field"><span data-en="Full name">Nume și prenume</span><input name="Nume Client" autocomplete="name" required placeholder="Ion Popescu"></label>
            <label class="field"><span data-en="Phone number">Număr de telefon</span><input name="Telefon" type="tel" inputmode="tel" autocomplete="tel" required pattern="[+0-9 \\(\\)\\-]{8,20}" title="Ex.: 068 123 456" placeholder="068 XXX XXX"></label>
            <label class="field"><span data-en="Other details (optional)">Alte detalii (opțional)</span><textarea name="Note/Personalizare" rows="3" placeholder="Ex.: altă culoare a aței, adresa de livrare" data-en-placeholder="E.g. a different thread colour, delivery address"></textarea></label>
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

    /* Canalele fără text precompletat sigur (Viber, Instagram): comanda se copiază, clientul doar o lipește. */
    const pasteDialog = dialog(`
        <h2></h2>
        <p class="how"></p>
        <figure class="qr" hidden><div></div><figcaption></figcaption></figure>
        <pre class="ordertext" tabindex="0"></pre>
        <div class="row"><a class="btn accent" target="_blank" rel="noopener"></a><button type="button" class="btn line again"></button></div>
        <p class="else"></p>`, 'paste');

    function openOrder(item = {}) {
        const current = { title: '', color: '', variant: '', price: '', text: '', fee: '', ...item };
        const form = $('form', orderDialog);
        form.hidden = false;
        $('.done', orderDialog).hidden = true;
        $('.error', form).hidden = true;
        const picked = [current.title, current.variant, current.color, current.text && `„${current.text}”`, current.price].filter(Boolean).join(', ');
        $('.picked', form).textContent = picked;
        $('.picked', form).hidden = !picked;
        form.elements.subject.value = 'Comandă nouă: ' + (current.titleRo || current.title || 'produs personalizat');
        form.elements.Produs.value = current.titleRo || current.title || 'Produs personalizat';
        form.elements['Culoare Aleasă'].value = current.colorRo || current.color || '';
        form.elements['Variantă'].value = current.variantRo || current.variant || '';
        form.elements['Text de presat'].value = current.text || '';
        form.elements['Taxă personalizare'].value = current.text ? current.fee || 'gratuit' : '';
        form.elements['Preț afișat'].value = current.price || '';
        orderDialog.showModal();
    }

    function orderText(item) {
        if (!item.title) return t('Salut! Am o întrebare despre produsele Zalmoxis Leather.', 'Hi! I have a question about Zalmoxis Leather products.');
        return [
            t('Salut! Vreau să comand:', "Hi! I'd like to order:"),
            item.title,
            item.variant && `${t('Mărime', 'Size')}: ${item.variant}`,
            item.color && `${t('Culoare', 'Colour')}: ${item.color}`,
            item.text && `${t('Text presat pe piele', 'Text pressed into the leather')}: ${item.text} (${item.fee ? '+' + item.fee : t('gratuit', 'free')})`,
            item.price && `${t('Preț', 'Price')}: ${item.price}`,
            item.link
        ].filter(Boolean).join('\n');
    }
    const onComputer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
    /* Codul QR duce telefonul pe aceeași pagină, cu alegerile deja făcute. */
    async function drawQr(box, name, item) {
        const url = new URL(location.href);
        url.hash = new URLSearchParams({ canal: name, ...item.state }).toString();
        const { default: qrcode } = await import(new URL(base + 'vendor/qrcode.mjs', location.href).href);
        const code = qrcode(0, 'M');
        code.addData(url.href);
        code.make();
        box.innerHTML = code.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
    }
    function channel(name, item) {
        const q = encodeURIComponent(orderText(item));
        if (name === 'whatsapp') return settings.whatsapp && `https://wa.me/${intl(settings.whatsapp)}?text=${q}`;
        /* „draft” nu e documentat de Viber pentru numere personale; pe computer rămâne linkul simplu. */
        if (name === 'viber') return settings.viber && `viber://chat?number=%2B${intl(settings.viber)}${onComputer() ? '' : `&draft=${q}`}`;
        return settings.instagram && `https://ig.me/m/${encodeURIComponent(settings.instagram)}`;
    }
    /* Copierea trebuie să se termine înainte să se deschidă aplicația, de aceea întâi varianta sincronă. */
    async function copy(text) {
        const area = document.createElement('textarea');
        const focus = document.activeElement;
        area.value = text;
        area.readOnly = true;
        area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
        ($('dialog[open]') || document.body).append(area);
        area.select();
        area.setSelectionRange(0, text.length);
        let ok = false;
        try { ok = document.execCommand('copy'); } catch { /* încercăm mai jos */ }
        area.remove();
        focus?.focus?.({ preventScroll: true });
        if (ok) return true;
        try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
    }
    async function pasteHelp(name, item, href) {
        const text = orderText(item), viber = name === 'viber';
        const copying = copy(text);
        const app = viber ? 'Viber' : 'Instagram';
        $('h2', pasteDialog).textContent = t(`Continuă în ${app}`, `Continue in ${app}`);
        $('.ordertext', pasteDialog).textContent = text;
        const open = $('a', pasteDialog), again = $('.again', pasteDialog);
        open.innerHTML = `<span>${t('Deschide', 'Open')} ${app}</span>`;
        open.href = href;
        if (viber) open.removeAttribute('target'); else open.target = '_blank';
        again.innerHTML = `<span>${t('Copiază din nou', 'Copy again')}</span>`;
        again.onclick = async () => { if (await copy(text)) again.firstChild.textContent = t('Copiat', 'Copied'); };
        $('.else', pasteDialog).innerHTML = viber
            ? `${t('Numărul nostru de Viber:', 'Our Viber number:')} <a href="tel:+${intl(settings.viber)}">+${intl(settings.viber)}</a>.`
            : `${t('Nu se deschide conversația? Intră pe', "The chat doesn't open? Go to")} <a href="https://www.instagram.com/${encodeURIComponent(settings.instagram)}" target="_blank" rel="noopener">@${esc(settings.instagram)}</a> ${t('și apasă „Mesaj”.', 'and tap “Message”.')}`;
        /* Pe computer browserul nu ne spune dacă aplicația lipsește, așa că arătăm de la început și calea prin telefon. */
        const qr = $('.qr', pasteDialog), computer = onComputer();
        qr.hidden = true;
        if (computer) {
            $('figcaption', qr).textContent = t(`Nu s-a deschis ${app}? Scanează codul cu telefonul. Comanda ta te așteaptă acolo, gata completată.`, `${app} didn't open? Scan the code with your phone. Your order will be there, already filled in.`);
            drawQr($('div', qr), name, item).then(() => { qr.hidden = false; }).catch((err) => console.warn('Codul QR nu s-a încărcat:', err));
        }
        if (!pasteDialog.open) pasteDialog.showModal();
        const copied = await copying;
        $('.how', pasteDialog).textContent = copied && computer && viber
            ? t('Dacă ai Viber pe acest computer, conversația se deschide singură. Comanda este copiată: lipește-o acolo și trimite.', 'If you have Viber on this computer, the chat opens by itself. Your order is copied: paste it there and send.')
            : copied
            ? viber
                ? t('Comanda este copiată. Dacă nu apare singură în conversație, lipește-o și trimite.', "Your order is copied. If it isn't already in the chat, paste it and send.")
                : t('Comanda este copiată. Lipește-o în conversație și trimite.', 'Your order is copied. Paste it into the chat and send.')
            : t('Copiază textul de mai jos și lipește-l în conversație.', 'Copy the text below and paste it into the chat.');
    }

    function openChat(item = {}) {
        const rows = [
            ['WhatsApp', channel('whatsapp', item), ICON.chat, '', 'whatsapp'],
            ['Viber', channel('viber', item), ICON.phone, '', 'viber'],
            ['Instagram', channel('instagram', item), ICON.camera, '@' + settings.instagram, 'instagram'],
            ['Telegram', 'https://t.me/Felicia0708', ICON.send],
            ['TikTok', 'https://www.tiktok.com/@zalmoxis.leather', ICON.play, '@zalmoxis.leather'],
            [t('Telefon', 'Phone'), `tel:+${PHONE}`, ICON.phone, '+373 69 639 506']
        ].filter((r) => r[1]);
        $('.channels', chatDialog).innerHTML = rows.map(([name, href, icon, note, via]) =>
            `<a href="${esc(href)}"${via ? ` data-via="${via}"` : ''}${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${icon}<span>${name}</span>${note ? `<small>${esc(note)}</small>` : ''}</a>`).join('');
        $$('[data-via]', chatDialog).forEach((a) => { a.itemData = item; });
        chatDialog.showModal();
    }
    /* Linkurile cu data-via deschid conversația direct; datele comenzii se completează chiar la apăsare. */
    document.addEventListener('click', (e) => {
        const a = e.target.closest('a[data-via]');
        if (!a) return;
        const item = a.itemData || pageItem(), name = a.dataset.via;
        a.href = channel(name, item);
        if (name === 'whatsapp' || (name === 'instagram' && !item.title)) return;
        if (chatDialog.open) chatDialog.close();
        pasteHelp(name, item, a.href);
    });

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
    const actions = $$('.hero .row, .engrave, .buy'), seen = new Set();
    if (actions.length && 'IntersectionObserver' in window) {
        const watch = new IntersectionObserver((list) => {
            list.forEach((en) => seen[en.isIntersecting ? 'add' : 'delete'](en.target));
            fab.classList.toggle('away', seen.size > 0);
        });
        actions.forEach((el) => watch.observe(el));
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
        const engrave = data.personalizare?.enabled ? data.personalizare : null;
        const places = (engrave?.places || []).filter((p) => p.image);
        const shots = [...new Set([main, ...(model ? [] : [data.mainImage]), ...(data.gallery || []), ...colors.map((c) => c.image), ...places.map((p) => p.image)].filter(Boolean))];
        let text = '';
        const placeOf = (path) => (text ? places.find((p) => p.image === path) : null);
        const slides = $('.slides', product), thumbs = $('.thumbs', product);
        const ownVariants = !!(model && model.variants && model.variants.length);
        const variants = (ownVariants ? model.variants : data.variants) || [];
        const labels = ownVariants && model.variantLabel ? model : data;
        let variant = 0;
        const fee = () => (lettersIn(text) > freeLetters() ? settings.personalizare.taxa : '');
        const priceNow = () => plus(variants[variant]?.price || view.price || '', fee());
        let color = Math.max(0, colors.findIndex((c) => c.image === main));

        pageItem = () => ({
            title: field(view, 'title'), titleRo: view.title, price: priceNow(), text, fee: fee(), state: { c: color, v: variant, t: text }, link: location.href.split('#')[0],
            variant: variants[variant] ? field(variants[variant], 'name') : '', variantRo: variants[variant]?.name,
            color: colors[color] ? field(colors[color], 'name') : '', colorRo: colors[color]?.name
        });

        slides.replaceChildren(...shots.map((path, i) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.innerHTML = `<img src="${esc(src(path))}" alt=""${i ? ' loading="lazy"' : ''}>`;
            b.addEventListener('click', () => zoom(path, placeOf(path), text));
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

        /* Personalizare: textul apare pe fotografie în timp ce clientul scrie. */
        const panel = $('.engrave', product), input = $('input', panel);
        panel.hidden = !engrave;
        function drawEngraving(jump) {
            shots.forEach((path, i) => {
                const place = places.find((p) => p.image === path);
                if (!place) return;
                const slide = slides.children[i], img = $('img', slide);
                /* fotografiile făcute doar pentru previzualizare apar numai când există text */
                if (place.onlyText) slide.hidden = !text;
                if (place.onlyText && thumbs.children[i]) thumbs.children[i].hidden = !text;
                const want = src(text && place.blank ? place.blank : path);
                if (img.getAttribute('src') !== want) img.src = want;
                $('svg', slide)?.remove();
                if (text) overlay(place, text).then((svg) => { $('svg', slide)?.remove(); if (text && svg.dataset.text === text) slide.append(svg); });
            });
            const mini = $('.mini', panel);
            mini.hidden = !text || !places.length;
            if (!mini.hidden) overlay(places[0], text, true).then((svg) => { if (svg.dataset.text === text) mini.replaceChildren(svg); });
            const now = Math.round(slides.scrollLeft / (slides.clientWidth || 1));
            if (jump && text && places.length && !places.some((p) => p.image === shots[now])) show(shots.indexOf(places[0].image));
            drawVariants();
            const cost = fee();
            $('.cost', panel).textContent = !text ? '' : cost ? '+' + cost : t('Gratuit', 'Free');
            $('.sum', product).hidden = !cost;
            $('.sum', product).textContent = cost ? t(`Include personalizarea, ${cost}`, `Includes personalisation, ${cost}`) : '';
            $('.terms', panel).hidden = !text;
            dispatchEvent(new CustomEvent('zalmoxis:text', { detail: { text } }));
        }
        input.addEventListener('input', () => {
            const at = input.selectionStart, before = input.value;
            if (plain(before) !== before.normalize('NFC')) $('.plain', panel).hidden = false;
            else if (!before) $('.plain', panel).hidden = true;
            const clean = cleanText(before).slice(0, Number(settings.personalizare.maxim) || 16);
            if (clean !== before) { input.value = clean; const pos = Math.max(0, at - (before.length - clean.length)); input.setSelectionRange(pos, pos); }
            const next = lettersIn(clean) ? clean.trim() : '';
            if (next === text) return;
            text = next;
            drawEngraving(true);
        });
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });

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
            if (engrave) drawEngraving();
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

        /* Venit de pe computer prin codul QR: refacem alegerile și arătăm butoanele de comandă. */
        const from = new URLSearchParams(location.hash.slice(1));
        if (from.has('canal')) {
            history.replaceState(null, '', location.pathname + location.search);
            $('.row', sizes).children[from.get('v')]?.click();
            $('.row', box).children[from.get('c')]?.click();
            if (engrave && from.get('t')) { input.value = from.get('t'); input.dispatchEvent(new Event('input')); }
            document.activeElement?.blur();
            $('.buy', product).scrollIntoView({ block: 'center', behavior: 'instant' });
        }

        const bar = $('.buybar');
        if (bar && 'IntersectionObserver' in window) {
            new IntersectionObserver(([en]) => bar.classList.toggle('show', !en.isIntersecting && en.boundingClientRect.top < 0 || !en.isIntersecting && scrollY < 10)).observe($('.buy'));
        }
    }

    /* ---------- Text presat în piele ---------- */
    /* Literele de presat nu au diacritice, așa că Ă, Â, Î, Ș, Ț devin A, A, I, S, T. */
    const plain = (v) => v.normalize('NFD').replace(/\p{M}/gu, '');
    const cleanText = (v) => plain(v).toUpperCase().replace(/[^A-Z0-9 .&'-]/g, '').replace(/^ +/, '').replace(/ {2,}/g, ' ');
    /* Se numără doar literele și cifrele; punctele și spațiile sunt gratuite. */
    const lettersIn = (v) => (v.match(/[\p{L}\p{N}]/gu) || []).length;
    function plus(price, fee) {
        if (!fee || !amount(price)) return price;
        return String(price).replace(/\d(?:[\d\s.,]*\d)?/, String(amount(price) + amount(fee)));
    }
    const photos = {};
    const photo = (path) => (photos[path] ??= new Promise((ok, no) => {
        const img = new Image();
        img.onload = () => ok(img);
        img.onerror = no;
        img.src = src(path);
    }));
    const pen = document.createElement('canvas').getContext('2d');
    /* Desenează textul peste poză, în coordonatele ei reale; `slice` decupează la fel ca object-fit: cover. */
    async function overlay(place, text, mini) {
        const img = await photo(place.blank || place.image);
        const W = img.naturalWidth, H = img.naturalHeight, gap = .07;
        const font = (size) => `600 ${size}px Montserrat, Arial, sans-serif`;
        try { await document.fonts.load(font(40), text); } catch { /* rămâne fontul de rezervă */ }
        pen.font = font(100);
        const unit = pen.measureText(text).width / 100 + gap * (text.length - 1);
        const size = Math.min(place.size, (place.max || W) / unit), width = unit * size;
        const left = place.align === 'right' ? -width : place.align === 'left' ? 0 : -width / 2;
        const a = (place.angle || 0) * Math.PI / 180, l = (place.lean || -(place.angle || 0)) * Math.PI / 180;
        const turn = [Math.cos(a), Math.sin(a), Math.sin(l), Math.cos(l), place.x, place.y].map((n) => n.toFixed(4)).join(' ');
        const light = place.tone === 'light';
        const line = (dx, dy, color, alpha) => `<text x="${(left + dx * size).toFixed(2)}" y="${(dy * size).toFixed(2)}" fill="${color}" fill-opacity="${alpha}">${esc(text)}</text>`;
        const shape = `<g transform="matrix(${turn})" font-family="Montserrat, Arial, sans-serif" font-weight="600" font-size="${size.toFixed(2)}" letter-spacing="${(gap * size).toFixed(2)}">${light
            ? line(.03, .04, '#ffd2a0', .6) + line(-.025, -.03, '#3a1404', .6) + line(0, 0, '#7a3310', .78)
            : line(.035, .04, '#dfe1ea', .78) + line(-.03, -.035, '#000', .95) + line(0, 0, '#121116', .88)}</g>`;
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.dataset.text = text;
        svg.setAttribute('aria-hidden', 'true');
        if (mini) {
            const w = Math.min(W, Math.max(width * 1.5, place.size * 7)), h = w * .36;
            const cx = place.x + left + width / 2, x = Math.min(Math.max(cx - w / 2, 0), W - w), y = Math.min(Math.max(place.y - size * .35 - h / 2, 0), H - h);
            svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
            svg.innerHTML = `<image href="${esc(img.src)}" width="${W}" height="${H}"/>${shape}`;
        } else {
            svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
            svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
            svg.innerHTML = shape;
        }
        return svg;
    }

    /* ---------- Recenzii (site-data/recenzii.json): secțiunea rămâne ascunsă cât timp nu există niciuna ---------- */
    $$('[data-reviews]').forEach((section) => {
        json('site-data/recenzii.json').then((data) => {
            const slug = section.dataset.reviews;
            const list = (data.items || []).filter((r) => r.name && r.text && (!slug || !r.product || r.product === slug))
                .sort((a, b) => (slug ? (b.product === slug) - (a.product === slug) : 0) || String(b.date || '').localeCompare(String(a.date || ''))).slice(0, 6);
            if (!list.length) return;
            const draw = () => $('.reviews', section).replaceChildren(...list.map((r) => {
                const el = document.createElement('figure');
                const stars = Math.min(5, Math.max(0, Math.round(Number(r.rating) || 0)));
                const when = r.date && !isNaN(new Date(r.date)) ? new Date(r.date).toLocaleDateString(lang === 'en' ? 'en-GB' : 'ro-RO', { month: 'long', year: 'numeric' }) : '';
                el.className = 'review';
                el.innerHTML = `${r.photo ? `<button type="button" class="pic" aria-label="${t('Mărește fotografia', 'Enlarge photo')}"><img src="${esc(src(r.photo))}" alt="" loading="lazy"></button>` : ''}
                    ${stars ? `<p class="stars" role="img" aria-label="${stars} ${t('din', 'out of')} 5">${'★'.repeat(stars)}<span>${'★'.repeat(5 - stars)}</span></p>` : ''}
                    <blockquote>${esc(field(r, 'text'))}</blockquote>
                    <figcaption>${esc(r.name)}${when ? `<small>${esc(when)}</small>` : ''}</figcaption>`;
                $('.pic', el)?.addEventListener('click', () => zoom(r.photo));
                return el;
            }));
            draw();
            onLang.push(draw);
            section.hidden = false;
        }).catch((err) => console.warn('Nu s-au putut încărca recenziile:', err));
    });

    let zoomDialog;
    function zoom(path, place, text) {
        if (!zoomDialog) {
            zoomDialog = dialog('<div class="pan"><div class="shot"><img alt=""></div></div>', 'zoom');
            translate(zoomDialog);
            $('img', zoomDialog).addEventListener('click', () => {
                const pan = $('.pan', zoomDialog);
                if (zoomDialog.classList.toggle('big')) pan.scrollTo((pan.scrollWidth - pan.clientWidth) / 2, (pan.scrollHeight - pan.clientHeight) / 2);
            });
        }
        zoomDialog.classList.remove('big');
        const shot = $('.shot', zoomDialog);
        $('img', shot).src = src(place?.blank || path);
        $('svg', shot)?.remove();
        if (place) overlay(place, text).then((svg) => { if (zoomDialog.open) { $('svg', shot)?.remove(); shot.append(svg); } });
        zoomDialog.showModal();
    }

    setLang(lang);
    if (!product && /^#canal=/.test(location.hash)) {
        history.replaceState(null, '', location.pathname + location.search);
        openChat();
    }
    json('site-data/setari.json').then((data) => {
        settings = { ...settings, ...data, personalizare: { ...settings.personalizare, ...data.personalizare }, termene: { ...settings.termene, ...data.termene } };
        $$('.ways [data-via]').forEach((a) => { a.hidden = !settings[a.dataset.via]; });
        setLang(lang);
    }).catch((err) => console.warn('Nu s-au putut încărca setările:', err));
})();
