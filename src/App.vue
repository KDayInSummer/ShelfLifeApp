<script>
export default {
  onLaunch() {
    console.log('App Launch')
  },
  onShow() {
    console.log('App Show')
  },
  onHide() {
    console.log('App Hide')
  }
}
</script>

<style>
page {
  background-color: #f5f6f8;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}

/* 底部 tabBar 两个标签之间的分隔线 */
uni-tabbar .uni-tabbar__item + .uni-tabbar__item {
  border-left: 1px solid #e5e6eb;
}
</style>
