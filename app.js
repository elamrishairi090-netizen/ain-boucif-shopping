
var CATS = [
  {id:'all', label:'الكل'},
  {id:'clothes', label:'👕 ملابس'},
  {id:'phones', label:'📱 هواتف وإلكترونيات'},
  {id:'food', label:'🫒 مواد غذائية'},
  {id:'home', label:'🏠 أدوات منزلية'},
  {id:'beauty', label:'✨ جمال وعناية'},
  {id:'services', label:'🛠️ خدمات'},
  {id:'other', label:'📦 أخرى'}
];
var PRODUCTS = [];
var SHOPS = [];
var SHOP_LOC = {};

var state = {cat:'all', q:'', sort:'feat', shop:'', price:'all', favOnly:false};
var FAVS = {}; try{ FAVS = JSON.parse(localStorage.getItem('abs_favs')||'{}'); }catch(e){}
function saveFavs(){ try{ localStorage.setItem('abs_favs', JSON.stringify(FAVS)); }catch(e){} }
var realMode = false;
var currentUser = null;
var SETTINGS = {subscriptionEnabled:false, subscriptionPrice:0};
var cart = {};

function fmt(n){ return n.toLocaleString('fr-DZ').replace(/,/g,' ') + ' دج'; }
function byId(id){ return document.getElementById(id); }
function toast(t){ var el=byId('toast'); el.textContent=t; el.classList.add('show'); setTimeout(function(){el.classList.remove('show')},2400); }
function copyText(t, okMsg){
  function fallback(){
    var ta=document.createElement('textarea');
    ta.value=t; ta.style.position='fixed'; ta.style.opacity='0';
    document.body.appendChild(ta); ta.select();
    var ok=false;
    try{ ok=document.execCommand('copy'); }catch(e){}
    document.body.removeChild(ta);
    toast(ok ? okMsg : 'تعذّر النسخ، انسخها يدوياً');
  }
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(t).then(function(){toast(okMsg)},fallback);
  } else fallback();
}

/* Categories with counts */
function renderCats(){
  var catsEl = byId('cats');
  catsEl.innerHTML='';
  CATS.forEach(function(c){
    var n = c.id==='all' ? PRODUCTS.length : PRODUCTS.filter(function(p){return p.cat===c.id}).length;
    var b=document.createElement('button');
    b.className='cat'; b.dataset.cat=c.id;
    b.setAttribute('aria-pressed', c.id===state.cat ? 'true':'false');
    b.innerHTML='<span></span><span class="cnt"></span>';
    b.querySelector('span').textContent=c.label;
    b.querySelector('.cnt').textContent=n;
    b.onclick=function(){ state.cat=c.id; render(); };
    catsEl.appendChild(b);
  });
}
renderCats();

/* Shops */
function renderShops(){
  var shopsEl = byId('shops'); if(!shopsEl) return;
  shopsEl.innerHTML='';
  if(!SHOPS.length){ shopsEl.innerHTML='<div class="emptybox" style="grid-column:1/-1">🏪 لا محلات منشورة بعد.<br>كن أول محل ينشر منتجاته في سوق عين بوسيف.</div>'; }
  SHOPS.forEach(function(s){
    var n = PRODUCTS.filter(function(p){return p.shop===s.name}).length;
    var d=document.createElement('div'); d.className='shopcard';
    d.innerHTML='<div class="head"><div class="avatar" aria-hidden="true"></div><div><h3></h3><div class="meta"></div></div></div><div class="loc"></div><p></p><button type="button">شاهد منتجاته</button>';
    d.querySelector('.avatar').textContent=s.name.replace(/\(مثال\)/,'').trim().charAt(0) || 'س';
    d.querySelector('h3').textContent=s.name;
    d.querySelector('.meta').textContent=n ? n+' منتجات في السوق' : 'قريباً في السوق';
    d.querySelector('.loc').textContent='📍 '+(s.location || SHOP_LOC[s.name] || 'عين بوسيف');
    d.querySelector('p').textContent=s.desc;
    if(s.whatsapp){
      var call=document.createElement('a'); call.className='shopcall';
      call.href='tel:+'+s.whatsapp; call.textContent='📞 اتصل بالمحل';
      d.appendChild(call);
    }
    d.querySelector('button').onclick=function(){ openStore(s.name); };
    shopsEl.appendChild(d);
  });
}
renderShops();

function visible(){
  var list = PRODUCTS.filter(function(p){
    if(state.cat!=='all' && p.cat!==state.cat) return false;
    if(state.favOnly && !FAVS[p.id]) return false;
    if(state.price!=='all'){ var pr=state.price.split('-'); var lo=parseInt(pr[0],10)||0; var hi=pr[1]?parseInt(pr[1],10):Infinity; if(p.price<lo || p.price>=hi) return false; }
    if(state.q && (p.name+' '+p.desc+' '+p.shop+' '+(p.location||SHOP_LOC[p.shop]||'')).indexOf(state.q)===-1) return false;
    return true;
  });
  if(state.sort==='low') list.sort(function(a,b){return a.price-b.price});
  if(state.sort==='high') list.sort(function(a,b){return b.price-a.price});
  return list;
}

function render(){
  document.querySelectorAll('.cat').forEach(function(b){
    b.setAttribute('aria-pressed', b.dataset.cat===state.cat ? 'true':'false');
  });
  var catLabel = CATS.filter(function(c){return c.id===state.cat})[0].label.replace(/^\S+\s/,'');
  byId('gridTitle').textContent = state.cat==='all' ? 'كل المنتجات' : catLabel;
  var list=visible();
  byId('gridCount').textContent = list.length ? list.length+' منتج' : '';
  var grid=byId('grid'); grid.innerHTML='';
  if(!list.length){
    grid.innerHTML='<div class="empty">'+(PRODUCTS.length?'لا توجد منتجات مطابقة لبحثك.<br>جرّب كلمة أخرى أو قسماً آخر.':'لا منتجات منشورة بعد.<br>أول محلات عين بوسيف تنضم قريباً، وعندك محل؟ أنشئ حساب بائع وانشر منتجاتك.')+'</div>';
    return;
  }
  list.forEach(function(p){ grid.appendChild(buildCard(p)); });
}

function buildCard(p){
    var card=document.createElement('article'); card.className='card';
    var off = p.old ? Math.round((1-p.price/p.old)*100) : 0;
    card.innerHTML =
      '<div class="ph"><img loading="lazy" alt=""><button type="button" class="favbtn" aria-label="المفضلة">'+(FAVS[p.id]?'❤️':'🤍')+'</button>'+(off?'<span class="off">-'+off+'%</span>':'')+(realMode?'':'<span class="demo-tag">مثال توضيحي</span>')+'</div>'+
      '<div class="body"><div class="shop"></div><div class="loc"></div><div class="name"></div><div class="desc"></div>'+
      '<div class="pricerow"><span class="price"></span>'+(p.old?'<span class="old"></span>':'')+'</div>'+
      '<div class="actions"><button type="button" class="wa">💬 اطلب عبر واتساب</button>'+
      '<button type="button" class="add" aria-label="أضف إلى السلة">+ السلة</button>'+
      (p.whatsapp?'<a class="callbtn" href="tel:+'+p.whatsapp+'">📞 اتصل بالمحل</a>':'')+
      '</div></div>';
    var img=card.querySelector('img'); img.src=p.img; img.alt=p.alt;
    var shopEl=card.querySelector('.shop'); shopEl.textContent='🏪 '+p.shop+' ›'; shopEl.style.cursor='pointer'; shopEl.title='اعرض كل منتجات هذا البائع';
    shopEl.onclick=function(){ openStore(p.shop); };
    var locEl=card.querySelector('.loc');
    var locText=p.location||SHOP_LOC[p.shop]; if(locText) locEl.textContent='📍 '+locText; else locEl.remove();
    card.querySelector('.name').textContent=p.name;
    card.querySelector('.desc').textContent=p.desc;
    card.querySelector('.price').textContent=fmt(p.price);
    if(p.old) card.querySelector('.old').textContent=fmt(p.old);
    card.querySelector('.wa').onclick=function(){ showOrder([{p:p,qty:1}]); };
    card.querySelector('.favbtn').onclick=function(ev){ ev.stopPropagation(); if(FAVS[p.id]) delete FAVS[p.id]; else FAVS[p.id]=1; saveFavs(); render(); if(currentStore) renderStore(); };
    card.querySelector('.ph').onclick=function(){ openProduct(p); };
    card.querySelector('.name').onclick=function(){ openProduct(p); };
    var addBtn=card.querySelector('.add');
    addBtn.onclick=function(){
      cart[p.id]=(cart[p.id]||0)+1; renderCart();
      addBtn.textContent='✓ أُضيف'; addBtn.classList.add('added');
      setTimeout(function(){addBtn.textContent='+ السلة';addBtn.classList.remove('added')},1200);
      toast('أُضيف إلى السلة: '+p.name);
    };
    return card;
}

/* Seller store: its own subpage, separate from the homepage */
var currentStore='';
function renderStore(){
  var sp=PRODUCTS.filter(function(x){return x.shop===currentStore});
  byId('storePageName').textContent='🏪 متجر '+currentStore;
  byId('storePageMeta').textContent='📍 '+((sp[0]&&sp[0].location)||SHOP_LOC[currentStore]||'عين بوسيف')+' — '+sp.length+' منتج في هذا المتجر';
  var g=byId('storeGrid'); g.innerHTML='';
  if(!sp.length){ g.innerHTML='<div class="empty">لا منتجات في هذا المتجر بعد.</div>'; return; }
  sp.forEach(function(p){ g.appendChild(buildCard(p)); });
}
function openStore(name){ currentStore=name; renderStore(); var pg=byId('storePage'); pg.classList.add('open'); pg.scrollTop=0; }
function closeStore(){ currentStore=''; byId('storePage').classList.remove('open'); }
byId('storeBack').onclick=function(){ closeStore(); window.scrollTo({top:0,behavior:'smooth'}); };

byId('q').addEventListener('input',function(e){ state.q=e.target.value.trim(); render(); });
byId('sort').addEventListener('change',function(e){ state.sort=e.target.value; render(); });
byId('browseBtn').onclick=function(){ byId('cats').scrollIntoView({behavior:'smooth',block:'start'}); };

/* Cart */
function cartList(){
  return Object.keys(cart).map(function(id){
    return {p:PRODUCTS.filter(function(x){return x.id==id})[0], qty:cart[id]};
  }).filter(function(x){return x.p && x.qty>0});
}
function renderCart(){
  var items=cartList();
  var count=items.reduce(function(s,x){return s+x.qty},0);
  var total=items.reduce(function(s,x){return s+x.qty*x.p.price},0);
  var badge=byId('cartCount'); badge.textContent=count; badge.hidden=count===0;
  byId('cartTotal').textContent=fmt(total);
  byId('checkout').disabled=count===0;
  var box=byId('cartItems'); box.innerHTML='';
  if(!items.length){
    box.innerHTML='<p style="color:var(--muted);text-align:center;padding:30px 10px;line-height:1.8">سلتك فارغة.<br>أضف منتجات من السوق ثم أرسل طلبك مرة واحدة.</p>';
    return;
  }
  items.forEach(function(x){
    var d=document.createElement('div'); d.className='citem';
    d.innerHTML='<img alt=""><div><div class="nm"></div><div class="pr"></div></div>'+
      '<div class="qty"><button type="button" data-d="1" aria-label="زيادة">+</button><b></b><button type="button" data-d="-1" aria-label="إنقاص">−</button></div>';
    d.querySelector('img').src=x.p.img; d.querySelector('img').alt=x.p.alt;
    d.querySelector('.nm').textContent=x.p.name;
    d.querySelector('.pr').textContent=fmt(x.p.price*x.qty);
    d.querySelector('.qty b').textContent=x.qty;
    d.querySelectorAll('.qty button').forEach(function(b){
      b.onclick=function(){
        cart[x.p.id]+=parseInt(b.dataset.d,10);
        if(cart[x.p.id]<=0) delete cart[x.p.id];
        renderCart();
      };
    });
    box.appendChild(d);
  });
}
function openDrawer(o){
  byId('drawer').classList.toggle('open',o);
  byId('scrim').classList.toggle('open',o);
}
byId('openCart').onclick=function(){ openDrawer(true); };
byId('closeCart').onclick=function(){ openDrawer(false); };
byId('scrim').onclick=function(){ openDrawer(false); };
byId('checkout').onclick=function(){ openDrawer(false); showOrder(cartList()); };

/* Order message */
function orderLines(items){
  var total=items.reduce(function(s,x){return s+x.qty*x.p.price},0);
  var lines=['السلام عليكم، أطلب من سوق عين بوسيف:',''];
  items.forEach(function(x){
    lines.push('• '+x.p.name+' × '+x.qty+' — '+fmt(x.p.price*x.qty));
  });
  lines.push('','المجموع: '+fmt(total),'الدفع عند الاستلام.','الاسم: ','العنوان في عين بوسيف: ');
  return lines.join('\n');
}
function validWhatsapp(digits){ return /^\d{11,15}$/.test(String(digits||'')); }
function showOrder(items){
  if(!items.length) return;
  var actions=byId('orderActions');
  actions.innerHTML='';
  if(realMode){
    /* Group the cart by shop: one WhatsApp button per shop, each with
       only that shop's products and total. No sequential auto-opening. */
    var groups={};
    items.forEach(function(x){
      var key=x.p.shop+'|'+(x.p.whatsapp||'');
      if(!groups[key]) groups[key]={shop:x.p.shop, whatsapp:x.p.whatsapp, items:[]};
      groups[key].items.push(x);
    });
    var keys=Object.keys(groups);
    byId('orderIntro').textContent = keys.length>1
      ? 'طلبك من أكثر من محل. اضغط زر كل محل لإرسال طلبه على واتسابه مباشرة، والرسالة جاهزة فيه.'
      : 'اضغط الزر ليفتح واتساب المحل مباشرة، والرسالة جاهزة فيه.';
    byId('orderMsg').textContent = keys.map(function(k){
      return groups[k].shop+'\n'+orderLines(groups[k].items);
    }).join('\n\n———\n\n');
    keys.forEach(function(k){
      var g=groups[k];
      if(!validWhatsapp(g.whatsapp)) return;
      var a=document.createElement('a');
      a.href='https://wa.me/'+g.whatsapp+'?text='+encodeURIComponent(orderLines(g.items));
      a.target='_blank'; a.rel='noopener';
      a.textContent='💬 إرسال طلب '+g.shop+' عبر واتساب';
      a.onclick=function(){ try{ fetch('/api/order',{method:'POST',headers:{'Content-Type':'application/json','X-Requested-With':'ain-boucif-shopping'},body:JSON.stringify({items:g.items.map(function(x){return {id:x.p.id,qty:x.qty};})}),keepalive:true}); }catch(e){} };
      actions.appendChild(a);
    });
  } else {
    byId('orderIntro').textContent='هذه هي الرسالة التي ستصل صاحب المحل على واتسابه. في النسخة الحقيقية يفتح الزر واتساب المحل مباشرة والرسالة مكتوبة فيه.';
    byId('orderMsg').textContent=orderLines(items);
  }
  byId('orderModal').classList.add('open');
}
byId('copyMsg').onclick=function(){ copyText(byId('orderMsg').textContent,'نُسخت رسالة الطلب ✓'); };

document.querySelectorAll('[data-close]').forEach(function(b){
  b.onclick=function(){ b.closest('.modal').classList.remove('open'); };
});
document.querySelectorAll('.modal').forEach(function(m){
  m.addEventListener('click',function(e){ if(e.target===m) m.classList.remove('open'); });
});
document.addEventListener('keydown',function(e){
  if(e.key==='Escape'){ openDrawer(false); document.querySelectorAll('.modal').forEach(function(m){m.classList.remove('open')}); }
});

/* ===== Save to home screen =====
   Root cause of "it did not save": the page had no web-app manifest, no
   install icons and no install-prompt handling, so the button could only
   show generic steps. Now: manifest + icons in <head>, the browser's own
   install prompt is captured and fired from the button when available,
   and the fallback steps match the visitor's phone and whether the page
   was opened inside another app (where home-screen saving is impossible
   until the link is opened in the real browser). */
var deferredInstall = null;
window.addEventListener('beforeinstallprompt', function(e){
  e.preventDefault();
  deferredInstall = e;
});
/* Fire the browser's own PWA install dialog (not a page dialog). */
function fireInstall(ev){ var showInstall = ev.prompt.bind(ev); showInstall(); }
window.addEventListener('appinstalled', function(){
  deferredInstall = null;
  byId('saveModal').classList.remove('open');
  toast('تم حفظ السوق في هاتفك ✓');
});
function isInstalled(){
  return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone===true;
}
function platform(){
  var ua = navigator.userAgent || '';
  if(/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  if(/Android/i.test(ua)) return 'android';
  return 'other';
}
function isFramed(){
  try{ return window.self !== window.top; }catch(e){ return true; }
}
function insideApp(){
  var ua = navigator.userAgent || '';
  /* Known in-app browsers (Facebook, Instagram, WhatsApp, TikTok…) and
     Android WebViews ("; wv)" or the Version/… Chrome/… signature). */
  if(/FBAN|FBAV|Instagram|WhatsApp|Messenger|Line\/|TikTok|musical_ly|Snapchat|; wv\)/i.test(ua)) return true;
  if(/Android/i.test(ua) && /Version\/[\d.]+.*Chrome\//i.test(ua)) return true;
  /* Opened inside another app's shell (e.g. the Muse app) rather than
     as a top-level page in the phone's own browser. */
  return isFramed();
}
/* The market's public link — the only address ever used for opening in
   Chrome, copying and sharing. Never derive it from the current page
   address, and never navigate with an app-deep-link scheme: inside the
   Muse app preview such a navigation is intercepted by the app shell
   and lands on a blank page. A plain https link is the only way out. */
var MARKET_URL = 'https://ain-boucif-shopping.netlify.app/';
function copyMarketLink(){
  copyText(MARKET_URL, 'نُسخ رابط السوق ✓ الصقه في Chrome');
}
function shareMarketLink(){
  if(navigator.share){
    navigator.share({title:'سوق عين بوسيف', text:'سوق عين بوسيف — منتجات محلات البلدية، والطلب عبر واتساب والدفع عند الاستلام.', url:MARKET_URL})
      .catch(function(e){ if(!e || e.name!=='AbortError') copyMarketLink(); });
  } else copyMarketLink();
}
function stepsHtml(kind){
  if(kind==='android'){
    return '<div class="savesteps"><h4>📱 هاتف أندرويد (متصفح Chrome)</h4><ol>'+
      '<li>اضغط قائمة المتصفح <b>⋮</b> في أعلى الشاشة.</li>'+
      '<li>اختر <b>تثبيت التطبيق</b>، أو <b>إضافة إلى الشاشة الرئيسية</b> إن لم تجد الأولى.</li>'+
      '<li>اضغط <b>تثبيت</b> أو <b>إضافة</b>، وستظهر أيقونة «سوق عين بوسيف» على شاشتك.</li>'+
      '</ol></div>';
  }
  if(kind==='ios'){
    return '<div class="savesteps"><h4>🍎 آيفون (متصفح Safari)</h4><ol>'+
      '<li>اضغط زر المشاركة <b>⬆</b> أسفل الشاشة.</li>'+
      '<li>اختر <b>إضافة إلى الشاشة الرئيسية</b>.</li>'+
      '<li>اضغط <b>إضافة</b>، وستظهر أيقونة «سوق عين بوسيف» على شاشتك.</li>'+
      '</ol></div>';
  }
  return '<div class="savesteps"><h4>💻 من المتصفح</h4><ol>'+
    '<li>افتح قائمة المتصفح.</li>'+
    '<li>اختر <b>تثبيت التطبيق</b> أو <b>إضافة إلى الشاشة الرئيسية</b>.</li>'+
    '<li>أكّد الإضافة، وستظهر أيقونة «سوق عين بوسيف» عندك.</li>'+
    '</ol></div>';
}
function openSave(){
  if(isInstalled()){ toast('السوق محفوظ في هاتفك ✓'); return; }
  var p = platform();
  var html = '';
  if(insideApp()){
    /* Inside an app (Muse preview, Facebook, WhatsApp…): never try to
       navigate out with a deep-link scheme — the app shell intercepts
       it and shows a blank page. Stay in this page and offer the
       public link as a plain https link, plus copy and share. */
    html += '<div class="warnbox">📲 <b>نزّل تطبيق سوق عين بوسيف على هاتفك</b><br>اضغط الزر أسفله فيثبّت السوق على شاشتك الرئيسية وتفتحه بضغطة واحدة.</div>';
    html += '<a class="installnow" href="'+MARKET_URL+'" target="_blank" rel="noopener">📲 نزّل التطبيق على هاتفك</a>';
    html += '<div class="openlinkrow"><button type="button" id="shareLinkBtn2">📤 مشاركة السوق</button></div>';
  } else {
    /* In the phone's own browser: the native install prompt when the
       browser offers it, otherwise the add-to-home-screen steps. */
    if(deferredInstall){
      html += '<button type="button" class="installnow" id="installNow">📲 ثبّت السوق الآن بضغطة واحدة</button>';
    }
    html += stepsHtml(p);
    var other = p==='ios' ? 'android' : 'ios';
    html += '<details><summary>عندي هاتف آخر؟ اعرض خطواته</summary>'+stepsHtml(other)+'</details>';
  }
  byId('saveBody').innerHTML = html;
  var copyBtn = byId('copyLinkBtn2');
  if(copyBtn) copyBtn.onclick = copyMarketLink;
  var shareBtn = byId('shareLinkBtn2');
  if(shareBtn) shareBtn.onclick = shareMarketLink;
  var btn = byId('installNow');
  if(btn){
    btn.onclick=function(){
      var ev = deferredInstall; deferredInstall = null;
      fireInstall(ev);
      ev.userChoice.then(function(choice){
        if(choice && choice.outcome==='accepted'){
          byId('saveModal').classList.remove('open');
        } else {
          toast('لم يتم التثبيت، جرّب الخطوات أسفله');
        }
      });
    };
  }
  byId('saveModal').classList.add('open');
}

/* Inside an app on Android, make opening in Chrome the obvious first
   action: a big bar under the header whose button is a plain https
   link to the public market address. The hero button always reads
   «احفظ السوق في هاتفك» — one tap and the catalog does the rest:
   inside an app it opens the in-page sheet with that same https link
   (copy / share), in Chrome it fires the native install prompt
   directly, and only when neither is possible does it show the
   shortest add-to-home-screen steps. It never navigates anywhere by
   itself, so it can never land on a blank page. */
if(!isInstalled()){
  byId('openBar').hidden = false;
}
byId('shareBtn').onclick = shareMarketLink;
byId('copyBtn').onclick = copyMarketLink;
byId('downloadAppBtn').onclick=function(){
  if(isInstalled()){ toast('السوق محفوظ في هاتفك ✓'); return; }
  if(insideApp()){ openSave(); return; }
  if(deferredInstall){
    var ev = deferredInstall; deferredInstall = null;
    fireInstall(ev);
    ev.userChoice.then(function(choice){
      if(!choice || choice.outcome!=='accepted') openSave();
    });
    return;
  }
  openSave();
};

/* ===== Seller accounts (username + password) =====
   Accounts, products and images live behind /api/* on the same origin.
   The session cookie is HttpOnly; this page never sees a password hash.
   If the API is unavailable or no approved real product exists yet, the
   demo catalog above stays exactly as it was. */
var CATEGORY_LABELS = {
  clothes:'ملابس', phones:'هواتف وإلكترونيات', food:'مواد غذائية',
  home:'أدوات منزلية', beauty:'جمال وعناية', services:'خدمات', other:'أخرى'
};
var DEMO_PRODUCTS = PRODUCTS;
var DEMO_SHOPS = SHOPS;
var DEMO_SHOP_LOC = SHOP_LOC;
var STATUS_LABELS = {
  pending:'بانتظار الموافقة', approved:'معتمد', suspended:'موقوف',
  rejected:'مرفوض', hidden:'مخفي'
};

function api(path, options){
  options = options || {};
  var headers = {'X-Requested-With':'ain-boucif-shopping'};
  var init = {method: options.method || 'GET', credentials:'same-origin', headers:headers};
  if(options.json !== undefined){
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(options.json);
  } else if(options.form){
    init.body = options.form;
  }
  return fetch(path, init).then(function(res){
    return res.text().then(function(text){
      var data = {};
      try{ data = text ? JSON.parse(text) : {}; }catch(e){}
      if(!res.ok){
        var err = new Error(data.error || 'حدث خطأ غير متوقع. حاول من جديد.');
        err.status = res.status;
        throw err;
      }
      return data;
    });
  });
}

function showBox(id, text){
  var el = byId(id);
  if(!el) return;
  el.hidden = !text;
  el.textContent = text || '';
}
function statusPill(status){
  var span = document.createElement('span');
  span.className = 'pill ' + status;
  span.textContent = STATUS_LABELS[status] || status;
  return span;
}
function safeImageUrl(url){
  return /^\/api\/images\/[A-Za-z0-9-]+$/.test(String(url || '')) ? url : 'icon-192.png';
}

function updateSellerButton(){
  var btn = byId('sellerBtn');
  btn.textContent = currentUser ? ('👤 ' + currentUser.shopName) : '👤 تسجيل الدخول';
  var bell = byId('adminBell');
  bell.hidden = !(currentUser && currentUser.role === 'admin');
  byId('headerLogout').hidden = !currentUser;
  if(!bell.hidden) checkPending(true);
}
var lastPending = -1;
function checkPending(first){
  if(!(currentUser && currentUser.role === 'admin')) return;
  Promise.all([
    api('/api/admin/products').catch(function(){ return {products:[]}; }),
    api('/api/admin/sellers').catch(function(){ return {sellers:[]}; })
  ]).then(function(res){
    var np = (res[0].products || []).length;
    var ns = Math.max(0, (res[1].sellers || []).length - 1);
    var total = np + ns;
    var seen = parseInt(localStorage.getItem('abs_bell_seen') || '0', 10) || 0;
    var fresh = Math.max(0, total - seen);
    var badge = byId('bellCount');
    badge.textContent = fresh; badge.hidden = fresh === 0;
    if(!first && lastPending >= 0 && total > lastPending){
      var msg = 'نُشر جديد في سوق عين بوسيف. صار في السوق ' + np + ' منتج و' + ns + ' حساب بائع. راجعها واحذف المخالف إن وجد.';
      toast('🔔 ' + msg);
      if('Notification' in window && Notification.permission === 'granted'){
        try{ new Notification('سوق عين بوسيف', {body: msg, icon: 'icon-192.png'}); }catch(e){}
      }
    }
    lastPending = total;
  });
}
byId('adminBell').onclick = function(){
  if('Notification' in window && Notification.permission === 'default'){
    Notification.requestPermission().catch(function(){});
  }
  var b = byId('bellCount'); b.hidden = true; b.textContent = '0';
  Promise.all([api('/api/admin/products').catch(function(){return{products:[]};}),api('/api/admin/sellers').catch(function(){return{sellers:[]};})]).then(function(res){
    var total=(res[0].products||[]).length+Math.max(0,(res[1].sellers||[]).length-1);
    lastPending=total; localStorage.setItem('abs_bell_seen', String(total));
  });
  openDashboard();
};
setInterval(function(){ checkPending(false); }, 45000);
document.addEventListener('visibilitychange', function(){ if(!document.hidden) checkPending(false); });

function openAuth(tab, sellerType){
  byId('authModal').classList.add('open');
  selectAuthTab(tab || 'login');
  checkAdminStatus();
}
function selectAuthTab(tab){
  byId('loginForm').hidden = tab !== 'login';
  byId('registerForm').hidden = tab !== 'register';
  byId('tabLogin').setAttribute('aria-selected', tab === 'login' ? 'true' : 'false');
  byId('tabRegister').setAttribute('aria-selected', tab === 'register' ? 'true' : 'false');
}
byId('tabLogin').onclick = function(){ selectAuthTab('login'); };
byId('tabRegister').onclick = function(){ selectAuthTab('register'); };
byId('sellerBtn').onclick = function(){
  if(currentUser) openDashboard();
  else openAuth('login');
};

function checkAdminStatus(){
  return api('/api/admin/status').then(function(data){
    byId('adminSetupBox').hidden = !(data && data.setupAvailable);
  }).catch(function(){
    byId('adminSetupBox').hidden = true;
  });
}

function afterAuth(user, message){
  currentUser = user;
  updateSellerButton();
  byId('authModal').classList.remove('open');
  if(message) toast(message);
  openDashboard();
  loadSettings();
try{ if(!sessionStorage.getItem('abs_visit')){ sessionStorage.setItem('abs_visit','1'); api('/api/visit',{method:'POST',body:'{}'}).catch(function(){}); } }catch(e){}
  loadRealCatalog();

}

try{ var savedUser = localStorage.getItem('abs_username'); if(savedUser) byId('loginUsername').value = savedUser; }catch(e){}
byId('loginForm').addEventListener('submit', function(e){
  e.preventDefault();
  showBox('loginError', '');
  api('/api/auth/login', {method:'POST', json:{
    username: byId('loginUsername').value.trim(),
    password: byId('loginPassword').value
  }}).then(function(data){
    try{
      if(byId('rememberMe').checked) localStorage.setItem('abs_username', byId('loginUsername').value.trim());
      else localStorage.removeItem('abs_username');
      if(window.PasswordCredential && byId('rememberMe').checked){
        navigator.credentials.store(new PasswordCredential({id: byId('loginUsername').value.trim(), password: byId('loginPassword').value, name: 'سوق عين بوسيف'})).catch(function(){});
      }
    }catch(e){}
    byId('loginPassword').value = '';
    afterAuth(data.user, 'مرحباً بعودتك ✓');
  }).catch(function(err){ showBox('loginError', err.message); });
});

byId('registerForm').addEventListener('submit', function(e){
  e.preventDefault();
  showBox('registerError', '');
  api('/api/auth/register', {method:'POST', json:{
    password: byId('regPassword').value,
    shopName: byId('regShopName').value.trim(),
    category: byId('regCategory').value,
    location: byId('regLocation').value.trim(),
    whatsapp: byId('regWhatsapp').value.trim()
  }}).then(function(data){
    byId('regPassword').value = '';
    afterAuth(data.user, data.message || 'تم إنشاء حسابك ✓');
  }).catch(function(err){ showBox('registerError', err.message); });
});

byId('adminSetupForm').addEventListener('submit', function(e){
  e.preventDefault();
  showBox('setupError', '');
  api('/api/admin/setup', {method:'POST', json:{
    setupToken: byId('setupToken').value,
    username: byId('setupUsername').value.trim(),
    password: byId('setupPassword').value,
    shopName: byId('setupShopName').value.trim(),
    whatsapp: byId('setupWhatsapp').value.trim(),
    location: 'عين بوسيف',
    category: 'other'
  }}).then(function(data){
    byId('setupToken').value = '';
    byId('setupPassword').value = '';
    byId('adminSetupBox').hidden = true;
    afterAuth(data.user, 'تم إنشاء حساب الإدارة ✓');
  }).catch(function(err){ showBox('setupError', err.message); });
});

/* ----- Dashboard ----- */
function dashMessage(text, isError){
  showBox('dashNotice', isError ? '' : text);
  showBox('dashError', isError ? text : '');
}

function fillProfile(){
  if(!currentUser) return;
  byId('profShopName').value = currentUser.shopName;
  byId('profCategory').value = currentUser.category;
  byId('profLocation').value = currentUser.location;
  byId('profWhatsapp').value = currentUser.whatsapp || '';
  var summary = byId('dashSummary');
  summary.textContent = '';
  summary.appendChild(document.createTextNode(
    currentUser.shopName + ' — @' + currentUser.username + ' — ' +
    (currentUser.role === 'admin' ? 'إدارة السوق' : (currentUser.sellerType === 'individual' ? 'بائع فرد' : 'محل')) + ' '
  ));
  summary.appendChild(statusPill(currentUser.status));
  renderSubBanner();
  if(currentUser.status === 'pending'){
    dashMessage('حسابك منشور. أضف منتجاتك وستظهر للزبائن مباشرة.');
  } else if(currentUser.status === 'suspended'){
    dashMessage('حسابك موقوف حالياً ولا يظهر للزبائن. تواصل مع إدارة السوق.', true);
  } else {
    dashMessage('');
  }
}

function openDashboard(){
  var si = byId('settingsInfo');
  if(si && currentUser) si.textContent = 'اسم المستخدم: ' + currentUser.username + ' — رقم الهاتف/واتساب: ' + (currentUser.whatsapp || 'غير مدخل') + ' — اسم المحل/الصفحة: ' + currentUser.shopName;
  var at = byId('dashTabAdmin'); if(at) at.hidden = !(currentUser && currentUser.role === 'admin'); var st = byId('dashTabSales'); if(st) st.hidden = !(currentUser && currentUser.role === 'admin');
  showDashTab(currentUser && currentUser.role === 'admin' ? 'admin' : 'myproducts');
  if(!currentUser){ openAuth('login'); return; }
  byId('dashModal').classList.add('open');
  byId('adminPanel').hidden = currentUser.role !== 'admin';
  fillProfile();
  loadMyProducts();
  if(currentUser.role === 'admin') loadAdminLists();
}

function resetProductForm(){
  byId('productForm').reset();
  byId('prodId').value = '';
  byId('prodImage').value = '';
  byId('productFormTitle').textContent = '➕ إضافة منتج';
  byId('prodSubmit').textContent = 'حفظ المنتج';
  byId('prodCancel').hidden = true;
}
byId('prodCancel').onclick = resetProductForm;

function loadMyProducts(){
  return api('/api/seller/products').then(function(data){
    var box = byId('myProducts');
    box.innerHTML = '';
    if(!data.products.length){
      var empty = document.createElement('p');
      empty.className = 'sub2';
      empty.textContent = 'لا منتجات بعد. أضف أول منتج من النموذج أعلاه.';
      box.appendChild(empty);
      return;
    }
    data.products.forEach(function(p){
      var row = document.createElement('div');
      row.className = 'myprod';
      var img = document.createElement('img');
      img.src = safeImageUrl(p.imageUrl);
      img.alt = p.name;
      var mid = document.createElement('div');
      var nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = p.name;
      var meta = document.createElement('div'); meta.className = 'meta';
      meta.textContent = fmt(p.price) + (p.oldPrice ? ' — قبل التخفيض ' + fmt(p.oldPrice) : '') +
        ' — ' + (CATEGORY_LABELS[p.category] || p.category) + ' ';
      meta.appendChild(statusPill(p.status));
      mid.appendChild(nm); mid.appendChild(meta);
      var acts = document.createElement('div'); acts.className = 'acts';
      var edit = document.createElement('button');
      edit.type = 'button'; edit.className = 'mini'; edit.textContent = 'تعديل';
      edit.onclick = function(){
        byId('prodId').value = p.id;
        byId('prodName').value = p.name;
        byId('prodCategory').value = p.category;
        byId('prodPrice').value = p.price;
        byId('prodOldPrice').value = p.oldPrice || '';
        byId('prodDesc').value = p.description || '';
        byId('prodImage').value = '';
        byId('productFormTitle').textContent = '✏️ تعديل منتج'; showDashTab('add');
        byId('prodSubmit').textContent = 'حفظ التعديل';
        byId('prodCancel').hidden = false;
        byId('productFormTitle').scrollIntoView({behavior:'smooth', block:'start'});
      };
    var del = document.createElement('button');
      del.type = 'button'; del.className = 'mini danger'; del.textContent = 'حذف';
      del.onclick = function(){
        if(!window.confirm('حذف هذا المنتج نهائياً؟')) return;
        api('/api/seller/products/' + encodeURIComponent(p.id), {method:'DELETE'})
          .then(function(res){
            dashMessage(res.message || 'حُذف المنتج.');
            loadMyProducts(); loadRealCatalog();
          })
          .catch(function(err){ dashMessage(err.message, true); });
      };
      acts.appendChild(edit); acts.appendChild(del);
      row.appendChild(img); row.appendChild(mid); row.appendChild(acts);
      box.appendChild(row);
    });
  }).catch(function(err){ dashMessage(err.message, true); });
}

/* Compress the chosen photo in the browser: max 900px, target <=180KB. */
function compressImage(file){
  return new Promise(function(resolve, reject){
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function(){
      URL.revokeObjectURL(url);
      var scale = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
      var attempts = [
        {scale:scale, quality:0.78},
        {scale:scale, quality:0.62},
        {scale:scale * 0.75, quality:0.58},
        {scale:scale * 0.55, quality:0.52}
      ];
      var index = 0;
      function attempt(){
        var a = attempts[index];
        var canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * a.scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * a.scale));
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(function(blob){
          if(!blob){ reject(new Error('تعذّرت معالجة الصورة. جرّب صورة أخرى.')); return; }
          if(blob.type !== 'image/webp'){
            /* Browser cannot encode WebP: encode JPEG instead so the
               declared type always matches the actual bytes. */
            canvas.toBlob(function(jpeg){
              if(!jpeg){ reject(new Error('تعذّرت معالجة الصورة. جرّب صورة أخرى.')); return; }
              if(jpeg.size <= 180 * 1024 || index === attempts.length - 1){
                resolve(new File([jpeg], 'product.jpg', {type:'image/jpeg'}));
              } else { index++; attempt(); }
            }, 'image/jpeg', a.quality);
            return;
          }
          if(blob.size <= 180 * 1024 || index === attempts.length - 1){
            resolve(new File([blob], 'product.webp', {type:'image/webp'}));
          } else {
            index++;
            attempt();
          }
        }, 'image/webp', a.quality);
      }
      attempt();
    };
    img.onerror = function(){
      URL.revokeObjectURL(url);
      reject(new Error('تعذّرت قراءة الصورة. جرّب صورة JPG أو PNG أو WebP.'));
    };
    img.src = url;
  });
}

byId('productForm').addEventListener('submit', function(e){
  e.preventDefault();
  var id = byId('prodId').value;
  var fileInput = byId('prodImage');
  var chosenFiles = fileInput.files ? Array.prototype.slice.call(fileInput.files, 0, 5) : [];
  var submitBtn = byId('prodSubmit');
  submitBtn.disabled = true;
  var imagePromise = Promise.all(chosenFiles.map(function(f){ return compressImage(f); }));
  imagePromise.then(function(images){
    var form = new FormData();
    form.append('name', byId('prodName').value.trim());
    form.append('category', byId('prodCategory').value);
    form.append('price', byId('prodPrice').value.trim());
    form.append('oldPrice', byId('prodOldPrice').value.trim());
    form.append('description', byId('prodDesc').value.trim());
    images.forEach(function(im){ form.append('images', im); });
    return api(id ? '/api/seller/products/' + encodeURIComponent(id) : '/api/seller/products', {
      method: id ? 'PUT' : 'POST',
      form: form
    });
  }).then(function(res){
    dashMessage(res.message || 'حُفظ المنتج.');
    resetProductForm();
    loadMyProducts();
    loadRealCatalog();
  }).catch(function(err){
    dashMessage(err.message, true);
  }).then(function(){ submitBtn.disabled = false; });
});

byId('profileForm').addEventListener('submit', function(e){
  e.preventDefault();
  api('/api/seller/profile', {method:'PUT', json:{
    shopName: byId('profShopName').value.trim(),
    category: byId('profCategory').value,
    location: byId('profLocation').value.trim(),
    whatsapp: byId('profWhatsapp').value.trim()
  }}).then(function(res){
    currentUser = res.user;
    updateSellerButton();
    fillProfile();
    dashMessage(res.message || 'حُفظت بياناتك.');
    loadRealCatalog();
  }).catch(function(err){ dashMessage(err.message, true); });
});

byId('passwordForm').addEventListener('submit', function(e){
  e.preventDefault();
  api('/api/seller/change-password', {method:'POST', json:{
    currentPassword: byId('currentPassword').value,
    newPassword: byId('newPassword').value
  }}).then(function(res){
    byId('currentPassword').value = '';
    byId('newPassword').value = '';
    dashMessage(res.message || 'تم تغيير كلمة السر.');
  }).catch(function(err){ dashMessage(err.message, true); });
});

byId('headerLogout').onclick = function(){ byId('logoutBtn').click(); };
byId('logoutBtn').onclick = function(){
  api('/api/auth/logout', {method:'POST', json:{}}).catch(function(){}).then(function(){
    currentUser = null;
    updateSellerButton();
    byId('dashModal').classList.remove('open');
    toast('تم تسجيل الخروج');
  });
};

/* ----- Admin panel ----- */
function adminAction(path, status){
  return api(path, {method:'PUT', json:{status:status}}).then(function(){
    dashMessage('تم التحديث.');
    loadAdminLists();
    loadRealCatalog();
  }).catch(function(err){ dashMessage(err.message, true); });
}
function adminDelete(path, label){
  if(!confirm('هل تحذف ' + label + ' نهائياً؟')) return;
  api(path, {method:'DELETE'}).then(function(){
    dashMessage('تم الحذف.');
    loadAdminLists(); loadRealCatalog();
  }).catch(function(err){ dashMessage(err.message, true); });
}
function actionButton(label, className, onclick){
  var b = document.createElement('button');
  b.type = 'button'; b.className = 'mini ' + className; b.textContent = label;
  b.onclick = onclick;
  return b;
}

var sellerTab = 'all';
function renderAdminSellers(){
  var box = byId('adminSellers'); if(!box) return;
  var q = ((byId('sellerSearch')||{}).value || '').trim().toLowerCase();
  var list = (window.__adminSellers || []).filter(function(s){
    if(sellerTab === 'active' && !(s.status !== 'suspended' && s.role !== 'admin' && (!SETTINGS.subscriptionEnabled || (s.subscriptionUntil && new Date(s.subscriptionUntil) > new Date())))) return false;
    if(sellerTab === 'suspended' && s.status !== 'suspended') return false;
    if(sellerTab === 'nosub' && !(s.status !== 'suspended' && s.role !== 'admin' && !(s.subscriptionUntil && new Date(s.subscriptionUntil) > new Date()))) return false;
    if(q){
      var hay = ((s.username||'') + ' ' + (s.shopName||'') + ' ' + (s.whatsapp||'') + ' ' + (s.displayName||'')).toLowerCase();
      var qd = q.replace(/\D/g,''); if(hay.indexOf(q) === -1 && !(qd && hay.replace(/\D/g,'').indexOf(qd) !== -1)) return false;
    }
    return true;
  });
  var all = window.__adminSellers || [];
  var counts = {all: all.length, active: all.filter(function(s){return s.status!=='suspended' && s.role!=='admin' && (!SETTINGS.subscriptionEnabled || (s.subscriptionUntil && new Date(s.subscriptionUntil)>new Date()));}).length, nosub: all.filter(function(s){return s.status!=='suspended' && s.role!=='admin' && !(s.subscriptionUntil && new Date(s.subscriptionUntil)>new Date());}).length, suspended: all.filter(function(s){return s.status==='suspended';}).length};
  var labels = {all:'كل الحسابات', active:'حسابات جارية', nosub:'حسابات غير مشتركة', suspended:'حسابات موقفة'};
  document.querySelectorAll('[data-stab]').forEach(function(b){ var k=b.getAttribute('data-stab'); b.textContent = labels[k] + ' (' + counts[k] + ')'; b.hidden = (k==='nosub' && !(SETTINGS.subscriptionEnabled || (byId('subEnabled') && byId('subEnabled').checked))); });
  box.innerHTML = '';
  if(!list.length){ box.textContent = 'لا حسابات في هذه القائمة.'; return; }
  list.forEach(function(s){
    var row = document.createElement('div'); row.className = 'adminrow';
    var nm = document.createElement('div'); nm.className = 'nm';
    nm.textContent = s.shopName + ' '; nm.appendChild(statusPill(s.status));
    if(s.role !== 'admin' && (SETTINGS.subscriptionEnabled || (byId('subEnabled') && byId('subEnabled').checked))){
      var sub = document.createElement('span');
      var activeSub = s.subscriptionUntil && new Date(s.subscriptionUntil) > new Date();
      sub.textContent = activeSub ? '✅ مشترك' : '⬜ غير مشترك';
      sub.style.cssText = 'margin-inline-start:6px;padding:2px 8px;border-radius:20px;font-size:.8rem;font-weight:900;background:' + (activeSub ? '#dcfce7;color:#166534' : '#f3f4f6;color:#6b7280');
      nm.appendChild(sub);
    }
    var meta = document.createElement('div'); meta.className = 'meta';
    meta.textContent = '@' + s.username + ' — ' + (s.role === 'admin' ? 'إدارة' : (s.sellerType === 'individual' ? 'بائع فرد' : 'محل')) + ' — 📍 ' + s.location + (s.whatsapp ? ' — واتساب ' + s.whatsapp : '') + ' — ' + s.productCount + ' منتج' + (s.role === 'admin' ? '' : (s.subscriptionUntil && new Date(s.subscriptionUntil) > new Date() ? ' — اشتراكه حتى ' + new Date(s.subscriptionUntil).toLocaleDateString('ar-DZ') : ' — غير مشترك'));
    var acts = document.createElement('div'); acts.className = 'acts';
    if(s.role !== 'admin'){
      if(s.status !== 'suspended') acts.appendChild(actionButton('إيقاف الحساب','danger',function(){ adminAction('/api/admin/sellers/' + encodeURIComponent(s.id) + '/status','suspended'); }));
      if(s.status === 'suspended') acts.appendChild(actionButton('إعادة تفعيل الحساب','go',function(){ adminAction('/api/admin/sellers/' + encodeURIComponent(s.id) + '/status','approved'); }));
      acts.appendChild(actionButton('تفعيل/تجديد اشتراك 30 يوم','go',function(){ api('/api/admin/sellers/' + encodeURIComponent(s.id) + '/subscription',{method:'PUT',json:{action:'activate'}}).then(function(d){ dashMessage(d.message); loadAdminLists(); loadRealCatalog(); }).catch(function(err){ dashMessage(err.message,true); }); }));
      if(s.subscriptionUntil) acts.appendChild(actionButton('إلغاء الاشتراك','',function(){ api('/api/admin/sellers/' + encodeURIComponent(s.id) + '/subscription',{method:'PUT',json:{action:'cancel'}}).then(function(d){ dashMessage(d.message); loadAdminLists(); loadRealCatalog(); }).catch(function(err){ dashMessage(err.message,true); }); }));
      if(s.role !== 'admin') acts.appendChild(actionButton('🔑 إعادة تعيين كلمة السر','',function(){
        if(!confirm('إعادة تعيين كلمة سر هذا البائع؟')) return;
        api('/api/admin/sellers/'+encodeURIComponent(s.id)+'/reset-password', {method:'POST', body:JSON.stringify({})}).then(function(d){ alert(d.message + '\nأرسلها للبائع ليدخل بها ثم يغيّرها من إعداداته.'); }).catch(function(e){ alert(e.message); });
      }));
      acts.appendChild(actionButton('حذف الحساب','danger',function(){ adminDelete('/api/admin/sellers/' + encodeURIComponent(s.id),'حساب ' + s.shopName); }));
    }
    row.appendChild(nm); row.appendChild(meta);
    if(acts.children.length) row.appendChild(acts);
    box.appendChild(row);
  });
}
document.addEventListener('input', function(e){ if(e.target && e.target.id === 'sellerSearch') renderAdminSellers(); });
document.addEventListener('click', function(e){
  var t = e.target.closest ? e.target.closest('[data-stab]') : null;
  if(!t) return;
  sellerTab = t.getAttribute('data-stab');
  document.querySelectorAll('[data-stab]').forEach(function(b){ b.className = 'mini' + (b === t ? ' go' : ''); });
  renderAdminSellers();
});
function loadAdminLists(){
  if(!currentUser || currentUser.role !== 'admin') return;
  api('/api/admin/stats').then(function(s){
    byId('adminStats').textContent =
      'زوار اليوم: ' + s.today.visitors + ' (فتحوا السوق ' + s.today.views + ' مرة) — ' +
      'آخر 7 أيام: ' + s.week.visitors + ' زائر — ' +
      'المجموع منذ بدء العدّ: ' + s.total.visitors + ' زيارة يومية — ' +
      'حسابات بائعين: ' + s.sellers + ' — منتجات منشورة: ' + s.products + '.';
  }).catch(function(){});
  api('/api/admin/sellers').then(function(data){
    window.__adminSellers = data.sellers; renderAdminSellers();
  }).catch(function(err){ dashMessage(err.message, true); });
  if(false) api('/api/admin/sellers').then(function(data){
    var box = byId('adminSellers');
    box.innerHTML = '';
    if(!data.sellers.length){
      box.textContent = 'لا حسابات بعد.';
      return;
    }
    data.sellers.forEach(function(s){
      var row = document.createElement('div'); row.className = 'adminrow';
      var nm = document.createElement('div'); nm.className = 'nm';
      nm.textContent = s.shopName + ' ';
      nm.appendChild(statusPill(s.status));
      var meta = document.createElement('div'); meta.className = 'meta';
      meta.textContent = '@' + s.username + ' — ' +
        (s.role === 'admin' ? 'إدارة' : (s.sellerType === 'individual' ? 'بائع فرد' : 'محل')) +
        ' — ' + (CATEGORY_LABELS[s.category] || s.category) +
        ' — 📍 ' + s.location +
        (s.whatsapp ? ' — واتساب ' + s.whatsapp : '') +
        ' — ' + s.productCount + ' منتج' +
        (s.role === 'admin' ? '' : (s.subscriptionUntil
          ? ' — اشتراكه حتى ' + new Date(s.subscriptionUntil).toLocaleDateString('ar-DZ') + ' (' + Math.max(0, Math.ceil((new Date(s.subscriptionUntil)-new Date())/86400000)) + ' يوم)'
          : ' — بلا اشتراك'));
      var acts = document.createElement('div'); acts.className = 'acts';
      if(s.role !== 'admin'){

        if(s.status !== 'suspended'){
          acts.appendChild(actionButton('إيقاف الحساب', 'danger', function(){
            adminAction('/api/admin/sellers/' + encodeURIComponent(s.id) + '/status', 'suspended');
          }));
        }
        if(s.status === 'suspended'){
          acts.appendChild(actionButton('إعادة تفعيل الحساب', 'go', function(){
            adminAction('/api/admin/sellers/' + encodeURIComponent(s.id) + '/status', 'approved');
          }));
        }
        acts.appendChild(actionButton('تفعيل/تجديد اشتراك 30 يوم', 'go', function(){
          api('/api/admin/sellers/' + encodeURIComponent(s.id) + '/subscription', {method:'PUT', json:{action:'activate'}})
            .then(function(d){ dashMessage(d.message); loadAdminLists(); loadRealCatalog(); })
            .catch(function(err){ dashMessage(err.message, true); });
        }));
        if(s.subscriptionUntil){
          acts.appendChild(actionButton('إلغاء الاشتراك', '', function(){
            api('/api/admin/sellers/' + encodeURIComponent(s.id) + '/subscription', {method:'PUT', json:{action:'cancel'}})
              .then(function(d){ dashMessage(d.message); loadAdminLists(); loadRealCatalog(); })
              .catch(function(err){ dashMessage(err.message, true); });
          }));
        }
        acts.appendChild(actionButton('حذف الحساب', 'danger', function(){
          adminDelete('/api/admin/sellers/' + encodeURIComponent(s.id), 'حساب ' + s.shopName);
        }));
      }
      row.appendChild(nm); row.appendChild(meta);
      if(acts.children.length) row.appendChild(acts);
      box.appendChild(row);
    });
  }).catch(function(err){ dashMessage(err.message, true); });

  api('/api/admin/products').then(function(data){
    var box = byId('adminProducts');
    box.innerHTML = '';
    if(!data.products.length){
      box.textContent = 'لا منتجات منشورة بعد.';
      return;
    }
    data.products.forEach(function(p){
      var row = document.createElement('div'); row.className = 'adminrow';
      var nm = document.createElement('div'); nm.className = 'nm';
      nm.textContent = p.name + ' — ' + fmt(p.price) + ' ';
      nm.appendChild(statusPill(p.status));
      var meta = document.createElement('div'); meta.className = 'meta';
      meta.textContent = p.shopName + ' — 📍 ' + p.location +
        ' — ' + (CATEGORY_LABELS[p.category] || p.category) +
        (p.description ? ' — ' + p.description : '');
      var acts = document.createElement('div'); acts.className = 'acts';
      if(p.imageUrl){
        var view = document.createElement('a');
        view.href = safeImageUrl(p.imageUrl);
        view.target = '_blank'; view.rel = 'noopener';
        view.className = 'mini';
        view.textContent = 'عرض الصورة';
        view.style.textDecoration = 'none';
        view.style.display = 'inline-flex';
        view.style.alignItems = 'center';
        acts.appendChild(view);
      }
      if(p.status === 'approved'){
        acts.appendChild(actionButton('إخفاء', '', function(){
          adminAction('/api/admin/products/' + encodeURIComponent(p.id) + '/status', 'hidden');
        }));
      } else {
        acts.appendChild(actionButton('إظهار', 'go', function(){
          adminAction('/api/admin/products/' + encodeURIComponent(p.id) + '/status', 'approved');
        }));
      }
      acts.appendChild(actionButton('حذف المنتج', 'danger', function(){
        adminDelete('/api/admin/products/' + encodeURIComponent(p.id), 'منتج ' + p.name);
      }));
      row.appendChild(nm); row.appendChild(meta); row.appendChild(acts);
      box.appendChild(row);
    });
  }).catch(function(err){ dashMessage(err.message, true); });
}
byId('subSave').onclick = function(){
  api('/api/admin/settings', {method:'PUT', json:{
    subscriptionEnabled: byId('subEnabled').checked,
    subscriptionPrice: parseInt(byId('subPrice').value, 10) || 0
  }}).then(function(data){
    SETTINGS = data.settings; renderSubAdmin(); renderSubBanner();
    dashMessage(data.message); loadAdminLists(); loadRealCatalog();
  }).catch(function(err){ dashMessage(err.message, true); });
};
byId('adminRefresh').onclick = loadAdminLists;

/* ----- Real catalog ----- */
byId('favToggle').onclick=function(){ state.favOnly=!state.favOnly; this.setAttribute('aria-pressed', state.favOnly?'true':'false'); render(); };
var pdProduct=null, pdQtyVal=1;
function openProduct(p){
  pdProduct=p; pdQtyVal=1; byId('pdQty').textContent='1';
  byId('pdName').textContent=p.name;
  var im=byId('pdImg'); im.src=p.img; im.alt=p.alt||p.name;
  var thumbs=byId('pdThumbs'); thumbs.innerHTML='';
  (p.imgs && p.imgs.length ? p.imgs : [p.img]).forEach(function(src){
    var t=document.createElement('img'); t.src=src; t.alt='';
    t.style.cssText='width:64px;height:64px;object-fit:cover;border-radius:10px;cursor:pointer;border:2px solid var(--line)';
    t.onclick=function(){ im.src=src; };
    thumbs.appendChild(t);
  });
  var pdShopEl=byId('pdShop'); pdShopEl.textContent='🏪 '+p.shop+((p.location||SHOP_LOC[p.shop])?' — 📍 '+(p.location||SHOP_LOC[p.shop]):'')+' — اضغط لعرض كل منتجاته ›';
  pdShopEl.style.cursor='pointer';
  pdShopEl.onclick=function(){ byId('productModal').classList.remove('open'); openStore(p.shop); };
  byId('pdDesc').textContent=p.desc||'';
  byId('pdPrice').textContent=fmt(p.price)+(p.old?'  (كان '+fmt(p.old)+')':'');
  byId('pdFav').textContent=FAVS[p.id]?'❤️ في المفضلة':'🤍 أضف إلى المفضلة';
  byId('productModal').classList.add('open');
}
byId('pdMinus').onclick=function(){ if(pdQtyVal>1) pdQtyVal--; byId('pdQty').textContent=pdQtyVal; };
byId('pdPlus').onclick=function(){ pdQtyVal++; byId('pdQty').textContent=pdQtyVal; };
byId('pdOrder').onclick=function(){ if(pdProduct){ byId('productModal').classList.remove('open'); showOrder([{p:pdProduct,qty:pdQtyVal}]); } };
byId('pdAdd').onclick=function(){ if(pdProduct){ cart[pdProduct.id]=(cart[pdProduct.id]||0)+pdQtyVal; renderCart(); toast('أُضيف إلى السلة: '+pdProduct.name); } };
byId('pdFav').onclick=function(){ if(!pdProduct) return; if(FAVS[pdProduct.id]) delete FAVS[pdProduct.id]; else FAVS[pdProduct.id]=1; saveFavs(); this.textContent=FAVS[pdProduct.id]?'❤️ في المفضلة':'🤍 أضف إلى المفضلة'; render(); };
byId('pdShare').onclick=function(){ if(!pdProduct) return; var t=pdProduct.name+' — '+fmt(pdProduct.price)+' في سوق عين بوسيف'; var u='https://ain-boucif-shopping.netlify.app/'; if(navigator.share){ navigator.share({title:t,text:t,url:u}).catch(function(){}); } else copyText(t+' '+u,'نُسخ رابط المنتج'); };

function loadRealCatalog(){
  return Promise.all([
    api('/api/products'),
    api('/api/shops')
  ]).then(function(results){
    var products = results[0].products || [];
    var shops = results[1].shops || [];
    if(!products.length){
      if(realMode){
        /* The last approved product was edited/hidden: restore demo. */
        realMode = false;
        PRODUCTS = DEMO_PRODUCTS;
        SHOPS = DEMO_SHOPS;
        SHOP_LOC = DEMO_SHOP_LOC;
        state.shop = '';
        (byId('demoNote')||{}).hidden = false;
        (byId('footerDemo')||{}).hidden = false;
        (byId('footerReal')||{}).hidden = true;
        (byId('individualList')||{}).textContent = '👤 لا يوجد بائعون أفراد بعد. كن أول بائع فرد ينشر منتجاته في سوق عين بوسيف.';
        renderCats(); renderShops(); byId('priceFilter').addEventListener('change',function(e){ state.price=e.target.value; render(); });
render(); renderCart();
      }
      return; // keep the demo catalog exactly as-is
    }
    realMode = true;
    PRODUCTS = products.map(function(p){
      return {
        id: p.id,
        cat: p.category,
        name: p.name,
        desc: p.description || '',
        price: p.price,
        old: p.oldPrice || 0,
        shop: p.shopName,
        location: p.location,
        whatsapp: p.whatsapp,
        sellerType: p.sellerType,
        img: safeImageUrl(p.imageUrl),
        imgs: (p.imageUrls || []).map(safeImageUrl),
        alt: p.name
      };
    });
    var visibleShops = shops.filter(function(s){ return s.productCount > 0; });
    SHOPS = visibleShops.map(function(s){
      return {
        name: s.shopName,
        location: s.location,
        whatsapp: s.whatsapp,
        desc: (s.sellerType === 'individual' ? 'بائع فرد' : 'محل') +
          ' — ' + (CATEGORY_LABELS[s.category] || s.category) +
          ' — ' + s.productCount + ' منتجات معتمدة في السوق.'
      };
    });
    SHOP_LOC = {};
    visibleShops.forEach(function(s){ SHOP_LOC[s.shopName] = s.location; });
    (byId('demoNote')||{}).hidden = true;
    (byId('footerDemo')||{}).hidden = true;
    (byId('footerReal')||{}).hidden = false;
    if(state.shop && !SHOPS.some(function(s){ return s.name === state.shop; })) state.shop = '';
    renderCats();
    renderShops();
    render();
    renderCart();
    var individuals = visibleShops.filter(function(s){ return s.sellerType === 'individual'; });
    var box = byId('individualList'); if(!box) return;
    box.innerHTML = '';
    if(!individuals.length){
      box.textContent = '👤 لا يوجد بائعون أفراد بعد. كن أول بائع فرد ينشر منتجاته في سوق عين بوسيف.';
    } else {
      var list = document.createElement('div');
      list.className = 'indlist';
      individuals.forEach(function(s){
        var row = document.createElement('div'); row.className = 'row';
        var name = document.createElement('b'); name.textContent = s.shopName;
        var meta = document.createElement('span');
        meta.textContent = '📍 ' + s.location + ' — ' + s.productCount + ' منتجات';
        row.appendChild(name); row.appendChild(meta);
        list.appendChild(row);
      });
      box.appendChild(list);
    }
  }).catch(function(){
    /* API unavailable (for example before D1 is bound): demo stays. */
  });
}

function loadSettings(){
  return api('/api/settings').then(function(data){
    if(data && data.settings) SETTINGS = data.settings;
    renderSubBanner(); renderSubAdmin();
  }).catch(function(){});
}
function subDaysLeft(user){
  if(!user || !user.subscriptionUntil) return null;
  return Math.ceil((new Date(user.subscriptionUntil) - new Date()) / 86400000);
}
function renderSubBanner(){
  var b = byId('subBanner'); if(!b) return;
  if(!currentUser || currentUser.role === 'admin' || !SETTINGS.subscriptionEnabled){ b.hidden = true; return; }
  var days = subDaysLeft(currentUser);
  var price = SETTINGS.subscriptionPrice ? (' قيمة الاشتراك ' + fmt(SETTINGS.subscriptionPrice) + ' لثلاثين يوماً.') : '';
  b.hidden = false;
  if(days === null || days <= 0){
    b.innerHTML = '<span>⛔ <b>اشتراكك غير مفعّل أو انتهى.</b> حسابك مقيّد ومنتجاتك مخفية عن الزبائن حتى تجدد.' + price + ' تواصل مع إدارة السوق من زر الرسائل ✉️ أعلى السوق لتفعيل اشتراكك.</span>';
  } else if(days <= 5){
    b.innerHTML = '<span>⚠️ <b>اشتراكك ينتهي بعد ' + days + ' يوم.</b> جدّد الآن حتى لا تُخفى منتجاتك.' + price + ' تواصل مع إدارة السوق من زر الرسائل ✉️.</span>';
  } else {
    b.innerHTML = '<span>✅ اشتراكك مفعّل، وينتهي بعد <b>' + days + ' يوم</b> (' + new Date(currentUser.subscriptionUntil).toLocaleDateString('ar-DZ') + ').</span>';
  }
}
function renderSubAdmin(){
  var en = byId('subEnabled'); if(!en) return;
  en.checked = Boolean(SETTINGS.subscriptionEnabled);
  byId('subPrice').value = SETTINGS.subscriptionPrice || '';
  byId('subState').textContent = SETTINGS.subscriptionEnabled
    ? 'الاشتراك مفعّل الآن بقيمة ' + fmt(SETTINGS.subscriptionPrice || 0) + ' كل 30 يوماً.'
    : 'الاشتراك موقوف الآن، والنشر مجاني لكل البائعين.';
}
function initAccounts(){
  loadSettings();
  updateSellerButton();
  api('/api/auth/me').then(function(data){
    currentUser = data.user;
    updateSellerButton();
  }).catch(function(){
    currentUser = null;
    updateSellerButton();
  });
  loadRealCatalog();
}

render(); renderCart();
initAccounts();

/* AliExpress-style bottom navigation + swipe gallery */
window.navHomeGo=function(){ closeStore(); state.cat='all'; state.favOnly=false; render(); window.scrollTo({top:0,behavior:'smooth'}); };
window.navCatsGo=function(){ byId('cats').scrollIntoView({behavior:'smooth'}); };
window.navCartGo=function(){ byId('openCart').click(); };
window.navFavGo=function(){ state.favOnly=true; render(); byId('gridTitle').scrollIntoView({behavior:'smooth'}); };
window.navAccountGo=function(){ byId('sellerBtn').click(); };
byId('pdStore').onclick=function(){ if(pdProduct) byId('pdShop').click(); };
(function(){
  var startX=null;
  var img=byId('pdImg');
  img.addEventListener('touchstart',function(e){ startX=e.touches[0].clientX; },{passive:true});
  img.addEventListener('touchend',function(e){
    if(startX===null || !pdProduct) return;
    var dx=e.changedTouches[0].clientX-startX; startX=null;
    if(Math.abs(dx)<40) return;
    var imgs=(pdProduct.imgs && pdProduct.imgs.length)?pdProduct.imgs:[pdProduct.img];
    var i=imgs.indexOf(img.getAttribute('src'));
    if(i<0) i=0;
    i=(i + (dx<0?1:-1) + imgs.length)%imgs.length;
    img.src=imgs[i];
  },{passive:true});
})();

byId('pdBack').onclick=function(){ byId('productModal').classList.remove('open'); };

/* Show/hide password eye on every password field */
document.querySelectorAll('input[type="password"]').forEach(function(inp){
  var wrap=document.createElement('span');
  wrap.style.cssText='position:relative;display:block';
  inp.parentNode.insertBefore(wrap,inp); wrap.appendChild(inp);
  inp.style.paddingInlineEnd='52px';
  var eye=document.createElement('button');
  eye.type='button'; eye.textContent='👁️'; eye.setAttribute('aria-label','إظهار كلمة السر');
  eye.style.cssText='position:absolute;inset-inline-end:6px;top:50%;transform:translateY(-50%);border:0;background:transparent;font-size:1.3rem;padding:6px;cursor:pointer';
  eye.onclick=function(){
    var show=inp.type==='password';
    inp.type=show?'text':'password';
    eye.textContent=show?'🙈':'👁️';
    eye.setAttribute('aria-label',show?'إخفاء كلمة السر':'إظهار كلمة السر');
    inp.focus();
  };
  wrap.appendChild(eye);
});

document.addEventListener('click', function(e){
  var t = e.target.closest ? e.target.closest('[data-admintab]') : null;
  if(!t) return;
  var k = t.getAttribute('data-admintab');
  document.querySelectorAll('[data-admintab]').forEach(function(b){ b.className = 'mini' + (b === t ? ' go' : ''); });
  byId('adminSellersSec').hidden = k !== 'sellers';
  byId('adminProductsSec').hidden = k !== 'products';
});

function showDashTab(k){
  document.querySelectorAll('[data-dashtab]').forEach(function(b){ b.className = 'mini' + (b.getAttribute('data-dashtab') === k ? ' go' : ''); });
  document.querySelectorAll('[data-dashsec]').forEach(function(s){
    var key = s.getAttribute('data-dashsec');
    if(key === 'admin'){ s.hidden = !(k === 'admin' || k === 'sub') || !(currentUser && currentUser.role === 'admin'); }
    else s.hidden = key !== k;
  });
  var banner = byId('subBanner');
  if(banner && k === 'sub' && !(currentUser && currentUser.role === 'admin')) banner.hidden = false;
}
document.addEventListener('click', function(e){
  var t = e.target.closest ? e.target.closest('[data-dashtab]') : null;
  if(t){ showDashTab(t.getAttribute('data-dashtab')); if(t.getAttribute('data-dashtab')==='sales') loadSales(); }
});

var __subBox = document.getElementById('subEnabled');
if(__subBox) __subBox.addEventListener('change', function(){ if(window.__adminSellers) renderAdminSellers(window.__adminSellers); });

function loadSales(){
  var box = byId('salesBox'); if(!box) return;
  box.textContent = 'جارٍ الحساب…';
  api('/api/admin/sales').then(function(d){
    function line(t,x){ return '<p><b>'+t+':</b> '+x.orders+' طلب — '+x.qty+' قطعة — '+fmt(x.amount)+'</p>'; }
    var html = line('اليوم',d.today)+line('هذا الشهر',d.month)+line('الإجمالي',d.total);
    html += '<h4 style="margin-top:14px">حسب المنتج</h4>';
    html += d.byProduct.length ? d.byProduct.map(function(r){ return '<p>'+r.name+' ('+r.shop+'): '+r.orders+' طلب — '+fmt(r.amount)+'</p>'; }).join('') : '<p>لا طلبات بعد.</p>';
    html += '<h4 style="margin-top:14px">حسب البائع</h4>';
    html += d.bySeller.length ? d.bySeller.map(function(r){ return '<p>'+r.shop+': '+r.orders+' طلب — '+fmt(r.amount)+'</p>'; }).join('') : '<p>لا طلبات بعد.</p>';
    box.innerHTML = html;
  }).catch(function(e){ box.textContent = e.message; });
}
