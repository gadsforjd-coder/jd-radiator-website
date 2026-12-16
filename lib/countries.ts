import mnNames from "./country-names/mn.json";
import esNames from "./country-names/es.json";

// Heating-market country dataset for the radiator sizing calculator.
// Scope: northern-hemisphere cold/temperate countries that use hydronic
// radiators — Jiuding's main export markets. Not a global list.
//
// `factor` is the climate sizing factor (colder → larger margin). The six
// anchor bands agreed with the client:
//   1.20 extreme cold · 1.10 cold · 1.05 cooler · 1.00 temperate · 0.90 milder
//   "Other" fallback = 1.00
//
// Names carry zh/en/ru inline; mn/es names live in lib/country-names/{mn,es}.json
// (keyed by `code`, 店小二-reviewed v1.0 lists, 2026-12-16) and are resolved by
// countryName(). A code missing from those files falls back to English.

export type Country = {
  code: string; // ISO-ish short code, also used as React key / stored value
  zh: string;
  en: string;
  ru: string;
  factor: number;
};

export const COUNTRIES: Country[] = [
  // 1.20 — extreme cold
  { code: "mn", zh: "蒙古", en: "Mongolia", ru: "Монголия", factor: 1.2 },

  // 1.10 — cold
  { code: "ru", zh: "俄罗斯", en: "Russia", ru: "Россия", factor: 1.1 },
  { code: "kz", zh: "哈萨克斯坦", en: "Kazakhstan", ru: "Казахстан", factor: 1.1 },
  { code: "by", zh: "白俄罗斯", en: "Belarus", ru: "Беларусь", factor: 1.1 },
  { code: "ua", zh: "乌克兰", en: "Ukraine", ru: "Украина", factor: 1.1 },
  { code: "kg", zh: "吉尔吉斯斯坦", en: "Kyrgyzstan", ru: "Киргизия", factor: 1.1 },
  { code: "uz", zh: "乌兹别克斯坦", en: "Uzbekistan", ru: "Узбекистан", factor: 1.1 },
  { code: "tj", zh: "塔吉克斯坦", en: "Tajikistan", ru: "Таджикистан", factor: 1.1 },
  { code: "tm", zh: "土库曼斯坦", en: "Turkmenistan", ru: "Туркмения", factor: 1.1 },
  { code: "fi", zh: "芬兰", en: "Finland", ru: "Финляндия", factor: 1.1 },
  { code: "no", zh: "挪威", en: "Norway", ru: "Норвегия", factor: 1.1 },
  { code: "se", zh: "瑞典", en: "Sweden", ru: "Швеция", factor: 1.1 },
  { code: "is", zh: "冰岛", en: "Iceland", ru: "Исландия", factor: 1.1 },
  { code: "ca", zh: "加拿大", en: "Canada", ru: "Канада", factor: 1.1 },
  { code: "ee", zh: "爱沙尼亚", en: "Estonia", ru: "Эстония", factor: 1.1 },
  { code: "lv", zh: "拉脱维亚", en: "Latvia", ru: "Латвия", factor: 1.1 },
  { code: "lt", zh: "立陶宛", en: "Lithuania", ru: "Литва", factor: 1.1 },

  // 1.05 — cooler
  // Display name is just "China" — a customer picking a country should not see
  // a region label. The `cnNorth` code / +86 key stay internal; the 1.05 factor
  // is tuned for northern China (Jiuding's domestic heating market), which is
  // the only China record we carry. Aliases keep "china"/"中国" matching it.
  { code: "cnNorth", zh: "中国", en: "China", ru: "Китай", factor: 1.05 },
  { code: "pl", zh: "波兰", en: "Poland", ru: "Польша", factor: 1.05 },
  { code: "cz", zh: "捷克", en: "Czechia", ru: "Чехия", factor: 1.05 },
  { code: "sk", zh: "斯洛伐克", en: "Slovakia", ru: "Словакия", factor: 1.05 },
  { code: "ro", zh: "罗马尼亚", en: "Romania", ru: "Румыния", factor: 1.05 },
  { code: "hu", zh: "匈牙利", en: "Hungary", ru: "Венгрия", factor: 1.05 },
  { code: "bg", zh: "保加利亚", en: "Bulgaria", ru: "Болгария", factor: 1.05 },
  { code: "ge", zh: "格鲁吉亚", en: "Georgia", ru: "Грузия", factor: 1.05 },
  { code: "am", zh: "亚美尼亚", en: "Armenia", ru: "Армения", factor: 1.05 },
  { code: "az", zh: "阿塞拜疆", en: "Azerbaijan", ru: "Азербайджан", factor: 1.05 },
  { code: "md", zh: "摩尔多瓦", en: "Moldova", ru: "Молдавия", factor: 1.05 },

  // 1.00 — temperate
  { code: "de", zh: "德国", en: "Germany", ru: "Германия", factor: 1.0 },
  { code: "gb", zh: "英国", en: "United Kingdom", ru: "Великобритания", factor: 1.0 },
  { code: "fr", zh: "法国", en: "France", ru: "Франция", factor: 1.0 },
  { code: "nl", zh: "荷兰", en: "Netherlands", ru: "Нидерланды", factor: 1.0 },
  { code: "be", zh: "比利时", en: "Belgium", ru: "Бельгия", factor: 1.0 },
  { code: "at", zh: "奥地利", en: "Austria", ru: "Австрия", factor: 1.0 },
  { code: "ch", zh: "瑞士", en: "Switzerland", ru: "Швейцария", factor: 1.0 },
  { code: "dk", zh: "丹麦", en: "Denmark", ru: "Дания", factor: 1.0 },
  { code: "us", zh: "美国", en: "United States", ru: "США", factor: 1.0 },
  { code: "jp", zh: "日本", en: "Japan", ru: "Япония", factor: 1.0 },
  { code: "kr", zh: "韩国", en: "South Korea", ru: "Южная Корея", factor: 1.0 },
  { code: "tr", zh: "土耳其", en: "Turkey", ru: "Турция", factor: 1.0 },
  { code: "rs", zh: "塞尔维亚", en: "Serbia", ru: "Сербия", factor: 1.0 },
  { code: "hr", zh: "克罗地亚", en: "Croatia", ru: "Хорватия", factor: 1.0 },
  { code: "si", zh: "斯洛文尼亚", en: "Slovenia", ru: "Словения", factor: 1.0 },
  { code: "lu", zh: "卢森堡", en: "Luxembourg", ru: "Люксембург", factor: 1.0 },
  { code: "ie", zh: "爱尔兰", en: "Ireland", ru: "Ирландия", factor: 1.0 },

  // 0.90 — milder
  { code: "it", zh: "意大利", en: "Italy", ru: "Италия", factor: 0.9 },
  { code: "es", zh: "西班牙", en: "Spain", ru: "Испания", factor: 0.9 },
  { code: "pt", zh: "葡萄牙", en: "Portugal", ru: "Португалия", factor: 0.9 },
  { code: "gr", zh: "希腊", en: "Greece", ru: "Греция", factor: 0.9 },
  { code: "ir", zh: "伊朗", en: "Iran", ru: "Иран", factor: 0.9 },
  { code: "iq", zh: "伊拉克", en: "Iraq", ru: "Ирак", factor: 0.9 },

  // ── Global coverage (Kathy 2026-12-01: full world list, not only our
  // heating-market customers). Non-heating-market countries carry the OTHER
  // fallback factor 1.00 — the calculator treats them like "Other"; the
  // contact/quick-inquiry forms just capture the country + dial code.
  // Names: zh/en/ru (es/mn pages fall back to English, same as above).
  // Europe (rest)
  { code: "al", zh: "阿尔巴尼亚", en: "Albania", ru: "Албания", factor: 1.0 },
  { code: "ad", zh: "安道尔", en: "Andorra", ru: "Андорра", factor: 1.0 },
  { code: "ba", zh: "波黑", en: "Bosnia and Herzegovina", ru: "Босния и Герцеговина", factor: 1.0 },
  { code: "cy", zh: "塞浦路斯", en: "Cyprus", ru: "Кипр", factor: 1.0 },
  { code: "li", zh: "列支敦士登", en: "Liechtenstein", ru: "Лихтенштейн", factor: 1.0 },
  { code: "mt", zh: "马耳他", en: "Malta", ru: "Мальта", factor: 1.0 },
  { code: "mc", zh: "摩纳哥", en: "Monaco", ru: "Монако", factor: 1.0 },
  { code: "me", zh: "黑山", en: "Montenegro", ru: "Черногория", factor: 1.0 },
  { code: "mk", zh: "北马其顿", en: "North Macedonia", ru: "Северная Македония", factor: 1.0 },
  { code: "sm", zh: "圣马力诺", en: "San Marino", ru: "Сан-Марино", factor: 1.0 },
  { code: "va", zh: "梵蒂冈", en: "Vatican City", ru: "Ватикан", factor: 1.0 },
  // Asia & Middle East (rest)
  { code: "af", zh: "阿富汗", en: "Afghanistan", ru: "Афганистан", factor: 1.0 },
  { code: "bh", zh: "巴林", en: "Bahrain", ru: "Бахрейн", factor: 1.0 },
  { code: "bd", zh: "孟加拉国", en: "Bangladesh", ru: "Бангладеш", factor: 1.0 },
  { code: "bt", zh: "不丹", en: "Bhutan", ru: "Бутан", factor: 1.0 },
  { code: "bn", zh: "文莱", en: "Brunei", ru: "Бруней", factor: 1.0 },
  { code: "kh", zh: "柬埔寨", en: "Cambodia", ru: "Камбоджа", factor: 1.0 },
  { code: "hk", zh: "中国香港", en: "Hong Kong (China)", ru: "Гонконг (Китай)", factor: 1.0 },
  { code: "mo", zh: "中国澳门", en: "Macao (China)", ru: "Макао (Китай)", factor: 1.0 },
  { code: "tw", zh: "中国台湾", en: "Taiwan (China)", ru: "Тайвань (Китай)", factor: 1.0 },
  { code: "in", zh: "印度", en: "India", ru: "Индия", factor: 1.0 },
  { code: "id", zh: "印度尼西亚", en: "Indonesia", ru: "Индонезия", factor: 1.0 },
  { code: "il", zh: "以色列", en: "Israel", ru: "Израиль", factor: 1.0 },
  { code: "jo", zh: "约旦", en: "Jordan", ru: "Иордания", factor: 1.0 },
  { code: "kw", zh: "科威特", en: "Kuwait", ru: "Кувейт", factor: 1.0 },
  { code: "la", zh: "老挝", en: "Laos", ru: "Лаос", factor: 1.0 },
  { code: "lb", zh: "黎巴嫩", en: "Lebanon", ru: "Ливан", factor: 1.0 },
  { code: "my", zh: "马来西亚", en: "Malaysia", ru: "Малайзия", factor: 1.0 },
  { code: "mv", zh: "马尔代夫", en: "Maldives", ru: "Мальдивы", factor: 1.0 },
  { code: "mm", zh: "缅甸", en: "Myanmar", ru: "Мьянма", factor: 1.0 },
  { code: "np", zh: "尼泊尔", en: "Nepal", ru: "Непал", factor: 1.0 },
  { code: "kp", zh: "朝鲜", en: "North Korea", ru: "КНДР", factor: 1.0 },
  { code: "om", zh: "阿曼", en: "Oman", ru: "Оман", factor: 1.0 },
  { code: "pk", zh: "巴基斯坦", en: "Pakistan", ru: "Пакистан", factor: 1.0 },
  { code: "ps", zh: "巴勒斯坦", en: "Palestine", ru: "Палестина", factor: 1.0 },
  { code: "ph", zh: "菲律宾", en: "Philippines", ru: "Филиппины", factor: 1.0 },
  { code: "qa", zh: "卡塔尔", en: "Qatar", ru: "Катар", factor: 1.0 },
  { code: "sa", zh: "沙特阿拉伯", en: "Saudi Arabia", ru: "Саудовская Аравия", factor: 1.0 },
  { code: "sg", zh: "新加坡", en: "Singapore", ru: "Сингапур", factor: 1.0 },
  { code: "lk", zh: "斯里兰卡", en: "Sri Lanka", ru: "Шри-Ланка", factor: 1.0 },
  { code: "sy", zh: "叙利亚", en: "Syria", ru: "Сирия", factor: 1.0 },
  { code: "th", zh: "泰国", en: "Thailand", ru: "Таиланд", factor: 1.0 },
  { code: "tl", zh: "东帝汶", en: "Timor-Leste", ru: "Восточный Тимор", factor: 1.0 },
  { code: "ae", zh: "阿联酋", en: "United Arab Emirates", ru: "ОАЭ", factor: 1.0 },
  { code: "vn", zh: "越南", en: "Vietnam", ru: "Вьетнам", factor: 1.0 },
  { code: "ye", zh: "也门", en: "Yemen", ru: "Йемен", factor: 1.0 },
  // Africa
  { code: "dz", zh: "阿尔及利亚", en: "Algeria", ru: "Алжир", factor: 1.0 },
  { code: "ao", zh: "安哥拉", en: "Angola", ru: "Ангола", factor: 1.0 },
  { code: "bj", zh: "贝宁", en: "Benin", ru: "Бенин", factor: 1.0 },
  { code: "bw", zh: "博茨瓦纳", en: "Botswana", ru: "Ботсвана", factor: 1.0 },
  { code: "bf", zh: "布基纳法索", en: "Burkina Faso", ru: "Буркина-Фасо", factor: 1.0 },
  { code: "bi", zh: "布隆迪", en: "Burundi", ru: "Бурунди", factor: 1.0 },
  { code: "cv", zh: "佛得角", en: "Cabo Verde", ru: "Кабо-Верде", factor: 1.0 },
  { code: "cm", zh: "喀麦隆", en: "Cameroon", ru: "Камерун", factor: 1.0 },
  { code: "cf", zh: "中非", en: "Central African Republic", ru: "ЦАР", factor: 1.0 },
  { code: "td", zh: "乍得", en: "Chad", ru: "Чад", factor: 1.0 },
  { code: "km", zh: "科摩罗", en: "Comoros", ru: "Коморы", factor: 1.0 },
  { code: "cg", zh: "刚果（布）", en: "Congo (Republic)", ru: "Конго", factor: 1.0 },
  { code: "cd", zh: "刚果（金）", en: "DR Congo", ru: "ДР Конго", factor: 1.0 },
  { code: "ci", zh: "科特迪瓦", en: "Cote d'Ivoire", ru: "Кот-д'Ивуар", factor: 1.0 },
  { code: "dj", zh: "吉布提", en: "Djibouti", ru: "Джибути", factor: 1.0 },
  { code: "eg", zh: "埃及", en: "Egypt", ru: "Египет", factor: 1.0 },
  { code: "gq", zh: "赤道几内亚", en: "Equatorial Guinea", ru: "Экваториальная Гвинея", factor: 1.0 },
  { code: "er", zh: "厄立特里亚", en: "Eritrea", ru: "Эритрея", factor: 1.0 },
  { code: "sz", zh: "斯威士兰", en: "Eswatini", ru: "Эсватини", factor: 1.0 },
  { code: "et", zh: "埃塞俄比亚", en: "Ethiopia", ru: "Эфиопия", factor: 1.0 },
  { code: "ga", zh: "加蓬", en: "Gabon", ru: "Габон", factor: 1.0 },
  { code: "gm", zh: "冈比亚", en: "Gambia", ru: "Гамбия", factor: 1.0 },
  { code: "gh", zh: "加纳", en: "Ghana", ru: "Гана", factor: 1.0 },
  { code: "gn", zh: "几内亚", en: "Guinea", ru: "Гвинея", factor: 1.0 },
  { code: "gw", zh: "几内亚比绍", en: "Guinea-Bissau", ru: "Гвинея-Бисау", factor: 1.0 },
  { code: "ke", zh: "肯尼亚", en: "Kenya", ru: "Кения", factor: 1.0 },
  { code: "ls", zh: "莱索托", en: "Lesotho", ru: "Лесото", factor: 1.0 },
  { code: "lr", zh: "利比里亚", en: "Liberia", ru: "Либерия", factor: 1.0 },
  { code: "ly", zh: "利比亚", en: "Libya", ru: "Ливия", factor: 1.0 },
  { code: "mg", zh: "马达加斯加", en: "Madagascar", ru: "Мадагаскар", factor: 1.0 },
  { code: "mw", zh: "马拉维", en: "Malawi", ru: "Малави", factor: 1.0 },
  { code: "ml", zh: "马里", en: "Mali", ru: "Мали", factor: 1.0 },
  { code: "mr", zh: "毛里塔尼亚", en: "Mauritania", ru: "Мавритания", factor: 1.0 },
  { code: "mu", zh: "毛里求斯", en: "Mauritius", ru: "Маврикий", factor: 1.0 },
  { code: "ma", zh: "摩洛哥", en: "Morocco", ru: "Марокко", factor: 1.0 },
  { code: "mz", zh: "莫桑比克", en: "Mozambique", ru: "Мозамбик", factor: 1.0 },
  { code: "na", zh: "纳米比亚", en: "Namibia", ru: "Намибия", factor: 1.0 },
  { code: "ne", zh: "尼日尔", en: "Niger", ru: "Нигер", factor: 1.0 },
  { code: "ng", zh: "尼日利亚", en: "Nigeria", ru: "Нигерия", factor: 1.0 },
  { code: "rw", zh: "卢旺达", en: "Rwanda", ru: "Руанда", factor: 1.0 },
  { code: "st", zh: "圣多美和普林西比", en: "Sao Tome and Principe", ru: "Сан-Томе и Принсипи", factor: 1.0 },
  { code: "sn", zh: "塞内加尔", en: "Senegal", ru: "Сенегал", factor: 1.0 },
  { code: "sc", zh: "塞舌尔", en: "Seychelles", ru: "Сейшелы", factor: 1.0 },
  { code: "sl", zh: "塞拉利昂", en: "Sierra Leone", ru: "Сьерра-Леоне", factor: 1.0 },
  { code: "so", zh: "索马里", en: "Somalia", ru: "Сомали", factor: 1.0 },
  { code: "za", zh: "南非", en: "South Africa", ru: "ЮАР", factor: 1.0 },
  { code: "ss", zh: "南苏丹", en: "South Sudan", ru: "Южный Судан", factor: 1.0 },
  { code: "sd", zh: "苏丹", en: "Sudan", ru: "Судан", factor: 1.0 },
  { code: "tz", zh: "坦桑尼亚", en: "Tanzania", ru: "Танзания", factor: 1.0 },
  { code: "tg", zh: "多哥", en: "Togo", ru: "Того", factor: 1.0 },
  { code: "tn", zh: "突尼斯", en: "Tunisia", ru: "Тунис", factor: 1.0 },
  { code: "ug", zh: "乌干达", en: "Uganda", ru: "Уганда", factor: 1.0 },
  { code: "zm", zh: "赞比亚", en: "Zambia", ru: "Замбия", factor: 1.0 },
  { code: "zw", zh: "津巴布韦", en: "Zimbabwe", ru: "Зимбабве", factor: 1.0 },
  // Americas
  { code: "ag", zh: "安提瓜和巴布达", en: "Antigua and Barbuda", ru: "Антигуа и Барбуда", factor: 1.0 },
  { code: "ar", zh: "阿根廷", en: "Argentina", ru: "Аргентина", factor: 1.0 },
  { code: "bs", zh: "巴哈马", en: "Bahamas", ru: "Багамы", factor: 1.0 },
  { code: "bb", zh: "巴巴多斯", en: "Barbados", ru: "Барбадос", factor: 1.0 },
  { code: "bz", zh: "伯利兹", en: "Belize", ru: "Белиз", factor: 1.0 },
  { code: "bo", zh: "玻利维亚", en: "Bolivia", ru: "Боливия", factor: 1.0 },
  { code: "br", zh: "巴西", en: "Brazil", ru: "Бразилия", factor: 1.0 },
  { code: "cl", zh: "智利", en: "Chile", ru: "Чили", factor: 1.0 },
  { code: "co", zh: "哥伦比亚", en: "Colombia", ru: "Колумбия", factor: 1.0 },
  { code: "cr", zh: "哥斯达黎加", en: "Costa Rica", ru: "Коста-Рика", factor: 1.0 },
  { code: "cu", zh: "古巴", en: "Cuba", ru: "Куба", factor: 1.0 },
  { code: "dm", zh: "多米尼克", en: "Dominica", ru: "Доминика", factor: 1.0 },
  { code: "do", zh: "多米尼加", en: "Dominican Republic", ru: "Доминиканская Республика", factor: 1.0 },
  { code: "ec", zh: "厄瓜多尔", en: "Ecuador", ru: "Эквадор", factor: 1.0 },
  { code: "sv", zh: "萨尔瓦多", en: "El Salvador", ru: "Сальвадор", factor: 1.0 },
  { code: "gd", zh: "格林纳达", en: "Grenada", ru: "Гренада", factor: 1.0 },
  { code: "gt", zh: "危地马拉", en: "Guatemala", ru: "Гватемала", factor: 1.0 },
  { code: "gy", zh: "圭亚那", en: "Guyana", ru: "Гайана", factor: 1.0 },
  { code: "ht", zh: "海地", en: "Haiti", ru: "Гаити", factor: 1.0 },
  { code: "hn", zh: "洪都拉斯", en: "Honduras", ru: "Гондурас", factor: 1.0 },
  { code: "jm", zh: "牙买加", en: "Jamaica", ru: "Ямайка", factor: 1.0 },
  { code: "mx", zh: "墨西哥", en: "Mexico", ru: "Мексика", factor: 1.0 },
  { code: "ni", zh: "尼加拉瓜", en: "Nicaragua", ru: "Никарагуа", factor: 1.0 },
  { code: "pa", zh: "巴拿马", en: "Panama", ru: "Панама", factor: 1.0 },
  { code: "py", zh: "巴拉圭", en: "Paraguay", ru: "Парагвай", factor: 1.0 },
  { code: "pe", zh: "秘鲁", en: "Peru", ru: "Перу", factor: 1.0 },
  { code: "kn", zh: "圣基茨和尼维斯", en: "Saint Kitts and Nevis", ru: "Сент-Китс и Невис", factor: 1.0 },
  { code: "lc", zh: "圣卢西亚", en: "Saint Lucia", ru: "Сент-Люсия", factor: 1.0 },
  { code: "vc", zh: "圣文森特和格林纳丁斯", en: "Saint Vincent and the Grenadines", ru: "Сент-Винсент и Гренадины", factor: 1.0 },
  { code: "sr", zh: "苏里南", en: "Suriname", ru: "Суринам", factor: 1.0 },
  { code: "tt", zh: "特立尼达和多巴哥", en: "Trinidad and Tobago", ru: "Тринидад и Тобаго", factor: 1.0 },
  { code: "uy", zh: "乌拉圭", en: "Uruguay", ru: "Уругвай", factor: 1.0 },
  { code: "ve", zh: "委内瑞拉", en: "Venezuela", ru: "Венесуэла", factor: 1.0 },
  // Oceania
  { code: "au", zh: "澳大利亚", en: "Australia", ru: "Австралия", factor: 1.0 },
  { code: "fj", zh: "斐济", en: "Fiji", ru: "Фиджи", factor: 1.0 },
  { code: "ki", zh: "基里巴斯", en: "Kiribati", ru: "Кирибати", factor: 1.0 },
  { code: "mh", zh: "马绍尔群岛", en: "Marshall Islands", ru: "Маршалловы Острова", factor: 1.0 },
  { code: "fm", zh: "密克罗尼西亚", en: "Micronesia", ru: "Микронезия", factor: 1.0 },
  { code: "nr", zh: "瑙鲁", en: "Nauru", ru: "Науру", factor: 1.0 },
  { code: "nz", zh: "新西兰", en: "New Zealand", ru: "Новая Зеландия", factor: 1.0 },
  { code: "pw", zh: "帕劳", en: "Palau", ru: "Палау", factor: 1.0 },
  { code: "pg", zh: "巴布亚新几内亚", en: "Papua New Guinea", ru: "Папуа — Новая Гвинея", factor: 1.0 },
  { code: "ws", zh: "萨摩亚", en: "Samoa", ru: "Самоа", factor: 1.0 },
  { code: "sb", zh: "所罗门群岛", en: "Solomon Islands", ru: "Соломоновы Острова", factor: 1.0 },
  { code: "to", zh: "汤加", en: "Tonga", ru: "Тонга", factor: 1.0 },
  { code: "tv", zh: "图瓦卢", en: "Tuvalu", ru: "Тувалу", factor: 1.0 },
  { code: "vu", zh: "瓦努阿图", en: "Vanuatu", ru: "Вануату", factor: 1.0 },
];

// Fallback bucket — used when nothing is selected or "Other" is chosen.
export const OTHER_FACTOR = 1.0;

const DISPLAY_LOCALES = new Set(["zh", "en", "ru", "mn", "es"]);

const MN_NAMES = mnNames as Record<string, string>;
const ES_NAMES = esNames as Record<string, string>;

// Readable name for a country in the current page language.
export function countryName(c: Country, locale: string): string {
  if (locale === "zh") return c.zh;
  if (locale === "ru") return c.ru;
  if (locale === "mn") return MN_NAMES[c.code] ?? c.en;
  if (locale === "es") return ES_NAMES[c.code] ?? c.en;
  return c.en;
}

// Collator for sorting country names in the page language (zh → pinyin order,
// ru/mn → Cyrillic order, es → Spanish order). Cached per locale.
const COLLATORS = new Map<string, Intl.Collator>();
function collatorFor(locale: string): Intl.Collator {
  const key = DISPLAY_LOCALES.has(locale) ? locale : "en";
  let col = COLLATORS.get(key);
  if (!col) {
    col = new Intl.Collator(key, { sensitivity: "base" });
    COLLATORS.set(key, col);
  }
  return col;
}

export function compareCountries(a: Country, b: Country, locale: string): number {
  return collatorFor(locale).compare(countryName(a, locale), countryName(b, locale));
}

// Every localized name of a country (zh/en/ru/mn/es), for search.
function allNames(c: Country): string[] {
  const out = [c.zh, c.en, c.ru];
  if (MN_NAMES[c.code]) out.push(MN_NAMES[c.code]);
  if (ES_NAMES[c.code]) out.push(ES_NAMES[c.code]);
  return out;
}

// Resolve an ISO-3166 alpha-2 country code (e.g. the "RU" / "GB" value from
// Vercel's `x-vercel-ip-country` header) to one of our Country records, so the
// contact/quick forms can pre-select the visitor's country. Case-insensitive.
// "CN" maps to our "cnNorth" record (the only China entry we carry). Returns
// null when we don't carry that country (the UI then falls back to no
// pre-selection, which is fine — the field stays user-editable).
export function countryByIso(iso: string | null | undefined): Country | null {
  if (!iso) return null;
  const code = iso.trim().toLowerCase();
  if (!code) return null;
  if (code === "cn") return COUNTRIES.find((c) => c.code === "cnNorth") ?? null;
  return COUNTRIES.find((c) => c.code === code) ?? null;
}

// Extra searchable terms per country code, beyond the zh/en/ru names already
// carried: the ISO code variants, common English alternates, and the local
// Spanish / Mongolian names so a visitor on the es / mn pages can type the name
// in their own language. Only entries that add value over zh/en/ru are listed.
const COUNTRY_ALIASES: Record<string, string[]> = {
  mn: ["mongolia", "монгол", "монгол улс"],
  ru: ["russia", "russian federation", "rf", "rusia", "russie", "rossiya", "орос"],
  kz: ["kazakhstan", "kazajistan", "казахстан"],
  by: ["belarus", "bielorrusia"],
  ua: ["ukraine", "ucrania"],
  kg: ["kyrgyzstan", "kirguistan"],
  uz: ["uzbekistan"],
  fi: ["finland", "finlandia"],
  no: ["norway", "noruega"],
  se: ["sweden", "suecia"],
  is: ["iceland", "islandia"],
  ca: ["canada"],
  ee: ["estonia"],
  lv: ["latvia", "letonia"],
  lt: ["lithuania", "lituania"],
  cnNorth: ["china", "cn", "prc", "northern china", "хятад", "中国", "北方"],
  pl: ["poland", "polonia"],
  cz: ["czech republic", "czechia", "chequia"],
  sk: ["slovakia", "eslovaquia"],
  ro: ["romania", "rumania"],
  hu: ["hungary", "hungria"],
  bg: ["bulgaria"],
  ge: ["georgia"],
  am: ["armenia"],
  az: ["azerbaijan", "azerbaiyan"],
  md: ["moldova", "moldavia"],
  de: ["germany", "deutschland", "alemania"],
  gb: ["uk", "gb", "great britain", "britain", "england", "reino unido", "великобритания", "英格兰", "英"],
  fr: ["france", "francia"],
  nl: ["holland", "netherlands", "paises bajos"],
  be: ["belgium", "belgica"],
  at: ["austria"],
  ch: ["switzerland", "suiza"],
  dk: ["denmark", "dinamarca"],
  us: ["usa", "us", "united states", "united states of america", "america", "estados unidos", "美利坚"],
  jp: ["japan", "japon"],
  kr: ["korea", "south korea", "republic of korea", "corea del sur", "韩"],
  tr: ["turkey", "turkiye", "turquia"],
  rs: ["serbia"],
  hr: ["croatia", "croacia"],
  si: ["slovenia", "eslovenia"],
  lu: ["luxembourg", "luxemburgo"],
  ie: ["ireland", "irlanda"],
  it: ["italy", "italia"],
  es: ["spain", "espana", "españa"],
  pt: ["portugal"],
  gr: ["greece", "grecia"],
  ir: ["iran"],
  iq: ["iraq"],
};

// Normalize for comparison: lowercase + strip diacritics (so "España" matches
// "espana", "Türkiye" matches "turkiye"). Cyrillic / CJK pass through unchanged.
function normalizeTerm(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").trim();
}

// Bounded Levenshtein edit distance, for "tolerate a letter or two typed wrong".
// Early-outs when the length gap already exceeds our tolerance.
function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 3;
  const dp = Array.from({ length: m + 1 }, (_, i) => i);
  for (let j = 1; j <= n; j++) {
    let prev = dp[0];
    dp[0] = j;
    for (let i = 1; i <= m; i++) {
      const tmp = dp[i];
      dp[i] = Math.min(
        dp[i] + 1,
        dp[i - 1] + 1,
        prev + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      prev = tmp;
    }
  }
  return dp[m];
}

// Fuzzy, multilingual country match. Matches a substring of any name (zh / en /
// ru / Spanish / Mongolian), the ISO code, or a common alias ("uk", "USA",
// "Great Britain", "Россия", "España"), and tolerates one or two mistyped
// letters on queries of 4+ characters. So "ing"→Kingdom, "uk"→United Kingdom,
// "俄"/"Россия"→Russia, "Kazak"/"Kazakstan"→Kazakhstan all resolve.
export function matchesCountry(c: Country, query: string): boolean {
  const q = normalizeTerm(query);
  if (!q) return true;
  const targets = [...allNames(c), c.code, ...(COUNTRY_ALIASES[c.code] || [])].map(
    normalizeTerm,
  );
  // 1) Substring match — covers partial names, codes, Cyrillic/CJK queries.
  if (targets.some((t) => t.includes(q))) return true;
  // 2) Typo tolerance — only for 4+ char queries, compared token-by-token so a
  //    single mistyped word still matches (≤1 edit short, ≤2 for 7+ chars).
  if (q.length >= 4) {
    const tol = q.length >= 7 ? 2 : 1;
    for (const t of targets) {
      for (const tok of t.split(/\s+/)) {
        if (tok.length >= 3 && editDistance(q, tok) <= tol) return true;
      }
    }
  }
  return false;
}

// ─────────────────────────────────────────────────────────────────────────
// Ranked search + grouped ordering (added 2026-12-01, 鲁总 feedback)
// ─────────────────────────────────────────────────────────────────────────

// "常用/priority" markets, pinned as a SEPARATE labeled group at the top of the
// dropdown when the search box is empty. Order here is the display order of the
// group (it is NOT re-sorted A–Z — these are curated by business importance).
// Every code MUST exist in COUNTRIES.
export const PRIORITY_CODES: string[] = [
  "ru", // Russia
  "kz", // Kazakhstan
  "by", // Belarus
  "ua", // Ukraine
  "uz", // Uzbekistan
  "kg", // Kyrgyzstan
  "mn", // Mongolia
];

// The priority ("常用") countries, in curated order, for the pinned top group.
export const PRIORITY_COUNTRIES: Country[] = PRIORITY_CODES.map(
  (code) => COUNTRIES.find((c) => c.code === code),
).filter((c): c is Country => Boolean(c));

// The full list sorted A–Z by English name (locale-independent, stable). This
// is the complete searchable set; searchCountries() ranks over all of COUNTRIES.
export const COUNTRIES_AZ: Country[] = [...COUNTRIES].sort((a, b) =>
  a.en.localeCompare(b.en, "en"),
);

// A–Z list with the 常用/priority countries removed, for the empty-state browse
// list ONLY. The priority countries are already pinned in the labeled 常用 group
// above, so showing them again in the A–Z list below is a duplicate (店小二
// 2026-12-01). Search is unaffected — searchCountries() still covers ALL
// countries, so typing "Russia"/"Belarus" still finds the priority ones.
const PRIORITY_CODE_SET = new Set(PRIORITY_CODES);
export const COUNTRIES_AZ_NON_PRIORITY: Country[] = COUNTRIES_AZ.filter(
  (c) => !PRIORITY_CODE_SET.has(c.code),
);

// Same browse list, sorted by the country name IN THE PAGE LANGUAGE (zh pinyin,
// ru/mn Cyrillic, es Spanish) — what the dropdown shows on a localized page.
const AZ_BY_LOCALE = new Map<string, Country[]>();
export function countriesAzNonPriority(locale: string): Country[] {
  let list = AZ_BY_LOCALE.get(locale);
  if (!list) {
    list = [...COUNTRIES_AZ_NON_PRIORITY].sort((a, b) => compareCountries(a, b, locale));
    AZ_BY_LOCALE.set(locale, list);
  }
  return list;
}

// Match strength for a country against a query. Higher = better; 0 = no match.
// Ranking (highest first):
//   4  English name starts with the query (prefix)   → "S" surfaces Serbia…
//   3  an English alias starts with the query        → "uk" → United Kingdom
//   2  a zh/ru/alias/code name STARTS with the query  → "Рос" → Russia
//   1  substring hit anywhere (incl. CJK/Cyrillic)    → "俄"/"ing"→Kingdom
//   0  no direct hit (typo tolerance handled separately, ranks just below 1)
// Prefix (4/3/2) always beats substring (1), so typing one letter surfaces the
// countries whose NAME begins with that letter, not every substring coincidence
// (this is why a lone "C" no longer wrongly pulls up Ukraine via "ucrania").
function matchStrength(c: Country, q: string, locale?: string): number {
  if (!q) return 0;
  const en = normalizeTerm(c.en);
  if (en.startsWith(q)) return 4;
  // The name in the page language counts as much as the English name.
  if (locale && locale !== "en" && normalizeTerm(countryName(c, locale)).startsWith(q)) return 4;

  const aliases = (COUNTRY_ALIASES[c.code] || []).map(normalizeTerm);
  // An ASCII/Latin alias prefix (e.g. "uk", "usa") is nearly as strong as the
  // English name prefix.
  if (aliases.some((a) => /^[a-z]/.test(a) && a.startsWith(q))) return 3;

  // Prefix on the localized names (zh/ru) or the ISO code / remaining aliases.
  const otherNames = [...allNames(c).filter((n) => n !== c.en), c.code, ...aliases].map(
    normalizeTerm,
  );
  if (otherNames.some((t) => t.startsWith(q))) return 2;

  // Substring anywhere — last resort, covers partial / CJK / Cyrillic queries.
  const all = [en, ...otherNames];
  if (all.some((t) => t.includes(q))) return 1;

  return 0;
}

// Ranked, de-duplicated search result for the dropdown. Prefix matches rank
// ABOVE substring matches; within the same rank, results are ordered A–Z by
// English name so the list is stable and scannable. Typo tolerance (the old
// bounded edit-distance) is kept but ranked BELOW every direct hit, so a clean
// prefix match is never buried under a fuzzy one. Returns [] for queries that
// match nothing (the UI then shows only the "Other" row).
//
// Match breadth scales with query length (店小二 2026-12-01):
//   • exactly 1 char  → ONLY English-NAME prefix matches (rank 4). A lone "C"
//     then surfaces Canada/Croatia/Czechia and nothing else — no alias/code/
//     substring leakage (Switzerland via "ch", United States via "usa", etc.).
//   • 2+ chars        → full ranking (english prefix > alias prefix > localized/
//     code prefix > substring > fuzzy), as before.
//
// `locale` (optional): the page language. A single character then also matches
// the prefix of the country name in that language (so "俄" on /zh or "О" on /mn
// works), and ties are ordered by that language's alphabet instead of English.
export function searchCountries(query: string, locale?: string): Country[] {
  const q = normalizeTerm(query);
  if (!q) return COUNTRIES_AZ;

  const singleChar = q.length === 1;

  const scored: { c: Country; rank: number }[] = [];
  for (const c of COUNTRIES) {
    let rank: number;
    if (singleChar) {
      // One letter: English-name prefix only, nothing else — keeps the list
      // tight and relevant (only countries whose name begins with that letter).
      rank =
        normalizeTerm(c.en).startsWith(q) ||
        (locale && locale !== "en" && normalizeTerm(countryName(c, locale)).startsWith(q))
          ? 4
          : 0;
    } else {
      rank = matchStrength(c, q, locale);
      // Fuzzy fallback: only when there is no direct hit AND the query is long
      // enough to be a real (mistyped) word — never for 1–3 char queries, so a
      // single letter can never fuzzy-match an unrelated country.
      if (rank === 0 && q.length >= 4 && matchesCountry(c, q)) rank = 0.5;
    }
    if (rank > 0) scored.push({ c, rank });
  }

  scored.sort(
    (a, b) =>
      b.rank - a.rank ||
      (locale ? compareCountries(a.c, b.c, locale) : a.c.en.localeCompare(b.c.en, "en")),
  );
  return scored.map((s) => s.c);
}

export { DISPLAY_LOCALES };
