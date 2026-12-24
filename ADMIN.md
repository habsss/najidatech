# Local inventory

Use Node.js 22.13 or newer with built-in SQLite enabled. Start the preview with `npm run dev`. Open [Inventory](http://localhost:3000/admin) on the same computer. Keep the development server on loopback and avoid exposing it through a proxy or public tunnel.

## Create the administrator account

1. Open `.local/create-admin.html` in your browser on this computer. Select **Create admin account**.
2. Choose a username and a password of 15–128 characters. Confirm the password and select **Create account**.
3. Sign in at [Inventory](http://localhost:3000/admin) with those credentials. Keep your password in your password manager.

The private setup file grants permission to create the first account. Don't share it. Once the account exists, the link is invalid. The old admin key has no login or recovery function.

On a fresh checkout, first visit `/admin` to initialize the database. From a second terminal in the project folder run `npm run admin:setup` to generate the setup file. If using a different port, set the PORT environment variable to match the server. Running this command again before account creation replaces the previous link. It cannot overwrite an existing account.

## Change your password

Open **Change password** above the inventory counts. Enter the current password, then enter the new one twice. **Save new password** signs out every session. Sign back in with the new password.

Usernames ignore case. Passwords preserve case and spaces. The database stores a random salt and a scrypt hash. Sessions expire after eight hours. The dashboard limits unsuccessful attempts to five per minute. There is no email recovery or default password.

## Inventory

The first visit creates `.local/inventory.sqlite` from the original catalogue. Subsequent edits persist across server restarts. The database contains uploaded images. Original images remain under `public/products`.

- A blank stock count accepts enquiries without tracking a quantity. Zero disables ordering. Update quantities manually after confirming a WhatsApp sale.
- Hide keeps a product for later. Delete permanently removes the database record and any uploaded image. Hiding a listing does not retract copies of previously public photos.
- Rename a category to update its products. Move all products, including hidden items, before deleting a category.
- Refresh an already open storefront tab to see changes.

## Backup and restore

Stop the local server before copying the database. Save a dated copy of `.local/inventory.sqlite` and the original `public/products` photos in private storage outside the project. The database includes the admin account and session records. Git excludes the entire `.local` folder, so a Git commit does not back up inventory.

To restore, stop the server, retain a separate copy of the current database, put the saved database back at the same path, restore the original photos and restart. Sign in with the credentials from the backup and change the password to revoke restored sessions. For backups that predate password login, complete initial setup. This setup targets one local computer.

## Prepare a storefront for Netlify Free

Run `npm run build:public` on the computer with the inventory. The command reads the current database in read-only mode and builds a separate, dated folder inside `out`. It does not upload anything. Only the four storefront pages, their assets, visible products and their photos go into the static site. Customers can see when a product is out of stock. Exact quantities and admin details stay local.

Open the generated folder and check that it contains `index.html`. If you later choose to publish, use only that dated folder for a [manual Netlify deploy](https://www.netlify.com/knowledge-base/how-to-deploy-a-site-to-netlify/). Keep the project folder, the build workspace and the database private. Use a Free team with no paid add-ons. [Netlify Free](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/credit-based-pricing-plans/) has a monthly hard cap. The site can pause if the team runs out of credits.

Each public copy is a snapshot. After a local product change, build a new copy and upload it to the same site when ready. The local dashboard never publishes changes by itself. Git pushes to `development` are configured to skip automatic Vercel deployments.

## Local verification

Run `npm run build` followed by `node scripts/test-admin.mjs`. The test starts a temporary loopback server using a separate database under `.next`. It checks one-time setup, failed attempts, password changes and session revocation.
