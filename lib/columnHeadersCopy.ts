/**
 * "Headers supplied separately" block under the steel column category on the
 * products listing (owner 珊 2026-12-22: 片头也可以单独买, put it on the column
 * page). Facts from the factory's header SKU sheets (50片头详情页/SKU sku01–07):
 * tube 50×25 / 60×30 / 70×30 mm, three header shapes, section width = tube
 * width, section depth per shape; header steel 2.5 mm SPCC. No warranty,
 * coating-layer or capacity claims.
 */
import type { Locale } from "@/lib/i18n";

export type HeaderShape = "round" | "square" | "dingtai";

/** Tube size (mm) → section depth (mm), per header shape. */
export const headerSpecs: Record<HeaderShape, { tube: string; depth: number }[]> = {
  round: [
    { tube: "50×25", depth: 85 },
    { tube: "60×30", depth: 90 },
  ],
  square: [
    { tube: "50×25", depth: 100 },
    { tube: "60×30", depth: 90 },
  ],
  dingtai: [
    { tube: "50×25", depth: 90 },
    { tube: "60×30", depth: 90 },
    { tube: "70×30", depth: 85 },
  ],
};

export const headerShapes: HeaderShape[] = ["round", "square", "dingtai"];

export const headerImages: Record<HeaderShape, string> = {
  round: "/assets/products/headers/round.jpg",
  square: "/assets/products/headers/square.jpg",
  dingtai: "/assets/products/headers/dingtai.jpg",
};

type Copy = {
  title: string;
  lead: string;
  shapes: Record<HeaderShape, string>;
  /** One spec line: tube size + section depth. */
  line: (tube: string, depth: number) => string;
  note: string;
  cta: string;
};

export const columnHeadersCopy: Record<Locale, Copy> = {
  en: {
    title: "Headers supplied separately",
    lead: "Stamped headers for steel tubular radiators, sold on their own to radiator makers and assemblers. Three shapes for 50×25, 60×30 and 70×30 mm tubes; header steel: 2.5 mm SPCC.",
    shapes: { round: "Round header", square: "Square header", dingtai: "Dingtai header" },
    line: (t, d) => `Tube ${t} mm · section depth ${d} mm`,
    note: "Send us the tube size, header shape and quantity and we will reply with a quote.",
    cta: "Request a header quote",
  },
  zh: {
    title: "钢柱片头 · 单独供货",
    lead: "钢制柱式散热器冲压片头可单独供货，面向散热器厂和组装厂。三种头型，适配 50×25、60×30、70×30 mm 管；片头钢材 2.5 mm SPCC。",
    shapes: { round: "圆片头", square: "方片头", dingtai: "鼎泰片头" },
    line: (t, d) => `管 ${t} mm · 单片厚度 ${d} mm`,
    note: "告诉我们管规格、头型和数量，我们回复报价。",
    cta: "询片头报价",
  },
  ru: {
    title: "Коллекторы — отдельная поставка",
    lead: "Штампованные коллекторы для стальных трубчатых радиаторов поставляем отдельно — производителям и сборщикам радиаторов. Три формы под трубу 50×25, 60×30 и 70×30 мм; сталь коллектора — SPCC толщиной 2,5 мм.",
    shapes: { round: "Круглый коллектор", square: "Квадратный коллектор", dingtai: "Коллектор Dingtai" },
    line: (t, d) => `Труба ${t} мм · глубина секции ${d} мм`,
    note: "Укажите размер трубы, форму коллектора и количество — пришлём коммерческое предложение.",
    cta: "Запросить цену на коллекторы",
  },
  mn: {
    title: "Радиаторын толгой тусад нь нийлүүлнэ",
    lead: "Ган хоолойт радиаторын дарж хэвлэсэн толгойг радиатор үйлдвэрлэгч, угсрагчдад тусад нь нийлүүлнэ. 50×25, 60×30, 70×30 мм хоолойд тохирох гурван хэлбэр; толгойн ган — SPCC, зузаан 2.5 мм.",
    shapes: { round: "Дугуй толгой", square: "Дөрвөлжин толгой", dingtai: "Dingtai толгой" },
    line: (t, d) => `Хоолой ${t} мм · секцийн гүн ${d} мм`,
    note: "Хоолойн хэмжээ, толгойн хэлбэр, тоо ширхэгээ илгээнэ үү — үнийн санал явуулна.",
    cta: "Толгойн үнийн санал авах",
  },
  es: {
    title: "Cabezales suministrados por separado",
    lead: "Cabezales estampados para radiadores tubulares de acero, a la venta por separado para fabricantes y montadores de radiadores. Tres formas para tubo de 50×25, 60×30 y 70×30 mm; acero del cabezal: SPCC de 2,5 mm.",
    shapes: { round: "Cabezal redondo", square: "Cabezal cuadrado", dingtai: "Cabezal Dingtai" },
    line: (t, d) => `Tubo ${t} mm · fondo del elemento ${d} mm`,
    note: "Indíquenos la medida del tubo, la forma del cabezal y la cantidad y le enviaremos una oferta.",
    cta: "Pedir precio de cabezales",
  },
};
