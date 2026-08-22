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
  $('#productGrid').innerHTML=list.map(p=>`<article class="product"><span class="badge">${p.stock>0?t('স্টকে আছে','In stock'):t('স্টক শেষ','Out of stock')}</span><div class="product-img" onclick="openProduct(${p.id})"><img src="${esc(p.img)}" alt="${esc(p.name)}" loading="lazy" onerror="this.src='spirulina.png'"></div><div class="product-body"><h3>${lang==='bn'?esc(p.bn):esc(p.name)}</h3><p>${lang==='bn'?esc(p.descBn):esc(p.desc)}</p><div class="price-row"><div class="price">${money(p.price)} ${p.old?`<small>${money(p.old)}</small>`:''}</div><button class="add" ${p.stock<1?'disabled':''} onclick="addToCart(${p.id})">+</button></div></div></article>`).join('')||`<p>${t('কোনো পণ্য পাওয়া যায়নি।','No products found.')}</p>`;
}
window.openProduct=id=>{
  const p=products.find(x=>x.id===id);if(!p)return;
  $('#productDetail').innerHTML=`<div class="product-detail"><div class="detail-img"><img src="${esc(p.img)}" alt="${esc(p.name)}" onerror="this.src='spirulina.png'"></div><div><span class="eyebrow">${esc(p.cat)}</span><h2>${lang==='bn'?esc(p.bn):esc(p.name)}</h2><div class="price">${money(p.price)} ${p.old?`<small>${money(p.old)}</small>`:''}</div><h3>${t('পণ্যের বিবরণ','Product Description')}</h3><p>${lang==='bn'?esc(p.descBn):esc(p.desc)}</p><h3>${t('উপকারিতা / কী কাজে সহায়তা করে','Benefits / What it supports')}</h3><p>${lang==='bn'?esc(p.benefitsBn):esc(p.benefits)}</p><h3>${t('উপাদান','Ingredients')}</h3><p>${lang==='bn'?esc(p.ingredientsBn):esc(p.ingredients)}</p><h3>${t('সতর্কতা','Warning')}</h3><p>${lang==='bn'?esc(p.warningBn):esc(p.warning)}</p><button class="primary" onclick="addToCart(${p.id});closeModal('productModal')">${t('কার্টে যোগ করুন','Add to cart')}</button></div></div>`;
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

let lastInvoiceOrder=null;

function invoiceDate(v){
  try{return new Date(v||Date.now()).toLocaleString('en-BD',{dateStyle:'medium',timeStyle:'short'})}catch{return new Date().toLocaleString()}
}
function invoiceOrderData(o){
  if(!o)return null;
  return {
    order_code:o.order_code||o.orderCode||'',
    created_at:o.created_at||new Date().toISOString(),
    customer_name:o.customer_name||o.name||'',
    phone:o.phone||'',
    email:o.email||'',
    district:o.district||'',
    address:o.address||'',
    area:o.area||'',
    payment_method:o.payment_method||o.payment||'COD',
    status:o.status||'Pending',
    subtotal:Number(o.subtotal||0),
    delivery:Number(o.delivery_charge??o.delivery??0),
    total:Number(o.total||0),
    items:Array.isArray(o.items)?o.items:[]
  };
}
function openInvoice(order){
  const o=invoiceOrderData(order);if(!o)return;
  const items=(o.items||[]).map(i=>{
    const name=i.product_name||i.name||i.name_en||i.name_bn||`Product #${i.product_id||i.id||''}`;
    const qty=Number(i.qty||i.quantity||1),price=Number(i.unit_price??i.price??0);
    return `<tr><td>${esc(name)}</td><td>${qty}</td><td>${money(price)}</td><td>${money(price*qty)}</td></tr>`;
  }).join('');
  const win=window.open('','_blank','width=900,height=900');
  if(!win){alert(t('Invoice popup block হয়েছে। Browser-এ popup allow করুন।','Invoice popup was blocked. Allow popups in your browser.'));return}
  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Invoice ${esc(o.order_code)}</title>
  <style>
  *{box-sizing:border-box}body{font-family:Arial,"Noto Sans Bengali",sans-serif;margin:0;background:#f3f6f4;color:#18382d}.sheet{width:820px;max-width:96%;margin:24px auto;background:#fff;padding:34px;border:1px solid #dce7e1}.top{display:flex;justify-content:space-between;gap:30px;border-bottom:3px solid #0b643e;padding-bottom:22px}.logo{width:240px;max-height:82px;object-fit:contain;object-position:left center}.title{text-align:right}.title h1{margin:0;color:#0b643e;font-size:34px}.muted{color:#64776e}.grid{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin:24px 0}.box{border:1px solid #dce7e1;border-radius:10px;padding:15px}.box h3{margin:0 0 10px;color:#0b643e}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{padding:12px;border-bottom:1px solid #dce7e1;text-align:left}th{background:#edf7f1}.totals{width:330px;max-width:100%;margin:20px 0 0 auto}.totals div{display:flex;justify-content:space-between;padding:7px}.totals .grand{font-size:20px;font-weight:700;border-top:2px solid #0b643e;color:#0b643e}.foot{margin-top:32px;border-top:1px solid #dce7e1;padding-top:18px;text-align:center;color:#64776e}.actions{text-align:center;margin:20px}.actions button{background:#0b643e;color:#fff;border:0;border-radius:8px;padding:11px 20px;cursor:pointer}@media print{body{background:#fff}.sheet{border:0;margin:0;width:100%;max-width:none}.actions{display:none}}@media(max-width:650px){.top,.grid{display:block}.title{text-align:left;margin-top:20px}.sheet{padding:20px}th,td{padding:8px;font-size:13px}}
  </style></head><body><div class="sheet">
  <div class="top"><div><img class="logo" src="${location.origin}/pelicancarebd-logo.png"><p><b>PelicanCarebd</b><br>pelicancarebd.com<br>01829-463550<br>info@pelicancarebd.com</p></div><div class="title"><h1>INVOICE</h1><p><b>Invoice No:</b> ${esc(o.order_code)}<br><b>Date:</b> ${esc(invoiceDate(o.created_at))}</p></div></div>
  <div class="grid"><div class="box"><h3>Bill To</h3><b>${esc(o.customer_name)}</b><br>${esc(o.phone)}${o.email?`<br>${esc(o.email)}`:''}<br>${esc(o.address)}${o.district?`, ${esc(o.district)}`:''}</div><div class="box"><h3>Order Information</h3><b>Payment:</b> ${esc(String(o.payment_method).toUpperCase())}<br><b>Delivery Area:</b> ${esc(o.area||'')}<br><b>Order ID:</b> ${esc(o.order_code)}</div></div>
  <table><thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead><tbody>${items||'<tr><td colspan="4">Order items</td></tr>'}</tbody></table>
  <div class="totals"><div><span>Subtotal</span><b>${money(o.subtotal)}</b></div><div><span>Delivery Charge</span><b>${money(o.delivery)}</b></div><div class="grand"><span>Grand Total</span><span>${money(o.total)}</span></div></div>
  <div class="foot"><b>Thank you for shopping with PelicanCarebd.</b><br>Natural Care • Better Life<br><small>This is a computer-generated invoice.</small></div>
  </div><div class="actions"><button onclick="window.print()">Print / Save PDF</button></div></body></html>`);
  win.document.close();
}
window.openInvoice=openInvoice;
window.adminInvoice=id=>{const o=adminOrders.find(x=>Number(x.id)===Number(id));if(o)openInvoice(o)};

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
    const invoiceItems=cart.map(i=>{const p=products.find(x=>x.id===i.id);return {product_id:i.id,product_name:p?(lang==='bn'?p.bn:p.name):`Product #${i.id}`,qty:i.qty,unit_price:p?Number(p.price):0}});
    const payload={name,phone,email,area:$('#area').value,district,address,note:$('#note').value.trim(),payment:$('#payment').value,items:cart.map(i=>({id:i.id,qty:i.qty}))};
    if(submitBtn){submitBtn.disabled=true;submitBtn.dataset.oldText=submitBtn.textContent;submitBtn.textContent=t('অর্ডার প্রসেস হচ্ছে...','Processing order...')}
    const r=await api('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    cart=[];saveCart();await loadProducts();renderCart();
    form.classList.add('hidden');
    $('#orderSuccess').classList.remove('hidden');
    lastInvoiceOrder={orderCode:r.orderCode,created_at:new Date().toISOString(),name,phone:r.phone||phone,email,district,address,area:payload.area,payment:'COD',status:'Pending',subtotal:r.subtotal,delivery:r.delivery,total:r.total,items:invoiceItems};
    $('#orderSuccess').innerHTML=`<h3>${t('✅ অর্ডার সফল হয়েছে!','✅ Order placed successfully!')}</h3><p>${t('আপনার Order ID','Your Order ID')}: <strong>${esc(r.orderCode)}</strong></p><p>${t('মোবাইল','Mobile')}: <strong>${esc(r.phone||phone)}</strong></p><p>${t('পণ্যের মোট','Subtotal')}: ${money(r.subtotal)}</p><p>${t('ডেলিভারি চার্জ','Delivery charge')}: ${money(r.delivery)}</p><p>${t('সর্বমোট','Grand total')}: <strong>${money(r.total)}</strong></p><p>${t('এই ID এবং মোবাইল নম্বর দিয়ে অর্ডার ট্র্যাক করতে পারবেন।','Use this ID and your mobile number to track the order.')}</p><button class="primary" type="button" onclick="openInvoice(lastInvoiceOrder)">${t('🧾 Invoice দেখুন / Print করুন','🧾 View / Print Invoice')}</button>`;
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
  const d={id:p.id||'',slug:p.slug||'',name:p.name||'',bn:p.bn||'',price:Number(p.price||0),old:Number(p.old||0),img:p.img||'spirulina.png',cat:p.cat||'wellness',stock:Number(p.stock||0),desc:p.desc||'',descBn:p.descBn||'',ingredients:p.ingredients||'',ingredientsBn:p.ingredientsBn||'',benefits:p.benefits||'',benefitsBn:p.benefitsBn||'',warning:p.warning||'',warningBn:p.warningBn||'',active:p.active!==false};
  return `<form class="product-editor" onsubmit="saveProductForm(event,${mode==='edit'?d.id:'null'})"><div class="editor-head"><div><span class="eyebrow">${mode==='edit'?'EDIT PRODUCT':'ADD PRODUCT'}</span><h3>${mode==='edit'?esc(d.name||d.bn):t('নতুন পণ্য যোগ করুন','Add a new product')}</h3></div>${mode==='edit'?`<button type="button" class="danger" onclick="deleteProduct(${d.id})">${t('মুছুন','Delete')}</button>`:''}</div><div class="editor-grid"><label>${t('English নাম','English name')}<input name="name" required value="${esc(d.name)}"></label><label>${t('বাংলা নাম','Bangla name')}<input name="bn" required value="${esc(d.bn)}"></label><label>Slug / URL<input name="slug" value="${esc(d.slug)}"></label><label>${t('Category','Category')}<select name="cat"><option value="wellness" ${d.cat==='wellness'?'selected':''}>Wellness</option><option value="nutrition" ${d.cat==='nutrition'?'selected':''}>Nutrition</option><option value="herbal" ${d.cat==='herbal'?'selected':''}>Herbal</option><option value="other" ${d.cat==='other'?'selected':''}>Other</option></select></label><label>${t('বর্তমান দাম','Price')}<input name="price" type="number" min="0" required value="${d.price}"></label><label>${t('পুরনো দাম','Old price')}<input name="old" type="number" min="0" value="${d.old}"></label><label>Stock<input name="stock" type="number" min="0" required value="${d.stock}"></label><label class="switch-label">${t('Store-এ দেখাবে','Visible in store')}<input name="active" type="checkbox" ${d.active?'checked':''}></label></div><div class="image-editor"><div class="image-preview"><img id="adminPreview" src="${esc(d.img)}" onerror="this.src='spirulina.png'"></div><div class="image-fields"><label>Image URL / Path<input id="adminImageUrl" name="img" value="${esc(d.img)}" oninput="previewAdminImage(this.value)"></label><label class="upload-box">${t('অথবা ছবি Upload করুন','Or upload an image')}<input id="adminImageFile" name="imageFile" type="file" accept="image/*" onchange="previewAdminUpload(event)"><small>${t('সর্বোচ্চ 5MB image upload করা যাবে।','Upload images up to 5MB.')}</small></label></div></div><div class="editor-columns"><section><h4>বাংলা Content</h4><label>পণ্যের বিবরণ<textarea name="descBn">${esc(d.descBn)}</textarea></label><label>উপকারিতা / কী কাজে সহায়তা করে<textarea name="benefitsBn">${esc(d.benefitsBn)}</textarea></label><label>উপাদান<textarea name="ingredientsBn">${esc(d.ingredientsBn)}</textarea></label><label>সতর্কতা<textarea name="warningBn">${esc(d.warningBn)}</textarea></label></section><section><h4>English Content</h4><label>Product description<textarea name="desc">${esc(d.desc)}</textarea></label><label>Benefits / What it supports<textarea name="benefits">${esc(d.benefits)}</textarea></label><label>Ingredients<textarea name="ingredients">${esc(d.ingredients)}</textarea></label><label>Warning<textarea name="warning">${esc(d.warning)}</textarea></label></section></div><div class="editor-actions"><button type="submit" class="primary">${t('Save Changes','Save Changes')}</button><button type="button" class="secondary" onclick="activateAdminTab('products')">${t('Cancel','Cancel')}</button></div></form>`;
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


(()=>{
 if(document.getElementById('order-edit-style'))return;
 const s=document.createElement('style');s.id='order-edit-style';s.textContent=`
 .order-edit-card{width:min(820px,94vw);max-height:88vh;overflow:auto}
 .order-edit-row{display:grid;grid-template-columns:58px 1fr auto 100px 38px;gap:12px;align-items:center;padding:11px 0;border-bottom:1px solid #e1ebe5}
 .order-edit-row img{width:54px;height:54px;object-fit:contain;border:1px solid #e1ebe5;border-radius:8px;background:#fff}
 .order-edit-product small{display:block;color:#64776e;margin-top:4px}
 .order-edit-qty{display:flex;align-items:center;gap:8px}.order-edit-qty button{width:30px;height:30px;border:1px solid #bfd4c8;background:#fff;border-radius:7px;cursor:pointer}
 .order-add-line{display:flex;gap:10px;margin:18px 0}.order-add-line select{flex:1;min-width:0;padding:10px;border:1px solid #bfd4c8;border-radius:9px}
 .order-edit-summary{margin-left:auto;width:min(360px,100%);padding:14px;background:#f4f9f6;border-radius:12px}.order-edit-summary div{display:flex;justify-content:space-between;padding:6px}.order-edit-summary .grand{border-top:2px solid #0b643e;margin-top:5px;padding-top:10px;color:#0b643e;font-size:18px}
 .order-edit-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:18px}
 @media(max-width:650px){.order-edit-row{grid-template-columns:50px 1fr auto}.order-edit-row> b{grid-column:2}.order-edit-row>.remove{grid-column:3}.order-add-line{flex-direction:column}}
 `;document.head.appendChild(s);
})();

let orderEditDraft=null;

async function editOrder(id){
  const order=adminOrders.find(o=>Number(o.id)===Number(id));
  if(!order)return;
  if(['Delivered','Cancelled','Returned'].includes(order.status)){
    alert(t('এই order final status-এ আছে, তাই edit করা যাবে না।','This order is in a final status and cannot be edited.'));
    return;
  }
  let catalogue=[];
  try{catalogue=await api('/api/admin/products')}catch(e){alert(e.message);return}
  orderEditDraft={
    order,
    catalogue,
    items:(order.items||[]).map(i=>({id:Number(i.product_id),qty:Number(i.quantity||1)}))
  };
  renderOrderEditor();
}
window.editOrder=editOrder;

function orderDraftTotals(){
  if(!orderEditDraft)return {sub:0,delivery:0,total:0};
  const sub=orderEditDraft.items.reduce((s,i)=>{
    const p=orderEditDraft.catalogue.find(x=>Number(x.id)===Number(i.id));
    return s+(p?Number(p.price)*Number(i.qty):0)
  },0);
  const delivery=sub?(orderEditDraft.order.area==='dhaka'?80:130):0;
  return {sub,delivery,total:sub+delivery};
}
function renderOrderEditor(){
  if(!orderEditDraft)return;
  const {order,catalogue,items}=orderEditDraft;
  let modal=$('#orderEditModal');
  if(!modal){
    document.body.insertAdjacentHTML('beforeend',`<div class="modal" id="orderEditModal"><div class="modal-card order-edit-card"><button class="x" onclick="closeModal('orderEditModal')">×</button><div id="orderEditBody"></div></div></div>`);
    modal=$('#orderEditModal');
    modal.onclick=e=>{if(e.target===modal)modal.classList.remove('show')};
  }
  const totals=orderDraftTotals();
  const rows=items.map((i,idx)=>{
    const p=catalogue.find(x=>Number(x.id)===Number(i.id));
    if(!p)return '';
    return `<div class="order-edit-row">
      <img src="${esc(p.img||'spirulina.png')}" onerror="this.src='spirulina.png'">
      <div class="order-edit-product"><b>${esc(lang==='bn'?(p.bn||p.name):p.name)}</b><small>${money(p.price)} · ${t('স্টক','Stock')} ${p.stock}</small></div>
      <div class="order-edit-qty"><button type="button" onclick="changeOrderEditQty(${idx},-1)">−</button><b>${i.qty}</b><button type="button" onclick="changeOrderEditQty(${idx},1)">+</button></div>
      <b>${money(Number(p.price)*Number(i.qty))}</b>
      <button type="button" class="remove" onclick="removeOrderEditItem(${idx})">✕</button>
    </div>`;
  }).join('');
  const options=catalogue.filter(p=>p.active!==false&&Number(p.stock)>0).map(p=>`<option value="${p.id}">${esc(p.name)} / ${esc(p.bn)} — ${money(p.price)} — Stock ${p.stock}</option>`).join('');
  $('#orderEditBody').innerHTML=`<span class="eyebrow">EDIT ORDER</span>
    <h2>${esc(order.order_code)}</h2>
    <p>${esc(order.customer_name)} · ${esc(order.phone)}</p>
    <div class="order-edit-list">${rows||`<p>${t('কোনো পণ্য নেই','No products')}</p>`}</div>
    <div class="order-add-line"><select id="orderAddProduct">${options}</select><button class="secondary" type="button" onclick="addOrderEditProduct()">+ ${t('পণ্য যোগ করুন','Add product')}</button></div>
    <div class="order-edit-summary">
      <div><span>${t('পণ্যের মোট','Subtotal')}</span><b>${money(totals.sub)}</b></div>
      <div><span>${t('ডেলিভারি','Delivery')}</span><b>${money(totals.delivery)}</b></div>
      <div class="grand"><span>${t('সর্বমোট','Grand total')}</span><b>${money(totals.total)}</b></div>
    </div>
    <div class="order-edit-actions"><button class="secondary" type="button" onclick="closeModal('orderEditModal')">${t('বাতিল','Cancel')}</button><button class="primary" type="button" onclick="saveOrderEdit()">${t('পরিবর্তন সংরক্ষণ করুন','Save changes')}</button></div>`;
  modal.classList.add('show');
}
window.changeOrderEditQty=(idx,d)=>{
  if(!orderEditDraft?.items[idx])return;
  const item=orderEditDraft.items[idx],p=orderEditDraft.catalogue.find(x=>Number(x.id)===Number(item.id));
  const oldQty=(orderEditDraft.order.items||[]).find(x=>Number(x.product_id)===Number(item.id))?.quantity||0;
  const max=Number(p?.stock||0)+Number(oldQty||0);
  item.qty=Math.max(1,Math.min(Number(item.qty)+d,max||1));
  renderOrderEditor();
};
window.removeOrderEditItem=idx=>{orderEditDraft.items.splice(idx,1);renderOrderEditor()};
window.addOrderEditProduct=()=>{
  const id=Number($('#orderAddProduct')?.value);if(!id)return;
  const x=orderEditDraft.items.find(i=>Number(i.id)===id);
  if(x)x.qty+=1;else orderEditDraft.items.push({id,qty:1});
  renderOrderEditor();
};
window.saveOrderEdit=async()=>{
  if(!orderEditDraft?.items.length){alert(t('কমপক্ষে একটি পণ্য রাখতে হবে।','Keep at least one product.'));return}
  try{
    const updated=await api(`/api/admin/orders/${orderEditDraft.order.id}/items`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:orderEditDraft.items})});
    closeModal('orderEditModal');
    orderEditDraft=null;
    await loadProducts();
    await renderAdminPanel('orders');
    alert(t('Order ও Invoice আপডেট হয়েছে।','Order and invoice updated.'));
  }catch(e){alert(e.message)}
};

const pendingStatusChanges={};

window.setPendingStatus=(id,value)=>{
  const o=adminOrders.find(x=>Number(x.id)===Number(id));
  const btn=document.getElementById(`statusUpdateBtn-${id}`);
  if(!btn||!o)return;
  if(value===o.status){
    delete pendingStatusChanges[id];
    btn.disabled=true;
    btn.classList.remove('status-dirty');
    return;
  }
  pendingStatusChanges[id]=value;
  btn.disabled=false;
  btn.textContent=t('Update Status','Update Status');
  btn.classList.add('status-dirty');
};

window.saveStatusUpdate=async id=>{
  const status=pendingStatusChanges[id];
  if(!status)return;
  const btn=document.getElementById(`statusUpdateBtn-${id}`);
  let payload={status};
  if(status==='Cancelled'){
    if(!confirm(t('Cancel করলে এই order-এর product stock স্বয়ংক্রিয়ভাবে ফেরত যাবে। Continue?','Cancelling will automatically restore this order’s product stock. Continue?')))return;
  }
  if(status==='Returned'){
    const restock=confirm(t('Returned product কি আবার বিক্রিযোগ্য stock-এ যোগ করবেন?\nOK = Yes, Restock\nCancel = No, stock-এ যোগ হবে না','Restock the returned products for resale?\nOK = Yes, Restock\nCancel = No, do not restock'));
    payload.restockReturned=restock;
  }
  try{
    if(btn){btn.disabled=true;btn.textContent=t('Updating...','Updating...')}
    await api(`/api/admin/orders/${id}/status`,{
      method:'PATCH',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify(payload)
    });
    delete pendingStatusChanges[id];
    await loadProducts();
    await renderAdminPanel('orders');
  }catch(err){
    alert(err.message);
    if(btn){btn.disabled=false;btn.textContent=t('Update Status','Update Status')}
  }
};

window.saveOrderNote=async id=>{
  const el=document.getElementById(`orderNote-${id}`);
  const btn=document.getElementById(`orderNoteBtn-${id}`);
  if(!el||!btn||btn.disabled)return;
  try{
    btn.disabled=true;
    btn.textContent=t('Saving...','Saving...');
    await api(`/api/admin/orders/${id}/note`,{
      method:'PATCH',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({note:el.value})
    });
    el.dataset.original=el.value;
    btn.textContent=t('Saved','Saved');
    btn.classList.remove('note-dirty');
    setTimeout(()=>{btn.disabled=true;btn.textContent=t('Save Comment','Save Comment')},900);
    const o=adminOrders.find(x=>Number(x.id)===Number(id));
    if(o)o.admin_note=el.value;
  }catch(err){
    alert(err.message);
    btn.disabled=false;
    btn.textContent=t('Save Comment','Save Comment');
  }
};


window.unlockOrder=async id=>{
  const o=adminOrders.find(x=>Number(x.id)===Number(id));
  if(!o)return;
  const ok=confirm(t(
    `এই ${o.status} order unlock করবেন? Unlock করলে status আবার Pending হবে এবং Edit করা যাবে।`,
    `Unlock this ${o.status} order? Unlocking will reset status to Pending and make it editable again.`
  ));
  if(!ok)return;
  const verify=prompt(t(
    'নিশ্চিত করতে UNLOCK লিখুন:',
    'Type UNLOCK to confirm:'
  ));
  if(String(verify||'').trim().toUpperCase()!=='UNLOCK'){
    alert(t('Unlock বাতিল হয়েছে।','Unlock cancelled.'));
    return;
  }
  try{
    await api(`/api/admin/orders/${id}/unlock`,{method:'PATCH'});
    delete pendingStatusChanges[id];
    await renderAdminPanel('orders');
    alert(t('Order unlock হয়েছে এবং status Pending করা হয়েছে।','Order unlocked and status reset to Pending.'));
  }catch(err){alert(err.message)}
};


window.updateMobileConfirm=async(id,value)=>{
  try{
    await api(`/api/admin/orders/${id}/mobile-confirm`,{
      method:'PATCH',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({value})
    });
    const o=adminOrders.find(x=>Number(x.id)===Number(id));
    if(o)o.mobile_confirm=value;
  }catch(err){alert(err.message);await renderAdminPanel('orders')}
};

window.markOrderNoteDirty=(id)=>{
  const el=document.getElementById(`orderNote-${id}`);
  const btn=document.getElementById(`orderNoteBtn-${id}`);
  if(!el||!btn)return;
  const original=el.dataset.original||'';
  const current=el.value;
  const dirty=current!==original;
  btn.disabled=!dirty;
  btn.classList.toggle('note-dirty',dirty);
};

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
    $('#adminPanel').innerHTML=`<div class="tablewrap"><table><thead><tr>
      <th>ID</th>
      <th>${t('কাস্টমার','Customer')}</th>
      <th>${t('তারিখ','Date')}</th>
      <th>${t('মোট','Total')}</th>
      <th>${t('Mobile Confirm','Mobile Confirm')}</th>
      <th>${t('স্ট্যাটাস','Status')}</th>
      <th>${t('Comment','Comment')}</th>
      <th>Invoice</th>
    </tr></thead><tbody>${adminOrders.map(o=>{
      const locked=['Delivered','Cancelled','Returned'].includes(o.status);
      const mc=['Yes','No','Not response'].includes(o.mobile_confirm)?o.mobile_confirm:'Not response';
      return `<tr>
        <td><b>${esc(o.order_code)}</b><br><small>${esc(o.payment_method)}</small></td>
        <td><b>${esc(o.customer_name)}</b><br>${esc(o.phone)}<br><small>${esc(o.district)}</small></td>
        <td>${new Date(o.created_at+'Z').toLocaleString()}</td>
        <td>${money(o.total)}</td>
        <td>
          <select class="mobile-confirm-select" onchange="updateMobileConfirm(${o.id},this.value)">
            ${['Yes','No','Not response'].map(v=>`<option value="${v}" ${mc===v?'selected':''}>${v}</option>`).join('')}
          </select>
        </td>
        <td>
          <div class="status-editor">
            <select id="statusSelect-${o.id}" ${locked?'disabled':''} onchange="setPendingStatus(${o.id},this.value)">
              ${['Pending','Confirmed','Processing','Shipped','Delivered','Cancelled','Returned'].map(s=>`<option ${o.status===s?'selected':''}>${s}</option>`).join('')}
            </select>
            ${locked
              ? `<button class="secondary unlock-btn" type="button" onclick="unlockOrder(${o.id})">🔓 ${t('Unlock Order','Unlock Order')}</button>`
              : `<button id="statusUpdateBtn-${o.id}" class="secondary" type="button" disabled onclick="saveStatusUpdate(${o.id})">${t('Update Status','Update Status')}</button>`
            }
          </div>
        </td>
        <td>
          <div class="order-note-box compact">
            <textarea id="orderNote-${o.id}" data-original="${esc(o.admin_note||'')}" maxlength="3000" oninput="markOrderNoteDirty(${o.id})" placeholder="${t('Internal comment...','Internal comment...')}">${esc(o.admin_note||'')}</textarea>
            <button id="orderNoteBtn-${o.id}" class="secondary" type="button" disabled onclick="saveOrderNote(${o.id})">${t('Save Comment','Save Comment')}</button>
            <small>${t('Print/PDF-তে দেখাবে না।','Hidden from Print/PDF.')}</small>
          </div>
        </td>
        <td>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${locked?`<button class="secondary unlock-btn" type="button" onclick="unlockOrder(${o.id})">🔓 ${t('Unlock','Unlock')}</button>`:`<button class="secondary" onclick="editOrder(${o.id})">✏️ Edit</button>`}
            <button class="secondary" onclick="adminInvoice(${o.id})">🧾 View / Print</button>
          </div>
        </td>
      </tr>`;
    }).join('')}</tbody></table></div>`;
  } else if(tab==='products'){
    adminProducts=await api('/api/admin/products');
    $('#adminPanel').innerHTML=`<div class="product-toolbar"><div><b>${t('পণ্যসমূহ','Products')}</b><small>${adminProducts.length} ${t('টি পণ্য','items')}</small></div><button class="primary" onclick="activateAdminTab('add')">+ ${t('নতুন পণ্য','Add Product')}</button></div><div class="admin-product-list">${adminProducts.map(p=>`<article class="product-admin-card"><img src="${esc(p.img)}" onerror="this.src='spirulina.png'"><div class="product-admin-main"><b>${esc(p.name)}</b><span>${esc(p.bn)}</span><small>${money(p.price)} · Stock ${p.stock} · ${esc(p.cat)}</small></div><span class="status-pill ${p.active?'on':'off'}">${p.active?'Active':'Hidden'}</span><button class="secondary" onclick="editProduct(${p.id})">Edit</button></article>`).join('')}</div>`;
  } else if(tab==='add') $('#adminPanel').innerHTML=productForm({},'add');
}
window.activateAdminTab=async tab=>{$$('.admin-tabs button').forEach(x=>x.classList.toggle('active',x.dataset.tab===tab));await renderAdminPanel(tab)};
$$('.admin-tabs button').forEach(b=>b.onclick=()=>activateAdminTab(b.dataset.tab));
window.editProduct=id=>{const p=adminProducts.find(x=>x.id===id);if(!p)return;$$('.admin-tabs button').forEach(x=>x.classList.remove('active'));$('#adminPanel').innerHTML=productForm(p,'edit')};
window.saveProductForm=async(e,id)=>{e.preventDefault();const fd=new FormData(e.target),obj=Object.fromEntries(fd.entries());obj.active=e.target.active.checked;delete obj.imageFile;const file=e.target.querySelector('[name=imageFile]')?.files?.[0];if(file)obj.imageData=await fileToDataURL(file);const url=id?`/api/admin/products/${id}`:'/api/admin/products';const method=id?'PUT':'POST';try{await api(url,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(obj)});await loadProducts();await activateAdminTab('products')}catch(err){alert(err.message)}};
window.deleteProduct=async id=>{if(!confirm(t('এই পণ্যটি মুছে ফেলবেন?','Delete this product?')))return;try{await api(`/api/admin/products/${id}`,{method:'DELETE'});cart=cart.filter(x=>x.id!==id);saveCart();await loadProducts();await activateAdminTab('products')}catch(err){alert(err.message)}};
window.updateStatus=async(id,status)=>{pendingStatusChanges[id]=status;await saveStatusUpdate(id)};
$('#adminBtn').onclick=()=>renderAdmin('orders');
$('#exportOrders').onclick=()=>{if(!adminOrders.length)return;const rows=[['Order ID','Customer','Phone','District','Total','Status','Date'],...adminOrders.map(o=>[o.order_code,o.customer_name,o.phone,o.district,o.total,o.status,o.created_at])];const csv=rows.map(r=>r.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='greencare-orders.csv';a.click();URL.revokeObjectURL(a.href)};


(()=>{
 if(document.getElementById('order-note-status-style'))return;
 const s=document.createElement('style');
 s.id='order-note-status-style';
 s.textContent=`
 .status-editor{display:flex;flex-direction:column;gap:7px;min-width:150px}
 .status-editor select{padding:8px;border:1px solid #bfd4c8;border-radius:8px;background:#fff}
 .status-editor .status-dirty{background:#0b643e;color:#fff;border-color:#0b643e}
 .order-note-box{min-width:260px}
 .order-note-box textarea{width:100%;min-height:82px;resize:vertical;padding:9px;border:1px solid #bfd4c8;border-radius:8px;font:inherit;line-height:1.4;background:#fff}
 .order-note-box button{margin-top:7px}
 .order-note-box small{display:block;margin-top:6px;color:#6e7f77;line-height:1.35}
 @media(max-width:800px){.order-note-box{min-width:220px}.status-editor{min-width:135px}}
 `;
 document.head.appendChild(s);
})();


(()=>{
 if(document.getElementById('unlock-order-style'))return;
 const s=document.createElement('style');
 s.id='unlock-order-style';
 s.textContent=`
 .unlock-btn{border-color:#d89b26!important;color:#8b5a00!important;background:#fff8e7!important}
 .unlock-btn:hover{background:#ffefc2!important}
 `;
 document.head.appendChild(s);
})();


(()=>{
 if(document.getElementById('mobile-confirm-comment-style'))return;
 const s=document.createElement('style');
 s.id='mobile-confirm-comment-style';
 s.textContent=`
 .mobile-confirm-select{min-width:122px;padding:8px;border:1px solid #bfd4c8;border-radius:8px;background:#fff}
 .order-note-box.compact{min-width:220px}
 .order-note-box.compact textarea{min-height:48px;height:48px;max-height:110px}
 .order-note-box .note-dirty{background:#0b643e!important;color:#fff!important;border-color:#0b643e!important}
 .order-note-box button[disabled]{opacity:.45;cursor:not-allowed}
 `;
 document.head.appendChild(s);
})();

applyLang();loadProducts();



// PelicanCarebd AI Sales Assistant
(()=>{
 const fab=document.getElementById('aiAgentFab'),panel=document.getElementById('aiAgentPanel'),close=document.getElementById('aiAgentClose'),
 form=document.getElementById('aiAgentForm'),input=document.getElementById('aiAgentInput'),msgs=document.getElementById('aiAgentMessages');
 if(!fab||!panel||!form||!input||!msgs) return;

 const add=(txt,cls='bot')=>{
   const d=document.createElement('div');
   d.className='ai-msg '+cls;
   d.textContent=txt;
   msgs.appendChild(d);
   msgs.scrollTop=msgs.scrollHeight;
 };

 function addQtyToCart(id,qty){
   const p=products.find(x=>Number(x.id)===Number(id));
   if(!p||p.stock<1) return false;
   qty=Math.max(1,Math.min(Number(qty)||1,Number(p.stock)||1));
   const x=cart.find(i=>Number(i.id)===Number(id));
   if(x)x.qty=Math.min((Number(x.qty)||0)+qty,p.stock);
   else cart.push({id:p.id,qty});
   return true;
 }

 function applyAgentActions(raw){
   let text=String(raw||'');
   let changed=false, shouldCheckout=false;
   text=text.replace(/\[\[ADD_TO_CART:(\d+):(\d+)\]\]/g,(_,id,qty)=>{
     if(addQtyToCart(id,qty))changed=true;
     return '';
   });
   text=text.replace(/\[\[OPEN_CHECKOUT\]\]/g,()=>{shouldCheckout=true;return ''});
   if(changed){saveCart();renderCart()}
   if(shouldCheckout&&cart.length){
     closeCart();
     $('#checkoutForm')?.classList.remove('hidden');
     $('#orderSuccess')?.classList.add('hidden');
     updateCheckout();
     openModal('checkoutModal');
   }else if(changed){
     openCart();
   }
   return text.replace(/\n{3,}/g,'\n\n').trim();
 }

 const open=()=>{panel.classList.add('open');panel.setAttribute('aria-hidden','false');setTimeout(()=>input.focus(),100)};
 fab.onclick=open;
 close.onclick=()=>{panel.classList.remove('open');panel.setAttribute('aria-hidden','true')};
 document.querySelectorAll('[data-aiq]').forEach(b=>b.onclick=()=>{input.value=b.dataset.aiq;form.requestSubmit()});

 form.onsubmit=async e=>{
   e.preventDefault();
   const q=input.value.trim(); if(!q)return;
   add(q,'user'); input.value=''; input.disabled=true;
   const wait=document.createElement('div');wait.className='ai-msg bot';wait.textContent='...';msgs.appendChild(wait);msgs.scrollTop=msgs.scrollHeight;
   try{
     const r=await fetch('/api/ai-chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:q,language:(window.currentLang||document.documentElement.lang||'bn')})});
     let d={};try{d=await r.json()}catch(_){}
     wait.remove();
     if(!r.ok)throw new Error(`HTTP ${r.status}: ${d.error||d.message||'AI service unavailable'}`);
     const clean=applyAgentActions(d.reply||'');
     if(clean)add(clean,'bot');
   }catch(err){
     wait.remove();
     const msg=String(err&&err.message?err.message:err||'Unknown error');
     add('AI Error: '+msg,'error');
     console.error('[PelicanCare AI]',err);
   }finally{input.disabled=false;input.focus()}
 };
})();


(()=>{
 const s=document.createElement('style');s.textContent=`
 #adminPanel button[disabled]{opacity:.45;cursor:not-allowed;filter:grayscale(.5)}
 `;document.head.appendChild(s);
})();
