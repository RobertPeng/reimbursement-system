<template>
  <div class="reimbursement-detail-container">
    <AppHeader />
    
    <div class="content">
      <div v-if="loading" class="loading-state">
        加载中...
      </div>
      
      <div v-else-if="error" class="error-state">
        <div class="error-icon">❌</div>
        <h3>加载失败</h3>
        <p>{{ error }}</p>
        <RouterLink to="/reimbursements" class="back-link">返回报销单列表</RouterLink>
      </div>
      
      <template v-else>
        <div class="page-header">
          <div>
            <div class="breadcrumb">
              <RouterLink to="/reimbursements">报销单列表</RouterLink> / 详情
            </div>
            <h1>{{ reimbursement.form.title }}</h1>
            <div class="form-meta">
              <span class="form-number">表单编号: {{ reimbursement.form.form_number }}</span>
              <span 
                :class="'status-badge ' + reimbursement.form.status"
              >
                {{ getStatusText(reimbursement.form.status) }}
              </span>
            </div>
          </div>
          
          <div class="header-actions">
            <RouterLink v-if="canEdit" to="/reimbursements/edit" class="action-button edit">
              编辑
            </RouterLink>
            
            <button 
              v-if="canSubmit" 
              @click="submitReimbursement"
              class="action-button submit"
            >
              提交审批
            </button>
            
            <div v-if="canApprove" class="approval-actions">
              <button 
                @click="approveReimbursement"
                class="action-button approve"
              >
                批准
              </button>
              <button 
                @click="rejectReimbursement"
                class="action-button reject"
              >
                拒绝
              </button>
            </div>
            
            <button 
              v-if="canPay" 
              @click="markAsPaid"
              class="action-button pay"
            >
              标记为已支付
            </button>
          </div>
        </div>
        
        <div class="detail-grid">
          <div class="detail-panel info-panel">
            <h2>基本信息</h2>
            
            <div class="info-grid">
              <div class="info-item">
                <div class="info-label">提交人</div>
                <div class="info-value">{{ reimbursement.form.submitter_name }}</div>
              </div>
              
              <div class="info-item">
                <div class="info-label">审批人</div>
                <div class="info-value">{{ reimbursement.form.approver_name || '未指定' }}</div>
              </div>
              
              <div class="info-item">
                <div class="info-label">总金额</div>
                <div class="info-value amount">¥{{ formatAmount(reimbursement.form.total_amount) }}</div>
              </div>
              
              <div class="info-item">
                <div class="info-label">创建日期</div>
                <div class="info-value">{{ formatDate(reimbursement.form.created_at) }}</div>
              </div>
              
              <div v-if="reimbursement.form.approval_date" class="info-item">
                <div class="info-label">审批日期</div>
                <div class="info-value">{{ formatDate(reimbursement.form.approval_date) }}</div>
              </div>
              
              <div v-if="reimbursement.form.payment_date" class="info-item">
                <div class="info-label">支付日期</div>
                <div class="info-value">{{ formatDate(reimbursement.form.payment_date) }}</div>
              </div>
            </div>
            
            <div v-if="reimbursement.form.rejection_reason" class="rejection-reason">
              <h3>拒绝原因</h3>
              <p>{{ reimbursement.form.rejection_reason }}</p>
            </div>
            
            <div v-if="reimbursement.form.notes" class="notes">
              <h3>备注</h3>
              <p>{{ reimbursement.form.notes }}</p>
            </div>
          </div>
          
          <div class="detail-panel items-panel">
            <h2>报销明细</h2>
            
            <table class="items-table">
              <thead>
                <tr>
                  <th width="5%">#</th>
                  <th width="15%">费用类型</th>
                  <th width="15%">金额</th>
                  <th width="15%">日期</th>
                  <th width="50%">描述</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(item, index) in reimbursement.items" :key="item.id">
                  <td>{{ index + 1 }}</td>
                  <td>{{ getExpenseTypeText(item.expense_type) }}</td>
                  <td class="amount">¥{{ formatAmount(item.amount) }}</td>
                  <td>{{ formatDate(item.expense_date) }}</td>
                  <td>
                    <div class="description-cell">
                      {{ item.description || '无描述' }}
                      <a 
                        v-if="item.receipt_url" 
                        :href="item.receipt_url" 
                        target="_blank"
                        class="receipt-link"
                      >
                        查看收据
                      </a>
                    </div>
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="2" class="total-label">总计</td>
                  <td class="total-amount" colspan="3">¥{{ formatAmount(reimbursement.form.total_amount) }}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          
          <div v-if="reimbursement.logs.length > 0" class="detail-panel logs-panel">
            <h2>审批日志</h2>
            
            <div class="timeline">
              <div 
                v-for="(log, index) in reimbursement.logs" 
                :key="index" 
                class="timeline-item"
              >
                <div class="timeline-icon" :class="getActionClass(log.action)">
                  {{ getActionIcon(log.action) }}
                </div>
                <div class="timeline-content">
                  <div class="timeline-header">
                    <span class="timeline-title">{{ getActionText(log.action) }}</span>
                    <span class="timeline-date">{{ formatDateTime(log.created_at) }}</span>
                  </div>
                  <div class="timeline-body">
                    <div class="actor">{{ log.full_name }}</div>
                    <div v-if="log.comments" class="comments">{{ log.comments }}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import axios from 'axios'
import { useAuthStore } from '@/stores/auth'
import AppHeader from '@/components/AppHeader.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const reimbursement = ref({
  form: {},
  items: [],
  logs: []
})
const loading = ref(true)
const error = ref(null)

// 获取报销单详情
onMounted(async () => {
  try {
    const id = route.params.id
    const response = await axios.get(`http://localhost:3000/api/reimbursements/${id}`)
    reimbursement.value = response.data
  } catch (err) {
    console.error('获取报销单详情失败:', err)
    error.value = err.response?.data?.message || '无法加载报销单详情'
  } finally {
    loading.value = false
  }
})

// 计算权限
const canEdit = computed(() => {
  return reimbursement.value.form.status === 'draft' && 
         reimbursement.value.form.user_id === authStore.user.id
})

const canSubmit = computed(() => {
  return reimbursement.value.form.status === 'draft' && 
         reimbursement.value.form.user_id === authStore.user.id
})

const canApprove = computed(() => {
  return reimbursement.value.form.status === 'submitted' && 
         reimbursement.value.form.approver_id === authStore.user.id
})

const canPay = computed(() => {
  return reimbursement.value.form.status === 'approved' && 
         authStore.isAdmin
})

// 提交报销单
const submitReimbursement = async () => {
  if (!confirm('确定要提交此报销单吗？提交后将不能再修改。')) return
  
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
    await axios.post(`http://localhost:3000/api/reimbursements/${reimbursement.value.form.id}/submit`, {
      approver_id: approverId
    })
    
    // 刷新数据
    const response = await axios.get(`http://localhost:3000/api/reimbursements/${reimbursement.value.form.id}`)
    reimbursement.value = response.data
    
    alert('报销单已成功提交审批')
  } catch (err) {
    console.error('提交报销单失败:', err)
    alert('提交报销单失败: ' + (err.response?.data?.message || '未知错误'))
  } finally {
    loading.value = false
  }
}

// 批准报销单
const approveReimbursement = async () => {
  if (!confirm('确定要批准此报销单吗？')) return
  
  try {
    loading.value = true
    
    await axios.post(`http://localhost:3000/api/reimbursements/${reimbursement.value.form.id}/approval`, {
      action: 'approve',
      comments: '批准通过'
    })
    
    // 刷新数据
    const response = await axios.get(`http://localhost:3000/api/reimbursements/${reimbursement.value.form.id}`)
    reimbursement.value = response.data
    
    alert('报销单已批准')
  } catch (err) {
    console.error('批准报销单失败:', err)
    alert('批准报销单失败: ' + (err.response?.data?.message || '未知错误'))
  } finally {
    loading.value = false
  }
}

// 拒绝报销单
const rejectReimbursement = async () => {
  const reason = prompt('请输入拒绝原因:')
  if (reason === null) return // 用户取消
  
  if (!reason.trim()) {
    alert('请输入拒绝原因')
    return
  }
  
  try {
    loading.value = true
    
    await axios.post(`http://localhost:3000/api/reimbursements/${reimbursement.value.form.id}/approval`, {
      action: 'reject',
      comments: reason
    })
    
    // 刷新数据
    const response = await axios.get(`http://localhost:3000/api/reimbursements/${reimbursement.value.form.id}`)
    reimbursement.value = response.data
    
    alert('报销单已拒绝')
  } catch (err) {
    console.error('拒绝报销单失败:', err)
    alert('拒绝报销单失败: ' + (err.response?.data?.message || '未知错误'))
  } finally {
    loading.value = false
  }
}

// 标记为已支付
const markAsPaid = async () => {
  if (!confirm('确定要将此报销单标记为已支付吗？')) return
  
  try {
    loading.value = true
    
    await axios.post(`http://localhost:3000/api/reimbursements/${reimbursement.value.form.id}/payment`, {})
    
    // 刷新数据
    const response = await axios.get(`http://localhost:3000/api/reimbursements/${reimbursement.value.form.id}`)
    reimbursement.value = response.data
    
    alert('报销单已标记为已支付')
  } catch (err) {
    console.error('标记报销单已支付失败:', err)
    alert('标记报销单已支付失败: ' + (err.response?.data?.message || '未知错误'))
  } finally {
    loading.value = false
  }
}

// 格式化金额
const formatAmount = (amount) => {
  return parseFloat(amount).toFixed(2)
}

// 格式化日期
const formatDate = (dateString) => {
  if (!dateString) return '未设置'
  const date = new Date(dateString)
  return date.toLocaleDateString('zh-CN')
}

// 格式化日期时间
const formatDateTime = (dateString) => {
  if (!dateString) return '未设置'
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN')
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

// 获取费用类型文本
const getExpenseTypeText = (type) => {
  const typeMap = {
    'travel': '差旅费',
    'meals': '餐饮费',
    'accommodation': '住宿费',
    'office': '办公用品',
    'other': '其他费用'
  }
  return typeMap[type] || type
}

// 获取操作文本
const getActionText = (action) => {
  const actionMap = {
    'submit': '提交审批',
    'approve': '批准',
    'reject': '拒绝',
    'pay': '标记为已支付'
  }
  return actionMap[action] || action
}

// 获取操作图标
const getActionIcon = (action) => {
  const iconMap = {
    'submit': '📝',
    'approve': '✅',
    'reject': '❌',
    'pay': '💰'
  }
  return iconMap[action] || '⚡'
}

// 获取操作样式类
const getActionClass = (action) => {
  return `action-${action}`
}
</script>

<style scoped>
.reimbursement-detail-container {
  min-height: 100vh;
  background-color: #f5f5f5;
}

.content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
}

.loading-state, .error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 3rem;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  text-align: center;
}

.error-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
}

.back-link {
  margin-top: 1rem;
  color: #1867c0;
  text-decoration: none;
}

.back-link:hover {
  text-decoration: underline;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 2rem;
}

.breadcrumb {
  margin-bottom: 0.5rem;
  color: #666;
}

.breadcrumb a {
  color: #1867c0;
  text-decoration: none;
}

.breadcrumb a:hover {
  text-decoration: underline;
}

h1 {
  margin: 0 0 0.5rem 0;
  color: #333;
}

.form-meta {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.form-number {
  color: #666;
  font-size: 0.9rem;
}

.header-actions {
  display: flex;
  gap: 0.75rem;
}

.action-button {
  padding: 0.5rem 1rem;
  border-radius: 4px;
  font-size: 0.9rem;
  cursor: pointer;
  font-weight: 500;
  border: none;
  transition: all 0.2s;
}

.edit {
  background-color: #e3f2fd;
  color: #1867c0;
  text-decoration: none;
}

.edit:hover {
  background-color: #bbdefb;
}

.submit {
  background-color: #1867c0;
  color: white;
}

.submit:hover {
  background-color: #0d47a1;
}

.approval-actions {
  display: flex;
  gap: 0.5rem;
}

.approve {
  background-color: #e8f5e9;
  color: #2e7d32;
}

.approve:hover {
  background-color: #c8e6c9;
}

.reject {
  background-color: #ffebee;
  color: #c62828;
}

.reject:hover {
  background-color: #ffcdd2;
}

.pay {
  background-color: #ede7f6;
  color: #5e35b1;
}

.pay:hover {
  background-color: #d1c4e9;
}

.detail-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 2rem;
}

.detail-panel {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 1.5rem;
}

h2 {
  margin: 0 0 1.5rem 0;
  color: #333;
  font-size: 1.25rem;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 1.5rem;
}

.info-item {
  display: flex;
  flex-direction: column;
}

.info-label {
  font-size: 0.9rem;
  color: #666;
  margin-bottom: 0.5rem;
}

.info-value {
  font-weight: 500;
}

.info-value.amount {
  font-size: 1.2rem;
  color: #1867c0;
}

.rejection-reason, .notes {
  margin-top: 1.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid #eee;
}

h3 {
  margin: 0 0 0.75rem 0;
  font-size: 1rem;
  color: #555;
}

.items-table {
  width: 100%;
  border-collapse: collapse;
}

th, td {
  padding: 0.75rem;
  text-align: left;
  border-bottom: 1px solid #eee;
}

th {
  font-weight: 600;
  color: #555;
  background-color: #f9f9f9;
}

td.amount {
  font-weight: 500;
  color: #1867c0;
}

.description-cell {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.receipt-link {
  font-size: 0.8rem;
  color: #1867c0;
  text-decoration: none;
}

.receipt-link:hover {
  text-decoration: underline;
}

tfoot td {
  border-bottom: none;
  padding-top: 1.5rem;
}

.total-label {
  font-weight: 600;
  text-align: right;
}

.total-amount {
  font-weight: 600;
  font-size: 1.1rem;
  color: #1867c0;
}

.timeline {
  position: relative;
}

.timeline:before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 16px;
  width: 2px;
  background-color: #eee;
}

.timeline-item {
  position: relative;
  display: flex;
  margin-bottom: 1.5rem;
}

.timeline-item:last-child {
  margin-bottom: 0;
}

.timeline-icon {
  width: 32px;
  height: 32px;
  background-color: #e3f2fd;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 1rem;
  z-index: 1;
}

.timeline-icon.action-submit {
  background-color: #e3f2fd;
}

.timeline-icon.action-approve {
  background-color: #e8f5e9;
}

.timeline-icon.action-reject {
  background-color: #ffebee;
}

.timeline-icon.action-pay {
  background-color: #ede7f6;
}

.timeline-content {
  flex: 1;
  background-color: #f9f9f9;
  border-radius: 4px;
  padding: 1rem;
}

.timeline-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.5rem;
}

.timeline-title {
  font-weight: 500;
}

.timeline-date {
  font-size: 0.8rem;
  color: #666;
}

.timeline-body {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.actor {
  font-weight: 500;
}

.comments {
  color: #555;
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
  .page-header {
    flex-direction: column;
    gap: 1rem;
  }
}
</style> 