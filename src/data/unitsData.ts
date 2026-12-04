import { LESSONS_PART_1 } from './lessonsPart1';
import { LESSONS_PART_2 } from './lessonsPart2';
import type { LessonData, QuizQuestion, UnitData } from '../types';

export const ALL_LESSONS: LessonData[] = [...LESSONS_PART_1, ...LESSONS_PART_2];

export const ALL_UNITS: UnitData[] = [
  {
    id: 1,
    title: 'الوحدة 1: قصة الأعداد والحساب المرن',
    subtitle: 'من عدّ الأغنام والسالب إلى الكسور والأسس الكسرية',
    lessonIds: [1, 2, 3],
    retestQuestions: [
      {
        id: 'u1-r1',
        unitId: 1,
        lessonId: 1,
        prompt: 'ما ناتج (-2)^3 - (-2^2)؟',
        options: ['-12', '-4', '0'],
        correctIndex: 1,
        explanation: '(-2)^3 = -8 و -(-2^2) = -(-4) = +4، إذن -8 + 4 = -4.',
      },
      {
        id: 'u1-r2',
        unitId: 1,
        lessonId: 2,
        prompt: 'ما ناتج (2/5) ÷ (4/15)؟',
        options: ['8/75', '3/2', '2/3'],
        correctIndex: 1,
        explanation: '(2/5) × (15/4) = 30/20 = 3/2.',
      },
      {
        id: 'u1-r3',
        unitId: 1,
        lessonId: 3,
        prompt: 'كيف نكتب 1 / ³√({x}^2) كقوة واحدة لـ {x}؟',
        options: ['{x}^(-3/2)', '{x}^(-2/3)', '{x}^(2/3)'],
        correctIndex: 1,
        explanation: 'الداخل 2 والخارج 3 في المقام يعطي {x}^(-2/3).',
      },
    ],
    workshop: {
      title: 'الورشة الكبرى 1: كيف تعمل أدوات الحساب المرن معاً؟',
      storyIntro:
        'في الأسبوع الأول من التفاضل 1، لا يأتيك السالب لوحده أو الجذر لوحده؛ بل يدمجها الدكتور في كسر واحد لتختبر هل أدواتك مترابطة!',
      combinedProblem: '{f}({x}) = 1 / ³√({x}^2)',
      combinedResult: '{x}^(-2/3)',
      colorSteps: [
        {
          lessonId: 3,
          toolName: 'أداة الجذر (الدرس 3)',
          colorClass: 'border-blue-200 bg-blue-50/70 text-blue-900',
          stepText: 'نطبق قاعدة "الداخل على الخارج": ³√({x}^2) تتحول فوراً إلى {x}^(2/3).',
        },
        {
          lessonId: 2,
          toolName: 'أداة الكسر والمقام (الدرس 2)',
          colorClass: 'border-emerald-200 bg-emerald-50/70 text-emerald-900',
          stepText: 'الناتج موجود في المقام: 1 / {x}^(2/3). نحتاج رفعه للبسط ليصبح جاهزاً للعمليات.',
        },
        {
          lessonId: 1,
          toolName: 'أداة الإشارة السالبة (الدرس 1)',
          colorClass: 'border-amber-200 bg-amber-50/70 text-amber-900',
          stepText: 'السالب هنا يمثل "عكس الاتجاه الضربي"؛ برفع الكسر للبسط تنعكس إشارة الأُس ليصبح {x}^(-2/3).',
        },
      ],
      realWorldAssemblyTitle: 'معادلات الإشارة والطاقة في الفيزياء والدوائر',
      realWorldAssemblyDesc:
        'تحويل الجذور والكسور والإشارات إلى صيغة {x}^(-2/3) هو المفتاح الذي يجعل الحاسوب ومعادلات الهندسة تحسب التغير في خطوة واحدة.',
    },
    comboQuestions: [
      {
        id: 'u1-c1',
        prompt: 'حوّل التعبير 1 / √({x}^3) إلى صيغة قوة واحدة لـ {x}:',
        options: ['{x}^(3/2)', '{x}^(-3/2)', '{x}^(-2/3)'],
        correctIndex: 1,
        involvedLessons: [
          { lessonId: 3, role: 'تحويل الجذر التربيعي' },
          { lessonId: 2, role: 'التعامل مع المقام' },
        ],
        weakLessonIdOnFail: 3,
        explanation: '√({x}^3) = {x}^(3/2)، وبما أنها في المقام تصبح {x}^(-3/2).',
      },
      {
        id: 'u1-c2',
        prompt: 'احسب ناتج: (-1/2) ÷ (-1/8) + √(9 + 16)',
        options: ['9', '11', '1'],
        correctIndex: 0,
        involvedLessons: [
          { lessonId: 1, role: 'سالب ÷ سالب' },
          { lessonId: 2, role: 'قسمة الكسور' },
          { lessonId: 3, role: 'الجذر والجمع' },
        ],
        weakLessonIdOnFail: 2,
        explanation: '(-1/2) × (-8/1) = +4، و √25 = 5، إذن 4 + 5 = 9.',
      },
      {
        id: 'u1-c3',
        prompt: 'ما قيمة (-8)^(2/3)؟',
        options: ['-4', '4', '-16'],
        correctIndex: 1,
        involvedLessons: [
          { lessonId: 1, role: 'التربيع على السالب' },
          { lessonId: 3, role: 'الأس الكسري' },
        ],
        weakLessonIdOnFail: 1,
        explanation: 'الجذر التكعيبي لـ (-8) هو -2، وبتربيع (-2)^2 يكون الناتج +4.',
      },
    ],
  },

  {
    id: 2,
    title: 'الوحدة 2: الجبر.. فن كشف المجهول',
    subtitle: 'المعادلات كميزان، فك الأقواس، ونطاقات الأمان',
    lessonIds: [4, 5, 6],
    retestQuestions: [
      {
        id: 'u2-r1',
        unitId: 2,
        lessonId: 4,
        prompt: 'ما قيمة {x} التي تجعل الكسر ({x}+2)/({x}-7) غير معرّف؟',
        options: ['-2', '7', '0'],
        correctIndex: 1,
        explanation: 'المقام يصبح صفراً عندما {x} = 7.',
      },
      {
        id: 'u2-r2',
        unitId: 2,
        lessonId: 5,
        prompt: 'عند تبسيط ({x}^2 - 49)/({x} + 7) حيث {x} ≠ -7، ما الناتج؟',
        options: ['{x} + 7', '{x} - 7', '{x} - 49'],
        correctIndex: 1,
        explanation: '({x}-7)({x}+7)/({x}+7) = {x} - 7.',
      },
      {
        id: 'u2-r3',
        unitId: 2,
        lessonId: 6,
        prompt: 'أي فترة تمثل حل المتباينة |{x} - 6| ≤ 2؟',
        options: ['4 ≤ {x} ≤ 8', '-2 ≤ {x} ≤ 2', '6 ≤ {x} ≤ 8'],
        correctIndex: 0,
        explanation: 'من المركز 6 نتحرك 2 يميناً ويساراً: من 4 إلى 8.',
      },
    ],
    workshop: {
      title: 'الورشة الكبرى 2: أدوات الجبر كفريق واحد',
      storyIntro:
        'في مسائل الهندسة، قد تعطيك الدائرة أو المعادلة نطاقاً جبرياً يحتاج تحليلاً وميزاناً وفحص نقاط الخطر معاً!',
      combinedProblem: 'حل المتباينة الكسرية بعد التبسيط: |({x}^2 - 9)/({x} - 3) - 5| < 2  ({x} ≠ 3)',
      combinedResult: '0 < {x} < 4  (مع استثناء {x} = 3)',
      colorSteps: [
        {
          lessonId: 4,
          toolName: 'أداة نقطة الخطر (الدرس 4)',
          colorClass: 'border-blue-200 bg-blue-50/70 text-blue-900',
          stepText: 'نضع حارس الأمان أولاً: المقام ({x} - 3) ممنوع أن يساوي صفراً، إذن {x} ≠ 3.',
        },
        {
          lessonId: 5,
          toolName: 'أداة التحليل (الدرس 5)',
          colorClass: 'border-emerald-200 bg-emerald-50/70 text-emerald-900',
          stepText: 'نحلل البسط ({x}-3)({x}+3) ونختصر ({x}-3) فيبقى داخل المسطرة |({x} + 3) - 5| = |{x} - 2| < 2.',
        },
        {
          lessonId: 6,
          toolName: 'أداة مسطرة المسافة (الدرس 6)',
          colorClass: 'border-amber-200 bg-amber-50/70 text-amber-900',
          stepText: 'من المركز 2 نبتعد خطوتين يميناً ويساراً: بين 0 و 4 (باستثناء الثقب عند 3).',
        },
      ],
      realWorldAssemblyTitle: 'تحليل أنظمة التحكم وحدود الأمان البرمجية',
      realWorldAssemblyDesc:
        'دمج التحليل الجبري مع استثناء أصفار المقام وتحديد نطاق السماح هو لبّ تصميم أنظمة التحكم الآلي.',
    },
    comboQuestions: [
      {
        id: 'u2-c1',
        prompt: 'بعد تبسيط الكسر ({x}^2 - 16)/({x} - 4)، ما نطاق {x} في |({x} + 4) - 6| ≤ 1 (تذكر ثقب المقام!)؟',
        options: ['1 ≤ {x} ≤ 3', '1 ≤ {x} ≤ 3 مع استثناء 4 (لا تقع في الفترة أصلاً)', '-1 ≤ {x} ≤ 5'],
        correctIndex: 1,
        involvedLessons: [
          { lessonId: 5, role: 'الفرق بين مربعين' },
          { lessonId: 6, role: 'مسطرة المسافة' },
        ],
        weakLessonIdOnFail: 6,
        explanation: '|{x} - 2| ≤ 1 تعني من 1 إلى 3 (والنقطة المحظورة 4 خارج الفترة).',
      },
      {
        id: 'u2-c2',
        prompt: 'إذا كان -2({x} + 3) > -10، فما هي المتباينة الصحيحة لـ {x}؟',
        options: ['{x} > 2', '{x} < 2', '{x} < -8'],
        correctIndex: 1,
        involvedLessons: [
          { lessonId: 4, role: 'عزل المجهول' },
          { lessonId: 6, role: 'انقلاب علامة المتباينة بالسالب' },
        ],
        weakLessonIdOnFail: 6,
        explanation: 'القسمة على -2 تقلب العلامة: {x} + 3 < 5، ثم نطرح 3: {x} < 2.',
      },
      {
        id: 'u2-c3',
        prompt: 'ما مفكوك ({x} - 3)^2 ثم حله عندما يساوي صفراً؟',
        options: ['{x}^2 - 9 والحل ±3', '{x}^2 - 6{x} + 9 والحل {x} = 3 فقط', '{x}^2 + 6{x} + 9 والحل -3'],
        correctIndex: 1,
        involvedLessons: [
          { lessonId: 5, role: 'المستطيلان 2{a}{b}' },
          { lessonId: 4, role: 'حل المعادلة' },
        ],
        weakLessonIdOnFail: 5,
        explanation: '({x}-3)^2 = {x}^2 - 6{x} + 9، ويكون صفراً عند {x}=3 فقط.',
      },
    ],
  },

  {
    id: 3,
    title: 'الوحدة 3: الدوال والرسوم البيانية',
    subtitle: 'آلة المصنع، بوابات المجال، والميل الهندسي',
    lessonIds: [7, 8],
    retestQuestions: [
      {
        id: 'u3-r1',
        unitId: 3,
        lessonId: 7,
        prompt: 'ما مجال الدالة {f}({x}) = 1 / √({x} - 1)؟',
        options: ['{x} ≥ 1', '{x} > 1', '{x} ≠ 1'],
        correctIndex: 1,
        explanation: 'لا نريد سالباً ولا صفراً في المقام، إذن {x} > 1.',
      },
      {
        id: 'u3-r2',
        unitId: 3,
        lessonId: 8,
        prompt: 'خط مستقيم يمر بـ (0, 2) و (2, 10). ما معادلته؟',
        options: ['{y} = 4{x} + 2', '{y} = 2{x} + 4', '{y} = 5{x} + 2'],
        correctIndex: 0,
        explanation: 'الميل = (10-2)/(2-0) = 4، ونقطة البداية 2.',
      },
    ],
    workshop: {
      title: 'الورشة الكبرى 3: تحويل علاقة المصنع إلى رسم ناطق',
      storyIntro:
        'عندما تجتمع الدالة (المدخل والمخرج) مع الميل (اتجاه الصعود والهبوط)، تصبح قادراً على رسم سلوك أي تجربة أو معادلة في رأسك فوراً!',
      combinedProblem: 'دالة خطية {f}({x}) = 3{x} - 6 داخل جذر: {g}({x}) = √(3{x} - 6)',
      combinedResult: 'تبدأ من {x} = 2 وتصعد لليمين بمجال {x} ≥ 2',
      colorSteps: [
        {
          lessonId: 8,
          toolName: 'أداة الميل والخط (الدرس 8)',
          colorClass: 'border-blue-200 bg-blue-50/70 text-blue-900',
          stepText: 'الخط 3{x} - 6 ميله +3 (يصعد لليمين) ويقطع الصفر عند {x} = 2 (تحت 2 يكون سالباً).',
        },
        {
          lessonId: 7,
          toolName: 'أداة بوابة المجال (الدرس 7)',
          colorClass: 'border-emerald-200 bg-emerald-50/70 text-emerald-900',
          stepText: 'لأن الآلة فيها جذر تربيعي، تمنع الجزء السالب من الخط (قبل 2) وتبدأ التشغيل من {x} ≥ 2.',
        },
      ],
      realWorldAssemblyTitle: 'محاكاة مستشعرات الحرارة والروبوتات',
      realWorldAssemblyDesc:
        'رسم المنحنى وتحديد مجال التشغيل الفعلي يمنع البرمجيات من قراءة قيم غير فيزيائية خارج نطاق الحساس.',
    },
    comboQuestions: [
      {
        id: 'u3-c1',
        prompt: 'الخط {y} = 2{x} - 8 يقطع المحور الأفقي عندما {y}=0. أين يبدأ مجال √(2{x} - 8)؟',
        options: ['{x} ≥ 4', '{x} ≥ 8', '{x} ≤ 4'],
        correctIndex: 0,
        involvedLessons: [
          { lessonId: 8, role: 'تقاطع الخط' },
          { lessonId: 7, role: 'مجال الجذر' },
        ],
        weakLessonIdOnFail: 7,
        explanation: '2{x} - 8 ≥ 0 ⇐ {x} ≥ 4.',
      },
      {
        id: 'u3-c2',
        prompt: 'إذا كانت {f}({x}) = -2{x} + 10، فهل الدالة تصعد أم تهبط؟ وما مخرجها عند {x} = 5؟',
        options: ['تصعد، والمخرج 0', 'تهبط (ميلها -2)، والمخرج 0', 'تهبط، والمخرج 10'],
        correctIndex: 1,
        involvedLessons: [
          { lessonId: 8, role: 'إشارة الميل' },
          { lessonId: 7, role: 'حساب المخرج' },
        ],
        weakLessonIdOnFail: 8,
        explanation: 'الميل -2 سالب فهي تهبط، و -2(5)+10 = 0.',
      },
    ],
  },

  {
    id: 4,
    title: 'الوحدة 4: ترويض الأرقام العملاقة',
    subtitle: 'النمو المستمر e، اللوغاريتمات، وتعقيد الخوارزميات',
    lessonIds: [9, 10],
    retestQuestions: [
      {
        id: 'u4-r1',
        unitId: 4,
        lessonId: 9,
        prompt: 'ما قيمة {e}^(3) × {e}^(-3)؟',
        options: ['0', '1', '{e}^6'],
        correctIndex: 1,
        explanation: '{e}^(3-3) = {e}^0 = 1.',
      },
      {
        id: 'u4-r2',
        unitId: 4,
        lessonId: 10,
        prompt: 'ما قيمة {log}_2(64) - {log}_2(4)؟',
        options: ['4', '16', '60'],
        correctIndex: 0,
        explanation: '6 - 2 = 4 (أو {log}_2(64/4) = {log}_2(16) = 4).',
      },
    ],
    workshop: {
      title: 'الورشة الكبرى 4: الأسية واللوغاريتم وجهان لعملة واحدة',
      storyIntro:
        'في الهندسة والبرمجة، دالة {e}^{x} تبني النمو المستمر، ودالة {ln}({x}) تفكه وتكشف لك "الزمن المجهول" المخفي في الأُس!',
      combinedProblem: 'متى يصل شحن المكثف أو تضاعف البكتيريا إلى 5 أضعاف: {e}^(2{t}) = 5؟',
      combinedResult: '{t} = {ln}(5) / 2',
      colorSteps: [
        {
          lessonId: 9,
          toolName: 'أداة النمو الأسي (الدرس 9)',
          colorClass: 'border-blue-200 bg-blue-50/70 text-blue-900',
          stepText: 'المعادلة تبدأ بنمو مستمر عبر الأساس {e}، والمجهول {t} محبوس في الأعلى كأُس.',
        },
        {
          lessonId: 10,
          toolName: 'أداة اللوغاريتم الطبيعي (الدرس 10)',
          colorClass: 'border-emerald-200 bg-emerald-50/70 text-emerald-900',
          stepText: 'ندخل اللوغاريتم الطبيعي {ln} على الطرفين ليحرر الأُس: 2{t} = {ln}(5)، إذن {t} = {ln}(5)/2.',
        },
      ],
      realWorldAssemblyTitle: 'حساب زمن الشحن وتشفير البيانات',
      realWorldAssemblyDesc:
        'لا يمكن حل أي معادلة زمنية في الدوائر أو التفاعلات الكيميائية أو خوارزميات التشفير دون هذا التزاوج بين {e} و {ln}.',
    },
    comboQuestions: [
      {
        id: 'u4-c1',
        prompt: 'إذا كان {e}^(3{x}) = {e}^12، فكيف نحرر {x} وما قيمتها؟',
        options: ['نأخذ {ln} للطرفين فتصبح {x} = 4', 'نقسم على {e} فتصبح {x} = 12', '{x} = 9'],
        correctIndex: 0,
        involvedLessons: [
          { lessonId: 9, role: 'الأساس {e}' },
          { lessonId: 10, role: 'تفكيك الأُس بـ {ln}' },
        ],
        weakLessonIdOnFail: 10,
        explanation: 'أخذ {ln} يعطي 3{x} = 12 ⇐ {x} = 4.',
      },
      {
        id: 'u4-c2',
        prompt: 'ما قيمة {e}^({ln}(7)) + {log}_10(100)؟',
        options: ['9', '17', '7'],
        correctIndex: 0,
        involvedLessons: [
          { lessonId: 9, role: 'الدالة الأسية تلغي اللوغاريتم' },
          { lessonId: 10, role: 'عدّاد الأصفار' },
        ],
        weakLessonIdOnFail: 10,
        explanation: '{e}^({ln}(7)) = 7 لأن الدالتين متعاكستان، و {log}_10(100) = 2، إذن 7 + 2 = 9.',
      },
    ],
  },

  {
    id: 5,
    title: 'الوحدة 5: من الأهرامات إلى الموجات',
    subtitle: 'فيثاغورس، الراديان، والموجات وقاعدة اليد',
    lessonIds: [11, 12],
    retestQuestions: [
      {
        id: 'u5-r1',
        unitId: 5,
        lessonId: 11,
        prompt: 'كم درجة تساوي الزاوية 5{pi}/6؟',
        options: ['120°', '150°', '135°'],
        correctIndex: 1,
        explanation: '5 × (180/6) = 5 × 30 = 150°.',
      },
      {
        id: 'u5-r2',
        unitId: 5,
        lessonId: 12,
        prompt: 'ما قيمة {sin}({pi}/4) × {cos}({pi}/4)؟',
        options: ['1', '1/2', '√2/2'],
        correctIndex: 1,
        explanation: '(√2/2) × (√2/2) = 2/4 = 1/2.',
      },
    ],
    workshop: {
      title: 'الورشة الكبرى 5: كيف ترسم الدائرة ذراع روبوت وموجة واي فاي؟',
      storyIntro:
        'عندما يجتمع قياس الراديان الطبيعي مع {sin} و {cos} وفيثاغورس، ننتقل من المثلثات الصماء إلى تحريك الروبوتات والألعاب في الفضاء!',
      combinedProblem: 'ذراع روبوت طوله L = 10 سم يدور بزاوية {pi}/6 راديان. أين موقع طرفه ({x}, {y})؟',
      combinedResult: '({x} = 5√3 , {y} = 5)',
      colorSteps: [
        {
          lessonId: 11,
          toolName: 'أداة الراديان (الدرس 11)',
          colorClass: 'border-blue-200 bg-blue-50/70 text-blue-900',
          stepText: 'نترجم لغة الجامعة {pi}/6 فوراً: 180° / 6 = 30°.',
        },
        {
          lessonId: 12,
          toolName: 'أداة اليد اليسرى و {sin}/{cos} (الدرس 12)',
          colorClass: 'border-emerald-200 bg-emerald-50/70 text-emerald-900',
          stepText: 'الأفقي = 10 × {cos}(30°) = 10 × √3/2 = 5√3، والرأسى = 10 × {sin}(30°) = 10 × 1/2 = 5.',
        },
      ],
      realWorldAssemblyTitle: 'تحريك الأذرع الروبوتية والرسوميات ثلاثية الأبعاد',
      realWorldAssemblyDesc:
        'كل إطار في لعبة فيديو أو حركة ذراع صناعي يحسب إحداثيات المفاصل باستخدام الراديان و {cos} و {sin}.',
    },
    comboQuestions: [
      {
        id: 'u5-c1',
        prompt: 'ما قيمة {sin}^2({pi}/6) + {cos}^2({pi}/6)؟',
        options: ['1/2', '1', '√3/2'],
        correctIndex: 1,
        involvedLessons: [
          { lessonId: 11, role: 'الزاوية بالراديان' },
          { lessonId: 12, role: 'متطابقة فيثاغورس المثلثية' },
        ],
        weakLessonIdOnFail: 12,
        explanation: 'لأي زاوية θ، دائماً {sin}^2(θ) + {cos}^2(θ) = 1.',
      },
      {
        id: 'u5-c2',
        prompt: 'نقطة على دائرة نصف قطرها 6 بزاوية {pi}/3. ما ارتفاعها العمودي {y} = 6 · {sin}({pi}/3)؟',
        options: ['3', '3√3', '6'],
        correctIndex: 1,
        involvedLessons: [
          { lessonId: 11, role: 'تحويل {pi}/3 إلى 60°' },
          { lessonId: 12, role: 'قيمة {sin}(60°) بقاعدة اليد' },
        ],
        weakLessonIdOnFail: 12,
        explanation: '{pi}/3 = 60°، و {sin}(60°) = √3/2، إذن 6 × √3/2 = 3√3.',
      },
    ],
  },

  {
    id: 6,
    title: 'الوحدة 6: بوابة الجامعة (التفاضل والمتجهات)',
    subtitle: 'حدس النهايات، عداد السرعة اللحظي، والمتجهات',
    lessonIds: [13, 14],
    retestQuestions: [
      {
        id: 'u6-r1',
        unitId: 6,
        lessonId: 13,
        prompt: 'ما قيمة {lim}_{{x}→6} ({x}^2 - 36)/({x} - 6)؟',
        options: ['6', '12', '0'],
        correctIndex: 1,
        explanation: 'بعد الاختصار يبقى {x}+6، وعند 6 يساوي 12.',
      },
      {
        id: 'u6-r2',
        unitId: 6,
        lessonId: 14,
        prompt: 'إذا كانت معادلة موقع سيارة s({t}) = 3{t}^2، فما سرعتها اللحظية عند {t} = 2؟',
        options: ['6', '12', '24'],
        correctIndex: 1,
        explanation: "المشتقة s'({t}) = 6{t}، وعند 2 تساوي 12.",
      },
    ],
    workshop: {
      title: 'الورشة الختامية: كل مهارات المسار تجتمع في مسألة جامعة واحدة!',
      storyIntro:
        'الآن ستشاهد الجمال الذي يبهره طلاب الهندسة: كيف اجتمع الجبر والجذور والنهايات والمشتقة لبناء التفاضل!',
      combinedProblem: 'أوجد ميل المماس (السرعة اللحظية) للدالة {f}({x}) = √({x}) عند {x} = 4',
      combinedResult: '1 / 4',
      colorSteps: [
        {
          lessonId: 3,
          toolName: 'أداة الجذور (الوحدة 1)',
          colorClass: 'border-blue-200 bg-blue-50/70 text-blue-900',
          stepText: 'نحول الجذر إلى قوة كسرية: √{x} = {x}^(1/2).',
        },
        {
          lessonId: 13,
          toolName: 'حدس النهاية Δ{x}→0 (الدرس 13)',
          colorClass: 'border-emerald-200 bg-emerald-50/70 text-emerald-900',
          stepText: 'المشتقة هي نهاية التغير اللحظي عند الاقتراب من الصفر دون لمسه.',
        },
        {
          lessonId: 14,
          toolName: 'أداة الاشتقاق (الدرس 14)',
          colorClass: 'border-amber-200 bg-amber-50/70 text-amber-900',
          stepText: 'ننزل 1/2 ونطرح 1: (1/2){x}^(-1/2) = 1/(2√{x}). عند {x}=4 يكون 1/(2×2) = 1/4!',
        },
      ],
      realWorldAssemblyTitle: 'جاهز لمحاضرات التفاضل 1 والفيزياء والبرمجة!',
      realWorldAssemblyDesc:
        'أنت لم تعد تحفظ خطوات منفصلة؛ أنت تملك صندوق أدوات مترابط يترجم أي رمز على سبورة الجامعة إلى صورة ومعنى حي.',
    },
    comboQuestions: [
      {
        id: 'u6-c1',
        prompt: 'كيف نحسب مشتقة {f}({x}) = 1 / {x}^2 عند {x} = 1؟ (ارفع {x} أولاً ثم اشتق)',
        options: ['-2', '2', '-1'],
        correctIndex: 0,
        involvedLessons: [
          { lessonId: 3, role: 'الأس السالب' },
          { lessonId: 14, role: 'قاعدة الاشتقاق' },
        ],
        weakLessonIdOnFail: 14,
        explanation: '1/{x}^2 = {x}^(-2). مشتقتها -2{x}^(-3)، وعند 1 تساوي -2.',
      },
      {
        id: 'u6-c2',
        prompt: 'إذا كان {lim}_{{h}→0} (({x}+{h})^2 - {x}^2) / {h} يعرّف مشتقة {x}^2، فما ناتجه؟',
        options: ['2{x}', '{x}^2', '0'],
        correctIndex: 0,
        involvedLessons: [
          { lessonId: 13, role: 'اختصار {h} قبل الصفر' },
          { lessonId: 14, role: 'معنى المشتقة' },
        ],
        weakLessonIdOnFail: 13,
        explanation: 'نختصر {h} فيبقى 2{x} + {h}، وعندما {h}→0 يبقى 2{x}.',
      },
    ],
  },
];

/**
 * 14 Quick Diagnostic Questions — 1 keystone question mapped to each of the 14 lessons in the Index!
 */
export const QUICK_TEST_14_QUESTIONS: QuizQuestion[] = ALL_LESSONS.map((lesson, idx) => {
  const firstSkip = lesson.skipQuestions[0];
  return {
    id: `qt-${lesson.id}`,
    unitId: lesson.unitId,
    lessonId: lesson.id,
    prompt: `س${idx + 1} (${lesson.title.split(':')[0]}): ${firstSkip.prompt}`,
    options: firstSkip.options,
    correctIndex: firstSkip.correctIndex,
    explanation: firstSkip.explanation,
  };
});
