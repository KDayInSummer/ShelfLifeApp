// 日期工具函数

export function pad(n) {
  return String(n).padStart(2, '0')
}

// 将 Date 格式化为 YYYY-MM-DD
export function formatDate(d) {
  const y = d.getFullYear()
  const m = pad(d.getMonth() + 1)
  const day = pad(d.getDate())
  return `${y}-${m}-${day}`
}

// 今天的日期字符串 YYYY-MM-DD
export function today() {
  return formatDate(new Date())
}

// 解析 YYYY-MM-DD 字符串为 Date（仅日期部分，本地时区）
export function parseDate(str) {
  if (!str) return null
  const parts = String(str).split('-').map(Number)
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null
  return new Date(parts[0], parts[1] - 1, parts[2])
}

// 在指定日期上增加 年/月/日，返回 YYYY-MM-DD
export function addDate(dateStr, value, unit) {
  const d = parseDate(dateStr)
  if (!d) return ''
  const v = Number(value)
  if (!v || Number.isNaN(v)) return ''
  if (unit === 'year') d.setFullYear(d.getFullYear() + v)
  else if (unit === 'month') d.setMonth(d.getMonth() + v)
  else if (unit === 'day') d.setDate(d.getDate() + v)
  return formatDate(d)
}

// 根据生产日期 + 保质期（数值 + 单位）计算保质期至
export function computeExpiry(productionDate, shelfLifeValue, shelfLifeUnit) {
  if (!productionDate || !shelfLifeValue || !shelfLifeUnit) return ''
  const unitMap = { '年': 'year', '月': 'month', '日': 'day' }
  return addDate(productionDate, shelfLifeValue, unitMap[shelfLifeUnit])
}

// 计算距离指定日期的天数（正数表示未来，负数表示已过期）
export function daysUntil(dateStr) {
  const d = parseDate(dateStr)
  if (!d) return null
  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  return Math.round((target - todayStart) / 86400000)
}
