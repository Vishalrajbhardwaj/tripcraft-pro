const TRIP_SCHEMA_INSTRUCTION = `Return ONLY valid JSON (no markdown fences, no commentary) matching this exact structure:
{
  "title": "Short catchy trip title",
  "kicker": "DESTINATION • DATES",
  "route": "Origin → Stop → Destination → Origin",
  "meta": "Travel mode • Travelers • Stay summary",
  "countdownIso": "YYYY-MM-DDTHH:MM",
  "travelers": 4,
  "theme": "theme-aurora",
  "weatherSummary": "Concise weather & clothing advice for those dates",
  "highlights": [
    {"label": "Outbound", "sub": "Date", "main": "Time/Code"},
    {"label": "Arrival", "sub": "Date", "main": "Time/Code"},
    {"label": "Return", "sub": "Date", "main": "Time/Code"},
    {"label": "Home", "sub": "Date", "main": "Time/Code"}
  ],
  "routeStops": [
    {"title": "Stop 1", "sub": "Date/Time", "badge": "Mode", "mapQuery": "Place Name City", "note": "Short detail"},
    {"title": "Stop 2", "sub": "Date/Time", "badge": "Mode", "mapQuery": "Place Name City", "note": "Short detail"},
    {"title": "Stop 3", "sub": "Date/Time", "badge": "Stay", "mapQuery": "Place Name City", "note": "Short detail"},
    {"title": "Stop 4", "sub": "Date/Time", "badge": "Return", "mapQuery": "Place Name City", "note": "Short detail"}
  ],
  "transports": [
    {"tag": "GOING", "name": "Train/Flight name", "from": "Origin", "dep": "Time", "to": "Dest", "arr": "Time", "cls": "Class & Pax"}
  ],
  "days": [
    {"title": "Day 1 – Title", "dateIso": "YYYY-MM-DD", "items": [{"time": "09:00–11:00", "text": "Location & timing detail", "mapQuery": "Exact place name", "done": false}]}
  ],
  "budget": [
    {"label": "Transport", "low": 3000, "high": 4000}
  ],
  "budgetTip": "Practical stay/budget tip",
  "checklist": [{"text": "Actionable checklist item", "done": false}],
  "packingList": [{"id": "pk1", "text": "Packing item", "category": "Clothing", "done": false}],
  "links": [{"label": "IRCTC / Official site", "url": "https://www.irctc.co.in/nget/train-search"}],
  "notes": "Important local timing and verification notes"
}`;

function parseJsonResponse(text) {
  const cleaned = String(text || '').trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();
  return JSON.parse(cleaned);
}

export async function generateTripWithGemini({ apiKey, promptText, pdfBase64 }) {
  if (!apiKey || !apiKey.trim()) {
    throw new Error('Please enter your Gemini API key first.');
  }

  const parts = [];
  if (pdfBase64) {
    parts.push({
      inline_data: {
        mime_type: 'application/pdf',
        data: pdfBase64
      }
    });
    parts.push({
      text: `Extract every single detail from this uploaded trip PDF (trains, timings, day-by-day locations, budget, checklist, packing items, weather summary, links, notes) accurately without inventing fake numbers. ${promptText ? 'Additional instruction: ' + promptText : ''}\n\n${TRIP_SCHEMA_INSTRUCTION}`
    });
  } else {
    parts.push({
      text: `Create a detailed, realistic animated trip itinerary for: ${promptText}. Include accurate location details, realistic timings, transport legs, budget estimate in INR, seasonal weather summary, smart packing list, checklist, and important notes.\n\n${TRIP_SCHEMA_INSTRUCTION}`
    });
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: 'application/json'
      }
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 140)}`);
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('Gemini returned an empty response.');
  return parseJsonResponse(rawText);
}

export async function generatePackingAndWeatherWithGemini({ apiKey, tripTitle, route, kicker }) {
  if (!apiKey || !apiKey.trim()) {
    throw new Error('Please add your Gemini API key in the Gemini AI modal first.');
  }
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
  const prompt = `For a group trip titled "${tripTitle}" (${kicker}, route: ${route}), return ONLY valid JSON:
{
  "weatherSummary": "2-sentence expected weather & clothing tip for these dates and destination",
  "packingList": [
    {"id": "pk1", "text": "Specific essential item", "category": "Clothing|Footwear|Tech|Documents|Essentials", "done": false}
  ]
}
Provide 7 practical packing items.`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.4, responseMimeType: 'application/json' }
    })
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 120)}`);
  }
  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('Empty response from Gemini.');
  return parseJsonResponse(rawText);
}

export async function generateCoverImageWithGemini({ apiKey, destinationPrompt }) {
  if (!apiKey || !apiKey.trim()) {
    throw new Error('Please enter your Gemini API key first.');
  }
  const url = `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(apiKey.trim())}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      instances: [{ prompt: `Vibrant 3D animated movie style travel poster illustration of ${destinationPrompt}, warm golden sunlight, painterly textures, Pixar and Studio Ghibli inspired, no text` }],
      parameters: { sampleCount: 1, aspectRatio: '16:9' }
    })
  });
  if (!res.ok) {
    throw new Error(`Image generation unavailable (${res.status}). You can upload a cover photo manually.`);
  }
  const data = await res.json();
  const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
  if (!b64) throw new Error('No image returned.');
  return `data:image/png;base64,${b64}`;
}
