/**
 * Buyer-question product pages (GEO): per-model, per-locale copy that replaces
 * the generic product-page body with a fixed structure whose H2s are phrased
 * as buyer questions: what it is → specifications → sizes → certification →
 * MOQ & container loading → FAQ (+ FAQPage schema).
 *
 * Only models/locales listed here use the buyer layout; every other product
 * page keeps the standard template unchanged.
 *
 * Sources (no invented numbers):
 *  - JD-22K: lib/products.ts, lib/panelSizes.ts, and the product passport
 *    public/assets/passports/jiuding-passport-jd-22k.pdf (Rev 2.8, values per
 *    DoP JD-T22-2026-001: ΔT50/ΔT30 outputs, centre distance H−50, 13 bar
 *    test pressure, DC01 steel, 100–120 µm coating, bracket counts).
 *  - MOQ / container facts: existing blog posts
 *    "minimum-order-quantity-steel-panel-radiators-mixed-container" and
 *    "40hq-container-loading-steel-panel-radiators".
 * Compliance: certifications limited to CE, EN 442 certification, ISO 9001,
 * ISO 14001 (no UKCA for panel radiators, no GOST); no capacity, export-count,
 * patent, area or staff figures; no prices or ratings.
 */

export interface BuyerSection {
  /** H2, phrased as a buyer question. */
  h2: string;
  /** Paragraphs; may contain [text](/path) internal links. */
  paragraphs: string[];
}

export interface BuyerFaq {
  q: string;
  /** May contain [text](/path) internal links (stripped for JSON-LD). */
  a: string;
}

export interface BuyerPage {
  metaTitle: string;
  metaDescription: string;
  h1: string;
  /** Short line under the H1 (model + construction). */
  tagline: string;
  whatItIs: BuyerSection;
  specs: { h2: string; intro?: string; rows: { label: string; value: string }[]; note?: string };
  sizes: BuyerSection;
  certification: BuyerSection & { items: { name: string; text: string }[] };
  moq: BuyerSection;
  faqTitle: string;
  faq: BuyerFaq[];
  relatedTitle: string;
  /** Plain-text description for Product JSON-LD. */
  schemaDescription: string;
  /** Product JSON-LD additionalProperty entries. */
  schemaProperties: { name: string; value: string }[];
}

const jd22k: Record<"en" | "ru", BuyerPage> = {
  en: {
    metaTitle: "Type 22 Steel Panel Radiator – China Factory, EN 442, OEM",
    metaDescription:
      "JD-22K Type 22 steel panel radiator from a Tianjin factory: 363–5196 W (ΔT50), 300–900 mm high, 100 mm deep, 10 bar. CE, EN 442 certification. Wholesale & OEM.",
    h1: "Type 22 Steel Panel Radiator – China Factory, EN 442 Certification, OEM",
    tagline: "JD-22K · Type 22 (double panel, double convector)",
    whatItIs: {
      h2: "What is a Type 22 steel panel radiator?",
      paragraphs: [
        "A Type 22 steel panel radiator has two water-carrying steel panels with two rows of convector fins between them, which gives more heat output than Type 11 or Type 21 at the same height and length. The JD-22K is our Type 22 model: 100 mm deep, 300–900 mm high and 300–2400 mm long, with a heat output of 363–5196 W at ΔT 50 °C to EN 442.",
        "It is made by Tianjin Jiuding Yangguang HVAC Co., Ltd. (JIUDING), a family-run radiator manufacturer in Tianjin, China, since 2002, and supplied wholesale and as OEM / private label to distributors, installers and developers in Europe, Russia and Central Asia.",
      ],
    },
    specs: {
      h2: "What are the JD-22K technical specifications?",
      rows: [
        { label: "Model", value: "JD-22K" },
        { label: "Panel type", value: "Type 22 — 2 panels + 2 convectors" },
        { label: "Heights", value: "300 / 400 / 500 / 600 / 700 / 900 mm" },
        { label: "Lengths", value: "300–2400 mm (custom lengths on request)" },
        { label: "Depth", value: "100 mm" },
        { label: "Centre distance", value: "250 / 350 / 450 / 550 / 650 / 850 mm (height − 50 mm)" },
        { label: "Heat output, ΔT 50 °C (EN 442)", value: "363–5196 W" },
        { label: "Heat output, ΔT 30 °C", value: "186–2668 W" },
        { label: "Working pressure", value: "10 bar (1.0 MPa)" },
        { label: "Test pressure", value: "13 bar (1.3 MPa), factory pressure-tested" },
        { label: "Waterway wall thickness (before coating)", value: "min. 1.1 mm (1.2 mm on request)" },
        { label: "Convector steel", value: "0.35 mm" },
        { label: "Steel grade", value: "Cold-rolled low-carbon steel DC01 (EN 10130 / EN 10131)" },
        { label: "Coating", value: "Powder coated, 100–120 µm" },
        { label: "Standard colour", value: "White RAL 9016; other RAL colours on request" },
        { label: "Connections", value: "Side or bottom entry" },
        { label: "Mounting", value: "Wall brackets: 2 up to 1400 mm length, 3 for 1600–2400 mm; floor stands optional" },
      ],
      note: "Source: JD-22K product passport (EN 442 values as declared in the Declaration of Performance; water content is an estimate — see table note). Exact specifications are confirmed per order.",
    },
    sizes: {
      h2: "Which JD-22K sizes are available?",
      paragraphs: [
        "Standard heights are 300, 400, 500, 600, 700 and 900 mm; standard lengths run from 400 to 2400 mm (from 300 mm at 500 and 600 mm height), all with a 100 mm depth. The table below lists heat output for every standard size, plus weight and water content for the 300–700 mm heights (900 mm figures are still being confirmed). Other lengths and heights can be made to order.",
      ],
    },
    certification: {
      h2: "Which certifications does the JD-22K have?",
      paragraphs: [
        "Copies of the certificates are available on request; the JD-22K product passport is in the downloads below. See also our [credentials page](/en/credentials).",
      ],
      items: [
        { name: "CE", text: "CE marking for the EU market." },
        { name: "EN 442 certification", text: "Heat output rated to EN 442 (ΔT 50 °C and ΔT 30 °C values as declared)." },
        { name: "ISO 9001", text: "Quality management system." },
        { name: "ISO 14001", text: "Environmental management system." },
      ],
    },
    moq: {
      h2: "What is the MOQ, and how is the JD-22K shipped?",
      paragraphs: [
        "Our MOQ starts from 50 units per order, counted across the whole order rather than per model. The JD-22K can be combined with Type 11, 21 and 33 in one order, in the heights and lengths your market uses; full-container and LCL orders are both welcome. See our [FAQ on MOQ and mixed containers](/en/faq#moq).",
        "Send us your model and size list with quantities and your destination port, and we will prepare a loading plan for a 40HQ or 20GP before you confirm the order. Samples can be ordered before a bulk order. More detail: [MOQ and mixed containers](/en/blog/minimum-order-quantity-steel-panel-radiators-mixed-container) and [how many panel radiators fit in a 40HQ](/en/blog/40hq-container-loading-steel-panel-radiators).",
      ],
    },
    faqTitle: "Type 22 radiator FAQ for importers and distributors",
    faq: [
      {
        q: "What is the difference between Type 21, Type 22 and Type 33 panel radiators?",
        a: "The number is panels + convector rows. Type 21 has 2 panels and 1 convector (67 mm deep), Type 22 has 2 panels and 2 convectors (100 mm deep), Type 33 has 3 panels and 3 convectors (160 mm deep). At 600 × 1000 mm our models give 1265 W (JD-21K), 1614 W (JD-22K) and 2285 W (JD-33K) at ΔT 50 °C. See the [JD-21K](/en/products/jd-21k) and [JD-33K](/en/products/jd-33k).",
      },
      {
        q: "What heat output does a 600 × 1000 mm JD-22K give?",
        a: "1614 W at ΔT 50 °C and 830 W at ΔT 30 °C (values as declared for EN 442). The full size table above lists ΔT 50 °C output for every standard size.",
      },
      {
        q: "What is the working pressure and test pressure of the JD-22K?",
        a: "Working pressure is 10 bar (1.0 MPa); the radiators are factory pressure-tested at 13 bar (1.3 MPa). The JD-22K is designed for hot-water heating systems and is not suitable for steam.",
      },
      {
        q: "Can you produce the JD-22K under our own brand (OEM)?",
        a: "Yes. OEM / ODM options include custom lengths and heights, RAL colours, private-label marking and branded packaging. See [OEM/ODM radiator sourcing from China](/en/blog/oem-odm-custom-radiator-sourcing-china).",
      },
      {
        q: "What is the minimum order quantity for Type 22 radiators?",
        a: "50 units per order, counted across the whole order rather than per model. You can mix Type 11, 21, 22 and 33 and different sizes in one order, full container or LCL. Send your size list and destination port for a loading plan.",
      },
      {
        q: "Which certificates does JIUDING hold for panel radiators?",
        a: "CE, EN 442 certification, ISO 9001 and ISO 14001. Copies are available on request; the JD-22K product passport can be downloaded on this page.",
      },
    ],
    relatedTitle: "Other steel panel radiators",
    schemaDescription:
      "Type 22 steel panel radiator (2 panels + 2 convectors), 100 mm deep, heights 300–900 mm, lengths 300–2400 mm, heat output 363–5196 W at ΔT 50 °C (EN 442), working pressure 10 bar, test pressure 13 bar, powder-coated White RAL 9016. Manufactured by Tianjin Jiuding Yangguang HVAC Co., Ltd.; wholesale and OEM.",
    schemaProperties: [
      { name: "Panel type", value: "Type 22 (2 panels + 2 convectors)" },
      { name: "Heights", value: "300 / 400 / 500 / 600 / 700 / 900 mm" },
      { name: "Lengths", value: "300–2400 mm" },
      { name: "Depth", value: "100 mm" },
      { name: "Heat output ΔT 50 °C (EN 442)", value: "363–5196 W" },
      { name: "Heat output ΔT 30 °C", value: "186–2668 W" },
      { name: "Working pressure", value: "10 bar (1.0 MPa)" },
      { name: "Test pressure", value: "13 bar (1.3 MPa)" },
      { name: "Standard colour", value: "White RAL 9016" },
    ],
  },
  ru: {
    metaTitle: "Стальной панельный радиатор тип 22 — завод в Китае, опт, OEM",
    metaDescription:
      "JD-22K — стальной панельный радиатор тип 22 от завода в Тяньцзине: 363–5196 Вт (ΔT50), высота 300–900 мм, глубина 100 мм, 1,0 МПа (10 бар). CE, сертификат EN 442. Опт и OEM.",
    h1: "Стальной панельный радиатор тип 22 — завод в Китае, опт, OEM",
    tagline: "JD-22K · тип 22 (две панели, два конвектора)",
    whatItIs: {
      h2: "Что такое стальной панельный радиатор тип 22?",
      paragraphs: [
        "Панельный радиатор тип 22 — это две стальные водяные панели и два ряда конвекционного оребрения между ними. При той же высоте и длине он отдаёт больше тепла, чем тип 11 и тип 21. JD-22K — наша модель типа 22: глубина 100 мм, высота 300–900 мм, длина 300–2400 мм, теплоотдача 363–5196 Вт при ΔT 50 °C по EN 442.",
        "Производитель — Tianjin Jiuding Yangguang HVAC Co., Ltd. (JIUDING), семейный завод радиаторов в Тяньцзине (Китай), работающий с 2002 года. Поставляем оптом и по OEM под собственной маркой дистрибьюторам, монтажным организациям и застройщикам в Европе, России и Центральной Азии.",
      ],
    },
    specs: {
      h2: "Какие технические характеристики у JD-22K?",
      rows: [
        { label: "Модель", value: "JD-22K" },
        { label: "Тип", value: "Тип 22 — 2 панели + 2 конвектора" },
        { label: "Высота", value: "300 / 400 / 500 / 600 / 700 / 900 мм" },
        { label: "Длина", value: "300–2400 мм (нестандартные длины — под заказ)" },
        { label: "Глубина", value: "100 мм" },
        { label: "Межосевое расстояние", value: "250 / 350 / 450 / 550 / 650 / 850 мм (высота − 50 мм)" },
        { label: "Теплоотдача при ΔT 50 °C (EN 442)", value: "363–5196 Вт" },
        { label: "Теплоотдача при ΔT 30 °C", value: "186–2668 Вт" },
        { label: "Рабочее давление", value: "1,0 МПа (10 бар)" },
        { label: "Испытательное давление", value: "1,3 МПа (13 бар), заводская опрессовка" },
        { label: "Толщина стенки водяного канала (до покраски)", value: "мин. 1,1 мм (1,2 мм — по запросу)" },
        { label: "Сталь оребрения", value: "0,35 мм" },
        { label: "Марка стали", value: "Холоднокатаная низкоуглеродистая сталь DC01 (EN 10130 / EN 10131)" },
        { label: "Покрытие", value: "Порошковая окраска, 100–120 мкм" },
        { label: "Стандартный цвет", value: "Белый RAL 9016; другие цвета RAL — под заказ" },
        { label: "Подключение", value: "Боковое или нижнее" },
        { label: "Монтаж", value: "Настенные кронштейны: 2 шт. при длине до 1400 мм, 3 шт. при 1600–2400 мм; напольные стойки — опционально" },
      ],
      note: "Источник: паспорт изделия JD-22K (значения по EN 442 — согласно декларации характеристик; объём воды — расчётная оценка, см. примечание к таблице). Точные параметры подтверждаются под каждый заказ.",
    },
    sizes: {
      h2: "Какие размеры JD-22K есть в линейке?",
      paragraphs: [
        "Стандартные высоты — 300, 400, 500, 600, 700 и 900 мм; длины — от 400 до 2400 мм (при высоте 500 и 600 мм — от 300 мм), глубина у всех размеров 100 мм. В таблице ниже — теплоотдача по каждому типоразмеру, а также вес и объём воды для высот 300–700 мм (данные для 900 мм уточняются). Другие длины и высоты изготавливаем под заказ.",
      ],
    },
    certification: {
      h2: "Какие сертификаты есть у JD-22K?",
      paragraphs: [
        "Имеются сертификаты CE / EN 442, ISO 9001 / ISO 14001. Копии сертификатов — по запросу; паспорт изделия JD-22K — в разделе загрузок ниже. См. также страницу [«Сертификаты»](/ru/credentials).",
      ],
      items: [
        { name: "CE", text: "Маркировка CE для рынка ЕС." },
        { name: "Сертификат EN 442", text: "Теплоотдача по EN 442 (значения при ΔT 50 °C и ΔT 30 °C — согласно декларации)." },
        { name: "ISO 9001", text: "Система менеджмента качества." },
        { name: "ISO 14001", text: "Система экологического менеджмента." },
      ],
    },
    moq: {
      h2: "Какой минимальный заказ и как отгружается JD-22K?",
      paragraphs: [
        "Минимальный заказ — от 50 штук, причём считается весь заказ целиком, а не каждая модель отдельно. JD-22K можно сочетать в одном заказе с типами 11, 21 и 33 — в тех высотах и длинах, которые востребованы на вашем рынке; принимаем как полный контейнер, так и сборный груз (LCL). См. также [FAQ о минимальном заказе и сборных контейнерах](/ru/faq#moq).",
        "Пришлите спецификацию (модели, размеры, количество) и порт назначения — до подтверждения заказа подготовим схему загрузки 40HQ или 20GP. Перед оптовой партией можно заказать образцы. Подробнее: [минимальный заказ и сборный контейнер](/ru/blog/minimum-order-quantity-steel-panel-radiators-mixed-container) и [сколько панельных радиаторов помещается в 40HQ](/ru/blog/40hq-container-loading-steel-panel-radiators).",
      ],
    },
    faqTitle: "Вопросы оптовых покупателей о радиаторе тип 22",
    faq: [
      {
        q: "Чем отличаются панельные радиаторы тип 21, тип 22 и тип 33?",
        a: "Цифры обозначают количество панелей и рядов оребрения. Тип 21 — 2 панели и 1 конвектор (глубина 67 мм), тип 22 — 2 панели и 2 конвектора (100 мм), тип 33 — 3 панели и 3 конвектора (160 мм). При размере 600 × 1000 мм наши модели дают 1265 Вт (JD-21K), 1614 Вт (JD-22K) и 2285 Вт (JD-33K) при ΔT 50 °C. См. [JD-21K](/ru/products/jd-21k) и [JD-33K](/ru/products/jd-33k).",
      },
      {
        q: "Какая теплоотдача у JD-22K размером 600 × 1000 мм?",
        a: "1614 Вт при ΔT 50 °C и 830 Вт при ΔT 30 °C (заявленные значения по EN 442). Теплоотдача при ΔT 50 °C для всех стандартных размеров — в таблице выше.",
      },
      {
        q: "Какое рабочее и испытательное давление у JD-22K?",
        a: "Рабочее давление — 1,0 МПа (10 бар), заводская опрессовка — 1,3 МПа (13 бар). Радиатор предназначен для водяных систем отопления, для паровых систем не подходит.",
      },
      {
        q: "Можно ли заказать JD-22K под своей торговой маркой (OEM)?",
        a: "Да. По OEM/ODM возможны нестандартные длины и высоты, окраска по RAL, маркировка вашим брендом и фирменная упаковка. Подробнее — в статье [«OEM/ODM-радиаторы из Китая»](/ru/blog/oem-odm-custom-radiator-sourcing-china).",
      },
      {
        q: "Какой минимальный заказ радиаторов тип 22?",
        a: "От 50 штук на заказ — считается весь заказ целиком, а не каждая модель. В одном заказе можно сочетать типы 11, 21, 22 и 33 разных размеров, полным контейнером или сборным грузом (LCL). Пришлите спецификацию и порт назначения, и мы рассчитаем загрузку.",
      },
      {
        q: "Какие сертификаты есть у JIUDING на панельные радиаторы?",
        a: "Имеются сертификаты CE / EN 442, ISO 9001 / ISO 14001. Документы — по запросу; паспорт изделия JD-22K можно скачать на этой странице.",
      },
    ],
    relatedTitle: "Другие стальные панельные радиаторы",
    schemaDescription:
      "Стальной панельный радиатор тип 22 (2 панели + 2 конвектора), глубина 100 мм, высота 300–900 мм, длина 300–2400 мм, теплоотдача 363–5196 Вт при ΔT 50 °C (EN 442), рабочее давление 1,0 МПа (10 бар), испытательное 1,3 МПа (13 бар), порошковая окраска, белый RAL 9016. Производитель — Tianjin Jiuding Yangguang HVAC Co., Ltd.; опт и OEM.",
    schemaProperties: [
      { name: "Тип", value: "Тип 22 (2 панели + 2 конвектора)" },
      { name: "Высота", value: "300 / 400 / 500 / 600 / 700 / 900 мм" },
      { name: "Длина", value: "300–2400 мм" },
      { name: "Глубина", value: "100 мм" },
      { name: "Теплоотдача при ΔT 50 °C (EN 442)", value: "363–5196 Вт" },
      { name: "Теплоотдача при ΔT 30 °C", value: "186–2668 Вт" },
      { name: "Рабочее давление", value: "1,0 МПа (10 бар)" },
      { name: "Испытательное давление", value: "1,3 МПа (13 бар)" },
      { name: "Стандартный цвет", value: "Белый RAL 9016" },
    ],
  },
};

const buyerPages: Record<string, Partial<Record<string, BuyerPage>>> = {
  "jd-22k": jd22k,
};

export function getBuyerPage(slug: string, locale: string): BuyerPage | null {
  return buyerPages[slug]?.[locale] ?? null;
}

/** Strip [text](/path) link markup for plain-text uses (JSON-LD). */
export function stripLinks(text: string): string {
  return text.replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1");
}
