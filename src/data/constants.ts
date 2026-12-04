export interface MajorOption {
  icon: string;
  label: string;
}

export const MAJOR_OPTIONS: MajorOption[] = [
  { icon: '⚙️', label: 'ميكاترونكس' },
  { icon: '🏛️', label: 'معماري' },
  { icon: '🏗️', label: 'مدني' },
  { icon: '🔧', label: 'ميكانيك' },
  { icon: '🩺', label: 'طبية حيوية' },
  { icon: '⚡', label: 'كهربائية' },
  { icon: '☀️', label: 'طاقة متجددة' },
  { icon: '💻', label: 'تقنية معلومات' },
  { icon: '🛡️', label: 'امن سيبراني' },
  { icon: '🤖', label: 'ذكاء اصطناعي' },
  { icon: '🖥️', label: 'علوم حاسوب' },
];

export interface GoalOption {
  title: string;
  description: string;
  isCustom?: boolean;
}

export const GOAL_OPTIONS: GoalOption[] = [
  {
    title: 'تعويض فجوات الثانوية',
    description: 'سد الثغرات التأسيسية وبناء قاعدة صلبة لمواد تخصصك المترابطة',
  },
  {
    title: 'ربط الأساسيات بسوق العمل',
    description: 'فهم كيف تتحول المعادلات والمفاهيم المجردة إلى مشاريع وتقنيات حقيقية',
  },
  {
    title: 'التمكن قبل المواد المتقدمة',
    description: 'امتلاك زمام المبادرة في أساسيات تخصصك لتنطلق بثقة دون تعثر',
  },
  {
    title: 'صناعة عقلية هندسية متكاملة',
    description: 'تطوير التفكير التحليلي وحل المشكلات المعقدة باحترافية وإبداع',
  },
  {
    title: 'كتابة هدف خاص',
    description: 'اكتب هدفك الشخصي بكلماتك الخاصة',
    isCustom: true,
  },
];

export const PRESET_GOALS = GOAL_OPTIONS.filter((g) => !g.isCustom).map((g) => g.title);

export interface PracticalApplicationSegment {
  text: string;
  highlight?: boolean;
}

export interface PracticalApplicationExample {
  id: string;
  segments: PracticalApplicationSegment[];
}

export const MAJOR_PRACTICAL_APPLICATIONS: Record<string, PracticalApplicationExample[]> = {
  ميكاترونكس: [
    {
      id: 'mechatronics-1',
      segments: [
        { text: 'حركة الذراع الروبوتية وتوجيهها تُحسب بـ ' },
        { text: 'الدوال المثلثية', highlight: true },
        { text: ' لضبط زوايا المفاصل بدقة.' },
      ],
    },
    {
      id: 'mechatronics-2',
      segments: [
        { text: 'توازن المحركات والمسننات يعتمد على ' },
        { text: 'المتجهات وقوانين الحركة', highlight: true },
        { text: ' لضمان استجابة سريعة للنظام.' },
      ],
    },
    {
      id: 'mechatronics-3',
      segments: [
        { text: 'استقرار دوائر الاستشعار والتحكم يستند إلى ' },
        { text: 'الدوال الأسية واللوغاريتمية', highlight: true },
        { text: ' لتقليل زمن الاستجابة.' },
      ],
    },
  ],
  معماري: [
    {
      id: 'arch-1',
      segments: [
        { text: 'اتزان الواجهات وتوزيع الفتحات يعتمد على ' },
        { text: 'النسب والنسب المئوية', highlight: true },
        { text: ' لتحقيق التناسب الذهبي في التصميم.' },
      ],
    },
    {
      id: 'arch-2',
      segments: [
        { text: 'تخطيط الفراغات والكتل المعمارية يعتمد على ' },
        { text: 'الهندسة الأساسية', highlight: true },
        { text: ' لاستثمار المساحات والأحجام بكفاءة.' },
      ],
    },
    {
      id: 'arch-3',
      segments: [
        { text: 'إضاءة الفراغات الطبيعية تُحسب بـ ' },
        { text: 'الدوال المثلثية', highlight: true },
        { text: ' لضبط زوايا سقوط الشمس.' },
      ],
    },
  ],
  مدني: [
    {
      id: 'civil-1',
      segments: [
        { text: 'تحمّل الجسور والأعمدة للأحمال يعتمد على ' },
        { text: 'تحليل القوى والمتجهات', highlight: true },
        { text: ' لحساب ردود الأفعال بأمان.' },
      ],
    },
    {
      id: 'civil-2',
      segments: [
        { text: 'حصر كميات الخرسانة والحديد يُحسب بـ ' },
        { text: 'الهندسة المستوية والمجسمات', highlight: true },
        { text: ' لضبط مساحات المقاطع وحجوم الأساسات.' },
      ],
    },
    {
      id: 'civil-3',
      segments: [
        { text: 'تصميم ميول الطرق وقنوات المياه يستند إلى ' },
        { text: 'المعادلات التربيعية والميل', highlight: true },
        { text: ' لضبط الانحدار وتصريف المياه بدقة.' },
      ],
    },
  ],
  ميكانيك: [
    {
      id: 'mech-1',
      segments: [
        { text: 'نقل الحركة في التروس والمحركات يعتمد على ' },
        { text: 'المتجهات وقوانين نيوتن', highlight: true },
        { text: ' لتحليل القوى والعزوم والاحتكاك.' },
      ],
    },
    {
      id: 'mech-2',
      segments: [
        { text: 'حركة المكابس والأجزاء الدوارة تُحسب بـ ' },
        { text: 'التفاضل ومعدل التغير', highlight: true },
        { text: ' لضبط السرعة والتسارع اللحظي.' },
      ],
    },
    {
      id: 'mech-3',
      segments: [
        { text: 'ضغط السوائل على الأسطوانات يستند إلى ' },
        { text: 'الهندسة والدوال المثلثية', highlight: true },
        { text: ' لحساب المساحات وتفكيك القوى.' },
      ],
    },
  ],
  'طبية حيوية': [
    {
      id: 'biomed-1',
      segments: [
        { text: 'تقدير تركيز الدواء واضمحلال الإشعاع يعتمد على ' },
        { text: 'الدوال الأسية واللوغاريتمية', highlight: true },
        { text: ' لضمان دقة الجرعات العلاجية.' },
      ],
    },
    {
      id: 'biomed-2',
      segments: [
        { text: 'تحليل إشارات تخطيط القلب والدماغ يُحسب بـ ' },
        { text: 'الموجات والدوال المثلثية', highlight: true },
        { text: ' لضبط ترددات التصوير الطبي.' },
      ],
    },
    {
      id: 'biomed-3',
      segments: [
        { text: 'تصميم الصمامات ومضخات الدم يستند إلى ' },
        { text: 'ميكانيكا الموائع والنسب', highlight: true },
        { text: ' لتنظيم التدفق والضغط بأمان.' },
      ],
    },
  ],
  كهربائية: [
    {
      id: 'elec-1',
      segments: [
        { text: 'توزيع الأحمال في الشبكات يعتمد على ' },
        { text: 'قانون أوم', highlight: true },
        { text: ' لتنظيم الجهد والتيار بأمان.' },
      ],
    },
    {
      id: 'elec-2',
      segments: [
        { text: 'القدرة في المحولات والمحركات تُحسب بـ ' },
        { text: 'الدوال المثلثية والموجات الجيبية', highlight: true },
        { text: ' لضبط زاوية الطور في التيار المتردد.' },
      ],
    },
    {
      id: 'elec-3',
      segments: [
        { text: 'تحليل شحن المكثفات وكسب الإشارة يستند إلى ' },
        { text: 'الأسس واللوغاريتمات', highlight: true },
        { text: ' لتحسين أداء دوائر الاتصالات.' },
      ],
    },
  ],
  'طاقة متجددة': [
    {
      id: 'renew-1',
      segments: [
        { text: 'توجيه الألواح الشمسية نحو الإشعاع الأمثل يُحسب بـ ' },
        { text: 'الدوال المثلثية وزوايا السقوط', highlight: true },
        { text: ' لتعظيم الطاقة المولدة.' },
      ],
    },
    {
      id: 'renew-2',
      segments: [
        { text: 'تقدير طاقة توربينات الرياح يعتمد على ' },
        { text: 'المساحات والقدرة الفيزيائية', highlight: true },
        { text: ' لربط طول الشفرات بسرعة الرياح.' },
      ],
    },
    {
      id: 'renew-3',
      segments: [
        { text: 'تتبع كفاءة البطاريات والعاكسات يستند إلى ' },
        { text: 'النسب المئوية والدوال الأسية', highlight: true },
        { text: ' لتحسين تخزين الطاقة وتحويلها.' },
      ],
    },
  ],
  'تقنية معلومات': [
    {
      id: 'it-1',
      segments: [
        { text: 'تمثيل البيانات وسعات التخزين يعتمد على ' },
        { text: 'الأسس والأنظمة العددية', highlight: true },
        { text: ' لحساب السعات وسرعات النقل.' },
      ],
    },
    {
      id: 'it-2',
      segments: [
        { text: 'تسريع البحث في قواعد البيانات الضخمة يعتمد على ' },
        { text: 'اللوغاريتمات وتحليل الأداء', highlight: true },
        { text: ' لضمان استقرار الأنظمة.' },
      ],
    },
    {
      id: 'it-3',
      segments: [
        { text: 'قياس زمن الاستجابة وتوافر الخوادم يستند إلى ' },
        { text: 'النسب المئوية ومعدلات التغير', highlight: true },
        { text: ' لتحسين كفاءة الشبكات السحابية.' },
      ],
    },
  ],
  'امن سيبراني': [
    {
      id: 'cyber-1',
      segments: [
        { text: 'تشفير البيانات والتوقيعات الرقمية يعتمد على ' },
        { text: 'الأسس والحساب المعياري', highlight: true },
        { text: ' لحماية المعلومات أثناء النقل.' },
      ],
    },
    {
      id: 'cyber-2',
      segments: [
        { text: 'متانة كلمات المرور ومفاتيح الحماية تُقاس بـ ' },
        { text: 'الاحتمالات واللوغاريتمات', highlight: true },
        { text: ' لمقاومة هجمات التخمين.' },
      ],
    },
    {
      id: 'cyber-3',
      segments: [
        { text: 'رصد السلوك غير الطبيعي في الشبكة يستند إلى ' },
        { text: 'النسب وتحليل الإشارات', highlight: true },
        { text: ' لاكتشاف الاختراقات مبكراً.' },
      ],
    },
  ],
  'ذكاء اصطناعي': [
    {
      id: 'ai-1',
      segments: [
        { text: 'تمثيل الصور والنصوص في الشبكات العصبية يعتمد على ' },
        { text: 'الدوال الخطية والمتجهات', highlight: true },
        { text: ' لحساب التشابه والأوزان.' },
      ],
    },
    {
      id: 'ai-2',
      segments: [
        { text: 'تقليل أخطاء النماذج وتحديث أوزانها يُحسب بـ ' },
        { text: 'التفاضل ومعدل التغير', highlight: true },
        { text: ' للوصول إلى أعلى دقة تنبؤ.' },
      ],
    },
    {
      id: 'ai-3',
      segments: [
        { text: 'تصنيف البيانات وبناء التوقعات يعتمد على ' },
        { text: 'الاحتمالات والإحصاء', highlight: true },
        { text: ' لاتخاذ قرارات دقيقة.' },
      ],
    },
  ],
  'علوم حاسوب': [
    {
      id: 'cs-1',
      segments: [
        { text: 'تقييم سرعة الخوارزميات وهياكل البيانات يعتمد على ' },
        { text: 'الدوال واللوغاريتمات', highlight: true },
        { text: ' لتقليل زمن البحث والفرز.' },
      ],
    },
    {
      id: 'cs-2',
      segments: [
        { text: 'تدوير المجسمات وإضاءة الرسوميات ثلاثية الأبعاد يُحسب بـ ' },
        { text: 'الهندسة التحليلية والمثلثات', highlight: true },
        { text: ' لضبط الإحداثيات والحركة.' },
      ],
    },
    {
      id: 'cs-3',
      segments: [
        { text: 'بناء الدوائر الرقمية والخوارزميات يستند إلى ' },
        { text: 'الأسس والمنطق الرياضي', highlight: true },
        { text: ' لفهم آلية عمل المعالجات.' },
      ],
    },
  ],
};

export const WELCOME_INSPIRATION =
  'هنا لن تحفظ القوانين كآلة؛ ستكتشف لماذا اخترعها الإنسان، وتراها بعينيك قبل أن تكتبها بيدك.';
