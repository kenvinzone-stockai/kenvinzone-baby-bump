/* ===== KENVINZONE LANGUAGE ENGINE (VI / EN) · BABYBUMP =====
   Tiếng Việt nằm sẵn trong HTML. Bản tiếng Anh ở assets/i18n/en-*.js (window.KZ_I18N_EN, KZ_META_EN).
   Chọn ngôn ngữ: ?lang= > cookie kz-lang chung .kenvinzone.com > localStorage > múi giờ VN / trình duyệt (script đầu <head>). */
(function(){
  var EN=window.KZ_I18N_EN||{}, root=document.documentElement;
  var els=[].slice.call(document.querySelectorAll('[data-i18n]'));
  var vi=new Map(els.map(function(e){return [e,e.innerHTML]}));
  var aEls=[].slice.call(document.querySelectorAll('[data-i18n-aria]'));
  var viA=new Map(aEls.map(function(e){return [e,e.getAttribute('aria-label')]}));
  var tEls=[].slice.call(document.querySelectorAll('[data-i18n-alt]'));
  var viT=new Map(tEls.map(function(e){return [e,e.getAttribute('alt')]}));
  var md=document.querySelector('meta[name="description"]'), viMeta={t:document.title,d:md?md.content:''};
  var btns=[].slice.call(document.querySelectorAll('.kz-lang [data-lang]'));
  function apply(lang,save){
    var en=lang==='en';
    els.forEach(function(e){var t=en?EN[e.dataset.i18n]:vi.get(e);if(t!=null&&e.innerHTML!==t)e.innerHTML=t;});
    aEls.forEach(function(e){e.setAttribute('aria-label',en?e.dataset.i18nAria:viA.get(e));});
    tEls.forEach(function(e){e.setAttribute('alt',en?e.dataset.i18nAlt:viT.get(e));});
    root.lang=en?'en':'vi';
    document.title=en&&window.KZ_META_EN?KZ_META_EN.t:viMeta.t;
    if(md)md.content=en&&window.KZ_META_EN?KZ_META_EN.d:viMeta.d;
    btns.forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.lang===lang));});
    document.dispatchEvent(new CustomEvent('kz:lang',{detail:lang}));
    if(save){
      try{localStorage.setItem('kz-lang',lang)}catch(e){}
      document.cookie='kz-lang='+lang+'; path=/; max-age=31536000; SameSite=Lax'+(location.hostname.endsWith('kenvinzone.com')?'; domain=.kenvinzone.com':'');
      try{var u=new URL(location.href);if(en)u.searchParams.set('lang','en');else u.searchParams.delete('lang');history.replaceState(null,'',u.pathname+u.search+u.hash);}catch(e){}
    }
  }
  btns.forEach(function(b){b.addEventListener('click',function(){apply(b.dataset.lang,true);});});
  apply(root.lang==='en'?'en':'vi',false);
  root.classList.add('kz-i18n-ready');
})();
