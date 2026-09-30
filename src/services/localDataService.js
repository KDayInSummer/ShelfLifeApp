import { parseDate } from '../utils/date.js'

const STORAGE_ITEMS_KEY = 'shelflife_items'
const STORAGE_CATEGORIES_KEY = 'shelflife_categories'
const STORAGE_SEQ_KEY = 'shelflife_seq'
const STORAGE_SETTINGS_KEY = 'shelflife_settings'

function read(key, fallback) {
  const raw = uni.getStorageSync(key)
  if (raw === '' || raw === null || raw === undefined) return fallback
  try {
    return JSON.parse(raw)
  } catch (e) {
    return fallback
  }
}

function write(key, value) {
  uni.setStorageSync(key, JSON.stringify(value))
}

function nextId(key) {
  const seq = read(STORAGE_SEQ_KEY, {})
  const id = (seq[key] || 0) + 1
  seq[key] = id
  write(STORAGE_SEQ_KEY, seq)
  return id
}

// 默认设置
function defaultSettings() {
  return {
    version: 'local', // 'local' | 'cloud'
    host: '',
    port: '',
    username: '',
    password: '',
    team: ''
  }
}

// 默认排序：按过期日期从近到远（最快过期的排前面），无过期日期的排在最后
function sortItems(list) {
  return list.slice().sort((a, b) => {
    const da = a.expiryDate ? parseDate(a.expiryDate).getTime() : Infinity
    const db = b.expiryDate ? parseDate(b.expiryDate).getTime() : Infinity
    if (da !== db) return da - db
    return String(a.name || '').localeCompare(String(b.name || ''))
  })
}

const service = {
  async init() {
    // 数据使用本地存储，无需额外初始化
  },

  // ---------- 分类 ----------
  async getCategories() {
    return read(STORAGE_CATEGORIES_KEY, [])
  },

  async saveCategory(category, isEdit) {
    let list = read(STORAGE_CATEGORIES_KEY, [])
    const name = String(category.name || '').trim()
    if (!name) throw new Error('分类名称不能为空')

    if (isEdit) {
      const idx = list.findIndex((c) => c.id === category.id)
      if (idx < 0) throw new Error('分类不存在')
      const oldName = list[idx].name
      // 重名检查（排除自身）
      if (list.some((c) => c.id !== category.id && c.name === name)) {
        throw new Error('分类名称已存在')
      }
      list[idx] = { ...list[idx], name }
      // 同步更新物品中的分类名称
      const items = read(STORAGE_ITEMS_KEY, [])
      items.forEach((it) => {
        if (it.category === oldName) it.category = name
      })
      write(STORAGE_ITEMS_KEY, items)
    } else {
      if (list.some((c) => c.name === name)) {
        throw new Error('分类名称已存在')
      }
      list.push({ id: nextId('category'), name })
    }
    write(STORAGE_CATEGORIES_KEY, list)
    return list
  },

  async deleteCategory(id) {
    let list = read(STORAGE_CATEGORIES_KEY, [])
    const cat = list.find((c) => c.id === id)
    list = list.filter((c) => c.id !== id)
    write(STORAGE_CATEGORIES_KEY, list)
    // 删除分类后，物品该分类置空（未分类）
    if (cat) {
      const items = read(STORAGE_ITEMS_KEY, [])
      items.forEach((it) => {
        if (it.category === cat.name) it.category = ''
      })
      write(STORAGE_ITEMS_KEY, items)
    }
    return list
  },

  // ---------- 物品 ----------
  async getItems() {
    return sortItems(read(STORAGE_ITEMS_KEY, []))
  },

  async saveItem(item, isEdit) {
    const list = read(STORAGE_ITEMS_KEY, [])
    const normalized = {
      ...item,
      name: String(item.name || '').trim(),
      category: item.category || '',
      productionDate: item.productionDate || '',
      shelfLifeValue: item.shelfLifeValue || '',
      shelfLifeUnit: item.shelfLifeUnit || '',
      expiryDate: item.expiryDate || '',
      note: String(item.note || '').trim()
    }
    if (isEdit) {
      const idx = list.findIndex((i) => i.id === item.id)
      if (idx >= 0) list[idx] = { ...list[idx], ...normalized }
    } else {
      list.push({ ...normalized, id: nextId('item') })
    }
    write(STORAGE_ITEMS_KEY, list)
    return list
  },

  async deleteItem(id) {
    let list = read(STORAGE_ITEMS_KEY, [])
    list = list.filter((i) => i.id !== id)
    write(STORAGE_ITEMS_KEY, list)
    return list
  },

  async clearAll() {
    write(STORAGE_ITEMS_KEY, [])
    write(STORAGE_CATEGORIES_KEY, [])
    write(STORAGE_SEQ_KEY, {})
  },

  // ---------- 设置 ----------
  async getSettings() {
    return { ...defaultSettings(), ...read(STORAGE_SETTINGS_KEY, {}) }
  },

  async saveSettings(settings) {
    write(STORAGE_SETTINGS_KEY, settings)
    return settings
  }
}

export default service
