<script setup lang="ts">
import TheWelcome from '../components/TheWelcome.vue'
</script>

<template>
  <div class="home-container">
    <AppHeader />
    
    <div class="dashboard">
      <h1>报销系统主页</h1>
      
      <div class="stats-cards">
        <div class="stat-card">
          <h3>待处理报销单</h3>
          <div class="stat-number">{{ pendingCount }}</div>
          <RouterLink to="/reimbursements" class="card-link">查看详情</RouterLink>
        </div>
        
        <div class="stat-card">
          <h3>本月报销总额</h3>
          <div class="stat-number">¥{{ formatAmount(monthlyTotal) }}</div>
          <RouterLink to="/reimbursements" class="card-link">查看详情</RouterLink>
        </div>
        
        <div class="stat-card">
          <h3>待审批报销单</h3>
          <div class="stat-number">{{ pendingApprovalCount }}</div>
          <RouterLink to="/reimbursements" class="card-link">查看详情</RouterLink>
        </div>
      </div>
      
      <div class="action-buttons">
        <RouterLink to="/reimbursements/new" class="action-button primary">
          新建报销单
        </RouterLink>
        
        <RouterLink to="/reimbursements" class="action-button secondary">
          查看我的报销
        </RouterLink>
      </div>
      
      <div v-if="recentReimbursements.length > 0" class="recent-list">
        <h2>最近的报销单</h2>
        <table>
          <thead>
            <tr>
              <th>编号</th>
              <th>标题</th>
              <th>金额</th>
              <th>状态</th>
              <th>创建日期</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in recentReimbursements" :key="item.id">
              <td>{{ item.form_number }}</td>
              <td>{{ item.title }}</td>
              <td>¥{{ formatAmount(item.total_amount) }}</td>
              <td>
                <span :class="'status-badge ' + item.status">
                  {{ getStatusText(item.status) }}
                </span>
              </td>
              <td>{{ formatDate(item.created_at) }}</td>
              <td>
                <RouterLink :to="`/reimbursements/${item.id}`" class="view-button">
                  查看
                </RouterLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import axios from 'axios'
import { useAuthStore } from '@/stores/auth'
import AppHeader from '@/components/AppHeader.vue'

const authStore = useAuthStore()
const recentReimbursements = ref([])
const pendingCount = ref(0)
const pendingApprovalCount = ref(0)
const monthlyTotal = ref(0)

onMounted(async () => {
  try {
    // 获取报销单列表
    const response = await axios.get('http://localhost:3000/api/reimbursements')
    const reimbursements = response.data

    // 最近的报销单
    recentReimbursements.value = reimbursements.slice(0, 5)

    // 待处理报销单数量（草稿状态）
    pendingCount.value = reimbursements.filter(
      r => r.status === 'draft' && r.user_id === authStore.user.id
    ).length

    // 待审批报销单数量（提交状态且当前用户是审批人）
    pendingApprovalCount.value = reimbursements.filter(
      r => r.status === 'submitted' && r.approver_id === authStore.user.id
    ).length

    // 计算本月报销总额
    const currentDate = new Date()
    const firstDayOfMonth = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      1
    )

    const thisMonthReimbursements = reimbursements.filter(r => {
      const createdDate = new Date(r.created_at)
      return (
        createdDate >= firstDayOfMonth &&
        (r.status === 'approved' || r.status === 'paid') &&
        r.user_id === authStore.user.id
      )
    })

    monthlyTotal.value = thisMonthReimbursements.reduce(
      (sum, r) => sum + parseFloat(r.total_amount),
      0
    )
  } catch (error) {
    console.error('加载主页数据失败:', error)
  }
})

// 格式化金额
const formatAmount = (amount) => {
  return parseFloat(amount).toFixed(2)
}

// 格式化日期
const formatDate = (dateString) => {
  const date = new Date(dateString)
  return date.toLocaleDateString('zh-CN')
}

// 获取状态文本
const getStatusText = (status) => {
  const statusMap = {
    'draft': '草稿',
    'submitted': '已提交',
    'approved': '已批准',
    'rejected': '已拒绝',
    'paid': '已支付'
  }
  return statusMap[status] || status
}
</script>

<style scoped>
.home-container {
  min-height: 100vh;
  background-color: #f5f5f5;
}

.dashboard {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
}

h1 {
  margin-bottom: 2rem;
  color: #333;
}

.stats-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.stat-card {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
}

.stat-number {
  font-size: 2.5rem;
  font-weight: bold;
  color: #1867c0;
  margin: 1rem 0;
}

.card-link {
  margin-top: auto;
  color: #1867c0;
  text-decoration: none;
  font-weight: 500;
}

.card-link:hover {
  text-decoration: underline;
}

.action-buttons {
  display: flex;
  gap: 1rem;
  margin-bottom: 2rem;
}

.action-button {
  padding: 0.75rem 1.5rem;
  border-radius: 4px;
  font-weight: 500;
  text-decoration: none;
  cursor: pointer;
  transition: all 0.2s;
}

.primary {
  background-color: #1867c0;
  color: white;
}

.primary:hover {
  background-color: #0d47a1;
}

.secondary {
  background-color: white;
  color: #1867c0;
  border: 1px solid #1867c0;
}

.secondary:hover {
  background-color: #f0f8ff;
}

.recent-list {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 1.5rem;
  overflow-x: auto;
}

h2 {
  margin-bottom: 1.5rem;
  color: #333;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th, td {
  padding: 0.75rem 1rem;
  text-align: left;
  border-bottom: 1px solid #eee;
}

th {
  font-weight: 600;
  color: #555;
}

.view-button {
  padding: 0.25rem 0.75rem;
  background-color: #e3f2fd;
  color: #1867c0;
  border-radius: 4px;
  text-decoration: none;
  font-size: 0.9rem;
}

.view-button:hover {
  background-color: #bbdefb;
}

.status-badge {
  display: inline-block;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  font-size: 0.8rem;
  font-weight: 500;
}

.draft {
  background-color: #e0e0e0;
  color: #616161;
}

.submitted {
  background-color: #e3f2fd;
  color: #1565c0;
}

.approved {
  background-color: #e8f5e9;
  color: #2e7d32;
}

.rejected {
  background-color: #ffebee;
  color: #c62828;
}

.paid {
  background-color: #e8f5e9;
  color: #2e7d32;
  border: 1px solid #2e7d32;
}
</style>
