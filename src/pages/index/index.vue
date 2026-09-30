<template>
  <view class="container">
    <!-- 筛选区 -->
    <view class="filter-card">
      <view class="search-row">
        <view class="search-box">
          <input
            class="search-input"
            type="text"
            v-model="filters.keyword"
            placeholder="按物品名称搜索"
            placeholder-class="search-placeholder"
          />
          <text v-if="filters.keyword" class="search-clear" @click="filters.keyword = ''">×</text>
        </view>
      </view>

      <view class="filter-row category-filter">
        <text class="filter-label">分类</text>
        <picker :range="categoryOptions" :value="categoryIndex" @change="onCategoryChange">
          <view class="filter-picker" :class="{ active: filters.category }">
            {{ categoryFilterText }}
          </view>
        </picker>
      </view>

      <view class="expiry-filter">
        <text class="expiry-label">保质期至</text>
        <picker :range="yearOptions" :value="yearIndex" @change="onYearChange">
          <view class="filter-picker small" :class="{ active: filters.year }">
            {{ filters.year ? filters.year + '年' : '年份' }}
          </view>
        </picker>
        <picker :range="monthOptions" :value="monthIndex" @change="onMonthChange">
          <view class="filter-picker small" :class="{ active: filters.month }">
            {{ filters.month ? filters.month + '月' : '月份' }}
          </view>
        </picker>
        <picker :range="dayOptions" :value="dayIndex" @change="onDayChange">
          <view class="filter-picker small" :class="{ active: filters.day }">
            {{ filters.day ? filters.day + '日' : '日期' }}
          </view>
        </picker>
      </view>

      <view v-if="hasFilter" class="filter-actions">
        <text class="reset-btn" @click="resetFilters">重置筛选</text>
      </view>
    </view>

    <!-- 概览 -->
    <view class="summary-row">
      <text class="summary-text">共 {{ filteredItems.length }} 件物品</text>
      <text class="summary-text warn" v-if="expiredCount > 0">已过期 {{ expiredCount }} 件</text>
      <text class="summary-text danger" v-if="soonCount > 0">7天内到期 {{ soonCount }} 件</text>
    </view>

    <!-- 物品列表 -->
    <view v-if="filteredItems.length" class="item-list">
      <view class="item-card" v-for="item in paginatedItems" :key="item.id" @click="openEditDialog(item)">
        <view class="item-main">
          <view class="item-left">
            <text class="item-name">{{ item.name }}</text>
            <text class="item-category" v-if="item.category">{{ item.category }}</text>
            <text class="item-category dim" v-else>未分类</text>
          </view>
          <view class="item-badge" :class="expiryStatus(item).type">
            {{ expiryStatus(item).text }}
          </view>
        </view>

        <view class="item-meta">
          <template v-if="item.productionDate || (item.shelfLifeValue && item.shelfLifeUnit) || item.expiryDate">
            <view class="meta-row">
              <text class="meta-item" v-if="item.productionDate">
                <text class="meta-label">生产日期</text>
                <text class="meta-value">{{ item.productionDate }}</text>
              </text>
              <text class="meta-item" v-if="item.shelfLifeValue && item.shelfLifeUnit">
                <text class="meta-label">保质期</text>
                <text class="meta-value">{{ item.shelfLifeValue }} {{ item.shelfLifeUnit }}</text>
              </text>
            </view>
            <view class="meta-row" v-if="item.expiryDate">
              <text class="meta-item">
                <text class="meta-label">保质期至</text>
                <text class="meta-value strong" :class="expiryStatus(item).type">{{ item.expiryDate }}</text>
              </text>
            </view>
          </template>
          <text v-else class="meta-empty">暂无日期信息</text>
        </view>

        <view class="item-note" v-if="item.note">
          <text class="note-label">备注</text>
          <text class="note-value">{{ item.note }}</text>
        </view>

        <view class="item-actions">
          <text class="action-btn" @click.stop="openEditDialog(item)">编辑</text>
          <text class="action-btn delete" @click.stop="deleteItem(item.id)">删除</text>
        </view>
      </view>

      <view class="pagination" v-if="totalPages > 1">
        <text class="page-btn" :class="{ disabled: currentPage === 1 }" @click="goPage(currentPage - 1)">上一页</text>
        <text class="page-info">{{ currentPage }} / {{ totalPages }}</text>
        <text class="page-btn" :class="{ disabled: currentPage === totalPages }" @click="goPage(currentPage + 1)">下一页</text>
      </view>
      <view class="page-jump" v-if="totalPages > 1">
        <text class="jump-label">跳至</text>
        <input class="jump-input" type="number" v-model="jumpPage" placeholder="页码" placeholder-class="jump-placeholder" @confirm="jumpToPage" />
        <text class="jump-btn" @click="jumpToPage">跳转</text>
      </view>
    </view>

    <!-- 空状态 -->
    <view v-else class="empty">
      <text class="empty-text">{{ items.length ? '没有符合筛选条件的物品' : '还没有物品记录' }}</text>
      <text class="empty-sub" v-if="!items.length">点击右下角 + 添加第一件物品</text>
    </view>

    <!-- 悬浮添加按钮 -->
    <view class="fab" @click="openAddDialog">
      <text class="fab-icon">＋</text>
    </view>

    <!-- 添加/编辑弹窗 -->
    <view class="modal" v-if="dialogVisible" @click="dialogVisible = false">
      <view class="modal-content" @click.stop>
        <text class="modal-title">{{ isEdit ? '编辑物品' : '添加物品' }}</text>

        <view class="form-item">
          <text class="form-label">物品名称 <text class="required">*</text></text>
          <input class="form-input" type="text" v-model="formData.name" placeholder="请输入物品名称" />
        </view>

        <view class="form-item">
          <text class="form-label">分类</text>
          <picker :range="categoryPickerOptions" :value="formCategoryIndex" @change="onFormCategoryChange">
            <view class="form-picker">{{ formData.category || '未分类' }}</view>
          </picker>
        </view>

        <view class="form-item">
          <text class="form-label">生产日期</text>
          <view class="date-row">
            <picker mode="date" :value="formData.productionDate || todayDate" @change="onProductionChange">
              <view class="form-picker" :class="{ placeholder: !formData.productionDate }">
                {{ formData.productionDate || '请选择生产日期' }}
              </view>
            </picker>
            <text v-if="formData.productionDate" class="clear-btn" @click="formData.productionDate = ''">×</text>
          </view>
        </view>

        <view class="form-item">
          <text class="form-label">保质期</text>
          <view class="shelf-row">
            <input
              class="shelf-input"
              type="number"
              v-model="formData.shelfLifeValue"
              placeholder="数值"
              placeholder-class="search-placeholder"
            />
            <picker :range="unitOptions" :value="unitIndex" @change="onUnitChange">
              <view class="unit-picker" :class="{ placeholder: !formData.shelfLifeUnit }">
                {{ formData.shelfLifeUnit || '单位' }}
              </view>
            </picker>
          </view>
        </view>

        <view class="form-item">
          <text class="form-label">保质期至</text>
          <view class="date-row">
            <picker mode="date" :value="formData.expiryDate || todayDate" @change="onExpiryChange">
              <view class="form-picker" :class="{ placeholder: !formData.expiryDate }">
                {{ formData.expiryDate || '请选择保质期至' }}
              </view>
            </picker>
            <text v-if="formData.expiryDate" class="clear-btn" @click="formData.expiryDate = ''">×</text>
          </view>
          <text class="form-hint" v-if="canAutoCompute && !formData.expiryDate">
            将根据生产日期 + 保质期自动计算为 {{ autoComputedExpiry }}
          </text>
        </view>

        <view class="form-item">
          <text class="form-label">备注</text>
          <textarea
            class="form-textarea"
            v-model="formData.note"
            placeholder="请输入备注（选填）"
            placeholder-class="search-placeholder"
            :maxlength="200"
          />
        </view>

        <view class="modal-buttons">
          <button class="btn-cancel" @click="dialogVisible = false">取消</button>
          <button class="btn-confirm" @click="saveItem">保存</button>
        </view>
      </view>
    </view>

    <view class="toast" v-if="toast.show">{{ toast.message }}</view>
  </view>
</template>

<script>
import localDataService from '../../services/localDataService.js'
import { today, computeExpiry, daysUntil } from '../../utils/date.js'

const UNIT_OPTIONS = ['年', '月', '日']
const UNCATEGORIZED = '__uncategorized__'

function emptyForm() {
  return {
    id: null,
    name: '',
    category: '',
    productionDate: '',
    shelfLifeValue: '',
    shelfLifeUnit: '',
    expiryDate: '',
    note: ''
  }
}

export default {
  data() {
    return {
      items: [],
      categories: [],
      filters: {
        keyword: '',
        category: '',
        year: '',
        month: '',
        day: ''
      },
      currentPage: 1,
      pageSize: 10,
      jumpPage: '',
      dialogVisible: false,
      isEdit: false,
      formData: emptyForm(),
      toast: { show: false, message: '' },
      todayDate: today()
    }
  },
  computed: {
    categoryOptions() {
      return ['全部分类', '未分类', ...this.categories.map((c) => c.name)]
    },
    categoryIndex() {
      const v = this.filters.category
      if (!v) return 0
      if (v === UNCATEGORIZED) return 1
      const idx = this.categories.findIndex((c) => c.name === v)
      return idx < 0 ? 0 : idx + 2
    },
    categoryFilterText() {
      if (!this.filters.category) return '全部分类'
      if (this.filters.category === UNCATEGORIZED) return '未分类'
      return this.filters.category
    },
    categoryPickerOptions() {
      return ['未分类', ...this.categories.map((c) => c.name)]
    },
    formCategoryIndex() {
      const idx = this.categories.findIndex((c) => c.name === this.formData.category)
      return idx < 0 ? 0 : idx + 1
    },
    unitOptions() {
      return UNIT_OPTIONS
    },
    unitIndex() {
      const idx = UNIT_OPTIONS.indexOf(this.formData.shelfLifeUnit)
      return idx < 0 ? 0 : idx
    },
    yearOptions() {
      const y = new Date().getFullYear()
      const arr = ['全部']
      for (let i = y - 1; i <= y + 10; i++) arr.push(String(i))
      return arr
    },
    yearIndex() {
      if (!this.filters.year) return 0
      const idx = this.yearOptions.indexOf(this.filters.year)
      return idx < 0 ? 0 : idx
    },
    monthOptions() {
      const arr = ['全部']
      for (let i = 1; i <= 12; i++) arr.push(String(i))
      return arr
    },
    monthIndex() {
      if (!this.filters.month) return 0
      const idx = this.monthOptions.indexOf(this.filters.month)
      return idx < 0 ? 0 : idx
    },
    dayOptions() {
      const arr = ['全部']
      for (let i = 1; i <= 31; i++) arr.push(String(i))
      return arr
    },
    dayIndex() {
      if (!this.filters.day) return 0
      const idx = this.dayOptions.indexOf(this.filters.day)
      return idx < 0 ? 0 : idx
    },
    hasFilter() {
      return !!(this.filters.keyword || this.filters.category || this.filters.year || this.filters.month || this.filters.day)
    },
    canAutoCompute() {
      return !!(this.formData.productionDate && this.formData.shelfLifeValue && this.formData.shelfLifeUnit)
    },
    autoComputedExpiry() {
      if (!this.canAutoCompute) return ''
      return computeExpiry(this.formData.productionDate, this.formData.shelfLifeValue, this.formData.shelfLifeUnit)
    },
    filteredItems() {
      let list = this.items
      if (this.filters.keyword) {
        const k = this.filters.keyword.toLowerCase()
        list = list.filter((i) => (i.name || '').toLowerCase().includes(k))
      }
      if (this.filters.category) {
        if (this.filters.category === UNCATEGORIZED) {
          list = list.filter((i) => !i.category)
        } else {
          list = list.filter((i) => (i.category || '') === this.filters.category)
        }
      }
      if (this.filters.year || this.filters.month || this.filters.day) {
        list = list.filter((i) => {
          if (!i.expiryDate) return false
          const parts = i.expiryDate.split('-').map(Number)
          if (this.filters.year && parts[0] !== Number(this.filters.year)) return false
          if (this.filters.month && parts[1] !== Number(this.filters.month)) return false
          if (this.filters.day && parts[2] !== Number(this.filters.day)) return false
          return true
        })
      }
      return list
    },
    expiredCount() {
      return this.filteredItems.filter((i) => {
        const d = daysUntil(i.expiryDate)
        return d !== null && d < 0
      }).length
    },
    soonCount() {
      return this.filteredItems.filter((i) => {
        const d = daysUntil(i.expiryDate)
        return d !== null && d >= 0 && d <= 7
      }).length
    },
    totalPages() {
      return Math.ceil(this.filteredItems.length / this.pageSize) || 1
    },
    paginatedItems() {
      const start = (this.currentPage - 1) * this.pageSize
      return this.filteredItems.slice(start, start + this.pageSize)
    }
  },
  watch: {
    'formData.productionDate': 'tryAutoFillExpiry',
    'formData.shelfLifeValue': 'tryAutoFillExpiry',
    'formData.shelfLifeUnit': 'tryAutoFillExpiry',
    filters: {
      deep: true,
      handler() {
        this.currentPage = 1
      }
    }
  },
  onLoad() {
    this.loadData()
  },
  onShow() {
    this.loadData()
  },
  methods: {
    showToast(message) {
      this.toast.message = message
      this.toast.show = true
      clearTimeout(this._toastTimer)
      this._toastTimer = setTimeout(() => {
        this.toast.show = false
      }, 2000)
    },
    async loadData() {
      this.categories = await localDataService.getCategories()
      this.items = await localDataService.getItems()
      if (this.currentPage > this.totalPages) {
        this.currentPage = Math.max(1, this.totalPages)
      }
    },
    goPage(page) {
      if (page < 1 || page > this.totalPages) return
      this.currentPage = page
    },
    jumpToPage() {
      const page = parseInt(this.jumpPage, 10)
      if (Number.isNaN(page)) {
        this.showToast('请输入页码')
        return
      }
      if (page < 1 || page > this.totalPages) {
        this.showToast('页码超出范围')
        return
      }
      this.goPage(page)
      this.jumpPage = ''
    },
    expiryStatus(item) {
      if (!item.expiryDate) return { text: '未设置', type: 'none' }
      const d = daysUntil(item.expiryDate)
      if (d === null) return { text: '未设置', type: 'none' }
      if (d < 0) return { text: '已过期 ' + (-d) + ' 天', type: 'expired' }
      if (d === 0) return { text: '今天到期', type: 'soon' }
      if (d <= 7) return { text: '剩余 ' + d + ' 天', type: 'soon' }
      if (d <= 30) return { text: '剩余 ' + d + ' 天', type: 'warn' }
      return { text: '剩余 ' + d + ' 天', type: 'ok' }
    },
    tryAutoFillExpiry() {
      if (this.formData.expiryDate) return
      if (this.canAutoCompute) {
        this.formData.expiryDate = this.autoComputedExpiry
      }
    },
    onCategoryChange(e) {
      const index = e.detail.value
      if (index === 0) {
        this.filters.category = ''
      } else if (index === 1) {
        this.filters.category = UNCATEGORIZED
      } else {
        this.filters.category = this.categories[index - 2].name
      }
    },
    onYearChange(e) {
      const index = e.detail.value
      this.filters.year = index === 0 ? '' : this.yearOptions[index]
    },
    onMonthChange(e) {
      const index = e.detail.value
      this.filters.month = index === 0 ? '' : this.monthOptions[index]
    },
    onDayChange(e) {
      const index = e.detail.value
      this.filters.day = index === 0 ? '' : this.dayOptions[index]
    },
    resetFilters() {
      this.filters = { keyword: '', category: '', year: '', month: '', day: '' }
    },
    onProductionChange(e) {
      this.formData.productionDate = e.detail.value
    },
    onExpiryChange(e) {
      this.formData.expiryDate = e.detail.value
    },
    onUnitChange(e) {
      this.formData.shelfLifeUnit = UNIT_OPTIONS[e.detail.value]
    },
    onFormCategoryChange(e) {
      const index = e.detail.value
      this.formData.category = index === 0 ? '' : this.categories[index - 1].name
    },
    openAddDialog() {
      this.isEdit = false
      this.formData = emptyForm()
      this.dialogVisible = true
    },
    openEditDialog(item) {
      this.isEdit = true
      this.formData = {
        id: item.id,
        name: item.name || '',
        category: item.category || '',
        productionDate: item.productionDate || '',
        shelfLifeValue: item.shelfLifeValue || '',
        shelfLifeUnit: item.shelfLifeUnit || '',
        expiryDate: item.expiryDate || '',
        note: item.note || ''
      }
      this.dialogVisible = true
    },
    async saveItem() {
      if (!this.formData.name || !this.formData.name.trim()) {
        this.showToast('请输入物品名称')
        return
      }
      const data = { ...this.formData, name: this.formData.name.trim() }
      // 保质期至为空时，尝试根据生产日期 + 保质期自动计算
      if (!data.expiryDate) {
        data.expiryDate = computeExpiry(data.productionDate, data.shelfLifeValue, data.shelfLifeUnit)
      }
      await localDataService.saveItem(data, this.isEdit)
      this.showToast(this.isEdit ? '物品已更新' : '物品已添加')
      this.dialogVisible = false
      await this.loadData()
    },
    deleteItem(id) {
      uni.showModal({
        title: '确认删除',
        content: '确定要删除这个物品吗？',
        success: async (res) => {
          if (res.confirm) {
            await localDataService.deleteItem(id)
            this.showToast('物品已删除')
            await this.loadData()
          }
        }
      })
    }
  }
}
</script>

<style scoped>
.container {
  min-height: 100vh;
  background: #f5f6f8;
  padding: 20rpx;
  padding-bottom: 160rpx;
}

/* 筛选区 */
.filter-card {
  background: #fff;
  border-radius: 20rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.04);
}

.search-row {
  margin-bottom: 20rpx;
}

.search-box {
  display: flex;
  align-items: center;
  height: 80rpx;
  padding: 0 24rpx;
  background: #f2f3f5;
  border-radius: 40rpx;
}

.search-input {
  flex: 1;
  height: 80rpx;
  font-size: 28rpx;
  color: #333;
}

.search-placeholder {
  color: #b0b3b8;
}

.search-clear {
  font-size: 40rpx;
  color: #b0b3b8;
  padding: 0 8rpx;
}

.filter-row {
  margin-bottom: 16rpx;
}

.category-filter {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.category-filter picker {
  flex: 1;
}

.filter-label {
  font-size: 24rpx;
  color: #999;
  flex-shrink: 0;
}

.filter-picker {
  height: 64rpx;
  line-height: 64rpx;
  padding: 0 24rpx;
  background: #f2f3f5;
  border-radius: 12rpx;
  font-size: 26rpx;
  color: #666;
  text-align: center;
}

.filter-picker.active {
  background: #e3f2fd;
  color: #1e88e5;
  font-weight: 500;
}

.expiry-filter {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.expiry-label {
  font-size: 24rpx;
  color: #999;
  flex-shrink: 0;
}

.filter-picker.small {
  flex: 1;
  padding: 0 8rpx;
  min-width: 0;
}

.filter-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 16rpx;
}

.reset-btn {
  font-size: 26rpx;
  color: #1e88e5;
  padding: 8rpx 20rpx;
}

/* 概览 */
.summary-row {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-bottom: 20rpx;
  padding: 0 8rpx;
}

.summary-text {
  font-size: 24rpx;
  color: #999;
}

.summary-text.warn {
  color: #fb8c00;
}

.summary-text.danger {
  color: #e53935;
}

/* 物品列表 */
.item-list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.item-card {
  background: #fff;
  border-radius: 20rpx;
  padding: 28rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.04);
}

.item-main {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 20rpx;
}

.item-left {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.item-name {
  font-size: 34rpx;
  font-weight: 600;
  color: #222;
}

.item-category {
  align-self: flex-start;
  font-size: 22rpx;
  color: #1e88e5;
  background: #e3f2fd;
  padding: 4rpx 16rpx;
  border-radius: 20rpx;
}

.item-category.dim {
  color: #999;
  background: #f0f0f0;
}

.item-badge {
  flex-shrink: 0;
  font-size: 22rpx;
  padding: 8rpx 16rpx;
  border-radius: 20rpx;
  margin-left: 16rpx;
}

.item-badge.expired {
  background: #fdecea;
  color: #e53935;
}

.item-badge.soon {
  background: #fff3e0;
  color: #fb8c00;
}

.item-badge.warn {
  background: #fffde7;
  color: #f9a825;
}

.item-badge.ok {
  background: #e3f2fd;
  color: #1e88e5;
}

.item-badge.none {
  background: #f0f0f0;
  color: #999;
}

.item-meta {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  padding: 16rpx 0;
  border-top: 1rpx solid #f2f3f5;
  margin-bottom: 12rpx;
}

.meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 24rpx;
}

.meta-empty {
  font-size: 24rpx;
  color: #b0b3b8;
}

.meta-item {
  display: flex;
  flex-direction: column;
  gap: 4rpx;
}

.meta-label {
  font-size: 22rpx;
  color: #b0b3b8;
}

.meta-label.dim {
  color: #b0b3b8;
}

.meta-value {
  font-size: 26rpx;
  color: #555;
}

.meta-value.strong {
  font-size: 30rpx;
  font-weight: 600;
  color: #222;
}

.meta-value.strong.expired {
  color: #e53935;
}

.meta-value.strong.soon {
  color: #fb8c00;
}

.meta-value.strong.warn {
  color: #f9a825;
}

.meta-value.strong.ok {
  color: #1e88e5;
}

.item-note {
  display: flex;
  align-items: flex-start;
  gap: 12rpx;
  margin-bottom: 12rpx;
}

.note-label {
  flex-shrink: 0;
  font-size: 22rpx;
  color: #b0b3b8;
  line-height: 1.5;
}

.note-value {
  flex: 1;
  font-size: 26rpx;
  color: #555;
  line-height: 1.5;
  word-break: break-all;
}

.item-actions {
  display: flex;
  justify-content: flex-end;
  gap: 32rpx;
}

.action-btn {
  font-size: 26rpx;
  color: #1e88e5;
}

.action-btn.delete {
  color: #e53935;
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 32rpx;
  padding: 28rpx 0 8rpx;
}

.page-btn {
  font-size: 26rpx;
  color: #1e88e5;
  padding: 12rpx 28rpx;
  background: #e3f2fd;
  border-radius: 30rpx;
}

.page-btn.disabled {
  color: #b0b3b8;
  background: #f0f0f0;
}

.page-info {
  font-size: 26rpx;
  color: #666;
}

.page-jump {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16rpx;
  padding: 8rpx 0 12rpx;
}

.jump-label {
  font-size: 24rpx;
  color: #999;
}

.jump-input {
  width: 140rpx;
  height: 60rpx;
  text-align: center;
  background: #f2f3f5;
  border-radius: 30rpx;
  font-size: 26rpx;
  color: #333;
}

.jump-placeholder {
  color: #b0b3b8;
}

.jump-btn {
  font-size: 26rpx;
  color: #1e88e5;
  padding: 10rpx 28rpx;
  background: #e3f2fd;
  border-radius: 30rpx;
}

/* 空状态 */
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 120rpx 0;
  gap: 16rpx;
}

.empty-text {
  font-size: 30rpx;
  color: #666;
}

.empty-sub {
  font-size: 24rpx;
  color: #b0b3b8;
}

/* 悬浮按钮 */
.fab {
  position: fixed;
  right: 40rpx;
  bottom: 140rpx;
  width: 108rpx;
  height: 108rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #1e88e5 0%, #1565c0 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 24rpx rgba(67, 160, 71, 0.4);
  z-index: 100;
}

.fab-icon {
  color: #fff;
  font-size: 56rpx;
  line-height: 1;
  margin-top: -4rpx;
}

/* 弹窗 */
.modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 999;
}

.modal-content {
  width: 640rpx;
  max-height: 85vh;
  background: #fff;
  border-radius: 24rpx;
  padding: 40rpx;
  overflow-y: auto;
  box-sizing: border-box;
}

.modal-title {
  display: block;
  text-align: center;
  font-size: 36rpx;
  font-weight: bold;
  color: #222;
  margin-bottom: 40rpx;
}

.form-item {
  margin-bottom: 30rpx;
}

.form-label {
  display: block;
  font-size: 28rpx;
  color: #333;
  margin-bottom: 12rpx;
}

.required {
  color: #e53935;
}

.form-input {
  width: 100%;
  height: 80rpx;
  padding: 0 24rpx;
  border: 2rpx solid #e5e6eb;
  border-radius: 12rpx;
  font-size: 28rpx;
  box-sizing: border-box;
  color: #333;
}

.form-textarea {
  width: 100%;
  height: 160rpx;
  padding: 20rpx 24rpx;
  border: 2rpx solid #e5e6eb;
  border-radius: 12rpx;
  font-size: 28rpx;
  box-sizing: border-box;
  color: #333;
}

.form-picker {
  height: 80rpx;
  line-height: 80rpx;
  padding: 0 24rpx;
  border: 2rpx solid #e5e6eb;
  border-radius: 12rpx;
  font-size: 28rpx;
  color: #333;
  box-sizing: border-box;
}

.form-picker.placeholder {
  color: #b0b3b8;
}

.date-row {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.date-row picker {
  flex: 1;
}

.clear-btn {
  width: 56rpx;
  height: 56rpx;
  line-height: 52rpx;
  text-align: center;
  font-size: 36rpx;
  color: #b0b3b8;
  background: #f2f3f5;
  border-radius: 50%;
  flex-shrink: 0;
}

.shelf-row {
  display: flex;
  gap: 16rpx;
}

.shelf-input {
  flex: 1;
  height: 80rpx;
  padding: 0 24rpx;
  border: 2rpx solid #e5e6eb;
  border-radius: 12rpx;
  font-size: 28rpx;
  box-sizing: border-box;
  color: #333;
}

.unit-picker {
  width: 160rpx;
  height: 80rpx;
  line-height: 80rpx;
  text-align: center;
  border: 2rpx solid #e5e6eb;
  border-radius: 12rpx;
  font-size: 28rpx;
  color: #333;
  box-sizing: border-box;
}

.unit-picker.placeholder {
  color: #b0b3b8;
}

.form-hint {
  display: block;
  margin-top: 12rpx;
  font-size: 22rpx;
  color: #1e88e5;
}

.modal-buttons {
  display: flex;
  gap: 20rpx;
  margin-top: 30rpx;
}

.btn-cancel {
  flex: 1;
  height: 80rpx;
  line-height: 80rpx;
  background: #f2f3f5;
  color: #666;
  border: none;
  border-radius: 40rpx;
  font-size: 28rpx;
}

.btn-confirm {
  flex: 1;
  height: 80rpx;
  line-height: 80rpx;
  background: linear-gradient(135deg, #1e88e5 0%, #1565c0 100%);
  color: #fff;
  border: none;
  border-radius: 40rpx;
  font-size: 28rpx;
}

.toast {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: rgba(0, 0, 0, 0.75);
  color: #fff;
  padding: 28rpx 56rpx;
  border-radius: 12rpx;
  font-size: 28rpx;
  z-index: 1000;
}
</style>
