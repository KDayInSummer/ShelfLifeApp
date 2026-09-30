<template>
  <view class="container">
    <!-- 分类搜索 -->
    <view class="search-card">
      <input
        class="search-input"
        type="text"
        v-model="searchKey"
        placeholder="分类搜索"
        placeholder-class="placeholder"
      />
    </view>

    <!-- 新建分类 -->
    <view class="add-card">
      <button class="btn-add" @click="openCreate">新建</button>
    </view>

    <!-- 分类列表 -->
    <view v-if="filteredCategories.length" class="category-list">
      <view class="category-card" v-for="cat in paginatedCategories" :key="cat.id">
        <view class="category-main">
          <view class="category-dot"></view>
          <text class="category-name">{{ cat.name }}</text>
          <text class="category-count">{{ countMap[cat.name] || 0 }} 件</text>
        </view>
        <view class="category-actions">
          <text class="action-btn" @click="openEdit(cat)">编辑</text>
          <text class="action-btn delete" @click="deleteCategory(cat)">删除</text>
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
      <text class="empty-text">{{ categories.length ? '未找到匹配的分类' : '还没有分类' }}</text>
      <text class="empty-sub">{{ categories.length ? '换个关键词试试' : '新建分类后，可在添加物品时选择' }}</text>
    </view>

    <!-- 新建分类弹窗 -->
    <view class="modal" v-if="createVisible" @click="createVisible = false">
      <view class="modal-content" @click.stop>
        <text class="modal-title">新建分类</text>
        <input
          class="modal-input"
          type="text"
          v-model="createName"
          placeholder="请输入分类名称"
          @confirm="saveCreate"
        />
        <view class="modal-buttons">
          <button class="btn-cancel" @click="createVisible = false">取消</button>
          <button class="btn-confirm" @click="saveCreate">确定</button>
        </view>
      </view>
    </view>

    <!-- 编辑弹窗 -->
    <view class="modal" v-if="editVisible" @click="editVisible = false">
      <view class="modal-content" @click.stop>
        <text class="modal-title">编辑分类</text>
        <input
          class="modal-input"
          type="text"
          v-model="editName"
          placeholder="请输入分类名称"
          @confirm="saveEdit"
        />
        <view class="modal-buttons">
          <button class="btn-cancel" @click="editVisible = false">取消</button>
          <button class="btn-confirm" @click="saveEdit">保存</button>
        </view>
      </view>
    </view>

    <view class="toast" v-if="toast.show">{{ toast.message }}</view>
  </view>
</template>

<script>
import localDataService from '../../services/localDataService.js'

export default {
  data() {
    return {
      categories: [],
      items: [],
      countMap: {},
      currentPage: 1,
      pageSize: 10,
      jumpPage: '',
      searchKey: '',
      createVisible: false,
      createName: '',
      editVisible: false,
      editingId: null,
      editName: '',
      toast: { show: false, message: '' }
    }
  },
  computed: {
    filteredCategories() {
      const key = this.searchKey.trim()
      if (!key) return this.categories
      return this.categories.filter((cat) => cat.name.indexOf(key) !== -1)
    },
    totalPages() {
      return Math.ceil(this.filteredCategories.length / this.pageSize) || 1
    },
    paginatedCategories() {
      const start = (this.currentPage - 1) * this.pageSize
      return this.filteredCategories.slice(start, start + this.pageSize)
    }
  },
  watch: {
    searchKey() {
      this.currentPage = 1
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
      const map = {}
      this.items.forEach((it) => {
        if (it.category) map[it.category] = (map[it.category] || 0) + 1
      })
      this.countMap = map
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
    openCreate() {
      this.createName = ''
      this.createVisible = true
    },
    async saveCreate() {
      const name = this.createName.trim()
      if (!name) {
        this.showToast('请输入分类名称')
        return
      }
      try {
        await localDataService.saveCategory({ name }, false)
        this.createVisible = false
        this.createName = ''
        this.showToast('分类已创建')
        await this.loadData()
      } catch (e) {
        this.showToast(e.message || '创建失败')
      }
    },
    openEdit(cat) {
      this.editingId = cat.id
      this.editName = cat.name
      this.editVisible = true
    },
    async saveEdit() {
      const name = this.editName.trim()
      if (!name) {
        this.showToast('请输入分类名称')
        return
      }
      try {
        await localDataService.saveCategory({ id: this.editingId, name }, true)
        this.editVisible = false
        this.showToast('分类已更新')
        await this.loadData()
      } catch (e) {
        this.showToast(e.message || '更新失败')
      }
    },
    deleteCategory(cat) {
      uni.showModal({
        title: '确认删除',
        content: `删除分类「${cat.name}」后，该分类下的物品将变为未分类。确定删除吗？`,
        success: async (res) => {
          if (res.confirm) {
            await localDataService.deleteCategory(cat.id)
            this.showToast('分类已删除')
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
}

.search-card {
  background: #fff;
  border-radius: 20rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.04);
}

.search-input {
  width: 100%;
  height: 80rpx;
  padding: 0 24rpx;
  background: #f2f3f5;
  border-radius: 40rpx;
  font-size: 28rpx;
  color: #333;
  box-sizing: border-box;
}

.placeholder {
  color: #b0b3b8;
}

.add-card {
  background: #fff;
  border-radius: 20rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.04);
}

.btn-add {
  width: 100%;
  height: 80rpx;
  line-height: 80rpx;
  background: linear-gradient(135deg, #1e88e5 0%, #1565c0 100%);
  color: #fff;
  border: none;
  border-radius: 40rpx;
  font-size: 28rpx;
  padding: 0;
}

.category-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.category-card {
  background: #fff;
  border-radius: 20rpx;
  padding: 28rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.04);
}

.category-main {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin-bottom: 20rpx;
}

.category-dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  background: #1e88e5;
  flex-shrink: 0;
}

.category-name {
  flex: 1;
  font-size: 32rpx;
  font-weight: 500;
  color: #222;
}

.category-count {
  font-size: 24rpx;
  color: #999;
}

.category-actions {
  display: flex;
  justify-content: flex-end;
  gap: 32rpx;
  padding-top: 16rpx;
  border-top: 1rpx solid #f2f3f5;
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
  width: 600rpx;
  background: #fff;
  border-radius: 24rpx;
  padding: 40rpx;
  box-sizing: border-box;
}

.modal-title {
  display: block;
  text-align: center;
  font-size: 36rpx;
  font-weight: bold;
  color: #222;
  margin-bottom: 36rpx;
}

.modal-input {
  width: 100%;
  height: 80rpx;
  padding: 0 24rpx;
  border: 2rpx solid #e5e6eb;
  border-radius: 12rpx;
  font-size: 28rpx;
  box-sizing: border-box;
  color: #333;
  margin-bottom: 32rpx;
}

.modal-buttons {
  display: flex;
  gap: 20rpx;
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
