<template>
  <view class="container">
    <!-- 版本设置 -->
    <view class="section">
      <text class="section-title">版本</text>
      <view class="card">
        <view class="option-row" @click="setVersion('local')">
          <view class="option-main">
            <text class="option-label">本地</text>
            <text class="option-desc">数据保存在本机</text>
          </view>
          <view class="radio" :class="{ checked: settings.version === 'local' }">
            <view class="radio-dot"></view>
          </view>
        </view>
        <view class="option-row" @click="setVersion('cloud')">
          <view class="option-main">
            <text class="option-label">云端</text>
            <text class="option-desc">数据接入云端数据库</text>
          </view>
          <view class="radio" :class="{ checked: settings.version === 'cloud' }">
            <view class="radio-dot"></view>
          </view>
        </view>

        <!-- 云端配置（选中云端时显示） -->
        <view v-if="settings.version === 'cloud'" class="cloud-config">
          <view class="cloud-item">
            <text class="cloud-label">主机</text>
            <input class="cloud-input" type="text" v-model="settings.host" placeholder="请输入主机地址" placeholder-class="placeholder" />
          </view>
          <view class="cloud-item">
            <text class="cloud-label">端口</text>
            <input class="cloud-input" type="text" v-model="settings.port" placeholder="请输入端口" placeholder-class="placeholder" />
          </view>
          <view class="cloud-item">
            <text class="cloud-label">用户名</text>
            <input class="cloud-input" type="text" v-model="settings.username" placeholder="请输入用户名" placeholder-class="placeholder" />
          </view>
          <view class="cloud-item">
            <text class="cloud-label">密码</text>
            <input class="cloud-input" type="password" v-model="settings.password" placeholder="请输入密码" placeholder-class="placeholder" />
          </view>
        </view>
      </view>
    </view>

    <!-- 团队设置 -->
    <view class="section">
      <text class="section-title">团队</text>
      <view class="card">
        <view class="team-row">
          <input
            class="team-input"
            type="number"
            maxlength="10"
            v-model="settings.team"
            placeholder="请输入 1-10 位数字"
            placeholder-class="placeholder"
            @input="onTeamInput"
          />
        </view>
      </view>
    </view>
  </view>
</template>

<script>
const SETTINGS_KEY = 'shelflife_settings'

export default {
  data() {
    return {
      settings: {
        version: 'local',
        host: '',
        port: '',
        username: '',
        password: '',
        team: ''
      }
    }
  },
  onLoad() {
    this.loadSettings()
  },
  watch: {
    settings: {
      deep: true,
      handler(val) {
        uni.setStorageSync(SETTINGS_KEY, JSON.stringify(val))
      }
    }
  },
  methods: {
    loadSettings() {
      const raw = uni.getStorageSync(SETTINGS_KEY)
      if (!raw) return
      try {
        const saved = JSON.parse(raw)
        this.settings = { ...this.settings, ...saved }
      } catch (e) {
        // 忽略解析错误，使用默认设置
      }
    },
    setVersion(v) {
      this.settings.version = v
    },
    onTeamInput(e) {
      let val = String(e.detail.value || '').replace(/\D/g, '')
      if (val.length > 10) val = val.slice(0, 10)
      this.settings.team = val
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
  margin-bottom: 24rpx;
}

.section-title {
  display: block;
  font-size: 26rpx;
  color: #999;
  margin: 12rpx 8rpx 16rpx;
}

.card {
  background: #fff;
  border-radius: 20rpx;
  padding: 0 28rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.04);
}

.option-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 28rpx 0;
  border-bottom: 1rpx solid #f2f3f5;
}

.option-row:last-of-type {
  border-bottom: none;
}

.option-main {
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}

.option-label {
  font-size: 30rpx;
  font-weight: 500;
  color: #222;
}

.option-desc {
  font-size: 24rpx;
  color: #999;
}

.radio {
  width: 40rpx;
  height: 40rpx;
  border-radius: 50%;
  border: 4rpx solid #c0c4cc;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.radio.checked {
  border-color: #1e88e5;
}

.radio-dot {
  width: 20rpx;
  height: 20rpx;
  border-radius: 50%;
  background: transparent;
}

.radio.checked .radio-dot {
  background: #1e88e5;
}

.cloud-config {
  padding: 8rpx 0 24rpx;
  border-top: 1rpx solid #f2f3f5;
}

.cloud-item {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
  margin-top: 24rpx;
}

.cloud-label {
  font-size: 26rpx;
  color: #333;
}

.cloud-input {
  width: 100%;
  height: 80rpx;
  padding: 0 24rpx;
  background: #f5f6f8;
  border-radius: 12rpx;
  font-size: 28rpx;
  color: #333;
  box-sizing: border-box;
}

.placeholder {
  color: #b0b3b8;
}

.team-row {
  padding: 24rpx 0;
}

.team-input {
  width: 100%;
  height: 80rpx;
  padding: 0 24rpx;
  background: #f5f6f8;
  border-radius: 12rpx;
  font-size: 28rpx;
  color: #333;
  box-sizing: border-box;
}
</style>