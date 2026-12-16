// ============================================================================
// Trademark & patent records — transcribed row by row from the owner's
// enterprise information report (爱企查, dated 2026-12-16), section 六、知识产权:
// 6.1 商标信息 (19 rows) and 6.2 专利信息 (47 rows).
//
// Owner rule (珊 2026-12-16): 「商标信息和专利信息，按照报告为准，不考虑是否到期」
// — list exactly what the report lists, in the report's order; do NOT filter
// out expired or old marks/patents and do NOT add records the report lacks.
// Names/titles, registration / publication numbers, classes and dates are
// verbatim from the report (row 42's stray leading "X " is a PDF artifact).
// No ® is shown on list rows — registration numbers are shown instead.
//
// Kept free of path aliases / React so tests can import it under node --test.
// ============================================================================

export const IP_REPORT_DATE = "2026-12-16";

/** Nice class as printed in the report: "11" (灯具空调) or "06" (金属材料). */
export type TrademarkClass = "11" | "06";

export type TrademarkRecord = {
  /** 商标名称 as in the report ("图形" = figurative mark). */
  name: string;
  /** 注册号 */
  reg: string;
  /** 国际分类 */
  cls: TrademarkClass;
  /** 申请日期 (YYYY-MM-DD) */
  applied: string;
};

export type PatentType = "invention" | "utility" | "design";

export type PatentRecord = {
  /** 专利名称 (Chinese, as in the report) */
  title: string;
  /** 公布/公告号 */
  pub: string;
  /** 专利类型: 发明专利 / 实用新型 / 外观设计 */
  type: PatentType;
  /** 公布/公告日期 (YYYY-MM-DD) */
  date: string;
};

/** 6.1 商标信息 — 19 rows, report order. */
export const TRADEMARKS: readonly TrademarkRecord[] = [
  { name: "九鼎散热器 JIUDING RADIATOR", reg: "87381923", cls: "11", applied: "2025-09-01" },
  { name: "九鼎散热器", reg: "71721073", cls: "11", applied: "2023-05-22" },
  { name: "ASHAP", reg: "65404971A", cls: "11", applied: "2022-06-20" },
  { name: "图形", reg: "65419005", cls: "11", applied: "2022-06-20" },
  { name: "ASHAP", reg: "65404971", cls: "11", applied: "2022-06-20" },
  { name: "爱莎普", reg: "65142262", cls: "11", applied: "2022-06-08" },
  { name: "图形", reg: "64658297", cls: "11", applied: "2022-05-16" },
  { name: "九鼎", reg: "63425229", cls: "06", applied: "2022-03-21" },
  { name: "九鼎", reg: "60478480", cls: "11", applied: "2021-11-11" },
  { name: "九鼎仁和", reg: "56105132", cls: "11", applied: "2021-05-17" },
  { name: "九鼎仁和", reg: "17329730", cls: "11", applied: "2015-07-01" },
  { name: "九龙圣鼎散热器 JIULONG SHENGDING RADIATOR", reg: "13502986", cls: "11", applied: "2013-11-07" },
  { name: "九鼎", reg: "13502959", cls: "11", applied: "2013-11-07" },
  { name: "JIULONGSHENGDING TOP GRADE RADIATORS", reg: "13503043", cls: "11", applied: "2013-11-07" },
  { name: "一言九鼎", reg: "8464375", cls: "11", applied: "2010-07-08" },
  { name: "阳光九鼎", reg: "8464198", cls: "11", applied: "2010-07-08" },
  { name: "MENGTELAIER MRT", reg: "6311833", cls: "11", applied: "2007-10-08" },
  { name: "九鼎龙圣", reg: "6311832", cls: "11", applied: "2007-10-08" },
  { name: "九鼎;NINE TRIPODS", reg: "3367242", cls: "11", applied: "2002-11-13" },
];

/** 6.2 专利信息 — 47 rows, report order. */
export const PATENTS: readonly PatentRecord[] = [
  { title: "一种散热器打磨装置", pub: "CN123039914A", type: "invention", date: "2026-11-06" },
  { title: "一种多排管间隙打磨工装", pub: "CN224630439U", type: "utility", date: "2026-08-14" },
  { title: "一种金属管翻边结构", pub: "CN224508779U", type: "utility", date: "2026-07-17" },
  { title: "一种暖气片盖板及暖气片", pub: "CN224415256U", type: "utility", date: "2026-06-26" },
  { title: "一种压力可调节的暖气片", pub: "CN224415253U", type: "utility", date: "2026-06-26" },
  { title: "散热器片头（钢 3 柱）", pub: "CN309902128S", type: "design", date: "2026-04-07" },
  { title: "散热器地支架", pub: "CN309889977S", type: "design", date: "2026-04-03" },
  { title: "散热器墙面挂件", pub: "CN309839466S", type: "design", date: "2026-03-10" },
  { title: "散热器（柱式螺旋矩阵）", pub: "CN309820581S", type: "design", date: "2026-02-27" },
  { title: "散热器侧盖板（板式 JD11）", pub: "CN309812380S", type: "design", date: "2026-02-24" },
  { title: "散热器侧盖板（板式 JDG1）", pub: "CN309812386S", type: "design", date: "2026-02-24" },
  { title: "一种提高静音性和散热能力的水暖散热器", pub: "CN221991897U", type: "utility", date: "2024-11-12" },
  { title: "散热器盖板", pub: "CN308806709S", type: "design", date: "2024-08-27" },
  { title: "散热器挂件", pub: "CN308615870S", type: "design", date: "2024-05-03" },
  { title: "一种散热器冲孔翻边模具", pub: "CN215614491U", type: "utility", date: "2022-01-25" },
  { title: "一种钢制柱式散热器制造用模具", pub: "CN215614858U", type: "utility", date: "2022-01-25" },
  { title: "一种散热器加工用电阻点焊装置", pub: "CN215615728U", type: "utility", date: "2022-01-25" },
  { title: "一种用于散热加工的钻孔夹具", pub: "CN215616468U", type: "utility", date: "2022-01-25" },
  { title: "一种散热器压弧机", pub: "CN215614290U", type: "utility", date: "2022-01-25" },
  { title: "一种柱式散热器焊口刮平装置", pub: "CN215638917U", type: "utility", date: "2022-01-25" },
  { title: "一种散热器加工设备", pub: "CN215613473U", type: "utility", date: "2022-01-25" },
  { title: "一种采暖散热器封堵片冲压设备", pub: "CN215613749U", type: "utility", date: "2022-01-25" },
  { title: "一种散热器翻边装置", pub: "CN215614303U", type: "utility", date: "2022-01-25" },
  { title: "一种铜铝复合散热器焊接装置", pub: "CN215615915U", type: "utility", date: "2022-01-25" },
  { title: "一种散热器搭接焊接夹具", pub: "CN215616072U", type: "utility", date: "2022-01-25" },
  { title: "一种铜铝复合散热器制造用模具", pub: "CN215616248U", type: "utility", date: "2022-01-25" },
  { title: "一种散热器接口点焊工作台", pub: "CN215615727U", type: "utility", date: "2022-01-25" },
  { title: "一种散热器用铝料开槽设备", pub: "CN215615549U", type: "utility", date: "2022-01-25" },
  { title: "一种钢制柱式散热器生产用固定装置", pub: "CN215637514U", type: "utility", date: "2022-01-25" },
  { title: "一种散热器加工生产用缩管装置", pub: "CN215614573U", type: "utility", date: "2022-01-25" },
  { title: "一种全铝式采暖散热器焊接夹具装置", pub: "CN215616161U", type: "utility", date: "2022-01-25" },
  { title: "一种新型散热器加工去毛刺装置", pub: "CN215617002U", type: "utility", date: "2022-01-25" },
  { title: "一种散热器冲孔装置", pub: "CN215614373U", type: "utility", date: "2022-01-25" },
  { title: "一种新型散热器", pub: "CN201589549U", type: "utility", date: "2010-09-22" },
  { title: "一种新型散热器单管", pub: "CN201583175U", type: "utility", date: "2010-09-15" },
  { title: "一种新型散热管", pub: "CN201583176U", type: "utility", date: "2010-09-15" },
  { title: "用于搭焊式散热器上的封堵片冲压整形装置", pub: "CN201493351U", type: "utility", date: "2010-06-02" },
  { title: "用于搭焊式散热器上的连箱管", pub: "CN201497417U", type: "utility", date: "2010-06-02" },
  { title: "搭焊式散热器用连箱管整形机", pub: "CN201470705U", type: "utility", date: "2010-05-19" },
  { title: "一种单搭散热器", pub: "CN201476621U", type: "utility", date: "2010-05-19" },
  { title: "一种用于散热器上的支管", pub: "CN201476655U", type: "utility", date: "2010-05-19" },
  { title: "一种单搭散热器及其制备方法", pub: "CN101592446A", type: "invention", date: "2009-12-02" },
  { title: "一种用于搭焊式散热器上的支管及其制备方法", pub: "CN101581553A", type: "invention", date: "2009-11-18" },
  { title: "散热器片头", pub: "CN300853409", type: "design", date: "2008-11-26" },
  { title: "散热器", pub: "CN300828391", type: "design", date: "2008-09-10" },
  { title: "双搭管柱形散热器", pub: "CN201034420", type: "utility", date: "2008-03-12" },
  { title: "一种钢管柱形散热器", pub: "CN201034421", type: "utility", date: "2008-03-12" },
];

/** Patent counts by type, computed from PATENTS. */
export function patentTypeCounts(): Record<PatentType, number> {
  const counts: Record<PatentType, number> = { invention: 0, utility: 0, design: 0 };
  for (const p of PATENTS) counts[p.type] += 1;
  return counts;
}
