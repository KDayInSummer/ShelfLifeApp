<template>
  <view class="container">
    <!-- 版本 -->
    <view class="section">
      <text class="section-title">版本</text>
      <view class="card">
        <radio-group class="radio-group" @change="onVersionChange">
          <label class="radio-item">
            <radio value="local" :checked="form.version === 'local'" color="#1E88E5" />
            <text class="radio-text">本地</text>
          </label>
          <label class="radio-item">
            <radio value="cloud" :checked="form.version === 'cloud'" color="#1E88E5" />
            <text class="radio-text">云端</text>
          </label>
        </radio-group>
      </view>
    </view>

    <!-- 云端连接配置（仅云端时显示） -->
    <view class="section" v-if="form.version === 'cloud'">
      <text class="section-title">云端连接</text>
      <view class="card">
        <view class="field">
          <text class="field-label">主机</text>
          <input class="field-input" v-model="form.host" placeholder="请输入主机" placeholder-class="placeholder" />
        </view>
        <view class="field">
          <text class="field-label">端口</text>
          <input class="field-input" v-model="form.port" placeholder="请输入端口" placeholder-class="placeholder" />
        </view>
        <view class="field">
          <text class="field-label">用户名</text>
          <input class="field-input" v-model="form.username" placeholder="请输入用户名" placeholder-class="placeholder" />
        </view>
        <view class="field">
          <text class="field-label">密码</text>
          <input class="field-input" v-model="form.password" password placeholder="请输入密码" placeholder-class="placeholder" />
        </view>
      </view>
    </view>

    <!-- 团队（仅云端时显示） -->
    <view class="section" v-if="form.version === 'cloud'">
      <text class="section-title">团队</text>
      <view class="card">
        <view class="field">
          <text class="field-label">团队</text>
          <input
            class="field-input"
            type="number"
            :value="form.team"
            maxlength="10"
            placeholder="请输入1-10位数字"
            placeholder-class="placeholder"
            @input="onTeamInput"
          />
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
      form: {
        version: 'local',
        host: '',
        port: '',
        username: '',
        password: '',
        team: ''
      },
      toast: { show: false, message: '' }
    }
  },
  watch: {
    form: {
      deep: true,
      handler(val) {
        localDataService.saveSettings(val)
      }
    }
  },
  onLoad() {
    this.loadSettings()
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
    async loadSettings() {
      this.form = await localDataService.getSettings()
    },
    onVersionChange(e) {
      this.form.version = e.detail.value
    },
    onTeamInput(e) {
      this.form.team = String(e.detail.value || '').replace(/\D/g, '').slice(0, 10)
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

.section {
  margin-bottom: 28rpx;
}

.section-title {
  display: block;
  font-size: 26rpx;
  color: #999;
  margin: 0 8rpx 16rpx;
}

.card {
  background: #fff;
  border-radius: 20rpx;
  padding: 20rpx 28rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.04);
}

/* 版本 radio */
.radio-group {
  display: flex;
  flex-direction: row;
  gap: 56rpx;
  padding: 8rpx 0;
}

.radio-item {
  display: flex;
  align-items: center;
  gap: 8rpx;
}

.radio-text {
  font-size: 30rpx;
  color: #333;
}

/* 云端连接 / 团队字段 */
.field {
  display: flex;
  align-items: center;
  min-height: 96rpx;
  border-bottom: 1rpx solid #f2f3f5;
}

.field:last-child {
  border-bottom: none;
}

.field-label {
  width: 140rpx;
  flex-shrink: 0;
  font-size: 30rpx;
  color: #333;
}

.field-input {
  flex: 1;
  height: 80rpx;
  font-size: 28rpx;
  color: #333;
}

.placeholder {
  color: #b0b3b8;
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
