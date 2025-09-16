import path from "path";
import express from "express";
import fs from "fs";
import { createWindowFromHtml, hydrateDocument } from "../v0/hydrate"
import { hydrateDocument as hydrateDocumentV1 } from "../v1/hydrate";

const app = express();

try {
  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  const PORT = process.env.PORT || 8090;

  app.get("/", async (req, res) => {
    try {
      const win = createWindowFromHtml(html, Math.random().toString(36).substring(7));
      const document = win.document;

      const versionsToHydrate: Array<{ name: string; hydrateFn: Function }> = [];
      if (html.includes('<my-component ')) {
        console.log('Including v0 hydration');
        versionsToHydrate.push({ name: 'v0', hydrateFn: hydrateDocument });
      }
      if (html.includes('<my-component-1-1-1 ')) {
        console.log('Including v1 hydration');
        versionsToHydrate.push({ name: 'v1', hydrateFn: hydrateDocumentV1 });
      }

      let hydrateResult = { html, doc: document };
      for (const version of versionsToHydrate) {
        const result = await version.hydrateFn(hydrateResult.doc, {
          serializeShadowRoot: 'scoped',
        });

        hydrateResult = {
          html: result?.html ?? hydrateResult.html,
          doc: result?.doc ?? hydrateResult.doc,
        };
      }

      res.send(`<!doctype html>${hydrateResult.doc.documentElement.outerHTML}`);
    } catch (err) {
      console.error('Error handling request:', err);
      res.status(500).send('Internal Server Error');
    }
  });

  app.use(express.static(path.join(__dirname, "../v0/dist/")));
  app.use(express.static(path.join(__dirname, "../v1/dist/")));

  app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
    console.log(`Open your browser and visit http://localhost:${PORT}`);
    console.log(`Server started on ${new Date().toLocaleString()}`);
  }).on('error', (err) => {
    console.error('Server error:', err);
  });
} catch (err) {
  console.error('Error starting server:', err);
}


