/**
 * Native-language body copy for product detail pages (ru / mn / es / zh).
 *
 * Yandex Webmaster flagged product pages as «Малоценная или маловостребованная
 * страница»: 26 of 35 models had hand-written descriptions only in zh/en, so
 * the ru/mn/es pages fell back to an English paragraph inside an otherwise
 * Russian/Mongolian/Spanish page, and every page shared the same template
 * text. This module:
 *  - builds a native description for models without one in that locale, from
 *    the model's own spec data plus a per-model design note (`modelTraits`);
 *  - adds a per-model "applications" paragraph, a wholesale / OEM note and
 *    related-model links for all non-English locales.
 *
 * Facts used: only the spec values in lib/products.ts and the company facts
 * already on the site (family-run since 2002; markets Europe / Russia /
 * Central Asia; OEM/ODM). No capacity, export-volume, price, patent or
 * plating claims; chrome finishes are deliberately not mentioned here.
 */
import { products, testPressureFrom, heatedAreaFrom, getLocalizedSubtitle, type Product } from "./products";

type L = "ru" | "mn" | "es" | "zh";
const LOCALES: L[] = ["ru", "mn", "es", "zh"];

/** One-sentence design note per model (shape / build / what sets it apart). */
const modelTraits: Record<string, Partial<Record<L, string>>> = {
  "jd25y": {
    ru: "Тонкие вертикальные трубы Φ25 Y-образного профиля на коллекторе Φ35 образуют частый, лёгкий ритм линий; радиатор монтируется как вертикально, так и горизонтально.",
    mn: "Φ35 коллекторт гагнасан нарийн Φ25 Y хэлбэрийн босоо хоолойнууд нягт, хөнгөн шугаман хээ үүсгэнэ; босоо болон хэвтээ байдлаар суурилуулж болно.",
    es: "Sus finos tubos verticales de Φ25 con perfil en Y, soldados a un colector de Φ35, dibujan un ritmo de líneas denso y ligero; admite montaje vertical u horizontal.",
  },
  "jd25-28": {
    ru: "Часто поставленные прямоугольные трубы 25×28 мм на коллекторах Φ35 дают широкий низкий силуэт — аккуратную полосу под окном, а в высоких исполнениях — заметный акцент на стене.",
    mn: "Φ35 коллекторт гагнасан 25×28 мм тэгш өнцөгт хоолойнууд нягт байрлаж, өргөн намхан дүрс үүсгэнэ — цонхны доор цэвэрхэн тууз мэт, өндөр хувилбар нь ханан дээр онцлох хэсэг болно.",
    es: "Los tubos rectangulares de 25×28 mm, muy juntos sobre colectores de Φ35, crean una silueta ancha y baja: una banda limpia bajo la ventana o, en las alturas mayores, un acento en la pared.",
  },
  "jd30f": {
    ru: "Квадратные трубы 30×30 мм на коллекторе Φ35 создают строгий колонный рисунок с чёткими гранями.",
    mn: "Φ35 коллекторт гагнасан 30×30 мм дөрвөлжин хоолой нь тод ирмэгтэй, хатуу шугамтай баганан хээ үүсгэнэ.",
    es: "Los tubos cuadrados de 30×30 mm sobre colector de Φ35 forman un dibujo de columnas sobrio, de aristas marcadas.",
  },
  "jd30-15": {
    ru: "Плоские трубы 30×15 мм на коллекторе Φ35 — один из самых тонких профилей серии: радиатор почти не выступает от стены.",
    mn: "Φ35 коллекторт гагнасан 30×15 мм хавтгай хоолой нь цувралын хамгийн нимгэн профилийн нэг тул радиатор хананаас бараг цухуйхгүй.",
    es: "Los tubos planos de 30×15 mm sobre colector de Φ35 son uno de los perfiles más finos de la serie: el radiador apenas sobresale de la pared.",
  },
  "jd40-12l": {
    ru: "Плоские трубы 40×12 мм с L-образными концами установлены с малым шагом и читаются почти как сплошная плоскость; модель выпускается только в высоких исполнениях.",
    mn: "L хэлбэрийн үзүүртэй 40×12 мм хавтгай хоолойг ойрхон байрлуулсан тул нүүр тал нь бараг цул хавтан мэт харагдана; зөвхөн өндөр хувилбараар хийгдэнэ.",
    es: "Los tubos planos de 40×12 mm con extremos en L, montados con paso reducido, se leen casi como una superficie continua; el modelo solo se fabrica en alturas grandes.",
  },
  "jd40-15": {
    ru: "Плоские трубы 40×15 мм на коллекторе Φ35 образуют широкую ровную лицевую поверхность; у модели самый широкий выбор высот в серии — вплоть до 2000 мм.",
    mn: "Φ35 коллекторт гагнасан 40×15 мм хавтгай хоолой нь өргөн, тэгш нүүр хэсэг үүсгэнэ; цувралдаа өндрийн сонголт хамгийн олонтой — 2000 мм хүртэл.",
    es: "Los tubos planos de 40×15 mm sobre colector de Φ35 forman un frontal amplio y liso; es el modelo con más alturas de la serie, hasta 2000 mm.",
  },
  "jd40": {
    ru: "Круглые трубы Φ40 на коллекторе Φ35 — классический трубчатый рисунок, одинаково уместный в минималистичном и в скандинавском интерьере.",
    mn: "Φ35 коллекторт гагнасан Φ40 дугуй хоолой нь сонгодог хоолойт хээтэй тул минимал болон скандинав хэв маягийн аль алинд нь зохицно.",
    es: "Los tubos redondos de Φ40 sobre colector de Φ35 ofrecen el dibujo tubular clásico, igual de acertado en un interior minimalista que en uno de estilo nórdico.",
  },
  "jd50-25jz": {
    ru: "Широкие овальные трубы 50×25 мм на коллекторе Φ35 собраны только в однорядном исполнении: радиатор остаётся неглубоким, но выразительным — например, в ванной комнате или спальне.",
    mn: "Φ35 коллекторт гагнасан 50×25 мм өргөн зууван хоолойтой, зөвхөн нэг эгнээт хувилбартай тул нимгэн хэрнээ тод харагдана — угаалгын өрөө, унтлагын өрөөнд тохиромжтой.",
    es: "Los anchos tubos ovalados de 50×25 mm sobre colector de Φ35 se fabrican solo en versión de una fila: un radiador de poco fondo pero con mucha presencia, por ejemplo en el baño o el dormitorio.",
  },
  "jd50-25": {
    ru: "Овальные трубы 50×25 мм на коллекторе Φ35 дают широкую плоскую лицевую поверхность; одно- или двухрядное исполнение, вертикальный или горизонтальный монтаж.",
    mn: "Φ35 коллекторт гагнасан 50×25 мм зууван хоолой нь өргөн, хавтгай нүүр хэсэгтэй; нэг эсвэл хоёр эгнээт, босоо эсвэл хэвтээ суурилуулалттай.",
    es: "Los tubos ovalados de 50×25 mm sobre colector de Φ35 forman un frontal ancho y plano; versión de una o dos filas, montaje vertical u horizontal.",
  },
  "jd50f": {
    ru: "Круглые трубы Φ50 на коллекторе Φ35 — классическая «полнотелая» форма: круглый профиль отдаёт тепло во все стороны и равномерно прогревает помещение.",
    mn: "Φ35 коллекторт гагнасан Φ50 дугуй хоолой нь сонгодог бүдүүн хэлбэртэй; дугуй профиль дулааныг бүх зүг рүү тарааж, өрөөг жигд халаана.",
    es: "Los tubos redondos de Φ50 sobre colector de Φ35 dan la forma clásica y rotunda; el perfil redondo cede el calor en todas direcciones y calienta la estancia de forma uniforme.",
  },
  "jd50y": {
    ru: "Профилированные трубы Φ50 Y-образного сечения на коллекторе Φ35 образуют на лицевой стороне многослойный рельеф из дуг, а сбоку радиатор остаётся тонким.",
    mn: "Φ35 коллекторт гагнасан Y огтлолтой Φ50 профиль хоолой нь нүүр талдаа давхар нумархаг хээ үүсгэж, хажуу талаасаа нимгэн хэвээр үлдэнэ.",
    es: "Los tubos perfilados de Φ50 con sección en Y, sobre colector de Φ35, crean en el frontal un relieve de arcos superpuestos, mientras el perfil lateral sigue siendo esbelto.",
  },
  "jd60-15": {
    ru: "Плоско-овальные трубы 60×15 мм стоят плотно и спереди выглядят почти как цельная панель, сохраняя циркуляцию трубчатого радиатора; ставится вертикальной колонной или горизонтально под окном.",
    mn: "60×15 мм хавтгай зууван хоолойнууд нягт байрласан тул урдаас бараг цул хавтан мэт харагдах ч хоолойт радиаторын эргэлтийг хадгална; босоо багана эсвэл цонхны доор хэвтээгээр суурилуулна.",
    es: "Los tubos ovalados planos de 60×15 mm, muy juntos, parecen de frente casi un panel continuo sin perder la circulación de un radiador tubular; como columna vertical o en horizontal bajo la ventana.",
  },
  "jd60-30": {
    ru: "Глубокие овальные трубы 60×30 мм — вдвое глубже, чем у JD60/15: больше объём теплоносителя и площадь нагрева, а теплоотдача — одна из самых высоких в сварной серии.",
    mn: "60×30 мм гүн зууван хоолой нь JD60/15-аас хоёр дахин гүн тул усны багтаамж, халаах гадаргуу нэмэгдэж, дулааны гарц нь гагнасан цувралдаа хамгийн өндрийн нэг болдог.",
    es: "Los tubos ovalados profundos de 60×30 mm duplican el fondo del JD60/15: más volumen de agua y más superficie emisora, con una de las potencias más altas de la serie soldada.",
  },
  "jd68-12": {
    ru: "Плоские трубы 68×12 мм на коллекторе Φ35 дают чёткий, архитектурный рисунок с узкими тенями между трубами.",
    mn: "Φ35 коллекторт гагнасан 68×12 мм хавтгай хоолой нь тод, архитектурын шугамтай дүрс үүсгэнэ.",
    es: "Los tubos planos de 68×12 mm sobre colector de Φ35 dan un dibujo nítido y arquitectónico.",
  },
  "jd70-15": {
    ru: "Широкие плоские трубы 70×15 мм на коллекторе Φ35 — самый широкий трубный профиль среди дизайн-радиаторов JIUDING и выразительная вертикаль на стене.",
    mn: "Φ35 коллекторт гагнасан 70×15 мм өргөн хавтгай хоолой нь JIUDING-ийн дизайн радиаторуудаас хамгийн өргөн профиль бөгөөд ханан дээр тод босоо шугам үүсгэнэ.",
    es: "Los anchos tubos planos de 70×15 mm sobre colector de Φ35 son el perfil de tubo más ancho de los radiadores de diseño JIUDING: una vertical rotunda en la pared.",
  },
  "jdsc": {
    ru: "Декоративный колонный радиатор с S-образным силуэтом выходит из плоскости стены и превращает отопительный прибор в элемент интерьера.",
    mn: "S хэлбэрийн муруй дүрстэй чимэглэлийн баганан радиатор нь хананы хавтгайгаас ялгарч, халаалтын хэрэгслийг интерьерийн нэг хэсэг болгоно.",
    es: "Columna decorativa con silueta en S que rompe el plano de la pared y convierte el emisor en un elemento del interior.",
  },
  "jdgz2": {
    ru: "Двухколонный стальной радиатор: секции из холоднокатаной стали сварены между собой, а мощность подбирается количеством секций.",
    mn: "Хоёр баганат ган радиатор: хүйтэн цувисан ган секцүүдийг хооронд нь гагнасан бөгөөд хүчин чадлыг секцийн тоогоор тохируулна.",
    es: "Radiador de acero de dos columnas: secciones de acero laminado en frío soldadas entre sí; la potencia se ajusta con el número de elementos.",
  },
  "jdgz3": {
    ru: "Три ряда круглых труб в каждой секции дают большую площадь нагрева при умеренной глубине; мощность подбирается количеством секций.",
    mn: "Секц бүрт гурван эгнээ дугуй хоолой байдаг тул дунд зэргийн зузаантай хэрнээ халаах гадаргуу их; хүчин чадлыг секцийн тоогоор тохируулна.",
    es: "Tres filas de tubos redondos por elemento aportan más superficie emisora con un fondo moderado; la potencia se ajusta con el número de elementos.",
  },
  "jdgz4": {
    ru: "Четыре ряда круглых труб в секции — самая глубокая и мощная конфигурация колонной серии; количество секций выбирается свободно.",
    mn: "Секц бүрт дөрвөн эгнээ дугуй хоолой — баганат цувралын хамгийн зузаан, хамгийн их дулаан өгөх бүтэц; секцийн тоог чөлөөтэй сонгоно.",
    es: "Cuatro filas de tubos redondos por elemento: la configuración más profunda y potente de la serie de columnas; el número de elementos se elige libremente.",
  },
  "jd75-75tl": {
    ru: "Сечение 75×75 мм — самый компактный вариант серии.",
    mn: "75×75 мм огтлол нь цувралын хамгийн авсаархан хувилбар.",
    es: "La sección de 75×75 mm es la versión más compacta de la serie.",
  },
  "jd80-80": {
    ru: "Сечение 80×80 мм — универсальный средний вариант серии; алюминий снижает общий вес прибора.",
    mn: "80×80 мм огтлол нь цувралын дунд хэмжээний түгээмэл хувилбар; хөнгөн цагаан нь нийт жинг бууруулна.",
    es: "La sección de 80×80 mm es la opción intermedia y versátil de la serie; el aluminio reduce el peso total.",
  },
  "jd132-60tl": {
    ru: "Широкое сечение 132×60 мм даёт самую большую поверхность теплообмена в серии — для просторных помещений с высокой теплопотребностью.",
    mn: "132×60 мм өргөн огтлол нь цувралдаа дулаан солилцооны хамгийн том гадаргуутай тул дулааны хэрэгцээ өндөр, том өрөөнд зориулагдсан.",
    es: "La amplia sección de 132×60 mm ofrece la mayor superficie de intercambio de la serie, para estancias amplias con gran demanda térmica.",
  },
  "jd30slf": {
    ru: "Лесенка из плоских труб Φ30: полотенца удобно развешивать, а прибор одновременно обогревает ванную комнату.",
    mn: "Φ30 хавтгай хоолойгоор хийсэн шат хэлбэрийн бүтэцтэй: алчуур өлгөхөд эвтэйхэн бөгөөд угаалгын өрөөг зэрэг халаана.",
    es: "Escalera de tubos planos de Φ30: cómoda para colgar toallas mientras calienta el baño.",
  },
  "jdwy-c": {
    ru: "Изогнутые по дуге круглые трубы Φ25 дают мягкий, плавный силуэт; прибор сушит полотенца и обогревает ванную.",
    mn: "Нумлан нугалсан Φ25 дугуй хоолой нь зөөлөн, уян дүрс үүсгэнэ; алчуур хатааж, угаалгын өрөөг халаана.",
    es: "Los tubos redondos de Φ25 curvados en arco dibujan una silueta suave; seca las toallas y calienta el baño.",
  },
  "jdwy-s": {
    ru: "Прямые круглые трубы Φ25 собраны в строгую вертикальную лесенку — классический полотенцесушитель, который одновременно служит радиатором ванной.",
    mn: "Шулуун Φ25 дугуй хоолойг босоо шат хэлбэрээр угсарсан сонгодог алчуур хатаагч бөгөөд угаалгын өрөөний радиаторын үүргийг давхар гүйцэтгэнэ.",
    es: "Tubos redondos rectos de Φ25 montados en una escalera vertical sobria: el toallero clásico que también hace de radiador del baño.",
  },
  "jd60-15df": {
    ru: "Широкие плоские трубы 60×15 мм уложены горизонтально одна над другой и образуют выразительные линии — центр композиции ванной комнаты; каждая перекладина даёт широкую поверхность для полотенца.",
    mn: "60×15 мм өргөн хавтгай хоолойг хэвтээгээр давхарлан байрлуулсан нь тод шугам үүсгэж, угаалгын өрөөний гол чимэглэл болно; хөндлөвч бүр алчуур өлгөх өргөн гадаргуутай.",
    es: "Los anchos tubos planos de 60×15 mm, apilados en horizontal, crean líneas marcadas que centran la composición del baño; cada travesaño ofrece una amplia superficie para la toalla.",
  },
};

// ---------------------------------------------------------------- helpers

function nums(s: string): number[] {
  return (s.match(/\d+(?:\.\d+)?/g) || []).map(Number);
}

function joinList(items: string[], locale: L): string {
  if (items.length <= 1) return items.join("");
  const last = items[items.length - 1];
  const head = items.slice(0, -1);
  const and = { ru: " и ", mn: ", ", es: " y ", zh: "、" }[locale];
  return head.join(locale === "zh" ? "、" : ", ") + and + last;
}

function heightsText(p: Product, locale: L): string {
  const hs = nums(p.specs.heights).map(String);
  const unit = locale === "ru" || locale === "mn" ? "мм" : "mm";
  return `${joinList(hs, locale)} ${unit}`;
}

function heat(p: Product) {
  const [min, max] = nums(p.specs.heatRange);
  return { min, max, perSection: /Per section/.test(p.specs.heatRange) };
}

function wattUnit(locale: L): string {
  return locale === "ru" || locale === "mn" ? "Вт" : "W";
}

function pressureText(raw: string, locale: L): string {
  const [mpa, bar] = nums(raw);
  const m = mpa.toFixed(1);
  if (locale === "ru") return `${m.replace(".", ",")} МПа (${bar} бар)`;
  if (locale === "mn") return `${m} МПа (${bar} бар)`;
  if (locale === "es") return `${m.replace(".", ",")} MPa (${bar} bar)`;
  return `${m} MPa（${bar} bar）`;
}

function colorsText(p: Product, locale: L): string {
  const c = p.specs.colors;
  const full = /Anthracite/.test(c);
  const ral9016 = /RAL 9016/.test(c);
  if (locale === "ru") return full ? "стандартные цвета — белый, антрацит и чёрный, любой цвет RAL под заказ" : ral9016 ? "белый RAL 9016 или любой цвет RAL под заказ" : "белый или любой цвет RAL под заказ";
  if (locale === "mn") return full ? "стандарт өнгө нь цагаан, антрацит, хар; захиалгаар дурын RAL өнгө" : ral9016 ? "цагаан RAL 9016 эсвэл захиалгаар дурын RAL өнгө" : "цагаан эсвэл захиалгаар дурын RAL өнгө";
  if (locale === "es") return full ? "blanco, antracita o negro de serie y cualquier color RAL bajo pedido" : ral9016 ? "blanco RAL 9016 o cualquier color RAL bajo pedido" : "blanco o cualquier color RAL bajo pedido";
  return full ? "标准色白色、烟煤灰、黑色，可按 RAL 色卡定制" : "白色，可按 RAL 色卡定制";
}

function finishText(p: Product, locale: L): string {
  const f = p.specs.finish;
  if (/Reluster/.test(f)) return { ru: "глянцевая, сатиновая или матовая поверхность", mn: "гялгар, хагас гялгар эсвэл матт гадаргуу", es: "acabado brillante, satinado o mate", zh: "亮光、柔光或哑光表面" }[locale];
  if (/Matte/.test(f)) return { ru: "глянцевая или матовая поверхность", mn: "гялгар эсвэл матт гадаргуу", es: "acabado brillante o mate", zh: "亮光或哑光表面" }[locale];
  return { ru: "порошковая окраска", mn: "нунтаг будгаар бүрсэн", es: "pintura en polvo", zh: "粉末喷涂" }[locale];
}

function materialText(p: Product, locale: L): string {
  const m = p.specs.material;
  if (/Copper/.test(m)) return { ru: "медная труба и алюминиевое оребрение", mn: "зэс хоолой, хөнгөн цагаан сэрвээ", es: "tubo de cobre y aletas de aluminio", zh: "铜管 + 铝翅片" }[locale];
  if (/Cold-rolled/.test(m)) return { ru: "холоднокатаная сталь", mn: "хүйтэн цувисан ган", es: "acero laminado en frío", zh: "冷轧钢" }[locale];
  if (/Low-carbon/.test(m)) return { ru: "низкоуглеродистая сталь", mn: "бага нүүрстөрөгчтэй ган", es: "acero bajo en carbono", zh: "低碳钢" }[locale];
  return { ru: "сталь", mn: "ган", es: "acero", zh: "钢" }[locale];
}

const catNoun: Record<L, Record<Product["category"], string>> = {
  ru: { designer: "дизайн-радиатор", column: "стальной трубчатый (колонный) радиатор", towel: "полотенцесушитель", bimetal: "медно-алюминиевый радиатор", panel: "стальной панельный радиатор" },
  mn: { designer: "дизайн радиатор", column: "баганат ган радиатор", towel: "алчуур хатаагч", bimetal: "зэс-хөнгөн цагаан радиатор", panel: "ган хавтан радиатор" },
  es: { designer: "radiador de diseño", column: "radiador tubular de acero", towel: "toallero calefactado", bimetal: "radiador de cobre-aluminio", panel: "radiador de panel de acero" },
  zh: { designer: "设计款散热器", column: "钢制柱式散热器", towel: "毛巾架散热器", bimetal: "铜铝复合散热器", panel: "钢制板式散热器" },
};

// ---------------------------------------------------- generated description

/**
 * Native description for a model that has no hand-written text in this
 * locale (ru / mn / es). Returns "" when not applicable.
 */
export function generatedDescription(p: Product, locale: string): string {
  if (locale !== "ru" && locale !== "mn" && locale !== "es") return "";
  const l: "ru" | "mn" | "es" = locale;
  const trait = modelTraits[p.slug]?.[l] ?? "";
  const h = heat(p);
  const w = wattUnit(l);
  const hr = `${h.min}–${h.max} ${w}`;
  const pr = pressureText(p.specs.pressure, l);
  const tp = testPressureFrom(p.specs.pressure);
  const tpText = tp ? pressureText(tp, l) : "";
  const area = l === "mn" ? heatedAreaFrom(p.specs.heatRange) : null;
  const areaText = area ? area.replace("Per section: ", "").replace("≈ ", "").replace("m²", "м²").replace(/(\d)\.(\d)/g, "$1,$2") : "";
  const bimetalLead = {
    ru: "Медная труба проходит сквозь алюминиевое оребрение: медь быстро передаёт тепло и устойчива к коррозии, а алюминиевые рёбра увеличивают площадь теплообмена.",
    mn: "Зэс хоолой хөнгөн цагаан сэрвээгээр дамжин өнгөрнө: зэс дулааныг хурдан дамжуулж зэврэлтэд тэсвэртэй, хөнгөн цагаан сэрвээ нь дулаан солилцооны талбайг нэмэгдүүлнэ.",
    es: "El tubo de cobre atraviesa las aletas de aluminio: el cobre transmite el calor con rapidez y resiste la corrosión, y las aletas amplían la superficie de intercambio.",
  }[l];
  const lead = p.category === "bimetal" ? `${bimetalLead} ${trait}` : trait;

  if (l === "ru") {
    const out = h.perSection ? `Теплоотдача одной секции — ${hr} при ΔT = 50 °C` : `Теплоотдача — ${hr} при ΔT = 50 °C в зависимости от высоты и длины`;
    return `${p.model} — ${catNoun.ru[p.category]} JIUDING. ${lead} ${out}; высоты ${heightsText(p, l)}. Рабочее давление ${pr}${tpText ? `, испытательное — ${tpText}` : ""}. Материал — ${materialText(p, l)}; ${colorsText(p, l)}; ${finishText(p, l)}.`;
  }
  if (l === "mn") {
    const out = h.perSection ? `Нэг секцийн дулааны гарц ${hr} (ΔT = 50 °C)${areaText ? `, нэг секц ойролцоогоор ${areaText} талбай халаана (150 Вт/м²)` : ""}` : `Дулааны гарц өндөр, уртаасаа хамаарч ${hr} (ΔT = 50 °C)${areaText ? `, ойролцоогоор ${areaText} талбай халаана (150 Вт/м²)` : ""}`;
    return `${p.model} нь JIUDING-ийн ${catNoun.mn[p.category]}. ${lead} ${out}; өндөр ${heightsText(p, l)}. Ажлын даралт ${pr}${tpText ? `, туршилтын даралт ${tpText}` : ""}. Материал: ${materialText(p, l)}; ${colorsText(p, l)}; ${finishText(p, l)}.`;
  }
  const out = h.perSection ? `Potencia por elemento de ${hr} a ΔT = 50 °C` : `Potencia térmica de ${hr} a ΔT = 50 °C según altura y longitud`;
  return `El ${p.model} es un ${catNoun.es[p.category]} de JIUDING. ${lead} ${out}; alturas de ${heightsText(p, l)}. Presión de trabajo ${pr}${tpText ? `, presión de prueba ${tpText}` : ""}. Material: ${materialText(p, l)}; ${colorsText(p, l)}; ${finishText(p, l)}.`;
}

// ------------------------------------------------------- applications / OEM

function applications(p: Product, l: L): string {
  const hs = nums(p.specs.heights);
  const tall = hs.filter((x) => x >= 1500);
  const low = hs.filter((x) => x <= 600);
  const sub = p.subtitle;
  const double = /Double|Double Row/.test(sub);
  const singleOnly = /^Single Panel$/.test(sub);
  const pressureLink = `/${l}/blog/radiator-working-and-test-pressure`;
  const parts: string[] = [];
  const unit = l === "ru" || l === "mn" ? "мм" : "mm";
  const tallT = `${joinList(tall.map(String), l)} ${unit}`;
  const lowT = `${joinList(low.map(String), l)} ${unit}`;

  if (l === "ru") {
    if (p.category === "designer") {
      parts.push(`${p.model} подбирают для гостиных, спален, прихожих и кухонь, а также для офисов, гостиниц, ресторанов и шоурумов — везде, где радиатор остаётся на виду и должен работать на интерьер.`);
      if (tall.length) parts.push(`Высокие исполнения (${tallT}) закрывают простенки и узкие участки стены, где нет места для широкого прибора под окном.`);
      if (low.length) parts.push(`Исполнение ${lowT} ставят под окно вместо обычного радиатора.`);
      if (double) parts.push("Двухрядный вариант даёт больше тепла при той же ширине — для больших комнат и помещений с панорамным остеклением.");
      if (singleOnly) parts.push("Однорядная конструкция неглубокая, поэтому прибор уместен в проходах и небольших помещениях.");
    } else if (p.category === "column") {
      parts.push(`${p.model} применяют в квартирах, школах, детских садах, больницах, административных зданиях и на лестничных клетках. Секционная конструкция позволяет подобрать длину прибора точно под теплопотери комнаты, а высоты от ${hs[0]} до ${hs[hs.length - 1]} мм — от низких подоконных ниш до высоких простенков.`);
    } else if (p.category === "towel") {
      parts.push(`${p.model} устанавливают в ванных комнатах и санузлах квартир и частных домов, в номерах гостиниц, в раздевалках спортивных и фитнес-клубов: прибор сушит полотенца и поддерживает в помещении комфортную температуру.`);
    } else if (p.category === "bimetal") {
      parts.push(`Рабочее давление ${pressureText(p.specs.pressure, l)} рассчитано на системы с повышенным давлением, в том числе на центральное отопление многоэтажных домов. ${p.model} подходит для квартир, офисов и общественных зданий; мощность прибора набирается числом секций.`);
    } else {
      parts.push(`${p.model} подходит для квартир и частных домов с индивидуальным котлом, офисов и коммерческих помещений, а также для объектов жилого строительства и реконструкции.`);
    }
    parts.push(`Перед заказом сверьте рабочее давление прибора с давлением в вашей системе — подробнее в статье «[Рабочее и испытательное давление радиатора](${pressureLink})».`);
    return parts.join(" ");
  }
  if (l === "mn") {
    if (p.category === "designer") {
      parts.push(`${p.model}-ийг зочны өрөө, унтлагын өрөө, үүдний танхим, гал тогоо, мөн оффис, зочид буудал, ресторан, шоурумд сонгодог — радиатор ил харагдаж, интерьерт зохицох ёстой газар бүрд.`);
      if (tall.length) parts.push(`Өндөр хувилбар (${tallT}) нь цонхны доор өргөн радиатор тавих зайгүй нарийн хана, булан хэсэгт тохирно.`);
      if (low.length) parts.push(`${lowT} өндөртэй хувилбарыг энгийн радиаторын оронд цонхны доор суурилуулдаг.`);
      if (double) parts.push("Хоёр эгнээт хувилбар нь ижил өргөнтэй хэрнээ илүү их дулаан өгдөг тул том өрөө, том цонхтой өрөөнд тохиромжтой.");
      if (singleOnly) parts.push("Нэг эгнээт бүтэц нь нимгэн тул коридор, жижиг өрөөнд ч эвтэйхэн.");
    } else if (p.category === "column") {
      parts.push(`${p.model}-ийг орон сууц, сургууль, цэцэрлэг, эмнэлэг, албан байгууллагын барилга, шатны хонгилд ашигладаг. Секцлэсэн бүтэц нь өрөөний дулааны алдагдалд яг тааруулан уртыг сонгох боломж олгоно; өндөр ${hs[0]}–${hs[hs.length - 1]} мм тул цонхны доорх намхан зайнаас өндөр хана хүртэл тохирно.`);
    } else if (p.category === "towel") {
      parts.push(`${p.model}-ийг орон сууц, хувийн байшингийн угаалгын өрөө, ариун цэврийн өрөө, зочид буудлын өрөө, спорт клубын хувцас солих өрөөнд суурилуулдаг: алчуур хатааж, өрөөний температурыг тав тухтай байлгана.`);
    } else if (p.category === "bimetal") {
      parts.push(`${pressureText(p.specs.pressure, l)} ажлын даралт нь даралт өндөртэй систем, тэр дундаа олон давхар байшингийн төвлөрсөн халаалтад зориулагдсан. ${p.model} нь орон сууц, оффис, олон нийтийн барилгад тохиромжтой; хүчин чадлыг секцийн тоогоор тохируулна.`);
    } else {
      parts.push(`${p.model} нь бие даасан зуухтай орон сууц, хувийн байшин, оффис, худалдааны талбай, мөн шинэ барилга болон засварын төсөлд тохиромжтой.`);
    }
    parts.push(`Захиалахын өмнө радиаторын ажлын даралтыг өөрийн системийн даралттай тулгаж шалгаарай — дэлгэрэнгүйг «[Радиаторын ажлын ба туршилтын даралт](${pressureLink})» нийтлэлээс үзнэ үү.`);
    return parts.join(" ");
  }
  if (l === "es") {
    if (p.category === "designer") {
      parts.push(`El ${p.model} se elige para salones, dormitorios, recibidores y cocinas, y también para oficinas, hoteles, restaurantes y showrooms: allí donde el radiador queda a la vista y debe sumar al interiorismo.`);
      if (tall.length) parts.push(`Las alturas grandes (${tallT}) aprovechan paños de pared estrechos donde no cabe un radiador ancho bajo la ventana.`);
      if (low.length) parts.push(`La versión de ${lowT} se instala bajo la ventana en lugar de un radiador convencional.`);
      if (double) parts.push("La versión de dos filas da más calor con el mismo ancho, para estancias grandes o con mucha superficie acristalada.");
      if (singleOnly) parts.push("Al ser de una sola fila tiene poco fondo, por lo que encaja bien en pasillos y estancias pequeñas.");
    } else if (p.category === "column") {
      parts.push(`El ${p.model} se utiliza en viviendas, colegios, escuelas infantiles, hospitales, edificios administrativos y cajas de escalera. La construcción por elementos permite ajustar la longitud a las pérdidas de calor de cada estancia, y las alturas de ${hs[0]} a ${hs[hs.length - 1]} mm cubren desde nichos bajo ventana hasta paños altos.`);
    } else if (p.category === "towel") {
      parts.push(`El ${p.model} se instala en baños y aseos de viviendas, habitaciones de hotel y vestuarios de gimnasios y clubes deportivos: seca las toallas y mantiene una temperatura agradable.`);
    } else if (p.category === "bimetal") {
      parts.push(`Su presión de trabajo de ${pressureText(p.specs.pressure, l)} está pensada para instalaciones con presión elevada, incluida la calefacción central de edificios en altura. El ${p.model} es adecuado para viviendas, oficinas y edificios públicos; la potencia se ajusta con el número de elementos.`);
    } else {
      parts.push(`El ${p.model} es adecuado para viviendas con caldera individual, oficinas y locales comerciales, así como para obra nueva y rehabilitación.`);
    }
    parts.push(`Antes de pedir, compare la presión de trabajo del radiador con la de su instalación; más detalles en el artículo «[Presión de trabajo y de prueba del radiador](${pressureLink})».`);
    return parts.join(" ");
  }
  // zh
  if (p.category === "designer") {
    parts.push(`${p.model} 适用于客厅、卧室、玄关、厨房，以及办公室、酒店、餐厅、展厅等散热器外露、需要与室内设计协调的空间。`);
    if (tall.length) parts.push(`${tallT} 高的竖装款可利用窗间墙、狭窄墙面，解决窗下放不下宽幅散热器的问题。`);
    if (low.length) parts.push(`${lowT} 高的款式可替代普通散热器装在窗下。`);
    if (double) parts.push("双排款在同等宽度下散热量更大，适合大面积房间或大窗户的空间。");
    if (singleOnly) parts.push("单排结构厚度小，走廊和小房间也能轻松安装。");
  } else if (p.category === "column") {
    parts.push(`${p.model} 广泛用于住宅、学校、幼儿园、医院、办公楼及楼梯间。按片组装，可根据房间热负荷精确选定长度；高度 ${hs[0]}–${hs[hs.length - 1]} mm，从窗下矮窗台到高墙面都能覆盖。`);
  } else if (p.category === "towel") {
    parts.push(`${p.model} 适用于住宅卫生间、酒店客房、健身房与体育俱乐部更衣室：既能烘干毛巾，又能保持室内温暖舒适。`);
  } else if (p.category === "bimetal") {
    parts.push(`${pressureText(p.specs.pressure, l)} 的工作压力适用于压力较高的供暖系统，包括高层住宅集中供暖。${p.model} 适合住宅、办公及公共建筑，按片数组合散热量。`);
  } else {
    parts.push(`${p.model} 适用于壁挂炉独立供暖的住宅、别墅、办公及商业空间，以及新建与改造项目。`);
  }
  parts.push(`下单前请核对散热器工作压力与系统压力是否匹配，详见《[散热器工作压力与试验压力](${pressureLink})》。`);
  return parts.join("");
}

function wholesale(p: Product, l: L): string {
  const contact = `/${l}/contact`;
  const oem = `/${l}/blog/oem-odm-custom-radiator-sourcing-china`;
  if (l === "ru") return `${p.model} поставляется оптом дистрибьюторам, торговым и монтажным компаниям, застройщикам в Европе, России и Центральной Азии. По OEM/ODM возможны нестандартные размеры, окраска по RAL, частная марка и брендированная упаковка — подробнее в статье «[OEM/ODM-радиаторы из Китая](${oem})». JIUDING — семейное производство в Тяньцзине, работающее с 2002 года. Для коммерческого предложения укажите в [форме запроса](${contact}) модель, высоты, количество и цвет.`;
  if (l === "mn") return `${p.model}-ийг Европ, Орос, Төв Азийн дистрибьютор, худалдааны болон угсралтын компани, барилгын компаниудад бөөний үнээр нийлүүлдэг. OEM/ODM захиалгаар тусгай хэмжээ, RAL өнгө, хувийн брэнд, брэндтэй савлагаа хийх боломжтой — дэлгэрэнгүйг «[Хятадаас OEM/ODM радиатор захиалах](${oem})» нийтлэлээс үзнэ үү. JIUDING нь 2002 оноос хойш Тяньжинд үйл ажиллагаа явуулж буй гэр бүлийн үйлдвэр. Үнийн санал авахын тулд [хүсэлтийн маягтад](${contact}) загвар, өндөр, тоо хэмжээ, өнгөө бичнэ үү.`;
  if (l === "es") return `El ${p.model} se suministra al por mayor a distribuidores, almacenes de climatización, instaladores y promotoras en Europa, Rusia y Asia Central. En OEM/ODM son posibles medidas especiales, pintura RAL, marca propia y embalaje personalizado; más información en «[Radiadores OEM/ODM desde China](${oem})». JIUDING es un fabricante familiar con sede en Tianjin y en activo desde 2002. Para recibir una oferta, indique en el [formulario de consulta](${contact}) el modelo, las alturas, la cantidad y el color.`;
  return `${p.model} 面向欧洲、俄罗斯及中亚的经销商、贸易商、安装公司和开发商批量供货，支持 OEM/ODM：定制尺寸、RAL 颜色、自有品牌及品牌包装，详见《[OEM/ODM 散热器定制采购](${oem})》。九鼎是 2002 年创立于天津的家族制造企业。如需报价，请在[询盘表单](${contact})中注明型号、高度、数量和颜色。`;
}

const headings: Record<L, { applications: string; wholesale: string; related: string }> = {
  ru: { applications: "Где применяется", wholesale: "Опт и OEM/ODM", related: "Похожие модели" },
  mn: { applications: "Хэрэглээ", wholesale: "Бөөний худалдаа ба OEM/ODM", related: "Төстэй загварууд" },
  es: { applications: "Aplicaciones", wholesale: "Venta al por mayor y OEM/ODM", related: "Modelos relacionados" },
  zh: { applications: "适用场景", wholesale: "批发与 OEM/ODM", related: "相关型号" },
};

/** Same-category models closest in maximum heat output. */
export function relatedProducts(p: Product, count = 4): Product[] {
  const max = heat(p).max;
  return products
    .filter((o) => o.category === p.category && o.slug !== p.slug)
    .sort((a, b) => {
      // Same tube profile first (e.g. JD50/25JZ ↔ JD50/25), then nearest output.
      const sa = a.specs.profile === p.specs.profile ? 0 : 1;
      const sb = b.specs.profile === p.specs.profile ? 0 : 1;
      return sa - sb || Math.abs(heat(a).max - max) - Math.abs(heat(b).max - max);
    })
    .slice(0, count);
}

export interface ProductExtras {
  applicationsTitle: string;
  applications: string;
  wholesaleTitle: string;
  wholesale: string;
  relatedTitle: string;
  related: { slug: string; model: string; subtitle: string; heatRange: string }[];
}

/** Extra native-language body sections for non-English product pages. */
export function getProductExtras(p: Product, locale: string): ProductExtras | null {
  if (!LOCALES.includes(locale as L)) return null;
  const l = locale as L;
  const w = wattUnit(l);
  return {
    applicationsTitle: headings[l].applications,
    applications: applications(p, l),
    wholesaleTitle: headings[l].wholesale,
    wholesale: wholesale(p, l),
    relatedTitle: headings[l].related,
    related: relatedProducts(p).map((o) => {
      const h = heat(o);
      const prefix = h.perSection ? { ru: "на секцию ", mn: "секц тутамд ", es: "por elemento ", zh: "每片 " }[l] : "";
      return { slug: o.slug, model: o.model, subtitle: getLocalizedSubtitle(o.slug, l), heatRange: `${prefix}${h.min}–${h.max} ${w}` };
    }),
  };
}
