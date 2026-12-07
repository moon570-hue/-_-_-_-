import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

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
  const {
    mode,
    lessonId,
    lessonTitle,
    major,
    preferredCategory,
    notation,
    topicTitle,
    blockTitle,
    blockContent,
    syllabusScope,
    previousLessonsSummary,
    category,
    difficulty,
    coreIdea,
    previousExplanations,
    attemptNumber,
    existingTitles,
    existingScenarios,
    existingNumbers,
    existingPrompts,
    sourcePrompt,
    requestedCount,
    exampleTitle,
    exampleScenario,
    numericalCue,
    attemptOutcome,
    studentAnswer,
    correctAnswer,
    inferredErrorCause,
    batchCount,
    forbiddenAnswer,
    isSimilarVariant,
    adaptiveNote,
  } = req.body ?? {};
  if (!mode || !lessonTitle) {
    res.status(400).json({ error: 'البيانات المطلوبة غير مكتملة.' });
    return;
  }

  const ai = getAiClient();
  if (!ai) {
    if (
      mode === 'clarify-concept' ||
      mode === 'major-examples' ||
      mode === 'life-business-tech-examples' ||
      mode === 'example-image' ||
      mode === 'graduated-category-exercise' ||
      mode === 'similar-exercise' ||
      mode === 'graduated-exercise-batch' ||
      mode === 'exercise-concept-example'
    ) {
      res.json({ fallback: true, fallbackReason: 'no-api-key' });
      return;
    }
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

  const visualSchema = {
    type: Type.OBJECT,
    properties: {
      kind: {
        type: Type.STRING,
        description:
          'أحد الأنواع التالية فقط: compare-bars أو place-value-slots أو rounding-line أو reading-groups أو quantity-bundle',
      },
      leftLabel: { type: Type.STRING, description: 'تسمية أو قيمة يسارية مختصرة للرسم' },
      rightLabel: { type: Type.STRING, description: 'تسمية أو قيمة يمينية مختصرة للرسم' },
      centerSymbol: { type: Type.STRING, description: 'رمز المقارنة أو التقريب مثل > أو < أو ≈ أو 0' },
      summary: { type: Type.STRING, description: 'سطر توضيحي قصير يربط الرسم بالمثال' },
    },
    required: ['kind', 'leftLabel', 'rightLabel', 'centerSymbol', 'summary'],
  };

  const toWesternDigits = (input: string) =>
    input
      .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));

  const normalizeTitleKey = (input: string) =>
    toWesternDigits(input)
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();

  const extractSigNums = (input: string) => {
    const western = toWesternDigits(input).replace(/(\d)[,،](?=\d{3}\b)/g, '$1');
    const matches = western.match(/\d+/g) ?? [];
    return Array.from(new Set(matches.filter((n) => n !== '0' && n !== '1' && n !== '10'))).sort();
  };

  const hasDuplicateTitleOrNumbers = (
    items: unknown[],
    bannedTitleKeys: Set<string>,
    bannedNumberSet: Set<string>
  ) => {
    for (const raw of items) {
      if (!raw || typeof raw !== 'object') return true;
      const obj = raw as Record<string, unknown>;
      const title = typeof obj.title === 'string' ? obj.title : '';
      const scenario = typeof obj.scenario === 'string' ? obj.scenario : '';
      const cue = typeof obj.numericalCue === 'string' ? obj.numericalCue : '';
      if (!title.trim() || !scenario.trim() || !cue.trim()) return true;
      if (bannedTitleKeys.has(normalizeTitleKey(title))) return true;
      const itemNums = extractSigNums(`${title} ${cue} ${scenario}`);
      if (itemNums.length > 0 && itemNums.every((n) => bannedNumberSet.has(n))) {
        return true;
      }
    }
    return false;
  };

  try {
    if (mode === 'clarify-concept') {
      const priorList = Array.isArray(previousExplanations)
        ? previousExplanations
            .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
            .slice(-10)
        : [];
      const targetContent = blockContent || coreIdea || '';
      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: `أنت معلم رياضيات تشرح لطالب لم يفهم فقرة محددة. المطلوب إعادة صياغة وشرح هذه الفقرة بالكامل من البداية إلى النهاية بأسلوب أبسط وأوضح يناسب المبتدئين.
الدرس: "${lessonTitle}"
الموضوع الفرعي: "${topicTitle || lessonTitle}"
الفقرة المطلوب إعادة شرحها بالكامل: "${blockTitle || 'افهم الفكرة'}"
نص الفقرة الأصلي: "${targetContent}"
التوصيف المسموح فقط: "${syllabusScope || ''}"
رقم المحاولة الحالية: ${Number(attemptNumber) || 1} من 10.
${notationHint}

قواعد صارمة لا يجوز مخالفتها أبداً:
1. التزم حرفياً بالتوصيف المذكور أعلاه فقط — لا تذكر أي عمليات حسابية مستقبلية لم تُدرّس بعد (مثل الضرب أو القسمة أو الكسور أو الأسس إن لم تكن في التوصيف)، ولا تخترع أي قواعد أو حقائق غير علمية.
2. أعد صياغة وشرح كامل مضمون الفقرة الأصلية من البداية إلى النهاية بأسلوب أبسط وأوضح للمبتدئين، مع تضمين مثال قصير واضح إذا ساعد ذلك، ولا تكتفِ بملاحظة جانبية قصيرة أو جملة مبتورة.
3. لا تكرر القصة التاريخية أو أصل المشكلة من مرحلة الفهم، ولا تكتب أسئلة اختبار أو تمارين للحل.
4. قدّم هذه الصياغة الكاملة بأسلوب جديد ومختلف تماماً عن الصياغات السابقة التالية:
${priorList.length > 0 ? priorList.map((t, i) => `${i + 1}. ${t}`).join('\n') : 'لا توجد صياغات سابقة بعد.'}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              angle: { type: Type.STRING, description: 'عنوان قصير لأسلوب الصياغة الأبسط ينتهي بنقطتين' },
              explanation: {
                type: Type.STRING,
                description: 'إعادة شرح متكاملة وبسيطة لكامل الفقرة من البداية إلى النهاية في 2 إلى 4 جمل واضحة',
              },
            },
            required: ['angle', 'explanation'],
          },
        },
      });
      const item = JSON.parse((response.text ?? '{}').trim());
      res.json({ item });
      return;
    }

    if (mode === 'major-examples') {
      const numericLessonId = Number(lessonId) || 1;
      const count = Math.max(1, Math.min(3, Number(requestedCount) || 3));
      const usedTitles = Array.isArray(existingTitles)
        ? existingTitles.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).slice(-40)
        : [];
      const usedScenarios = Array.isArray(existingScenarios)
        ? existingScenarios.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(-30)
        : [];
      const usedNumbers = Array.isArray(existingNumbers)
        ? existingNumbers.filter((n): n is string => typeof n === 'string' && n.trim().length > 0).slice(-50)
        : [];

      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: `أنت معلم رياضيات جامعي تصمم أمثلة تطبيقية واقعية ودقيقة لطلاب السنة الأولى.
الدرس: "${lessonTitle}"
التوصيف المسموح فقط: "${syllabusScope || 'معنى العدد والكمية، العد والمقارنة والترتيب، القيمة المكانية، قراءة الأعداد وكتابتها، التقريب'}"
تخصص الطالب: "${major || 'الهندسة والتقنية'}"
المطلوب: توليد ${count} أمثلة جديدة ومختلفة تماماً داخل تخصص "${major || 'الهندسة والتقنية'}".
${notationHint}

قواعد صارمة:
1. التزم حرفياً بتوصيف الدرس المذكور فقط: أعداد صحيحة موجبة وصفر، كمية وحزم عشرات، مقارنة (>, <, =)، قيمة مكانية، قراءة وكتابة، وتقريب (≈). يُمنع تماماً ذكر الضرب أو القسمة أو الجمع أو الطرح أو الكسور أو الفواصل العشرية أو المعادلات الجبرية.
2. لا تكرر القصص التاريخية ولا تخترع أرقاماً أو حقائق غير واقعية في التخصص.
3. قاعدة عدم التكرار الصارمة (ممنوع التكرار أو إعادة الصياغة):
   - يُمنع تكرار أو إعادة صياغة أي عنوان من العناوين السابقة:
${usedTitles.length > 0 ? usedTitles.map((t, i) => `     ${i + 1}. ${t}`).join('\n') : '     لا يوجد.'}
   - يُمنع تكرار أو إعادة صياغة أي سيناريو أو موقف من المواقف السابقة (ابتكر سياقاً وأدوات مختلفة تماماً):
${usedScenarios.length > 0 ? usedScenarios.map((s, i) => `     ${i + 1}. ${s}`).join('\n') : '     لا يوجد.'}
   - يُمنع إعادة استخدام أي من الأرقام التالية — استخدم أرقاماً جديدة ومختلفة كلياً:
     ${usedNumbers.length > 0 ? usedNumbers.join('، ') : 'لا يوجد.'}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                topicBadge: {
                  type: Type.STRING,
                  description: 'أحد موضوعات الدرس فقط: معنى العدد والكمية / المقارنة والترتيب / القيمة المكانية / قراءة الأعداد وكتابتها / التقريب',
                },
                title: { type: Type.STRING, description: 'عنوان واضح وجديد كلياً للمثال في التخصص' },
                scenario: { type: Type.STRING, description: 'الموقف الواقعي الجديد مع أرقام جديدة بوضوح' },
                situationText: { type: Type.STRING, description: 'الموقف: وصف واضح للسيناريو والأرقام المحددة' },
                howApplied: { type: Type.STRING, description: 'كيف نستخدم المفهوم: شرح تطبيق مفهوم الدرس في هذا الموقف' },
                whyNeeded: { type: Type.STRING, description: 'لماذا نحتاجه: الفائدة العملية الدقيقة في الواقع' },
                numericalCue: { type: Type.STRING, description: 'خلاصة رقمية واضحة بأرقام جديدة مثل 4,509 > 4,095 أو 2,480 ≈ 2,500' },
                visual: visualSchema,
              },
              required: ['topicBadge', 'title', 'scenario', 'situationText', 'howApplied', 'whyNeeded', 'numericalCue', 'visual'],
            },
          },
        },
      });
      const items = JSON.parse((response.text ?? '[]').trim());
      if (!Array.isArray(items) || items.length === 0) {
        res.json({ fallback: true });
        return;
      }
      if (numericLessonId === 1) {
        const joined = JSON.stringify(items);
        if (/[+×÷*/%^−]/.test(joined) || /(?:\d\s*-\s*\d)/.test(joined)) {
          res.json({ fallback: true });
          return;
        }
      }
      const bannedTitles = new Set(usedTitles.map(normalizeTitleKey));
      const bannedNums = new Set(usedNumbers.flatMap(extractSigNums));
      if (hasDuplicateTitleOrNumbers(items, bannedTitles, bannedNums)) {
        res.json({ fallback: true });
        return;
      }
      res.json({ items });
      return;
    }

    if (mode === 'life-business-tech-examples') {
      const numericLessonId = Number(lessonId) || 1;
      const count = Math.max(1, Math.min(5, Number(requestedCount) || 5));
      const usedTitles = Array.isArray(existingTitles)
        ? existingTitles.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).slice(-40)
        : [];
      const usedScenarios = Array.isArray(existingScenarios)
        ? existingScenarios.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(-30)
        : [];
      const usedNumbers = Array.isArray(existingNumbers)
        ? existingNumbers.filter((n): n is string => typeof n === 'string' && n.trim().length > 0).slice(-50)
        : [];
      const allowedPreferred =
        preferredCategory === 'الحياة اليومية' ||
        preferredCategory === 'الأعمال والتجارة' ||
        preferredCategory === 'التكنولوجيا'
          ? preferredCategory
          : null;
      const categoryPromptLine = allowedPreferred
        ? `المجال المطلوب حصراً: "${allowedPreferred}". يجب أن يكون المثال داخل مجال "${allowedPreferred}" فقط دون غيره.`
        : `المطلوب: توليد ${count} أمثلة جديدة متنوعة موزعة بين المجالات الثلاثة (الحياة اليومية، الأعمال والتجارة، التكنولوجيا).`;

      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: `أنت مصمم أمثلة تعليمية واقعية تربط الرياضيات الأساسية بالحياة اليومية والأعمال والتكنولوجيا.
الدرس: "${lessonTitle}"
التوصيف المسموح فقط: "${syllabusScope || 'معنى العدد والكمية، العد والمقارنة والترتيب، القيمة المكانية، قراءة الأعداد وكتابتها، التقريب'}"
${categoryPromptLine}
المطلوب: توليد ${count} مثالاً جديداً ومختلفاً كلياً.
${notationHint}

قواعد صارمة:
1. التزم حرفياً بتوصيف الدرس المذكور فقط (أعداد صحيحة وصفر، مقارنة وترتيب، قيمة مكانية، قراءة وكتابة، تقريب). ممنوع تماماً الجمع أو الطرح أو الضرب أو القسمة أو الكسور أو الفواصل العشرية أو الجبر.
2. اجعل الأمثلة واقعية تماماً وملموسة ومتوافقة 100% مع المجال المطلوب.
3. قاعدة عدم التكرار الصارمة (ممنوع التكرار أو إعادة الصياغة):
   - يُمنع تكرار أو إعادة صياغة أي عنوان من العناوين السابقة:
${usedTitles.length > 0 ? usedTitles.map((t, i) => `     ${i + 1}. ${t}`).join('\n') : '     لا يوجد.'}
   - يُمنع تكرار أو إعادة صياغة أي سيناريو أو موقف من المواقف السابقة (ابتكر سياقاً وموضوعاً جديداً تماماً):
${usedScenarios.length > 0 ? usedScenarios.map((s, i) => `     ${i + 1}. ${s}`).join('\n') : '     لا يوجد.'}
   - يُمنع إعادة استخدام أي من الأرقام التالية — استخدم أرقاماً جديدة ومختلفة كلياً:
     ${usedNumbers.length > 0 ? usedNumbers.join('، ') : 'لا يوجد.'}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                category: {
                  type: Type.STRING,
                  description: allowedPreferred || 'الحياة اليومية أو الأعمال والتجارة أو التكنولوجيا',
                },
                topicBadge: {
                  type: Type.STRING,
                  description: 'موضوع الدرس المرتبط: معنى العدد والكمية / المقارنة والترتيب / القيمة المكانية / قراءة الأعداد وكتابتها / التقريب',
                },
                title: { type: Type.STRING, description: 'عنوان واضح وجديد كلياً للمثال' },
                scenario: { type: Type.STRING, description: 'الموقف الواقعي الجديد مع أرقام جديدة بوضوح' },
                situationText: { type: Type.STRING, description: 'الموقف: وصف واضح للسيناريو والأرقام المحددة' },
                howApplied: { type: Type.STRING, description: 'كيف نستخدم المفهوم: شرح تطبيق مفهوم الدرس في هذا الموقف' },
                whyNeeded: { type: Type.STRING, description: 'لماذا نحتاجه: الفائدة العملية الدقيقة في الواقع' },
                numericalCue: { type: Type.STRING, description: 'خلاصة رقمية واضحة بأرقام جديدة بدون عمليات غير مدروسة' },
                visual: visualSchema,
              },
              required: ['category', 'topicBadge', 'title', 'scenario', 'situationText', 'howApplied', 'whyNeeded', 'numericalCue', 'visual'],
            },
          },
        },
      });
      const items = JSON.parse((response.text ?? '[]').trim());
      if (!Array.isArray(items) || items.length === 0) {
        res.json({ fallback: true });
        return;
      }
      if (numericLessonId === 1) {
        const joined = JSON.stringify(items);
        if (/[+×÷*/%^−]/.test(joined) || /(?:\d\s*-\s*\d)/.test(joined)) {
          res.json({ fallback: true });
          return;
        }
      }
      const bannedTitles = new Set(usedTitles.map(normalizeTitleKey));
      const bannedNums = new Set(usedNumbers.flatMap(extractSigNums));
      if (hasDuplicateTitleOrNumbers(items, bannedTitles, bannedNums)) {
        res.json({ fallback: true });
        return;
      }
      res.json({ items });
      return;
    }

    if (mode === 'example-image') {
      const domainLabel = major || 'الحياة اليومية والأعمال';
      let literalScenePrompt = `Candid, natural, photorealistic documentary photograph (16:9) depicting ONLY the exact physical setting and objects described here: Title: "${exampleTitle || lessonTitle}". Scenario: "${exampleScenario || syllabusScope || ''}". Domain: ${domainLabel}.`;
      try {
        const sceneTranslation = await generateWithRetry(ai, {
          model: 'gemini-4-hydrogen',
          contents: `Convert this Arabic educational example into a literal, concrete 2-sentence English visual photograph description for an image generator.
Domain: ${domainLabel}
Title: ${exampleTitle || lessonTitle}
Scenario: ${exampleScenario || syllabusScope || ''}

Rules:
- Describe ONLY the exact physical objects, location, and natural human action explicitly implied by the Title and Scenario (for example, if it mentions eggs or cartons in a kitchen, describe open egg cartons and eggs on a wooden home kitchen counter—never invent unrelated outdoor paths, offices, or laboratories).
- Specify bright natural documentary lighting and realistic textures.
- Explicitly forbid floating text, numbers, UI overlays, charts, or watermarks.
- Output ONLY the 2-sentence English visual description.`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });
        const translated = (sceneTranslation.text ?? '').trim();
        if (translated.length > 20) {
          literalScenePrompt = `${translated} Realistic documentary photography, natural lighting, no text overlays, no watermarks, no UI graphics.`;
        }
      } catch {
        // Proceed with the direct scene prompt
      }

      try {
        const imgResponse = await generateWithRetry(ai, {
          model: 'gemini-3.1-flash-lite-image',
          contents: {
            parts: [{ text: literalScenePrompt }],
          },
          config: {
            imageConfig: {
              aspectRatio: '16:9',
            },
          },
        });
        for (const part of imgResponse.candidates?.[0]?.content?.parts ?? []) {
          if (part.inlineData?.data) {
            const mime = part.inlineData.mimeType ?? 'image/png';
            res.json({ imageUrl: `data:${mime};base64,${part.inlineData.data}` });
            return;
          }
        }
        res.json({ fallback: true });
      } catch (imgErr) {
        console.warn('Example image generation fallback:', imgErr);
        res.json({ fallback: true });
      }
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

    if (mode === 'graduated-category-exercise' || mode === 'similar-exercise') {
      const numericLessonId = Number(lessonId) || 1;
      const targetCategory =
        category === 'cumulative' || category === 'integrative' ? category : 'graduated';
      const targetDifficulty = difficulty === 'medium' ? 'medium' : 'easy';
      const usedPromptsList = Array.isArray(existingPrompts)
        ? existingPrompts
            .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
            .slice(-15)
        : [];

      const lesson1StrictRule =
        numericLessonId === 1
          ? `قاعدة حاسمة للدرس الأول: يُمنع تماماً وبشكل مطلق استخدام أي عملية حسابية (لا جمع + ولا طرح - ولا ضرب × ولا قسمة ÷ ولا كسور ولا أعداد عشرية ولا أعداد سالبة ولا جبر ولا نسب مئوية).
المسموح فقط: معنى العدد والكمية (الأرقام 0-9، الصفر للخانة الخالية، حزم العشرات)، العد والمقارنة والترتيب، القيمة المكانية، قراءة الأعداد وكتابتها، والتقريب (لأقرب عشرة أو مئة أو ألف).
احرص على أن تكون الإجابة عدداً صحيحاً موجباً أو 0 (بدون رموز < أو > في الإجابة لتجنب لبس اتجاه RTL).`
          : `التزم حرفياً بتوصيف الدرس الحالي والدروس السابقة فقط: "${previousLessonsSummary || 'لا توجد دروس سابقة.'}". يُمنع تماماً إدخال أي عملية أو مفهوم من دروس مستقبلية لم تُدرس بعد.`;

      const categoryInstruction =
        targetCategory === 'graduated'
          ? `الفئة: "١. التمارين المتدرجة" — تمرين بدرجة صعوبة "${targetDifficulty === 'easy' ? 'سهل' : 'متوسط'}" يركز حصراً على مهارة واحدة من توصيف الدرس الحالي فقط.`
          : targetCategory === 'cumulative'
            ? numericLessonId === 1
              ? `الفئة: "٢. التمارين التراكمية" — بما أن هذا هو الدرس الأول، اجمع بين مهارتين أو أكثر من داخل توصيف الدرس الأول نفسه (مثل قراءة/تكوين عدد مع تقريبه أو مقارنته).`
              : `الفئة: "٢. التمارين التراكمية" — اربط مهارة الدرس الحالي بمهارة من الدروس السابقة فقط: "${previousLessonsSummary}".`
            : `الفئة: "٣. التمارين التكاملية" — مسألة حياتية أو هندسية واقعية متعددة الأفكار داخل حدود توصيف الدرس الحالي فقط.`;

      const safeOutcome =
        attemptOutcome === 'wrong' || attemptOutcome === 'correct' ? attemptOutcome : 'idle';
      const adaptiveSimilarGuidance =
        safeOutcome === 'wrong'
          ? `حالة الطالب: أخطأ الطالب في التمرين السابق (كتب: "${studentAnswer || 'غير محدد'}" بينما الإجابة الصحيحة هي "${correctAnswer || ''}").
السبب المرجّح للخطأ: "${inferredErrorCause || 'خلط في تطبيق المهارة الأساسية'}".
المطلوب بدقة:
- حلّل سبب هذا الخطأ وأنشئ سؤالاً جديداً يختبر نفس المهارة والمفهوم ("${topicTitle || lessonTitle}") ويعالج هذا الخطأ تحديداً لتصحيحه.
- غيّر الصياغة والسياق وطريقة العرض/التمثيل بالكامل (لا تكتفِ بنسخ نفس القالب مع تبديل الأرقام).
- ضع في "adaptiveNote" عبارة مختصرة لا تكشف الجواب مثل: "موجّه لمعالجة: ...".`
          : safeOutcome === 'correct'
            ? `حالة الطالب: أجاب الطالب إجابة صحيحة عن التمرين السابق.
المطلوب بدقة:
- أنشئ سؤالاً مشابهاً يختبر نفس المهارة والمفهوم ("${topicTitle || lessonTitle}") مع رفع مستوى التحدي تدريجياً (مثلاً خانة إضافية أو حفظ خانات بالصفر أو حالة حدّية) دون الخروج عن توصيف الدرس.
- غيّر الصياغة والسياق وطريقة العرض/التمثيل بالكامل (لا تكتفِ بنسخ نفس القالب مع تبديل الأرقام).
- ضع في "adaptiveNote" عبارة مختصرة مثل: "تحدٍّ أعلى في المهارة نفسها".`
            : `حالة الطالب: لم يجرب الحل بعد أو يطلب سؤالاً مشابهاً إضافياً.
المطلوب بدقة:
- أنشئ سؤالاً مشابهاً يختبر نفس المهارة والمفهوم ("${topicTitle || lessonTitle}") بصياغة وسياق وطريقة تمثيل مختلفة تماماً عن السؤال السابق (لا تنسخ نفس القالب مع تبديل الأرقام).
- ضع في "adaptiveNote" عبارة مختصرة مثل: "سؤال مشابه بصياغة وسياق مختلفين".`;

      const similarInstruction =
        mode === 'similar-exercise'
          ? `${adaptiveSimilarGuidance}
السؤال المرجعي الذي يجب ألا تتشابه صياغته أو قالبه أو أرقامه مع السؤال الجديد: "${sourcePrompt || ''}".
تجنّب أيضاً تكرار أي من الأسئلة التالية:\n${usedPromptsList.length > 0 ? usedPromptsList.map((p, i) => `${i + 1}. ${p}`).join('\n') : 'لا يوجد.'}`
          : `المطلوب توليد تمرين جديد ومختلف تماماً عن التمارين السابقة التالية:\n${usedPromptsList.length > 0 ? usedPromptsList.map((p, i) => `${i + 1}. ${p}`).join('\n') : 'لا يوجد.'}`;

      try {
        const aiPromise = ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `أنت معلم رياضيات جامعي تصمم تمريناً واحداً دقيقاً باللغة العربية الفصحى المبسطة.
الدرس (${numericLessonId}): "${lessonTitle}"
التوصيف المسموح فقط: "${syllabusScope || ''}"
${categoryInstruction}
${similarInstruction}
${lesson1StrictRule}
${notationHint}

قواعد صارمة للصياغة والدقة:
1. لا تخترع أي قاعدة غير علمية، وتأكد من صحة الناتج الرياضي 100%.
2. يُمنع تماماً كشف الإجابة النهائية أو ذكرها في "prompt" أو "adaptiveNote" أو "initialHint" أو "firstStepHint".
3. "options": مصفوفة من 4 خيارات واضحة ومختلفة تماماً تتضمن "displayAnswer" بالضبط مع 3 مشتتات منطقية تعكس الأخطاء الشائعة في الدرس فقط.
4. "initialHint" (تلميح أولي): إشارة لطيفة لبداية التفكير دون كشف الحل أو الرقم النهائي.
5. "firstStepHint" (خطوة مساعدة): أول خطوة فعلية في الحل دون إعطاء الناتج النهائي.
6. "ruleUsed" و "howApplied" (كيف نستخدم المفهوم): شرح واضح ومختصر لتطبيق القاعدة في هذا التمرين.
7. "steps": خطوات الحل الكاملة والمرتبة.
8. "whyCorrect" و "whyNeeded" (لماذا نحتاجه): تفسير موجز لماذا النتيجة صحيحة وفائدتها العملية في الواقع.
9. "mistakeClue": تنبيه واضح ولطيف للخطأ الشائع الذي قد يقع فيه الطالب أو سبب خطأ الطالب الحالي.`,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                topicTitle: { type: Type.STRING, description: 'اسم المهارة أو الموضوع داخل الدرس' },
                adaptiveNote: { type: Type.STRING, description: 'وسم قصير يصف التوجّه التعليمي للسؤال دون كشف الإجابة' },
                prompt: { type: Type.STRING, description: 'نص المسألة بوضوح (مثل: أوجد... / قرّب... / اكتب...)' },
                displayAnswer: { type: Type.STRING, description: 'الإجابة النهائية الدقيقة والمختصرة' },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '4 خيارات مختلفة تماماً تتضمن الإجابة الصحيحة و3 خيارات خطأ منطقية',
                },
                acceptableAnswers: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'صيغ مقبولة للإجابة مثل ["4509", "4,509"]',
                },
                initialHint: { type: Type.STRING, description: 'تلميح أولي لطيف بدون كشف الجواب' },
                firstStepHint: { type: Type.STRING, description: 'الخطوة الأولى في الحل بدون كشف الناتج النهائي' },
                ruleUsed: { type: Type.STRING, description: 'القاعدة العلمية المستخدمة' },
                howApplied: { type: Type.STRING, description: 'كيف نستخدم المفهوم في هذا التمرين؟' },
                steps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'خطوات الحل الكاملة خطوة بخطوة',
                },
                whyCorrect: { type: Type.STRING, description: 'لماذا هذه الإجابة صحيحة؟' },
                whyNeeded: { type: Type.STRING, description: 'لماذا نحتاجه في الواقع؟' },
                mistakeClue: { type: Type.STRING, description: 'تلميح عن الخطأ الشائع عند الإجابة الخاطئة' },
              },
              required: [
                'topicTitle',
                'prompt',
                'displayAnswer',
                'options',
                'acceptableAnswers',
                'initialHint',
                'firstStepHint',
                'ruleUsed',
                'howApplied',
                'steps',
                'whyCorrect',
                'whyNeeded',
                'mistakeClue',
              ],
            },
          },
        });

        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('EXERCISE_AI_TIMEOUT')), 4500)
        );
        const response = await Promise.race([aiPromise, timeoutPromise]);

        const rawText = (response.text ?? '{}')
          .trim()
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/```\s*$/i, '')
          .trim();
        const parsed = JSON.parse(rawText) as Record<string, unknown>;
        if (numericLessonId === 1) {
          const joined = JSON.stringify(parsed);
          if (
            /[+×÷*/%^−]/.test(joined) ||
            /(?:\d\s*-\s*\d|"\s*-\s*\d)/.test(joined) ||
            /(اجمع|اطرح|اضرب|اقسم|ناتج الجمع|ناتج الطرح|ناتج الضرب|القسمة|كسر عشري|فواصل عشري|معادلة جبرية|جذر تربيعي|الأسس|نسبة مئوية|عدد سالب)/.test(joined)
          ) {
            res.json({ fallback: true });
            return;
          }
        }
        res.json({ item: parsed });
      } catch (exerciseAiErr) {
        console.warn('Exercise generation fallback:', exerciseAiErr);
        res.json({ fallback: true });
      }
      return;
    }

    if (mode === 'graduated-exercise-batch') {
      const numericLessonId = Number(lessonId) || 1;
      const targetBatchCount = Math.min(4, Math.max(2, Number(batchCount) || 3));
      const usedPromptsList = Array.isArray(existingPrompts)
        ? existingPrompts
            .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
            .slice(-20)
        : [];

      const lesson1StrictRule =
        numericLessonId === 1
          ? `قاعدة حاسمة للدرس الأول: يُمنع تماماً وبشكل مطلق استخدام أي عملية حسابية (لا جمع + ولا طرح - ولا ضرب × ولا قسمة ÷ ولا كسور ولا أعداد عشرية ولا أعداد سالبة ولا جبر ولا نسب مئوية).
المسموح فقط: معنى العدد والكمية (الأرقام 0-9، الصفر للخانة الخالية، حزم العشرات)، العد والمقارنة والترتيب، القيمة المكانية، قراءة الأعداد وكتابتها، والتقريب (لأقرب عشرة أو مئة أو ألف).
احرص على أن تكون كل إجابة عدداً صحيحاً موجباً أو 0 (بدون رموز < أو > في الإجابة).`
          : `التزم حرفياً بتوصيف الدرس الحالي والدروس السابقة فقط: "${previousLessonsSummary || 'لا توجد دروس سابقة.'}". يُمنع تماماً إدخال أي عملية أو مفهوم من دروس مستقبلية لم تُدرس بعد.`;

      try {
        const aiPromise = ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `أنت معلم رياضيات جامعي تصمم حزمة من ${targetBatchCount} تمارين متدرجة ومتنوعة باللغة العربية الفصحى المبسطة.
الدرس (${numericLessonId}): "${lessonTitle}"
التوصيف المسموح فقط: "${syllabusScope || ''}"
${lesson1StrictRule}
${notationHint}

وزّع الحزمة بحيث يغطي التمرين الأول التطبيق المباشر (graduated)، والثاني الربط التراكمي (cumulative)، والثالث مسألة تطبيقية تكاملية من الواقع (integrative).
لا تكرر أياً من الأسئلة التالية ولا تصغ نفس قوالبها:
${usedPromptsList.length > 0 ? usedPromptsList.map((p, i) => `${i + 1}. ${p}`).join('\n') : 'لا يوجد.'}

قواعد صارمة:
- يُمنع كشف الإجابة النهائية في "prompt" أو "initialHint" أو "firstStepHint".
- تأكد من صحة الحل الرياضي 100% وتقديم "steps" و"howApplied" و"whyNeeded" و"mistakeClue".`,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING, description: 'graduated أو cumulative أو integrative' },
                  difficulty: { type: Type.STRING, description: 'easy أو medium' },
                  topicTitle: { type: Type.STRING },
                  prompt: { type: Type.STRING },
                  displayAnswer: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  acceptableAnswers: { type: Type.ARRAY, items: { type: Type.STRING } },
                  initialHint: { type: Type.STRING },
                  firstStepHint: { type: Type.STRING },
                  ruleUsed: { type: Type.STRING },
                  howApplied: { type: Type.STRING },
                  steps: { type: Type.ARRAY, items: { type: Type.STRING } },
                  whyCorrect: { type: Type.STRING },
                  whyNeeded: { type: Type.STRING },
                  mistakeClue: { type: Type.STRING },
                },
                required: [
                  'category',
                  'difficulty',
                  'topicTitle',
                  'prompt',
                  'displayAnswer',
                  'options',
                  'acceptableAnswers',
                  'initialHint',
                  'firstStepHint',
                  'ruleUsed',
                  'howApplied',
                  'steps',
                  'whyCorrect',
                  'whyNeeded',
                  'mistakeClue',
                ],
              },
            },
          },
        });

        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('BATCH_AI_TIMEOUT')), 5500)
        );
        const response = await Promise.race([aiPromise, timeoutPromise]);

        const rawText = (response.text ?? '[]')
          .trim()
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/```\s*$/i, '')
          .trim();
        const parsed = JSON.parse(rawText);
        if (!Array.isArray(parsed)) {
          res.json({ fallback: true });
          return;
        }
        const safeItems = parsed.filter((item) => {
          if (numericLessonId !== 1) return true;
          const joined = JSON.stringify(item);
          return !(
            /[+×÷*/%^−]/.test(joined) ||
            /(?:\d\s*-\s*\d|"\s*-\s*\d)/.test(joined) ||
            /(اجمع|اطرح|اضرب|اقسم|ناتج الجمع|ناتج الطرح|ناتج الضرب|القسمة|كسر عشري|فواصل عشري|معادلة جبرية|جذر تربيعي|الأسس|نسبة مئوية|عدد سالب)/.test(joined)
          );
        });
        if (safeItems.length === 0) {
          res.json({ fallback: true });
          return;
        }
        res.json({ items: safeItems });
      } catch (batchErr) {
        console.warn('Batch exercise generation fallback:', batchErr);
        res.json({ fallback: true });
      }
      return;
    }

    if (mode === 'exercise-concept-example') {
      const numericLessonId = Number(lessonId) || 1;
      const lesson1StrictRule =
        numericLessonId === 1
          ? `قاعدة حاسمة للدرس الأول: يُمنع تماماً وبشكل مطلق استخدام أي عملية حسابية (لا جمع + ولا طرح - ولا ضرب × ولا قسمة ÷ ولا كسور ولا أعداد عشرية ولا أعداد سالبة ولا جبر ولا نسب مئوية).
المسموح فقط: معنى العدد والكمية (الأرقام 0-9، الصفر للخانة الخالية، حزم العشرات)، العد والمقارنة والترتيب، القيمة المكانية، قراءة الأعداد وكتابتها، والتقريب (لأقرب عشرة أو مئة أو ألف).`
          : `التزم حرفياً بتوصيف الدرس الحالي والدروس السابقة فقط: "${previousLessonsSummary || 'لا توجد دروس سابقة.'}". يُمنع تماماً إدخال أي عملية أو مفهوم من دروس مستقبلية لم تُدرس بعد.`;

      const similarSimplificationRule = isSimilarVariant
        ? `ملاحظة مهمة: الطالب يتصفّح الآن «سؤالاً مشابهاً» (${adaptiveNote || 'بصياغة وسياق جديدين'}). اجعل المثال التوضيحي أبسط وأصغر أرقاماً وأقرب للحياة اليومية من السؤال المشابه نفسه، واشرح ببساطة لماذا تنجح هذه الفكرة قبل أن يعود الطالب لحل سؤاله المشابه.`
        : '';

      try {
        const aiPromise = ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `أنت معلم رياضيات جامعي تشرح للطالب فكرة التمرين ومهارته عبر مثال توضيحي مختلف تماماً دون حل تمرين الطالب.
الدرس (${numericLessonId}): "${lessonTitle}"
التوصيف المسموح فقط: "${syllabusScope || ''}"
المهارة المطلوب توضيحها: "${topicTitle || lessonTitle}"
${similarSimplificationRule}
${lesson1StrictRule}
${notationHint}

قواعد صارمة لا يجوز مخالفتها:
1. ابتكر مثالاً توضيحياً قصيراً وبسيطاً بأرقام وسيناريو مختلفين تماماً عن تمرين الطالب الحالي ("${sourcePrompt || ''}").
2. يُمنع تماماً ذكر تمرين الطالب أو حله أو الإشارة إلى إجابته ("${forbiddenAnswer || ''}") بأي شكل.
3. التزم بالحقائق الرياضية الدقيقة وتوصيف الدرس فقط دون أي تخمين أو معلومات خارج المنهج.`,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: 'عنوان قصير للمثال التوضيحي' },
                exampleSituation: {
                  type: Type.STRING,
                  description: 'مثال مختلف تماماً بأرقام جديدة يوضح المفهوم نفسه',
                },
                conceptExplanation: {
                  type: Type.STRING,
                  description: 'شرح القاعدة أو الفكرة الكامنة خلف هذا التمرين',
                },
                stepByStep: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'خطوات تطبيق الفكرة على المثال التوضيحي الجديد (2 إلى 3 خطوات)',
                },
                takeaway: {
                  type: Type.STRING,
                  description: 'خلاصة قصيرة تساعد الطالب على حل تمرينه بنفسه دون كشف جوابه',
                },
              },
              required: ['title', 'exampleSituation', 'conceptExplanation', 'stepByStep', 'takeaway'],
            },
          },
        });

        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('EXAMPLE_AI_TIMEOUT')), 4500)
        );
        const response = await Promise.race([aiPromise, timeoutPromise]);

        const rawText = (response.text ?? '{}')
          .trim()
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/```\s*$/i, '')
          .trim();
        const parsed = JSON.parse(rawText) as Record<string, unknown>;
        const joined = JSON.stringify(parsed);

        if (numericLessonId === 1) {
          if (
            /[+×÷*/%^−]/.test(joined) ||
            /(?:\d\s*-\s*\d|"\s*-\s*\d)/.test(joined) ||
            /(اجمع|اطرح|اضرب|اقسم|ناتج الجمع|ناتج الطرح|ناتج الضرب|القسمة|كسر عشري|فواصل عشري|معادلة جبرية|جذر تربيعي|الأسس|نسبة مئوية|عدد سالب)/.test(
              joined
            )
          ) {
            res.json({ fallback: true });
            return;
          }
        }

        const cleanForbidden = toWesternDigits(String(forbiddenAnswer || '')).replace(/[,،\s]+/g, '');
        if (cleanForbidden.length >= 2 && cleanForbidden !== '10') {
          const normJoined = toWesternDigits(joined).replace(/[,،]+/g, '');
          const escaped = cleanForbidden.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          if (new RegExp(`(^|\\D)${escaped}(\\D|$)`).test(normJoined)) {
            res.json({ fallback: true });
            return;
          }
        }

        res.json({ item: parsed });
      } catch (exampleErr) {
        console.warn('Exercise concept example fallback:', exampleErr);
        res.json({ fallback: true });
      }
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
