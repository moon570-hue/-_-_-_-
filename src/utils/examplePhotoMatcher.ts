import type { Lesson1MajorExample } from '../data/lesson1MajorExamples';
import fieldEngineerBricksImg from '../assets/images/field_engineer_bricks_1796610913814.jpg';
import labControlEngineerImg from '../assets/images/lab_control_engineer_1796610913161.jpg';
import dailyLifeStepsImg from '../assets/images/daily_life_steps_1796610913794.jpg';
import techServerAnalyticsImg from '../assets/images/tech_server_analytics_1796610913911.jpg';
import businessWarehouseInvoiceImg from '../assets/images/business_warehouse_invoice_1796610913759.jpg';
import biomedicalLabTubesImg from '../assets/images/biomedical_lab_tubes_1796610914747.jpg';

export interface StructuredExampleContent {
  situationText: string;
  howApplied: string;
  whyNeeded: string;
}

export function matchExampleRealPhoto(
  example: Lesson1MajorExample,
  deck: 'specialty' | 'life',
  major: string
): string {
  const combined = `${example.title} ${example.scenario} ${example.category ?? ''} ${major}`;

  if (
    /(طوب|مواد|موقع بناء|مدني|معماري|إسمنت|منسوب|مخطط|واجه|أعمدة|شاحن)/.test(combined)
  ) {
    return fieldEngineerBricksImg;
  }

  if (/(طبية|أنابيب|مختبر|عينات|حامل|مخبري)/.test(combined)) {
    return biomedicalLabTubesImg;
  }

  if (
    deck === 'life' &&
    example.category === 'الأعمال والتجارة'
  ) {
    return businessWarehouseInvoiceImg;
  }

  if (
    /(فاتورة|متجر|مخزون|بضائع|صناديق|شحن|مورد|طلبات|مبيعات|أعمال)/.test(combined)
  ) {
    return businessWarehouseInvoiceImg;
  }

  if (
    (deck === 'life' && example.category === 'التكنولوجيا') ||
    /(خادم|خوادم|برمج|منفذ|شبكة|حاسوب|ذكاء|سيبراني|تقنية معلومات|تطبيق|فيديو|تحديث|رمز التحقق)/.test(
      combined
    )
  ) {
    return techServerAnalyticsImg;
  }

  if (
    (deck === 'life' && example.category === 'الحياة اليومية') ||
    /(خطوة|مشي|سعرات|مطبخ|سيارة|عنوان|بريد|مبنى|يومي)/.test(combined)
  ) {
    return dailyLifeStepsImg;
  }

  return labControlEngineerImg;
}

export function getStructuredExampleContent(
  example: Lesson1MajorExample,
  deck: 'specialty' | 'life',
  major: string
): StructuredExampleContent {
  if (example.situationText && example.howApplied && example.whyNeeded) {
    return {
      situationText: example.situationText,
      howApplied: example.howApplied,
      whyNeeded: example.whyNeeded,
    };
  }

  const badge = example.topicBadge;
  const cue = example.numericalCue;

  let howApplied: string;
  if (badge.includes('قراءة')) {
    howApplied = `نقرأ العدد ونفصل خانة الألوف عن باقي الخانات، ونحفظ كل خانة غير منطوقة بالصفر (0) عند الكتابة لتوثيق الكمية بدقة (${cue}).`;
  } else if (badge.includes('القيمة المكانية')) {
    howApplied = `نحدّد وزن كل رقم بحسب موقعه في العدد (آحاد، عشرات، مئات، ألوف) ونحفظ الخانات الخالية بالصفر كي تبقى القيمة صحيحة (${cue}).`;
  } else if (badge.includes('المقارنة')) {
    howApplied = `نقارن عدد الخانات أولاً، وعند تساويها نقارن الأرقام من اليسار إلى اليمين باستخدام علامتَي > و < لترتيب القيم بدقة (${cue}).`;
  } else if (badge.includes('التقريب')) {
    howApplied = `ننظر إلى الرقم المجاور لمنزلة التقريب مباشرة (5 فأكثر ترفع 1، وأقل من 5 تُثبّت المنزلة) للوصول إلى تقدير واضح وسريع (${cue}).`;
  } else {
    howApplied = `نعدّ العناصر وننظّمها في حزم من 10 مع بقاء الآحاد المفردة، ونستخدم الصفر (0) لتمثيل أي خانة خالية بدقة (${cue}).`;
  }

  let whyNeeded: string;
  if (/(طوب|مواد|موقع|مستودع|شحن|صناديق|مخزون|فاتورة)/.test(`${example.title} ${example.scenario}`)) {
    whyNeeded = 'حتى لا يحدث خطأ في تسجيل الكميات أو طلب المواد وتوثيق السجلات.';
  } else if (
    deck === 'life' &&
    example.category === 'التكنولوجيا' ||
    /(خادم|برمج|منفذ|حاسوب|تقنية|ذكاء|سيبراني)/.test(`${example.title} ${major}`)
  ) {
    whyNeeded = 'لضمان دقة الأرقام داخل الأنظمة والشاشات وتجنّب إدخال قراءة في خانة خاطئة.';
  } else if (deck === 'life' && example.category === 'الأعمال والتجارة') {
    whyNeeded = 'لتفادي أخطاء التسعير والجرد وضمان وضوح التقارير عند التعامل مع العملاء والموردين.';
  } else if (deck === 'life' && example.category === 'الحياة اليومية') {
    whyNeeded = 'لتسهيل القراءة والمقارنة واتخاذ القرار اليومي بسرعة ودون التباس.';
  } else {
    whyNeeded = `لتوثيق القراءات في مجال ${major} بدقة ومنع الخلط بين الأعداد المتشابهة عند التواصل والعمل.`;
  }

  return {
    situationText: example.scenario,
    howApplied,
    whyNeeded,
  };
}
