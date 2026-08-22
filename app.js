const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
const money=n=>'৳'+Number(n||0).toLocaleString('en-BD');
const esc=v=>String(v??'').replace(/[&<>'"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[m]));
let lang=localStorage.getItem('gc_lang')||'bn';
let products=[];
let cart=JSON.parse(localStorage.getItem('gc_cart')||'[]');
let cat='all';
let adminProducts=[];
let adminOrders=[];
let adminAuthenticated=false;

function t(bn,en){return lang==='bn'?bn:en}
async function api(url,options={}){
  const res=await fetch(url,{credentials:'same-origin',...options});
  const data=await res.json().catch(()=>({}));
  if(!res.ok) throw new Error(data.error||'Request failed');
  return data;
}
function saveCart(){localStorage.setItem('gc_cart',JSON.stringify(cart))}
async function loadProducts(){
  try{products=await api('/api/products');cart=cart.filter(i=>products.some(p=>p.id===i.id));saveCart();renderProducts();renderCart()}
  catch(e){$('#productGrid').innerHTML=`<p>${t('পণ্য লোড করা যায়নি। Server চালু আছে কি না দেখুন।','Could not load products. Make sure the server is running.')}</p>`}
}
function applyLang(){
  document.documentElement.lang=lang;
  $$('[data-bn]').forEach(el=>el.textContent=el.dataset[lang]);
  if($('#langBtn')) $('#langBtn').textContent=lang==='bn'?'EN':'বাংলা';
  if($('#search')) $('#search').placeholder=t('পণ্য খুঁজুন...','Search products...');
  localStorage.setItem('gc_lang',lang);renderProducts();renderCart();
}
function renderProducts(){
  if(!$('#productGrid')) return;
  const q=($('#search')?.value||'').toLowerCase();
  const list=products.filter(p=>(cat==='all'||p.cat===cat)&&(`${p.name} ${p.bn} ${p.desc} ${p.descBn} ${p.benefits} ${p.benefitsBn}`).toLowerCase().includes(q));
  $('#productGrid').innerHTML=list.map(p=>`<article class="product"><span class="badge">${p.stock>0?t('স্টকে আছে','In stock'):t('স্টক শেষ','Out of stock')}</span><div class="product-img" onclick="openProduct(${p.id})"><img src="${esc(p.img)}" alt="${esc(p.name)}" loading="lazy" onerror="this.src='assets/spirulina.png'"></div><div class="product-body"><h3>${lang==='bn'?esc(p.bn):esc(p.name)}</h3><p>${lang==='bn'?esc(p.descBn):esc(p.desc)}</p><div class="price-row"><div class="price">${money(p.price)} ${p.old?`<small>${money(p.old)}</small>`:''}</div><button class="add" ${p.stock<1?'disabled':''} onclick="addToCart(${p.id})">+</button></div></div></article>`).join('')||`<p>${t('কোনো পণ্য পাওয়া যায়নি।','No products found.')}</p>`;
}
window.openProduct=id=>{
  const p=products.find(x=>x.id===id);if(!p)return;
  $('#productDetail').innerHTML=`<div class="product-detail"><div class="detail-img"><img src="${esc(p.img)}" alt="${esc(p.name)}" onerror="this.src='assets/spirulina.png'"></div><div><span class="eyebrow">${esc(p.cat)}</span><h2>${lang==='bn'?esc(p.bn):esc(p.name)}</h2><div class="price">${money(p.price)} ${p.old?`<small>${money(p.old)}</small>`:''}</div><h3>${t('পণ্যের বিবরণ','Product Description')}</h3><p>${lang==='bn'?esc(p.descBn):esc(p.desc)}</p><h3>${t('উপকারিতা / কী কাজে সহায়তা করে','Benefits / What it supports')}</h3><p>${lang==='bn'?esc(p.benefitsBn):esc(p.benefits)}</p><h3>${t('উপাদান','Ingredients')}</h3><p>${lang==='bn'?esc(p.ingredientsBn):esc(p.ingredients)}</p><h3>${t('সতর্কতা','Warning')}</h3><p>${lang==='bn'?esc(p.warningBn):esc(p.warning)}</p><button class="primary" onclick="addToCart(${p.id});closeModal('productModal')">${t('কার্টে যোগ করুন','Add to cart')}</button></div></div>`;
  openModal('productModal');
};
window.addToCart=id=>{const p=products.find(x=>x.id===id);if(!p||p.stock<1)return;const x=cart.find(i=>i.id===id);if(x)x.qty=Math.min(x.qty+1,p.stock);else cart.push({id,qty:1});saveCart();renderCart();openCart()};
window.changeQty=(id,d)=>{const p=products.find(x=>x.id===id),x=cart.find(i=>i.id===id);if(!x||!p)return;x.qty=Math.max(0,Math.min(x.qty+d,p.stock));if(!x.qty)cart=cart.filter(i=>i.id!==id);saveCart();renderCart()};
window.removeItem=id=>{cart=cart.filter(i=>i.id!==id);saveCart();renderCart()};
function totals(){const sub=cart.reduce((s,i)=>{const p=products.find(x=>x.id===i.id);return s+(p?p.price*i.qty:0)},0);const area=$('#area')?.value||'dhaka';const delivery=sub?(area==='dhaka'?80:130):0;return{sub,delivery,total:sub+delivery}}
function renderCart(){
  if(!$('#cartItems')) return;
  $('#cartCount').textContent=cart.reduce((s,i)=>s+i.qty,0);
  $('#cartItems').innerHTML=cart.length?cart.map(i=>{const p=products.find(x=>x.id===i.id);return p?`<div class="cart-item"><img src="${esc(p.img)}"><div><h4>${lang==='bn'?esc(p.bn):esc(p.name)}</h4><small>${money(p.price)}</small><div class="qty"><button onclick="changeQty(${p.id},-1)">−</button><b>${i.qty}</b><button onclick="changeQty(${p.id},1)">+</button></div></div><button class="remove" onclick="removeItem(${p.id})">✕</button></div>`:''}).join(''):`<p style="color:#64776e">${t('কার্ট এখনো খালি।','Your cart is empty.')}</p>`;
  const x=totals();$('#subTotal').textContent=money(x.sub);$('#delivery').textContent=money(x.delivery);$('#grandTotal').textContent=money(x.total)
}
function openCart(){$('#cartDrawer').classList.add('open');$('#overlay').classList.add('show')}
function closeCart(){$('#cartDrawer').classList.remove('open');$('#overlay').classList.remove('show')}
function openModal(id){$('#'+id)?.classList.add('show')}
window.closeModal=id=>$('#'+id)?.classList.remove('show');
function updateCheckout(){const x=totals();$('#checkoutTotal').innerHTML=`<span>${t('পরিশোধযোগ্য মোট','Payable total')}</span><span>${money(x.total)}</span>`}

$('#cartBtn').onclick=openCart;$('#closeCart').onclick=closeCart;$('#overlay').onclick=closeCart;
$('#langBtn').onclick=()=>{lang=lang==='bn'?'en':'bn';applyLang()};
$('#searchToggle').onclick=()=>$('#topSearch').classList.toggle('hidden');
$('#clearSearch').onclick=()=>{$('#search').value='';renderProducts()};$('#search').oninput=renderProducts;
$('#hamb').onclick=()=>$('#menu').classList.toggle('open');
$$('.filter').forEach(b=>b.onclick=()=>{$$('.filter').forEach(x=>x.classList.remove('active'));b.classList.add('active');cat=b.dataset.cat;renderProducts()});
$$('[data-close]').forEach(b=>b.onclick=()=>closeModal(b.dataset.close));
$$('.modal').forEach(m=>m.onclick=e=>{if(e.target===m)m.classList.remove('show')});
$('#checkoutBtn').onclick=()=>{if(!cart.length)return;closeCart();$('#checkoutForm').classList.remove('hidden');$('#orderSuccess').classList.add('hidden');updateCheckout();openModal('checkoutModal')};
$('#area').onchange=()=>{renderCart();updateCheckout()};

function normalizePhone(v){const bn='০১২৩৪৫৬৭৮৯',en='0123456789';let x=String(v||'').replace(/[০-৯]/g,c=>en[bn.indexOf(c)]).replace(/[\s-]/g,'');if(x.startsWith('+88'))x=x.slice(3);else if(x.startsWith('88')&&x.length===13)x=x.slice(2);return x}
function checkoutMessage(msg,type='error'){
  let box=$('#checkoutError');
  if(!box){box=document.createElement('div');box.id='checkoutError';box.className='checkout-error';$('#checkoutForm')?.insertBefore(box,$('#checkoutTotal'))}
  box.textContent=msg||'';
  box.classList.toggle('show',!!msg);
  box.classList.toggle('success-msg',type==='success');
  box.classList.toggle('error-msg',type!=='success');
  if(msg)box.scrollIntoView({behavior:'smooth',block:'nearest'});
  const toast=$('#siteToast');
  if(toast&&msg){toast.textContent=msg;toast.className=`site-toast show ${type==='success'?'toast-success':'toast-error'}`;clearTimeout(window.__toastTimer);window.__toastTimer=setTimeout(()=>toast.classList.remove('show'),5000)}
}
async function placeOrder(){
  const form=$('#checkoutForm');
  const submitBtn=$('#confirmOrderBtn');
  checkoutMessage('');
  try{
    if(!cart.length)throw new Error(t('আপনার কার্ট খালি। আগে একটি পণ্য যোগ করুন।','Your cart is empty. Add a product first.'));
    const name=$('#name').value.trim();
    const phone=normalizePhone($('#phone').value);
    const email=$('#email').value.trim();
    const district=$('#district').value.trim();
    const address=$('#address').value.trim();
    if(!name)throw new Error(t('আপনার নাম লিখুন।','Please enter your name.'));
    if(!/^01\d{9}$/.test(phone))throw new Error(t('সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন 01712345678)।','Enter a valid 11-digit Bangladesh mobile number (e.g. 01712345678).'));
    if(email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error(t('সঠিক Email address দিন অথবা Email ঘরটি খালি রাখুন।','Enter a valid email address or leave the email field empty.'));
    if(!district)throw new Error(t('জেলার নাম লিখুন।','Please enter your district.'));
    if(!address)throw new Error(t('সম্পূর্ণ ঠিকানা লিখুন।','Please enter your full address.'));
    if($('#payment').value!=='cod')throw new Error(t('এখন শুধু Cash on Delivery চালু আছে।','Only Cash on Delivery is available right now.'));
    const payload={name,phone,email,area:$('#area').value,district,address,note:$('#note').value.trim(),payment:$('#payment').value,items:cart.map(i=>({id:i.id,qty:i.qty}))};
    if(submitBtn){submitBtn.disabled=true;submitBtn.dataset.oldText=submitBtn.textContent;submitBtn.textContent=t('অর্ডার প্রসেস হচ্ছে...','Processing order...')}
    const r=await api('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    cart=[];saveCart();await loadProducts();renderCart();
    form.classList.add('hidden');
    $('#orderSuccess').classList.remove('hidden');
    $('#orderSuccess').innerHTML=`<h3>${t('✅ অর্ডার সফল হয়েছে!','✅ Order placed successfully!')}</h3><p>${t('আপনার Order ID','Your Order ID')}: <strong>${esc(r.orderCode)}</strong></p><p>${t('মোবাইল','Mobile')}: <strong>${esc(r.phone||phone)}</strong></p><p>${t('পণ্যের মোট','Subtotal')}: ${money(r.subtotal)}</p><p>${t('ডেলিভারি চার্জ','Delivery charge')}: ${money(r.delivery)}</p><p>${t('সর্বমোট','Grand total')}: <strong>${money(r.total)}</strong></p><p>${t('এই ID এবং মোবাইল নম্বর দিয়ে অর্ডার ট্র্যাক করতে পারবেন।','Use this ID and your mobile number to track the order.')}</p>`;
    checkoutMessage(t(`অর্ডার সফল হয়েছে। Order ID: ${r.orderCode}`,`Order confirmed. Order ID: ${r.orderCode}`),'success');
    const modalCard=$('#checkoutModal .modal-card');if(modalCard)modalCard.scrollTop=0;
  }catch(err){
    console.error('Checkout error:',err);
    checkoutMessage(err?.message||t('অর্ডার সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।','Could not place the order. Please try again.'));
  }finally{
    if(submitBtn){submitBtn.disabled=false;submitBtn.textContent=submitBtn.dataset.oldText||t('অর্ডার কনফার্ম করুন','Confirm order')}
  }
}
$('#confirmOrderBtn').onclick=placeOrder;
$('#checkoutForm').onsubmit=e=>{e.preventDefault();placeOrder()};

$('#trackForm').onsubmit=async e=>{
  e.preventDefault();const id=$('#trackId').value.trim().toUpperCase(),ph=$('#trackPhone').value.trim();
  try{const o=await api(`/api/orders/track?id=${encodeURIComponent(id)}&phone=${encodeURIComponent(ph)}`);$('#trackResult').innerHTML=`<b>${t('স্ট্যাটাস','Status')}: ${esc(o.status)}</b><br>${t('অর্ডার','Order')}: ${esc(o.order_code)} • ${money(o.total)}`}
  catch{$('#trackResult').innerHTML=`<span>${t('Order ID বা mobile number মেলেনি।','Order ID or mobile number did not match.')}</span>`}
};
$('#heroTrack').onclick=()=>document.querySelector('#track').scrollIntoView({behavior:'smooth'});

const policies={
 privacy:{bn:'<h2>Privacy Policy</h2><p>অর্ডার সম্পন্ন করা, ডেলিভারি ও কাস্টমার সাপোর্টের জন্য প্রয়োজনীয় তথ্য সংগ্রহ করা হয়। ব্যবসা চালুর আগে বাস্তব যোগাযোগ ও retention policy যোগ করুন।</p>',en:'<h2>Privacy Policy</h2><p>We collect information needed for order processing, delivery and customer support. Add your real privacy contact and retention policy before launch.</p>'},
 shipping:{bn:'<h2>Shipping Policy</h2><p>বর্তমানে ঢাকার ভেতরে ৳80 এবং ঢাকার বাইরে ৳130 delivery charge ধরা হয়েছে। বাস্তব courier rate অনুযায়ী আপডেট করুন।</p>',en:'<h2>Shipping Policy</h2><p>Current delivery fees are ৳80 inside Dhaka and ৳130 outside Dhaka. Update them to your actual courier rates.</p>'},
 return:{bn:'<h2>Return & Refund Policy</h2><p>সিল খোলা বা ব্যবহৃত supplement স্বাস্থ্য ও নিরাপত্তার কারণে সাধারণত ফেরতযোগ্য নয়। ভুল বা ক্ষতিগ্রস্ত পণ্য পেলে দ্রুত যোগাযোগ করুন।</p>',en:'<h2>Return & Refund Policy</h2><p>Opened or used supplements are generally not returnable for health and safety reasons. Contact the store promptly for incorrect or damaged items.</p>'},
 terms:{bn:'<h2>Terms & Conditions</h2><p>পণ্যের তথ্য, মূল্য ও stock পরিবর্তনযোগ্য। Food supplement কোনো রোগের নিশ্চিত চিকিৎসা নয়।</p>',en:'<h2>Terms & Conditions</h2><p>Product information, prices and stock may change. Food supplements are not guaranteed treatments for disease.</p>'}
};
$$('.linkbtn').forEach(b=>b.onclick=()=>{const p=policies[b.dataset.page];$('#policyContent').innerHTML=p?.[lang]||'';openModal('policyModal')});
$('#year').textContent=new Date().getFullYear();

function productForm(p={},mode='edit'){
  const d={id:p.id||'',slug:p.slug||'',name:p.name||'',bn:p.bn||'',price:Number(p.price||0),old:Number(p.old||0),img:p.img||'assets/spirulina.png',cat:p.cat||'wellness',stock:Number(p.stock||0),desc:p.desc||'',descBn:p.descBn||'',ingredients:p.ingredients||'',ingredientsBn:p.ingredientsBn||'',benefits:p.benefits||'',benefitsBn:p.benefitsBn||'',warning:p.warning||'',warningBn:p.warningBn||'',active:p.active!==false};
  return `<form class="product-editor" onsubmit="saveProductForm(event,${mode==='edit'?d.id:'null'})"><div class="editor-head"><div><span class="eyebrow">${mode==='edit'?'EDIT PRODUCT':'ADD PRODUCT'}</span><h3>${mode==='edit'?esc(d.name||d.bn):t('নতুন পণ্য যোগ করুন','Add a new product')}</h3></div>${mode==='edit'?`<button type="button" class="danger" onclick="deleteProduct(${d.id})">${t('মুছুন','Delete')}</button>`:''}</div><div class="editor-grid"><label>${t('English নাম','English name')}<input name="name" required value="${esc(d.name)}"></label><label>${t('বাংলা নাম','Bangla name')}<input name="bn" required value="${esc(d.bn)}"></label><label>Slug / URL<input name="slug" value="${esc(d.slug)}"></label><label>${t('Category','Category')}<select name="cat"><option value="wellness" ${d.cat==='wellness'?'selected':''}>Wellness</option><option value="nutrition" ${d.cat==='nutrition'?'selected':''}>Nutrition</option><option value="herbal" ${d.cat==='herbal'?'selected':''}>Herbal</option><option value="other" ${d.cat==='other'?'selected':''}>Other</option></select></label><label>${t('বর্তমান দাম','Price')}<input name="price" type="number" min="0" required value="${d.price}"></label><label>${t('পুরনো দাম','Old price')}<input name="old" type="number" min="0" value="${d.old}"></label><label>Stock<input name="stock" type="number" min="0" required value="${d.stock}"></label><label class="switch-label">${t('Store-এ দেখাবে','Visible in store')}<input name="active" type="checkbox" ${d.active?'checked':''}></label></div><div class="image-editor"><div class="image-preview"><img id="adminPreview" src="${esc(d.img)}" onerror="this.src='assets/spirulina.png'"></div><div class="image-fields"><label>Image URL / Path<input id="adminImageUrl" name="img" value="${esc(d.img)}" oninput="previewAdminImage(this.value)"></label><label class="upload-box">${t('অথবা ছবি Upload করুন','Or upload an image')}<input id="adminImageFile" name="imageFile" type="file" accept="image/*" onchange="previewAdminUpload(event)"><small>${t('সর্বোচ্চ 5MB image upload করা যাবে।','Upload images up to 5MB.')}</small></label></div></div><div class="editor-columns"><section><h4>বাংলা Content</h4><label>পণ্যের বিবরণ<textarea name="descBn">${esc(d.descBn)}</textarea></label><label>উপকারিতা / কী কাজে সহায়তা করে<textarea name="benefitsBn">${esc(d.benefitsBn)}</textarea></label><label>উপাদান<textarea name="ingredientsBn">${esc(d.ingredientsBn)}</textarea></label><label>সতর্কতা<textarea name="warningBn">${esc(d.warningBn)}</textarea></label></section><section><h4>English Content</h4><label>Product description<textarea name="desc">${esc(d.desc)}</textarea></label><label>Benefits / What it supports<textarea name="benefits">${esc(d.benefits)}</textarea></label><label>Ingredients<textarea name="ingredients">${esc(d.ingredients)}</textarea></label><label>Warning<textarea name="warning">${esc(d.warning)}</textarea></label></section></div><div class="editor-actions"><button type="submit" class="primary">${t('Save Changes','Save Changes')}</button><button type="button" class="secondary" onclick="activateAdminTab('products')">${t('Cancel','Cancel')}</button></div></form>`;
}
window.previewAdminImage=v=>{if(v&&$('#adminPreview'))$('#adminPreview').src=v};
window.previewAdminUpload=e=>{const f=e.target.files?.[0];if(f&&$('#adminPreview'))$('#adminPreview').src=URL.createObjectURL(f)};
function fileToDataURL(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})}

async function checkAdmin(){try{await api('/api/admin/me');adminAuthenticated=true;return true}catch{adminAuthenticated=false;return false}}
function setAdminChrome(authenticated){
  $('#adminStats').style.display=authenticated?'grid':'none';
  $$('.admin-tabs').forEach(x=>x.style.display=authenticated?'flex':'none');
  $('#exportOrders').style.display=authenticated?'inline-flex':'none';
}
function renderAdminLogin(){setAdminChrome(false);$('#adminPanel').innerHTML=`<div class="admin-login"><span class="eyebrow">SECURE ADMIN</span><h3>${t('Admin Login','Admin Login')}</h3><p>${t('Product, stock ও order database manage করতে login করুন।','Sign in to manage products, stock and database orders.')}</p><form onsubmit="adminLogin(event)"><label>Username<input name="username" autocomplete="username" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><button class="primary full">${t('লগইন','Login')}</button></form></div>`}
window.adminLogin=async e=>{e.preventDefault();const fd=new FormData(e.target);try{await api('/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:fd.get('username'),password:fd.get('password')})});adminAuthenticated=true;await renderAdmin('orders')}catch(err){alert(err.message)}};
window.adminLogout=async()=>{await api('/api/admin/logout',{method:'POST'}).catch(()=>{});adminAuthenticated=false;renderAdminLogin()};
async function renderAdmin(tab='orders'){
  const ok=await checkAdmin();openModal('adminModal');if(!ok){renderAdminLogin();return}
  setAdminChrome(true);
  const stats=await api('/api/admin/stats');
  $('#adminStats').innerHTML=`<div class="stat"><small>${t('মোট অর্ডার','Total orders')}</small><b>${stats.total}</b></div><div class="stat"><small>Pending</small><b>${stats.pending}</b></div><div class="stat"><small>Delivered</small><b>${stats.delivered}</b></div><div class="stat"><small>${t('Delivered Revenue','Delivered revenue')}</small><b>${money(stats.revenue)}</b></div>`;
  if(!$('#adminLogoutBtn')){$('.admin-head').insertAdjacentHTML('beforeend',`<button class="secondary" id="adminLogoutBtn" onclick="adminLogout()">${t('Logout','Logout')}</button>`)}
  await renderAdminPanel(tab);
}
async function renderAdminPanel(tab){
  if(!adminAuthenticated)return renderAdminLogin();
  if(tab==='orders'){
    adminOrders=await api('/api/admin/orders');
    $('#adminPanel').innerHTML=`<div class="tablewrap"><table><thead><tr><th>ID</th><th>${t('কাস্টমার','Customer')}</th><th>${t('তারিখ','Date')}</th><th>${t('মোট','Total')}</th><th>${t('স্ট্যাটাস','Status')}</th></tr></thead><tbody>${adminOrders.map(o=>`<tr><td><b>${esc(o.order_code)}</b><br><small>${esc(o.payment_method)}</small></td><td><b>${esc(o.customer_name)}</b><br>${esc(o.phone)}<br><small>${esc(o.district)}</small></td><td>${new Date(o.created_at+'Z').toLocaleString()}</td><td>${money(o.total)}</td><td><select onchange="updateStatus(${o.id},this.value)">${['Pending','Confirmed','Processing','Shipped','Delivered','Cancelled','Returned'].map(s=>`<option ${o.status===s?'selected':''}>${s}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div>`;
  } else if(tab==='products'){
    adminProducts=await api('/api/admin/products');
    $('#adminPanel').innerHTML=`<div class="product-toolbar"><div><b>${t('পণ্যসমূহ','Products')}</b><small>${adminProducts.length} ${t('টি পণ্য','items')}</small></div><button class="primary" onclick="activateAdminTab('add')">+ ${t('নতুন পণ্য','Add Product')}</button></div><div class="admin-product-list">${adminProducts.map(p=>`<article class="product-admin-card"><img src="${esc(p.img)}" onerror="this.src='assets/spirulina.png'"><div class="product-admin-main"><b>${esc(p.name)}</b><span>${esc(p.bn)}</span><small>${money(p.price)} · Stock ${p.stock} · ${esc(p.cat)}</small></div><span class="status-pill ${p.active?'on':'off'}">${p.active?'Active':'Hidden'}</span><button class="secondary" onclick="editProduct(${p.id})">Edit</button></article>`).join('')}</div>`;
  } else if(tab==='add') $('#adminPanel').innerHTML=productForm({},'add');
}
window.activateAdminTab=async tab=>{$$('.admin-tabs button').forEach(x=>x.classList.toggle('active',x.dataset.tab===tab));await renderAdminPanel(tab)};
$$('.admin-tabs button').forEach(b=>b.onclick=()=>activateAdminTab(b.dataset.tab));
window.editProduct=id=>{const p=adminProducts.find(x=>x.id===id);if(!p)return;$$('.admin-tabs button').forEach(x=>x.classList.remove('active'));$('#adminPanel').innerHTML=productForm(p,'edit')};
window.saveProductForm=async(e,id)=>{e.preventDefault();const fd=new FormData(e.target),obj=Object.fromEntries(fd.entries());obj.active=e.target.active.checked;delete obj.imageFile;const file=e.target.querySelector('[name=imageFile]')?.files?.[0];if(file)obj.imageData=await fileToDataURL(file);const url=id?`/api/admin/products/${id}`:'/api/admin/products';const method=id?'PUT':'POST';try{await api(url,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(obj)});await loadProducts();await activateAdminTab('products')}catch(err){alert(err.message)}};
window.deleteProduct=async id=>{if(!confirm(t('এই পণ্যটি মুছে ফেলবেন?','Delete this product?')))return;try{await api(`/api/admin/products/${id}`,{method:'DELETE'});cart=cart.filter(x=>x.id!==id);saveCart();await loadProducts();await activateAdminTab('products')}catch(err){alert(err.message)}};
window.updateStatus=async(id,status)=>{try{await api(`/api/admin/orders/${id}/status`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({status})});await renderAdminPanel('orders')}catch(err){alert(err.message)}};
$('#adminBtn').onclick=()=>renderAdmin('orders');
$('#exportOrders').onclick=()=>{if(!adminOrders.length)return;const rows=[['Order ID','Customer','Phone','District','Total','Status','Date'],...adminOrders.map(o=>[o.order_code,o.customer_name,o.phone,o.district,o.total,o.status,o.created_at])];const csv=rows.map(r=>r.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='greencare-orders.csv';a.click();URL.revokeObjectURL(a.href)};

applyLang();loadProducts();
