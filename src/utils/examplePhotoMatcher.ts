import type { Lesson1MajorExample } from '../data/lesson1MajorExamples';
import fieldEngineerBricksImg from '../assets/images/field_engineer_bricks_1796610913814.jpg';
import labControlEngineerImg from '../assets/images/lab_control_engineer_1796610913161.jpg';
import dailyLifeStepsImg from '../assets/images/daily_life_steps_1796610913794.jpg';
import techServerAnalyticsImg from '../assets/images/tech_server_analytics_1796610913911.jpg';
import businessWarehouseInvoiceImg from '../assets/images/business_warehouse_invoice_1796610913759.jpg';
import biomedicalLabTubesImg from '../assets/images/biomedical_lab_tubes_1796610914747.jpg';
import kitchenEggsCartonsImg from '../assets/images/kitchen_eggs_cartons_1796613207496.jpg';
import carDashboardOdometerImg from '../assets/images/car_dashboard_odometer_1796613207592.jpg';
import dailyMealCaloriesImg from '../assets/images/daily_meal_calories_1796613209364.jpg';
import buildingStreetNumberImg from '../assets/images/building_street_number_1796613208671.jpg';
import smartphoneAppNotificationsImg from '../assets/images/smartphone_app_notifications_1796613223565.jpg';
import retailStoreInvoiceImg from '../assets/images/retail_store_invoice_1796613223103.jpg';
import architectBlueprintDeskImg from '../assets/images/architect_blueprint_desk_1796613224874.jpg';
import solarElectricalMeterImg from '../assets/images/solar_electrical_meter_1796613224415.jpg';

export interface StructuredExampleContent {
  situationText: string;
  howApplied: string;
  whyNeeded: string;
}

export function matchExampleRealPhoto(
  example: Lesson1MajorExample,
  deck: 'specialty' | 'life',
  major: string,
  allowMajorFallback = true
): string | undefined {
  const sceneText = `${example.title} ${example.scenario}`;
  const combinedWithMeta = `${sceneText} ${example.category ?? ''} ${major}`;

  // 1. Strict scenario-specific daily life & household scenes
  if (/(بيض|كراتين|مطبخ|علبة قياسية)/.test(sceneText)) {
    return kitchenEggsCartonsImg;
  }

  if (/(سعرات|وجبة|طعام|غذائ)/.test(sceneText)) {
    return dailyMealCaloriesImg;
  }

  if (/(سيارة|لوحة السيارة|عداد المسافة|كيلومتر)/.test(sceneText)) {
    return carDashboardOdometerImg;
  }

  if (/(مبنى|شقة|عنوان|بريدي)/.test(sceneText)) {
    return buildingStreetNumberImg;
  }

  if (/(خطوة|مشي|ساعتك الذكية|عداد خطوات)/.test(sceneText)) {
    return dailyLifeStepsImg;
  }

  // 2. Strict scenario-specific technology & mobile scenes
  if (/(هاتف|إشعارات|رسائل|تطبيق|متابعين|رمز التحقق|رمز الدخول)/.test(sceneText)) {
    return smartphoneAppNotificationsImg;
  }

  // 3. Strict scenario-specific commerce & retail scenes
  if (/(فاتورة|مبيعات المتجر|عروض أسعار|موردين|سعر)/.test(sceneText)) {
    return retailStoreInvoiceImg;
  }

  if (/(مخزون|مستودع تجاري|بضائع|صناديق|شحن|عبوة|عبوات|الطلبات الشهرية)/.test(sceneText)) {
    return businessWarehouseInvoiceImg;
  }

  // 4. Strict scenario-specific engineering & medical scenes
  if (/(طبية|أنابيب|مختبر|عينات|حامل|مخبري)/.test(sceneText)) {
    return biomedicalLabTubesImg;
  }

  if (/(طوب|موقع بناء|إسمنت|منسوب|مساحة أرضية|شاحنات|أسياخ|طريق|أعمدة)/.test(sceneText)) {
    return fieldEngineerBricksImg;
  }

  if (/(مخطط|معماري|قاعات|واجهة|مدرّج|بوابة|ممر|مجسم)/.test(sceneText)) {
    return architectBlueprintDeskImg;
  }

  if (/(كهربا|ألواح شمسية|عاكس|عداد الكهرباء|محطة|واط|لوحة توزيع|قواطع|استهلاك)/.test(sceneText)) {
    return solarElectricalMeterImg;
  }

  if (/(خادم|خوادم|برمج|منفذ|شبكة|حاسوب|فيديو|مشاهدات|تحديث|تنزيلات|خوارزمي|فهرس|ذاكرة|تصنيف الصور|مجموعتي بيانات|ملف برمجي)/.test(sceneText)) {
    return techServerAnalyticsImg;
  }

  if (/(روبوت|وحدة التحكم|مشفّر|محور|دوران|مراوح|صواميل|توربين|ضاغط|مضخة|سير التجميع)/.test(sceneText)) {
    return labControlEngineerImg;
  }

  // Only allow general major-level fallback for curated specialty examples (never cross-contaminate arbitrary scenes)
  if (!allowMajorFallback || deck !== 'specialty') {
    return undefined;
  }

  if (/(مدني)/.test(combinedWithMeta)) {
    return fieldEngineerBricksImg;
  }
  if (/(معماري)/.test(combinedWithMeta)) {
    return architectBlueprintDeskImg;
  }
  if (/(طبية حيوية)/.test(combinedWithMeta)) {
    return biomedicalLabTubesImg;
  }
  if (/(كهربائية|طاقة متجددة)/.test(combinedWithMeta)) {
    return solarElectricalMeterImg;
  }
  if (/(تقنية معلومات|امن سيبراني|ذكاء اصطناعي|علوم حاسوب)/.test(combinedWithMeta)) {
    return techServerAnalyticsImg;
  }
  if (/(ميكاترونكس|ميكانيك)/.test(combinedWithMeta)) {
    return labControlEngineerImg;
  }

  return undefined;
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
    (deck === 'life' && example.category === 'التكنولوجيا') ||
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
