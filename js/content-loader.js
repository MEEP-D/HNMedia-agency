(function(){
  "use strict";
  const style = document.createElement('style');
  style.innerHTML = `
      /* Ẩn nội dung chính ban đầu */
      #app { 
          opacity: 0; 
          transition: opacity 0.4s ease-out; 
          visibility: hidden; /* Đảm bảo không chiếm chỗ khi chưa hiện */
      }
      /* Class này sẽ được thêm vào khi mọi thứ đã sẵn sàng */
      #app.loaded { 
          opacity: 1; 
          visibility: visible; 
      }
      /* Giữ một chiều cao tối thiểu cho ảnh để tránh bị thu lại thành 0px */
      img { min-height: 1px; } 
      
      /* Animation Tích xanh */
      .success-checkmark { width: 80px; height: 115px; margin: 0 auto; }
      .check-icon { width: 80px; height: 80px; position: relative; border-radius: 50%; box-sizing: content-box; border: 4px solid #4CAF50; }
      .check-icon::before { top: 3px; left: -2px; width: 30px; transform-origin: 100% 50%; border-radius: 100px 0 0 100px; }
      .check-icon::after { top: 0; left: 30px; width: 60px; transform-origin: 0 50%; border-radius: 0 100px 100px 0; animation: rotate-circle 4.25s ease-in; }
      .check-icon::before, .check-icon::after { content: ''; height: 100px; position: absolute; background: #FFFFFF; transform: rotate(-45deg); }
      .icon-line { height: 5px; background-color: #4CAF50; display: block; border-radius: 2px; position: absolute; z-index: 10; }
      .icon-line.line-tip { top: 46px; left: 14px; width: 25px; transform: rotate(45deg); animation: icon-line-tip 0.75s; }
      .icon-line.line-long { top: 38px; right: 8px; width: 47px; transform: rotate(-45deg); animation: icon-line-long 0.75s; }
      .icon-circle { top: -4px; left: -4px; z-index: 10; width: 80px; height: 80px; border-radius: 50%; position: absolute; box-sizing: content-box; border: 4px solid rgba(76, 175, 80, .5); }
      .icon-fix { top: 8px; width: 5px; left: 26px; z-index: 1; height: 85px; position: absolute; transform: rotate(-45deg); background-color: #FFFFFF; }

      @keyframes rotate-circle { 0% { transform: rotate(-45deg); } 5% { transform: rotate(-45deg); } 12% { transform: rotate(-405deg); } 100% { transform: rotate(-405deg); } }
      @keyframes icon-line-tip { 0% { width: 0; left: 1px; top: 19px; } 54% { width: 0; left: 1px; top: 19px; } 70% { width: 50px; left: -8px; top: 37px; } 84% { width: 17px; left: 21px; top: 48px; } 100% { width: 25px; left: 14px; top: 46px; } }
      @keyframes icon-line-long { 0% { width: 0; right: 46px; top: 54px; } 65% { width: 0; right: 46px; top: 54px; } 84% { width: 55px; right: 0px; top: 35px; } 100% { width: 47px; right: 8px; top: 38px; } }

      /* Loading Spinner */
      .loader { border: 3px solid #f3f3f3; border-radius: 50%; border-top: 3px solid #10b981; width: 20px; height: 20px; -webkit-animation: spin 1s linear infinite; animation: spin 1s linear infinite; display: inline-block; vertical-align: middle; margin-right: 8px; }
      @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
  `;
  document.head.appendChild(style);
  const AOS_CONFIG = { once: true, offset: 60, duration: 800, easing: 'ease-out-cubic' };

  function q(name){ var s = new URLSearchParams(location.search); return s.get(name); }
  async function fetchJson(p){ try{ var r = await fetch(p); if(!r.ok) return null; return await r.json(); } catch(e){ return null; } }
  // Bài có "publish_at" chỉ hiện trên web khi đã tới giờ đăng
  function isPublished(item){ var t = item && item.publish_at ? Date.parse(item.publish_at) : NaN; return isNaN(t) || t <= Date.now(); }
  async function fetchNews(){ var news = await fetchJson('content/news.json'); if(news && news.items) news.items = news.items.filter(isPublished); return news; }
  function lang(){ return document.body && document.body.dataset && document.body.dataset.lang==='en' ? 'en' : 'vi'; }
  function TF(obj, key){ var l = lang(); var ke = key + '_en'; return l==='en' && obj && obj[ke] ? obj[ke] : (obj && obj[key]) || ''; }
  function TR(vi, en){ return lang()==='en' ? (en||vi) : vi; }
   
  function setSEO(seo, page, cfg){
    var item = seo && (seo[page==='home'?'index':page]);
    if(item && item.title){ document.title = item.title; }
    var m = document.querySelector('meta[name="description"]');
    if(!m){ m = document.createElement('meta'); m.setAttribute('name','description'); document.head.appendChild(m); }
    if(item && item.description){ m.setAttribute('content', item.description); }
  }

  // Thẻ SEO riêng cho từng bài tin tức: tiêu đề, mô tả, canonical, Open Graph, NewsArticle
  var SITE_URL = 'https://digitalhnmedia.com/';
  function headTag(tag, attr, name, valueAttr, value){
    var el = document.head.querySelector(`${tag}[${attr}="${name}"]`);
    if(!el){ el = document.createElement(tag); el.setAttribute(attr, name); document.head.appendChild(el); }
    el.setAttribute(valueAttr, value);
  }
  function clearNewsSEO(){ document.head.querySelectorAll('link[rel="canonical"], meta[property^="og:"], #news-jsonld').forEach(e => e.remove()); }
  function setNewsSEO(item){
    var title = item.seo_title || TF(item,'title');
    var desc = item.seo_description || TF(item,'summary');
    var url = SITE_URL + 'news.html?page=news-detail&id=' + encodeURIComponent(item.slug);
    var image = item.image ? new URL(item.image, SITE_URL).href : '';
    var d = (item.date || '').split('/');
    var published = item.publish_at || (d.length === 3 ? `${d[2]}-${d[1]}-${d[0]}` : '');
    document.title = title + ' | HN MEDIA';
    headTag('meta','name','description','content', desc);
    headTag('link','rel','canonical','href', url);
    var og = { type: 'article', title: title, description: desc, url: url, image: image, site_name: 'HN MEDIA', locale: 'vi_VN' };
    Object.keys(og).forEach(k => { if(og[k]) headTag('meta','property','og:' + k,'content', og[k]); });
    var ld = document.createElement('script');
    ld.type = 'application/ld+json'; ld.id = 'news-jsonld';
    ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'NewsArticle', headline: TF(item,'title'), description: desc,
      image: image ? [image] : undefined, datePublished: published || undefined, mainEntityOfPage: url,
      author: { '@type': 'Organization', name: item.author || 'HN MEDIA', url: SITE_URL }, publisher: { '@type': 'Organization', name: 'HN MEDIA', url: SITE_URL } });
    document.head.appendChild(ld);
  }

  // --- 2. NAVIGATION ---
  function setupNavigation() {
    document.body.addEventListener('click', async (e) => {
        const link = e.target.closest('[data-page-link]');
        if (link) {
            e.preventDefault();
            const target = link.getAttribute('data-page-link');
            const href = link.getAttribute('href');
            if(href && href !== '#') window.history.pushState({page: target}, '', href);
            document.body.dataset.page = target;
            const menu = document.getElementById('menu');
            if(menu && !menu.classList.contains('hidden') && window.innerWidth < 768) {
                menu.classList.add('hidden');
            }
            window.scrollTo(0, 0);
            await loadAndRenderContent();
        }
    });
    window.addEventListener('popstate', () => location.reload());
  }

  // --- 3. UI HELPER ---
  function h1(t){ return '<h1 class="text-xl md:text-2xl font-bold mb-6 text-slate-900 tracking-tight relative inline-block" data-aos="fade-right">' + t + '<span class="absolute -bottom-2 left-0 w-12 h-1 bg-emerald-500 rounded-full"></span></h1>'; }
   
  function getAnimAttr(anim) {
    if (!anim || anim.type === 'none') return '';
    return `data-aos="${anim.type||'fade-up'}" data-aos-delay="${anim.delay||0}" data-aos-duration="${(anim.duration||0.8)*1000}"`;
  }
   
  function getBackgroundStyle(bg) {
    if (!bg || bg.type === 'none') return '';
    if (bg.type === 'color') return `background-color: ${bg.color};`;
    if (bg.type === 'image') return `background-image: url('${bg.image}'); background-size: cover; background-position: center;`;
    return '';
  }

  function section(title, body, style, animationAttr){ 
    var aosAttr = animationAttr || 'data-aos="fade-up"';
    return `<section class="py-12 reveal relative" style="${style}" ${aosAttr}>
              <div class="max-w-6xl mx-auto px-4 relative z-10">
                ${title ? `<div class="flex flex-col items-center justify-center mb-10" data-aos="fade-down">
                  <h2 class="text-xl md:text-2xl font-bold text-slate-800 text-center uppercase tracking-wider border-b-2 border-emerald-500 pb-2 inline-block">${title}</h2>
                </div>` : ''}
                ${body}
              </div>
            </section>`; 
  }

  function gridResponsive(){ return 'grid gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'; }
  function gridThree(){ return 'grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3'; }
  function galleryGrid(){ return 'grid gap-4 grid-cols-2 sm:grid-cols-3 md:grid-cols-4'; }
   
  function cardBase(idx){ return `data-aos="fade-up" data-aos-delay="${(idx||0)*100}" class="group h-full flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-xl hover:border-emerald-500/30 hover:-translate-y-1 transition-all duration-300 ease-out overflow-hidden"`; }
  function cardGlass(){ return 'rounded-2xl border border-white/40 bg-white/70 backdrop-blur-md shadow-sm'; }

  // --- 4. BASIC CARDS ---
  function serviceCard(s, i){ 
    var img = s.image ? `<div class="relative h-48 overflow-hidden bg-slate-50 border-b border-slate-100"><img class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" src="${s.image}" alt="${TF(s,'title')}" loading="lazy"></div>` : ''; 
    return `<div ${cardBase(i)}>${img}<div class="p-5 flex flex-col flex-1"><div class="text-lg font-bold text-slate-900 group-hover:text-emerald-600 transition-colors mb-2">${TF(s,'title')}</div><p class="text-sm text-slate-500 leading-relaxed line-clamp-3">${TF(s,'description')}</p></div></div>`; 
  }

  // Gói dịch vụ có nội dung chi tiết (details): hiển thị khối rộng, ảnh báo giá xem trọn vẹn
  function servicePackage(s){
    var groups = (s.details || []).map(g => `
        <div class="rounded-2xl bg-slate-50 p-6">
            <h4 class="font-bold text-slate-900 mb-3">${TF(g,'title')}</h4>
            <ul class="space-y-2.5">
                ${TF(g,'content').split('\n').filter(l => l.trim()).map(l => `<li class="flex gap-2.5 text-sm text-slate-600 leading-relaxed"><i data-lucide="check" class="w-4 h-4 mt-1 shrink-0 text-emerald-600"></i><span>${l.trim()}</span></li>`).join('')}
            </ul>
        </div>`).join('');
    var facts = [[TR('Chi phí gói','Package price'), TF(s,'price'), TF(s,'price_note')], [TR('Thời gian','Duration'), TF(s,'duration')], [TR('Số lượng','Quantity'), TF(s,'quantity')]].filter(f => f[1]).map(f => `
        <div><dt class="text-sm text-slate-500">${f[0]}</dt><dd class="text-2xl md:text-3xl font-bold text-emerald-700 whitespace-nowrap">${f[1]}</dd>${f[2] ? `<dd class="text-sm text-slate-500 mt-1">${f[2]}</dd>` : ''}</div>`).join('');

    return `
      <article class="col-span-full bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-10" data-aos="fade-up">
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            ${s.image ? `<a href="${s.image}" target="_blank" rel="noopener" class="block rounded-2xl overflow-hidden border border-slate-100" title="${TR('Xem ảnh cỡ lớn','View full size')}"><img src="${s.image}" alt="${TR('Báo giá','Price sheet')}: ${TF(s,'title')}" class="w-full h-auto" loading="lazy"></a>` : ''}
            <div>
                <h3 class="text-2xl md:text-3xl font-bold text-slate-900 leading-snug mb-4">${TF(s,'title')}</h3>
                <p class="text-slate-600 leading-relaxed mb-6">${TF(s,'description')}</p>
                ${facts ? `<dl class="flex flex-wrap gap-x-10 gap-y-4 mb-8">${facts}</dl>` : ''}
                <a href="contact.html" data-page-link="contact" class="inline-flex items-center gap-2 rounded-full bg-emerald-600 text-white font-bold px-8 py-3.5 hover:bg-emerald-700 transition-colors">${TR('Đăng ký tư vấn gói này','Ask about this package')}<i data-lucide="arrow-right" class="w-5 h-5"></i></a>
            </div>
        </div>
        ${groups ? `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mt-8 md:mt-10">${groups}</div>` : ''}
        ${s.note ? `<p class="mt-6 text-sm text-slate-500 leading-relaxed"><strong class="text-slate-700">${TR('Lưu ý','Note')}:</strong> ${TF(s,'note')}</p>` : ''}
      </article>`;
  }

  function courseCard(c, i){ 
    var img = c.image ? `<div class="relative h-48 overflow-hidden bg-slate-50 border-b border-slate-100"><img class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" src="${c.image}" alt="${TF(c,'title')}" loading="lazy"></div>` : ''; 
    var link = `?page=course-detail&id=${c.slug}`;
    return `<a href="${link}" data-page-link="course-detail" ${cardBase(i)}>
              ${img}
              <div class="p-5 flex flex-col flex-1">
                <div class="text-lg font-bold text-slate-900 group-hover:text-emerald-600 transition-colors mb-2">${TF(c,'title')}</div>
                <p class="text-sm text-slate-500 line-clamp-2 mb-4 flex-1">${TF(c,'summary')}</p>
                <div class="pt-4 border-t border-slate-100 flex items-center justify-between text-emerald-600 font-medium text-xs uppercase tracking-wide">
                  <span>${TR('Chi tiết','Details')}</span> <i data-lucide="arrow-right" class="w-4 h-4"></i>
                </div>
              </div>
            </a>`; 
  }

  function caseCard(p, i){ 
      var img = p.image ? `<div class="relative h-56 overflow-hidden"><img class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" src="${p.image}" alt="${TF(p,'title')}" loading="lazy"><div class="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors"></div></div>` : ''; 
      return `<div ${cardBase(i)}>${img}<div class="p-5"><div class="text-lg font-bold text-slate-900 group-hover:text-emerald-600 transition-colors mb-1">${TF(p,'title')}</div><p class="text-sm text-slate-500">${TF(p,'result')}</p></div></div>`; 
  }

  function newsCard(n, i){ 
    var img = n.image ? `<div class="relative h-48 overflow-hidden bg-slate-50 border-b border-slate-100"><img class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" src="${n.image}" alt="${TF(n,'title')}" loading="lazy"></div>` : ''; 
    var date = n.date ? `<div class="text-[11px] text-emerald-600 font-bold mb-2 uppercase tracking-wide">${n.date}</div>` : ''; 
    var link = `?page=news-detail&id=${n.slug}`;
    return `<a href="${link}" data-page-link="news-detail" ${cardBase(i)}>
              ${img}
              <div class="p-5 flex flex-col flex-1">
                ${date}
                <div class="text-lg font-bold text-slate-900 group-hover:text-emerald-600 transition-colors mb-2 line-clamp-2">${TF(n,'title')}</div>
                <p class="text-sm text-slate-500 line-clamp-3 mb-4 flex-1">${TF(n,'summary')}</p>
                <div class="text-slate-400 text-xs font-bold uppercase tracking-wider group-hover:text-emerald-600 transition-colors">
                   ${TR('Đọc tiếp','Read more')} &rarr;
                </div>
              </div>
            </a>`; 
  }

  function careerCard(p, i){ var jobTitle = (TF(p,'title') || '').replace(/'/g, "\\'"); return `<div ${cardBase(i)}><div class="p-6 flex flex-col h-full"><div class="flex justify-between items-start mb-4"><span class="bg-emerald-50 text-emerald-600 rounded-lg p-2"><i data-lucide="briefcase" class="w-5 h-5"></i></span><span class="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-1 rounded uppercase">${TF(p,'location')}</span></div><div class="text-lg font-bold text-slate-900 mb-2 group-hover:text-emerald-600 transition-colors">${TF(p,'title')}</div><p class="text-sm text-slate-500 mb-6 line-clamp-3 flex-1">${TF(p,'summary')}</p><button type="button" onclick="window.openApplyModal('${jobTitle}')" class="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 text-white text-sm font-bold px-4 py-3 hover:bg-emerald-600 transition-all shadow-md cursor-pointer"><span>${TR('Ứng tuyển ngay','Apply Now')}</span></button></div></div>`; }
   
  function personCard(t, i){ return `<div ${cardBase(i)}><div class="p-6 flex items-center gap-5"><img src="${t.photo||''}" alt="${TF(t,'name')}" class="w-16 h-16 rounded-full border-2 border-white shadow-md object-cover" loading="lazy"><div><div class="text-base font-bold text-slate-900">${TF(t,'name')}</div><div class="text-xs text-emerald-600 font-bold uppercase tracking-wide mt-1">${TF(t,'role')}</div></div></div></div>`; }
   
  function imageTile(src, alt, idx){ return `<div class="group relative rounded-2xl overflow-hidden aspect-square shadow-sm cursor-zoom-in" data-aos="zoom-in" data-aos-delay="${idx*50}"><img class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" src="${src}" alt="${alt||'Ảnh'}" loading="lazy"></div>`; }

  // --- 5. MODAL FORM ---
  function applyForm(pos){ const cls="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 transition-all"; return `<form name="apply" method="POST" data-netlify="true" netlify-honeypot="bot-field" enctype="multipart/form-data"><input type="hidden" name="form-name" value="apply"><input type="hidden" name="position" value="${pos||''}"><div class="space-y-4"><div><label class="block text-xs font-bold text-slate-700 mb-1.5 uppercase">Họ tên</label><input class="${cls}" type="text" name="name" required></div><div class="grid grid-cols-2 gap-4"><div><label class="block text-xs font-bold text-slate-700 mb-1.5 uppercase">Email</label><input class="${cls}" type="email" name="email" required></div><div><label class="block text-xs font-bold text-slate-700 mb-1.5 uppercase">SĐT</label><input class="${cls}" type="tel" name="phone" required></div></div><div><label class="block text-xs font-bold text-slate-700 mb-1.5 uppercase">CV</label><input class="${cls}" type="file" name="cv" accept=".pdf,.doc,.docx" required></div><div><label class="block text-xs font-bold text-slate-700 mb-1.5 uppercase">Portfolio</label><input class="${cls}" type="url" name="resume"></div><div><label class="block text-xs font-bold text-slate-700 mb-1.5 uppercase">Giới thiệu</label><textarea class="${cls}" name="message" rows="3" required></textarea></div><button class="w-full rounded-xl bg-emerald-600 text-white font-bold text-sm px-6 py-3.5 hover:bg-emerald-700 transition-all shadow-lg mt-2" type="submit">Gửi hồ sơ</button></div></form>`; }
// ============================================================
// CẤU HÌNH KẾT NỐI GOOGLE SHEET
// ============================================================
// 1. Thay link bên dưới bằng link Web App bạn vừa Deploy xong
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzEbGfCFIAIA5Ch9e4fwEoHEs2HX_-aQU5ajvQtEZpwqFSMDDKAjv-NstpF0gc6ZsV-_w/exec';

// 2. Token bảo mật (Phải khớp với biến TOKEN trong file code.gs)
const API_TOKEN = "HNMEDIA_FORM_2025"; 

// Form chỉ có ô email (bản tin, tư vấn khóa học): gửi về cùng Google Sheet với form Liên hệ
window.submitEmailForm = async function(event, subject, successMessage) {
    event.preventDefault();
    const form = event.target;
    const btn = form.querySelector('button[type="submit"]');
    const email = form.querySelector('input[type="email"]').value.trim();
    btn.disabled = true;
    btn.classList.add('opacity-75', 'cursor-not-allowed');

    try {
        const response = await fetch(GOOGLE_SCRIPT_URL, {
            method: 'POST',
            body: JSON.stringify({
                token: API_TOKEN,
                type: 'contact',
                name: '(Chỉ để lại email)',
                email: email,
                phone: '(không có)',
                subject: subject,
                message: subject + ' - gửi từ ' + window.location.pathname
            }),
            headers: { "Content-Type": "text/plain;charset=utf-8" }
        });
        const result = await response.json();
        if (result.result !== 'success') throw new Error(result.message || 'Lỗi không xác định từ Server');
        form.reset();
        alert(successMessage);
    } catch (error) {
        console.error(error);
        alert('Chưa gửi được, vui lòng thử lại hoặc gọi hotline. (' + error.message + ')');
    } finally {
        btn.disabled = false;
        btn.classList.remove('opacity-75', 'cursor-not-allowed');
    }
};

// ============================================================
// HÀM MỞ MODAL & XỬ LÝ GỬI FORM
// ============================================================
window.openApplyModal = function(pos) {
    // 1. Xóa modal cũ nếu có để tránh trùng lặp
    var m = document.getElementById('apply-modal');
    if (m) m.remove();

    // 2. Tạo khung Modal
    var wrap = document.createElement('div');
    wrap.id = 'apply-modal';
    wrap.className = 'fixed inset-0 z-[9999] flex items-center justify-center p-4';
    
    // 3. Nội dung Modal (HTML)
    wrap.innerHTML = `
      <div class="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" data-close></div>
      <div class="relative z-10 max-w-md w-full bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-pop">
          
          <div class="p-5 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0 z-20">
              <div class="font-bold text-slate-800 text-lg">Ứng tuyển: <span class="text-emerald-600">${pos || 'Vị trí'}</span></div>
              <button class="h-8 w-8 inline-flex items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-red-50 hover:text-red-500 transition-colors" data-close>
                  <i data-lucide="x" class="w-4 h-4"></i>
              </button>
          </div>

          <div class="p-6 overflow-y-auto bg-white relative min-h-[300px]">
              
              <form id="form-apply" class="space-y-4 transition-all duration-300">
                  <input type="hidden" name="position" value="${pos || ''}">
                  
                  <div>
                      <label class="block text-xs font-bold text-slate-700 mb-1.5 uppercase">Họ tên <span class="text-red-500">*</span></label>
                      <input class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 transition-all" type="text" name="name" required placeholder="Nguyễn Văn A">
                  </div>

                  <div class="grid grid-cols-2 gap-4">
                      <div>
                          <label class="block text-xs font-bold text-slate-700 mb-1.5 uppercase">Email <span class="text-red-500">*</span></label>
                          <input class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 transition-all" type="email" name="email" required placeholder="email@example.com">
                      </div>
                      <div>
                          <label class="block text-xs font-bold text-slate-700 mb-1.5 uppercase">SĐT <span class="text-red-500">*</span></label>
                          <input class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 transition-all" type="tel" name="phone" required placeholder="0912345678">
                      </div>
                  </div>

                  <div>
                      <label class="block text-xs font-bold text-slate-700 mb-1.5 uppercase">CV (PDF/DOC) <span class="text-red-500">*</span></label>
                      <div class="relative">
                          <input class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-emerald-500 focus:bg-white file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100" type="file" name="cv" accept=".pdf,.doc,.docx" required id="cv-upload">
                      </div>
                      <p class="text-[10px] text-slate-400 mt-1 italic">File không quá 5MB.</p>
                  </div>

                  <div>
                      <label class="block text-xs font-bold text-slate-700 mb-1.5 uppercase">Giới thiệu bản thân</label>
                      <textarea class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 transition-all" name="message" rows="3" placeholder="Đôi nét về kinh nghiệm của bạn..."></textarea>
                  </div>

                  <button id="btn-submit" class="w-full rounded-xl bg-slate-900 text-white font-bold text-sm px-6 py-4 hover:bg-emerald-600 transition-all shadow-lg mt-2 flex items-center justify-center gap-2" type="submit">
                      <span>Gửi hồ sơ ứng tuyển</span>
                  </button>
              </form>

              <div id="success-view" class="hidden absolute inset-0 bg-white flex flex-col items-center justify-center text-center p-6" style="animation: fadeIn 0.5s">
                  <div class="success-checkmark">
                      <div class="check-icon">
                          <span class="icon-line line-tip"></span>
                          <span class="icon-line line-long"></span>
                          <div class="icon-circle"></div>
                          <div class="icon-fix"></div>
                      </div>
                  </div>
                  
                  <h3 class="text-xl font-bold text-slate-900 mt-6 mb-2">Gửi thành công!</h3>
                  <p class="text-slate-500 text-sm mb-6">Hồ sơ của bạn đã được lưu vào hệ thống. Bộ phận tuyển dụng sẽ liên hệ sớm nhất.</p>
                  <button class="px-6 py-2 bg-slate-100 text-slate-600 font-bold rounded-full hover:bg-slate-200 transition-colors text-sm" data-close>Đóng</button>
              </div>

          </div>
      </div>
    `;

    // 4. Thêm Modal vào trang
    document.body.appendChild(wrap);
    document.body.style.overflow = 'hidden'; // Khóa cuộn trang chính
    if (window.lucide) window.lucide.createIcons();

    // ============================================================
    // XỬ LÝ LOGIC GỬI DỮ LIỆU
    // ============================================================
    const form = document.getElementById('form-apply');
    const successView = document.getElementById('success-view');
    const btnSubmit = document.getElementById('btn-submit');
    const fileInput = document.getElementById('cv-upload');

    // Helper: Đọc file thành Base64
    const getBase64 = (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result);
            reader.onerror = error => reject(error);
        });
    };

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // A. Hiệu ứng Loading
        const originalBtnText = btnSubmit.innerHTML;
        btnSubmit.innerHTML = '<div class="loader"></div> Đang gửi...';
        btnSubmit.disabled = true;
        btnSubmit.classList.add('opacity-75', 'cursor-not-allowed');

        try {
            const formData = new FormData(form);
            
            // B. Chuẩn bị dữ liệu để gửi đi
            // Cấu trúc này PHẢI KHỚP với file code.gs
            const payload = {
                token: API_TOKEN, // Quan trọng: Phải có token
                name: formData.get('name'),
                email: formData.get('email'),
                phone: formData.get('phone'),
                position: formData.get('position'),
                message: formData.get('message'),
                fileData: null // Mặc định là null
            };
            
            // C. Xử lý File (nếu có)
            if (fileInput.files.length > 0) {
                const file = fileInput.files[0];
                if (file.size > 5 * 1024 * 1024) { // Giới hạn 5MB
                    throw new Error("File quá lớn (Max 5MB)");
                }
                
                const base64Raw = await getBase64(file);
                // Quan trọng: Cắt bỏ phần header "data:application/pdf;base64," để chỉ lấy nội dung mã hóa
                const content = base64Raw.split(',')[1]; 

                payload.fileData = {
                    name: file.name,
                    type: file.type,
                    content: content
                };
            }

            // D. Gửi Request lên Google Script
            const response = await fetch(GOOGLE_SCRIPT_URL, {
                method: 'POST',
                body: JSON.stringify(payload),
                headers: { "Content-Type": "text/plain;charset=utf-8" } // Dùng text/plain để tránh lỗi CORS
            });

            const result = await response.json();

            // E. Kiểm tra kết quả trả về từ Google Script
            if (result.result === "success") {
                // Thành công: Ẩn form, hiện tích xanh
                form.classList.add('opacity-0', 'pointer-events-none');
                setTimeout(() => {
                    form.style.display = 'none';
                    successView.classList.remove('hidden');
                }, 300);
            } else {
                throw new Error(result.message || "Lỗi không xác định từ Server");
            }

        } catch (error) {
            console.error(error);
            alert('Lỗi: ' + error.message);
            
            // Reset nút bấm nếu lỗi
            btnSubmit.innerHTML = originalBtnText;
            btnSubmit.disabled = false;
            btnSubmit.classList.remove('opacity-75', 'cursor-not-allowed');
        }
    });

    // Sự kiện đóng Modal
    wrap.addEventListener('click', e => {
        if (e.target.closest('[data-close]')) {
            wrap.remove();
            document.body.style.overflow = '';
        }
    });
};
  // --- 6. RENDERERS (Generic Sections) ---
  function renderSections(sections){ if(!sections||!sections.length) return ''; return sections.map(renderSection).join(''); }
   
  function renderSection(s){ 
    if (!s || !s.type) return '';
    var t = s.type||'grid'; var animAttr = getAnimAttr(s.animation); var style = getBackgroundStyle(s.background);      
    var head = TF(s,'title') || TR('Tiêu đề khối','Content Block');
    var sub = TF(s,'subtitle') ? ('<p class="text-base text-slate-500 mb-8 max-w-2xl mx-auto text-center" data-aos="fade-in">' + TF(s,'subtitle') + '</p>') : ''; 
    var bodyContent = '';
    if(t==='grid') bodyContent = sub + `<div class="${gridResponsive()}">${(s.items||[]).map((it, i) => serviceCard(it, i)).join('')}</div>`; 
    else if(t==='gallery') bodyContent = `<div class="${galleryGrid()}">${(s.images||[]).map((it, i) => imageTile(it.image, it.alt_text, i)).join('')}</div>`; 
    else if(t==='text') { var parsed = window.marked ? marked.parse(lang()==='en'&&s.body_en?s.body_en:(s.body||'')) : (s.body||''); bodyContent = `<div class="${cardGlass()} p-8 md:p-10 shadow-lg" data-aos="fade-right"><div class="prose prose-slate prose-lg max-w-none text-slate-600">${parsed}</div></div>`; } 
    else if(t==='cta') bodyContent = sub + `<div class="text-center" data-aos="zoom-in"><a class="inline-flex items-center gap-2 rounded-full bg-slate-900 text-white text-sm font-bold px-8 py-4 hover:bg-emerald-600 shadow-xl hover:-translate-y-1 transition-all" href="${s.ctaLink||'#'}"><span>${TF(s,'ctaText')||TR('Xem thêm','Learn more')}</span><i data-lucide="arrow-right" class="w-4 h-4"></i></a></div>`; 
    return section(head, bodyContent, style, animAttr); 
  }

  // --- 7. HOME SPECIALIZED RENDERERS ---

  function partnerLogo(p, sizeClass, imgClass){ 
    var src = (typeof p==='string')?p:(p&&(p.image||p.logo||p.url))||''; 
    var h = sizeClass || 'h-20';
    return `<div class="flex-shrink-0 mx-8 ${h} flex items-center justify-center hover:scale-110 transition-transform duration-300"><img src="${src}" alt="${(p&&p.name)||''}" class="h-full w-auto object-contain ${imgClass||''}" loading="lazy"></div>`; 
  }

  function renderMarqueeSection(list, title, direction, sizeClass, imgClass) {
    if(!list || !list.length) return '';
    var fullList = [...list, ...list, ...list, ...list]; 
    var animClass = direction === 'right' ? 'animate-scroll-right' : 'animate-scroll-left';
    var track = `<div class="flex marquee-track ${animClass}">${fullList.map(p => partnerLogo(p, sizeClass, imgClass)).join('')}</div>`;
    var duration = Math.max(30, list.length * 5); 

    return `
    <section class="py-10 reveal border-t border-slate-100 bg-slate-50/50" data-aos="fade-in">
        <div class="w-full overflow-hidden">
            ${title ? `<p class="text-center text-xs font-bold text-slate-400 mb-8 tracking-[0.2em] uppercase">${title}</p>` : ''}
            <div class="marquee-wrapper relative group" style="--duration:${duration}s">
                <div class="absolute left-0 top-0 bottom-0 w-20 bg-gradient-to-r from-slate-50 to-transparent z-10"></div>
                <div class="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-slate-50 to-transparent z-10"></div>
                ${track}
            </div>
        </div>
    </section>`;
  }

  function renderPartners(home){ 
    var allPartners = (home && home.partners) || [];
    var strategicList = (home && home.strategic_partners) || allPartners.filter(function(p){ 
        return p.type === 'strategic' || p.is_strategic === true; 
    });
    var trustedList = (home && home.strategic_partners) ? allPartners : allPartners.filter(function(p){ 
        return p.type !== 'strategic' && p.is_strategic !== true; 
    });

    var styles = `
    <style>
       .marquee-wrapper { overflow: hidden; white-space: nowrap; position: relative; }
       .marquee-track { display: flex; width: max-content; }
       .marquee-wrapper:hover .marquee-track { animation-play-state: paused; }
       .animate-scroll-left { animation: scroll-left var(--duration, 30s) linear infinite; }
       @keyframes scroll-left { 0% { transform: translateX(0); } 100% { transform: translateX(-25%); } }
       .animate-scroll-right { animation: scroll-right var(--duration, 30s) linear infinite; }
       @keyframes scroll-right { 0% { transform: translateX(-25%); } 100% { transform: translateX(0); } }
    </style>`;

    var strategicHtml = '';
    if (strategicList.length > 0) {
        strategicHtml = renderMarqueeSection(strategicList, TR('Đối tác & nền tảng','Partners & Platforms'), 'right', 'h-12 md:h-20');
    }
    var trustedHtml = '';
    if (trustedList.length > 0) {
        // Logo vuông khá hẹp: lặp thêm cho đủ kín chiều ngang màn hình lớn
        var filled = trustedList;
        while (filled.length < 8) filled = filled.concat(trustedList);
        trustedHtml = renderMarqueeSection(filled, TR('Khách Hàng Hợp Tác Truyền Thông','Media Collaboration Clients'), 'left', 'h-24 md:h-28', 'rounded-2xl border border-slate-200 bg-white');
    }

    return styles + strategicHtml + trustedHtml;
  }

  // Render Section Thống kê
  function renderStats(){
    const stats = [
        { num: '500+', label: TR('Dự án hoàn thành','Projects Completed'), icon: 'check-circle' },
        { num: '98%', label: TR('Khách hàng hài lòng','Happy Clients'), icon: 'heart' },
        { num: '50+', label: TR('Đối tác chiến lược','Strategic Partners'), icon: 'users' },
        { num: '10+', label: TR('Năm kinh nghiệm','Years Experience'), icon: 'award' }
    ];
    
    const items = stats.map((s, i) => `
        <div class="text-center p-6" data-aos="fade-up" data-aos-delay="${i * 100}">
            <div class="inline-flex items-center justify-center w-12 h-12 mb-4 rounded-full bg-emerald-500/10 text-emerald-400">
                <i data-lucide="${s.icon}" class="w-6 h-6"></i>
            </div>
            <div class="text-4xl font-bold text-white mb-2 tracking-tight">${s.num}</div>
            <div class="text-sm font-bold text-slate-400 uppercase tracking-wider">${s.label}</div>
        </div>
    `).join('');

    return `
    <section class="py-16 bg-slate-900 relative overflow-hidden">
        <div class="absolute top-0 left-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
        <div class="absolute bottom-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl translate-x-1/2 translate-y-1/2 pointer-events-none"></div>
        <div class="max-w-6xl mx-auto px-4 relative z-10">
            <div class="grid grid-cols-2 md:grid-cols-4 gap-8 divide-x divide-slate-800/50">
                ${items}
            </div>
        </div>
    </section>`;
  }

  // Render Section Tại sao chọn chúng tôi
  function renderWhyChooseUs(){
      const features = [
          { title: TR('Sáng tạo đột phá','Creative Innovation'), desc: TR('Luôn cập nhật xu hướng mới nhất để tạo ra những sản phẩm độc bản.','Always updating the latest trends to create unique products.'), icon: 'zap' },
          { title: TR('Quy trình chuyên nghiệp','Professional Process'), desc: TR('Hệ thống làm việc bài bản từ khâu ý tưởng đến hậu kỳ.','Systematic workflow from ideation to post-production.'), icon: 'layers' },
          { title: TR('Chi phí tối ưu','Optimal Cost'), desc: TR('Giải pháp hiệu quả nhất với ngân sách của doanh nghiệp.','The most effective solution for the business budget.'), icon: 'trending-up' }
      ];

      const items = features.map((f, i) => `
        <div class="group p-8 bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300" data-aos="fade-up" data-aos-delay="${i * 100}">
            <div class="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-900 mb-6 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <i data-lucide="${f.icon}" class="w-7 h-7"></i>
            </div>
            <h3 class="text-xl font-bold text-slate-900 mb-3">${f.title}</h3>
            <p class="text-slate-500 leading-relaxed">${f.desc}</p>
        </div>
      `).join('');

      return `
      <section class="py-20 bg-slate-50/50">
        <div class="max-w-6xl mx-auto px-4">
             <div class="text-center mb-12" data-aos="fade-down">
                <span class="text-emerald-600 font-bold text-xs uppercase tracking-widest bg-emerald-50 px-3 py-1 rounded-full mb-4 inline-block">Giá trị cốt lõi</span>
                <h2 class="text-3xl md:text-4xl font-bold text-slate-900">Tại sao chọn chúng tôi?</h2>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
                ${items}
            </div>
        </div>
      </section>
      `;
  }

  // --- [FIX] CĂN GIỮA DỊCH VỤ ---
  function renderHomeServices(svc) {
      if (!svc || !svc.items || svc.items.length === 0) return '';
      
      const items = svc.items.slice(0, 4).map((item, i) => `
        <div class="group relative bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-2xl hover:shadow-emerald-900/10 hover:-translate-y-2 transition-all duration-300" data-aos="fade-up" data-aos-delay="${i * 100}">
            <div class="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-emerald-50 to-transparent rounded-bl-full -z-0 opacity-50 group-hover:scale-150 transition-transform duration-500"></div>
            <div class="relative z-10">
                <div class="w-14 h-14 mb-6 rounded-2xl bg-white border border-slate-100 shadow-sm flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors duration-300">
                     ${item.image ? `<img src="${item.image}" class="w-8 h-8 object-contain">` : `<i data-lucide="layers" class="w-7 h-7"></i>`}
                </div>
                <h3 class="text-xl font-bold text-slate-900 mb-3 group-hover:text-emerald-600 transition-colors">${TF(item, 'title')}</h3>
                <p class="text-slate-500 text-sm leading-relaxed line-clamp-3 mb-6">${TF(item, 'description')}</p>
                <a href="contact.html" class="inline-flex items-center text-xs font-bold uppercase tracking-widest text-slate-400 group-hover:text-emerald-600 transition-colors">
                    ${TR('Tìm hiểu thêm','Learn More')} <i data-lucide="arrow-right" class="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform"></i>
                </a>
            </div>
        </div>
      `).join('');

      // Đã sửa class "text-center" cho phần header
      return `
      <section class="py-20 relative" data-section="services">
         <div class="max-w-6xl mx-auto px-4">
            <div class="text-center mb-12" data-aos="fade-up">
                <span class="text-emerald-600 font-bold text-xs uppercase tracking-widest bg-emerald-50 px-3 py-1 rounded-full mb-4 inline-block">${TR('Dịch vụ','Services')}</span>
                <h2 class="text-3xl md:text-4xl font-bold text-slate-900 leading-tight">${TF(svc, 'title') || TR('Giải pháp toàn diện','Comprehensive Solutions')}</h2>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                ${items}
            </div>
             <div class="mt-8 text-center">
                <a href="?page=services" data-page-link="services" class="inline-flex items-center justify-center gap-2 text-sm font-bold text-slate-900 hover:text-emerald-600 transition-colors border-b border-transparent hover:border-emerald-600 pb-0.5">${TR('Xem tất cả dịch vụ','View All Services')} <i data-lucide="arrow-right" class="w-4 h-4"></i></a>
            </div>
         </div>
      </section>`;
  }

  // --- [FIX] CĂN GIỮA PORTFOLIO ---
  function renderHomePortfolio(prt) {
      if (!prt || !prt.items || prt.items.length === 0) return '';
      
      const items = prt.items.slice(0, 6).map((item, i) => `
        <${portfolioHref(item) ? `a href="${portfolioHref(item)}" data-page-link="portfolio-detail"` : 'div'} class="block snap-center shrink-0 w-[85vw] sm:w-[400px] relative group rounded-3xl overflow-hidden aspect-[4/5] cursor-pointer shadow-lg" data-aos="fade-up" data-aos-delay="${i * 100}">
            <img src="${item.image}" class="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" loading="lazy">
            <div class="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-80 group-hover:opacity-90 transition-opacity"></div>
            <div class="absolute bottom-0 left-0 right-0 p-8 transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
                <div class="text-emerald-400 text-xs font-bold uppercase tracking-widest mb-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-100">Case Study</div>
                <h3 class="text-2xl font-bold text-white mb-2 leading-tight">${TF(item, 'title')}</h3>
                <p class="text-slate-300 text-sm line-clamp-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-200">${TF(item, 'result')}</p>
            </div>
        </${portfolioHref(item) ? 'a' : 'div'}>
      `).join('');

      return `
      <section class="py-20 bg-slate-900 text-white overflow-hidden" data-section="portfolio">
         <div class="max-w-6xl mx-auto px-4 mb-10 text-center">
             <span class="text-emerald-400 font-bold text-xs uppercase tracking-widest border border-emerald-500/30 px-3 py-1 rounded-full mb-4 inline-block">${TR('Thành tựu','Portfolio')}</span>
             <h2 class="text-3xl md:text-4xl font-bold mb-6">${TF(prt, 'title') || TR('Dự án tiêu biểu','Featured Projects')}</h2>
             
             <div class="flex justify-center gap-3">
                <button class="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center hover:bg-white hover:text-slate-900 transition-colors" onclick="document.getElementById('port-scroll').scrollBy({left: -300, behavior: 'smooth'})"><i data-lucide="arrow-left" class="w-4 h-4"></i></button>
                <button class="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center hover:bg-white hover:text-slate-900 transition-colors" onclick="document.getElementById('port-scroll').scrollBy({left: 300, behavior: 'smooth'})"><i data-lucide="arrow-right" class="w-4 h-4"></i></button>
            </div>
         </div>
         
         <div id="port-scroll" class="flex gap-6 overflow-x-auto snap-x snap-mandatory px-4 md:px-[max(1rem,calc((100vw-72rem)/2))] pb-10 hide-scrollbar" style="scrollbar-width: none; -ms-overflow-style: none;">
            ${items}
            <div class="snap-center shrink-0 w-[200px] flex items-center justify-center">
                 <a href="?page=portfolio" data-page-link="portfolio" class="w-20 h-20 rounded-full border border-white/20 flex items-center justify-center hover:scale-110 hover:bg-emerald-600 hover:border-emerald-600 transition-all text-white">
                    <span class="text-xs font-bold uppercase text-center">${TR('Xem<br>tất cả','View<br>All')}</span>
                 </a>
            </div>
         </div>
      </section>`;
  }

  function renderHomeCourses(crs) {
      if (!crs || !crs.items || crs.items.length === 0) return '';
      
      const items = crs.items.slice(0, 3).map((item, i) => `
        <a href="?page=course-detail&id=${item.slug}" data-page-link="course-detail" class="group flex flex-col bg-white rounded-3xl overflow-hidden border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300" data-aos="fade-up" data-aos-delay="${i * 100}">
            <div class="relative h-56 overflow-hidden">
                <img src="${item.image}" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110">
                <div class="absolute top-4 left-4 bg-white/90 backdrop-blur text-slate-900 text-[10px] font-bold px-3 py-1.5 rounded-full uppercase tracking-wider shadow-sm">
                    ${item.format || 'Online'}
                </div>
            </div>
            <div class="p-6 flex flex-col flex-1">
                <div class="flex items-center gap-2 text-slate-500 text-xs font-bold mb-3 uppercase tracking-wide">
                    <i data-lucide="clock" class="w-3 h-3 text-emerald-500"></i> ${item.duration}
                </div>
                <h3 class="text-lg font-bold text-slate-900 mb-3 group-hover:text-emerald-600 transition-colors line-clamp-2">${TF(item, 'title')}</h3>
                <p class="text-slate-500 text-sm line-clamp-2 mb-6 flex-1">${TF(item, 'summary')}</p>
                <div class="pt-4 border-t border-slate-100 flex items-center justify-between">
                    <span class="text-sm font-bold text-slate-900">${TR('Đăng ký ngay','Register Now')}</span>
                    <span class="w-8 h-8 rounded-full bg-slate-50 text-slate-900 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors"><i data-lucide="arrow-up-right" class="w-4 h-4"></i></span>
                </div>
            </div>
        </a>
      `).join('');

      return `
      <section class="py-20 bg-slate-50" data-section="courses">
         <div class="max-w-6xl mx-auto px-4">
            <div class="text-center mb-12" data-aos="fade-down">
                <span class="text-emerald-600 font-bold text-xs uppercase tracking-widest bg-white border border-slate-100 px-3 py-1 rounded-full mb-4 inline-block">${TR('Đào tạo','Academy')}</span>
                <h2 class="text-3xl md:text-4xl font-bold text-slate-900">${TF(crs, 'title') || TR('Khóa học chuyên sâu','Professional Courses')}</h2>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
                ${items}
            </div>
         </div>
      </section>`;
  }

  // --- 8. PAGE RENDERERS ---
function renderHome(el, home, svc, crs, port){
    // 1. Hero
    var hero;
    var heroImg = (home.hero && home.hero.image) || 'images/hero/placeholder.jpg';
    if(home.hero && home.hero.fullscreen){
      var media = home.hero.video 
        ? `<video src="${home.hero.video}" class="absolute inset-0 w-full h-full object-cover z-0" autoplay muted loop playsinline></video>` 
        : `<img src="${heroImg}" class="absolute inset-0 w-full h-full object-cover object-center z-0 animate-scale-slow" alt="Hero" loading="eager">`;
      hero = `<section class="relative w-full h-screen min-h-[600px] flex items-center justify-center overflow-hidden bg-slate-900">
                ${media}
                <div class="absolute inset-0 bg-black/40 z-10 pointer-events-none"></div>
                <div class="relative z-20 text-center text-white px-4 max-w-5xl" data-aos="zoom-out">
                  <div class="inline-block py-1.5 px-4 mb-6 rounded-full bg-white/10 backdrop-blur border border-white/20 text-emerald-300 text-xs font-bold uppercase tracking-widest">${home.hero.slogan||'Welcome'}</div>
                  <h1 class="text-4xl md:text-6xl lg:text-7xl font-bold font-sans mb-6 leading-tight drop-shadow-2xl capitalize">${home.hero.title||''}</h1>
                  <p class="mb-10 max-w-2xl mx-auto text-lg md:text-xl text-white/95 font-light leading-relaxed drop-shadow-md">${home.hero.subtitle||''}</p>
                  ${home.hero.ctaText ? `<a class="inline-flex items-center gap-2 rounded-full bg-emerald-600 text-white font-bold px-10 py-4 hover:bg-emerald-500 transition-all hover:scale-105 shadow-2xl shadow-emerald-900/50 text-base" href="contact.html"><span>${home.hero.ctaText}</span><i data-lucide="arrow-right" class="w-5 h-5"></i></a>`:''}
                </div>
                <div class="absolute bottom-10 left-1/2 -translate-x-1/2 animate-bounce text-white/50 z-20 pointer-events-none"><i data-lucide="chevron-down" class="w-8 h-8"></i></div>
              </section>`;
    } else {
      hero = `<section class="py-12 md:py-20 reveal" data-aos="fade-down"><div class="max-w-6xl mx-auto px-4"><div class="relative rounded-3xl border border-slate-200 bg-white p-8 md:p-16 shadow-2xl overflow-hidden"><div class="grid grid-cols-1 md:grid-cols-2 gap-12 items-center relative z-10"><div class="text-center md:text-left"><div class="inline-block text-emerald-600 font-bold text-xs uppercase tracking-widest mb-4 border border-emerald-100 bg-emerald-50 px-3 py-1 rounded-full">${home.hero?.slogan||'Agency'}</div><h1 class="text-3xl md:text-5xl font-extrabold text-slate-900 mb-6 leading-tight">${home.hero?.title||''}</h1><p class="text-base text-slate-500 mb-8 leading-relaxed">${home.hero?.subtitle||''}</p>${home.hero?.ctaText?`<a class="inline-flex items-center gap-2 rounded-full bg-slate-900 text-white text-sm font-bold px-8 py-3.5 shadow-lg shadow-slate-200 hover:bg-emerald-600 hover:shadow-emerald-200 transition-all hover:-translate-y-1" href="contact.html"><span>${home.hero.ctaText}</span><i data-lucide="arrow-right" class="w-4 h-4"></i></a>`:''}</div><div data-aos="fade-left" class="relative group"><img class="relative rounded-2xl border border-slate-100 shadow-xl w-full object-cover aspect-[4/3]" src="${heroImg}" alt="Hero"></div></div></div></div></section>`;
    }

    // 2. Intro Text (Chỉ hiển thị Text vì Home JSON chỉ có text)
    // Dữ liệu video intro đã được xử lý ở Global Splash Screen
    var intro = '';
    if(home.intro) {
        intro = section(TR('Giới thiệu','Intro'), `<p class="text-lg text-slate-600 text-center max-w-3xl mx-auto font-light leading-relaxed">${TF(home,'intro')}</p>`, '', '');
    }
    
    var stats = renderStats();
    var features = renderWhyChooseUs();

    // 3. Chips Nav
    var chips = `<div class="sticky top-16 z-30 pointer-events-none w-full"><div class="max-w-6xl mx-auto px-4 flex justify-center"><div class="pointer-events-auto inline-flex items-center justify-center gap-3 mb-10 overflow-x-auto py-3 bg-white/80 backdrop-blur-md border border-slate-100 rounded-full shadow-lg px-6" data-aos="fade-in"><button onclick="document.querySelector('[data-section=\\'services\\']').scrollIntoView({behavior:'smooth'})" class="shrink-0 text-slate-600 hover:text-emerald-600 text-xs font-bold transition-colors uppercase tracking-wider">${TR('Dịch vụ','Services')}</button><span class="text-slate-300">|</span><button onclick="document.querySelector('[data-section=\\'portfolio\\']').scrollIntoView({behavior:'smooth'})" class="shrink-0 text-slate-600 hover:text-emerald-600 text-xs font-bold transition-colors uppercase tracking-wider">${TR('Dự án','Projects')}</button><span class="text-slate-300">|</span><button onclick="document.querySelector('[data-section=\\'courses\\']').scrollIntoView({behavior:'smooth'})" class="shrink-0 text-slate-600 hover:text-emerald-600 text-xs font-bold transition-colors uppercase tracking-wider">${TR('Đào tạo','Academy')}</button></div></div></div>`;
    
    var newServices = renderHomeServices(svc);
    var newPortfolio = renderHomePortfolio(port);
    var newCourses = renderHomeCourses(crs);

    // Gộp tất cả lại
    el.innerHTML = hero + renderPartners(home) + intro + stats + features + chips + 
                   `<div class="pt-10">` + newServices + newPortfolio + newCourses + `</div>` + 
                   renderSections(home.sections||[]);
}
  // --- [NEW] HÀM XỬ LÝ MÀN HÌNH CHỜ (INTRO) TỪ CONFIG ---
function setupSplashScreen(cfg) {
    const loader = document.getElementById('loading-screen');
    if (!loader || !cfg || !cfg.intro || !cfg.intro.enable) return;

    const { type, image_source, video_source } = cfg.intro;
    let content = '';

    // Logic hiển thị theo type trong config.yml
    if (type === 'video' && video_source) {
        // Render Video
        content = `
            <video class="absolute inset-0 w-full h-full object-cover z-50" autoplay muted playsinline>
                <source src="${video_source}" type="video/mp4">
            </video>
        `;
    } else if (image_source) {
        // Render Ảnh (GIF/JPG/PNG)
        // class object-cover: full màn hình | object-contain: giữ nguyên tỉ lệ ở giữa
        content = `
            <div class="absolute inset-0 z-50 flex items-center justify-center bg-white">
                <img src="${image_source}" class="w-full h-full object-cover animate-fade-in" alt="Intro">
            </div>
        `;
    }

    // Nếu có nội dung media thì thay thế loader mặc định
    if (content) {
        loader.innerHTML = content;
        // Đảm bảo video tự chạy nếu trình duyệt chặn
        const vid = loader.querySelector('video');
        if(vid) {
            vid.play().catch(() => { /* Bỏ qua lỗi nếu user chưa tương tác */ });
        }
    }
}

  function renderGeneric(el, data, type){
    var wrapperStart = `<div class="max-w-6xl mx-auto px-4 py-8">`;
    var wrapperEnd = `</div>`;
    var head = h1(TF(data,'title'));
    var cover = data.cover ? `<div data-aos="zoom-in" class="rounded-3xl overflow-hidden shadow-xl h-[400px] mb-12"><img class="w-full h-full object-cover" src="${data.cover}" alt="Cover"></div>` : '';
     
    var content = '';
    if(type==='about'){
       content = `<div class="grid md:grid-cols-2 gap-8 mb-12" data-aos="fade-up"><div class="bg-emerald-50 p-8 rounded-3xl border border-emerald-100"><b class="text-xl text-slate-900 block mb-3">${TR('Tầm nhìn','Vision')}</b><p class="text-slate-600 leading-relaxed">${TF(data,'vision')}</p></div><div class="bg-blue-50 p-8 rounded-3xl border border-blue-100"><b class="text-xl text-slate-900 block mb-3">${TR('Sứ mệnh','Mission')}</b><p class="text-slate-600 leading-relaxed">${TF(data,'mission')}</p></div></div><div class="mb-12"><h2 class="text-xl font-bold text-center mb-8 uppercase tracking-widest">Đội ngũ</h2><div class="${gridThree()}">${(data.team||[]).map((t,i)=>personCard(t,i)).join('')}</div></div>`;
    }

    var list = '';
    if(type==='news') list = `<div class="${gridThree()}">${(data.items||[]).map((it,i)=>newsCard(it,i)).join('')}</div>`;
    else if(type==='careers') list = `<div class="${gridThree()}">${(data.positions||[]).map((it,i)=>careerCard(it,i)).join('')}</div>`;
    else if(type==='services') list = `<div class="${gridThree()}">${(data.items||[]).map((it,i)=>serviceCard(it,i)).join('')}</div>`;
    else if(type==='courses') list = `<div class="${gridThree()}">${(data.items||[]).map((it,i)=>courseCard(it,i)).join('')}</div>`;
    else if(type==='portfolio') list = `<div class="${gridThree()}">${(data.items||[]).map((it,i)=>caseCard(it,i)).join('')}</div>`;

    el.innerHTML = wrapperStart + head + cover + content + list + wrapperEnd + renderSections(data.sections||[]);
  }

  function renderNewsDetail(el, news){
    var id = q('id'); var item = (news.items||[]).find(x=>x.slug===id);
    if(!item){ el.innerHTML = `<div class="max-w-6xl mx-auto px-4 py-20 text-center font-bold text-slate-400">Không tìm thấy tin tức</div>`; return; }
    setNewsSEO(item);
     
    var head = h1(TF(item,'title')||'');
    var cover = item.image ? (`<figure class="mb-8"><div data-aos="zoom-in" class="relative rounded-2xl overflow-hidden shadow-lg"><img class="w-full h-auto object-cover" src="${item.image}" alt="${item.title||'Tin tức'}" loading="eager"></div>${item.image_caption ? `<figcaption class="mt-3 text-center text-sm text-slate-500">${TF(item,'image_caption')}</figcaption>` : ''}</figure>`) : '';
    var meta = item.date ? (`<div class="flex items-center gap-4 text-sm text-slate-500 mb-6 border-b border-slate-100 pb-4"><span class="flex items-center gap-1"><i data-lucide="calendar" class="w-4 h-4 text-emerald-500"></i> ${item.date}</span>${item.author ? ('<span class="flex items-center gap-1"><i data-lucide="user" class="w-4 h-4 text-emerald-500"></i> ' + item.author + '</span>') : ''}</div>`) : '';
    var body = `<article class="bg-white p-8 md:p-10 rounded-2xl border border-slate-100 shadow-sm" data-aos="fade-up"><div class="prose prose-slate prose-lg max-w-none text-slate-700 leading-loose [&_p]:mb-4 [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-slate-900 [&_h3]:mt-8 [&_h3]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4 [&_ul]:space-y-2">${window.marked ? marked.parse(lang()==='en' && item.body_en ? item.body_en : (item.body||'')) : (item.body||'')}</div></article>`;
     
    el.innerHTML = `<div class="max-w-4xl mx-auto px-4 py-12">${head}${meta}${cover}${body}</div>` + renderSections(item.sections||[]);
  }
// --- [NEW] HÀM RENDER RIÊNG CHO TRANG ABOUT ---
function renderAbout(el, data) {
  // 1. HERO SECTION (Layout chia đôi: Chữ trái - Ảnh phải)
  var coverImg = data.cover || 'images/hero/about-placeholder.jpg';
  var hero = `
    <section class="py-16 md:py-24 bg-slate-50 overflow-hidden relative">
      <div class="max-w-6xl mx-auto px-4 relative z-10">
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
              <div data-aos="fade-right">
                  <div class="inline-block py-1.5 px-4 mb-6 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold uppercase tracking-widest border border-emerald-200">
                      ${TR('Về chúng tôi', 'About Us')}
                  </div>
                  <h1 class="text-4xl md:text-6xl font-bold text-slate-900 mb-6 leading-tight">
                      ${TF(data, 'title')}
                  </h1>
                  <div class="prose prose-lg text-slate-600 mb-8 leading-relaxed">
                      ${TF(data, 'description') || TR('Chúng tôi kiến tạo những giá trị số bền vững, đồng hành cùng sự phát triển của doanh nghiệp bạn.','We create sustainable digital values, accompanying your business development.')}
                  </div>
                  <div class="flex gap-4">
                      <a href="#vision" class="px-8 py-3.5 bg-slate-900 text-white rounded-full font-bold hover:bg-emerald-600 transition-colors shadow-lg shadow-slate-900/20">
                          ${TR('Khám phá','Explore')}
                      </a>
                  </div>
              </div>
              <div class="relative group" data-aos="fade-left">
                  <div class="absolute inset-0 bg-emerald-200 rounded-[2.5rem] rotate-3 group-hover:rotate-6 transition-transform duration-500"></div>
                  <div class="relative rounded-[2.5rem] overflow-hidden shadow-2xl border-4 border-white aspect-[4/3]">
                       <img src="${coverImg}" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt="About Cover">
                  </div>
              </div>
          </div>
      </div>
    </section>
  `;

  // 2. VISION & MISSION (Giao diện thẻ bài - Card)
  var visionMission = `
    <section id="vision" class="py-20 relative">
      <div class="max-w-5xl mx-auto px-4">
           <div class="grid md:grid-cols-2 gap-8">
              <div class="group bg-white p-10 rounded-3xl border border-slate-100 shadow-lg hover:shadow-2xl hover:-translate-y-2 transition-all duration-300" data-aos="fade-up" data-aos-delay="0">
                  <div class="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                      <i data-lucide="eye" class="w-8 h-8"></i>
                  </div>
                  <h3 class="text-2xl font-bold text-slate-900 mb-4">${TR('Tầm nhìn','Vision')}</h3>
                  <p class="text-slate-600 leading-relaxed text-lg">${TF(data, 'vision')}</p>
              </div>
              <div class="group bg-white p-10 rounded-3xl border border-slate-100 shadow-lg hover:shadow-2xl hover:-translate-y-2 transition-all duration-300" data-aos="fade-up" data-aos-delay="100">
                   <div class="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                      <i data-lucide="target" class="w-8 h-8"></i>
                  </div>
                  <h3 class="text-2xl font-bold text-slate-900 mb-4">${TR('Sứ mệnh','Mission')}</h3>
                   <p class="text-slate-600 leading-relaxed text-lg">${TF(data, 'mission')}</p>
              </div>
           </div>
      </div>
    </section>
  `;

  // 3. LỊCH SỬ HÌNH THÀNH (Timeline dọc)
  // 3. LỊCH SỬ HÌNH THÀNH (NÂNG CẤP CHI TIẾT)
  var timelineHtml = '';
  if(data.history && data.history.length > 0) {
      var events = data.history.map((h, i) => `
          <div class="relative pl-8 sm:pl-32 py-2 group" data-aos="fade-up" data-aos-delay="${i * 100}">
              
              <div class="flex flex-col sm:flex-row items-start sm:items-center sm:absolute left-0 top-2 sm:top-8 w-full sm:w-28 sm:justify-end sm:pr-8 mb-2 sm:mb-0 z-10">
                  <span class="text-3xl sm:text-4xl font-black text-slate-200 group-hover:text-emerald-500 transition-colors duration-300">
                      ${h.year}
                  </span>
              </div>

              <div class="absolute left-0 sm:left-32 top-0 bottom-0 w-px bg-slate-200 group-last:bottom-auto group-last:h-8"></div>
              <div class="absolute left-[-5px] sm:left-[123px] top-4 sm:top-10 w-3 h-3 rounded-full bg-emerald-500 border-4 border-emerald-100 ring-2 ring-white shadow-sm group-hover:scale-150 group-hover:ring-emerald-200 transition-all duration-300 z-20"></div>

              <div class="relative bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 ml-4 sm:ml-8">
                  <div class="absolute top-4 sm:top-10 -left-2 w-4 h-4 bg-white border-l border-b border-slate-100 transform rotate-45 z-0"></div>
                  
                  <div class="relative z-10">
                      <div class="flex items-center gap-3 mb-3">
                           <span class="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider border border-emerald-100">
                              Dấu ấn
                           </span>
                           <span class="h-px flex-1 bg-slate-100"></span>
                      </div>
                      <h4 class="text-lg md:text-xl font-bold text-slate-800 leading-snug">
                          ${TF(h, 'event')}
                      </h4>
                      ${h.description ? `<p class="mt-3 text-slate-500 text-sm leading-relaxed border-t border-slate-50 pt-3">${TF(h, 'description')}</p>` : ''}
                  </div>
              </div>
          </div>
      `).join('');

      timelineHtml = `
          <section class="py-24 bg-slate-50 relative overflow-hidden">
              <div class="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent"></div>
              
              <div class="max-w-4xl mx-auto px-4 relative z-10">
                  <div class="text-center mb-16" data-aos="fade-down">
                       <span class="text-emerald-600 font-bold text-xs uppercase tracking-widest bg-white border border-emerald-100 px-4 py-1.5 rounded-full mb-6 inline-block shadow-sm">
                          ${TR('Hành trình phát triển','Our Journey')}
                       </span>
                      <h2 class="text-3xl md:text-4xl font-bold text-slate-900 mb-4">
                          ${TR('Lịch sử hình thành','Company History')}
                      </h2>
                      <p class="text-slate-500 max-w-lg mx-auto">
                          ${TR('Những cột mốc đáng nhớ trên con đường kiến tạo giá trị và khẳng định vị thế.','Memorable milestones on the path of creating value and affirming position.')}
                      </p>
                  </div>

                  <div class="relative pl-4 sm:pl-0">
                      ${events}
                  </div>
                  
                  <div class="relative pl-8 sm:pl-32 pt-8" data-aos="fade-up">
                       <div class="ml-4 sm:ml-8 flex items-center gap-4 text-slate-400 text-sm font-medium italic">
                          <span class="w-8 h-px bg-slate-300"></span>
                          ${TR('Và tiếp tục vươn xa...','And continuing to grow...')}
                       </div>
                  </div>
              </div>
          </section>
      `;
  }
  // 4. ĐỘI NGŨ (Team Grid)
  var teamHtml = '';
  if(data.team && data.team.length > 0) {
      teamHtml = `
      <section class="py-20">
           <div class="max-w-6xl mx-auto px-4">
              <div class="text-center mb-12">
                   <span class="text-emerald-600 font-bold text-xs uppercase tracking-widest bg-emerald-50 px-3 py-1 rounded-full mb-4 inline-block">${TR('Con người','People')}</span>
                  <h2 class="text-2xl md:text-3xl font-bold text-slate-900">${TR('Ban Lãnh Đạo Công Ty','Company Leadership')}</h2>
              </div>
              <div class="${gridThree()}">
                  ${data.team.map((t, i) => personCard(t, i)).join('')}
              </div>
          </div>
      </section>`;
  }

  // GỘP LẠI
  el.innerHTML = hero + visionMission + timelineHtml + teamHtml + renderSections(data.sections || []);
}
  // ============================================================
  // [NEW] SERVICES PAGE RENDERER (UPGRADED)
  // ============================================================
  function renderServices(el, data) {
    // 1. HERO SECTION (Split Layout)
    var coverImg = data.cover || 'images/hero/services-placeholder.jpg';
    var hero = `
      <section class="py-16 md:py-24 bg-white overflow-hidden relative">
        <div class="max-w-6xl mx-auto px-4 relative z-10">
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
                <div data-aos="fade-right">
                    <div class="inline-block py-1.5 px-4 mb-6 rounded-full bg-blue-50 text-blue-700 text-xs font-bold uppercase tracking-widest border border-blue-100">
                        ${TR('Giải pháp toàn diện', 'Our Solutions')}
                    </div>
                    <h1 class="text-4xl md:text-6xl font-bold text-slate-900 mb-6 leading-tight">
                        ${TF(data, 'title')}
                    </h1>
                    <div class="prose prose-lg text-slate-600 mb-8 leading-relaxed">
                        ${TF(data, 'description') || TR('Cung cấp các giải pháp kỹ thuật số tiên tiến giúp doanh nghiệp bứt phá doanh thu và khẳng định thương hiệu.','Providing advanced digital solutions to help businesses break through revenue and affirm their brand.')}
                    </div>
                    <div class="flex gap-4">
                        <button onclick="document.getElementById('service-list').scrollIntoView({behavior:'smooth'})" class="px-8 py-3.5 bg-slate-900 text-white rounded-full font-bold hover:bg-emerald-600 transition-colors shadow-lg shadow-slate-900/20">
                            ${TR('Xem dịch vụ','View Services')}
                        </button>
                    </div>
                </div>
                <div class="relative group" data-aos="fade-left">
                    <div class="absolute inset-0 bg-blue-100 rounded-[2.5rem] -rotate-3 group-hover:-rotate-6 transition-transform duration-500"></div>
                    <div class="relative rounded-[2.5rem] overflow-hidden shadow-2xl border-4 border-white aspect-[4/3]">
                         <img src="${coverImg}" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt="Service Cover">
                    </div>
                </div>
            </div>
        </div>
      </section>
    `;

    // 2. PROCESS SECTION (Quy trình làm việc - Tương tự Timeline nhưng nằm ngang)
    var steps = [
        { num: '01', title: TR('Tư vấn & Khảo sát','Consult & Survey'), desc: TR('Lắng nghe nhu cầu, phân tích hiện trạng để đưa ra định hướng phù hợp nhất.','Listening to needs, analyzing status to provide the most suitable direction.'), icon: 'message-circle' },
        { num: '02', title: TR('Đề xuất Giải pháp','Propose Solution'), desc: TR('Lên kế hoạch chi tiết, thiết kế demo và báo giá minh bạch, tối ưu.','Detailed planning, demo design and transparent, optimal quotation.'), icon: 'pen-tool' },
        { num: '03', title: TR('Thực thi & Giám sát','Execute & Monitor'), desc: TR('Triển khai dự án với quy trình kiểm soát chất lượng nghiêm ngặt.','Project implementation with strict quality control process.'), icon: 'layers' },
        { num: '04', title: TR('Bàn giao & Hỗ trợ','Handover & Support'), desc: TR('Đào tạo hướng dẫn sử dụng và cam kết đồng hành bảo trì dài hạn.','Training user manual and commitment to long-term maintenance support.'), icon: 'check-circle' }
    ];

    var processHtml = `
      <section class="py-20 bg-slate-50 relative">
         <div class="max-w-6xl mx-auto px-4">
            <div class="text-center mb-16" data-aos="fade-down">
                <span class="text-emerald-600 font-bold text-xs uppercase tracking-widest bg-white border border-emerald-100 px-4 py-1.5 rounded-full mb-6 inline-block shadow-sm">
                    ${TR('Quy trình','Work Process')}
                </span>
                <h2 class="text-3xl md:text-4xl font-bold text-slate-900 mb-4">${TR('Quy trình làm việc chuẩn mực','Standard Working Process')}</h2>
            </div>
            
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 relative">
                <div class="hidden lg:block absolute top-12 left-0 w-full h-0.5 bg-slate-200 -z-0"></div>

                ${steps.map((s, i) => `
                    <div class="relative group" data-aos="fade-up" data-aos-delay="${i * 100}">
                        <div class="w-24 h-24 mx-auto bg-white border-4 border-white shadow-lg rounded-full flex items-center justify-center relative z-10 mb-6 group-hover:scale-110 group-hover:border-emerald-500 transition-all duration-300">
                             <div class="text-slate-300 group-hover:text-emerald-600 transition-colors">
                                <i data-lucide="${s.icon}" class="w-8 h-8"></i>
                             </div>
                             <div class="absolute -top-2 -right-2 w-8 h-8 bg-slate-900 text-white rounded-full flex items-center justify-center text-xs font-bold border-2 border-white">
                                ${s.num}
                             </div>
                        </div>
                        <div class="text-center px-4">
                            <h3 class="text-lg font-bold text-slate-900 mb-3 group-hover:text-emerald-600 transition-colors">${s.title}</h3>
                            <p class="text-sm text-slate-500 leading-relaxed">${s.desc}</p>
                        </div>
                    </div>
                `).join('')}
            </div>
         </div>
      </section>
    `;

    // 3. MAIN SERVICE LIST
    var listHtml = '';
    if(data.items && data.items.length > 0) {
        listHtml = `
        <section id="service-list" class="py-24 bg-white">
             <div class="max-w-6xl mx-auto px-4">
                <div class="flex flex-col md:flex-row justify-between items-end mb-12 gap-6">
                    <div data-aos="fade-right">
                        <h2 class="text-3xl font-bold text-slate-900 mb-2">${TR('Dịch vụ cung cấp','Our Services')}</h2>
                        <p class="text-slate-500">${TR('Lựa chọn gói giải pháp phù hợp với doanh nghiệp của bạn.','Choose the right solution package for your business.')}</p>
                    </div>
                    <div class="h-px bg-slate-100 flex-1 mx-8 hidden md:block"></div>
                </div>
                
                <div class="${gridThree()}">
                    ${data.items.map((t, i) => t.details && t.details.length ? servicePackage(t) : serviceCard(t, i)).join('')}
                </div>
            </div>
        </section>`;
    }

    // 4. CTA FOOTER
    var ctaHtml = `
      <section class="py-20 bg-slate-900 relative overflow-hidden text-center">
         <div class="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
         <div class="max-w-4xl mx-auto px-4 relative z-10" data-aos="zoom-in">
             <h2 class="text-3xl md:text-4xl font-bold text-white mb-6">${TR('Sẵn sàng bắt đầu dự án mới?','Ready to start a new project?')}</h2>
             <p class="text-slate-400 mb-8 text-lg max-w-2xl mx-auto">${TR('Hãy để lại thông tin, đội ngũ chuyên gia của chúng tôi sẽ liên hệ tư vấn miễn phí trong vòng 24h.','Leave your information, our team of experts will contact you for free consultation within 24 hours.')}</p>
             <a href="contact.html" class="inline-flex items-center gap-2 bg-emerald-600 text-white font-bold px-10 py-4 rounded-full hover:bg-emerald-500 hover:-translate-y-1 transition-all shadow-xl shadow-emerald-900/50">
                <span>${TR('Liên hệ ngay','Contact Now')}</span>
                <i data-lucide="arrow-right" class="w-5 h-5"></i>
             </a>
         </div>
      </section>
    `;

    // Combine
    el.innerHTML = hero + processHtml + listHtml + ctaHtml + renderSections(data.sections || []);
  }
  // ============================================================
  // [NEW] COURSES PAGE RENDERER (UPGRADED)
  // ============================================================
  function renderCourses(el, data) {
    // 1. HERO SECTION (Academy Style)
    var coverImg = data.cover || 'images/hero/courses-placeholder.jpg';
    var hero = `
      <section class="py-16 md:py-24 bg-indigo-50 overflow-hidden relative">
        <div class="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-200/30 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
        
        <div class="max-w-6xl mx-auto px-4 relative z-10">
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
                <div data-aos="fade-right">
                    <div class="inline-flex items-center gap-2 py-1.5 px-4 mb-6 rounded-full bg-white text-indigo-600 text-xs font-bold uppercase tracking-widest border border-indigo-100 shadow-sm">
                        <i data-lucide="graduation-cap" class="w-4 h-4"></i>
                        ${TR('Đào tạo chuyên sâu', 'Professional Training')}
                    </div>
                    <h1 class="text-4xl md:text-6xl font-bold text-slate-900 mb-6 leading-tight">
                        ${TF(data, 'title')}
                    </h1>
                    <div class="prose prose-lg text-slate-600 mb-8 leading-relaxed">
                        ${TF(data, 'description') || TR('Hệ thống khóa học thực chiến, cập nhật xu hướng công nghệ mới nhất giúp bạn làm chủ kỹ năng và bứt phá thu nhập.','Practical course system, updating the latest technology trends to help you master skills and break through income.')}
                    </div>
                    <div class="flex flex-wrap gap-4">
                        <button onclick="document.getElementById('course-list').scrollIntoView({behavior:'smooth'})" class="px-8 py-3.5 bg-indigo-600 text-white rounded-full font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-500/30 flex items-center gap-2">
                            ${TR('Xem khóa học','Browse Courses')}
                            <i data-lucide="arrow-down" class="w-4 h-4"></i>
                        </button>
                    </div>
                </div>
                <div class="relative group" data-aos="fade-left">
                    <div class="absolute inset-0 bg-indigo-600/10 rounded-[2rem] rotate-6 group-hover:rotate-12 transition-transform duration-500"></div>
                    <div class="relative rounded-[2rem] overflow-hidden shadow-2xl border-4 border-white aspect-square">
                         <img src="${coverImg}" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt="Course Cover">
                         
                         <div class="absolute bottom-6 left-6 bg-white/90 backdrop-blur p-4 rounded-xl shadow-lg border border-white flex items-center gap-3 animate-bounce-slow">
                            <div class="w-10 h-10 bg-orange-100 text-orange-500 rounded-full flex items-center justify-center">
                                <i data-lucide="star" class="w-5 h-5 fill-current"></i>
                            </div>
                            <div>
                                <div class="text-xs text-slate-500 font-bold uppercase">Rating</div>
                                <div class="text-lg font-bold text-slate-900">4.9/5.0</div>
                            </div>
                         </div>
                    </div>
                </div>
            </div>
        </div>
      </section>
    `;

    // 2. BENEFITS / FEATURES
    var benefits = [
        { title: TR('Giáo trình thực chiến','Practical Curriculum'), desc: TR('Nội dung được đúc kết từ dự án thực tế, loại bỏ lý thuyết sáo rỗng.','Content derived from real projects, eliminating empty theory.'), icon: 'book-open', color: 'text-indigo-600', bg: 'bg-indigo-50' },
        { title: TR('Mentor tận tâm','Dedicated Mentors'), desc: TR('Đội ngũ giảng viên là các chuyên gia hàng đầu, hỗ trợ 1:1.','Instructors are top experts, providing 1:1 support.'), icon: 'users', color: 'text-emerald-600', bg: 'bg-emerald-50' },
        { title: TR('Chứng chỉ uy tín','Prestige Certificate'), desc: TR('Cấp chứng nhận hoàn thành, hỗ trợ giới thiệu việc làm đầu ra.','Completion certificate issued, job placement support.'), icon: 'award', color: 'text-orange-600', bg: 'bg-orange-50' }
    ];

    var featuresHtml = `
      <section class="py-16 bg-white relative -mt-10 z-20">
         <div class="max-w-6xl mx-auto px-4">
            <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
                ${benefits.map((b, i) => `
                    <div class="bg-white p-8 rounded-2xl border border-slate-100 shadow-xl shadow-slate-200/50 hover:-translate-y-2 transition-all duration-300" data-aos="fade-up" data-aos-delay="${i*100}">
                        <div class="w-14 h-14 ${b.bg} ${b.color} rounded-2xl flex items-center justify-center mb-6">
                            <i data-lucide="${b.icon}" class="w-7 h-7"></i>
                        </div>
                        <h3 class="text-xl font-bold text-slate-900 mb-3">${b.title}</h3>
                        <p class="text-slate-500 leading-relaxed text-sm">${b.desc}</p>
                    </div>
                `).join('')}
            </div>
         </div>
      </section>
    `;

    // 3. COURSE LIST
    var listHtml = '';
    if(data.items && data.items.length > 0) {
        listHtml = `
        <section id="course-list" class="py-24 bg-slate-50">
             <div class="max-w-6xl mx-auto px-4">
                <div class="text-center mb-16" data-aos="fade-down">
                    <span class="text-indigo-600 font-bold text-xs uppercase tracking-widest bg-white border border-indigo-100 px-4 py-1.5 rounded-full mb-6 inline-block shadow-sm">
                        ${TR('Chương trình học','Curriculum')}
                    </span>
                    <h2 class="text-3xl md:text-4xl font-bold text-slate-900 mb-4">${TR('Khám phá các khóa học','Explore Courses')}</h2>
                    <p class="text-slate-500 max-w-2xl mx-auto">${TR('Tìm kiếm khóa học phù hợp với trình độ và mục tiêu nghề nghiệp của bạn.','Find the course that suits your level and career goals.')}</p>
                </div>
                
                <div class="${gridThree()}">
                    ${data.items.map((t, i) => courseCard(t, i)).join('')}
                </div>
            </div>
        </section>`;
    }

    // 4. STATS BAR
    var statsHtml = `
      <section class="py-16 bg-slate-900 text-white">
        <div class="max-w-6xl mx-auto px-4">
            <div class="grid grid-cols-2 md:grid-cols-4 gap-8 text-center divide-x divide-slate-800">
                <div data-aos="fade-up" data-aos-delay="0">
                    <div class="text-4xl font-bold mb-2 text-indigo-400">20+</div>
                    <div class="text-xs uppercase font-bold tracking-wider text-slate-400">Khóa học</div>
                </div>
                <div data-aos="fade-up" data-aos-delay="100">
                    <div class="text-4xl font-bold mb-2 text-indigo-400">1000+</div>
                    <div class="text-xs uppercase font-bold tracking-wider text-slate-400">Học viên</div>
                </div>
                <div data-aos="fade-up" data-aos-delay="200">
                    <div class="text-4xl font-bold mb-2 text-indigo-400">50+</div>
                    <div class="text-xs uppercase font-bold tracking-wider text-slate-400">Chuyên gia</div>
                </div>
                <div data-aos="fade-up" data-aos-delay="300">
                    <div class="text-4xl font-bold mb-2 text-indigo-400">98%</div>
                    <div class="text-xs uppercase font-bold tracking-wider text-slate-400">Hài lòng</div>
                </div>
            </div>
        </div>
      </section>
    `;

    // 5. CTA REGISTRATION
    var ctaHtml = `
      <section class="py-20 bg-white relative overflow-hidden">
         <div class="max-w-4xl mx-auto px-4 text-center relative z-10" data-aos="zoom-in">
             <div class="w-20 h-20 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-8 animate-pulse">
                <i data-lucide="zap" class="w-8 h-8"></i>
             </div>
             <h2 class="text-3xl md:text-4xl font-bold text-slate-900 mb-6">${TR('Chưa biết bắt đầu từ đâu?','Don\'t know where to start?')}</h2>
             <p class="text-slate-500 mb-8 text-lg max-w-2xl mx-auto">${TR('Đừng lo lắng, hãy để lại thông tin để nhận lộ trình học tập cá nhân hóa miễn phí từ chuyên gia.','Don\'t worry, leave your info to receive a free personalized learning path from experts.')}</p>
             <form class="max-w-md mx-auto relative flex items-center" onsubmit="submitEmailForm(event, 'Tư vấn khóa học', 'Cảm ơn bạn đã đăng ký!')">
                <input type="email" required placeholder="${TR('Nhập email của bạn...','Enter your email...')}" class="w-full bg-slate-50 border border-slate-200 rounded-full py-4 pl-6 pr-36 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all">
                <button type="submit" class="absolute right-1.5 top-1.5 bottom-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-full px-6 transition-colors shadow-md text-sm">
                    ${TR('Tư vấn','Get Advice')}
                </button>
             </form>
         </div>
      </section>
    `;

    // Combine
    el.innerHTML = hero + featuresHtml + listHtml + statsHtml + ctaHtml + renderSections(data.sections || []);
  }
  // ============================================================
  // [NEW] PORTFOLIO PAGE RENDERER (UPGRADED)
  // ============================================================
  // Dự án có bài viết (slug + article) thì thẻ dự án mở được trang chi tiết
  function portfolioHref(item){ return item.slug && item.article && item.article.length ? `portfolio.html?page=portfolio-detail&id=${item.slug}` : ''; }

  // Mỗi dòng là một đoạn văn; dòng bắt đầu bằng "- " là gạch đầu dòng
  function articleText(text){
    var out = '', list = '';
    var flush = () => { if(list){ out += `<ul class="list-disc pl-5 mb-5 space-y-2 marker:text-emerald-600">${list}</ul>`; list = ''; } };
    (text || '').split('\n').map(l => l.trim()).filter(Boolean).forEach(l => {
        if(l.startsWith('- ')) { list += `<li>${l.slice(2)}</li>`; }
        else { flush(); out += `<p class="mb-5">${l}</p>`; }
    });
    flush();
    return out;
  }

  function renderPortfolioDetail(el, data) {
    var item = (data.items || []).find(x => x.slug && x.slug === q('id'));
    if(!item){ el.innerHTML = `<div class="max-w-6xl mx-auto px-4 py-20 text-center font-bold text-slate-400">${TR('Không tìm thấy bài viết','Article not found')}</div>`; return; }
    document.title = TF(item,'title') + ' - HN MEDIA';
    var desc = document.querySelector('meta[name="description"]');
    if(desc) desc.setAttribute('content', TF(item,'result'));

    var facts = [[TR('Thời gian','Time'), TF(item,'date')], [TR('Địa điểm','Venue'), TF(item,'location')], [TR('Quy mô','Attendance'), TF(item,'attendees')]].filter(f => f[1]).map(f => `
        <div><dt class="text-sm text-slate-500 mb-1">${f[0]}</dt><dd class="font-bold text-slate-900 leading-snug">${f[1]}</dd></div>`).join('');
    var article = (item.article || []).map(a => `
        <section>${a.heading ? `<h2 class="text-2xl font-bold text-slate-900 mt-10 mb-4">${TF(a,'heading')}</h2>` : ''}${articleText(TF(a,'content'))}</section>`).join('');
    var poster = item.attachment_image ? `<img src="${item.attachment_image}" alt="${TF(item,'attachment_title') || TR('Hình ảnh sự kiện','Event photo')}: ${TF(item,'title')}" class="w-full h-auto rounded-2xl" loading="lazy">` : '';
    var attachment = (poster || item.attachment_pdf) ? `
        <section class="mt-12 pt-10 border-t border-slate-200">
            <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
                <h2 class="text-2xl font-bold text-slate-900">${TF(item,'attachment_title') || TR('Hình ảnh sự kiện','Event photo')}</h2>
                ${item.attachment_pdf ? `<a href="${item.attachment_pdf}" target="_blank" rel="noopener" class="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-900 hover:border-emerald-600 hover:text-emerald-700 transition-colors"><i data-lucide="file-text" class="w-4 h-4"></i>${TR('Xem file PDF','Open PDF')}</a>` : ''}
            </div>
            <div class="max-w-xl mx-auto">${item.attachment_pdf && poster ? `<a href="${item.attachment_pdf}" target="_blank" rel="noopener" class="block">${poster}</a>` : poster}</div>
        </section>` : '';

    el.innerHTML = `
      <article class="max-w-3xl mx-auto px-4 py-10 md:py-14">
        <a href="portfolio.html" data-page-link="portfolio" class="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-emerald-700 transition-colors mb-6"><i data-lucide="arrow-left" class="w-4 h-4"></i>${TR('Tất cả thành tựu','All projects')}</a>
        <h1 class="text-3xl md:text-5xl font-bold text-slate-900 leading-tight md:leading-tight mb-5">${TF(item,'title')}</h1>
        <p class="text-lg text-slate-600 leading-relaxed mb-8">${TF(item,'result')}</p>
        <img src="${item.image}" alt="${TF(item,'title')}" class="w-full h-auto rounded-2xl mb-8">
        ${facts ? `<dl class="grid grid-cols-1 sm:grid-flow-col sm:auto-cols-fr gap-6 bg-white border border-slate-200 rounded-2xl p-6 mb-10">${facts}</dl>` : ''}
        <div class="text-slate-700 text-base md:text-lg leading-relaxed">${article}</div>
        <a href="contact.html" data-page-link="contact" class="inline-flex items-center gap-2 rounded-full bg-emerald-600 text-white font-bold px-8 py-3.5 mt-4 hover:bg-emerald-700 transition-colors">${TF(item,'cta_text') || TR('Liên hệ tư vấn','Contact us')}<i data-lucide="arrow-right" class="w-5 h-5"></i></a>
        ${attachment}
      </article>`;
  }

  function renderPortfolio(el, data) {
    // 1. HERO SECTION (Dark Premium Style)
    var coverImg = data.cover || 'images/hero/portfolio-placeholder.jpg';
    var hero = `
      <section class="py-20 md:py-28 bg-slate-900 overflow-hidden relative text-white">
        <div class="absolute top-0 right-0 w-[600px] h-[600px] bg-emerald-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
        <div class="absolute bottom-0 left-0 w-[400px] h-[400px] bg-blue-500/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 pointer-events-none"></div>
        
        <div class="max-w-6xl mx-auto px-4 relative z-10">
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
                <div data-aos="fade-right">
                    <div class="inline-flex items-center gap-2 py-1.5 px-4 mb-6 rounded-full bg-white/10 backdrop-blur border border-white/10 text-emerald-400 text-xs font-bold uppercase tracking-widest">
                        <i data-lucide="briefcase" class="w-4 h-4"></i>
                        ${TR('Dự án tiêu biểu', 'Featured Projects')}
                    </div>
                    <h1 class="text-4xl md:text-6xl font-bold mb-6 leading-tight">
                        ${TF(data, 'title')}
                    </h1>
                    <div class="prose prose-lg text-slate-300 mb-8 leading-relaxed">
                        ${TF(data, 'description') || TR('Tổng hợp những dự án thành công và các giải pháp sáng tạo chúng tôi đã thực hiện cho khách hàng.','Compilation of successful projects and creative solutions we have implemented for clients.')}
                    </div>
                    <div class="flex flex-wrap gap-4">
                        <button onclick="document.getElementById('portfolio-grid').scrollIntoView({behavior:'smooth'})" class="px-8 py-3.5 bg-emerald-600 text-white rounded-full font-bold hover:bg-emerald-500 transition-colors shadow-lg shadow-emerald-900/50 flex items-center gap-2">
                            ${TR('Xem tất cả dự án','View All Projects')}
                            <i data-lucide="arrow-down" class="w-4 h-4"></i>
                        </button>
                    </div>
                </div>
                
                <div class="relative group hidden lg:block" data-aos="fade-left">
                    <div class="absolute top-8 right-8 w-full h-full border-2 border-white/20 rounded-3xl z-0"></div>
                    <div class="relative rounded-3xl overflow-hidden shadow-2xl aspect-[4/3] z-10">
                         <img src="${coverImg}" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-90 group-hover:opacity-100" alt="Portfolio Cover">
                    </div>
                </div>
            </div>
        </div>
      </section>
    `;

    // 2. STATS BAR (Floating)
    var stats = [
        { label: TR('Dự án hoàn thành','Completed Projects'), val: '150+' },
        { label: TR('Năm kinh nghiệm','Years of Experience'), val: '10+' },
        { label: TR('Giải thưởng','Awards Won'), val: '25+' },
        { label: TR('Khách hàng','Happy Clients'), val: '98%' }
    ];
    
    var statsHtml = `
      <section class="relative z-20 -mt-10 px-4">
        <div class="max-w-5xl mx-auto bg-white rounded-2xl shadow-xl border border-slate-100 p-8 grid grid-cols-2 md:grid-cols-4 gap-8">
            ${stats.map((s, i) => `
                <div class="text-center relative md:after:content-[''] md:after:absolute md:after:right-0 md:after:top-1/2 md:after:-translate-y-1/2 md:after:h-10 md:after:w-px md:after:bg-slate-100 last:after:hidden" data-aos="fade-up" data-aos-delay="${i*50}">
                    <div class="text-3xl font-black text-slate-900 mb-1">${s.val}</div>
                    <div class="text-xs font-bold text-slate-500 uppercase tracking-wider">${s.label}</div>
                </div>
            `).join('')}
        </div>
      </section>
    `;

    // 3. MAIN PROJECT GRID
    var listHtml = '';
    if(data.items && data.items.length > 0) {
        listHtml = `
        <section id="portfolio-grid" class="py-24 bg-slate-50">
             <div class="max-w-6xl mx-auto px-4">
                <div class="text-center mb-16">
                    <h2 class="text-3xl md:text-4xl font-bold text-slate-900 mb-4">${TR('Thư viện dự án','Project Gallery')}</h2>
                    <p class="text-slate-500 max-w-2xl mx-auto">${TR('Mỗi dự án là một câu chuyện thành công.','Every project is a success story.')}</p>
                </div>
                
                <div class="grid gap-8 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                    ${data.items.map((item, i) => `
                        <${portfolioHref(item) ? `a href="${portfolioHref(item)}" data-page-link="portfolio-detail"` : 'div'} class="group block relative bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 cursor-pointer" data-aos="fade-up" data-aos-delay="${i * 100}">
                            <div class="relative aspect-[4/3] overflow-hidden">
                                <img src="${item.image}" alt="${TF(item, 'title')}" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110">
                                <div class="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/60 transition-colors duration-300"></div>
                                
                                <div class="absolute inset-0 flex flex-col justify-center items-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 p-6 text-center">
                                    <div class="w-12 h-12 bg-emerald-500 text-white rounded-full flex items-center justify-center mb-4 scale-0 group-hover:scale-100 transition-transform duration-500 delay-100">
                                        <i data-lucide="search" class="w-6 h-6"></i>
                                    </div>
                                    <span class="text-emerald-300 font-bold text-xs uppercase tracking-widest translate-y-4 group-hover:translate-y-0 transition-transform duration-500 delay-150">Case Study</span>
                                </div>
                            </div>

                            <div class="p-6 relative">
                                <h3 class="text-xl font-bold text-slate-900 mb-2 group-hover:text-emerald-600 transition-colors">${TF(item, 'title')}</h3>
                                <p class="text-slate-500 text-sm line-clamp-2 mb-4">${TF(item, 'result') || TF(item, 'description')}</p>
                                <div class="pt-4 border-t border-slate-100 flex items-center justify-between">
                                    <span class="text-xs font-bold text-slate-400 uppercase tracking-wider">${TR('Xem chi tiết','View Details')}</span>
                                    <i data-lucide="arrow-right" class="w-4 h-4 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-1 transition-all"></i>
                                </div>
                            </div>
                        </${portfolioHref(item) ? 'a' : 'div'}>
                    `).join('')}
                </div>
            </div>
        </section>`;
    }

    // 4. CLIENTS/PARTNERS (Optional Reuse)
    var clientsHtml = `
      <section class="py-20 bg-white border-t border-slate-100">
        <div class="max-w-6xl mx-auto px-4 text-center">
            <p class="text-sm font-bold text-slate-400 uppercase tracking-widest mb-10">${TR('Được tin tưởng bởi các thương hiệu hàng đầu','Trusted by Top Brands')}</p>
            <div class="flex flex-wrap justify-center gap-12 opacity-60 grayscale hover:grayscale-0 transition-all duration-500">
                 <div class="h-10 w-32 bg-slate-200 rounded animate-pulse"></div>
                 <div class="h-10 w-32 bg-slate-200 rounded animate-pulse delay-100"></div>
                 <div class="h-10 w-32 bg-slate-200 rounded animate-pulse delay-200"></div>
                 <div class="h-10 w-32 bg-slate-200 rounded animate-pulse delay-300"></div>
            </div>
        </div>
      </section>
    `;

    // 5. CTA
    var ctaHtml = `
      <section class="py-24 bg-slate-900 relative overflow-hidden text-center">
         <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-800 via-slate-900 to-black"></div>
         <div class="max-w-4xl mx-auto px-4 relative z-10" data-aos="zoom-in">
             <h2 class="text-3xl md:text-5xl font-bold text-white mb-6 leading-tight">${TR('Bạn có ý tưởng tuyệt vời?','Have a great idea?')}</h2>
             <p class="text-slate-400 mb-10 text-lg max-w-2xl mx-auto">${TR('Hãy để chúng tôi giúp bạn hiện thực hóa nó thành một sản phẩm kỹ thuật số đẳng cấp.','Let us help you turn it into a world-class digital product.')}</p>
             <a href="contact.html" class="inline-flex items-center gap-3 bg-white text-slate-900 font-bold px-10 py-4 rounded-full hover:bg-emerald-500 hover:text-white hover:scale-105 transition-all shadow-xl">
                <span>${TR('Bắt đầu dự án','Start a Project')}</span>
                <i data-lucide="arrow-right" class="w-5 h-5"></i>
             </a>
         </div>
      </section>
    `;

    // Combine
    el.innerHTML = hero + statsHtml + listHtml + clientsHtml + ctaHtml + renderSections(data.sections || []);
  }
  // ============================================================
  // [NEW] NEWS PAGE RENDERER (UPGRADED)
  // ============================================================
  function renderNews(el, data) {
    // 1. HERO SECTION (Blog Header)
    var hero = `
      <section class="pt-20 pb-12 md:pt-28 md:pb-20 bg-slate-50 relative overflow-hidden">
        <div class="absolute top-0 left-0 w-64 h-64 bg-emerald-200/40 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
        <div class="absolute bottom-0 right-0 w-80 h-80 bg-blue-200/40 rounded-full blur-3xl translate-x-1/2 translate-y-1/2 pointer-events-none"></div>

        <div class="max-w-4xl mx-auto px-4 text-center relative z-10" data-aos="fade-down">
            <div class="inline-block py-1 px-3 mb-4 rounded-full bg-white border border-slate-200 text-slate-500 text-xs font-bold uppercase tracking-widest shadow-sm">
                Blog & Updates
            </div>
            <h1 class="text-4xl md:text-6xl font-bold text-slate-900 mb-6 leading-tight">
                ${TF(data, 'title')}
            </h1>
            <p class="text-slate-500 text-lg mb-10 max-w-2xl mx-auto">
                ${TF(data, 'description') || TR('Cập nhật những xu hướng mới nhất về công nghệ, marketing và câu chuyện thành công của chúng tôi.','Update the latest trends in technology, marketing and our success stories.')}
            </p>
            
            <div class="max-w-xl mx-auto">
                <div class="relative group mb-6">
                    <input type="text" placeholder="${TR('Tìm kiếm bài viết...','Search articles...')}" class="w-full py-4 pl-6 pr-14 rounded-full border border-slate-200 shadow-sm focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all">
                    <button class="absolute right-2 top-2 bottom-2 w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 group-focus-within:bg-emerald-500 group-focus-within:text-white transition-all">
                        <i data-lucide="search" class="w-5 h-5"></i>
                    </button>
                </div>
                <div class="flex flex-wrap justify-center gap-2 text-sm text-slate-500">
                    <span class="font-bold mr-2 text-slate-400">Trending:</span>
                    <span class="cursor-pointer hover:text-emerald-600 transition-colors">#DigitalMarketing</span>
                    <span class="cursor-pointer hover:text-emerald-600 transition-colors">#DesignTrends</span>
                    <span class="cursor-pointer hover:text-emerald-600 transition-colors">#Technology</span>
                </div>
            </div>
        </div>
      </section>
    `;

    // 2. FEATURED POST (Lấy bài mới nhất làm tiêu điểm)
    var items = data.items || [];
    var featuredHtml = '';
    var gridHtml = '';

    if (items.length > 0) {
        // Tách bài đầu tiên làm Featured
        var feat = items[0];
        var others = items.slice(1);

        // Featured Section
        featuredHtml = `
        <section class="py-12 relative -mt-10 z-20 px-4">
            <div class="max-w-6xl mx-auto">
                <a href="?page=news-detail&id=${feat.slug}" data-page-link="news-detail" class="group relative block rounded-3xl overflow-hidden bg-white shadow-xl border border-slate-100 hover:shadow-2xl transition-all duration-300" data-aos="fade-up">
                    <div class="grid grid-cols-1 md:grid-cols-2">
                        <div class="relative aspect-square md:aspect-auto md:min-h-[480px] overflow-hidden">
                            <img src="${feat.image}" alt="${TF(feat, 'title')}" class="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105">
                            <div class="absolute top-4 left-4 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-xs font-bold text-emerald-600 uppercase tracking-wide">
                                ${TR('Mới nhất','Latest')}
                            </div>
                        </div>
                        <div class="p-8 md:p-12 flex flex-col justify-center">
                            <div class="flex items-center gap-3 text-slate-400 text-xs font-bold uppercase tracking-wider mb-4">
                                <span class="flex items-center gap-1"><i data-lucide="calendar" class="w-3 h-3"></i> ${feat.date}</span>
                                <span class="w-1 h-1 bg-slate-300 rounded-full"></span>
                                <span>${feat.author || 'Admin'}</span>
                            </div>
                            <h2 class="text-2xl md:text-3xl font-bold text-slate-900 mb-4 group-hover:text-emerald-600 transition-colors leading-tight">
                                ${TF(feat, 'title')}
                            </h2>
                            <p class="text-slate-500 mb-6 line-clamp-3 leading-relaxed">
                                ${TF(feat, 'summary')}
                            </p>
                            <div class="flex items-center text-emerald-600 font-bold text-sm uppercase tracking-widest group/btn">
                                ${TR('Đọc ngay','Read Now')} 
                                <i data-lucide="arrow-right" class="w-4 h-4 ml-2 group-hover/btn:translate-x-2 transition-transform"></i>
                            </div>
                        </div>
                    </div>
                </a>
            </div>
        </section>
        `;

        // Grid Section (Các bài còn lại)
        if (others.length > 0) {
            gridHtml = `
            <section class="py-16 bg-white">
                <div class="max-w-6xl mx-auto px-4">
                    <h3 class="font-bold text-xl text-slate-900 mb-8 flex items-center gap-2">
                        <span class="w-2 h-8 bg-emerald-500 rounded-full"></span>
                        ${TR('Bài viết mới','Recent Articles')}
                    </h3>
                    
                    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        ${others.map((item, i) => `
                            <a href="?page=news-detail&id=${item.slug}" data-page-link="news-detail" class="group flex flex-col h-full bg-white rounded-2xl overflow-hidden border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300" data-aos="fade-up" data-aos-delay="${i * 100}">
                                <div class="relative h-52 overflow-hidden bg-slate-100">
                                    <img src="${item.image}" alt="${TF(item, 'title')}" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" loading="lazy">
                                    <div class="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors"></div>
                                </div>
                                <div class="p-6 flex flex-col flex-1">
                                    <div class="flex items-center justify-between text-xs text-slate-400 mb-3">
                                        <span class="flex items-center gap-1.5 font-medium"><i data-lucide="calendar" class="w-3.5 h-3.5 text-emerald-500"></i> ${item.date}</span>
                                    </div>
                                    <h4 class="text-lg font-bold text-slate-900 mb-3 group-hover:text-emerald-600 transition-colors line-clamp-2">
                                        ${TF(item, 'title')}
                                    </h4>
                                    <p class="text-slate-500 text-sm line-clamp-3 mb-4 flex-1">
                                        ${TF(item, 'summary')}
                                    </p>
                                    <div class="pt-4 border-t border-slate-50 flex items-center justify-between">
                                        <div class="flex items-center gap-2">
                                            <div class="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                                                <i data-lucide="user" class="w-3 h-3"></i>
                                            </div>
                                            <span class="text-xs font-bold text-slate-500">${item.author || 'Writer'}</span>
                                        </div>
                                        <span class="text-xs font-bold text-emerald-600 uppercase tracking-wider group-hover:translate-x-1 transition-transform">Read &rarr;</span>
                                    </div>
                                </div>
                            </a>
                        `).join('')}
                    </div>
                    
                    <div class="mt-12 flex justify-center gap-2">
                        <button class="w-10 h-10 rounded-full border border-slate-200 flex items-center justify-center text-slate-400 hover:border-emerald-500 hover:text-emerald-600 transition-colors"><i data-lucide="chevron-left" class="w-4 h-4"></i></button>
                        <button class="w-10 h-10 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center shadow-lg shadow-emerald-500/30">1</button>
                        <button class="w-10 h-10 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 font-bold hover:border-emerald-500 hover:text-emerald-600 transition-colors">2</button>
                        <button class="w-10 h-10 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 font-bold hover:border-emerald-500 hover:text-emerald-600 transition-colors">3</button>
                        <button class="w-10 h-10 rounded-full border border-slate-200 flex items-center justify-center text-slate-400 hover:border-emerald-500 hover:text-emerald-600 transition-colors"><i data-lucide="chevron-right" class="w-4 h-4"></i></button>
                    </div>
                </div>
            </section>
            `;
        }
    } else {
        // Fallback if no items
        gridHtml = `<div class="py-20 text-center text-slate-400">Chưa có bài viết nào.</div>`;
    }

    // 3. NEWSLETTER CTA
    var newsletterHtml = `
      <section class="py-20 bg-gradient-to-br from-emerald-900 to-slate-900 relative overflow-hidden text-white">
         <div class="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2"></div>
         
         <div class="max-w-4xl mx-auto px-4 text-center relative z-10" data-aos="zoom-in">
             <div class="inline-flex items-center justify-center w-16 h-16 bg-white/10 backdrop-blur rounded-2xl mb-6 text-emerald-400">
                <i data-lucide="mail" class="w-8 h-8"></i>
             </div>
             <h2 class="text-3xl font-bold mb-4">${TR('Đăng ký nhận bản tin','Subscribe to our Newsletter')}</h2>
             <p class="text-slate-300 mb-8 max-w-lg mx-auto">${TR('Nhận những bài viết mới nhất, tài liệu chuyên sâu và ưu đãi độc quyền trực tiếp vào email của bạn.','Get the latest articles, in-depth resources and exclusive offers directly to your email.')}</p>
             
             <form class="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto" onsubmit="submitEmailForm(event, 'Đăng ký nhận bản tin', 'Đã đăng ký!')">
                 <input type="email" placeholder="Email address" required class="flex-1 bg-white/10 border border-white/20 rounded-xl px-5 py-3.5 text-white placeholder-slate-400 outline-none focus:bg-white/20 focus:border-emerald-500 transition-all">
                 <button type="submit" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-8 py-3.5 rounded-xl transition-colors shadow-lg">
                    ${TR('Đăng ký','Subscribe')}
                 </button>
             </form>
             <p class="mt-4 text-xs text-slate-500">${TR('Chúng tôi cam kết không spam. Hủy đăng ký bất cứ lúc nào.','No spam guaranteed. Unsubscribe anytime.')}</p>
         </div>
      </section>
    `;

    // Combine
    el.innerHTML = hero + featuredHtml + gridHtml + newsletterHtml + renderSections(data.sections || []);
  }
 // ============================================================
  // [UPDATED] CAREERS PAGE RENDERER
  // ============================================================
  // --- [NEW] JOB DETAIL MODAL ---
window.openJobDetail = function(idx) {
    var p = window._careerData && window._careerData[idx];
    if (!p) return;

    var title = TF(p, 'title');
    
    // Sử dụng hàm parseMarkdown đã có ở bước trước
    var summaryHtml = parseMarkdown(TF(p, 'summary'));
    var reqHtml = parseMarkdown(TF(p, 'requirements'));
    var benHtml = parseMarkdown(TF(p, 'benefits'));

    // --- 1. Tạo giao diện Modal ---
    var modalHtml = `
      <style>
          @keyframes slideUp {from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
          /* Đảm bảo font hiển thị tiếng Việt đúng */
          .job-modal-content { font-family: sans-serif; }
          .job-section-title { font-weight: 800; color: #0f172a; font-size: 1.1rem; margin-bottom: 0.75rem; display: flex; align-items: center; gap: 0.5rem; }
          .job-section-title i { color: #10b981; }
      </style>
      
      <div class="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 job-modal-content">
          <div class="absolute inset-0 bg-slate-900/70 backdrop-blur-sm transition-opacity" data-close></div>
          
          <div class="relative z-10 w-full max-w-2xl bg-white rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden" style="animation: slideUp 0.4s ease-out forwards">
              
              <div class="p-6 border-b border-slate-100 bg-white flex justify-between items-start shrink-0">
                  <div class="pr-8">
                      <h3 class="text-2xl font-bold text-slate-900 mb-3 leading-tight">${title}</h3>
                      <div class="flex flex-wrap gap-3">
                          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-bold uppercase tracking-wide">
                              <i data-lucide="map-pin" class="w-3.5 h-3.5"></i> ${TF(p, 'location') || 'Hanoi'}
                          </span>
                          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 text-orange-600 text-xs font-bold uppercase tracking-wide">
                              <i data-lucide="clock" class="w-3.5 h-3.5"></i> ${p.type || 'Full-time'}
                          </span>
                          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-600 text-xs font-bold uppercase tracking-wide">
                              <i data-lucide="dollar-sign" class="w-3.5 h-3.5"></i> ${p.salary || 'Thỏa thuận'}
                          </span>
                      </div>
                  </div>
                  <button class="w-10 h-10 rounded-full bg-slate-50 text-slate-400 hover:bg-red-50 hover:text-red-500 flex items-center justify-center transition-colors" data-close>
                      <i data-lucide="x" class="w-5 h-5"></i>
                  </button>
              </div>

              <div class="p-6 md:p-8 overflow-y-auto custom-scrollbar bg-white">
                  
                  <div class="mb-8">
                      <div class="job-section-title"><i data-lucide="file-text" class="w-5 h-5"></i> Mô tả công việc</div>
                      <div class="bg-slate-50 p-5 rounded-2xl border border-slate-100 prose prose-slate max-w-none text-sm md:text-base text-slate-700">
                          ${summaryHtml}
                      </div>
                  </div>

                  ${reqHtml ? `
                  <div class="mb-8">
                      <div class="job-section-title"><i data-lucide="check-circle-2" class="w-5 h-5"></i> Yêu cầu ứng viên</div>
                      <div class="text-slate-600 prose prose-slate max-w-none text-sm md:text-base">
                          ${reqHtml}
                      </div>
                  </div>` : ''}

                  ${benHtml ? `
                  <div class="mb-6">
                      <div class="job-section-title"><i data-lucide="gift" class="w-5 h-5"></i> Quyền lợi được hưởng</div>
                      <div class="text-slate-600 prose prose-slate max-w-none text-sm md:text-base">
                          ${benHtml}
                      </div>
                  </div>` : ''}
                  
              </div>

              <div class="p-5 border-t border-slate-100 bg-white shrink-0 flex justify-end gap-3">
                  <button class="px-6 py-3 rounded-xl font-bold text-slate-500 hover:bg-slate-100 transition-colors text-sm" data-close>Đóng lại</button>
                  <button id="btn-apply-now" class="px-8 py-3 rounded-xl font-bold bg-slate-900 text-white hover:bg-emerald-600 shadow-lg shadow-emerald-500/20 hover:-translate-y-1 transition-all text-sm flex items-center gap-2">
                      <span>Ứng tuyển ngay</span>
                      <i data-lucide="arrow-right" class="w-4 h-4"></i>
                  </button>
              </div>
          </div>
      </div>
    `;

    // --- 2. Xóa modal cũ nếu tồn tại ---
    var old = document.getElementById('job-detail-modal');
    if (old) old.remove();

    // --- 3. Tạo phần tử DOM ---
    var wrap = document.createElement('div');
    wrap.id = 'job-detail-modal';
    wrap.innerHTML = modalHtml;
    document.body.appendChild(wrap);
    
    // Khóa cuộn trang chính
    document.body.style.overflow = 'hidden';
    
    // Render icon
    if(window.lucide) window.lucide.createIcons();

    // --- 4. HÀM ĐÓNG MODAL CHUẨN (Fix lỗi ESC mất chữ menu) ---
    function closeModal() {
        var m = document.getElementById('job-detail-modal');
        if (m) {
            m.remove();
        }
        // Quan trọng: Trả lại thanh cuộn cho body
        document.body.style.overflow = ''; 
        // Gỡ sự kiện ESC để tránh rò rỉ bộ nhớ
        document.removeEventListener('keydown', onEscKey);
    }

    // --- 5. Xử lý sự kiện Phím ESC ---
    function onEscKey(e) {
        if (e.key === 'Escape') {
            closeModal();
        }
    }
    document.addEventListener('keydown', onEscKey);

    // --- 6. Xử lý sự kiện Click ---
    wrap.addEventListener('click', e => {
        // Đóng khi click nút Close hoặc Overlay
        if (e.target.closest('[data-close]')) {
            closeModal();
        }
    });
    
    // Xử lý nút Ứng tuyển trong modal
    var btnApply = wrap.querySelector('#btn-apply-now');
    if(btnApply) {
        btnApply.onclick = function() {
            closeModal(); // Đóng modal chi tiết trước
            window.openApplyModal(title.replace(/'/g, "\\'")); // Mở modal ứng tuyển
        };
    }
}
  // --- HELPER: Xử lý Markdown sang HTML ---
function parseMarkdown(text) {
    if (!text) return '';
    
    // 1. Nếu trang web có thư viện 'marked' (thường có sẵn trong template), dùng nó
    if (window.marked) return window.marked.parse(text);

    // 2. Fallback: Tự xử lý thủ công nếu không có thư viện
    // Chuyển ký tự xuống dòng \n thành <br>
    let html = text.replace(/\n/g, '<br>'); 
    
    // Xử lý gạch đầu dòng (- hoặc • hoặc +)
    if (html.includes('- ') || html.includes('• ') || html.includes('+ ')) {
        // Tách theo dòng
        let lines = text.split('\n');
        let listItems = '';
        let otherText = '';
        
        lines.forEach(line => {
            line = line.trim();
            if (line.startsWith('-') || line.startsWith('•') || line.startsWith('+')) {
                // Đây là dòng list
                listItems += `<li>${line.substring(1).trim()}</li>`;
            } else if (line) {
                // Đây là dòng thường
                otherText += `<p class="mb-2">${line}</p>`;
            }
        });
        
        return `
            ${otherText}
            <ul class="list-disc pl-5 space-y-1 text-slate-600 mb-4">
                ${listItems}
            </ul>
        `;
    }
    
    // Trả về text thường nếu không có gì đặc biệt
    return `<div class="whitespace-pre-line text-slate-600">${text}</div>`;
}
  // --- HELPER: FORMAT TEXT ĐỂ KHÔNG BỊ DỒN ---
function formatText(text) {
    if (!text) return '';
    
    // Bước 1: Nếu văn bản có chứa ký tự xuống dòng \n, ưu tiên xử lý nó trước
    // Bước 2: Thay thế các dấu "- " hoặc "+ " thành thẻ <li> để tạo danh sách
    // Bước 3: Nếu không phải danh sách, để trong thẻ <p>
    
    // Tạm thời thay thế các dấu gạch đầu dòng phổ biến (- , + , • ) thành một token dễ xử lý
    let formatted = text.replace(/([.?!])\s*(?=-)/g, "$1<br>"); // Xuống dòng trước dấu gạch ngang nếu chưa có
    
    // Tách chuỗi dựa trên dấu gạch đầu dòng
    if (formatted.includes('- ') || formatted.includes('+ ')) {
        return '<ul class="list-disc pl-5 space-y-2 text-slate-600 leading-relaxed">' + 
            formatted.split(/(?:^|\s)[-+•]\s/).filter(t => t.trim()).map(item => {
                return `<li>${item.trim()}</li>`;
            }).join('') + 
            '</ul>';
    }
    
    // Nếu là đoạn văn thường, dùng white-space để tôn trọng xuống dòng
    return `<div class="whitespace-pre-line text-slate-600 leading-relaxed">${text}</div>`;
}
 // ============================================================
// [UPDATED] CAREERS PAGE RENDERER (CÓ QUY TRÌNH TUYỂN DỤNG)
// ============================================================
function renderCareers(el, data) {
    // Lưu data vào biến global
    window._careerData = data.positions || [];

    // --- 1. HERO SECTION ---
    var coverImg = data.cover || 'images/hero/careers-placeholder.jpg';
    var hero = `
      <section class="py-16 md:py-24 bg-orange-50 overflow-hidden relative">
        <div class="max-w-6xl mx-auto px-4 relative z-10">
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
                <div data-aos="fade-right">
                    <div class="inline-flex items-center gap-2 py-1.5 px-4 mb-6 rounded-full bg-white text-orange-600 text-xs font-bold uppercase tracking-widest border border-orange-100 shadow-sm">
                        <i data-lucide="users" class="w-4 h-4"></i>
                        ${TR('Gia nhập đội ngũ', 'Join Our Team')}
                    </div>
                    <h1 class="text-4xl md:text-6xl font-bold text-slate-900 mb-6 leading-tight">
                        ${TF(data, 'title')}
                    </h1>
                    <div class="prose prose-lg text-slate-600 mb-8 leading-relaxed">
                        ${TF(data, 'description') || TR('Tìm kiếm cơ hội phát triển sự nghiệp tại môi trường làm việc năng động.','Find career development opportunities in a dynamic environment.')}
                    </div>
                    <div class="flex gap-4">
                        <button onclick="document.getElementById('positions').scrollIntoView({behavior:'smooth'})" class="px-8 py-3.5 bg-slate-900 text-white rounded-full font-bold hover:bg-orange-600 transition-colors shadow-lg shadow-slate-900/20 flex items-center gap-2">
                            ${TR('Xem vị trí mở','View Openings')}
                            <i data-lucide="arrow-down" class="w-4 h-4"></i>
                        </button>
                    </div>
                </div>
                <div class="relative group" data-aos="fade-left">
                    <div class="absolute inset-0 bg-orange-200 rounded-tr-[5rem] rounded-bl-[5rem] rotate-3 group-hover:rotate-6 transition-transform duration-500"></div>
                    <div class="relative rounded-tr-[5rem] rounded-bl-[5rem] overflow-hidden shadow-2xl border-4 border-white aspect-[4/3]">
                         <img src="${coverImg}" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt="Careers Cover">
                    </div>
                </div>
            </div>
        </div>
      </section>
    `;

    // --- 2. PERKS (QUYỀN LỢI) ---
    var perks = [
        { title: TR('Thu nhập hấp dẫn','Competitive Salary'), desc: TR('Lương thưởng cạnh tranh, review lương định kỳ 2 lần/năm.','Competitive salary and bonus, salary review twice a year.'), icon: 'banknote', bg: 'bg-emerald-50', color: 'text-emerald-600' },
        { title: TR('Đào tạo chuyên sâu','Training & Growth'), desc: TR('Được tài trợ khóa học và mentoring 1:1 từ chuyên gia.','Sponsored courses and 1:1 mentoring from experts.'), icon: 'book-open', bg: 'bg-blue-50', color: 'text-blue-600' },
        { title: TR('Môi trường mở','Open Environment'), desc: TR('Văn phòng hiện đại, tôn trọng sự khác biệt của từng cá nhân.','Modern office, respect for individual differences.'), icon: 'smile', bg: 'bg-yellow-50', color: 'text-yellow-600' },
        { title: TR('Chăm sóc sức khỏe','Health Care'), desc: TR('Bảo hiểm sức khỏe cao cấp, khám sức khỏe tổng quát hàng năm.','Premium health insurance, annual general health check-up.'), icon: 'heart', bg: 'bg-red-50', color: 'text-red-600' }
    ];

    var perksHtml = `
      <section class="py-20 bg-white">
         <div class="max-w-6xl mx-auto px-4">
            <div class="text-center mb-16" data-aos="fade-down">
                <span class="text-orange-600 font-bold text-xs uppercase tracking-widest bg-orange-50 px-3 py-1 rounded-full mb-4 inline-block">${TR('Văn hóa & Phúc lợi','Culture & Benefits')}</span>
                <h2 class="text-3xl md:text-4xl font-bold text-slate-900 mb-4">${TR('Tại sao chọn chúng tôi?','Why Choose Us?')}</h2>
                <p class="text-slate-500 max-w-2xl mx-auto">${TR('Chúng tôi không chỉ mang đến một công việc, mà là một sự nghiệp bền vững.','We don\'t just offer a job, but a sustainable career.')}</p>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                ${perks.map((p, i) => `
                    <div class="p-6 rounded-2xl border border-slate-100 bg-white shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300" data-aos="fade-up" data-aos-delay="${i*100}">
                        <div class="w-12 h-12 ${p.bg} ${p.color} rounded-xl flex items-center justify-center mb-4">
                            <i data-lucide="${p.icon}" class="w-6 h-6"></i>
                        </div>
                        <h3 class="text-lg font-bold text-slate-900 mb-2">${p.title}</h3>
                        <p class="text-slate-500 text-sm leading-relaxed">${p.desc}</p>
                    </div>
                `).join('')}
            </div>
         </div>
      </section>
    `;

    // --- 3. [NEW] HIRING PROCESS (QUY TRÌNH TUYỂN DỤNG) ---
    var steps = [
        { num: '01', title: TR('Ứng tuyển','Apply'), desc: TR('Gửi CV qua website hoặc email.','Send CV via website or email.'), icon: 'send' },
        { num: '02', title: TR('Sơ loại','Screening'), desc: TR('Đánh giá hồ sơ & Test năng lực.','Profile review & Competency test.'), icon: 'file-search' },
        { num: '03', title: TR('Phỏng vấn','Interview'), desc: TR('Trao đổi trực tiếp với quản lý.','Direct interview with manager.'), icon: 'message-circle' },
        { num: '04', title: TR('Tiếp nhận','Onboarding'), desc: TR('Nhận Offer và bắt đầu làm việc.','Receive Offer and start working.'), icon: 'check-circle' }
    ];

    var processHtml = `
        <section class="py-20 bg-slate-50 relative border-y border-slate-200">
            <div class="max-w-6xl mx-auto px-4">
                <div class="text-center mb-16" data-aos="fade-down">
                    <span class="text-slate-500 font-bold text-xs uppercase tracking-widest border border-slate-200 bg-white px-3 py-1 rounded-full mb-4 inline-block">${TR('Lộ trình','Roadmap')}</span>
                    <h2 class="text-3xl font-bold text-slate-900">${TR('Quy trình tuyển dụng','Hiring Process')}</h2>
                </div>
                
                <div class="relative grid grid-cols-1 md:grid-cols-4 gap-8">
                    <div class="hidden md:block absolute top-10 left-0 w-full h-0.5 bg-slate-200 -z-0"></div>
                    
                    ${steps.map((s, i) => `
                        <div class="relative z-10 text-center group" data-aos="fade-up" data-aos-delay="${i * 150}">
                            <div class="w-20 h-20 mx-auto bg-white border-4 border-slate-100 rounded-full flex items-center justify-center mb-6 shadow-sm group-hover:border-orange-500 group-hover:scale-110 transition-all duration-300 relative">
                                <i data-lucide="${s.icon}" class="w-8 h-8 text-slate-400 group-hover:text-orange-500 transition-colors"></i>
                                <div class="absolute -top-2 -right-2 w-8 h-8 bg-slate-900 text-white text-xs font-bold rounded-full flex items-center justify-center border-2 border-white shadow-md">
                                    ${s.num}
                                </div>
                            </div>
                            <h3 class="text-lg font-bold text-slate-900 mb-2">${s.title}</h3>
                            <p class="text-sm text-slate-500 px-4">${s.desc}</p>
                        </div>
                    `).join('')}
                </div>
            </div>
        </section>
    `;

    // --- 4. POSITIONS LIST (DANH SÁCH VIỆC LÀM) ---
    var listHtml = '';
    if(data.positions && data.positions.length > 0) {
        listHtml = `
        <section id="positions" class="py-24 bg-white">
             <div class="max-w-6xl mx-auto px-4">
                <div class="text-center mb-12">
                     <h2 class="text-3xl font-bold text-slate-900 mb-2">${TR('Vị trí đang tuyển','Open Positions')}</h2>
                     <p class="text-slate-500">${TR('Hãy tìm vị trí phù hợp và gửi CV cho chúng tôi ngay hôm nay.','Find a suitable position and send us your CV today.')}</p>
                </div>
                
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    ${data.positions.map((p, i) => {
                        var jobTitle = (TF(p,'title') || '').replace(/'/g, "\\'");
                        return `
                        <div class="group flex flex-col bg-white rounded-2xl border border-slate-200 p-6 hover:border-orange-500 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 h-full cursor-pointer" onclick="window.openJobDetail(${i})" data-aos="fade-up" data-aos-delay="${i * 50}">
                            
                            <div class="flex justify-between items-start mb-4">
                                <div class="w-10 h-10 bg-orange-50 text-orange-600 rounded-lg flex items-center justify-center shrink-0">
                                    <i data-lucide="briefcase" class="w-5 h-5"></i>
                                </div>
                                <span class="bg-slate-100 text-slate-600 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wide whitespace-nowrap">
                                    ${TF(p, 'location') || 'Hanoi'}
                                </span>
                            </div>
                            
                            <h3 class="text-xl font-bold text-slate-900 mb-3 group-hover:text-orange-600 transition-colors">
                                ${TF(p, 'title')}
                            </h3>
                            
                            <div class="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-bold uppercase tracking-wide mb-8">
                                <span class="flex items-center gap-1 shrink-0 bg-slate-50 px-2 py-1 rounded border border-slate-100">
                                    <i data-lucide="clock" class="w-3.5 h-3.5 text-orange-500"></i> ${p.type || 'Full-time'}
                                </span>
                                <span class="flex items-center gap-1 shrink-0 bg-slate-50 px-2 py-1 rounded border border-slate-100">
                                    <i data-lucide="dollar-sign" class="w-3.5 h-3.5 text-emerald-500"></i> ${p.salary || 'Thỏa thuận'}
                                </span>
                            </div>

                            <div class="grid grid-cols-2 gap-3 mt-auto">
                                <button type="button" class="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 text-slate-600 text-sm font-bold px-3 py-3 hover:border-orange-500 hover:text-orange-600 hover:bg-orange-50 transition-colors">
                                    ${TR('Chi tiết','Details')}
                                </button>
                                <button type="button" onclick="event.stopPropagation(); window.openApplyModal('${jobTitle}')" class="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 text-white text-sm font-bold px-3 py-3 hover:bg-orange-600 transition-colors shadow-md z-10">
                                    ${TR('Ứng tuyển','Apply')}
                                </button>
                            </div>
                        </div>
                        `;
                    }).join('')}
                </div>
            </div>
        </section>`;
    } else {
        listHtml = `<div class="py-24 text-center text-slate-500">${TR('Hiện chưa có vị trí nào đang mở.','No open positions at the moment.')}</div>`;
    }

    // --- 5. CTA ---
    var ctaHtml = `
      <section class="py-20 bg-slate-900 relative overflow-hidden text-center text-white">
         <div class="max-w-3xl mx-auto px-4 relative z-10" data-aos="zoom-in">
             <h2 class="text-2xl md:text-3xl font-bold mb-4">${TR('Chưa tìm thấy vị trí phù hợp?','Did not find a suitable role?')}</h2>
             <p class="text-slate-400 mb-8">${TR('Đừng lo, hãy gửi CV của bạn vào Kho nhân tài. Chúng tôi sẽ liên hệ ngay khi có cơ hội phù hợp.','Don\'t worry, submit your CV to our Talent Pool.')}</p>
             <button onclick="window.openApplyModal('Talent Pool')" class="inline-flex items-center gap-2 bg-white text-slate-900 font-bold px-8 py-3.5 rounded-full hover:bg-orange-500 hover:text-white transition-all shadow-lg">
                <span>${TR('Gửi CV của tôi','Submit my CV')}</span>
                <i data-lucide="upload-cloud" class="w-4 h-4"></i>
             </button>
         </div>
      </section>
    `;

    // Gộp tất cả các phần lại
    el.innerHTML = hero + perksHtml + processHtml + listHtml + ctaHtml + renderSections(data.sections || []);
}
  // ============================================================
// [UPDATED] CONTACT PAGE RENDERER (FULL CODE)
// ============================================================
function renderContact(el, data) {
    // 1. HERO SECTION
    var hero = `
      <section class="pt-24 pb-12 md:pt-32 md:pb-20 bg-slate-50 relative overflow-hidden">
         <div class="absolute top-0 right-0 w-96 h-96 bg-emerald-200/20 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
         <div class="absolute bottom-0 left-0 w-72 h-72 bg-blue-200/20 rounded-full blur-3xl -translate-x-1/2 translate-y-1/2 pointer-events-none"></div>
         <div class="max-w-4xl mx-auto px-4 text-center relative z-10" data-aos="fade-down">
            <div class="inline-flex items-center gap-2 py-1.5 px-4 mb-6 rounded-full bg-white border border-slate-200 text-slate-500 text-xs font-bold uppercase tracking-widest shadow-sm">
                <i data-lucide="message-circle" class="w-4 h-4 text-emerald-500"></i> ${TR('Kết nối ngay', 'Get in Touch')}
            </div>
            <h1 class="text-4xl md:text-6xl font-bold text-slate-900 mb-6 leading-tight">${TF(data, 'title') || TR('Liên hệ với chúng tôi','Contact Us')}</h1>
            <p class="text-slate-500 text-lg mb-0 max-w-2xl mx-auto">${TR('Chúng tôi luôn sẵn sàng lắng nghe ý kiến của bạn.','We are always ready to listen to your opinions.')}</p>
         </div>
      </section>
    `;

    // 2. MAIN CONTENT
    var infoCards = [
        { title: 'Hotline', val: data.phone, icon: 'phone', link: `tel:${data.phone}`, color: 'text-blue-600', bg: 'bg-blue-50' },
        { title: 'Email', val: data.email, icon: 'mail', link: `mailto:${data.email}`, color: 'text-emerald-600', bg: 'bg-emerald-50' },
        { title: TR('Địa chỉ','Address'), val: data.address, icon: 'map-pin', link: '#map-section', color: 'text-orange-600', bg: 'bg-orange-50' }
    ];

    var socialHtml = '';
    if(data.facebook || data.zalo) {
        socialHtml = `
            <div class="mt-8 pt-8 border-t border-slate-100">
                <h3 class="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">${TR('Mạng xã hội','Follow Us')}</h3>
                <div class="flex gap-4">
                    ${data.facebook ? `<a href="${data.facebook}" target="_blank" rel="noopener" aria-label="Facebook" class="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30"><svg viewBox="0 0 24 24" fill="currentColor" class="w-5 h-5" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg></a>` : ''}
                    ${data.zalo ? `<a href="${data.zalo}" target="_blank" class="w-10 h-10 rounded-full bg-blue-500 text-white flex items-center justify-center hover:bg-blue-600 transition-colors shadow-lg shadow-blue-500/30 font-bold text-xs">Zalo</a>` : ''}
                </div>
            </div>
        `;
    }

    var mainContent = `
      <section class="py-12 md:py-20 bg-white relative">
         <div class="max-w-6xl mx-auto px-4">
            <div class="grid lg:grid-cols-2 gap-12 lg:gap-20">
                <div data-aos="fade-right">
                    <h2 class="text-2xl font-bold text-slate-900 mb-8">${TR('Thông tin liên hệ','Contact Information')}</h2>
                    <div class="space-y-6">
                        ${infoCards.map(item => `
                            <a href="${item.link}" class="flex items-start gap-4 p-4 rounded-2xl border border-slate-100 bg-white hover:border-emerald-200 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group">
                                <div class="w-12 h-12 ${item.bg} ${item.color} rounded-xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform"><i data-lucide="${item.icon}" class="w-6 h-6"></i></div>
                                <div><div class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">${item.title}</div><div class="text-lg font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">${item.val}</div></div>
                            </a>
                        `).join('')}
                    </div>
                    ${socialHtml}
                </div>

                <div data-aos="fade-left">
                    <div class="bg-white p-8 md:p-10 rounded-3xl border border-slate-100 shadow-2xl shadow-slate-200/50 relative overflow-hidden">
                        
                        <div id="contact-form-container">
                            <h2 class="text-2xl font-bold text-slate-900 mb-2">${TR('Gửi tin nhắn','Send Message')}</h2>
                            <p class="text-slate-500 mb-8 text-sm">${TR('Vui lòng điền vào biểu mẫu, chúng tôi sẽ phản hồi sớm nhất.','Please fill out the form, we will reply shortly.')}</p>
                            
                            <form id="form-contact" class="space-y-5">
                                <div class="grid md:grid-cols-2 gap-5">
                                    <div class="space-y-1.5">
                                        <label class="text-xs font-bold text-slate-700 uppercase ml-1">${TR('Họ tên','Full Name')} *</label>
                                        <input class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all" name="name" required placeholder="Nguyen Van A">
                                    </div>
                                    <div class="space-y-1.5">
                                        <label class="text-xs font-bold text-slate-700 uppercase ml-1">Email *</label>
                                        <input type="email" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all" name="email" required placeholder="example@email.com">
                                    </div>
                                </div>
                                <div class="grid md:grid-cols-2 gap-5">
                                    <div class="space-y-1.5">
                                        <label class="text-xs font-bold text-slate-700 uppercase ml-1">${TR('Số điện thoại','Phone')} *</label>
                                        <input type="tel" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all" name="phone" required placeholder="0912345678">
                                    </div>
                                    <div class="space-y-1.5">
                                        <label class="text-xs font-bold text-slate-700 uppercase ml-1">${TR('Tiêu đề','Subject')}</label>
                                        <input class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all" name="subject" placeholder="${TR('Hợp tác...','Collaboration...')}">
                                    </div>
                                </div>
                                <div class="space-y-1.5">
                                    <label class="text-xs font-bold text-slate-700 uppercase ml-1">${TR('Nội dung','Message')} *</label>
                                    <textarea class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all min-h-[120px]" name="message" required placeholder="${TR('Nội dung tin nhắn...','Your message...')}"></textarea>
                                </div>
                                <button id="btn-contact-submit" class="w-full bg-slate-900 text-white font-bold py-4 rounded-xl hover:bg-emerald-600 transition-all shadow-lg shadow-slate-900/20 flex items-center justify-center gap-2 group">
                                    <span>${TR('Gửi tin nhắn','Send Message')}</span>
                                    <i data-lucide="send" class="w-4 h-4 group-hover:translate-x-1 transition-transform"></i>
                                </button>
                            </form>
                        </div>

                        <div id="contact-success" class="hidden absolute inset-0 bg-white flex flex-col items-center justify-center text-center p-8 z-20">
                            <div class="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-6 animate-bounce">
                                <i data-lucide="check" class="w-10 h-10"></i>
                            </div>
                            <h3 class="text-2xl font-bold text-slate-900 mb-2">${TR('Gửi thành công!','Message Sent!')}</h3>
                            <p class="text-slate-500 mb-8">${TR('Cảm ơn bạn đã liên hệ. Chúng tôi sẽ phản hồi sớm nhất có thể.','Thank you for contacting us. We will respond as soon as possible.')}</p>
                            <button onclick="location.reload()" class="px-8 py-3 bg-slate-100 text-slate-600 font-bold rounded-full hover:bg-slate-200 transition-colors">
                                ${TR('Gửi tin nhắn khác','Send another')}
                            </button>
                        </div>

                    </div>
                </div>
            </div>
         </div>
      </section>
    `;

    // 3. MAP SECTION
    var mapHtml = '';
    if (data.mapEmbed) {
        mapHtml = `
            <section id="map-section" class="w-full h-[400px] md:h-[500px] relative bg-slate-100 grayscale hover:grayscale-0 transition-all duration-700">
                <div class="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                    <span class="text-slate-400 text-sm animate-pulse">Loading Map...</span>
                </div>
                <div class="absolute inset-0 z-0 [&>iframe]:w-full [&>iframe]:h-full [&>iframe]:border-0">
                    ${data.mapEmbed}
                </div>
            </section>
        `;
    }

    // Gộp HTML
    el.innerHTML = hero + mainContent + mapHtml + renderSections(data.sections || []);

    // --- XỬ LÝ LOGIC GỬI FORM LIÊN HỆ ---
    // Cần đợi DOM được render xong mới querySelector được
    setTimeout(() => {
        const contactForm = document.getElementById('form-contact');
        const contactBtn = document.getElementById('btn-contact-submit');
        const contactSuccess = document.getElementById('contact-success');
        const container = document.getElementById('contact-form-container');

        if(contactForm) {
            contactForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                
                // Hiệu ứng Loading
                const originalText = contactBtn.innerHTML;
                contactBtn.innerHTML = '<span class="loader border-t-white border-slate-500 w-4 h-4 mr-2"></span> Đang gửi...';
                contactBtn.disabled = true;
                contactBtn.classList.add('opacity-75', 'cursor-not-allowed');

                try {
                    const formData = new FormData(contactForm);
                    
                    // Chuẩn bị data gửi đi (Khớp với backend code.gs)
                    const payload = {
                        token: "HNMEDIA_FORM_2025", // Hardcode token hoặc lấy từ biến global nếu có
                        type: "contact",            // Đánh dấu là form liên hệ
                        name: formData.get('name'),
                        email: formData.get('email'),
                        phone: formData.get('phone'),
                        subject: formData.get('subject'),
                        message: formData.get('message')
                    };

                    // Gọi API (Biến GOOGLE_SCRIPT_URL lấy từ global scope đã khai báo ở trên)
                    const response = await fetch(GOOGLE_SCRIPT_URL, {
                        method: 'POST',
                        body: JSON.stringify(payload),
                        headers: { "Content-Type": "text/plain;charset=utf-8" }
                    });

                    const result = await response.json();

                    if (result.result === "success") {
                        // Ẩn form, hiện success
                        container.style.opacity = '0';
                        setTimeout(() => {
                            container.style.display = 'none';
                            contactSuccess.classList.remove('hidden');
                        }, 300);
                    } else {
                        throw new Error(result.message);
                    }

                } catch (error) {
                    alert('Lỗi: ' + error.message);
                    contactBtn.innerHTML = originalText;
                    contactBtn.disabled = false;
                    contactBtn.classList.remove('opacity-75', 'cursor-not-allowed');
                }
            });
        }
    }, 100);
}
  // --- 9. MAIN LOAD LOGIC ---
  async function loadAndRenderContent(){
    // Link chi tiết dạng ?page=...&id=... phải mở đúng bài khi tải lại hoặc được chia sẻ
    var urlPage = q('page');
    if(urlPage && /^[a-z-]+$/.test(urlPage)) document.body.dataset.page = urlPage;
    var page = document.body.dataset.page || 'home';
    var cfg = await fetchJson('content/config.json');
    var seo = await fetchJson('content/seo.json');
    clearNewsSEO();
    setSEO(seo, page, cfg);
     
    var brandEl = document.querySelector('a[data-page-link="home"]');
    if(brandEl && cfg?.brand) { var logoHtml = cfg.brand.logo ? `<img src="${cfg.brand.logo}" class="h-8 w-auto rounded shadow-sm">` : ''; var nameHtml = `<span class="font-bold text-lg tracking-tight text-emerald-600">${cfg.brand.name}</span>`; brandEl.innerHTML = `<div class="flex items-center gap-2.5 hover:opacity-80 transition-opacity">${logoHtml}${nameHtml}</div>`; }

    var el = document.getElementById('app');
     
    // ROUTING
    if(page === 'home' || page === 'index'){
        var home = await fetchJson('content/home.json');
        var svc = await fetchJson('content/services.json');
        var crs = await fetchJson('content/courses.json');
        var prt = await fetchJson('content/portfolio.json');
        renderHome(el, home||{}, svc||{}, crs||{}, prt||{});
    }
    else if (page === 'about') {
        var about = await fetchJson('content/about.json');
        renderAbout(el, about || {});
    }
    else if (page === 'services') {
        var services = await fetchJson('content/services.json');
        renderServices(el, services || {});
    }
    else if (page === 'courses') {
        var courses = await fetchJson('content/courses.json');
        renderCourses(el, courses || {});
    }
    else if (page === 'portfolio') {
        var portfolio = await fetchJson('content/portfolio.json');
        renderPortfolio(el, portfolio || {});
    }
    else if (page === 'portfolio-detail') {
        var portfolioData = await fetchJson('content/portfolio.json');
        renderPortfolioDetail(el, portfolioData || {});
    }
    else if (page === 'news') {
        var news = await fetchNews();
        renderNews(el, news || {});
    }
    else if(page === 'news-detail'){ 
        var news = await fetchNews();
        renderNewsDetail(el, news||{});
    }
    else if (page === 'careers') {
        var careers = await fetchJson('content/careers.json');
        renderCareers(el, careers || {});
    }
    else if(page === 'contact'){
        var contact = await fetchJson('content/contact.json');
        renderContact(el, contact || {});
    }
    else if(page === 'course-detail'){ 
        var courses = await fetchJson('content/courses.json');
        var id = q('id'); var item = (courses.items||[]).find(x=>x.slug===id);
        if(!item){el.innerHTML='<div class="max-w-6xl mx-auto px-4 py-20 text-center font-bold text-slate-400">Not found</div>'; return;}
        el.innerHTML = `<div class="py-10 reveal" data-aos="fade-up"><div class="max-w-6xl mx-auto px-4"><div class="grid md:grid-cols-3 gap-8"><div class="md:col-span-2"><h1 class="text-3xl font-bold mb-6 text-slate-900">${TF(item,'title')}</h1><div class="rounded-2xl overflow-hidden shadow-lg mb-8 border border-slate-100"><img src="${item.image}" class="w-full object-cover"></div><div class="prose prose-slate prose-lg max-w-none text-slate-600 bg-white p-8 rounded-2xl border border-slate-100 shadow-sm">${window.marked?marked.parse(TF(item,'description')):TF(item,'description')}</div></div><div><div class="bg-white p-6 rounded-2xl border border-slate-100 shadow-lg sticky top-24"><div class="font-bold text-lg mb-6 border-b border-slate-100 pb-2">Thông tin</div><div class="space-y-4 mb-8 text-sm"><div class="flex justify-between"><span class="text-slate-500">Thời lượng</span><span class="font-bold text-slate-900">${item.duration}</span></div><div class="flex justify-between"><span class="text-slate-500">Hình thức</span><span class="font-bold text-slate-900">${item.format}</span></div></div><a href="contact.html" class="flex items-center justify-center w-full bg-emerald-600 text-white py-3 rounded-xl font-bold text-sm hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-500/20">Đăng ký ngay</a></div></div></div></div></div>`;
    }
    else if(page === 'contact'){
        var data = await fetchJson('content/contact.json');
        var head = h1(TF(data,'title'));
        var info = `<div class="grid md:grid-cols-2 gap-12 bg-white p-10 rounded-3xl shadow-xl border border-slate-100" data-aos="fade-up"><div class="space-y-6"><h3 class="font-bold text-2xl mb-2 text-slate-900">Liên hệ với chúng tôi</h3><p class="text-slate-500 mb-6">Chúng tôi luôn sẵn sàng lắng nghe bạn.</p><div class="flex items-start gap-4"><div class="p-3 bg-emerald-50 rounded-full text-emerald-600"><i data-lucide="mail"></i></div><div><div class="text-xs font-bold text-slate-400 uppercase">Email</div><div class="font-medium">${data.email}</div></div></div><div class="flex items-start gap-4"><div class="p-3 bg-emerald-50 rounded-full text-emerald-600"><i data-lucide="phone"></i></div><div><div class="text-xs font-bold text-slate-400 uppercase">Hotline</div><div class="font-medium">${data.phone}</div></div></div><div class="flex items-start gap-4"><div class="p-3 bg-emerald-50 rounded-full text-emerald-600"><i data-lucide="map-pin"></i></div><div><div class="text-xs font-bold text-slate-400 uppercase">Địa chỉ</div><div class="font-medium">${data.address}</div></div></div></div><div><form name="contact" method="POST" data-netlify="true" class="space-y-4"><input type="hidden" name="form-name" value="contact"><input class="w-full border border-slate-200 p-3 rounded-xl bg-slate-50 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all outline-none" name="name" placeholder="Họ tên" required><input class="w-full border border-slate-200 p-3 rounded-xl bg-slate-50 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all outline-none" name="email" placeholder="Email" required><textarea class="w-full border border-slate-200 p-3 rounded-xl bg-slate-50 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all outline-none" name="message" placeholder="Nội dung" rows="4" required></textarea><button class="w-full bg-slate-900 text-white py-3.5 rounded-xl font-bold hover:bg-emerald-600 transition-colors shadow-lg shadow-slate-900/20">Gửi tin nhắn</button></form></div></div>`;
        el.innerHTML = `<div class="max-w-6xl mx-auto px-4 py-12">${head}${info}</div>` + renderSections(data.sections||[]);
    }
    // Handle Generic Pages (About, Careers, News List, etc.)
    else {
        var data = await fetchJson('content/' + page + '.json');
        renderGeneric(el, data||{}, page);
    }

    // Footer
    var footerContact = await fetchJson('content/contact.json');
    var f = document.getElementById('footer'); 
    if(f){ 
        // 1. Load dữ liệu footer riêng từ file footer.json
        var footerData = await fetchJson('content/footer.json');
        
        // Fallback: Nếu chưa có footer.json thì lấy tạm từ config và contact
        var brandName = (footerData && footerData.brand_name) || (cfg && cfg.brand && cfg.brand.name) || 'Media Agency';
        var brandDesc = (footerData && footerData.description) || (cfg && cfg.brand && cfg.brand.description) || '';
        var brandLogo = (footerData && footerData.logo) || (cfg && cfg.brand && cfg.brand.logo) || '';
        
        // 2. Render cột thông tin bên trái (Logo + Info)
        var leftContent = `
            <div class="space-y-4">
                <div class="flex items-center gap-3">
                    ${brandLogo ? `<img src="${brandLogo}" class="h-10 w-auto rounded">` : ''}
                    <span class="text-xl font-bold text-slate-800">${brandName}</span>
                </div>
                <p class="text-slate-500 text-sm leading-relaxed max-w-sm">${brandDesc}</p>
                
                <div class="pt-4 space-y-2">
                    ${(footerData && footerData.address) ? `<div class="flex gap-2 text-sm text-slate-600"><i data-lucide="map-pin" class="w-4 h-4 text-emerald-500 shrink-0"></i><span>${footerData.address}</span></div>` : ''}
                    ${(footerData && footerData.phone) ? `<div class="flex gap-2 text-sm text-slate-600"><i data-lucide="phone" class="w-4 h-4 text-emerald-500 shrink-0"></i><span>${footerData.phone}</span></div>` : ''}
                    ${(footerData && footerData.email) ? `<div class="flex gap-2 text-sm text-slate-600"><i data-lucide="mail" class="w-4 h-4 text-emerald-500 shrink-0"></i><span>${footerData.email}</span></div>` : ''}
                </div>
            </div>
        `;

        // 3. Render các cột liên kết (nếu có trong footer.json)
        var linksContent = '';
        if(footerData && footerData.columns){
            linksContent = footerData.columns.map(col => `
                <div>
                    <h4 class="font-bold text-slate-900 mb-4 uppercase text-xs tracking-wider">${TF(col, 'title')}</h4>
                    <ul class="space-y-2 text-sm text-slate-500">
                        ${(col.links||[]).map(l => `<li><a href="${l.url}" class="hover:text-emerald-600 transition-colors">${TF(l, 'text')}</a></li>`).join('')}
                    </ul>
                </div>
            `).join('');
        }

        // 4. Render bản quyền
        var copyright = footerData && footerData.copyright ? footerData.copyright : `© ${new Date().getFullYear()} ${brandName}. All rights reserved.`;

        // 5. Gộp HTML
        f.innerHTML = `
            <div class="bg-white border-t border-slate-100 pt-16 pb-8">
                <div class="max-w-6xl mx-auto px-4">
                    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
                        <div class="lg:col-span-2">${leftContent}</div>
                        ${linksContent}
                    </div>
                    <div class="border-t border-slate-100 pt-8 text-center md:text-left text-xs text-slate-400">
                        ${copyright}
                    </div>
                </div>
            </div>
        `;
    }
    
    setTimeout(() => { if(window.AOS) window.AOS.init(AOS_CONFIG); }, 100);
    el.classList.add('loaded');

    // 2. Khởi tạo Icons
    if(window.lucide) window.lucide.createIcons();

    // 3. Khởi tạo AOS (Hiệu ứng cuộn) - Delay nhẹ để đảm bảo DOM đã ổn định
   setTimeout(() => { 
        if(window.AOS) {
            // Nếu chưa init thì init, nếu rồi thì refresh
            if (!window.AOS.initialized) {
                window.AOS.init(AOS_CONFIG);
                window.AOS.initialized = true; // Đánh dấu đã init
            } else {
                window.AOS.refresh(); 
            }
        }
    }, 100);
  }
  // --- 9. MAIN LOAD LOGIC (ĐÃ SỬA: CHỈ HIỆN INTRO TAB MỚI) ---
  // --- 9. MAIN LOAD LOGIC ---
window.initContent = async function(){ 
    setupNavigation();
    
    // 1. Lấy thông tin cấu hình trước (Quan trọng: Global Config)
    var cfg = await fetchJson('content/config.json');

    // --- LOGIC MỚI: XỬ LÝ INTRO SPLASH SCREEN ---
    // Kiểm tra session xem đã xem intro chưa
    var hasSeenIntro = sessionStorage.getItem('hasSeenIntro');
    var introTime = 0;

    // Chỉ chạy Intro khi: Config bật VÀ chưa xem lần nào trong phiên
    if (cfg && cfg.intro && cfg.intro.enable && !hasSeenIntro) {
        introTime = (cfg.intro.duration || 2) * 1000;
        
        // [QUAN TRỌNG] Gọi hàm setup để render ảnh/video vào loading screen
        setupSplashScreen(cfg);

        // Đánh dấu đã xem
        sessionStorage.setItem('hasSeenIntro', 'true');
    } else {
        introTime = 0; // Skip intro nếu đã xem
    }
    // --- KẾT THÚC LOGIC INTRO ---
    
    var loadingScreen = document.getElementById('loading-screen');
    var appElement = document.getElementById('app');

    var startTime = Date.now();
    
    // Tải nội dung chính
    await loadAndRenderContent();

    // Tính toán thời gian chờ còn lại
    var elapsedTime = Date.now() - startTime;
    var remainingTime = Math.max(0, introTime - elapsedTime);

    // Đợi hết introTime rồi mới hiển thị Web
    setTimeout(() => {
        if (appElement) appElement.classList.add('loaded');
        if(window.AOS) window.AOS.refresh();

        if(loadingScreen){ 
            loadingScreen.style.opacity = '0'; 
            loadingScreen.style.transition = 'opacity 0.8s ease'; // Fade out chậm hơn chút cho mượt
            setTimeout(()=> {
                loadingScreen.style.display = 'none';
                // Xóa nội dung video để giải phóng bộ nhớ
                loadingScreen.innerHTML = ''; 
            }, 800); 
        }
    }, remainingTime);
};

  // Sự kiện để bắt đầu chạy script
  if (document.readyState !== 'loading') { 
      window.initContent(); 
  } else { 
      document.addEventListener('DOMContentLoaded', window.initContent); 
  }
})(); // Kết thúc IIFE
