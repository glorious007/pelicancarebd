const fs=require('fs'),path=require('path'),http=require('http'),crypto=require('crypto');
const {URL}=require('url');
function loadEnv(){const f=path.join(__dirname,'.env');if(!fs.existsSync(f))return;for(const line of fs.readFileSync(f,'utf8').split(/\r?\n/)){const m=line.match(/^([A-Z0-9_]+)=(.*)$/);if(m&&!process.env[m[1]])process.env[m[1]]=m[2]}}
loadEnv();
const {db,seed,hashPassword,verifyPassword}=require('./db');seed();
const PORT=Number(process.env.PORT||3000),SECRET=process.env.JWT_SECRET;if(!SECRET)throw new Error('JWT_SECRET required');
const uploads=path.join(__dirname,'uploads');fs.mkdirSync(uploads,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.xml':'application/xml; charset=utf-8','.txt':'text/plain; charset=utf-8','.webmanifest':'application/manifest+json'};
const json=(res,status,data,headers={})=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8',...headers});res.end(JSON.stringify(data))};
function body(req,limit=8*1024*1024){return new Promise((resolve,reject)=>{let s='';req.on('data',c=>{s+=c;if(Buffer.byteLength(s)>limit){reject(new Error('Payload too large'));req.destroy()}});req.on('end',()=>{try{resolve(s?JSON.parse(s):{})}catch{reject(new Error('Invalid JSON'))}});req.on('error',reject)})}
function cookieMap(req){return Object.fromEntries(String(req.headers.cookie||'').split(';').map(x=>x.trim()).filter(Boolean).map(x=>{const i=x.indexOf('=');return[decodeURIComponent(x.slice(0,i)),decodeURIComponent(x.slice(i+1))]}))}
function signSession(admin){const payload=Buffer.from(JSON.stringify({id:admin.id,username:admin.username,exp:Date.now()+12*3600e3})).toString('base64url');const sig=crypto.createHmac('sha256',SECRET).update(payload).digest('base64url');return `${payload}.${sig}`}
function session(req){try{const tok=cookieMap(req).gc_admin;if(!tok)return null;const [p,s]=tok.split('.');const good=crypto.createHmac('sha256',SECRET).update(p).digest('base64url');if(!s||s.length!==good.length||!crypto.timingSafeEqual(Buffer.from(s),Buffer.from(good)))return null;const v=JSON.parse(Buffer.from(p,'base64url').toString());return v.exp>Date.now()?v:null}catch{return null}}
function product(r){return{id:Number(r.id),slug:r.slug,name:r.name_en,bn:r.name_bn,cat:r.category,price:Number(r.price),old:Number(r.old_price),stock:Number(r.stock),img:r.image,desc:r.description_en,descBn:r.description_bn,benefits:r.benefits_en,benefitsBn:r.benefits_bn,ingredients:r.ingredients_en,ingredientsBn:r.ingredients_bn,warning:r.warning_en,warningBn:r.warning_bn,active:!!r.active}}
function slugify(v){return String(v||'product').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||`product-${Date.now()}`}
function saveDataImage(data){if(!data||!data.startsWith('data:image/'))return null;const m=data.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);if(!m)throw new Error('Unsupported image format');const ext=m[1]==='jpeg'?'jpg':m[1],buf=Buffer.from(m[2],'base64');if(buf.length>5*1024*1024)throw new Error('Image must be 5MB or smaller');const name=`${Date.now()}-${crypto.randomBytes(5).toString('hex')}.${ext}`;fs.writeFileSync(path.join(uploads,name),buf);return `/uploads/${name}`}
function payload(b,current='assets/spirulina.png'){const uploaded=saveDataImage(b.imageData);return{slug:slugify(b.slug||b.name),name_en:String(b.name||'').trim(),name_bn:String(b.bn||'').trim(),category:String(b.cat||'other'),price:Math.max(0,Number(b.price||0)),old_price:Math.max(0,Number(b.old||0)),stock:Math.max(0,parseInt(b.stock||0,10)),image:uploaded||(String(b.img||'').trim()||current),description_en:String(b.desc||''),description_bn:String(b.descBn||''),benefits_en:String(b.benefits||''),benefits_bn:String(b.benefitsBn||''),ingredients_en:String(b.ingredients||''),ingredients_bn:String(b.ingredientsBn||''),warning_en:String(b.warning||''),warning_bn:String(b.warningBn||''),active:b.active?1:0}}
function serve(res,pathname){let rel=pathname==='/'?'index.html':decodeURIComponent(pathname.replace(/^\//,''));if(rel.includes('..'))return false;const f=path.join(__dirname,rel);if(!f.startsWith(__dirname)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return false;res.writeHead(200,{'Content-Type':mime[path.extname(f).toLowerCase()]||'application/octet-stream','Cache-Control':rel.startsWith('uploads/')?'public, max-age=86400':'no-cache'});fs.createReadStream(f).pipe(res);return true}
async function handle(req,res){const u=new URL(req.url,`http://${req.headers.host||'localhost'}`),p=u.pathname,method=req.method;
 try{
  if(method==='GET'&&p==='/api/products')return json(res,200,db.prepare('SELECT * FROM products WHERE active=1 ORDER BY id DESC').all().map(product));
  if(method==='GET'&&p==='/api/orders/track'){const o=db.prepare('SELECT order_code,status,payment_status,total,created_at FROM orders WHERE order_code=? AND phone=?').get(u.searchParams.get('id')||'',u.searchParams.get('phone')||'');return o?json(res,200,o):json(res,404,{error:'Order not found'})}
  if(method==='POST'&&p==='/api/orders'){const b=await body(req);if(!b.name||!/^01\d{9}$/.test(String(b.phone||''))||!b.district||!b.address||!Array.isArray(b.items)||!b.items.length)return json(res,400,{error:'Invalid order data'});if(b.payment!=='cod')return json(res,400,{error:'Online payment is not enabled yet'});db.exec('BEGIN');try{let subtotal=0;const items=[];for(const i of b.items){const pr=db.prepare('SELECT * FROM products WHERE id=? AND active=1').get(i.id);const q=Math.max(1,parseInt(i.qty||1));if(!pr)throw new Error('Product not found');if(Number(pr.stock)<q)throw new Error(`${pr.name_en} stock is insufficient`);subtotal+=Number(pr.price)*q;items.push({pr,q})}const delivery=subtotal?(b.area==='dhaka'?80:130):0,total=subtotal+delivery,code=`GC-${new Date().toISOString().slice(0,10).replace(/-/g,'')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;const info=db.prepare('INSERT INTO orders(order_code,customer_name,phone,email,area,district,address,note,payment_method,subtotal,delivery_charge,total) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run(code,String(b.name).trim(),String(b.phone),String(b.email||''),String(b.area||'outside'),String(b.district),String(b.address),String(b.note||''),'cod',subtotal,delivery,total);const oid=Number(info.lastInsertRowid),add=db.prepare('INSERT INTO order_items(order_id,product_id,product_name,product_name_bn,unit_price,quantity,line_total) VALUES(?,?,?,?,?,?,?)'),dec=db.prepare('UPDATE products SET stock=stock-?,updated_at=CURRENT_TIMESTAMP WHERE id=?');for(const {pr,q} of items){add.run(oid,pr.id,pr.name_en,pr.name_bn,pr.price,q,Number(pr.price)*q);dec.run(q,pr.id)}db.exec('COMMIT');return json(res,201,{orderCode:code,phone:String(b.phone),subtotal,delivery,total,status:'Pending'})}catch(e){db.exec('ROLLBACK');throw e}}
  if(method==='POST'&&p==='/api/ai-chat'){
    const b=await body(req),message=String(b.message||'').trim();
    if(!message)return json(res,400,{error:'Message required'});

    let rows=[];
    try{
      rows=db.prepare('SELECT id,name_en,name_bn,price,stock,description_en,description_bn,benefits_en,benefits_bn,ingredients_en,ingredients_bn,warning_en,warning_bn FROM products WHERE active=1 ORDER BY id').all();
    }catch(e){console.error('[AI] Product context error:',e?.message||e)}

    const lower=message.toLowerCase();
    const normalize=s=>String(s||'').toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]+/g,' ').trim();
    const msgN=normalize(message);

    // Local no-cost fallback for business/contact/order basics.
    function localReply(){
      const bn=/[\u0980-\u09ff]/.test(message);
      const businessInfo=bn
        ? 'PelicanCarebd একটি বাংলাদেশভিত্তিক bilingual wellness ও food supplement online store। যোগাযোগ: 01829-463550, Email: info@pelicancarebd.com, Website: pelicancarebd.com। Cash on Delivery আছে। ঢাকা ডেলিভারি ৳80, ঢাকার বাইরে ৳130। WhatsApp-এও অর্ডার করা যায়।'
        : 'PelicanCarebd is a bilingual Bangladesh wellness and food-supplement online store. Contact: 01829-463550, Email: info@pelicancarebd.com, Website: pelicancarebd.com. Cash on Delivery is available. Delivery is BDT 80 in Dhaka and BDT 130 outside Dhaka. WhatsApp ordering is also available.';

      if(/contact|phone|mobile|email|যোগাযোগ|মোবাইল|ফোন|ইমেইল|address|ঠিকানা|business|company|কোম্পানি/.test(lower))return businessInfo;
      if(/delivery|shipping|ডেলিভারি|শিপিং/.test(lower))return bn?'ঢাকার মধ্যে ডেলিভারি চার্জ ৳80 এবং ঢাকার বাইরে ৳130।':'Delivery is BDT 80 inside Dhaka and BDT 130 outside Dhaka.';
      if(/payment|cod|cash on delivery|পেমেন্ট|ক্যাশ অন ডেলিভারি/.test(lower))return bn?'বর্তমানে Cash on Delivery ব্যবহার করে অর্ডার করতে পারবেন।':'You can currently place orders using Cash on Delivery.';
      if(/whatsapp|হোয়াটসঅ্যাপ|হোয়াটসঅ্যাপ/.test(lower))return bn?'WhatsApp order/support: 01829-463550।':'WhatsApp order/support: 01829-463550.';

      const found=rows.find(x=>{
        const a=normalize(x.name_en),bb=normalize(x.name_bn);
        return (a&&msgN.includes(a))||(bb&&msgN.includes(bb));
      });
      if(found){
        const qtyMatch=message.match(/(?:^|\s)(\d+)\s*(?:টা|টি|pcs?|piece|pieces)?/i);
        const qty=qtyMatch?Math.max(1,Number(qtyMatch[1])):1;
        const wantsOrder=/order|buy|purchase|অর্ডার|কিনতে|নিব|নেব|চাই/.test(lower);
        if(wantsOrder){
          if(Number(found.stock)<1)return bn?`${found.name_bn||found.name_en} বর্তমানে স্টকে নেই।`:`${found.name_en} is currently out of stock.`;
          const q=Math.min(qty,Number(found.stock));
          return (bn
            ? `${found.name_bn||found.name_en} ${q}টি কার্টে যোগ করছি। Checkout form-এ আপনার নাম, মোবাইল ও ঠিকানা দিয়ে অর্ডার নিশ্চিত করুন।`
            : `I’m adding ${q} × ${found.name_en} to your cart. Complete your name, phone and address in checkout to confirm the order.`)
            + `\n[[ADD_TO_CART:${found.id}:${q}]][[OPEN_CHECKOUT]]`;
        }
        return bn
          ? `${found.name_bn||found.name_en} — মূল্য ৳${found.price}, স্টক ${found.stock}। ${found.description_bn||''} ${found.benefits_bn||''}`.trim()
          : `${found.name_en} — BDT ${found.price}, stock ${found.stock}. ${found.description_en||''} ${found.benefits_en||''}`.trim();
      }

      if(/product|পণ্য|কি কি|কী কী|list|available/.test(lower)){
        const list=rows.slice(0,20).map(x=>`${bn?(x.name_bn||x.name_en):x.name_en} — ৳${x.price}${Number(x.stock)>0?'':' (Out of stock)'}`).join('\n');
        return (bn?'বর্তমানে পাওয়া যাচ্ছে:\n':'Currently available:\n')+list;
      }
      if(/order|অর্ডার|checkout|চেকআউট/.test(lower))return bn
        ? 'যে পণ্যটি অর্ডার করতে চান তার নাম ও পরিমাণ লিখুন—যেমন “Spirulina 2টা অর্ডার করব”। আমি কার্টে যোগ করে checkout খুলে দেব।'
        : 'Tell me the product and quantity, for example “Order 2 Spirulina”. I can add it to the cart and open checkout.';
      return null;
    }

    const fallback=localReply();

    // If API is not configured/quota unavailable, useful basic sales flow still works locally.
    if(!process.env.OPENAI_API_KEY){
      return json(res,200,{reply:fallback || (/[\u0980-\u09ff]/.test(message)
        ? 'আমি business info, product price/stock, delivery, COD ও order করতে সাহায্য করতে পারি। পণ্যের নাম লিখুন।'
        : 'I can help with business info, product price/stock, delivery, COD and ordering. Tell me the product name.')});
    }

    const productContext=rows.map(x=>`ID ${x.id} | ${x.name_en} / ${x.name_bn} | BDT ${x.price} | stock ${x.stock} | ${x.description_en||''} | benefits: ${x.benefits_en||''} | ingredients: ${x.ingredients_en||''} | warning: ${x.warning_en||''}`).join('\n');

    const instructions=`You are PelicanCarebd AI Sales Assistant for a Bangladesh bilingual food supplement and wellness e-commerce store.

BUSINESS INFORMATION
Brand: PelicanCarebd
Website: pelicancarebd.com
Phone / WhatsApp: 01829-463550
Email: info@pelicancarebd.com
Language: Bangla and English
Payment currently available: Cash on Delivery
Delivery charge: BDT 80 inside Dhaka; BDT 130 outside Dhaka.
Customers can order through website checkout or WhatsApp.

YOUR JOB
1. Answer business/contact/payment/delivery questions.
2. Answer current product name, price, stock, description, ingredients and benefits ONLY from CURRENT STORE PRODUCTS below.
3. Help customers compare/select products based on stated nutritional goals, without diagnosis or guaranteed treatment claims.
4. Guide customers from inquiry to order.
5. When the customer EXPLICITLY asks to buy/order a clearly identifiable product and quantity, append exactly:
[[ADD_TO_CART:PRODUCT_ID:QUANTITY]][[OPEN_CHECKOUT]]
Use the real numeric product ID from the store data. Never emit an order marker unless the customer clearly asks to order/buy.
If quantity is absent, ask the quantity instead of emitting a marker.
For multiple explicitly requested products, emit one ADD_TO_CART marker per product, then one OPEN_CHECKOUT marker.
Never claim an order is completed merely by adding to cart. Say checkout details must be completed and the order confirmed.

HEALTH SAFETY
Never diagnose disease, promise cure, recommend replacing prescribed medicine, or invent dosing.
For pregnancy, breastfeeding, children, allergies, medicine interactions, chronic/serious health conditions, or uncertain dosing, recommend checking the product label and consulting a qualified doctor/pharmacist.
Describe benefits only as nutritional/supportive benefits.

LANGUAGE
Reply in Bangla when the user writes Bangla, English when English, naturally mixed when mixed.
Keep responses concise and sales-friendly.

CURRENT STORE PRODUCTS
${productContext}`;

    try{
      const apiResp=await fetch('https://api.openai.com/v1/responses',{
        method:'POST',
        headers:{'Content-Type':'application/json','Authorization':`Bearer ${process.env.OPENAI_API_KEY}`},
        body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-5.6',instructions,input:message,max_output_tokens:550})
      });
      let data={};try{data=await apiResp.json()}catch{}
      if(!apiResp.ok){
        const providerMsg=data?.error?.message||data?.error?.code||'AI provider error';
        console.error(`[AI] OpenAI HTTP ${apiResp.status}: ${providerMsg}`);
        // Quota/API failure falls back to local business/order assistant instead of breaking customer flow.
        if(fallback)return json(res,200,{reply:fallback});
        return json(res,200,{reply:/[\u0980-\u09ff]/.test(message)
          ? 'AI service সাময়িকভাবে সীমিত। তবে আমি product, price, stock, delivery, COD ও order flow-এ সাহায্য করতে পারি। পণ্যের নাম লিখুন।'
          : 'The AI service is temporarily limited, but I can still help with products, price, stock, delivery, COD and order flow. Tell me the product name.'});
      }
      let reply='';
      if(typeof data.output_text==='string')reply=data.output_text;
      if(!reply&&Array.isArray(data.output))reply=data.output.flatMap(o=>Array.isArray(o.content)?o.content:[]).map(c=>typeof c.text==='string'?c.text:'').filter(Boolean).join('\n');
      return json(res,200,{reply:reply||fallback||'দুঃখিত, এখন উত্তর তৈরি করা যাচ্ছে না।'});
    }catch(e){
      console.error('[AI] Internal/connectivity error:',e?.message||e);
      return json(res,200,{reply:fallback||(/[\u0980-\u09ff]/.test(message)
        ? 'সংযোগ সীমিত হলেও আমি product, price, stock, delivery ও order flow-এ সাহায্য করতে পারি।'
        : 'Even with limited connectivity, I can help with products, prices, stock, delivery and ordering.')});
    }
  }
  if(method==='POST'&&p==='/api/admin/login'){const b=await body(req),a=db.prepare('SELECT * FROM admins WHERE username=?').get(String(b.username||''));if(!a||!verifyPassword(String(b.password||''),a.password_hash))return json(res,401,{error:'Invalid username or password'});return json(res,200,{ok:true,username:a.username},{'Set-Cookie':`gc_admin=${encodeURIComponent(signSession(a))}; HttpOnly; SameSite=Lax; Path=/; Max-Age=43200${process.env.NODE_ENV==='production'?'; Secure':''}`})}
  if(method==='POST'&&p==='/api/admin/logout')return json(res,200,{ok:true},{'Set-Cookie':'gc_admin=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0'});
  const a=session(req);if(p.startsWith('/api/admin/')&&!a)return json(res,401,{error:'Unauthorized'});
  if(method==='GET'&&p==='/api/admin/me')return json(res,200,{ok:true,username:a.username});
  if(method==='GET'&&p==='/api/admin/stats'){const total=Number(db.prepare('SELECT COUNT(*) c FROM orders').get().c),pending=Number(db.prepare("SELECT COUNT(*) c FROM orders WHERE status='Pending'").get().c),delivered=Number(db.prepare("SELECT COUNT(*) c FROM orders WHERE status='Delivered'").get().c),revenue=Number(db.prepare("SELECT COALESCE(SUM(total),0) s FROM orders WHERE status='Delivered'").get().s);return json(res,200,{total,pending,delivered,revenue})}
  if(method==='GET'&&p==='/api/admin/orders'){const os=db.prepare('SELECT * FROM orders ORDER BY id DESC').all(),st=db.prepare('SELECT * FROM order_items WHERE order_id=?');return json(res,200,os.map(o=>({...o,items:st.all(o.id)})))}
  if(method==='GET'&&p==='/api/admin/products')return json(res,200,db.prepare('SELECT * FROM products ORDER BY id DESC').all().map(product));
  let editOrderMatch=p.match(/^\/api\/admin\/orders\/(\d+)\/items$/);
  if(method==='PUT'&&editOrderMatch){
    const oid=Number(editOrderMatch[1]),b=await body(req);
    const order=db.prepare('SELECT * FROM orders WHERE id=?').get(oid);
    if(!order)return json(res,404,{error:'Order not found'});
    if(['Delivered','Cancelled','Returned'].includes(order.status))return json(res,400,{error:'Finalized orders cannot be edited'});
    if(!Array.isArray(b.items)||!b.items.length)return json(res,400,{error:'At least one product is required'});

    db.exec('BEGIN');
    try{
      const oldItems=db.prepare('SELECT * FROM order_items WHERE order_id=?').all(oid);
      const restore=db.prepare('UPDATE products SET stock=stock+?,updated_at=CURRENT_TIMESTAMP WHERE id=?');
      for(const it of oldItems){ if(it.product_id) restore.run(Number(it.quantity||0),Number(it.product_id)); }

      // Merge duplicate product lines from the editor.
      const merged=new Map();
      for(const raw of b.items){
        const pid=Number(raw.id||raw.product_id),q=Math.max(0,parseInt(raw.qty||raw.quantity||0,10));
        if(pid&&q>0)merged.set(pid,(merged.get(pid)||0)+q);
      }
      if(!merged.size)throw new Error('At least one product is required');

      const wanted=[];
      let subtotal=0;
      for(const [pid,q] of merged){
        const pr=db.prepare('SELECT * FROM products WHERE id=?').get(pid);
        if(!pr)throw new Error('Product not found');
        if(Number(pr.stock)<q)throw new Error(`${pr.name_en} stock is insufficient. Available: ${pr.stock}`);
        wanted.push({pr,q});
        subtotal+=Number(pr.price)*q;
      }

      db.prepare('DELETE FROM order_items WHERE order_id=?').run(oid);
      const add=db.prepare('INSERT INTO order_items(order_id,product_id,product_name,product_name_bn,unit_price,quantity,line_total) VALUES(?,?,?,?,?,?,?)');
      const dec=db.prepare('UPDATE products SET stock=stock-?,updated_at=CURRENT_TIMESTAMP WHERE id=?');
      for(const {pr,q} of wanted){
        add.run(oid,pr.id,pr.name_en,pr.name_bn,Number(pr.price),q,Number(pr.price)*q);
        dec.run(q,pr.id);
      }
      const delivery=subtotal?(order.area==='dhaka'?80:130):0,total=subtotal+delivery;
      db.prepare('UPDATE orders SET subtotal=?,delivery_charge=?,total=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(subtotal,delivery,total,oid);
      db.exec('COMMIT');

      const updated=db.prepare('SELECT * FROM orders WHERE id=?').get(oid);
      const items=db.prepare('SELECT * FROM order_items WHERE order_id=?').all(oid);
      return json(res,200,{...updated,items});
    }catch(e){
      db.exec('ROLLBACK');
      throw e;
    }
  }
  let noteMatch=p.match(/^\/api\/admin\/orders\/(\d+)\/note$/);
  if(method==='PATCH'&&noteMatch){
    const b=await body(req);
    const note=String(b.note||'').slice(0,3000);
    const exists=db.prepare('SELECT id FROM orders WHERE id=?').get(Number(noteMatch[1]));
    if(!exists)return json(res,404,{error:'Order not found'});
    db.prepare('UPDATE orders SET admin_note=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(note,Number(noteMatch[1]));
    return json(res,200,{ok:true,note});
  }
  let mobileConfirmMatch=p.match(/^\/api\/admin\/orders\/(\d+)\/mobile-confirm$/);
  if(method==='PATCH'&&mobileConfirmMatch){
    const oid=Number(mobileConfirmMatch[1]),b=await body(req);
    const value=String(b.value||'');
    const allowed=['Yes','No','Not response'];
    if(!allowed.includes(value))return json(res,400,{error:'Invalid mobile confirmation value'});
    const exists=db.prepare('SELECT id FROM orders WHERE id=?').get(oid);
    if(!exists)return json(res,404,{error:'Order not found'});
    db.prepare('UPDATE orders SET mobile_confirm=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(value,oid);
    return json(res,200,{ok:true,value});
  }
  let unlockMatch=p.match(/^\/api\/admin\/orders\/(\d+)\/unlock$/);
  if(method==='PATCH'&&unlockMatch){
    const oid=Number(unlockMatch[1]);
    const o=db.prepare('SELECT * FROM orders WHERE id=?').get(oid);
    if(!o)return json(res,404,{error:'Order not found'});
    if(!['Delivered','Cancelled','Returned'].includes(o.status))return json(res,400,{error:'Order is not locked'});
    db.exec('BEGIN');
    try{
      if(Number(o.stock_restored)){
        const items=db.prepare('SELECT product_id,quantity FROM order_items WHERE order_id=?').all(oid);
        for(const it of items){
          const pr=db.prepare('SELECT stock,name_en FROM products WHERE id=?').get(it.product_id);
          if(!pr || Number(pr.stock)<Number(it.quantity||0))throw new Error(`${pr?.name_en||'Product'} stock is insufficient to reopen this order`);
        }
        const deduct=db.prepare('UPDATE products SET stock=stock-?,updated_at=CURRENT_TIMESTAMP WHERE id=?');
        for(const it of items) if(it.product_id) deduct.run(Number(it.quantity||0),Number(it.product_id));
      }
      db.prepare("UPDATE orders SET status='Pending',stock_restored=0,updated_at=CURRENT_TIMESTAMP WHERE id=?").run(oid);
      db.exec('COMMIT');
      return json(res,200,{ok:true,status:'Pending'});
    }catch(e){db.exec('ROLLBACK');throw e}
  }
  let m=p.match(/^\/api\/admin\/orders\/(\d+)\/status$/);
  if(method==='PATCH'&&m){
    const oid=Number(m[1]),b=await body(req),ok=['Pending','Confirmed','Processing','Shipped','Delivered','Cancelled','Returned'];
    if(!ok.includes(b.status))return json(res,400,{error:'Invalid status'});
    const o=db.prepare('SELECT * FROM orders WHERE id=?').get(oid);
    if(!o)return json(res,404,{error:'Order not found'});

    // Cancelled always restores stock once.
    if(b.status==='Cancelled' && !Number(o.stock_restored)){
      db.exec('BEGIN');
      try{
        const items=db.prepare('SELECT product_id,quantity FROM order_items WHERE order_id=?').all(oid);
        const restock=db.prepare('UPDATE products SET stock=stock+?,updated_at=CURRENT_TIMESTAMP WHERE id=?');
        for(const it of items) if(it.product_id) restock.run(Number(it.quantity||0),Number(it.product_id));
        db.prepare("UPDATE orders SET status='Cancelled',stock_restored=1,updated_at=CURRENT_TIMESTAMP WHERE id=?").run(oid);
        db.exec('COMMIT');
        return json(res,200,{ok:true,status:'Cancelled',stockRestored:true});
      }catch(e){db.exec('ROLLBACK');throw e}
    }

    // Returned needs an explicit restock decision from Admin.
    if(b.status==='Returned'){
      if(typeof b.restockReturned!=='boolean')return json(res,400,{error:'Returned order requires restock decision'});
      db.exec('BEGIN');
      try{
        if(b.restockReturned && !Number(o.stock_restored)){
          const items=db.prepare('SELECT product_id,quantity FROM order_items WHERE order_id=?').all(oid);
          const restock=db.prepare('UPDATE products SET stock=stock+?,updated_at=CURRENT_TIMESTAMP WHERE id=?');
          for(const it of items) if(it.product_id) restock.run(Number(it.quantity||0),Number(it.product_id));
          db.prepare("UPDATE orders SET status='Returned',stock_restored=1,updated_at=CURRENT_TIMESTAMP WHERE id=?").run(oid);
        }else{
          db.prepare("UPDATE orders SET status='Returned',updated_at=CURRENT_TIMESTAMP WHERE id=?").run(oid);
        }
        db.exec('COMMIT');
        return json(res,200,{ok:true,status:'Returned',stockRestored:!!b.restockReturned});
      }catch(e){db.exec('ROLLBACK');throw e}
    }

    db.prepare('UPDATE orders SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(b.status,oid);
    return json(res,200,{ok:true,status:b.status});
  }
  m=p.match(/^\/api\/admin\/products\/(\d+)$/);if(method==='PUT'&&m){const cur=db.prepare('SELECT * FROM products WHERE id=?').get(m[1]);if(!cur)return json(res,404,{error:'Product not found'});const x=payload(await body(req),cur.image);db.prepare('UPDATE products SET slug=@slug,name_en=@name_en,name_bn=@name_bn,category=@category,price=@price,old_price=@old_price,stock=@stock,image=@image,description_en=@description_en,description_bn=@description_bn,benefits_en=@benefits_en,benefits_bn=@benefits_bn,ingredients_en=@ingredients_en,ingredients_bn=@ingredients_bn,warning_en=@warning_en,warning_bn=@warning_bn,active=@active,updated_at=CURRENT_TIMESTAMP WHERE id=@id').run({...x,id:Number(m[1])});return json(res,200,product(db.prepare('SELECT * FROM products WHERE id=?').get(m[1])))}
  if(method==='DELETE'&&m){const cur=db.prepare('SELECT image FROM products WHERE id=?').get(m[1]);if(!cur)return json(res,404,{error:'Product not found'});db.prepare('DELETE FROM products WHERE id=?').run(m[1]);if(cur.image&&cur.image.startsWith('/uploads/'))try{fs.unlinkSync(path.join(__dirname,cur.image))}catch{}return json(res,200,{ok:true})}
  if(method==='POST'&&p==='/api/admin/products'){const x=payload(await body(req));if(!x.name_en||!x.name_bn)return json(res,400,{error:'Product name is required'});const i=db.prepare('INSERT INTO products(slug,name_en,name_bn,category,price,old_price,stock,image,description_en,description_bn,benefits_en,benefits_bn,ingredients_en,ingredients_bn,warning_en,warning_bn,active) VALUES(@slug,@name_en,@name_bn,@category,@price,@old_price,@stock,@image,@description_en,@description_bn,@benefits_en,@benefits_bn,@ingredients_en,@ingredients_bn,@warning_en,@warning_bn,@active)').run(x);return json(res,201,product(db.prepare('SELECT * FROM products WHERE id=?').get(Number(i.lastInsertRowid))))}
  if(method==='POST'&&p==='/api/admin/change-password'){const b=await body(req);if(String(b.next||'').length<10)return json(res,400,{error:'New password must be at least 10 characters'});const ad=db.prepare('SELECT * FROM admins WHERE id=?').get(a.id);if(!verifyPassword(String(b.current||''),ad.password_hash))return json(res,400,{error:'Current password is incorrect'});db.prepare('UPDATE admins SET password_hash=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(hashPassword(String(b.next)),a.id);return json(res,200,{ok:true})}
  if(method==='GET'&&serve(res,p))return;
  if(method==='GET')return serve(res,'/index.html');
  return json(res,404,{error:'Not found'});
 }catch(e){console.error(e);return json(res,e.message.includes('UNIQUE')?400:500,{error:e.message.includes('UNIQUE')?'Slug already exists':e.message||'Server error'})}}
http.createServer(handle).listen(PORT,()=>console.log(`PelicanCarebd: http://localhost:${PORT}`));
