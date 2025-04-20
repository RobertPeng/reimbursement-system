<template>
  <div class="reimbursement-form-container">
    <AppHeader />
    
    <div class="content">
      <div class="page-header">
        <h1>新建报销单</h1>
      </div>
      
      <form @submit.prevent="submitForm" class="form-grid">
        <div class="form-panel">
          <h2>基本信息</h2>
          
          <div class="form-group">
            <label for="title">报销单标题 <span class="required">*</span></label>
            <input 
              type="text" 
              id="title" 
              v-model="form.title" 
              placeholder="例如：2023年9月出差费用"
              required
            />
          </div>
          
          <div class="form-summary">
            <div class="summary-item">
              <span class="label">报销项目数量</span>
              <span class="value">{{ form.items.length }}</span>
            </div>
            <div class="summary-item total">
              <span class="label">总金额</span>
              <span class="value">¥{{ calculateTotal() }}</span>
            </div>
          </div>
        </div>
        
        <div class="form-panel">
          <div class="panel-header">
            <h2>报销明细</h2>
            <button type="button" class="add-item-btn" @click="addItem">
              添加明细项
            </button>
          </div>
          
          <div v-if="form.items.length === 0" class="empty-items">
            请添加至少一个报销明细项
          </div>
          
          <div v-for="(item, index) in form.items" :key="index" class="expense-item">
            <div class="item-header">
              <h3>明细项 #{{ index + 1 }}</h3>
              <button type="button" class="remove-item-btn" @click="removeItem(index)">
                删除
              </button>
            </div>
            
            <div class="form-row">
              <div class="form-group">
                <label for="type">费用类型 <span class="required">*</span></label>
                <select id="type" v-model="item.expense_type" required>
                  <option value="">请选择</option>
                  <option value="travel">差旅费</option>
                  <option value="meals">餐饮费</option>
                  <option value="accommodation">住宿费</option>
                  <option value="office">办公用品</option>
                  <option value="other">其他费用</option>
                </select>
              </div>
              
              <div class="form-group">
                <label for="amount">金额 <span class="required">*</span></label>
                <input 
                  type="number" 
                  id="amount" 
                  v-model="item.amount" 
                  step="0.01" 
                  min="0.01" 
                  placeholder="0.00"
                  required
                />
              </div>
            </div>
            
            <div class="form-row">
              <div class="form-group">
                <label for="date">费用日期 <span class="required">*</span></label>
                <input 
                  type="date" 
                  id="date" 
                  v-model="item.expense_date"
                  required
                />
              </div>
              
              <div class="form-group">
                <label for="receipt">收据图片</label>
                <input 
                  type="text" 
                  id="receipt" 
                  v-model="item.receipt_url" 
                  placeholder="图片URL地址"
                />
              </div>
            </div>
            
            <div class="form-group">
              <label for="description">描述</label>
              <textarea 
                id="description" 
                v-model="item.description" 
                placeholder="详细描述费用情况"
                rows="3"
              ></textarea>
            </div>
          </div>
        </div>
        
        <div class="form-actions">
          <RouterLink to="/reimbursements" class="cancel-btn">取消</RouterLink>
          <button 
            type="submit" 
            class="submit-btn" 
            :disabled="isSubmitting || form.items.length === 0"
          >
            {{ isSubmitting ? '保存中...' : '保存为草稿' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import axios from 'axios'
import AppHeader from '@/components/AppHeader.vue'

const router = useRouter()
const isSubmitting = ref(false)

// 初始化表单数据
const form = ref({
  title: '',
  items: []
})

// 获取今天的日期以默认选择
const today = new Date().toISOString().split('T')[0]

// 添加报销明细项
const addItem = () => {
  form.value.items.push({
    expense_type: '',
    amount: '',
    expense_date: today,
    description: '',
    receipt_url: ''
  })
}

// 移除报销明细项
const removeItem = (index) => {
  form.value.items.splice(index, 1)
}

// 计算报销总金额
const calculateTotal = () => {
  const total = form.value.items.reduce((sum, item) => {
    return sum + (parseFloat(item.amount) || 0)
  }, 0)
  return total.toFixed(2)
}

// 提交表单
const submitForm = async () => {
  if (form.value.items.length === 0) {
    alert('请至少添加一个报销明细项')
    return
  }
  
  try {
    isSubmitting.value = true
    
    const response = await axios.post('http://localhost:3000/api/reimbursements', {
      title: form.value.title,
      items: form.value.items
    })
    
    alert('报销单已成功保存为草稿')
    router.push('/reimbursements')
  } catch (error) {
    console.error('保存报销单失败:', error)
    alert('保存报销单失败: ' + (error.response?.data?.message || '未知错误'))
  } finally {
    isSubmitting.value = false
  }
}

// 默认添加一个空的报销明细项
onMounted(() => {
  addItem()
})
</script>

<style scoped>
.reimbursement-form-container {
  min-height: 100vh;
  background-color: #f5f5f5;
}

.content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
}

.page-header {
  margin-bottom: 2rem;
}

h1 {
  margin: 0;
  color: #333;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 2rem;
}

.form-panel {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 1.5rem;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

h2 {
  margin: 0 0 1.5rem 0;
  color: #333;
  font-size: 1.25rem;
}

.form-group {
  margin-bottom: 1.5rem;
}

label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
}

.required {
  color: #f44336;
}

input, select, textarea {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
}

input:focus, select:focus, textarea:focus {
  outline: none;
  border-color: #1867c0;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.form-summary {
  border-top: 1px solid #eee;
  padding-top: 1.5rem;
  margin-top: 1.5rem;
}

.summary-item {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.5rem;
  font-size: 1rem;
}

.summary-item.total {
  font-weight: bold;
  font-size: 1.2rem;
  color: #1867c0;
  margin-top: 0.5rem;
}

.empty-items {
  padding: 2rem;
  text-align: center;
  background-color: #f9f9f9;
  border-radius: 4px;
  color: #666;
}

.expense-item {
  border: 1px solid #eee;
  border-radius: 4px;
  padding: 1.5rem;
  margin-bottom: 1.5rem;
}

.item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

h3 {
  margin: 0;
  font-size: 1rem;
  color: #555;
}

.add-item-btn {
  padding: 0.5rem 1rem;
  background-color: #1867c0;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 500;
  font-size: 0.9rem;
}

.add-item-btn:hover {
  background-color: #0d47a1;
}

.remove-item-btn {
  padding: 0.25rem 0.75rem;
  background-color: #ffebee;
  color: #c62828;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.8rem;
}

.remove-item-btn:hover {
  background-color: #ffcdd2;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 2rem;
}

.cancel-btn, .submit-btn {
  padding: 0.75rem 1.5rem;
  border-radius: 4px;
  font-weight: 500;
  cursor: pointer;
  text-decoration: none;
  font-size: 1rem;
}

.cancel-btn {
  background-color: #f5f5f5;
  color: #333;
  border: 1px solid #ddd;
}

.cancel-btn:hover {
  background-color: #e0e0e0;
}

.submit-btn {
  background-color: #1867c0;
  color: white;
  border: none;
}

.submit-btn:hover {
  background-color: #0d47a1;
}

.submit-btn:disabled {
  background-color: #cccccc;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .form-row {
    grid-template-columns: 1fr;
  }
}
</style> 