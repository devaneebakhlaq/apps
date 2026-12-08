require('dotenv').config({ path: __dirname + '\\.env' });
const fs = require('fs');
const path = require('path');

async function findPdf(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = await findPdf(full);
      if (found) return found;
    } else if (entry.name.toLowerCase().endsWith('.pdf')) {
      return full;
    }
  }
  return null;
}

(async () => {
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  console.log('MODEL=' + model);
  console.log('KEY_PRESENT=' + Boolean(key));
  const pdf = await findPdf(path.join(__dirname, 'storage'));
  if (!pdf) { console.log('NO_PDF_FOUND'); return; }
  console.log('PDF=' + path.basename(pdf));
  const { GoogleGenAI } = require('@google/genai');
  const ai = new GoogleGenAI({ apiKey: key });
  const data = fs.readFileSync(pdf).toString('base64');
  try {
    const response = await ai.models.generateContent({
      model,
      contents: [{ role: 'user', parts: [{ inlineData: { mimeType: 'application/pdf', data } }, { text: 'Return only JSON: {"title":string|null}' }] }],
      config: {
        responseMimeType: 'application/json',
        responseJsonSchema: { type: 'object', properties: { title: { type: ['string', 'null'] } }, required: ['title'] },
      },
    });
    console.log('PDF_TEST_OK');
    console.log((response.text || '').slice(0, 300));
  } catch (error) {
    console.log('PDF_TEST_ERROR');
    console.log(String(error?.message || error).slice(0, 500));
    process.exitCode = 1;
  }
})();
