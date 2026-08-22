# PelicanCarebd — Database + Admin Panel Edition

এটি আগের PelicanCarebd storefront-এর database-backed version। Products, stock এবং orders এখন browser localStorage নয়—SQLite database-এ save হয়।

## যা যোগ হয়েছে
- Real SQLite database (`data/greencare.db`)
- Secure Admin Login
- Product Add / Edit / Hide / Delete
- Product image upload (PNG/JPG/WebP, max 5MB) অথবা Image URL
- Bangla + English product name, description, benefits, ingredients, warning edit
- Price, old price, category, stock edit
- Customer order database
- Order ID + phone দিয়ে tracking
- Admin থেকে order status change
- Delivered order revenue stats
- CSV order export
- COD order হলে server-side price/stock verification
- Order successful হলে stock database থেকে automatically কমে

## চালানোর নিয়ম
1. Node.js 22.5 বা নতুন version install করুন।
2. ZIP extract করুন।
3. folder-এর ভিতরে Command Prompt/Terminal খুলুন।
4. `npm start` লিখুন। কোনো `npm install` দরকার নেই।
5. Browser-এ `http://localhost:3000` খুলুন।

## Admin Login
Initial admin username/password `.env` file-এর ভিতরে আছে। Website publish করার আগে password ও JWT secret পরিবর্তন করুন।

Admin Panel খুলতে website-এর নিচের ⚙ button ব্যবহার করুন।

## Database backup
শুধু `data/greencare.db` file backup নিলেই products, orders ও admin database backup থাকবে। Server বন্ধ করে backup নেওয়া সবচেয়ে নিরাপদ।

## Hosting
এই SQLite edition persistent disk-সহ Node.js hosting/VPS/cPanel Node app-এ সবচেয়ে সহজে চলবে। Vercel serverless-এ production ব্যবহারের জন্য PostgreSQL/Neon এবং cloud image storage ব্যবহার করা উচিত, কারণ serverless local disk persistent নয়।

## Production-এর আগে
- `.env` password/secret change করুন
- HTTPS/domain configure করুন
- Business phone/email/address update করুন
- Delivery charge প্রয়োজনমতো update করুন
- Real online payment gateway merchant credentials যুক্ত করুন


## Order confirmation troubleshooting
- Do not open index.html directly. Start the Node server first.
- Windows: double-click start-windows.bat, then open http://localhost:3000
- Use Node.js 22.5 or newer.
- Customer mobile may be typed as 017..., +88017..., 88017..., or with Bangla digits; the storefront normalizes it to 11 digits.
- Online payment is intentionally disabled until merchant credentials are configured; choose Cash on Delivery.
