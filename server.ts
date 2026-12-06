import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json());

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableGeminiError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED')
  );
}

function formatGeminiErrorMessage(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  if (msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID') || msg.includes('403')) {
    return 'تعذر التحقق من مفتاح Gemini API في إعدادات البيئة.';
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return 'تم الوصول للحد المؤقت لطلبات التوليد الذكي. حاول بعد دقيقة.';
  }
  if (msg.includes('503') || msg.includes('UNAVAILABLE')) {
    return 'خدمة التوليد الذكي مزدحمة مؤقتاً الآن. يمكنك المحاولة مجدداً بعد لحظات أو المتابعة بالأمثلة والتمارين المدمجة.';
  }
  return 'تعذر الاتصال بخدمة التوليد الذكي حالياً، حاول مرة أخرى بعد قليل.';
}

async function generateWithRetry(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0]
) {
  let lastError: unknown;
  const delays = [600, 1200];
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      return await ai.models.generateContent(params);
    } catch (err) {
      lastError = err;
      if (attempt < delays.length && isRetryableGeminiError(err)) {
        await sleep(delays[attempt]);
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

app.post('/api/generate', async (req, res) => {
  const { mode, lessonTitle, major, notation } = req.body ?? {};
  if (!mode || !lessonTitle) {
    res.status(400).json({ error: 'البيانات المطلوبة غير مكتملة.' });
    return;
  }

  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: 'مفتاح Gemini API غير مُعدّ بعد في إعدادات البيئة لتوليد أمثلة إضافية.',
    });
    return;
  }

  const notationHint =
    notation === 'AR'
      ? 'استخدم الرموز والأرقام العربية في المعادلات مثل (س، ص، لو، جا، جتا، ١، ٢، ٣).'
      : 'استخدم الرموز والأرقام الإنجليزية في المعادلات مثل (x, y, log, sin, cos, 1, 2, 3) مع بقاء الشرح باللغة العربية.';

  const selfContainedRule =
    'التزم بقاعدة الاكتفاء الذاتي داخل الدرس: لا تذكر أي مصطلح أو رمز أو طريقة كاسم مجرد، واشرحه فوراً بمثال رقمي أو بصري ملموس ومقارنة موجزة "قبل وبعد" عند الحاجة مع دقة علمية وتاريخية تامة.';

  try {
    if (mode === 'major-examples') {
      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: `أنت معلم رياضيات بأسلوب كتاب The Joy of X لطلاب السنة الأولى الجامعية.
الموضوع: "${lessonTitle}"
تخصص الطالب: "${major || 'الهندسة والتقنية'}"
${notationHint}
${selfContainedRule}
قدّم 3 أمثلة تطبيقية ملموسة ومبهرة توضح كيف يعيش هذا القانون داخل تخصص "${major || 'الهندسة والتقنية'}" وفي الحياة اليومية، بلغة عربية سلسة وواضحة.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: 'عنوان قصير وجذاب للتطبيق' },
                context: { type: Type.STRING, description: 'المجال أو المادة الجامعية' },
                explanation: { type: Type.STRING, description: 'شرح واضح ومباشر في سطرين أو ثلاثة' },
              },
              required: ['title', 'context', 'explanation'],
            },
          },
        },
      });
      const items = JSON.parse((response.text ?? '[]').trim());
      res.json({ items });
      return;
    }

    if (mode === 'more-experiments') {
      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: `أنت مصمم تجارب ذهنية وعملية قصيرة بأسلوب The Joy of X.
الموضوع: "${lessonTitle}"
${notationHint}
${selfContainedRule}
اقترح تجربتين قصيرتين بعنوان "جربها بنفسك" يستطيع الطالب تطبيقهما في 30 ثانية بالورقة والقلم أو بيده ليرى بنفسه أن الفكرة صحيحة.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: 'عنوان التجربة' },
                instruction: { type: Type.STRING, description: 'خطوات التجربة التي يفعلها الطالب' },
                observation: { type: Type.STRING, description: 'النتيجة المدهشة التي سيلاحظها الطالب' },
              },
              required: ['title', 'instruction', 'observation'],
            },
          },
        },
      });
      const items = JSON.parse((response.text ?? '[]').trim());
      res.json({ items });
      return;
    }

    if (mode === 'more-exercises') {
      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: `أنت مصمم تمارين رياضيات بنظرية التباين (Variation Theory) لطلاب الهندسة والتقنية.
الموضوع: "${lessonTitle}"
${notationHint}
${selfContainedRule}
أنشئ 3 تمارين متدرجة بحيث يتغير تفصيل واحد دقيق بين كل تمرين والذي يليه ليلتقط الطالب الفرق.
يجب أن تكون الإجابة النهائية قصيرة وواضحة (رقم أو تعبير بسيط) مع خطوات الحل.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                prompt: { type: Type.STRING, description: 'نص التمرين الرياضي' },
                differenceNote: { type: Type.STRING, description: 'ملاحظة: ما الذي تغير في هذا التمرين؟' },
                answer: { type: Type.STRING, description: 'الإجابة النهائية المختصرة' },
                steps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'خطوات الحل خطوة بخطوة',
                },
              },
              required: ['prompt', 'differenceNote', 'answer', 'steps'],
            },
          },
        },
      });
      const items = JSON.parse((response.text ?? '[]').trim());
      res.json({ items });
      return;
    }

    res.status(400).json({ error: 'نوع التوليد غير معروف.' });
  } catch (err) {
    console.error('Gemini generation error:', err);
    res.status(503).json({ error: formatGeminiErrorMessage(err) });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Math Bridge server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
