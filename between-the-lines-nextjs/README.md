# Between the Lines for Next.js

These files bring the approved vibrant design into your existing Next.js App Router project. The app includes Books, book and card details, the two-line review reveal, Again / Got it, missed-card review, per-book resume, Scan, Settings, and home-screen installation metadata.

## 1. Install into your project

Open a terminal in the root of your existing between-lines project. Keep the devcontainer and the auth files you already tested. Unzip this package and run:

~~~bash
node /absolute/path/to/between-the-lines-nextjs/install.mjs
npm install google-auth-library @fontsource-variable/literata \
  @fontsource-variable/instrument-sans @fontsource/gowun-batang
npm run dev
~~~

The installer copies the contents of files/ into your project. It backs up existing files it replaces and prints the backup directory. You can also copy the contents of files/ by hand. The package uses the src/ layout and the @/ alias from the earlier setup.

It expects these existing exports:

- src/lib/session.ts exports hasSession.
- src/app/login/actions.ts exports signIn(previousState, formData) and signOut(). The sign-in result has an error string and successful sign-in redirects to /.

Your existing passphrase and APP_ environment variables still work. All three Google variables can be absent while you try the sample books. Open http://localhost:3000, sign in, and choose Review cards.

Before signing in, a direct request to /api/cards must return 401. Review preferences and each unfinished review stay in that browser. The saved review contains card IDs, not card text.

## 2. Connect Google Sheets

1. Enable the Google Sheets API for your Google Cloud project and create a dedicated service account. Share only the spreadsheet it needs with that account as Viewer. Keep General access set to Restricted. [Google service account setup](https://developers.google.com/workspace/guides/create-credentials)
2. Import your existing CSV into a tab named Cards. Keep the header row.
3. Copy the three variable names in google-sheets.env.example into .env.local next to package.json. Use the ID between /d/ and /edit in your Sheet URL, plus the client_email and private_key values from the service account credentials. A private key can be double-quoted with \n for line breaks.
4. Restart Next.js and use Refresh cards. Settings should show Private Google Sheets.

~~~dotenv
GOOGLE_SHEETS_SPREADSHEET_ID=your_spreadsheet_id
GOOGLE_SHEETS_CLIENT_EMAIL=your_service_account_email
GOOGLE_SHEETS_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
~~~

The server reads Cards!A:Z with the read-only scope. Keep credentials in the server environment and out of Git. The browser receives the card fields, never the spreadsheet link or Google credentials.

Your CSV headings already work:

~~~csv
index,sentence,expression,explanation,section,page,book_title,author
~~~

The reader uses [bracketed text] in a sentence as the part to hide. You may also add target_text. A blank target shows the whole sentence. Add an explicit id per card if you want to change the spreadsheet index or section while retaining progress. Add book_id if you want a book’s identity and gradient to survive a rename. Give new books different IDs, and use the same ID on each row for that book.

Scan displays a photo locally and lets you enter the text by hand. It does not perform OCR or upload the photo. Copy for Google Sheets builds a row in the current tab’s column order. Paste it into the first column of a new Cards row, then refresh.

## 3. Build and install on a phone

~~~bash
npx tsc --noEmit
npm run build
npm start
~~~

Serve the production app over HTTPS. Under Settings, choose Install on your phone for the Safari and Chrome instructions. The manifest, icons, and a production service worker are included. The service worker shows an offline message and does not store private cards. Configure sign-in throttling for the existing password action before making a public deployment. [Next.js PWA guide](https://nextjs.org/docs/app/guides/progressive-web-apps)

## Main files

| File | Purpose |
| --- | --- |
| src/app/between-the-lines.tsx | Books, card details, review, Settings, and app navigation |
| src/app/btl-reading.tsx | Bracket masking and the two-line reveal |
| src/app/btl-scan.tsx | Local photo selection, manual entry, and Sheets copy |
| src/app/between-the-lines.css | Approved layout, typography, and colors |
| public/between-the-lines/ | Textured gradient covers, Welcome artwork, and install icons |
| src/app/api/cards/route.ts | Session check plus private no-store response |
| src/lib/btl-library.ts | Server-only Google Sheets connection |
| src/lib/btl-sheet-data.ts | CSV-column support, grouping, and stable card IDs |
