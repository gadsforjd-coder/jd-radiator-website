// Localized templates for product <meta description> / OG and Product JSON-LD.
// Values pass through localizeSpecValue so units/colors follow the locale.
import { SITE_NAME } from "./constants";
import { localizeSpecValue, heightsWithNote, type Product } from "./products";

// "Per section:" prefix sits mid-sentence after a verb: lowercase its first letter.
function midSentence(v: string): string {
  return v.charAt(0).toLowerCase() + v.slice(1);
}

export function productMetaDescription(p: Product, lang: string, category: string, subtitle: string): string {
  const fd = !!p.factoryData;
  const heat = midSentence(localizeSpecValue(p.specs.heatRange, lang));
  const heights = localizeSpecValue(heightsWithNote(p.slug, p.specs.heights, lang), lang);
  const head = `${p.model} ${subtitle}`;
  switch (lang) {
    case "zh":
      return fd
        ? `${head}。散热量 ${heat}（ΔT=50°C，工厂数据），高度 ${heights}。九鼎散热器新款${category}，颜色可定制，支持OEM。`
        : `${head}。散热量 ${heat}，高度 ${heights}。九鼎散热器${category}，具备CE标志、符合EN 442，颜色可定制，支持OEM。`;
    case "ru":
      return fd
        ? `${head}. Теплоотдача ${heat} (ΔT=50°C, заводские данные), высота ${heights}. Новинка: ${category.toLowerCase()} ${SITE_NAME}. Любой цвет RAL, OEM.`
        : `${head}. Теплоотдача ${heat}, высота ${heights}. ${category} ${SITE_NAME} с маркировкой CE, соответствие EN 442. Любой цвет RAL, OEM.`;
    case "es":
      return fd
        ? `${head}. Potencia térmica ${heat} (ΔT=50°C, datos de fábrica), alturas ${heights}. Nuevo: ${category.toLowerCase()} de ${SITE_NAME}. Colores personalizados y OEM disponibles.`
        : `${head}. Potencia térmica ${heat}, alturas ${heights}. ${category} de ${SITE_NAME} con marcado CE y conformidad con EN 442. Colores personalizados y OEM disponibles.`;
    case "mn":
      return fd
        ? `${head}. Дулаан ялгаруулалт ${heat} (ΔT=50°C, үйлдвэрийн өгөгдөл), өндөр ${heights}. ${SITE_NAME}-ийн шинэ ${category.toLowerCase()}. Захиалгат өнгө, OEM боломжтой.`
        : `${head}. Дулаан ялгаруулалт ${heat}, өндөр ${heights}. ${SITE_NAME}-ийн CE тэмдэгтэй, EN 442-т нийцсэн ${category.toLowerCase()}. Захиалгат өнгө, OEM боломжтой.`;
    default:
      return fd
        ? `${head}. Heat output ${p.specs.heatRange} (ΔT=50°C, factory data), heights ${heightsWithNote(p.slug, p.specs.heights, "en")}. New ${category.toLowerCase()} by ${SITE_NAME}. Custom colors and OEM available.`
        : `${head}. Heat output ${p.specs.heatRange}, heights ${heightsWithNote(p.slug, p.specs.heights, "en")}. CE-marked, EN 442-compliant ${category.toLowerCase()} by ${SITE_NAME}. Custom colors and OEM available.`;
  }
}

export function productLdDescription(p: Product, lang: string, category: string): string {
  const heat = midSentence(localizeSpecValue(p.specs.heatRange, lang));
  const pressure = localizeSpecValue(p.specs.pressure, lang);
  const colors = localizeSpecValue(p.specs.colors, lang);
  switch (lang) {
    case "zh":
      return `九鼎散热器${category}。散热量 ${heat}，工作压力 ${pressure}。可选颜色：${colors}。`;
    case "ru":
      return `${category} ${SITE_NAME}. Теплоотдача ${heat}, рабочее давление ${pressure}. Цвета: ${colors}.`;
    case "es":
      return `${category} de ${SITE_NAME}. Potencia térmica ${heat}, presión de trabajo ${pressure}. Colores: ${colors}.`;
    case "mn":
      return `${SITE_NAME}-ийн ${category.toLowerCase()}. Дулаан ялгаруулалт ${heat}, ажлын даралт ${pressure}. Өнгө: ${colors}.`;
    default:
      return `${category} by ${SITE_NAME}. Heat output ${p.specs.heatRange}, pressure rating ${p.specs.pressure}. Available in ${p.specs.colors}.`;
  }
}
