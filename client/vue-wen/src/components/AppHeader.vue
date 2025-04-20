<template>
  <header class="app-header">
    <div class="header-container">
      <div class="logo">
        <RouterLink to="/">报销系统</RouterLink>
      </div>
      
      <nav class="main-nav">
        <RouterLink to="/" class="nav-link">首页</RouterLink>
        <RouterLink to="/reimbursements" class="nav-link">我的报销</RouterLink>
        <RouterLink to="/reimbursements/new" class="nav-link">新建报销</RouterLink>
        <RouterLink v-if="authStore.isAdmin" to="/admin" class="nav-link">系统管理</RouterLink>
      </nav>
      
      <div class="user-menu" @click="toggleUserMenu" ref="userMenuRef">
        <div class="user-info">
          <span class="user-name">{{ authStore.user ? authStore.user.fullName : '' }}</span>
          <span class="user-role">{{ getRoleText(authStore.user ? authStore.user.role : '') }}</span>
        </div>
        <div class="avatar">{{ getInitials(authStore.user ? authStore.user.fullName : '') }}</div>
        
        <div v-if="showUserMenu" class="dropdown-menu">
          <RouterLink to="/profile" class="menu-item">个人资料</RouterLink>
          <div class="menu-divider"></div>
          <div class="menu-item logout" @click="logout">退出登录</div>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const router = useRouter()
const showUserMenu = ref(false)
const userMenuRef = ref(null)

// 切换用户菜单显示状态
const toggleUserMenu = () => {
  showUserMenu.value = !showUserMenu.value
}

// 关闭用户菜单（点击外部时）
const closeUserMenu = (event) => {
  if (userMenuRef.value && !userMenuRef.value.contains(event.target)) {
    showUserMenu.value = false
  }
}

// 获取姓名首字母
const getInitials = (name) => {
  if (!name) return ''
  return name.charAt(0).toUpperCase()
}

// 获取角色文本
const getRoleText = (role) => {
  const roleMap = {
    'admin': '管理员',
    'manager': '经理',
    'employee': '员工'
  }
  return roleMap[role] || ''
}

// 退出登录
const logout = () => {
  authStore.logout()
  router.push('/login')
}

// 添加和移除点击外部关闭菜单的事件监听
onMounted(() => {
  document.addEventListener('click', closeUserMenu)
})

onUnmounted(() => {
  document.removeEventListener('click', closeUserMenu)
})
</script>

<style scoped>
.app-header {
  background-color: white;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
  position: sticky;
  top: 0;
  z-index: 100;
}

.header-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1rem;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.logo {
  font-size: 1.25rem;
  font-weight: bold;
}

.logo a {
  color: #1867c0;
  text-decoration: none;
}

.main-nav {
  display: flex;
  gap: 1.5rem;
}

.nav-link {
  color: #333;
  text-decoration: none;
  font-weight: 500;
  padding: 0.5rem 0;
  border-bottom: 2px solid transparent;
  transition: all 0.2s;
}

.nav-link:hover,
.nav-link.router-link-active {
  color: #1867c0;
  border-bottom-color: #1867c0;
}

.user-menu {
  position: relative;
  display: flex;
  align-items: center;
  cursor: pointer;
}

.user-info {
  margin-right: 0.75rem;
  text-align: right;
}

.user-name {
  display: block;
  font-weight: 500;
  line-height: 1.2;
}

.user-role {
  display: block;
  font-size: 0.8rem;
  color: #666;
}

.avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background-color: #1867c0;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
}

.dropdown-menu {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: 0.5rem;
  background-color: white;
  border-radius: 4px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  width: 180px;
  z-index: 10;
}

.menu-item {
  padding: 0.75rem 1rem;
  display: block;
  color: #333;
  text-decoration: none;
  transition: background-color 0.2s;
}

.menu-item:hover {
  background-color: #f5f5f5;
}

.menu-divider {
  height: 1px;
  background-color: #eee;
  margin: 0.25rem 0;
}

.logout {
  color: #f44336;
}

@media (max-width: 768px) {
  .user-info {
    display: none;
  }
  
  .main-nav {
    gap: 1rem;
  }
}
</style> 