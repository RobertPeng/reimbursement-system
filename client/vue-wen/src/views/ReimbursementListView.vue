<template>
  <div class="reimbursement-list-container">
    <AppHeader />
    
    <div class="content">
      <div class="page-header">
        <h1>我的报销单</h1>
        <RouterLink to="/reimbursements/new" class="create-button">
          新建报销单
        </RouterLink>
      </div>
      
      <div class="filters">
        <div class="search-box">
          <input 
            type="text" 
            v-model="searchQuery" 
            placeholder="搜索报销单..." 
            @input="filterReimbursements"
          />
        </div>
        
        <div class="status-filter">
          <select v-model="statusFilter" @change="filterReimbursements">
            <option value="all">所有状态</option>
            <option value="draft">草稿</option>
            <option value="submitted">已提交</option>
            <option value="approved">已批准</option>
            <option value="rejected">已拒绝</option>
            <option value="paid">已支付</option>
          </select>
        </div>
        
        <div class="date-filter">
          <select v-model="dateFilter" @change="filterReimbursements">
            <option value="all">所有时间</option>
            <option value="thisMonth">本月</option>
            <option value="lastMonth">上月</option>
            <option value="thisYear">今年</option>
          </select>
        </div>
      </div>
      
      <div v-if="loading" class="loading">
        加载中...
      </div>
      
      <div v-else-if="filteredReimbursements.length === 0" class="empty-state">
        <div class="empty-icon">📄</div>
        <h3>没有找到报销单</h3>
        <p>
          {{ statusFilter !== 'all' || dateFilter !== 'all' || searchQuery 
            ? '尝试更改筛选条件' 
            : '点击"新建报销单"按钮创建您的第一张报销单' }}
        </p>
      </div>
      
      <div v-else class="reimbursement-table-wrapper">
        <table class="reimbursement-table">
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
            <tr v-for="item in filteredReimbursements" :key="item.id">
              <td>{{ item.form_number }}</td>
              <td>{{ item.title }}</td>
              <td>¥{{ formatAmount(item.total_amount) }}</td>
              <td>
                <span :class="'status-badge ' + item.status">
                  {{ getStatusText(item.status) }}
                </span>
              </td>
              <td>{{ formatDate(item.created_at) }}</td>
              <td class="action-buttons">
                <RouterLink :to="`/reimbursements/${item.id}`" class="view-button">
                  查看
                </RouterLink>
                
                <button 
                  v-if="item.status === 'draft'" 
                  class="submit-button"
                  @click="submitReimbursement(item.id)"
                >
                  提交
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import axios from 'axios'
import { useAuthStore } from '@/stores/auth'
import AppHeader from '@/components/AppHeader.vue'

const authStore = useAuthStore()
const router = useRouter()
const reimbursements = ref([])
const filteredReimbursements = ref([])
const loading = ref(true)
const searchQuery = ref('')
const statusFilter = ref('all')
const dateFilter = ref('all')

// 初始化时获取报销单列表
onMounted(async () => {
  try {
    const response = await axios.get('http://localhost:3000/api/reimbursements')
    reimbursements.value = response.data
    filterReimbursements()
  } catch (error) {
    console.error('获取报销单列表失败:', error)
  } finally {
    loading.value = false
  }
})

// 筛选报销单
const filterReimbursements = () => {
  // 按状态筛选
  let filtered = reimbursements.value
  
  if (statusFilter.value !== 'all') {
    filtered = filtered.filter(item => item.status === statusFilter.value)
  }
  
  // 按日期筛选
  const now = new Date()
  
  if (dateFilter.value === 'thisMonth') {
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    filtered = filtered.filter(item => new Date(item.created_at) >= thisMonth)
  } else if (dateFilter.value === 'lastMonth') {
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    filtered = filtered.filter(item => {
      const date = new Date(item.created_at)
      return date >= lastMonth && date < thisMonth
    })
  } else if (dateFilter.value === 'thisYear') {
    const thisYear = new Date(now.getFullYear(), 0, 1)
    filtered = filtered.filter(item => new Date(item.created_at) >= thisYear)
  }
  
  // 按搜索关键词筛选
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    filtered = filtered.filter(item => 
      item.title.toLowerCase().includes(query) ||
      item.form_number.toLowerCase().includes(query)
    )
  }
  
  filteredReimbursements.value = filtered
}

// 提交报销单
const submitReimbursement = async (id) => {
  if (confirm('确定要提交此报销单吗？提交后将不能再修改。')) {
    try {
      loading.value = true
      
      // 获取管理员列表作为潜在的审批人
      const usersResponse = await axios.get('http://localhost:3000/api/users')
      const managers = usersResponse.data.filter(user => user.role === 'manager')
      
      if (managers.length === 0) {
        alert('无法找到可用的审批人，请联系系统管理员')
        loading.value = false
        return
      }
      
      // 选择第一个管理员作为审批人（简化版）
      const approverId = managers[0].id
      
      // 提交报销单
      await axios.post(`http://localhost:3000/api/reimbursements/${id}/submit`, {
        approver_id: approverId
      })
      
      // 刷新数据
      const response = await axios.get('http://localhost:3000/api/reimbursements')
      reimbursements.value = response.data
      filterReimbursements()
      
      alert('报销单已成功提交审批')
    } catch (error) {
      console.error('提交报销单失败:', error)
      alert('提交报销单失败: ' + (error.response?.data?.message || '未知错误'))
    } finally {
      loading.value = false
    }
  }
}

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
.reimbursement-list-container {
  min-height: 100vh;
  background-color: #f5f5f5;
}

.content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

h1 {
  margin: 0;
  color: #333;
}

.create-button {
  padding: 0.75rem 1.5rem;
  background-color: #1867c0;
  color: white;
  border-radius: 4px;
  text-decoration: none;
  font-weight: 500;
  transition: background-color 0.2s;
}

.create-button:hover {
  background-color: #0d47a1;
}

.filters {
  display: flex;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.search-box {
  flex: 1;
}

.search-box input {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
}

.search-box input:focus {
  outline: none;
  border-color: #1867c0;
}

.status-filter select,
.date-filter select {
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
  min-width: 140px;
}

.reimbursement-table-wrapper {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  overflow-x: auto;
}

.reimbursement-table {
  width: 100%;
  border-collapse: collapse;
}

th, td {
  padding: 1rem;
  text-align: left;
  border-bottom: 1px solid #eee;
}

th {
  font-weight: 600;
  color: #555;
}

.loading, .empty-state {
  padding: 3rem;
  text-align: center;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.empty-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
  color: #aaa;
}

.empty-state h3 {
  margin-bottom: 0.5rem;
  color: #555;
}

.empty-state p {
  color: #777;
}

.action-buttons {
  display: flex;
  gap: 0.5rem;
}

.view-button, .submit-button {
  padding: 0.5rem 0.75rem;
  border-radius: 4px;
  font-size: 0.9rem;
  cursor: pointer;
}

.view-button {
  background-color: #e3f2fd;
  color: #1867c0;
  text-decoration: none;
}

.view-button:hover {
  background-color: #bbdefb;
}

.submit-button {
  background-color: #e8f5e9;
  color: #2e7d32;
  border: none;
}

.submit-button:hover {
  background-color: #c8e6c9;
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

@media (max-width: 768px) {
  .filters {
    flex-direction: column;
  }
}
</style> 