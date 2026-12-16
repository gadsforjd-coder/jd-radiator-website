// ============================================================================
// 商标与品牌 (Trademarks & Brand) — all 5 locales, per owner 珊 (2026-12-02).
// Each locale gets natively-written copy with the same structure.
//
// FACTS (LOCKED — do not alter without owner sign-off):
// - Holder: 天津市九鼎阳光暖通有限公司 (原天津市九鼎不锈钢制品有限公司, 同一公司
//   更名) / EN: Tianjin Jiuding Yangguang HVAC Co., Ltd. (formerly Tianjin
//   Jiuding Stainless Steel Products Co., Ltd.).
// - Exactly FIVE registered marks are listed, with registration numbers and
//   deliberately NO ® symbol anywhere on this page:
//   九鼎散热器 71721073 / 九鼎 13502959 / 圆形图形徽标(公司logo) 13503043 /
//   阳光九鼎 8464198 / 蒙特利尔 MENGTELAIER 6311833.
//   All stated as "subject to CNIPA records".
// - JIUDING is described ONLY as the Latin-script form of 九鼎 (used on export
//   products, photo watermarks, overseas marketing). It must NEVER be written
//   as a registered trademark itself.
// - HARD RED LINES (owner 珊): no ASHAP; no new-logo device mark; no 九鼎仁和
//   17329730; no "former dealer / terminated cooperation" wording; no
//   capacity / export-volume / patent-count / SGS / market-share claims;
//   zero GOST mentions on this page in any language.
// - Contacts: jdradiator.com / +86-22-69189950 / lunan@jdradiator.com /
//   kevin@jdradiator.com. Factory address: 天津市宁河区芦台经济开发区 /
//   EN: No.9 Wuwei Road, Lutai, Ninghe, Tianjin.
// ============================================================================

import Link from "next/link";
import type { Metadata } from "next";
import { pageSeo } from "@/lib/seo";
import type { Locale } from "@/lib/i18n";
import { isValidLocale, languageAlternates } from "@/lib/i18n";
import { BASE_URL } from "@/lib/constants";
import { CopyEmailButton } from "../ContactContext";
import { pageOpenGraph } from "@/lib/og";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const meta = pageSeo("trademarks", lang);
  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: `${BASE_URL}/${lang}/trademarks`,
      languages: languageAlternates("/trademarks"),
    },
    openGraph: pageOpenGraph({ lang, title: meta.title, description: meta.description, url: `${BASE_URL}/${lang}/trademarks` }),
  };
}

type TrademarkContent = {
  kicker: string;
  title: string;
  intro: string;
  marksTitle: string;
  marksIntro: string;
  marks: { name: string; reg: string }[];
  cnipaNote: string;
  fullListLink: string;
  jiudingTitle: string;
  jiudingBody: string[];
  genuineTitle: string;
  genuineIntro: string;
  genuinePoints: { h: string; p: string }[];
  verifyTitle: string;
  verifyIntro: string;
  labels: { website: string; phone: string; email: string };
};

const CONTENT: Record<Locale, TrademarkContent> = {
  zh: {
    kicker: "官方说明",
    title: "商标与品牌",
    intro:
      "天津市九鼎阳光暖通有限公司关于注册商标、JIUDING 品牌标识与正品辨别的官方说明。",
    marksTitle: "注册商标",
    marksIntro:
      "下列商标由天津市九鼎阳光暖通有限公司（原天津市九鼎不锈钢制品有限公司，系同一公司更名）注册持有。此处列出常用的 5 件，完整注册商标清单见资质证书页：",
    marks: [
      { name: "九鼎散热器", reg: "注册号 71721073" },
      { name: "九鼎", reg: "注册号 13502959" },
      { name: "圆形图形徽标（公司logo）", reg: "注册号 13503043" },
      { name: "阳光九鼎", reg: "注册号 8464198" },
      { name: "蒙特利尔 MENGTELAIER", reg: "注册号 6311833" },
    ],
    cnipaNote: "以上商标信息以中国国家知识产权局（CNIPA）登记为准。",
    fullListLink: "查看完整注册商标清单 →",
    jiudingTitle: "关于 JIUDING",
    jiudingBody: [
      "JIUDING 是“九鼎”的拉丁字母书写形式，用于出口产品、产品照片水印及海外宣传，与中文品牌“九鼎”指向同一家工厂、同一个品牌。",
      "本公司使用 JIUDING 作为九鼎的拉丁字母标识；仅凭字样不能判断真伪。",
    ],
    genuineTitle: "正品辨别",
    genuineIntro: "辨别九鼎正品，请核对以下三点：",
    genuinePoints: [
      {
        h: "厂名厂址",
        p: "正品产品及包装标注生产厂家为天津市九鼎阳光暖通有限公司，厂址：天津市宁河区(芦台)经济开发区五纬路9号。",
      },
      {
        h: "注册圆形徽标",
        p: "认准本公司注册的圆形图形徽标（公司logo，注册号 13503043）。",
      },
      {
        h: "官方渠道",
        p: "请通过官网及授权经销商购买；经销商授权情况可向本公司核实。",
      },
    ],
    verifyTitle: "核实与线索",
    verifyIntro:
      "如需核实商标信息、经销商授权或产品真伪，或发现冒用本公司品牌的线索，欢迎通过以下方式联系我们：",
    labels: { website: "官网", phone: "电话", email: "邮箱" },
  },
  en: {
    kicker: "Official Notice",
    title: "Trademarks & Brand",
    intro:
      "An official statement from Tianjin Jiuding Yangguang HVAC Co., Ltd. on our registered trademarks, the JIUDING brand name, and how to identify genuine products.",
    marksTitle: "Registered Trademarks",
    marksIntro:
      "The following trademarks are registered to Tianjin Jiuding Yangguang HVAC Co., Ltd. (formerly Tianjin Jiuding Stainless Steel Products Co., Ltd. — the same company under its new name). The 5 most commonly used are listed here; the full list of registered trademarks is on our Certifications page:",
    marks: [
      { name: "九鼎散热器 (Jiuding Radiator)", reg: "Reg. No. 71721073" },
      { name: "九鼎 (Jiuding)", reg: "Reg. No. 13502959" },
      { name: "Round emblem device (company logo)", reg: "Reg. No. 13503043" },
      { name: "阳光九鼎 (Yangguang Jiuding)", reg: "Reg. No. 8464198" },
      { name: "蒙特利尔 MENGTELAIER", reg: "Reg. No. 6311833" },
    ],
    cnipaNote:
      "Trademark details are subject to the official records of the China National Intellectual Property Administration (CNIPA).",
    fullListLink: "See the full trademark list →",
    jiudingTitle: "About JIUDING",
    jiudingBody: [
      "JIUDING is the Latin-script form of our Chinese brand name 九鼎 (Jiuding). It is the name you will see on export products, in photo watermarks and across our overseas marketing.",
      "We use JIUDING as the Latin-script mark of 九鼎. The name alone cannot tell you whether a product is genuine.",
    ],
    genuineTitle: "How to Identify Genuine Products",
    genuineIntro: "To confirm a Jiuding product is genuine, check these three points:",
    genuinePoints: [
      {
        h: "Factory name and address",
        p: "Genuine products and packaging carry our factory name — Tianjin Jiuding Yangguang HVAC Co., Ltd. — and address: No.9 Wuwei Road, Lutai, Ninghe, Tianjin, China.",
      },
      {
        h: "Registered round emblem",
        p: "Look for our registered round emblem (company logo, Reg. No. 13503043).",
      },
      {
        h: "Official channels",
        p: "Buy through our official website and authorized dealers. You are welcome to contact us to confirm whether a dealer is authorized.",
      },
    ],
    verifyTitle: "Verify or Report",
    verifyIntro:
      "To verify trademark information, dealer authorization or product authenticity — or to report suspected misuse of our brand — please contact us:",
    labels: { website: "Website", phone: "Phone", email: "Email" },
  },
  ru: {
    kicker: "Официальное заявление",
    title: "Товарные знаки и бренд",
    intro:
      "Официальное заявление компании Tianjin Jiuding Yangguang HVAC Co., Ltd. о зарегистрированных товарных знаках, написании JIUDING и признаках оригинальной продукции.",
    marksTitle: "Зарегистрированные товарные знаки",
    marksIntro:
      "Следующие товарные знаки зарегистрированы на компанию Tianjin Jiuding Yangguang HVAC Co., Ltd. (ранее — Tianjin Jiuding Stainless Steel Products Co., Ltd.; та же компания после смены названия). Здесь приведены 5 основных; полный перечень зарегистрированных товарных знаков — на странице сертификатов:",
    marks: [
      { name: "九鼎散热器 (Jiuding Radiator)", reg: "Рег. № 71721073" },
      { name: "九鼎 (Jiuding)", reg: "Рег. № 13502959" },
      { name: "Круглая эмблема (логотип компании)", reg: "Рег. № 13503043" },
      { name: "阳光九鼎 (Yangguang Jiuding)", reg: "Рег. № 8464198" },
      { name: "蒙特利尔 MENGTELAIER", reg: "Рег. № 6311833" },
    ],
    cnipaNote:
      "Сведения о товарных знаках приведены в соответствии с реестром Государственного управления по интеллектуальной собственности КНР (CNIPA).",
    fullListLink: "Полный перечень товарных знаков →",
    jiudingTitle: "О названии JIUDING",
    jiudingBody: [
      "JIUDING — это написание латиницей нашего китайского бренда 九鼎 (Jiuding). Именно это название используется на экспортной продукции, в водяных знаках на фотографиях и в зарубежных рекламных материалах.",
      "Мы используем JIUDING как обозначение бренда 九鼎 латиницей. Одна лишь надпись не позволяет определить подлинность продукции.",
    ],
    genuineTitle: "Как отличить оригинальную продукцию",
    genuineIntro:
      "Чтобы убедиться, что перед вами оригинальная продукция Jiuding, проверьте три пункта:",
    genuinePoints: [
      {
        h: "Название и адрес завода",
        p: "На оригинальной продукции и упаковке указан производитель — Tianjin Jiuding Yangguang HVAC Co., Ltd., адрес: No.9 Wuwei Road, Lutai, Ninghe, Tianjin, Китай.",
      },
      {
        h: "Зарегистрированная круглая эмблема",
        p: "Обращайте внимание на нашу зарегистрированную круглую эмблему (логотип компании, рег. № 13503043).",
      },
      {
        h: "Официальные каналы",
        p: "Покупайте через официальный сайт и авторизованных дилеров. Статус авторизации дилера можно уточнить у нас напрямую.",
      },
    ],
    verifyTitle: "Проверка и обращения",
    verifyIntro:
      "Чтобы проверить сведения о товарных знаках, авторизацию дилера или подлинность продукции, а также сообщить о возможном неправомерном использовании нашего бренда, свяжитесь с нами:",
    labels: { website: "Сайт", phone: "Телефон", email: "Эл. почта" },
  },
  mn: {
    kicker: "Албан мэдэгдэл",
    title: "Барааны тэмдэг ба брэнд",
    intro:
      "Tianjin Jiuding Yangguang HVAC Co., Ltd. компанийн бүртгэлтэй барааны тэмдэг, JIUDING нэрийн бичлэг болон жинхэнэ бүтээгдэхүүнийг таних тухай албан мэдэгдэл.",
    marksTitle: "Бүртгэлтэй барааны тэмдгүүд",
    marksIntro:
      "Дараах барааны тэмдгүүд Tianjin Jiuding Yangguang HVAC Co., Ltd. (хуучин нэр нь Tianjin Jiuding Stainless Steel Products Co., Ltd. — нэрээ өөрчилсөн нэг компани) нэр дээр бүртгэлтэй. Энд түгээмэл хэрэглэгддэг 5-ыг жагсаав; бүртгэлтэй барааны тэмдгийн бүрэн жагсаалтыг гэрчилгээний хуудаснаас үзнэ үү:",
    marks: [
      { name: "九鼎散热器 (Jiuding Radiator)", reg: "Бүртгэлийн № 71721073" },
      { name: "九鼎 (Jiuding)", reg: "Бүртгэлийн № 13502959" },
      { name: "Дугуй бэлгэ тэмдэг (компанийн лого)", reg: "Бүртгэлийн № 13503043" },
      { name: "阳光九鼎 (Yangguang Jiuding)", reg: "Бүртгэлийн № 8464198" },
      { name: "蒙特利尔 MENGTELAIER", reg: "Бүртгэлийн № 6311833" },
    ],
    cnipaNote:
      "Барааны тэмдгийн мэдээлэл нь БНХАУ-ын Оюуны өмчийн улсын захиргааны (CNIPA) бүртгэлээр баталгаажна.",
    fullListLink: "Барааны тэмдгийн бүрэн жагсаалт →",
    jiudingTitle: "JIUDING гэж юу вэ",
    jiudingBody: [
      "JIUDING бол манай хятад брэнд 九鼎 (Jiuding)-ийн латин үсгийн бичлэг юм. Экспортын бүтээгдэхүүн, зургийн усан тэмдэг болон гадаад сурталчилгаанд энэ нэрийг ашигладаг.",
      "Бид JIUDING-ийг 九鼎 брэндийн латин үсгийн тэмдэглэгээ болгон ашигладаг. Зөвхөн энэ бичгээр бүтээгдэхүүн жинхэнэ эсэхийг тодорхойлох боломжгүй.",
    ],
    genuineTitle: "Жинхэнэ бүтээгдэхүүнийг таних",
    genuineIntro: "Жинхэнэ Jiuding бүтээгдэхүүнийг таних гурван зүйлийг шалгаарай:",
    genuinePoints: [
      {
        h: "Үйлдвэрийн нэр, хаяг",
        p: "Жинхэнэ бүтээгдэхүүн болон сав баглаа боодол дээр үйлдвэрлэгч Tianjin Jiuding Yangguang HVAC Co., Ltd., хаяг: No.9 Wuwei Road, Lutai, Ninghe, Tianjin, Хятад гэж бичсэн байна.",
      },
      {
        h: "Бүртгэлтэй дугуй бэлгэ тэмдэг",
        p: "Манай бүртгэлтэй дугуй бэлгэ тэмдгийг (компанийн лого, бүртгэлийн № 13503043) анхаарч хараарай.",
      },
      {
        h: "Албан ёсны суваг",
        p: "Албан ёсны вэбсайт болон эрх бүхий борлуулагчаар дамжуулан худалдан аваарай. Борлуулагчийн эрхийг манайхаас шууд лавлаж болно.",
      },
    ],
    verifyTitle: "Лавлагаа ба мэдээлэл өгөх",
    verifyIntro:
      "Барааны тэмдгийн мэдээлэл, борлуулагчийн эрх, бүтээгдэхүүний жинхэнэ эсэхийг шалгах, эсвэл манай брэндийг зөвшөөрөлгүй ашигласан тухай мэдээлэл өгөхийг хүсвэл бидэнтэй холбогдоорой:",
    labels: { website: "Вэбсайт", phone: "Утас", email: "И-мэйл" },
  },
  es: {
    kicker: "Aviso oficial",
    title: "Marcas registradas",
    intro:
      "Comunicado oficial de Tianjin Jiuding Yangguang HVAC Co., Ltd. sobre sus marcas registradas, el nombre JIUDING y cómo identificar los productos originales.",
    marksTitle: "Marcas registradas",
    marksIntro:
      "Las siguientes marcas están registradas a nombre de Tianjin Jiuding Yangguang HVAC Co., Ltd. (anteriormente Tianjin Jiuding Stainless Steel Products Co., Ltd.; la misma empresa tras su cambio de denominación). Aquí figuran las 5 de uso más habitual; la lista completa de marcas registradas está en nuestra página de certificaciones:",
    marks: [
      { name: "九鼎散热器 (Jiuding Radiator)", reg: "Registro n.º 71721073" },
      { name: "九鼎 (Jiuding)", reg: "Registro n.º 13502959" },
      { name: "Emblema circular (logotipo de la empresa)", reg: "Registro n.º 13503043" },
      { name: "阳光九鼎 (Yangguang Jiuding)", reg: "Registro n.º 8464198" },
      { name: "蒙特利尔 MENGTELAIER", reg: "Registro n.º 6311833" },
    ],
    cnipaNote:
      "La información sobre las marcas se rige por el registro oficial de la Administración Nacional de Propiedad Intelectual de China (CNIPA).",
    fullListLink: "Ver la lista completa de marcas →",
    jiudingTitle: "Sobre JIUDING",
    jiudingBody: [
      "JIUDING es la escritura en alfabeto latino de nuestra marca china 九鼎 (Jiuding). Es el nombre que verá en los productos de exportación, en las marcas de agua de las fotografías y en nuestra comunicación internacional.",
      "Utilizamos JIUDING como identificador en alfabeto latino de 九鼎. El nombre por sí solo no permite determinar si un producto es original.",
    ],
    genuineTitle: "Cómo identificar un producto original",
    genuineIntro:
      "Para comprobar que un producto Jiuding es original, verifique estos tres puntos:",
    genuinePoints: [
      {
        h: "Nombre y dirección de la fábrica",
        p: "Los productos y embalajes originales indican el fabricante — Tianjin Jiuding Yangguang HVAC Co., Ltd. — y la dirección: No.9 Wuwei Road, Lutai, Ninghe, Tianjin, China.",
      },
      {
        h: "Emblema circular registrado",
        p: "Busque nuestro emblema circular registrado (logotipo de la empresa, registro n.º 13503043).",
      },
      {
        h: "Canales oficiales",
        p: "Compre a través de nuestro sitio web oficial y de distribuidores autorizados. Puede consultarnos directamente si un distribuidor está autorizado.",
      },
    ],
    verifyTitle: "Verificación y avisos",
    verifyIntro:
      "Para verificar información sobre marcas, la autorización de un distribuidor o la autenticidad de un producto, o para informarnos de un posible uso indebido de nuestra marca, contáctenos:",
    labels: { website: "Sitio web", phone: "Teléfono", email: "Correo" },
  },
};

export default async function TrademarksPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale: Locale = isValidLocale(lang) ? lang : "en";
  const t = CONTENT[locale];

  return (
    <div>
      {/* Hero */}
      <section className="py-20 lg:py-24 px-6 lg:px-14 bg-gray-50">
        <p className="text-[var(--jd-red)] uppercase tracking-[0.2em] font-extrabold text-sm mb-5">
          {t.kicker}
        </p>
        <h1 className="text-4xl lg:text-6xl font-bold leading-tight tracking-tight max-w-3xl text-balance">
          {t.title}
        </h1>
        <p className="text-xl text-gray-500 leading-relaxed mt-7 max-w-3xl text-pretty">
          {t.intro}
        </p>
      </section>

      <section className="py-16 lg:py-20 px-6 lg:px-14 bg-white">
        <div className="max-w-3xl mx-auto space-y-14">
          {/* a) 注册商标清单 */}
          <article>
            <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-gray-900 mb-4">
              {t.marksTitle}
            </h2>
            <p className="text-lg text-gray-600 leading-relaxed mb-5">{t.marksIntro}</p>
            <div className="space-y-4 mb-5">
              {t.marks.map((m) => (
                <div
                  key={m.reg}
                  className="border border-[#F1E7DC] bg-[var(--jd-cream)] rounded-lg p-6 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1"
                >
                  <p className="text-lg text-gray-900 font-bold">{m.name}</p>
                  <p className="text-gray-600 leading-relaxed shrink-0">{m.reg}</p>
                </div>
              ))}
            </div>
            <p className="text-gray-500 leading-relaxed text-base">{t.cnipaNote}</p>
            <p className="mt-3 text-base">
              <Link href={`/${locale}/credentials`} className="text-[var(--jd-red)] font-semibold hover:underline">
                {t.fullListLink}
              </Link>
            </p>
          </article>

          {/* b) JIUDING 说明 */}
          <article>
            <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-gray-900 mb-4">
              {t.jiudingTitle}
            </h2>
            {t.jiudingBody.map((p) => (
              <p key={p} className="text-lg text-gray-600 leading-relaxed mb-4 last:mb-0">
                {p}
              </p>
            ))}
          </article>

          {/* c) 正品辨别 */}
          <article>
            <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-gray-900 mb-4">
              {t.genuineTitle}
            </h2>
            <p className="text-lg text-gray-600 leading-relaxed mb-6">{t.genuineIntro}</p>
            <div className="space-y-4">
              {t.genuinePoints.map((pt) => (
                <div key={pt.h} className="border border-[#F1E7DC] rounded-lg p-6 bg-white">
                  <p className="text-lg text-gray-900 font-bold mb-1">{pt.h}</p>
                  <p className="text-gray-600 leading-relaxed">{pt.p}</p>
                </div>
              ))}
            </div>
          </article>

          {/* d) 核实与线索 */}
          <article>
            <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-gray-900 mb-4">
              {t.verifyTitle}
            </h2>
            <p className="text-lg text-gray-600 leading-relaxed mb-5">{t.verifyIntro}</p>
            <ul className="text-lg text-gray-600 leading-relaxed space-y-3">
              <li>
                <strong className="text-gray-900">{t.labels.website}:</strong>{" "}
                <a
                  href={`/${locale}`}
                  className="text-[var(--jd-red)] font-semibold underline underline-offset-2"
                >
                  jdradiator.com
                </a>
              </li>
              <li>
                <strong className="text-gray-900">{t.labels.phone}:</strong>{" "}
                <a href="tel:+862269189950" className="whitespace-nowrap">
                  +86-22-69189950
                </a>
              </li>
              <li>
                <strong className="text-gray-900">{t.labels.email}:</strong>{" "}
                <a href="mailto:lunan@jdradiator.com" className="underline underline-offset-2">
                  lunan@jdradiator.com
                </a>
                <CopyEmailButton email="lunan@jdradiator.com" src="trademarks" variant="inline" />{" "}
                /{" "}
                <a href="mailto:kevin@jdradiator.com" className="underline underline-offset-2">
                  kevin@jdradiator.com
                </a>
                <CopyEmailButton email="kevin@jdradiator.com" src="trademarks" variant="inline" />
              </li>
            </ul>
          </article>
        </div>
      </section>
    </div>
  );
}
