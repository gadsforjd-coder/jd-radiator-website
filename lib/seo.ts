import type { Locale } from "./i18n";

// Per-page, per-locale SEO title + meta description.
// Titles are the descriptive part only — the root layout template appends
// " | Jiuding Radiator", so do NOT repeat the brand here.
// English copy is the canonical source; other locales are translations.
type Meta = { title: string; description: string };

export const PAGE_SEO: Record<string, Partial<Record<Locale, Meta>>> = {
  about: {
    en: {
      title: "About Jiuding — Engineering Warmth Since 2002",
      description:
        "A family-run steel radiator manufacturer founded in 2002 in Tianjin, China. Steel panel, column and designer radiators, EN 442 compliant. Trusted OEM partner for radiator distributors across Europe, Russia and Central Asia.",
    },
    zh: {
      title: "关于九鼎 — 2002年至今专注采暖散热",
      description:
        "九鼎散热器是2002年创立于中国天津的家族式钢制暖气片制造厂家,专注钢制板式、柱式与设计款散热器,符合 EN 442 标准,为欧洲、俄罗斯及中亚市场提供 OEM/ODM 代工。",
    },
    ru: {
      title: "О компании Jiuding — тепло и качество с 2002 года",
      description:
        "Семейное производство стальных радиаторов, основано в 2002 году в Тяньцзине, Китай. Стальные панельные, колончатые и дизайнерские радиаторы, соответствие EN 442. Надёжный OEM-партнёр для дистрибьюторов радиаторов в Европе, России и Центральной Азии.",
    },
    mn: {
      title: "Jiuding компанийн тухай — 2002 оноос дулааныг бүтээнэ",
      description:
        "2002 онд Хятадын Тяньжинь хотод үүсгэн байгуулагдсан гэр бүлийн ган радиатор үйлдвэрлэгч. Ган хавтан, баганат болон дизайнер радиатор, EN 442-д нийцсэн. Европ, Орос, Төв Азийн радиаторын дистрибьютеруудын найдвартай OEM түнш.",
    },
    es: {
      title: "Sobre Jiuding — Generando calor desde 2002",
      description:
        "Fabricante familiar de radiadores de acero fundado en 2002 en Tianjin, China. Radiadores de panel, de columna y de diseño de acero, conformes con EN 442. Socio OEM de confianza para distribuidores de radiadores en Europa, Rusia y Asia Central.",
    },
  },
  products: {
    en: {
      title: "Products — Steel Radiators, Designer Radiators & Towel Rails",
      description:
        "Browse 30+ models across 5 categories: designer radiators, steel column radiators, panel radiators, copper-aluminium bimetal radiators, and heated towel rails. EN 442 compliant, with CE marking on certified panel and column models; custom RAL colors.",
    },
    zh: {
      title: "产品中心 — 钢制散热器、设计款散热器与毛巾架",
      description:
        "九鼎散热器涵盖5大品类30多款型号:设计款、钢制柱式、钢制板式、铜铝复合散热器及毛巾架,符合 EN 442 标准,部分板式与柱式型号持有 CE 认证,支持 RAL 色卡定制与 OEM 贴牌,适配住宅、酒店与工程采购。",
    },
    ru: {
      title: "Стальные радиаторы: панельные, колончатые, дизайнерские — 30+ моделей",
      description:
        "Стальные панельные, колончатые, дизайнерские и биметаллические радиаторы медь-алюминий, а также полотенцесушители — более 30 моделей в 5 категориях. Соответствие EN 442, маркировка CE на сертифицированных панельных и колончатых моделях, цвета по RAL на заказ.",
    },
    mn: {
      title: "Ган радиатор: панель, баганат, дизайнер — 30+ загвар",
      description:
        "Jiuding ган панель, баганат, дизайнер, зэс-хөнгөн цагаан радиатор — 5 ангилал, 30+ загвар. EN 442-д нийцсэн, гэрчилгээжсэн хавтан болон баганат загварууд CE тэмдэгтэй, RAL өнгөөр захиалгаар. Монгол, ОХУ, Төв Азийн дистрибьютерүүдэд.",
    },
    es: {
      title: "Productos — Radiadores de acero, de diseño y toalleros",
      description:
        "Más de 30 modelos en 5 categorías: radiadores de diseño, de columna de acero, de panel, bimetálicos cobre-aluminio y toalleros calefactados. Conformes con EN 442, con marcado CE en los modelos de panel y columna certificados; colores RAL personalizados.",
    },
  },
  cases: {
    en: {
      title: "Project References — Residential, Hotel & Commercial Installations",
      description:
        "Jiuding radiators installed in projects across Europe, Central Asia, and the Middle East. Apartments, hotels, offices, and large-scale construction references.",
    },
    zh: {
      title: "工程案例 — 住宅、酒店及商业项目应用",
      description:
        "九鼎散热器钢制暖气片已应用于欧洲、俄罗斯、中亚及中东地区的众多采暖项目,涵盖公寓住宅、酒店、办公楼及大型建筑工程案例,为经销商与工程商提供真实安装实例与选型依据。",
    },
    ru: {
      title: "Реализованные проекты — жильё, отели и коммерция",
      description:
        "Радиаторы Jiuding установлены в проектах по всей Европе, Центральной Азии и на Ближнем Востоке: квартиры, отели, офисы и крупные строительные объекты.",
    },
    mn: {
      title: "Төслийн жишээ — орон сууц, зочид буудал, худалдаа",
      description:
        "Jiuding радиаторыг Европ, Төв Ази, Ойрх Дорнодын төслүүдэд суурилуулсан: орон сууц, зочид буудал, оффис, том хэмжээний барилгын жишээнүүд.",
    },
    es: {
      title: "Proyectos de referencia — residencial, hotelero y comercial",
      description:
        "Radiadores Jiuding instalados en proyectos de Europa, Asia Central y Oriente Medio: apartamentos, hoteles, oficinas y obras de gran escala.",
    },
  },
  collaborate: {
    en: {
      title: "Business Partnerships — OEM, Distribution & Export Cooperation",
      description:
        "Partner with Jiuding Radiator: OEM/ODM radiator manufacturing, regional distribution, project supply, and export cooperation for distributors and contractors worldwide.",
    },
    zh: {
      title: "商务合作 — OEM代工、经销与出口合作",
      description:
        "九鼎散热器合作共赢:面向全球散热器经销商、品牌商与工程承包商,提供钢制暖气片 OEM/ODM 贴牌代工、区域独家经销、项目供货及整柜出口,诚邀欧洲、俄罗斯、中亚市场伙伴洽谈。",
    },
    ru: {
      title: "Партнёрство — OEM, дистрибуция и экспортное сотрудничество",
      description:
        "Сотрудничество с Jiuding Radiator: производство радиаторов OEM/ODM, региональная дистрибуция, поставки на объекты и экспорт для дистрибьюторов и подрядчиков по всему миру.",
    },
    mn: {
      title: "Хамтын ажиллагаа — OEM, дистрибьюшн, экспорт",
      description:
        "Jiuding Radiator-тай хамтран ажиллана уу: OEM/ODM радиатор үйлдвэрлэл, бүс нутгийн дистрибьюшн, төслийн нийлүүлэлт, дэлхий даяарх дистрибьютер, гүйцэтгэгчдэд экспортын хамтын ажиллагаа.",
    },
    es: {
      title: "Alianzas comerciales — OEM, distribución y exportación",
      description:
        "Colabore con Jiuding Radiator: fabricación de radiadores OEM/ODM, distribución regional, suministro para proyectos y cooperación de exportación para distribuidores y contratistas de todo el mundo.",
    },
  },
  contact: {
    en: {
      title: "Contact Jiuding — Get a Radiator Quote",
      description:
        "Contact Jiuding Radiator for OEM/ODM inquiries, product quotes, and export cooperation. Email lunan@jdradiator.com / kevin@jdradiator.com or fill in the contact form.",
    },
    zh: {
      title: "联系九鼎 — 获取散热器报价",
      description:
        "联系九鼎散热器厂家,咨询钢制暖气片 OEM/ODM 代工、产品报价、样品及出口合作。邮箱 lunan@jdradiator.com,电话 +86-22-69189950,或填写在线联系表单,我们将尽快回复。",
    },
    ru: {
      title: "Связаться с Jiuding — запросить цену на радиаторы",
      description:
        "Свяжитесь с Jiuding Radiator по вопросам OEM/ODM, расчёта цен и экспорта. Эл. почта lunan@jdradiator.com / kevin@jdradiator.com или заполните форму обратной связи.",
    },
    mn: {
      title: "Jiuding-тай холбогдох — радиаторын үнийн санал авах",
      description:
        "OEM/ODM, бүтээгдэхүүний үнийн санал, экспортын хамтын ажиллагааны талаар Jiuding Radiator-тай холбогдоно уу. И-мэйл lunan@jdradiator.com / kevin@jdradiator.com эсвэл холбоо барих маягтыг бөглөнө үү.",
    },
    es: {
      title: "Contacto Jiuding — Solicite presupuesto de radiadores",
      description:
        "Contacte con Jiuding Radiator para consultas OEM/ODM, presupuestos y cooperación de exportación. Correo lunan@jdradiator.com / kevin@jdradiator.com o rellene el formulario de contacto.",
    },
  },
  credentials: {
    en: {
      title: "Credentials — CE, UKCA, EN 442 & ISO Certifications",
      description:
        "Jiuding radiators are EN 442 compliant, with CE marking on certified panel and column models and ISO 9001/14001 held; BSRIA-tested steel multi-column radiator models hold UKCA for the UK market; test reports are available on request.",
    },
    zh: {
      title: "资质认证 — CE、UKCA、EN 442 与 ISO 认证",
      description:
        "九鼎散热器钢制暖气片符合 EN 442 标准,并持有 CE、ISO 9001/14001 等面向欧洲、俄罗斯及中亚市场的质量与合规认证,经 BSRIA 实测的钢制多柱散热器型号另持有英国 UKCA,为经销商与工程商提供经核验、可查证的品质资质。",
    },
    ru: {
      title: "Сертификаты — CE, UKCA, EN 442 и ISO",
      description:
        "Радиаторы Jiuding соответствуют EN 442, сертифицированные панельные и колончатые модели имеют маркировку CE, испытанные в BSRIA многоколонные модели — UKCA для Великобритании; документы доступны по запросу. Подтверждённое качество для партнёров по всему миру.",
    },
    mn: {
      title: "Гэрчилгээ — CE, UKCA, EN 442, ISO",
      description:
        "Jiuding радиатор нь EN 442-д нийцсэн, гэрчилгээжсэн хавтан болон баганат загварууд CE тэмдэглэгээтэй, BSRIA-д туршигдсан олон баганат загварууд Их Британид UKCA-тай; баримт бичгийг хүсэлтээр өгнө. Дэлхийн түншүүдэд баталгаажсан чанарын гэрчилгээ.",
    },
    es: {
      title: "Certificaciones — CE, UKCA, EN 442 e ISO",
      description:
        "Los radiadores Jiuding cumplen con EN 442 y los modelos de panel y columna certificados llevan el marcado CE; los modelos multicolumna ensayados por BSRIA, UKCA para el Reino Unido; documentación disponible bajo petición. Credenciales de calidad verificadas para socios globales.",
    },
  },
  faq: {
    en: {
      title: "FAQ — Certifications, OEM, Export & More",
      description:
        "Frequently asked questions about Jiuding radiators: certifications, OEM/ODM services, MOQ, export markets, lead times, and distributor partnerships.",
    },
    zh: {
      title: "常见问题 — 认证、OEM、出口及更多",
      description:
        "九鼎散热器常见问题解答:产品认证(EN 442/CE)、OEM/ODM 代工、最小起订量 MOQ、出口市场与交货周期、钢制暖气片选型及经销合作等采购关心的问题,一站式了解九鼎。",
    },
    ru: {
      title: "Частые вопросы — сертификаты, OEM, экспорт и др.",
      description:
        "Ответы на частые вопросы о радиаторах Jiuding: сертификаты, услуги OEM/ODM, MOQ, экспортные рынки, сроки и партнёрство с дистрибьюторами.",
    },
    mn: {
      title: "Түгээмэл асуулт — гэрчилгээ, OEM, экспорт",
      description:
        "Jiuding радиаторын талаарх түгээмэл асуултууд: гэрчилгээ, OEM/ODM үйлчилгээ, MOQ, экспортын зах зээл, хүргэх хугацаа, дистрибьютерийн хамтын ажиллагаа.",
    },
    es: {
      title: "Preguntas frecuentes — certificaciones, OEM, exportación",
      description:
        "Preguntas frecuentes sobre los radiadores Jiuding: certificaciones, servicios OEM/ODM, MOQ, mercados de exportación, plazos y alianzas con distribuidores.",
    },
  },
  trademarks: {
    en: {
      title: "Trademarks & Brand — Official Notice",
      description:
        "Official notice from Tianjin Jiuding Yangguang HVAC Co., Ltd.: registered trademarks with registration numbers, the JIUDING brand name, how to identify genuine Jiuding radiators, and how to verify or report.",
    },
    zh: {
      title: "商标与品牌 — 官方说明",
      description:
        "天津市九鼎阳光暖通有限公司官方说明：注册商标清单与注册号、JIUDING 品牌标识说明、正品辨别要点，以及商标核实与线索反馈渠道。",
    },
    ru: {
      title: "Товарные знаки и бренд — официальное заявление",
      description:
        "Официальное заявление Tianjin Jiuding Yangguang HVAC Co., Ltd.: зарегистрированные товарные знаки с номерами регистрации, латинское написание JIUDING, как отличить оригинальные радиаторы Jiuding и как проверить подлинность.",
    },
    mn: {
      title: "Барааны тэмдэг ба брэнд — албан мэдэгдэл",
      description:
        "Tianjin Jiuding Yangguang HVAC Co., Ltd.-ийн албан мэдэгдэл: бүртгэлтэй барааны тэмдгүүд ба бүртгэлийн дугаарууд, JIUDING нэрийн тайлбар, жинхэнэ Jiuding радиаторыг таних арга, лавлагаа авах суваг.",
    },
    es: {
      title: "Marcas registradas — Aviso oficial",
      description:
        "Aviso oficial de Tianjin Jiuding Yangguang HVAC Co., Ltd.: marcas registradas con sus números de registro, la marca JIUDING, cómo identificar radiadores Jiuding originales y cómo verificar o informar.",
    },
  },
  calculator: {
    en: {
      title: "Heat Calculator — Find the Right Radiator for Your Room",
      description:
        "Estimate the heat output your room needs from its size, insulation, room type, country, heating type, water temperature and available install space — then get a matching Jiuding radiator size.",
    },
    zh: {
      title: "散热量计算器 — 为你的房间匹配合适散热器",
      description:
        "九鼎散热器在线散热量计算器：根据房间尺寸、保温情况、房间用途、所在国家、供暖方式、水温和安装空间，估算房间所需散热量（瓦数），并推荐能装进该空间的散热器规格。",
    },
    ru: {
      title: "Калькулятор мощности — подберите радиатор для комнаты",
      description:
        "Рассчитайте нужную тепловую мощность по размерам комнаты, утеплению, назначению помещения, стране, типу отопления, температуре воды и месту для установки — и получите подходящий размер радиатора Jiuding.",
    },
    mn: {
      title: "Дулааны тооцоолуур — өрөөнд тохирох радиатор олох",
      description:
        "Өрөөний хэмжээ, дулаалга, өрөөний зориулалт, улс, халаалтын төрөл, усны температур болон суурилуулах зайд үндэслэн шаардлагатай дулааныг тооцоолж, тохирох Jiuding радиаторын хэмжээг аваарай.",
    },
    es: {
      title: "Calculadora de calor — Encuentre el radiador para su sala",
      description:
        "Calcule la potencia calorífica que necesita su habitación según medidas, aislamiento, uso de la estancia, país, tipo de calefacción, temperatura del agua y espacio de montaje, y obtenga la medida de radiador Jiuding adecuada.",
    },
  },
};

// Last-resort meta for a page key with no entry at all (audit F3-P1-07: an
// unknown key used to return undefined and crash generateMetadata).
const FALLBACK_META: Meta = {
  title: "Steel Radiator Manufacturer",
  description:
    "Jiuding Radiator — family-run manufacturer of steel panel, column and designer radiators since 2002, Tianjin, China.",
};

export function pageSeo(page: string, locale: string): Meta {
  const byLocale = Object.prototype.hasOwnProperty.call(PAGE_SEO, page) ? PAGE_SEO[page] : {};
  return byLocale[locale as Locale] ?? byLocale.en ?? FALLBACK_META;
}
