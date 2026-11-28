# Between the Lines

Between the Lines is a reading companion for Korean learners. Review unfamiliar expressions in the sentences where you found them, organize cards by book, and load your own collection from Google Sheets.

## Run locally

1. Install Node.js 24 or open the repository in its dev container.
2. Install dependencies and create your local environment file.

   ```sh
   npm ci
   cp .env.example .env.local
   ```

3. Generate a session secret and paste it into `.env.local` as `APP_SESSION_SECRET`.

   ```sh
   openssl rand -hex 32
   ```

4. Generate a password hash. Enter a local app password when prompted and paste the resulting hash into `.env.local` as `APP_PASSWORD_HASH_B64`.

   ```sh
   node -e 'const rl = require("node:readline").createInterface({ input: process.stdin, output: process.stdout }); rl.question("Local app password (visible as you type): ", (password) => { rl.close(); if (!password || Buffer.byteLength(password) > 72) { console.error("Use a password between 1 and 72 bytes."); process.exitCode = 1; return; } console.log(Buffer.from(require("bcryptjs").hashSync(password, 12)).toString("base64")); });'
   ```

5. Run `npm run dev`, open [localhost:3000](http://localhost:3000), and sign in with your local password. Leave the three Google Sheets variables empty to use the built-in sample cards.

## Connect a Google Sheet

Create a tab named `Cards` with `sentence`, `expression`, `explanation`, and `book_title` in the header row. You can also use `book` in place of `book_title`. Put square brackets around the expression as it appears in the sentence to highlight it during review.

Enable the Google Sheets API in your service account's project, share the spreadsheet with the service account as a Viewer, and set these values in `.env.local`.

| Variable | Value |
| --- | --- |
| `GOOGLE_SHEETS_SPREADSHEET_ID` | ID from the spreadsheet URL |
| `GOOGLE_SHEETS_CLIENT_EMAIL` | Service account email |
| `GOOGLE_SHEETS_PRIVATE_KEY` | Service account private key, quoted with line breaks written as `\n` |

## Checks

Run `npm run lint` and `npm run build` before opening a pull request. GitHub Actions runs both without Google Sheets credentials.
