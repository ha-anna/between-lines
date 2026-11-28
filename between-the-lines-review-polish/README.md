# Between the Lines review polish

This update applies to the existing Between the Lines Next.js package. The review header handles long book titles, the missing-phrase blank sizes itself to the text, and the two lines open close to the sentence. The reader uses lighter Gowun Batang and keeps the soft lilac highlight.

From the root of your existing between-lines project, run:

~~~bash
node /path/to/between-the-lines-review-polish/install.mjs
~~~

The installer patches the review block in src/app/between-the-lines.tsx, the blank in src/app/btl-reading.tsx, and the review styles in src/app/between-the-lines.css. It backs up those three files before writing. All three original blocks are checked before changes are applied. Run npm run dev if the dev server is stopped.
