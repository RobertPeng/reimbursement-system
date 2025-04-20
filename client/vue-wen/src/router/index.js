import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import HomeView from '../views/HomeView.vue'
import LoginView from '../views/LoginView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
      meta: { requiresAuth: true }
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: { guest: true }
    },
    {
      path: '/reimbursements',
      name: 'reimbursement-list',
      component: () => import('../views/ReimbursementListView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/reimbursements/new',
      name: 'reimbursement-new',
      component: () => import('../views/ReimbursementFormView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/reimbursements/:id',
      name: 'reimbursement-detail',
      component: () => import('../views/ReimbursementDetailView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/profile',
      name: 'profile',
      component: () => import('../views/ProfileView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/admin',
      name: 'admin',
      component: () => import('../views/AdminView.vue'),
      meta: { requiresAuth: true, requiresAdmin: true }
    }
  ]
})

// 导航守卫
router.beforeEach((to, from, next) => {
  const authStore = useAuthStore()
  const isAuthenticated = authStore.isAuthenticated
  const requiresAuth = to.matched.some(record => record.meta.requiresAuth)
  const requiresAdmin = to.matched.some(record => record.meta.requiresAdmin)
  const isGuestRoute = to.matched.some(record => record.meta.guest)
  
  // 如果需要管理员权限但不是管理员
  if (requiresAdmin && !authStore.isAdmin) {
    return next({ name: 'home' })
  }
  
  // 如果需要认证但未登录
  if (requiresAuth && !isAuthenticated) {
    return next({ name: 'login' })
  }
  
  // 如果已登录但访问游客页面(如登录页)
  if (isAuthenticated && isGuestRoute) {
    return next({ name: 'home' })
  }
  
  next()
})

export default router 