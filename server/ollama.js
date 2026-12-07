
import { validateLayout } from './layout.js';

const clamp = (n, min, max) =>
  Math.max(min, Math.min(max, n));

export async function recommend(
  { image, budget, style, roomType, aspect: imageAspect },
  products,
  fetcher = fetch
) {
  budget = Number(budget);

  if (!Number.isFinite(budget) || budget < 1000) {
    throw Object.assign(
      Error('Enter a valid furniture budget.'),
      { status: 400 }
    );
  }

  const groups = {
    'Living room': [1, 2, 4, 6, 7, 8, 10, 12, 13, 14, 16],
    'Bedroom': [3, 6, 11, 12, 13, 15],
    'Dining room': [5, 8, 12, 13, 14]
  };

  const catalog = products.filter(
    p => groups[roomType]?.includes(p.id)
      && p.price <= budget
  );

  if (!catalog.length) {
    return {
      items: [],
      total: 0,
      rejected: 0,
      analysis: 'No suitable furniture fits this budget.'
    };
  }

  const prompt = `
You are Baytify's professional interior designer.

Carefully analyze the attached room photograph.

Room type: ${roomType}
Preferred design style: ${style}
Maximum total budget: ${budget} EGP.

Available furniture:
${JSON.stringify(catalog.map(p => ({
  id: p.id,
  name: p.name,
  category: p.category,
  style: p.style,
  color: p.color,
  price: p.price,
  width: p.w,
  depth: p.d
})))}

ROOM ANALYSIS:

Identify the actual wall colors, flooring,
windows, lighting, existing furniture and
available floor space.

Estimate where the back wall meets the floor.
Identify the usable horizontal area of the room.
Determine whether the main window is on the
left, right or center.

Do not invent architectural features.

FURNITURE SELECTION:

Choose up to four complementary products
that suit the actual room and preferred style.

Use only products from the available catalog.
Stay within the total budget.
Use numeric product IDs.

Avoid selecting multiple products from the
same category unless appropriate.

For living rooms, prioritize a sofa, coffee
table, accent chair and floor lamp.

For bedrooms, prioritize a bed, storage
and lighting.

For dining rooms, prioritize a dining table,
seating and lighting.

Adapt your selection to the actual photograph.

DESCRIPTION:

Write a professional, personalized interior
design recommendation of 100 to 150 words.

First, describe the actual room, its colors,
flooring, lighting, windows and atmosphere.

Then explain why you selected each furniture
piece, mentioning its actual product name.

Explain how the furniture complements the
room's color palette and preferred design style.

Describe how the pieces work together to create
a comfortable, balanced and functional space.

Write as a professional interior designer
speaking directly to a customer.

Explain why each selected product suits the room.
Mention actual product names and explain how
their colors, materials and styles complement
the room.

Never mention coordinates, percentages, boundaries,
JSON, floorStart or technical calculations in
the customer-facing description.

Focus on aesthetics, comfort, functionality,
materials, colors and natural lighting.

Return only valid JSON containing:

analysis: detailed room description and design rationale,
aspect: estimated image width divided by height,
floorStart: vertical percentage where the back wall meets the floor,
leftBoundary: left edge of usable floor as percentage,
rightBoundary: right edge of usable floor as percentage,
windowSide: left, right, center or none,
items: array of objects containing numeric product id.

All coordinates must use a scale from 0 to 100.
`;

  let response;
  const gemini = process.env.GEMINI_API_KEY;

  // Free Gemini models are often "high demand" (503) or rate-limited (429): try the next model.
  const models = (process.env.GEMINI_MODEL || 'gemini-flash-latest,gemini-flash-lite-latest').split(',');
  const busy = s => s === 429 || s === 503;

  try {
    // Hosted: free Gemini API. Local without a key: Ollama on this Mac.
    if (gemini) {
      const signal = AbortSignal.timeout(50000); // one budget for all attempts, under the 60 s function limit
      // Two rounds through the models, pausing before the second: busy spikes usually last seconds.
      for (const [i, model] of [...models, ...models].entries()) {
        if (i === models.length) await new Promise(r => setTimeout(r, 1500));
        response = await fetcher(
          `https://generativelanguage.googleapis.com/v1beta/models/${model.trim()}:generateContent`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': gemini
            },
            body: JSON.stringify({
              contents: [{
                parts: [
                  { text: prompt },
                  { inline_data: { mime_type: 'image/jpeg', data: image.split(',')[1] } }
                ]
              }],
              generationConfig: {
                temperature: 0,
                responseMimeType: 'application/json'
              }
            }),
            signal
          }
        );
        if (!busy(response.status)) break;
        console.error('AI model busy, trying next', model, response.status);
      }
    } else response = await fetcher(
      'http://127.0.0.1:11434/api/generate',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'qwen2.5vl:3b',
          prompt,
          images: [image.split(',')[1]],
          stream: false,
          format: 'json',
          options: {
            temperature: 0,
            seed: 42,
            num_ctx: 4096,
            num_predict: 1000
          }
        }),
        signal: AbortSignal.timeout(300000)
      }
    );
  } catch {
    throw Object.assign(
      Error('AI unavailable or request timed out.'),
      { status: 503 }
    );
  }

  if (!response.ok) {
    // Log the provider's reason (never the key) so failures can be diagnosed in host logs.
    console.error('AI provider error', response.status, (await response.text?.().catch(() => ''))?.slice(0, 500));
    throw busy(response.status)
      ? Object.assign(Error('The AI is busy right now. Please try again in a minute, or use the quick suggestion.'), { status: 503 })
      : Object.assign(Error('The AI could not process this photo. Try again, or use the quick suggestion.'), { status: 502 });
  }

  let result;

  try {
    const body = await response.json();
    result = JSON.parse(
      gemini ? body.candidates[0].content.parts[0].text : body.response
    );
  } catch {
    throw Object.assign(
      Error('AI returned an invalid response. Please try again.'),
      { status: 502 }
    );
  }


  const aspect = clamp(
    Number(imageAspect) || 1.5, 0.5, 3
  );

  const floor = clamp(
    Number(result.floorStart) || 55, 42, 70
  );

  const windowLeft = result.windowSide === 'left';
  const center = windowLeft ? 56 : 46;

  const selected = [];
  let remaining = budget;

  for (const item of Array.isArray(result.items)
    ? result.items : []) {
    const p = catalog.find(
      p => p.id === Number(item?.id ?? item)
    );

    if (!p || p.price > remaining) continue;
    if (selected.some(s => s.id === p.id)) continue;
    if (selected.length >= 4) break;

    selected.push(p);
    remaining -= p.price;
  }

  const priority = {
    Sofas: 0,
    Beds: 0,
    Tables: 1,
    Chairs: 2,
    Lighting: 3,
    Storage: 4
  };

  selected.sort((a, b) =>
    (priority[a.category] ?? 5) -
    (priority[b.category] ?? 5)
  );

  const main = selected.find(p =>
    ['Sofas', 'Beds', 'Tables'].includes(p.category)
  );

  const mainWidth = Number(main?.w) || 210;
  const mainSize = roomType === 'Bedroom' ? 40 : 42;

  const layout = selected.map(p => {
    const ratio = (Number(p.w) || 80) / mainWidth;

    let w = mainSize * ratio;
    let cx = center;
    let ground = floor + 20;
    let rot = 0;

    switch (p.category) {
      case 'Sofas':
      case 'Beds':
        w = mainSize;
        ground = floor + 28;
        break;

      case 'Tables':
        w = clamp(w * 1.2, 20, 36);
        ground = floor + 43;
        break;

      case 'Chairs':
        w = clamp(w * 1.2, 17, 25);
        cx = center + (windowLeft ? -29 : 29);
        ground = floor + 28;
        rot = windowLeft ? 30 : 330;
        break;

      case 'Lighting':
        w = 20;
        cx = center + (windowLeft ? 28 : -28);
        ground = floor + 19;
        break;

      case 'Storage':
        w = clamp(w, 20, 30);
        cx = center + (windowLeft ? 30 : -30);
        ground = floor + 15;
        break;
    }

    if (roomType === 'Dining room' &&
        p.category === 'Tables') {
      w = 40;
      ground = floor + 25;
    }

    w = Math.min(w, 85 / aspect);

    return {
      id: p.id,
      x: cx - w / 2,
      y: Math.min(ground, 96) - w * aspect * 0.8,
      w,
      rot
    };
  });

  const validated = validateLayout(
    layout,
    catalog,
    budget,
    aspect
  );


  const placed = validated.items.map(i =>
    catalog.find(p => p.id === i.id)
  ).filter(Boolean);

  const reasons = {
    Sofas: 'creates a comfortable focal point for the seating area',
    Chairs: 'adds flexible seating and balances the arrangement',
    Tables: 'provides a practical surface and connects the furniture arrangement',
    Lighting: 'adds a softer layer of lighting and a welcoming atmosphere',
    Beds: 'establishes a comfortable and restful focal point',
    Storage: 'provides practical organization while complementing the layout'
  };

  const description = String(
    result.analysis || 'Room analyzed.'
  ).split(/(?<=[.!?])\s+/)
    .filter(s => !/percentage|coordinate|boundary|floorStart|JSON/i.test(s))
    .join(' ');

  const explanation = placed.map(p =>
    'The ' + p.name + ' ' +
    (reasons[p.category] || 'complements the room') +
    '.'
  ).join(' ');

  return {
    ...validated,
    analysis:
      description + ' ' +
      explanation +
      ' The selected furniture stays within your budget of EGP ' +
      budget.toLocaleString('en-US') + '.' +
      ' ' + validated.items.length +
      ' products placed successfully.' +
      ' Furniture positions are approximate and editable.'
  };
}
