/**
 * Native intro + per-category lead text for the products listing page
 * (non-English locales). Yandex flagged /zh/products as low-value: the page was
 * a bare grid of model cards with no body text. Facts only from lib/products.ts
 * and company facts already on the site.
 */
type Cat = "designer" | "column" | "towel" | "bimetal" | "panel";

export const listingIntro: Record<string, string> = {
  zh: "九鼎散热器产品中心汇集五大品类：设计款散热器（搭焊系列）、钢制柱式散热器、毛巾架散热器、铜铝复合散热器和钢制板式散热器。每个型号页面都列出型材、高度、散热量（ΔT=50°C）、工作压力、材质、颜色与表面处理等技术参数，方便经销商、工程商和采购团队快速比选。九鼎是 2002 年创立于天津的家族制造企业，产品供应欧洲、俄罗斯及中亚市场，支持 OEM/ODM：定制尺寸、RAL 颜色、自有品牌与品牌包装。不确定选哪个型号？在上方表单留言，或在型号页面使用“为我的房间选规格”工具。",
  ru: "В каталоге JIUDING пять групп отопительных приборов: дизайн-радиаторы сварной серии, стальные трубчатые (колонные) радиаторы, полотенцесушители, медно-алюминиевые радиаторы и стальные панельные радиаторы. На странице каждой модели — профиль, высоты, теплоотдача при ΔT = 50 °C, рабочее давление, материал, цвета и покрытие, чтобы дистрибьютору, проектировщику или закупщику было удобно сравнить варианты. JIUDING — семейное производство в Тяньцзине, работающее с 2002 года; поставки в Европу, Россию и Центральную Азию, OEM/ODM: нестандартные размеры, окраска по RAL, частная марка и упаковка. Не уверены, какая модель подойдёт? Оставьте запрос в форме выше или воспользуйтесь подбором по комнате на странице модели.",
  mn: "JIUDING-ийн бүтээгдэхүүний каталог таван төрөлтэй: гагнасан цувралын дизайн радиатор, баганат ган радиатор, алчуур хатаагч, зэс-хөнгөн цагаан радиатор, ган хавтан радиатор. Загвар бүрийн хуудсанд профиль, өндөр, дулааны гарц (ΔT = 50 °C), ажлын даралт, материал, өнгө, гадаргуугийн бүрхүүлийг заасан тул дистрибьютор, зураг төсөлчид, худалдан авагчид харьцуулахад хялбар. JIUDING нь 2002 оноос хойш Тяньжинд үйл ажиллагаа явуулж буй гэр бүлийн үйлдвэр; Европ, Орос, Төв Азид нийлүүлдэг бөгөөд OEM/ODM захиалгаар тусгай хэмжээ, RAL өнгө, хувийн брэнд, савлагаа хийнэ. Аль загвар тохирохоо мэдэхгүй байна уу? Дээрх маягтаар хүсэлт илгээх эсвэл загварын хуудсан дээрх өрөөний тооцооллыг ашиглаарай.",
  es: "El catálogo de JIUDING reúne cinco familias de emisores: radiadores de diseño de la serie soldada, radiadores tubulares (de columnas) de acero, toalleros, radiadores de cobre-aluminio y radiadores de panel de acero. Cada ficha indica el perfil, las alturas, la potencia a ΔT = 50 °C, la presión de trabajo, el material, los colores y el acabado, para que distribuidores, proyectistas y compradores puedan comparar con rapidez. JIUDING es un fabricante familiar de Tianjin en activo desde 2002, con suministro a Europa, Rusia y Asia Central y servicio OEM/ODM: medidas especiales, pintura RAL, marca propia y embalaje. ¿No sabe qué modelo elegir? Envíe su consulta con el formulario de arriba o use el dimensionado por estancia en la ficha de cada modelo.",
};

export const categoryLead: Record<string, Record<Cat, string>> = {
  zh: {
    designer: "搭焊系列：Φ35 主管搭配圆管、扁管、椭圆管或异形立管，高度 300–2000 mm，单排或双排，可竖装或横装；标准色白、烟煤灰、黑，可按 RAL 色卡定制。",
    column: "二柱、三柱、四柱钢制散热器，冷轧钢按片组合，每片 50–200 W，高度 300–1800 mm，工作压力 1.0 MPa。",
    towel: "圆管、扁管、方管等多种毛巾架，高度 585–1510 mm，浴室供暖与毛巾烘干两用。",
    bimetal: "铜管穿铝翅片结构，每片 120–280 W，工作压力 1.6 MPa（16 bar），适用于压力较高的供暖系统。",
    panel: "11/21/22/33 型钢制板式散热器，冷轧钢板，白色 RAL 9016 粉末喷涂，高度 300–900 mm，工作压力 1.0 MPa。",
  },
  ru: {
    designer: "Сварная серия: коллектор Φ35 и вертикальные трубы круглого, плоского, овального или фигурного сечения; высоты 300–2000 мм, однорядное или двухрядное исполнение, вертикальный или горизонтальный монтаж; белый, антрацит, чёрный или любой цвет RAL.",
    column: "Двух-, трёх- и четырёхколонные радиаторы из холоднокатаной стали: 50–200 Вт на секцию, высоты 300–1800 мм, рабочее давление 1,0 МПа.",
    towel: "Полотенцесушители из круглой, плоской и квадратной трубы высотой 585–1510 мм: обогрев ванной и сушка полотенец в одном приборе.",
    bimetal: "Медная труба и алюминиевое оребрение: 120–280 Вт на секцию, рабочее давление 1,6 МПа (16 бар) для систем с повышенным давлением.",
    panel: "Панельные радиаторы типов 11, 21, 22 и 33 из холоднокатаной стали, порошковая окраска White RAL 9016, высоты 300–900 мм, рабочее давление 1,0 МПа.",
  },
  mn: {
    designer: "Гагнасан цуврал: Φ35 коллектор, дугуй, хавтгай, зууван эсвэл тусгай хэлбэрийн босоо хоолой; өндөр 300–2000 мм, нэг эсвэл хоёр эгнээт, босоо эсвэл хэвтээ суурилуулалт; цагаан, антрацит, хар эсвэл дурын RAL өнгө.",
    column: "Хүйтэн цувисан гангаар хийсэн хоёр, гурав, дөрвөн баганат радиатор: секц тутамд 50–200 Вт, өндөр 300–1800 мм, ажлын даралт 1.0 МПа.",
    towel: "Дугуй, хавтгай, дөрвөлжин хоолойт алчуур хатаагч, өндөр 585–1510 мм: угаалгын өрөөг халааж, алчуур хатаана.",
    bimetal: "Зэс хоолой, хөнгөн цагаан сэрвээтэй: секц тутамд 120–280 Вт, ажлын даралт 1.6 МПа (16 бар) — даралт өндөртэй системд.",
    panel: "11, 21, 22, 33-р төрлийн ган хавтан радиатор: хүйтэн цувисан ган, White RAL 9016 нунтаг будаг, өндөр 300–900 мм, ажлын даралт 1.0 МПа.",
  },
  es: {
    designer: "Serie soldada: colector de Φ35 y tubos verticales redondos, planos, ovalados o perfilados; alturas de 300 a 2000 mm, una o dos filas, montaje vertical u horizontal; blanco, antracita, negro o cualquier color RAL.",
    column: "Radiadores de dos, tres y cuatro columnas en acero laminado en frío: 50–200 W por elemento, alturas de 300 a 1800 mm, presión de trabajo 1,0 MPa.",
    towel: "Toalleros de tubo redondo, plano y cuadrado de 585 a 1510 mm de altura: calientan el baño y secan las toallas.",
    bimetal: "Tubo de cobre con aletas de aluminio: 120–280 W por elemento y presión de trabajo de 1,6 MPa (16 bar) para instalaciones con presión elevada.",
    panel: "Radiadores de panel tipo 11, 21, 22 y 33 en acero laminado en frío, pintura en polvo White RAL 9016, alturas de 300 a 900 mm, presión de trabajo 1,0 MPa.",
  },
};

/**
 * One-line descriptions for the category cards at the top of the products
 * listing (owner 珊 2026-12-20). All 5 locales. Keep compliance: no capacity,
 * patent or export-count claims.
 */
export const categoryCardDesc: Record<string, Record<Cat, string>> = {
  zh: {
    designer: "为现代室内空间打造的造型散热器",
    column: "经典钢制柱式，适配多种供暖系统",
    towel: "浴室供暖与毛巾烘干两用",
    bimetal: "铜管穿铝翅片结构，适用于水暖系统",
    panel: "钢制板式，用途广泛、安装简便",
  },
  en: {
    designer: "Sculptural radiators made for modern interiors",
    column: "Classic steel tubular columns for many heating systems",
    towel: "Bathroom heating and towel drying in one",
    bimetal: "Copper tube with aluminium fins for water heating",
    panel: "Versatile steel panels that are easy to install",
  },
  ru: {
    designer: "Дизайнерские радиаторы для современных интерьеров",
    column: "Классические стальные трубчатые радиаторы для разных систем",
    towel: "Обогрев ванной и сушка полотенец в одном",
    bimetal: "Медная труба и алюминиевое оребрение для водяного отопления",
    panel: "Универсальные стальные панели с простым монтажом",
  },
  es: {
    designer: "Radiadores escultóricos para interiores modernos",
    column: "Columnas tubulares de acero clásicas para diversas instalaciones",
    towel: "Calefacción del baño y secado de toallas en uno",
    bimetal: "Tubo de cobre con aletas de aluminio para calefacción por agua",
    panel: "Paneles de acero versátiles y fáciles de instalar",
  },
  mn: {
    designer: "Орчин үеийн интерьерт зориулсан загварлаг радиатор",
    column: "Олон төрлийн халаалтын системд тохирох сонгодог ган радиатор",
    towel: "Угаалгын өрөөний халаалт ба алчуур хатаалт нэг дор",
    bimetal: "Зэс хоолой, хөнгөн цагаан сэрвээтэй усан халаалтын радиатор",
    panel: "Олон зориулалттай, суурилуулахад хялбар ган радиатор",
  },
};

/** "N models" label in the listing headings. */
export function modelsCount(n: number, locale: string): string {
  if (locale === "ru") {
    const m10 = n % 10, m100 = n % 100;
    const w = m10 === 1 && m100 !== 11 ? "модель" : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? "модели" : "моделей";
    return `${n} ${w}`;
  }
  if (locale === "mn") return `${n} загвар`;
  if (locale === "es") return `${n} modelos`;
  if (locale === "zh") return `${n} 款`;
  return `${n} models`;
}
