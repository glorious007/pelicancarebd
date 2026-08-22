# PelicanCarebd — Render Test Hosting

## 1. Upload to GitHub
Create a new GitHub repository, then upload ALL files inside this folder to the repository root.
Important: package.json, server.js, db.js, index.html and render.yaml must be at the repository root.

## 2. Deploy on Render
1. Sign in to Render.
2. Choose New > Web Service.
3. Connect the GitHub repository.
4. Runtime: Node
5. Build Command: leave blank
6. Start Command: npm start
7. Instance Type: Free
8. Deploy.

The app reads Render's PORT automatically through server.js.

## Admin login
The Render blueprint can generate ADMIN_PASS automatically. In Render dashboard:
Service > Environment > ADMIN_PASS
Use ADMIN_USER=admin and the generated password.

If you deploy manually instead of using render.yaml, add:
ADMIN_USER=admin
ADMIN_PASS=choose-a-strong-password

## Important test-hosting limitation
This project currently uses SQLite and local image uploads.
On a free/ephemeral host, orders, product edits, and uploaded images can disappear after restart/redeploy.
This package is for TESTING. Before real sales, migrate the database to persistent PostgreSQL and images to persistent object storage.

## Health check
After deployment, open the Render URL. The storefront should load.
Test:
Product > Cart > Checkout > Cash on Delivery > Confirm order > Admin > Orders.
